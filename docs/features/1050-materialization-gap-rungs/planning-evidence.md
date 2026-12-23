# Planning evidence — unit 1050 materialization-gap-rungs

One row per Engineering claim (the closed column order and vocabularies are
owned by `skills/pre-execution-review/references/LEDGERS.md`). Cut at the fused
plan stage (2026-12-23).

| id | claim | authority-source | validator | status |
|---|---|---|---|---|
| PE-001 | The rung ladder's invariable shape (cheapest-sufficient-first, shrinking-only, `Enforced by:`, red/green) is the contract; the four R-values are this repo's local resolution, never baked into the product's prose | issue #1050 S3; D5 | suite: schema const + receipt renderer agree on the four values | unknown (ASSUMPTION-UNVERIFIED until P1) |
| PE-002 | A read-only `materialize-audit` subcommand takes `<repo>` (default `.`), emits progress to stderr and the receipt to stdout (IR12/feedback contract) | D4; FEEDBACK.md IR12 | suite: stderr-flag receipt; stdout parse | unknown (ASSUMPTION-UNVERIFIED until P2) |
| PE-003 | Skip counting: a candidate without two independent pointers is a `skipped` row with its reason; the tally reports the skip count | issue #1050 AC1; #746 exact-or-skip | suite: fixture with an unpointered candidate → counted skip | unknown (ASSUMPTION-UNVERIFIED until P2) |
| PE-004 | Baseline failure state: a baseline entry whose violated statement no longer exists in the target is reported as the failing state by the sweep run | D7; issue #1050 In-scope row 6 | suite: baseline entry resolved → failing state named | unknown (ASSUMPTION-UNVERIFIED until P2) |
| PE-005 | An undeclared target answers the `n/a` receipt (exit 0 with the honest verdict naming what was absent), never a guessed sweep | issue #1050 Non-negotiable 1; D6 | suite: declared-nothing fixture → `n/a` receipt | unknown (ASSUMPTION-UNVERIFIED until P2) |
