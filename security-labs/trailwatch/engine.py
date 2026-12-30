"""Correlate normalized identity events in event time."""
from collections import defaultdict, deque
from datetime import datetime, timezone
from ipaddress import ip_address


def run(events):
    seen = {}
    for row in events:
        if not all(isinstance(row[k], str) and row[k] for k in
                   ("id", "time", "user", "ip", "kind")):
            raise ValueError("invalid identity event")
        stamp = datetime.fromisoformat(row["time"])
        if stamp.utcoffset() is None or row["kind"] not in ("failure", "login", "grant"):
            raise ValueError("timezone and known kind required")
        event = (stamp.astimezone(timezone.utc), row["user"],
                 str(ip_address(row["ip"])), row["kind"])
        if seen.setdefault(row["id"], event) != event:
            raise ValueError("conflicting event ID")
    failures = defaultdict(deque)
    suspect = {}
    alerts = []
    # Preserve arrival order when timestamps tie.
    for eid, (now, user, ip, kind) in sorted(seen.items(), key=lambda p: p[1][0]):
        key = user, ip
        queue = failures[key]
        while queue and (now - queue[0][0]).total_seconds() > 300:
            queue.popleft()
        if kind == "failure":
            queue.append((now, eid))
        elif kind == "login":
            suspect.pop(key, None)
            if len(queue) >= 3:
                evidence = [item[1] for item in queue] + [eid]
                suspect[key] = now, evidence
                alerts.append(dict(rule="login_after_failures", user=user, ip=ip,
                                   severity="medium", evidence=evidence))
            queue.clear()
        elif key in suspect:
            login, evidence = suspect.pop(key)
            if (now - login).total_seconds() <= 600:
                alerts.append(dict(rule="subsequent_grant", user=user, ip=ip,
                                   severity="high", evidence=evidence + [eid]))
    return alerts
