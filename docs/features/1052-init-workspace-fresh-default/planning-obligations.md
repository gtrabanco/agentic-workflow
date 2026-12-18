# Planning obligations — 1052 init-workspace-fresh-default

One row per normative behaviour, compatibility invariant, affected use case, and
required failure state (`obligation-id | authority-source | affected-use-case-or-invariant | phase | task |
implementation-owner | validator | required-evidence | status` — shape owned by
`skills/pre-execution-review/references/LEDGERS.md` §2; separate-file home — M unit).

| obligation-id | authority-source | affected-use-case-or-invariant | phase | task | implementation-owner | validator | required-evidence | status |
|---|---|---|---|---|---|---|---|---|
| O1 | #1052 Non-negotiable 1 + IR11 | zero function change: every relocated/reworded statement keeps exactly one owner; no statement dropped outright unless it names an owner surface | P1–P2 | P1, P2 | implement | `runner skill-context --skill init-workspace` strict-lower + reading suites green | diff + D2 rows in decisions.md | planned |
| O2 | #1052 AC1 | fresh-install reading reaches the linear bootstrap path without the upgrade route; scaffold-present reading follows exactly one pointer to UPGRADE.md | P2 | P2 | implement | route dry-run blocks quoted in Evidence | AC1 quote rows | planned |
| O3 | #1052 AC2 + Non-negotiable 4 | init-workspace strictly lower than 7,573 est / 484 lines; ≤1 hop; no other skill higher; both runtimes | P3, P10 | P3, P10 | implement | `runner skill-context` both runtimes, PASS all | E-line numbers | planned |
| O4 | #1052 S3.2 + AC3 | every corpus row cites its resolvable owner; sweep refuses unresolvable; red/green demonstrated without touching the working tree | P4, P6 | P4, P6 | implement | `runner restatement-sweep` exit 1 (planted) then exit 0 (removed) | both outputs verbatim in Evidence | planned |
| O5 | IR3 | no suite edited to pass; the sweep's consumer suite stays byte-stable | P4–P8 | P4–P8 | implement | `packages/agentic-workflow/test/restatement-sweep.test.mjs` untouched + green | git diff shows no suite edit | planned |
| O6 | #1052 AC4 | budgets green under both runtimes; routes `--json` failures empty; `--documents` PASS; documents ceilings re-based where the corpus growth registers | P3, P7, P10 | P3, P7, P10 | implement | checker + `--documents` exit 0; `--routes --json` failures [] | E-lines | planned |
| O7 | #1052 In scope | `.changeset/` intent file present for the slimming | P9 | P9 | implement | `bun scripts/lint-changeset.mjs` exit 0 | changeset lint output | planned |
| O8 | reading-coverage (646 S5a) | every touched/new corpus rule row lands in the 646 ledger | P5 | P5 | implement | `bun test tests/reading-coverage.test.mjs` exit 0 | ledger rows | planned |
