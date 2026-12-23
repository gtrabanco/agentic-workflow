# Log — 444-decision-substrate

## Leg 0 (bootstrap)
- 2026-12-23 — packet created after the plan froze (owner answered "relay legs" in-session at the lane's relay seam): charter → unit doc pointer + ac-hash `b6c2170d…`; baton seeded `State: Draft — awaiting approval`, `Legs: none → 1`, `Phase: P1` @ `05a3497493`; plan commit `05a349749` (pre-spec, unit doc, planning ledgers; phase-lint PASS 9/9; unit-doc validate clean). `relay check` run before dispatch.

## Leg 1 (P1 — wire-contract vocabularies)
- 2026-12-23 — chose P1 (the first triaged phase, no prior code): the SystemOne wire contract as schema-package code (`packages/agentic-workflow-schema/src/decision-model.ts`, exported from the package root).
- Decisions: the closed sets publish one home each (IR1) — `DECISION_QUESTION_KINDS` (noul/choice/score), `DECISION_DEGRADATION_CAUSES` + total `DECISION_DEGRADATION_FALLBACKS` (below-threshold → human-question, the three network/parse causes → deterministic-fallback), `DECISION_CONSUMER_SWITCHES` (on|off|shadow), `DECISION_CONSUMERS`, `DECISION_ESCALATION_TARGETS`, `DECISION_PROVIDER_FIELDS`/`validateDecisionProviderEntry` (auth is an env-var NAME `^[A-Z][A-Z0-9_]*$`), `DECISION_REQUEST_LIMITS` (≤64 questions, 16k state tokens, 1 in flight, 50 s, ~1 s 429 retry), `validateDecisionTemplate` (strict, unknown keys at their path, threshold (0,1], escalation mandatory, option count bound), `decisionOptionSetOf`.
- Commits: `cfe437730` (red suite alone — 14 cases observed failing on the missing export), `2bc7484be` (implementation + index export + unit-doc E7/E8/P2 lines).
- Checks: schema suite 1276 pass / 0 fail (69 files); `bun check -p tsconfig.test.json` clean; crate `bun check` clean (440 files); `config-cli` 26 pass; `red-first.ts` PASS (0 findings, 49 pairs); `runner phase-lint` PASS; `runner unit-doc validate` ok; `docs-generate --check` DRIFT and `ac-hash` stale were both already so at the frozen commit.
- Log/status: baton to `Legs: 1 → 2`, `Phase: P2`, `Location @ 2bc7484be`.
- Next: leg 2 takes P2 (the `decisions` config section on `BASE_CONFIG_SECTIONS`).
- 2026-12-23 — Leg 2 dispatched on transport: pi-web (auto: bridge present)

## Leg 2 (P2 — the `decisions` config section)

- 2026-12-23 — chose P2 (next triaged phase; leg 1's baton named it): the `decisions` base section on the unified config, `BASE_CONFIG_SECTIONS` entry + schema + refinement + the statusable projection (`config.schema.json`, `docs/workflow/CONFIG.md`).
- Decisions: the section schema renders the provider formula's *shape* only (`anyOf` [null, object with `base_url`/`model`/`auth_env_var`], auth pattern `^[A-Z][A-Z0-9_]*$`, base_url `^https?://`); the field-level refusals come from `validateDecisionProviderEntry` (decision-model.ts, one owner, IR1) through a `refine` that runs beside the schema cloud — `validateSectionValue` used to run refinements only when the cloud was empty, and `anyOf` gives one generic line, so a provider fault would have named the wrong path. Consumer names and switches are rendered from `DECISION_CONSUMERS` / `DECISION_CONSUMER_SWITCHES` (no restated list). The P2 task's `{ provider, model, auth_env_var }` flat shape was rejected: it contradicts the task's own "provider formula `{ base_url, model, auth_env_var }` per-entry", ND2, and leg 1's `DecisionProviderEntry` — the provider formula is a nested `provider` object (the section's two keys are `provider` and `consumers`).
- Commits: `879903d63` (red suite alone — 6 new `config-contract` cases + 3 `config-cli` cases observed failing on the unknown `decisions` path), `a62c35a42` (implementation: `config.ts` schema + refine + export, `config.schema.json` regenerated, `CONFIG.md` row), `06cfc2567` (unit-doc E9/E10/P3 log lines).
- Checks: schema suite 1282 pass / 0 fail (69 files); `config-contract` 41 pass; `config-cli` 30 pass; crate typecheck clean (440 files), schema typecheck clean (39 files); `generate-config-schema --check` current; `red-first.ts` PASS; phase-lint PASS; `docs-generate --check` DRIFT and `ac-hash` stale unchanged from the frozen commit.
- Log/status: baton to `Legs: 2 → 3`, `Phase: P3`, `Location @ 06cfc2567`.
- Next: leg 3 takes P3 (the `signal` producer in the crate).
