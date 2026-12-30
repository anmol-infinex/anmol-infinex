# AgentGate · AI agent authorization

Can a support assistant update a ticket just because a model requests it?

The host supplies a trusted role, tenant and ticket assignments. The gate checks an exact tool schema and scope, then requires a single-use approval bound to the ticket and new status for writes. A lock protects consumption across threads.

## Try it

From the [lab directory](../) run the following commands.

```sh
python lab.py agentgate
python -m unittest -v test_security.AgentGate
```

[Input](example.json) · [Recorded output](result.json) · [Implementation](engine.py)

The demo allows one read, rejects a cross-tenant read, holds an update and rejects a model-supplied approval field. In the concurrency test, one approval authorizes exactly one of 100 attempts.

## Scope and limitations

The CLI only evaluates proposals. In an application, create one Gate per authenticated session, keep approve() outside the model interface, and dispatch only the exact validated request on allow. Approvals live in memory and lack expiry. Multiple workers would need an atomic shared store. No prompt classification or live model is involved.
