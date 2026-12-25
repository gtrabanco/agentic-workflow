# Planning obligations — unit 1053 tla-ts-model-checking-dogfooding

One row per normative behaviour, compatibility invariant, affected use case and
required failure state (shape owned by
`skills/pre-execution-review/references/LEDGERS.md`). Seeded at leg 4 with the
obligations the unit's `## Obligations` section already carries, so the
`unit-lineage --stage plan` reader (which reads THIS file or a `### Obligations`
subsection) and the unit doc's own section state one ledger having the same
rows — never two ledgers. Every row is evidenced.

| obligation-id | authority-source | affected-use-case-or-invariant | phase | task | implementation-owner | validator | required-evidence | status |
|---|---|---|---|---|---|---|---|---|
| O1 (mirror of the unit doc's `## Obligations` O1) | Issue #1053 S1/S3 | the pilot changes no gate, no lockfile, no package contract | P5 | P5 | lane | `git diff --stat origin/main -- bun.lock packages/agentic-workflow/package.json` empty | E3/E5: diff empty through the fold | verified |
| O2 (mirror: O2-both-exits) | Issue #1053 S4 | the verdict section names one pre-declared exit with data | P5 | P5 | lane | `## Verdict` section | rendered verdict with data, re-rendered at the folded numbers (E6) | verified |
| O3 (mirror: O3-bounded-limits) | Issue #1053 S5 | no scaling claims anywhere; bounded domains stated in the note | P5 | P5 | lane | docs/research/2026-12-24-tla-ts-pilot/note.md `## Bounded limits` | bounded-limit statement present, seed-variance note added (E7) | verified |
| O4 (mirror: O4-lockfile-untouched) | pre-spec reversibility row (ANY-02) | bun.lock byte-unchanged after all pilot runs | P4 | P4 | lane | `git diff --stat origin/main -- bun.lock` empty | E3: empty diff re-checked through the fold (AC5 fence, this leg) | verified |
| O5 (leg 4) | review attempt 1 (R1) fix-now rows F1/F2 | the batch model's invariants read real state and assert AC2's clauses; the model imports the crate's vocabulary read-only | P4 | P4 | lane | `bunx tla@0.0.23 packages/agentic-workflow/src/batch-scheduler/batch-scheduler.tla.ts` + the 3 mutants | `## Log` F1/F2 lines: 8/8 runs exit 0 (81 distinct / depth 5), mutants falsified 3/3 | verified |
