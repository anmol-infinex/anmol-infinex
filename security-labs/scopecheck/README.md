# ScopeCheck · Cloud policy change review

Which sampled actions become allowed after an identity policy edit?

Evaluate both policies on every supplied action and resource pair. Match * and ? with case-insensitive actions and case-sensitive resources. Explicit denial takes priority. Zero-based statement indexes explain each result.

## Try it

From the [lab directory](../) run the following commands.

```sh
python lab.py scopecheck
python -m unittest -v test_security.ScopeCheck
```

[Input](example.json) · [Recorded output](result.json) · [Implementation](engine.py)

The new policy grants PutObject on the public sample. The private sample matches both rows and stays blocked. Removing the deny row changes the outcome. Review the gained flag before approving a policy change.

## Scope and limitations

This teaching subset accepts unconditional Action and Resource statements. Conditions, principals, negations and variables are unsupported. Wildcards use simple string matching. No AWS connection, service-specific semantics, organization controls or effective-access guarantee. Unlisted requests remain untested.
