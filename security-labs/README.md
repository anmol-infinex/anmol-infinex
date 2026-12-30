# Security engineering labs

Five offline Python tools for reviewing security decisions. Each directory contains a working engine, synthetic input, recorded output and a short investigation guide.

| Project | Question |
| --- | --- |
| [AgentGate](agentgate/) · AI agent authorization | Can a support assistant update a ticket just because a model requests it? |
| [TrailWatch](trailwatch/) · Identity incident detection | Which role grants deserve investigation after failed logins? |
| [ScopeCheck](scopecheck/) · Cloud policy change review | Which sampled actions become allowed after an identity policy edit? |
| [BomPath](bompath/) · Software supply chain triage | How does a flagged component enter an application? |
| [LogVeil](logveil/) · Privacy engineering | Can analysts correlate repeated users without retaining the original email address? |

## Run locally

Use Python 3.11 or newer. Only the standard library is required.

```sh
git clone https://github.com/anmol-infinex/anmol-infinex.git
cd anmol-infinex/security-labs
python lab.py agentgate
python lab.py trailwatch
python lab.py scopecheck
python lab.py bompath
python lab.py logveil
python -m unittest -v
python replay.py
```

Pass an optional JSON path after the tool name. Use `--check` to return 1 on a review finding. Successful runs otherwise return 0. Input errors caught by the CLI return 2. The reader rejects duplicate JSON keys and files above 8 MiB. Examples define supported shapes. Validation is partial, so use bounded, trusted fixtures. Outputs may contain identifiers. Keep local files under the ignored `local/` directory.

## Reproduce the detection experiment

[replay.py](replay.py) shuffles 5,280 synthetic records across 1,000 timelines with a fixed seed. The high-severity rule matched all 200 expected users with zero unexpected users or duplicate alerts in this fixture. This tests rule behavior on five constructed cases. Real incident detection accuracy remains unmeasured.

[25 tests](test_security.py) cover the five engines and command-line behavior. For a quick review, start with the concurrent approval test and the event-window boundary test.
