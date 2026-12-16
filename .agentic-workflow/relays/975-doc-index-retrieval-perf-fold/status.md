# Relay status — 975 doc-index-retrieval-perf-fold

State: Active
Legs: 4 → 5
Phase: P8
Location: branch feat/975-doc-index-perf-fold @ b2f14fa5a (unpushed; PR at P11)
Progress: P1 frozen (fingerprint cb58ab85…). Leg 1 P2 S1 red suite (8612a1387). Leg 2 P3 S1 green (0f0da7edd) + P4 S2 red suite (08af3f86c). Leg 3 P5 GREEN: GraphQL eager read + windowed allPrStates (05056b1b1, fix 512ab268e), D5 test repair (80cbd6bba), E15/E16 + G1 (c92f8dbec). Leg 4 P6 S3 gate **NOT ARMED** (E17: 15,053 < 22,222 threshold; `sqlite-vec` count 0, no `unavailable-sqlite-vec`) + P7 `n/a` (b2f14fa5a).
Evidence: SPEC.md ## Log E12–E17, G1 — never copied here
Gaps: P8 S4 dim-reduction fixture (AC6: 15,053 live vectors × repo retrieval-probe queries, fused top-K rank agreement 4099 vs 512 dims, `bun scripts/perf-benchmarks.mjs --case dim-funnel-ab`; ≤5% ships, else measured negative — #867 AC3/AC4 resolve either way) · P9 docs (AC8; docs-generate --check DRIFT pre-existing at base) · P10 gate · P11 PR (`Closes #975`, #867/#868) + roadmap settle; then coherence-review leg.
Checks: P6 gates at b2f14fa5a: unit-doc validate ok · phase-lint PASS (cb58ab85…) · obligation-tags PASS · red-first PASS · diff-guard PASS. E17 probe exit 0, live store sha256 unchanged (ran on a /tmp copy, cleaned).
Review: pending; attempt count 0
Leg-5 notes: S3 closed (gate NOT ARMED) — no sqlite-vec, no `unavailable-sqlite-vec`; dormant until a live store crosses ~22k (AC1a). P8 = D4 fixture (live 15,053 × probe queries, RRF rank agreement). Embedding a probe query needs the provider (nan.builders qwen3-embedding per .agentic-workflow/index.json) or a local vector. Strip the 4 DOC_EMBEDDINGS vars for suites (O10); live index read-only for probes — copy to /tmp, clean after. keep-going: no owner round-trips.
