"""Compare two restricted identity policies on an explicit request grid."""
import re


def matches(pattern, value, fold=False):
    regex = re.escape(pattern).replace(r"\*", ".*").replace(r"\?", ".")
    return bool(re.fullmatch(regex, value, re.I if fold else 0))


def sequence(value):
    values = value if isinstance(value, list) else [value]
    if not values or not all(isinstance(v, str) and v for v in values):
        raise ValueError("expected nonempty strings")
    return values


def evaluate(policy, action, resource):
    if set(policy) - {"Version", "Statement"}:
        raise ValueError("unsupported policy field")
    rows = policy["Statement"]
    permits, denies = [], []
    for i, row in enumerate(rows if isinstance(rows, list) else [rows]):
        if set(row) - {"Sid", "Effect", "Action", "Resource"}:
            raise ValueError("unsupported statement field")
        if row["Effect"] not in ("Allow", "Deny"):
            raise ValueError("invalid effect")
        actions, resources = sequence(row["Action"]), sequence(row["Resource"])
        if any("${" in v for v in actions + resources):
            raise ValueError("variables unsupported")
        if any(matches(v, action, True) for v in actions) and any(
                matches(v, resource) for v in resources):
            (denies if row["Effect"] == "Deny" else permits).append(i)
    return {"decision": "deny" if denies else "allow" if permits else "implicit",
            "allow_rows": permits, "deny_rows": denies}


def run(data):
    changes = []
    for action in sequence(data["actions"]):
        for resource in sequence(data["resources"]):
            before, after = [evaluate(data[k], action, resource) for k in ("before", "after")]
            if before["decision"] != after["decision"]:
                changes.append(dict(action=action, resource=resource, before=before,
                                    after=after, gained=after["decision"] == "allow"))
    return changes
