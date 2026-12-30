# TrailWatch · Identity incident detection

Which role grants deserve investigation after failed logins?

Normalize time to UTC, deduplicate event IDs and sort by event time. Track failures per user and IP in a deque. Three failures within five minutes before a login create a medium alert. The first grant within ten minutes of that login raises a high alert. A new login resets the chain.

## Try it

From the [lab directory](../) run the following commands.

```sh
python lab.py trailwatch
python -m unittest -v test_security.TrailWatch
```

[Input](example.json) · [Recorded output](result.json) · [Implementation](engine.py)

Inspect the evidence IDs e0 through e4. Shift the grant to 10:13:01Z and only the medium alert remains. Run the separate replay to exercise duplicate delivery, short bursts, late grants, expired failures and IP changes.

## Scope and limitations

Input is a normalized JSON array. A grant records the acting user. Equal timestamps follow input order. Shared addresses and typing mistakes can create false positives. IP changes can hide a sequence. Confirm the session, MFA and change record before escalation. Batch sorting costs O(n log n) time and O(n) space.
