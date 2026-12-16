# Relay status — 975 doc-index-retrieval-perf-fold

State: Active
Legs: 7 → 8
Phase: P11
Location: branch feat/975-doc-index-perf-fold @ a56e2d3ac (unpushed; PR at P11)
Progress: P1 frozen (fingerprint cb58ab85…). Leg 1 P2 S1 red suite. Leg 2 P3 S1 green + P4 S2 red. Leg 3 P5 GREEN (E15/E16/G1). Leg 4 P6 S3 gate NOT ARMED (E17) + P7 n/a. Leg 5 P8 S4 measured negative (E18/E19). Leg 6 P9 docs currency (E20/E21/E22, G3/G4). Leg 7 P10 verification: gate run 3× (`--jobs 1`) → 15/19 every time, one red each: `crate-suite-bun` → `doc.structure`'s two corpus `owner parity` cases over their 90s per-test budget in the job pool (load 7–13); standalone 19/0 in 87–161s. Two blockers repaired at source (b8d21a105): AC25 log-literal narration (21/0) + the budget re-measured in its allowlist row (no bound widened). E23/E24/G5 + Next→P11 recorded cbc8861fa.
Evidence: SPEC.md ## Log E12–E24, G1–G5 — never copied here
Gaps: P10 gate clean pass (the one load-bound wall, G5 — the `local-suite-wall-load-fragility` owner item) · P11 PR against `main` (`Closes #975`, #867/#868) + roadmap row 975 settle via the writer + the coherence-review leg.
Checks: unit-doc validate ok · phase-lint PASS 11/11 (fingerprint cb58ab85…) · obligation-tags PASS 77 suites · red-first PASS · docs-generate --check PASS · perf-benchmarks --check PASS · skill-context PASS 39 skills · doc-discipline 21/0 · doc.structure 19/0 standalone · roadmap-settle PASS (379 docs, 0 violations).
Review: pending; attempt count 0
Leg-8 notes: the worktree path flickers ENOENT hard under the 99% disk (`stat` fails, `readdir` lists). `cd /proc/<pid>/cwd` (sessiond PID 1900481 at leg 7) is a stable path; `git -C` from the main checkout bypasses it. Gate: `bun scripts/local-gate.mjs --skip-network --no-bail --jobs 1`. Strip the 4 DOC_EMBEDDINGS vars for suites (O10); live index read-only for probes (copy to /tmp, clean after).
