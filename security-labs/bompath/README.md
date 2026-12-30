# BomPath · Software supply chain triage

How does a flagged component enter an application?

Join exact package URLs in a flat CycloneDX JSON inventory against a supplied advisory map. Breadth-first search records one minimum-hop route per reachable component. Missing dependency records are reported separately.

## Try it

From the [lab directory](../) run the following commands.

```sh
python lab.py bompath
python -m unittest -v test_security.BomPath
```

[Input](example.json) · [Recorded output](result.json) · [Implementation](engine.py)

The synthetic DEMO-01 match follows app → ui → parse. DEMO-02 has no known path. Adding parse to the root dependencies makes the first match direct. Check the parent package when planning an upgrade.

## Scope and limitations

Use the example wrapper with bom and advisories fields. Requires unique references, an application root and package URLs. No live CVE feed, version-range matching, nested components or full schema validation. Graph connectivity alone cannot establish runtime exploitability. Unknown paths require inventory review.
