# Relay status — 975 doc-index-retrieval-perf-fold

State: Active
Legs: 6 → 7
Phase: P10
Location: branch feat/975-doc-index-perf-fold @ bf2e149f5 (unpushed; PR at P11)
Progress: P1 frozen (fingerprint cb58ab85…). Leg 1 P2 S1 red suite (8612a1387). Leg 2 P3 S1 green (0f0da7edd) + P4 S2 red suite (08af3f86c). Leg 3 P5 GREEN (05056b1b1, 512ab268e, 80cbd6bba, c92f8dbec, E15/E16/G1). Leg 4 P6 S3 gate NOT ARMED (E17) + P7 `n/a` (b2f14fa5a). Leg 5 P8 S4 D4 fixture measured negative (E18/E19). Leg 6 P9 docs currency DONE (ac5bf6873, 25d091f53, 2956bc933, 60a31bd32, bf2e149f5: E20/E21/E22, G3/G4) + three relay-left gate unblocks fixed at source.
Evidence: SPEC.md ## Log E12–E22, G1–G4 — never copied here
Gaps: P10 gate (`bun scripts/local-gate.mjs --skip-network --no-bail --jobs 1`; the only FAIL is doc.structure's two `owner parity` cases timing out at their 90s per-test budget under this box's 99%-disk load — pass standalone, node 19/19 at 73s) · P11 PR against `main` (`Closes #975`, #867/#868) + roadmap row 975 settle via the writer; then the coherence-review leg.
Checks: P9 gates at 60a31bd32/bf2e149f5: docs-generate --check PASS · unit-doc validate ok · phase-lint PASS (fingerprint unchanged) · obligation-tags PASS · red-first PASS · perf-benchmarks --check PASS · skill-context PASS (39 skills) · crate-suite-bun --jobs 1 PASS (317s) · version-parity-content PASS · reading-coverage 6/6 · doc-discipline 21/0.
Review: pending; attempt count 0
Leg-7 notes: three gate blockers the relay's own work left were repaired at source (E21/E22): doc-discipline AC25 store guard (bench resolves the store via the crate's storePath; charter names the owner), the `.changeset/975-doc-index-retrieval-perf-fold.md` release intent, and the reading-coverage pre-spec row. Strip the 4 DOC_EMBEDDINGS vars for suites (O10); live index read-only for probes (copy to /tmp, clean after). Disk is at 99% — the worktree path flickers ENOENT; retry or `sleep` briefly.
