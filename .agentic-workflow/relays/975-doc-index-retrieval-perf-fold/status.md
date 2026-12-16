# Relay status — 975 doc-index-retrieval-perf-fold

State: Active
Legs: 7 → 8
Phase: P11
Location: branch feat/975-doc-index-perf-fold @ 1c2f2f2a1 (unpushed; PR at P11)
Progress: P1 frozen (cb58ab85…). L1 P2 S1 red. L2 P3 S1 green + P4 S2 red. L3 P5 GREEN (E15/E16/G1). L4 P6 S3 gate NOT ARMED (E17) + P7 n/a. L5 P8 S4 measured negative (E18/E19). L6 P9 docs currency (E20/E21/E22, G3/G4). L7 P10: gate run 4× `--jobs 1` → 3× 15/19, one red each (`crate-suite-bun`→`doc.structure` corpus cases over the 90s per-test budget in the pool (load 7–15; standalone 19/0 87–161s)), 1× root-suite red on `perf-benchmarks.test.mjs` (E25 hot journal). Two fixes b8d21a105: AC25 log-literal narration (21/0) + the `doc.structure` budget re-measured in its row. E23/E24/G5/E25 landed (cbc8861fa, 4f5d53e8b).
Evidence: SPEC.md ## Log E12–E25, G1–G5 — never copied here
Gaps: P10 gate clean pass blocked by environment (the 99%-full box's load wall + the live store's hot rollback journal blocking read-only opens — `/tmp` copy recovers) · P11 PR against `main` (`Closes #975`, #867/#868) + roadmap row 975 settle via the writer + the coherence-review leg.
Checks: unit-doc validate ok · phase-lint PASS 11/11 (fingerprint cb58ab85…) · obligation-tags PASS 77 suites · red-first PASS · docs-generate --check PASS · perf-benchmarks --check PASS · skill-context PASS 39 skills · doc-discipline 21/0 · doc.structure 19/0 standalone · roadmap-settle PASS (379 docs)
Review: pending; attempt count 0
Leg-8 notes: the worktree path flickers ENOENT hard under the 99% disk (`stat` fails, `readdir` lists) — `cd /proc/<pid>/cwd` (sessiond PID 1900481 at leg 7) is stable; `git -C` from the main checkout bypasses it. The live store is blocked read-only by a hot journal (`index.db-journal`, E25): a `/tmp` copy recovers, so probes work from a copy; do not open the shared store read-write. Gate: `bun scripts/local-gate.mjs --skip-network --no-bail --jobs 1`. Strip the 4 DOC_EMBEDDINGS vars for suites (O10).
