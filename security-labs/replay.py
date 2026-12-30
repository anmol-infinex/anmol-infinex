"""Generate labeled synthetic timelines and verify the correlated grant rule."""
from datetime import datetime, timedelta, timezone
import json
import random
from trailwatch.engine import run


def replay(size=1000):
    events = []
    expected = set()
    for i in range(size):
        user = f"user-{i}"
        scenario = i % 5
        start = datetime(2026, 1, 1, tzinfo=timezone.utc) + timedelta(seconds=i)
        offsets = [0, 60, 120, 180, 240]
        if scenario == 0:
            expected.add(user)
        elif scenario == 1:
            offsets[-1] = 781
        elif scenario == 2:
            offsets[-2:] = [301, 320]
        for j, kind in enumerate(["failure"] * 3 + ["login", "grant"]):
            if scenario == 3 and j == 0:
                continue
            time = start + timedelta(seconds=offsets[j])
            ip = "192.0.2.2" if scenario == 4 and j == 4 else "192.0.2.1"
            events.append(dict(id=f"{i}-{j}", kind=kind, user=user, ip=ip, time=time.isoformat()))
    events.extend(events[::10])
    random.Random(42).shuffle(events)
    alerts = [a for a in run(events) if a["severity"] == "high"]
    observed = {a["user"] for a in alerts}
    print(json.dumps(dict(timelines=size, rows=len(events), expected=len(expected),
                          missed=len(expected-observed), unexpected=len(observed-expected),
                          duplicate_alerts=len(alerts)-len(observed)), indent=2))
    return int(expected != observed or len(alerts) != len(observed))


if __name__ == "__main__":
    raise SystemExit(replay())
