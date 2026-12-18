# Baton — 748-progressive-loading-second-pass

State: Active
Legs: 14 → 15
Phase: P15
Location: branch `feat/748-progressive-loading-second-pass` @ a0f4f3bcf
Progress: leg 14 ran the final coherence review and closed AC8.

Coherence review (leg 14) — no blocker. Re-checked at HEAD `e8096eec4`:
AC1 four targets strictly lower like-for-like (fold-findings 7,722 → 6,359 ·
init-workspace 8,197 → 7,573 · execute-phase 5,725 → 5,327 · log-session
3,286 → 2,755); AC5 route ceilings re-derived from the manifest, zero failures;
AC6 one-hop counts FOLD_DELETE 1 · FOLD_CLAIMS 1 · JOURNAL 1 (grown FOLD_PROCESS
6, EXECUTION_CONTRACT 2); negative-capability pins hold (`swept: /` and
`14 sections` 0 hits); `runner skill-context` PASS 39 · `--routes --json`
failures [] · `--documents` PASS; phase-lint PASS 14 phases fingerprint
`fd94dc21`; unit-doc validate ok:true; changeset lint exit 0; skill-lint
PASS 0 findings; relay check PASS fingerprint `cea750009fb0e211`.

AC8 closed (E25/G2 in the unit doc): after a quiet-box window the gate ran
green twice with identical code — `bun scripts/local-gate.mjs --jobs 1` exit 0
(all 20 steps PASS, corpus-delta-check solo-retry green 89.8s), then the
receipt route default-jobs `gate-receipt run` exit 0 **verdict pass** (20
passed, 0 failed, 0 skipped), `gate-receipt verify` current. No code change;
G1's environment-blocked diagnosis held. The receipt JSON is gitignored
(carrier holds the evidence; signed bytes reproduce from the manifest).

Remaining: lane closure only — leg 15 (P15): the docs step per LANE_FLOW, then
the PR against `main` for unit 748, then `runner relay closeout` and stop. No
open AC; AC1–AC8 all satisfied.

Checks: `runner gate-receipt run` verdict pass (20/20) at `e8096eec4` ·
`gate-receipt verify` exit 0 · `runner skill-context` PASS 39 · `--routes
--json` failures [] · `--documents` PASS · `runner unit-doc … validate`
ok:true · `runner phase-lint` PASS (fd94dc21) · `bun scripts/lint-changeset.mjs`
exit 0 · `bun scripts/skill-lint.mjs` PASS · `bun test
tests/corpus-delta-check.test.mjs` 43/43 (69s and 113s runs) · `runner relay
check` PASS.

Blockers: none.

Note: PATH bun is 1.4.5 while `.bun-version` pins 1.5.0 — corpus-delta-check
passes with 1.4.5 too when the box is quiet (43/43), so the note in the leg-13
baton was load, not bun drift.
