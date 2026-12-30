"""Offline CLI. All inputs are local JSON documents."""
import argparse
import json
from pathlib import Path
import sys
from agentgate import engine as agentgate
from trailwatch import engine as trailwatch
from scopecheck import engine as scopecheck
from bompath import engine as bompath
from logveil import engine as logveil

TOOLS = {m.__package__: m.run for m in (agentgate, trailwatch, scopecheck, bompath, logveil)}


def unique(pairs):
    result = dict(pairs)
    if len(result) != len(pairs):
        raise ValueError("duplicate field")
    return result


def reject(value):
    raise ValueError("non-finite constant")


def load(name, source=None):
    path = Path(source) if source else Path(__file__).parent / name / "example.json"
    with path.open("rb") as stream:
        raw = stream.read(8_388_609)
    if len(raw) > 8_388_608:
        raise ValueError("file too large")
    return json.loads(raw, object_pairs_hook=unique, parse_constant=reject)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("tool", choices=TOOLS)
    parser.add_argument("source", nargs="?", help="JSON file (default: built-in example)")
    parser.add_argument("--check", action="store_true", help="exit 1 on a review finding")
    args = parser.parse_args()
    try:
        data = load(args.tool, args.source)
        if args.tool in ("agentgate", "trailwatch") and not isinstance(data, list):
            raise ValueError("array required")
        result = TOOLS[args.tool](data)
        review = {
            "agentgate": lambda r: any(not x.startswith("allow:") for x in r),
            "trailwatch": bool,
            "scopecheck": lambda r: any(x["gained"] for x in r),
            "bompath": lambda r: bool(r["matches"] or r["missing_edges_for"]),
            "logveil": lambda r: bool(r["counts"]),
        }[args.tool](result)
        print(json.dumps(result, indent=2, allow_nan=False))
        return int(args.check and review)
    except (OSError, ValueError, KeyError, TypeError, AttributeError, RecursionError, OverflowError):
        print("Input error. Check file access, size and example schema.", file=sys.stderr)
        return 2


if __name__ == "__main__":
    sys.exit(main())
