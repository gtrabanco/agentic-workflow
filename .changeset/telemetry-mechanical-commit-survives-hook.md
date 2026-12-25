---
"@gtrabanco/agentic-workflow": patch
"@gtrabanco/pi-agentic-workflow": patch
---

The session store also joins the auto zone (owner reclassification): the telemetry
a change produces is part of that change, so `.pi/.telemetry/sessions.jsonl` is
committed by the machinery that writes it.

fix(telemetry): the mechanical ledger commit survives its own capture net

The teardown's machine-ledger commit was failed by the telemetry pre-commit
hook the same install arms: the hook ran the reconstructor and re-staged the
carriers inside the commit that was already carrying them, so the tier-cost
ledger stayed dirty after every shutdown. Three repairs:

- `commitMachineLedgers` runs its git children with the recorded telemetry-hook
  escape hatch set — a mechanical commit is itself a telemetry writer, the
  capture net never applies to its own commit.
- the pre-commit hook stages only the telemetry ledger; the session JSONL is
  the out-of-scope `session-store` class and was left permanently staged-dirty.
- the teardown commits the whole `auto` zone (`--zone auto`), so the journal
  fragment log-session staged and the aggregated project log land with the row.
