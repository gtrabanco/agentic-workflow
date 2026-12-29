# Charter — 1040-test-diet-coverage-floor

Goal: make the test diet two machine-enforced clamps — the ratio ladder that
exists + the new coverage floor (`coverage-diet@1` inside `test-budget`: 80%
line floor / 90% ideal on real `src/`, `dist/` excluded; fail-closed
`coverage-under-floor` / `exemption-ungrounded` refusals; ground-bearing
exemptions on the closed `COVERAGE_EXEMPTION_GROUNDS` vocabulary) — wire the
`--check` mode into the local gate's offline step + pre-push budget, re-register
the stale `scripts/coverage-baseline.json` by recorded decision, remediate the
host packages (pi-nan → schema → pi (calibration pilot) → pi-core → aw) to
≤20% ratio / ≥80% lines, add the product-audit fuga-detector posture, and ship
the same rules as product (template page, TESTS.md contract, product pin,
normative-surfaces row).

The plan and the finish line live in the unit doc:
`docs/features/1040-test-diet-coverage-floor/SPEC.md` — its
`## Acceptance criteria` (frozen ac-hash
`9934e7bea4592fcb2a824fd26dad27de5cc8a160e9042fe210c0a5ed3b040e07`) is the
finish line; tasks P1–P14, phase-lint PASS (fingerprint
`430b44d19fe66bdcbddebcdc6796212e9c905e3e3c04a38c679e0b47e7fcb6fc`).

Scope boundaries: the unit doc's `## Non-goals` (referenced, never restated
here); decisions D1–D12 in `docs/features/1040-test-diet-coverage-floor/decisions.md`
stand (exemption carrier `packages/<pkg>/coverage-exemptions.json`; receipt
keeps `contract: test-budget@1` and grows coverage fields additively, no shim —
IR6; gate step `test-economy-diet` treeState offline; pi-core joins the
remediation; the 8 possibly-dead pi modules re-derived from the tree, never the
issue's list; posture wording per D11). Tracked issue: #1040 — the PR closes it
via `Closes #1040`; parent tracker #1024 (5.1.0) reads the roadmap row. The
release-train duties ride P1 (schema minor changeset) per the plan.

Out of scope (binding): no assertion weakened/deleted/skipped (IR3); red-first
unchanged; obligation tags unchanged; no new runner verb; no coverage-coupon
games — measurement excludes only generated `dist/`.
