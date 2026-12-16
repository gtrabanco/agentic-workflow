# Relay status — 975 doc-index-retrieval-perf-fold

State: Active
Legs: 1 done → 2
Phase: P3 (the Tasks section's own numbering; P1 = planning, done in doc; P2 = S1 red suite, done leg 1)
Location: branch `feat/975-doc-index-perf-fold` @ cf06dca3e (unpushed; PR comes at the release step, P11)
Progress: planning frozen (P1: plan snapshot 54d7ba2e…, ac-hash b6b94de1…, phase-lint PASS 11/11 fingerprint cb58ab85… unchanged since). Leg 1 landed P2 — S1's red-first suite, suite-only commit 8612a1387 (six cases appended to `packages/agentic-workflow/test/doc.hybrid.test.mjs`; head obligation tag extended to `protects=…/src/doc/query.mjs,…/src/doc/embeddings.mjs obligations=contract,boundary,failure-path`; evidence line E11 + phase row P2 in the unit doc's ## Log, commit cf06dca3e). Observed red: 3 fail / 56 pass / 59 ran under the stripped-env P2 command — the 3 fails are exactly the direct vectorTopK cases (result identity · fetch-column minimality · consumed row shape), red on the un-exported seam, not a link-time file failure. No production code touched yet.
Evidence: `docs/features/975-doc-index-retrieval-perf-fold/SPEC.md` · its `## Log` `E`/`P` lines, never copied here
Gaps: P3 S1 green (export `vectorTopK` from `packages/agentic-workflow/src/doc/query.mjs` — all three red cases then flip; the rewrite is column-minimal fetch, single aligned scratch decode, bounded top-K, ordering preserved; then the `scripts/perf-benchmarks.mjs` bench case + PATTERNS.md catalogue row for the parity gate, and AC1's warm <1s receipt from the perf harness or live-store-copy probe) · P4 S2 RED · P5 S2 green + receipts · P6 S3 measured-gate instrument (+P7 armed-only slice) · P8 S4 fixture · P9 docs · P10 verification · P11 release settle (push, PR, roadmap settle); then the coherence-review leg.
Checks: `env -u ×4 bun test packages/agentic-workflow/test/doc.query.test.mjs packages/agentic-workflow/test/doc.hybrid.test.mjs` · exit 1 · 3 fail / 56 pass (red as designed, 8612a1387) · `test-obligation-tags` exit 0 PASS · `red-first` exit 0 PASS 0 findings · `phase-lint` exit 0 PASS (fingerprint cb58ab85… unchanged) · `diff-guard --base HEAD` exit 0 PASS (199 lines/1 file) · `unit-doc validate` exit 0 ok:true (after the Log rows)
Review: pending
Blockers: none

Leg-2 notes (facts, no prescription):
- P3's contract cases already carry their fail-closed and metadata obligations through the query-path cases (they pass today and must keep passing); the P2 command exits 0 only when the 3 seam cases flip to pass with the other 56 unchanged.
- The suite's identity baseline mirrors the shipped scan statement-for-statement (a JS-float-order mirror); it reruns the shipped fetch columns as the oracle — result-identical per AC1 is a real constraint, not a free pass.
- Fixture details baked into the cases: 60-doc/24-dim store, hash-pivot embedder, pacing seam `{ pacing: { requestsPerMinute: 60000 } }` (bun's 5s default test timeout makes provider-shaped pacing defaults hang the fixture's before-hook otherwise).
- Every suite run strips the four `AGENTIC_WORKFLOW_DOC_EMBEDDINGS_*` vars (O10); the live index is read-only for probes (copy to /tmp, clean after).
- keep-going (owner, conductor-dispatch): while relay leg context remains, execute the phase sequence without an owner round-trip between phases; still one phase per leg.
