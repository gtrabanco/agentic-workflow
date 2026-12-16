# Baton — 812-review-system-fold

State: Active
Legs: 3 → 4
Phase: P5
Location: branch `feat/812-review-system-fold` @ 9ac44ae13
Progress: P4 (slice 9 producer side) landed — `init-workspace` now offers the gate-receipt handshake script consent-gated: BOOTSTRAP_WRITE.md step 17 (emit `scripts/local-gate.<ext>` speaking the `--json <path>` handshake writing `local-gate-result@1`, amend the guide's `gate receipt` line in §Commands, a no keeping the recorded absence `gate receipt | none`, an existing owner script never overwritten; report step renumbered 18), UPGRADE.md step 6 additive counterpart, SKILL.md §Guardrails consent-gated bullet; the six-field producer rule stays owned by `LEDGERS.md` §The producer; skill-context budgets re-based. Both sides of #954 are now in the tree (consumer P3, producer P4). Earlier: P3 (slice 9 consumer side @ 2804d7d31), P2 (slice 6 audit table), the design+plan pass (P1, ce56d706b).
Evidence: `docs/features/812-review-system-fold/SPEC.md` · its `## Log` `E` lines (E11/E12 for this leg), never copied here
Gaps: P5–P12 unexecuted (P5 = slices 7+8 shared measurement campaign, next: `/flow`-style harness run + ATTRIBUTION rows + ladder edit); `bun scripts/version-parity-gate.mjs --content` still FAILs (`shipped-content-version`: packages/agentic-workflow + pi-agentic-workflow ship changed content under `skills/` with no version bump) — a `.changeset/*.md` declaring both packages is owed at the release step (P12); nothing has been pushed yet (no upstream), so the pre-push gate is not due until then; pkg 812's roadmap row slug is still `ceremony-re-measure` vs the unit folder `review-system-fold` — a `roadmap-settle` slug-mismatch the emitter re-slug at P12 owns
Checks: 6-suite impact set + gate-producer-drift green (E12: check-skill-context 1, promise-coherence 44, shared-doc-merge 18, skill-parity 8, guide-split 17, gate-producer-drift 13) · `skill-lint` PASS 0 findings · `docs-generate --check` PASS · `skill-context` + `--routes` PASS · `phase-lint` PASS · `unit-doc validate` ok · `normative-drift` 24 + `doc-discipline` 21 + `inviolable-rules` 18 + `skill-surface-counts` 9 green · `verify` names only the remaining planned obligations (P5–P12)
Review: pending
Blockers: none
