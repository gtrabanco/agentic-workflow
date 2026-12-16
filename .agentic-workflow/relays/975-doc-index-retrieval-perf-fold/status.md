# Relay status — 975 doc-index-retrieval-perf-fold

State: Active
Legs: 5 → 6
Phase: P9
Location: branch feat/975-doc-index-perf-fold @ 2351ea125 (unpushed; PR at P11)
Progress: P1 frozen (fingerprint cb58ab85…). Leg 1 P2 S1 red suite (8612a1387). Leg 2 P3 S1 green (0f0da7edd) + P4 S2 red suite (08af3f86c). Leg 3 P5 GREEN (05056b1b1, 512ab268e, 80cbd6bba, c92f8dbec, E15/E16/G1). Leg 4 P6 S3 gate NOT ARMED (E17) + P7 `n/a` (b2f14fa5a). Leg 5 P8 S4 D4 fixture **measured negative** (E18/E19: 18% probe-query / 7% chunk-vector fused top-10 disagreement, >5% bar; red suite 286435656, impl 3022995da, doc 2351ea125) — S4 does not ship, #867 AC3/AC4 resolve with the negative.
Evidence: SPEC.md ## Log E12–E19, G1, G2 — never copied here
Gaps: P9 docs currency (AC8; docs-generate --check DRIFT pre-existing at base — `docs/ROADMAP.md` + `docs/generated/units.md` stale) · P10 gate (`bun scripts/local-gate.mjs --skip-network --no-bail`) · P11 PR against `main` (`Closes #975`, #867/#868) + roadmap row 975 settle via the writer; then the coherence-review leg.
Checks: P8 gates at 3022995da/2351ea125: unit-doc validate ok · phase-lint PASS (fingerprint cb58ab85… unchanged) · obligation-tags PASS (77 suites) · red-first PASS · test-impact targeted 7 suites green · skill-context PASS (39 skills) · docs-generate --check DRIFT pre-existing (P9).
Review: pending; attempt count 0
Leg-6 notes: P8 added the `dim-funnel-ab` bench case in `scripts/perf-benchmarks.mjs` (D4 metric + D4 verdict: `ship` at ≤5% else `measured-negative`), P18 catalogue row + a short PATTERNS.md note, and re-based the `performance-patterns` skill-context ceiling 2775→3333 in `docs/workflow/SKILL_CONTEXT_BUDGETS.json` (3030 est; P17's earlier drift carried) — budget now PASSES. Strip the 4 DOC_EMBEDDINGS vars for suites (O10); live index read-only for probes (copy to /tmp, clean after). A store-less tree runs dim-funnel-ab on a synthetic corpus (`dataset: synthetic`). keep-going: no owner round-trips.
