# LogVeil · Privacy engineering

Can analysts correlate repeated users without retaining the original email address?

Walk nested JSON, normalize field names, mask selected credential fields and replace repeated identifiers with batch-local aliases. Text rules also cover simple email and bearer patterns. Counts show which rules fired.

## Try it

From the [lab directory](../) run the following commands.

```sh
python lab.py logveil
python -m unittest -v test_security.LogVeil
```

[Input](example.json) · [Recorded output](result.json) · [Implementation](engine.py)

The two synthetic events retain their 401 and 200 status codes. Compare the email alias in the first record with the message in the second. The original authorization value is removed.

## Scope and limitations

This is partial pseudonymization. Unknown fields, keys, free-text secrets and unusual formats can leak data. Sequential aliases expose repetition and can collide with literal labels. Review output before sharing. Use synthetic inputs for demonstrations.
