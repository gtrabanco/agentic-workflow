# Baton — 1124-qdiv0-preset-package

State: Active
Legs: 1 → 2
Phase: P2
Location: branch `feat/1124-qdiv0-preset-package` @ d9961cc8c
Progress: P1 landed (seam namespacing tests red then seam green): the `presetProfile`
entry grammar accepts `provider:profile` (`schema.ts` scoped regex; `COMMAND_NAME`
untouched), `presetChainName` strips a provider prefix (no double prefix),
`resolvePresetEntry` resolves the colon spelling, and `presetEntries` (`profiles.ts`)
matches a namespaced selection entry to its own preset's catalog and builds the one-dot
chain entry. Two-provider probe verified: `["nan:balanced","qdiv0:unlimited"]` →
`["default","nan.balanced","qdiv0.unlimited"]`, single-provider selection appends the
other preset's default (append-default fallback). The unit doc's `## Triaged steps`
block (never pasted at leg 0) is now pasted; lineage OK; O-3/O-4 marked verified.
Evidence: `docs/features/1124-qdiv0-preset-package/SPEC.md` `## Log` E7 (red), E8 (green) — never copied here.
Gaps: P2 nan rename (`nan:*` spellings, PROFILES/PROFILE_LADDERS keys, bare names deleted, README/docs-parity),
P3 qdiv0 package, P4 host-side surfaces (console, changeset, publish.yml, counts, CONFIG/MIGRATION docs),
P5 full verification; AC1–AC6 unverified; review + docs steps owed after the phases.
Notes for successor: `bun test tests/red-first.test.ts` O4 case times out at the 5s
default budget on this host (the gate itself takes ~22-30s; pre-existing at base
f8e2a3a40, not a finding) — the real gate runs via `run-root-suite.ts`. pi-core
vendor-neutral gate refuses any `\bnan\b` token in `packages/pi-core/src` and README
(use provider-neutral example spellings in pi-core comments).
Checks (leg 1): pi-core `bun run test` 427 pass / 0 fail · `bun check -p packages/pi-core/tsconfig.json` exit 0 ·
nan `bun run test` 138 pass · pi-agentic-workflow `bun run test` 1054 pass · `bun scripts/red-first.ts` PASS ·
`phase-lint` PASS (all P1–P5, unchanged fingerprint) · `unit-lineage --stage plan` OK ·
`unit-doc 1124-qdiv0-preset-package validate` ok.
Review: pending
Blockers: none
