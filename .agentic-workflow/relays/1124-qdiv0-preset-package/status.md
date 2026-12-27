# Baton — 1124-qdiv0-preset-package

State: Active
Legs: 3 → 4
Phase: P4
Location: branch `feat/1124-qdiv0-preset-package` @ 6d10d6e36
Progress: P1 + P2 + P3 landed. P3 shipped `@gtrabanco/pi-qdiv0-agentic-workflow` —
the 14th workspace member (`packages/pi-qdiv0-agentic-workflow/`):
`src/preset.ts` (`PROFILES` = `qdiv0:balanced` + `qdiv0:unlimited`,
`DEFAULT_PROFILE` = `qdiv0:balanced`, `QDIV0_MODELS` = 15 runged members,
`PROFILE_LADDERS` with the three #942 rules adapted — chains end on a
no-counter model, thinking declared off/medium/high only, GLM planner/reviewer
vs DeepSeek executor; the `quality` posture is not shipped), `src/decision-profile.ts`
(`QDIV0_DECISION_PROFILE` = `{ base_url: https://api.qdiv0.com/v1, model: public:clef-2,
auth_env_var: QDIV0_API_KEY }`, `QDIV0_DECISION_SWITCH_DEFAULTS` shadow+disabled,
`registerQdiv0DecisionProfile`), `src/phase-batching.ts` + generated
`src/model-capabilities.generated.ts` (15 rows, pin `pi-qdiv0-unlimited@1.11.4`),
`src/extension.ts`, `catalog/qdiv0-catalog-2026-12.jsonc`, `scripts/derive-model-facts.ts`,
`README.md`, 7 suites. `bun.lock` registers the member; `decisions.md` carries the
P3 path-protection rows; the `Triaged steps` block re-pinned to `relay: active (leg 3)`
(unit-lineage OK again).
Evidence: unit doc `## Log` E11 (red) / E12 (green) — never copied here.
Checks (leg 3): qdiv0 `bun run test` 72 pass / 0 fail (7 files) + derive check
`identical` · qdiv0 `bun check` 0 errors · nan 139 pass · pi-core 429 pass ·
vendor-neutral 3 pass · `phase-lint PASS` · `unit-lineage --stage plan` LINEAGE OK ·
`unit-doc validate` ok.
Decisions recorded in the code (no new decisions.md row needed):
- the qdiv0 free chain is the four runged `unlimited:*` models (glm-5.3-flash,
  qwen4-35b-pi, qwen3.6-35b, qwen-3.8-27b) — `unlimited:fusion` and
  `unlimited:qwen/qwen4-35b` stay catalog-only held rows (recorded in the
  snapshot with a reason), so `freeChain()` stays ≤ the 4-rung MAX_MODEL_CHAIN;
- the provider publishes `cacheMode: "unmeasured"` for every qdiv0 model, so the
  phase-batching policy fails closed on `cache-posture-unmeasured` for every
  shipped row (honest — the provider states no cache economics);
- `deepseek-v4.1-flash-1214` and `openai/gpt-6-luna` are held (catalog-only) in
  the snapshot with a reason (the temporary promotion / the pricier sustainable top).
Gaps: **the version-parity gate is RED for the new package** (`companion-row-missing`
— no CHANGELOG.md companion row yet) until P4 lands the CHANGELOG row + changeset.
P4 host-side surfaces remain: CHANGELOG.md companion row for `@gtrabanco/pi-qdiv0-agentic-workflow`
5.0.3 + `.changeset/` intent, `publish.yml` `qdiv0-publish` job chained
`needs: [pi-publish]` (+ `tests/release-workflows.test.ts` rows; that suite
currently counts 5 dist-tag promotions / 6 npm-version-gate occurrences — the new
job moves those counts), the rendered package counts (README.md:30 +
docs/workflow/README.md:36 "13 companion npm packages" → 14; the AGENTS.md
`count:packages` rendered-facts rows), docs/workflow/PACKAGES.md (+ the package
table), docs/workflow/CONFIG.md namespaced examples, docs/workflow/MIGRATION.md
note for the qdiv0 package introduction, `scripts/local-gate.ts`
(TYPECHECK_PACKAGES + a `pi-qdiv0-suite-bun` synthetic suite step) and
`tests/typescript-patterns.test.ts` PACKAGES list (+ `scripts/coverage-baseline.json`
if the gate reads it), `docs/generated/` regeneration if the package count is
projected. Then P5 full verification.
Notes for successor: the pi-qdiv0 package's `devDependencies` names `pi-qdiv0-unlimited`
(unscoped — that is the published name, `npm search pi-qdiv0` confirms
`pi-qdiv0-unlimited@1.11.4`). The new package's suites read `dist/`, so
`bun run build` must run before testing (the package's own `test` script does that).
`D5`/#1138: the Clef 2 donation (AC5) is partial until #1138's pi-core consumer
lands — record the partial delivery, do not block P4/P5 on it.
Review: pending
Blockers: none (version-parity gate red is P4's expected close-out)
