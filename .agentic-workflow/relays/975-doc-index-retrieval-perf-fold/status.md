# Relay status — 975 doc-index-retrieval-perf-fold

State: Active
Legs: 2 → 3
Phase: P5
Location: branch feat/975-doc-index-perf-fold @ c8d522ca8 (unpushed; PR at P11)
Progress: P1 planning frozen (plan snapshot 54d7ba2e…, ac-hash b6b94de1…, phase-lint fingerprint cb58ab85…). Leg 1 landed P2 (S1 red suite, 8612a1387). Leg 2 landed P3 — S1 green (0f0da7edd: `vectorTopK` exported, column-minimal scan, one-walk DataView decode+cosine with hoisted query norm, bounded top-K heap with boundary ties; bench case `vector-funnel` + PATTERNS P17; evidence E12, docs 0e856f813) — and P4 — S2 red suite (08af3f86c: 4 cases in workflow-status-sensor.test.mjs, 3 fail red as designed; evidence E13, docs c8d522ca8).
Evidence: SPEC.md ## Log lines E12/P3, E13/P4 — never copied here
Gaps: P5 S2 green (GraphQL eager read: one `gh api graphql` spawn emitting openPrs/mergedPrs/openIssues + associations; windowed lazy allPrStates with the window note; 3 red S2 cases flip; wall probe <8s + census ≤2 receipts) · P6 S3 measured gate (+P7 armed-only) · P8 S4 fixture · P9 docs · P10 gate · P11 PR + roadmap settle; then coherence-review leg.
Checks: P3 command exit 0 (59 pass, 148 across six doc suites) · P4 command exit 1 (3 S2 red) · bench --check PASS · obligation-tags/red-first/phase-lint/diff-guard/unit-doc-validate all green at c8d522ca8
Review: pending
Blockers: none
Leg-3 notes: two pre-existing sensor tests (P2 A:21, F19 timeouts) fail ~5s under load on the unmodified base too — not the suite's. S1 AC1 receipt: live-store copy (15,053×4096) warm `vectorTopK` 667–1,051ms vs shipped 1,112–2,110ms, identical (box load avg 3.7–4.8 on 6 cores). S2 red shim answers ONLY `api graphql` (REST argv refused) — the GraphQL payload shape is the suite's `graphqlEager` (repository.openPrs/mergedPrs/openIssues/associations nodes), the sensor's query must match it. Strip the 4 DOC_EMBEDDINGS vars (O10); live index read-only, /tmp copies cleaned. keep-going: run the phase sequence without owner round-trips.
