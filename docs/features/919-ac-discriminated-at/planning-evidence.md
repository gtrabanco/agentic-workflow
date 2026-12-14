# planning-evidence — feature/919-ac-discriminated-at

One row per Engineering claim (closed column order and vocabularies owned by
`skills/pre-execution-review/references/LEDGERS.md`).

| id | claim | source | tier | receipt |
|---|---|---|---|---|
| EV1 | The two rules' wording is the issue's own What text, quoted verbatim | issue #919 body (forge-read, owner, trusted-author) | tier-0 | SPEC §Specs quote blocks |
| EV2 | The machine check's carrier is decided by the inventory's graduation rule, not by preference | `docs/workflow/GATE_INVENTORY.md` §The rule (safety × recurrence ≥ 6 with checkability 3 → migrate; `cli` = deterministic check + per-run inputs) | tier-0 | sources.md row "Graduation rule" |
| EV3 | The lane already writes discrimination-shaped E-lines ad hoc — 40 E-lines, 4 shaped — so the grammar accepts the existing shape | census grep `rg -n "^- E[0-9]+ —" docs/features/*/SPEC.md docs/fix/*/SPEC.md`, 2026-12-14 | tier-0 | sources.md row "Verify-before-designing items"; SPEC §Impact |
| EV4 | S5's admission rule is extendable prose, not a second rule family | `skills/verification-contract/SKILL.md` §Every criterion names its demonstrating command (S5) | tier-0 | sources.md row "S5's admission rule" |
| EV5 | The unit starts free of lane collision | `runner batch-scheduler --json-only` (degraded `surface-unknown-issue-919`; PRs #936/#941 file lists) | tier-1 | pre-spec lane-collision row |
| EV6 | The unit is tier `standard` with unit-doc ceremony | `runner ceremony tier classify` verdict `risk-tier-verdict@1` | tier-1 | SPEC §Risk tier |
