# Baton — 1138-decision-profile-consumer

State: Active
Legs: 1 → 2
Phase: P4
Location: branch `feat/1138-decision-profile-seam` @ 1653c94a3 (head after leg 1)
Progress: **P1, P2, P3 green and evidenced** (E5–E14; obligations O1/O2/O3/O4/O6/O7 verified, O5 n/a-evidenced).
- P1 — `packages/pi-core/src/config/decision-materialization.ts` (planDecisionDefaultOn / applyDecisionDefaultOn, `DECISION_DIRECT_ENV` = `AGENTIC_WORKFLOW_SIGNAL_{BASE_URL,MODEL,API_KEY}`, withhold ladder, self-exported withdrawal), subpath export + barrel; suite `packages/pi-core/test/decision-materialization.test.ts` (11 pass), AC6 qdiv0 byte-scan row in `test/vendor-neutral.test.ts`; pi-core full suite 441 pass, typecheck clean.
- P2 — `resolveDecisionProvider(section, env)` in `packages/agentic-workflow/src/signalone/templates.ts` carries the env fallback behind operator config; `index.ts` passes the run env; `ProducerResolution` dead `source` field dropped. Suite `test/producer-signalone.test.ts` 48 pass; crate full suite 4034 pass, typecheck clean.
- P3 — `packages/pi-qdiv0-agentic-workflow/src/extension.ts` `applyQdiv0DecisionDefault()` after `registerQdiv0DecisionProfile()` (env trio export, once-per-process detail line); README documents the reach; suite `test/decision-donation.test.ts` 11 pass, package suite 77 pass, typecheck clean.
Evidence: `docs/features/1138-decision-profile-consumer/SPEC.md` `## Log` E5–E14 and the obligations table (never copied here).
Gaps: **P4 — verification** remains: run AC1–AC7 end-to-end as one pass (`bun scripts/local-gate.ts --jobs 4`), docs currency (README/PACKAGES.md wording), a `.changeset/*.md` release intent for the touched packages (`@gtrabanco/pi-core`, `@gtrabanco/agentic-workflow`, `@gtrabanco/pi-qdiv0-agentic-workflow`), and the path-protection receipt in SPEC. Then the fresh-context coherence review leg (owner answer D9), then the final ladder (push + PR `Closes #1138` + `/review-change` receipt) before `State: Complete`.
Checks: per-phase validators green (E6/E7/E8/E11/E12/E14); `runner test-obligation-tags` PASS 87 suites · `bun scripts/red-first.ts` PASS 49 pairs · `bun scripts/structural-sibling-pins.ts` exit 0 · `bun packages/pi-core/scripts/capabilities.ts --check` no drift · `runner phase-lint` PASS · `runner unit-doc … validate` ok (all at 1653c94a3). `runner relay check 1138-decision-profile-consumer` → PASS.
Review: pending (fresh-context coherence review leg is still ahead — leg 5 per D9; P4 leg comes first)
Blockers: none
