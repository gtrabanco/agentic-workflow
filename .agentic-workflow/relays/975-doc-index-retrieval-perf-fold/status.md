# Relay status — 975 doc-index-retrieval-perf-fold

State: Needs help
Legs: 7 → 8
Phase: P11
Location: branch feat/975-doc-index-perf-fold @ e47a975a9 (unpushed; PR at P11)
Progress: P1 frozen (cb58ab85…). L1 P2 red. L2 P3 green + P4 red. L3 P5 GREEN. L4 P6 NOT ARMED + P7 n/a. L5 P8 negative. L6 P9 docs. L7 P10: gate run 4× `--jobs 1` → 3× 15/19, one red (`crate-suite-bun`→`doc.structure` corpus cases over the 90s per-test budget in the pool (load 7–15; standalone 19/0)), 1× root-suite red on `perf-benchmarks.test.mjs` (E25 hot journal). Two fixes b8d21a105: AC25 narration (21/0) + `doc.structure` budget re-measured. E23-E25/G5 landed (cbc8861fa, 4f5d53e8b).
Evidence: SPEC.md ## Log E12–E25, G1–G5 — never copied here
Gaps: P10 gate clean pass blocked by environment (the 99%-full box's load wall + the live store's hot rollback journal blocking read-only opens — `/tmp` copy recovers) · P11 PR against `main` (`Closes #975`, #867/#868) + roadmap row 975 settle via the writer + the coherence-review leg.
Checks: unit-doc validate ok · phase-lint PASS 11/11 (fingerprint cb58ab85…) · obligation-tags PASS 77 suites · red-first PASS · docs-generate --check PASS · perf-benchmarks --check PASS · skill-context PASS 39 skills · doc-discipline 21/0 · doc.structure 19/0 standalone · roadmap-settle PASS (379 docs)
Review: pending; attempt count 0
Blocked (needs help): the worktree path is unresolvable (ENOENT on stat/realpath, listed by readdir) since ~21:05 on the 99%-full disk — `dispatch_relay` fails its `realpath` at leg 8. `cd /proc/1900481/cwd` still works; all committed (e47a975a9). Smallest ask: free disk / restore the path, then dispatch leg 8 (P11). Notes: `/proc/<pid>/cwd` is the stable route while the path flickers; `git -C` from the main checkout bypasses it. The live store is blocked read-only by a hot journal (E25): a `/tmp` copy recovers. Gate: `bun scripts/local-gate.mjs --skip-network --no-bail --jobs 1`. Strip the 4 DOC_EMBEDDINGS vars for suites (O10).
