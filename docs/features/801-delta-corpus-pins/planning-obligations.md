# 801 — delta-corpus-pins · planning obligations

One row per normative behaviour, compatibility invariant, affected use case and required failure state.
Nine-column shape owned by `skills/pre-execution-review/references/LEDGERS.md` §2; every row `planned` at cut
time and `verified` only with its validator run and its evidence recorded where `required-evidence` says.

| obligation-id | authority-source | affected-use-case-or-invariant | phase | task | implementation-owner | validator | required-evidence | status |
|---|---|---|---|---|---|---|---|---|
| O1 | S1 (AC4) | a delta file with a missing/unknown field, event or counter key refuses closed | P2 | P2 | execute-phase (the suite's authoring) | `bun test scripts/corpus-delta-check.test.mjs` exits 0 with the grammar refusal cases | the suite's refusal cases | verified |
| O2 | S3 (AC2) | a declared-vs-measured mismatch refuses naming both numbers and the delta file | P2 | P2 | execute-phase | the suite's refusal case asserting the message names declared, measured and file | the suite case row | verified |
| O3 | S3 (AC3) | a counted corpus change with no declared delta refuses (`base + Σ deltas != measured`) | P2 | P2 | execute-phase | the suite's sum-mismatch case; `bun scripts/corpus-delta-check.mjs --check` exits 0 at head | the suite case + the head run | verified |
| O4 | S1 (AC1) | two concurrent units write disjoint per-event delta files; the pin test file is not edited post-merge | P4 | P4 | execute-phase | the delta file names carry `<unit-slug>-<event>`; the pin test's computed block is untouched by later delta additions | the delta files' names in Evidence | verified |
| O5 | S2 (AC1) | the pin test computes `base + Σ deltas` at runtime; no frozen exact-equal assert remains | P6 | P6 | execute-phase | `rg -c "assert.equal(corpus.(findings.length\|reviewMarks)," scripts/findings-corpus.test.mjs` = 0 · `bun scripts/findings-corpus.test.mjs` exits 0 | the rg count in Evidence | verified |
| O6 | S5 (D4) | base compaction is documented one-time, deliberate, single-unit work with the absorbed threshold | P5 | P5 | execute-phase (the carrier README) | `rg -c "compaction" .agentic-workflow/corpus-deltas/README.md` ≥ 1 with the threshold stated | the README section | verified |
| O7 | S7 (AC6, D6) | the crate names the product-owned packet home; no shipped surface cites `.pi-web/relays` | P7 | P7 | execute-phase (packages/agentic-workflow) | `rg -n "\.pi-web/relays" packages/agentic-workflow/src` = 0 hits · `bun run test` in the crate exits 0 | the rg sweep + the suite in Evidence | verified |
| O8 | S6 (AC5) | the legacy comment chain's provenance survives into the delta files' `rationale` | P4 | P4 | execute-phase | each delta file carries a `rationale` naming unit, event and evidence | the delta files in Evidence | verified |
