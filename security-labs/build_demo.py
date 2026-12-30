"""Build a static catalogue from the five engines. Run from security-labs."""
from itertools import product
from pathlib import Path
import json
from lab import TOOLS, load
from agentgate.engine import Gate, Session


def scenario(tool, a, b, c):
    data = load(tool)
    if tool == "trailwatch":
        if a:
            data.pop(0)
        if b:
            data[-1]["time"] = "2026-08-01T10:15:00Z"
        if c:
            data[-1]["ip"] = "192.0.2.9"
    if tool == "agentgate":
        role = ["operator", "reader"][a]
        ticket = ["blue/17", "red/17"][b]
        gate = Gate(Session("blue", role, frozenset({"blue/17"})))
        if c:
            gate.approve("blue/17", "closed")
        calls = [dict(call, ticket=ticket) for call in data[:1]+data[2:3]+data[2:3]]
        return [{"role": role, "assigned": ["blue/17"], "approval_for_blue_17": bool(c),
                 "calls": calls}, [gate.decide(call) for call in calls]]
    if tool == "scopecheck":
        rows = data["after"]["Statement"]
        if a:
            rows[0]["Action"] = "s3:GetObject"
        if b:
            rows.pop()
        if c:
            rows[0]["Resource"] = "arn:aws:s3:::lab/public/*"
    if tool == "bompath":
        edges = data["bom"]["dependencies"]
        if a:
            edges[0]["dependsOn"].append("parse")
        if b:
            edges[0]["dependsOn"].append("old")
            edges.append({"ref": "old", "dependsOn": []})
        if c:
            data["advisories"].pop("pkg:npm/parse@1")
    if tool == "logveil":
        if a:
            data[0].pop("headers")
        if b:
            data[1]["message"] = "retry alex@example.org"
        if c:
            data[1]["user_id"] = 456
    return [data, TOOLS[tool](data)]


if __name__ == "__main__":
    cases = {name: [scenario(name, *bits) for bits in product(range(2), repeat=3)]
             for name in TOOLS}
    Path("web/cases.js").write_text("const cases=" + json.dumps(cases, separators=(",", ":")) + ";\n",
                                    encoding="utf8")
