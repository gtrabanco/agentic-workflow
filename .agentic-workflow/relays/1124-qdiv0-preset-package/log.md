# Relay log — 1124-qdiv0-preset-package

## Bootstrap (2026-12-27, conductor session — feat/1124-qdiv0-preset-package)

- Pre-spec `docs/pre-spec/2026-12-27-1124-qdiv0-preset-package.md` — ELICITATION CHECK PASS (5 rows, 0 questions).
- Unit doc + planning ledgers cut (`6dc5a076d`); triage run — steps research, design, plan, implement, tests, evidence, review, docs; Fused design+plan; tier high (ci signal on publish.yml).
- Design ask (pi-web form 5200ec6f) answered 4/4 → decisions.md D1–D5 (`ca33aede`): `qdiv0:unlimited`, package name confirmed, provider purity, relay legs, #1138 (donation consumer) opened and blocked-by declared natively on #1124.
- Execution route: owner chose relay legs; baton seeded at Phase P1, leg 1 next.
- transport: pi-web (owner session) — dispatch via agentic_workflow_dispatch_relay.

## Leg 0 — bootstrap (conductor, 2026-12-27)

- Lane prep only: pre-spec, unit doc, ledgers, triage, design ask, decisions D1–D5, #1138 opened. Commits `6dc5a076d`, `ca33aede`.
- Packet seeded (charter pointer, baton Active at P1, this log); relay tiers resolved with `--global /home/agent/.pi/agent/pi-agentic-workflow.json`: execute = cheap → `qdiv0/subscription:deepseek/deepseek-v4.1-flash-1214` (off), coherence-review = strong → `qdiv0/unlimited:z.ai/glm-5.3-flash` (high); transport pi-web (auto: bridge present).
- Handoff: dispatch leg 1 (P1 — seam namespacing tests + seam).

## Leg 1 — P1 seam namespacing (2026-12-27)

- Chose slice P1 (per the baton): seam namespacing tests first, then the seam — a self-contained
  context-sized slice delivering S2, S3 and unblocking P2/P3.
- Red-first: `test(pi-core)` commit `463548bce` added the namespace cases (colon grammar accepted and
  malformed forms refused, `COMMAND_NAME` consumers stay strict; `presetChainName` strips the prefix;
  `resolvePresetEntry` resolves `provider:profile`; a namespaced selection builds the one-dot chain
  entry; unknown selection falls back to the preset default) — observed `5 failed / 38 pass` (E7).
- Green: `feat(pi-core)` commit `51f8b9b3b` — `schema.ts` scoped `PRESET_PROFILE_NAME`
  (`^[a-z0-9][a-z0-9._-]*(?::[a-z0-9][a-z0-9._-]*)?$`), `presets.ts` prefix strip + colon resolve,
  `profiles.ts` namespaced selection matched to its own preset's catalog (a namespaced entry does not
  leak into the other provider's entries and never double-prefixes). E8: pi-core 427 pass, both
  companion/host suites green, typecheck exit 0, red-first gate PASS.
- Two-provider probe confirmed AC1/AC3 semantics: `["nan:balanced","qdiv0:unlimited"]` →
  `["default","nan.balanced","qdiv0.unlimited"]`; a single-provider selection appends the other
  preset's default entry (append-default kept — D1 recorded the provider-purity point, not exhaustion).
- Record repair: the unit doc's `## Triaged steps` block was never pasted at leg 0 (lineage BLOCKED);
  pasted the `unit-route --triage` emission; `unit-lineage --stage plan` now OK; O-3/O-4 marked
  verified; unit doc validation + phase-lint unchanged PASS. Commit `d9961cc8c`.
- Finding for the record: bare `bun test tests/red-first.test.ts` times out its O4 case at the 5s
  default budget on this host (the gate walk takes ~22-30s; reproduced at base `f8e2a3a40` → pre-existing,
  not caused by the extra history rows) — the real gate runs through `run-root-suite.ts`.
- Gap noted: pi-core vendor-neutral gate rejects any whole-word `\bnan\b` in `packages/pi-core/src`
  and README — pi-core comments must use provider-neutral example spellings.
- Handoff: dispatch leg 2 (remaining P2–P5, review + docs).

## Leg 2 — P2 nan namespace rename (2026-12-27)

- Chose slice P2: rename every nan companion profile to its provider-namespaced id and
  delete the bare spellings (IR6), the direct consumer of P1's seam.
- Red-first: `4498423e6` and `192ebdf2b` added the two cases the seam needed beyond P1's
  own tests — a shipped *namespaced* catalog resolving its one-dot chain entry to its
  ladder, and the published descriptor `presetProfile` pattern accepting
  `provider:profile` — each observed failing before its implementation.
- Green: `059fdddfe` (pi-core `resolvePresetEntry` matches a member by its namespaced id
  and strips the prefix to the resolver), `7769312f0` (nan `preset.ts` + README + 5
  suites to the `nan:<name>` catalog), `01aca55f8` (descriptor grammar, `extension.ts` +
  `agentic-workflow.config.json` re-pinned), `c1e144c84` (`MIGRATION.md` 2026-12-27 note,
  pi README `presetProfile` example).
- Decision (recorded in the code, not a new doc): the profile catalog's ids are the
  namespaced `nan:<name>` spellings, and `profileName()` folds a bare or namespaced
  spelling onto its catalog member; the resolver still receives the bare profile segment
  (`balanced`) so `PROFILE_LADDERS` keys stay the segment the seam hands over.
- Checks (E10): nan 139 pass / 0 fail, pi-core 429 pass / 0 fail, provider-presets +
  config-schema-preset-profile 44 pass, config-extension 3 pass, pi-core typecheck exit 0,
  pi-agentic-workflow 1054 pass, `red-first` PASS, `phase-lint` PASS, `unit-lineage` OK,
  `unit-doc validate` ok. Retirements census: no bare profile-name match.
- Obligations: O-2 and O-11 marked verified; Next refreshed to P3.
- Handoff: dispatch leg 3 (remaining P3–P5, review + docs).

## Leg 3 — P3 qdiv0 companion package (2026-12-27)

- Chose slice P3: build the `@gtrabanco/pi-qdiv0-agentic-workflow` companion —
  the 14th workspace member — mirroring the nan package's shape.
- Built: `src/preset.ts` (`PROFILES` = `qdiv0:balanced` + `qdiv0:unlimited`,
  `DEFAULT_PROFILE` = `qdiv0:balanced`, `QDIV0_MODELS` 15 runged members,
  `PROFILE_LADDERS` obeying #942's three rules adapted to qdiv0 — Qwen rows
  reject `minimal`/`max`, so the declared scheme is off/medium/high; GLM
  planner/reviewer vs DeepSeek executor), `src/decision-profile.ts` (Clef 2
  donation `{ base_url, model: public:clef-2, auth_env_var: QDIV0_API_KEY }`,
  switches shadow/disabled, `registerQdiv0DecisionProfile`), `src/phase-batching.ts`
  + generated `src/model-capabilities.generated.ts` (15 rows, pin
  `pi-qdiv0-unlimited@1.11.4`), `src/extension.ts`, `catalog/qdiv0-catalog-2026-12.jsonc`,
  `scripts/derive-model-facts.ts`, `README.md`, 7 suites.
- Design points recorded in the code: the free chain is the four runged
  unlimited models (so `freeChain()` stays ≤ the 4-rung `MAX_MODEL_CHAIN`);
  `unlimited:fusion` and `unlimited:qwen/qwen4-35b` are catalog-only held in the
  snapshot; the provider publishes `cacheMode: "unmeasured"` for every row, so
  the phase-batching policy fails closed on `cache-posture-unmeasured` (honest).
- Red-then-green: first full run 65 pass / 5 fail (E11); green 72 pass / 0 fail
  (E12). Implementation commits `1801abdd1` (suites), `e14afb11a` (package),
  `3ac8a3b8d` (bun.lock + path-protection rows), `d61acb478` (evidence/ledger).
  Also repaired the pre-existing `unit-lineage` print-drift (the `Triaged steps`
  block's `relay: active (leg 1)` → `leg 3`, dropped the retired `Fused:` line).
- Checks: qdiv0 72/0, derive check identical, qdiv0 typecheck 0 errors, nan 139/0,
  pi-core 429/0, vendor-neutral 3/0, phase-lint PASS, unit-lineage OK, unit-doc ok.
- Note for successor: **the version-parity gate is RED** (`companion-row-missing`)
  for the new package until P4 adds the CHANGELOG.md companion row + changeset.
- Handoff: dispatch leg 4 (P4 host-side surfaces, then P5).

## Leg 4 — P4 host-side surfaces + P5 verification (2026-12-27)

- Chose slice: P4 (the baton's remaining host-side surfaces) then P5 (full
  verification) — the two remaining tasks before the relay's final review.
- Red-first: `a73ebe9ce` added the qdiv0 cases to `tests/release-workflows.test.ts`
  (observed 9 fail: the qdiv0 job absent, the job-name matcher blind to a
  digit-bearing name, the rendered count 13 vs 14, the version-parity gate red).
- Green: `25ede3e69` added the `qdiv0-publish` job to `publish.yml` (chain
  `needs: [pi-publish]`, mirror of nan-publish) + widened the job-name matcher
  to `[-a-z0-9]`; `c3adbd91c` shipped the `.changeset/1124-qdiv0-preset-package.md`
  intent, the CHANGELOG companion row + package CHANGELOG, the 14 counts
  (README.md + docs/workflow/README.md), PACKAGES/CAPABILITIES/CONFIG/MIGRATION,
  the regenerated `docs/generated/` + ROADMAP row, `scripts/local-gate.ts`
  (TYPECHECK_PACKAGES + `pi-qdiv0-suite-bun` step + selection) and
  `tests/typescript-patterns.test.ts` PACKAGES; `8f6b108b2` recorded E13/E14 and
  marked O-9/O-10 verified; `fbf6340ba` recorded E15 + P5.
- P5 verified the whole unit: pi-core 429/0, qdiv0 72/0, nan 139/0, pi-agentic
  1054/0, vendor-neutral 3/0, typecheck 0 errors across the six packages,
  version-parity PASS, docs-generate PASS, unit-lineage OK, secret-scan /
  temp-hygiene / rigidity-review PASS. AC2 census clean.
- Decisions: the changeset declares nan **major** (the breaking `nan:*` rename)
  and qdiv0 **minor** (first release); the `qdiv0-publish` job copies
  nan-publish's shape; the release-workflows matcher widened to accept a digit
  in a job name.
- Pre-existing environment gap (not this change): `root-suite` bails at
  `tests/bench-aot.test.ts` on the absent gitignored
  `packages/agentic-workflow/dist-compile/agentic-workflow` binary (reproduced
  at base with a clean tree).
- Review: pending. Implementation (P1–P5) is complete; the relay's
  fresh-context final review is the remaining gate. Also pending: the delivery
  ladder (push + PR with `Closes #1124` + review receipt at the PR head).
- Handoff: dispatch leg 5 (the fresh-context final review of the whole relay
  result; then the delivery ladder).
