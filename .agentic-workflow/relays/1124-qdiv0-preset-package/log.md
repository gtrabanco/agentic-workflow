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
