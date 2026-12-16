# Baton — 812-review-system-fold

State: Active
Legs: 2 → 3
Phase: P4
Location: branch `feat/812-review-system-fold` @ 2804d7d31
Progress: P3 (slice 9 consumer side) landed — `declaredGateAbsence` reads the unit doc's `## Log` `G` entries (a mark with no `manifest <sha>` slot naming the absence), `receiptGateOutcome(result, {absence})` answers `n/a` on `missing` (never a fabricated receipt — `stale-manifest`/`invalid`/`degraded` stay `fail`), `gateReport` admits `n/a` and `auditVerdict` stops blocking on it, `gateReceiptGate`/CLI `--unit` thread the unit; `audit-pr` SKILL.md + 01_MERGE_GATES.md + crate README state the branch (old unconditional `missing → BLOCKER` retired); skill-context budgets re-based; O13 verified. Earlier: P2 (slice 6 audit table), the design+plan pass (P1, ce56d706b).
Evidence: `docs/features/812-review-system-fold/SPEC.md` · its `## Log` `E` lines (E9/E10 for this leg), never copied here
Gaps: P4–P12 unexecuted (P4 = slice 9 producer side, next); the relay packet's `dispatch` line reads unresolved only because the host routing config is not passed by default — with `--global ~/.pi/agent/pi-agentic-workflow.json` it resolves (leg 3 · tier cheap · model nan/deepseek-v4-flash · thinking off); `bun scripts/version-parity-gate.mjs --content` now FAILs (`shipped-content-version`: packages/agentic-workflow + pi-agentic-workflow ship changed content with no version bump) — a `.changeset/*.md` declaring both packages is owed at the release step (P12); nothing has been pushed yet (no upstream), so the pre-push gate is not due until then; pkg 812's roadmap row slug is still `ceremony-re-measure` vs the unit folder `review-system-fold` — a `roadmap-settle` slug-mismatch the emitter re-slug at P12 owns (pre-existing from the fold umbrella)
Checks: `bun test packages/agentic-workflow/test/audit-pr-receipt.test.mjs` · exit 0 · 41 pass (E9) · `audit-pr-gate evaluate` CLI end-to-end: absent mark → `n/a` + MERGE-READY, bare mark → `fail: missing` + BLOCKED (E10) · impact set (10 suites incl. audit-pr-tier-gate, gate-receipt, check-skill-context, machine-ledger-policy, promise-coherence, shared-doc-merge, skill-parity, guide-split) green · `docs-generate --check` PASS · `skill-context` + `--routes` PASS · `phase-lint` PASS · `unit-doc validate` ok · `verify` names only the remaining planned obligations (P4–P12)
Review: pending
Blockers: none
