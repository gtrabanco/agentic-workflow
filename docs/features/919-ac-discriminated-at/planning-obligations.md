# planning obligations — feature/919-ac-discriminated-at

One row per normative behaviour, compatibility invariant, affected use case and
required failure state; every row `planned` until its validator runs in the
foreground and its evidence lands in the unit doc's `## Log`. Row contract: the
9 columns of `skills/pre-execution-review/references/LEDGERS.md` §2.

| obligation-id | authority-source | affected-use-case-or-invariant | phase | task | implementation-owner | validator | required-evidence | status |
|---|---|---|---|---|---|---|---|---|
| OB1 | skills/verification-contract/SKILL.md (S5 carrier) | An AC a command can settle is demonstrated through the user-visible surface; internal-layer validators complement, never substitute | P2 | P2 | execute-phase | `rg -c "surface-first" skills/verification-contract/SKILL.md` ≥ 1 with the complement-not-substitute shape named | E-line with exit code | planned |
| OB2 | skills/verification-contract/SKILL.md (S5 carrier) | A validator row counts as AC evidence only with a recorded discriminating run (broken → red, restored → green); un-recorded, its verdict caps at advisory | P2 | P2 | execute-phase | `rg -c "discriminated-at" skills/verification-contract/SKILL.md` ≥ 1 with the two-state record named | E-line with exit code | planned |
| OB3 | docs/features/_TEMPLATE/SPEC.md + template/docs/features/_TEMPLATE/SPEC.md (unit-doc evidence grammar) | The `discriminated-at: <sha>` record lives beside existing Evidence rows / E lines — accepted shapes: present (green sha), present-with-red (mutated sha + red note), absent (advisory cap) — no second ledger family | P3 | P3 | execute-phase | `rg -c "discriminated-at" docs/features/_TEMPLATE/SPEC.md` ≥ 1; the two mirrors carry the same shape | E-line with exit code | planned |
| OB4 | scripts/discriminated-at.mjs + its suite (the machine check) | An AC-evidence row citing a validator with no discrimination record is a declared finding naming the row; a record that cannot demonstrate failure (the F2 shape) is detected from the record's shape | P4 | P4 | execute-phase | `bun scripts/discriminated-at.test.mjs` exits 0 (red-first: the suite landed failing in P1) | E-line with exit code + the red-first G/E lines | planned |
| OB5 | docs/workflow/GATE_INVENTORY.md (the inventory row) | The gate row names the carrier the graduation rule computes and the validator re-derives it | P4 | P4 | execute-phase | root suite's prose-gate-inventory leg passes with the new row | E-line with exit code | planned |
| OB6 | skills/unit-lane/references/DESIGN.md + PLAN.md + skills/execute-phase/references/EVIDENCE.md (the consumers) | The lane's consumers cite the owner (IR11) — no restated rule outside the S5 carrier | P4 | P4 | execute-phase | `rg -c "discriminated-at" skills/` ≥ 2 files, each non-owner hit citing the owner | E-line with exit code | planned |
| OB7 | the whole unit at close | The repo's gate is green at the unit's head; skill budgets hold after the S5 edit | P5 | P5 | execute-phase | `node scripts/run-root-suite.mjs` exits 0; `runner skill-context` within budget | E-line with exit code | planned |
| OB8 | docs/ROADMAP.md row 269 (documentation currency) | The roadmap row's status and summary reflect the landed unit | P5 | P5 | execute-phase | `runner docs-generate --check` exit 0 | E-line with exit code | planned |
