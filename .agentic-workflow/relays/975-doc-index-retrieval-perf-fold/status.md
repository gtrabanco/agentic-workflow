# Relay status — 975 doc-index-retrieval-perf-fold

State: Active
Legs: 1 → 2
Phase: P3
Location: branch feat/975-doc-index-perf-fold @ 84af83854 (unpushed; PR at P11)
Progress: P1 planning frozen (plan snapshot 54d7ba2e…, ac-hash b6b94de1…, phase-lint fingerprint cb58ab85…). Leg 1 landed P2 — S1 red-first suite, suite-only commit 8612a1387: six cases in doc.hybrid.test.mjs, unit-doc Log E11/P2 (cf06dca3e), obligation tag names query.mjs+embeddings.mjs. Red observed: 3 fail / 56 pass / 59 ran under the stripped-env P2 command — the 3 fails are exactly the direct vectorTopK cases (result identity, fetch-column minimality, consumed row shape), red on the un-exported seam. No production code touched yet.
Evidence: SPEC.md ## Log lines E11/P2 — never copied here
Gaps: P3 S1 green: export vectorTopK from packages/agentic-workflow/src/doc/query.mjs (3 red cases flip; column-minimal fetch, single scratch, bounded top-K, order preserved; bench case + PATTERNS.md row; AC1 <1s receipt) · P4 S2 RED · P5 S2 green + receipts · P6 S3 measured gate (+P7 armed-only) · P8 S4 fixture · P9 docs · P10 gate · P11 PR + roadmap settle; then coherence-review leg.
Checks: P2 command exit 1 (3 fail, red as designed) · obligation-tags/red-first/phase-lint/diff-guard/unit-doc-validate all green at 8612a1387
Review: pending
Blockers: none
Leg-2 notes: identity baseline mirrors the shipped scan (float-order statement mirror) over a 60-doc/24-dim hash-pivot store; fixture embeds via pacing seam {requestsPerMinute:60000} (bun 5s hook timeout); reach the seam by dynamic import (static import of the missing export = link failure); 3 query-path cases already pass and bound the rewrite; strip the 4 DOC_EMBEDDINGS vars (O10); live index read-only, /tmp copies. keep-going (owner, per conductor dispatch): run the phase sequence without owner round-trips, one phase per leg.
