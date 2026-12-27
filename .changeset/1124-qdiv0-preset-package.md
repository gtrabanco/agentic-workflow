---
"@gtrabanco/pi-qdiv0-agentic-workflow": minor
"@gtrabanco/pi-nan-agentic-workflow": major
"@gtrabanco/pi-core": minor
"@gtrabanco/pi-agentic-workflow": minor
---

feat(1124): the qdiv0 companion preset package and provider-namespaced profiles (`nan:*` / `qdiv0:*`)

**New package — `@gtrabanco/pi-qdiv0-agentic-workflow`** (the optional QDivZero
companion, mirror of `@gtrabanco/pi-nan-agentic-workflow` from #388):

- Two provider-namespaced profiles: `qdiv0:balanced` (the default posture — the
  DeepSeek + GLM + Qwen4-pi rungs with a preconfigured Clef 2 decision
  provider) and `qdiv0:unlimited` (the zero-credit unlimited chain). A
  `quality` posture is not shipped.
- `preset.ts` — `PROFILES` / `DEFAULT_PROFILE` / `QDIV0_MODELS` and the
  ladders obeying #942's three rules adapted to qdiv0's measured fleet (Qwen
  rows reject `minimal`/`max`, so the declared scheme is off/medium/high;
  chains end on a no-counter model; planner/reviewer family decorrelation).
- `decision-profile.ts` — the Clef 2 donation
  `{ base_url: "https://api.qdiv0.com/v1", model: "public:clef-2", auth_env_var: "QDIV0_API_KEY" }`
  (the `auth_env_var` is a NAME, never key material) with consumer switches
  defaulting to `shadow`, registered through `registerDecisionProfile`.
- `phase-batching.ts` + the generated capability record
  (15 rows, derived from `pi-qdiv0-unlimited`, never transcribed), the catalog
  snapshot, and its `derive-model-facts` generator.
- `extension.ts` registers the preset into the provider-preset seam at load
  time; the README and seven suites ship with the package.

**Breaking rename — `@gtrabanco/pi-nan-agentic-workflow` (IR6, no shims):**
`PROFILES` and every ladder key move to the provider-namespaced ids
(`nan:max`, `nan:quality`, `nan:balanced`, `nan:economy`,
`nan:no-credits-continue-working`); the default stays `nan:balanced`. The bare
`nan` chain entry still resolves the default profile, and user shadow-profile
keys (`config.profiles`) must follow the new spelling —
`docs/workflow/MIGRATION.md` carries the note.

**The preset seam — `@gtrabanco/pi-core`:** `presetProfile` gains a dedicated
profile-name grammar that accepts `provider:profile` without loosening
`COMMAND_NAME` (command names, model-route keys, profile keys stay strict);
`presetChainName` strips a provider prefix so a namespaced selection never
double-prefixes; `resolvePresetEntry` resolves a provider-prefixed profile name
to exactly its preset; the published descriptor's `presetProfile` pattern
follows. Legacy unknown-selection default fallback is preserved and pinned.

**Host-side surfaces — `@gtrabanco/pi-agentic-workflow`:** the pi README's
`presetProfile` examples move to the namespaced spelling.
