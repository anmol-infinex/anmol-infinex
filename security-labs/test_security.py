import json
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
import subprocess
import sys
import unittest

from lab import load, unique, TOOLS
from agentgate.engine import Gate, Session, run as decide
from trailwatch.engine import run as detect
from scopecheck.engine import run as compare, evaluate
from bompath.engine import run as trace
from logveil.engine import run as redact


class AgentGate(unittest.TestCase):
    def setUp(self):
        self.calls = load("agentgate")
        self.gate = Gate(Session("blue", "operator", frozenset({"blue/17"})))

    def test_decisions(self):
        self.assertEqual(decide(self.calls), ["allow:read", "deny:scope", "hold:approval", "deny:schema"])

    def test_role(self):
        gate = Gate(Session("blue", "reader", frozenset({"blue/17"})))
        self.assertEqual(gate.decide(self.calls[2]), "deny:write")

    def test_exact_binding(self):
        self.gate.approve("blue/17", "open")
        self.assertEqual(self.gate.decide(self.calls[2]), "hold:approval")

    def test_concurrent_replay(self):
        self.gate.approve("blue/17", "closed")
        with ThreadPoolExecutor(8) as pool:
            results = list(pool.map(self.gate.decide, [self.calls[2]] * 100))
        self.assertEqual(results.count("allow:approved"), 1)
        self.assertEqual(results.count("hold:approval"), 99)

    def test_invalid(self):
        for item in (None, {}, {"tool": []}, dict(self.calls[0], ticket="../17")):
            self.assertTrue(self.gate.decide(item).startswith("deny:"))


class TrailWatch(unittest.TestCase):
    def setUp(self):
        self.events = load("trailwatch")

    def test_unsorted(self):
        self.assertEqual(detect(self.events[::-1])[1]["evidence"], ["e0","e1","e2","e3","e4"])

    def test_replay(self):
        self.assertFalse(detect(self.events[1:] * 2))

    def test_conflict(self):
        with self.assertRaises(ValueError):
            detect(self.events + [dict(self.events[0], user="other")])

    def test_separation(self):
        self.events[0]["ip"] = "192.0.2.2"
        self.assertFalse(detect(self.events))

    def test_boundary(self):
        self.events[-1]["time"] = "2026-08-01T10:13:00Z"
        self.assertEqual(len(detect(self.events)), 2)
        self.events[-1]["time"] = "2026-08-01T10:13:01Z"
        self.assertEqual(len(detect(self.events)), 1)

    def test_expired_failure(self):
        self.events[0]["time"] = "2026-08-01T09:57:59Z"
        self.assertFalse(detect(self.events))


class ScopeCheck(unittest.TestCase):
    def setUp(self):
        self.data = load("scopecheck")

    def test_gains(self):
        self.assertEqual([r["action"] for r in compare(self.data) if r["gained"]], ["s3:PutObject"])

    def test_deny_precedence(self):
        self.data["after"]["Statement"].reverse()
        result = evaluate(self.data["after"], "s3:getobject", self.data["resources"][1])
        self.assertEqual(result, dict(decision="deny", deny_rows=[0], allow_rows=[1]))

    def test_resource_case(self):
        self.assertEqual(evaluate(self.data["before"], "s3:GetObject",
                                  "arn:aws:s3:::lab/Public/a")["decision"], "implicit")

    def test_unsupported(self):
        self.data["after"]["Statement"][0]["Condition"] = {}
        with self.assertRaises(ValueError):
            compare(self.data)


class BomPath(unittest.TestCase):
    def setUp(self):
        self.data = load("bompath")
        self.edges = self.data["bom"]["dependencies"]

    def test_unknown(self):
        r = trace(self.data)
        self.assertEqual(r["missing_edges_for"], ["old"])
        self.assertEqual(r["matches"][1]["scope"], "unknown")

    def test_cycle(self):
        self.edges[2]["dependsOn"].append("ui")
        self.assertEqual(trace(self.data)["matches"][0]["path"], ["app", "ui", "parse"])

    def test_shortcut(self):
        self.edges[0]["dependsOn"].append("parse")
        self.assertEqual(trace(self.data)["matches"][0]["scope"], "direct")

    def test_bad_reference(self):
        self.edges[0]["dependsOn"].append("missing")
        with self.assertRaises(ValueError):
            trace(self.data)


class LogVeil(unittest.TestCase):
    def test_join(self):
        a, b = redact(load("logveil"))["events"]
        self.assertIn(a["email"], b["message"])
        self.assertEqual(a["user_id"], b["user_id"])

    def test_nested(self):
        r = redact({"a": [{"API-Key": {"anything": "private"}}]})
        self.assertNotIn("private", json.dumps(r))

    def test_counts(self):
        self.assertEqual(redact(load("logveil"))["counts"], dict(secret=1, identity=4, bearer=1))

    def test_clean(self):
        self.assertEqual(redact({"status": 200}), {"counts": {}, "events": {"status": 200}})


class Interface(unittest.TestCase):
    def test_duplicate_keys(self):
        with self.assertRaises(ValueError):
            json.loads('{"k":1,"k":2}', object_pairs_hook=unique)

    def test_cli(self):
        for name in TOOLS:
            with self.subTest(name=name):
                cmd = [sys.executable, "-B", str(Path(__file__).with_name("lab.py")), name]
                for flags, status in [([], 0), (["--check"], 1), (["missing.example"], 2)]:
                    p = subprocess.run(cmd + flags, capture_output=True)
                    self.assertEqual(p.returncode, status, p.stderr)
                    if status != 2:
                        self.assertEqual(json.loads(p.stdout), TOOLS[name](load(name)))
                    else:
                        self.assertFalse(p.stdout)
