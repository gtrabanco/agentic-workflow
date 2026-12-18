# planning-obligations.md — 748 progressive loading second pass

Normative behaviour / invariants the change must hold (shape owned by
`skills/pre-execution-review/references/LEDGERS.md`).

| obligation-id | authority-source | affected-use-case-or-invariant | phase | task | implementation-owner | validator | required-evidence | status |
|---|---|---|---|---|---|---|---|---|
| OB1 | #748 Non-negotiable 1 (`references/` named one hop, one landing) | progressive-loading reading contract: every moved block reachable in ≤1 hop, named exactly once | P1–P4 | P1–P4 | lane implement | `runner skill-context` + the P1–P4 validators | per-skill checker PASS + route dry-run quotes (AC6) | verified |
| OB2 | #748 Non-negotiable 2 (function surface unchanged) | zero function change; removal only owner-backed (D2 rows 1–9) | P1–P4 | P1–P4 | lane implement | reading suites (D1 list) stay green | suite runs pasted in Evidence | verified |
| OB3 | #748 Non-negotiable 3 + AC2 | no skill estimate higher; checker PASS names all skills | P5 | P5/P7 | lane evidence | `runner skill-context` full scan | pre/post numbers in Evidence (E-baseline + close run) | verified |
| OB4 | IR3 (test immutability) | no suite edited to pass; suite-pinned blocks stay byte-in-place (D1) | P1–P4 | P1–P4 | lane implement | `git diff` over tests/ is empty | diff-guard + gate output | verified |
| OB5 | IR11 (one owner per rule) | every deduped restatement names its owner surface (D2) | P1,P2 | P1,P2 | lane implement | the pins in D2's rows (`rg -c` → removal counts) | P1/P2 validator runs | verified |
| OB6 | ACA AC5 honesty | manifest re-pins carry declared shrink/growth sources | P5 | P5 | lane evidence | `runner skill-context --routes --json` failures empty; `check-skill-context` suite | the manifest diff + checker output | verified |
| OB7 | AC8 + gate-producer@1 | the closing gate runs as the producer, after the unit doc's last edit, before the closing commit | close | P7 | lane close-out | `runner gate-receipt run` exit 0 | the receipt's manifest digest in Evidence | verified |
| OB8 | AC6 | dry-run route quotes for fold queue, bootstrap, upgrade, log routes | P7 | P7 | lane evidence | the four route blocks quoted | Evidence rows | verified |
