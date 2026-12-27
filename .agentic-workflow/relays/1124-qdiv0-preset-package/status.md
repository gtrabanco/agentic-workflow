# Baton — 1124-qdiv0-preset-package

State: Active
Legs: 2 → 3
Phase: P3
Location: branch `feat/1124-qdiv0-preset-package` @ 5bbf6fdf9
Progress: P1 + P2 landed. P2 (nan namespace rename) shipped: `PROFILES` = `nan:max`,
`nan:quality`, `nan:balanced`, `nan:economy`, `nan:no-credits-continue-working`;
`DEFAULT_PROFILE` = `nan:balanced`; `PROFILE_LADDERS` keys renamed; bare profile
spellings deleted (IR6); `profileName()` folds a bare or namespaced id onto its
catalog member and `ladderFor()` also reads a compound chain segment
(`nan.balanced` → `balanced`); the seam's `resolvePresetEntry` now matches a
catalog member's namespaced id and hands the resolver the *bare* segment; the
published descriptor (`agentic-workflow.config.json` + `extension.ts`) gained the
namespaced `presetProfile` pattern; nan README/docs-parity and pi README examples
moved to the colon spelling; `docs/workflow/MIGRATION.md` gained the 2026-12-27
breaking-rename note (user shadow-profile keys renamed).
Evidence: unit doc `## Log` E9 (red) / E10 (green) — never copied here.
Checks (leg 2): nan `bun run test` 139 pass / 0 fail · pi-core `bun run test`
429 pass / 0 fail · provider-presets + config-schema-preset-profile 44 pass ·
config-extension 3 pass · pi-core typecheck exit 0 · pi-agentic-workflow
`bun run test` 1054 pass · `bun scripts/red-first.ts` PASS · `phase-lint` PASS
(fingerprint unchanged) · `unit-lineage --stage plan` LINEAGE OK ·
`unit-doc 1124-qdiv0-preset-package validate` ok · Retirements census clean
(no bare profile-name match in nan src/test/README).
Obligations: O-2, O-3, O-4, O-11 verified; O-1 (AC1 both-registered) verified
in P1's two-provider probe but the both-registered *suite* is P3's — still `planned`.
Gaps: P3 (the `@gtrabanco/pi-qdiv0-agentic-workflow` member: catalog snapshot,
`preset.ts` with `qdiv0:balanced` + `qdiv0:unlimited` ladders per #942's rules,
`derive-model-facts` capability record, Clef 2 decision donation via
`registerDecisionProfile`, extension entry, README, suites incl. both-registered
mirror), P4 (host-side: settings-console spellings, `.changeset/`, `publish.yml`
`qdiv0-publish` job, package-count rendered rows, CONFIG.md/MIGRATION.md docs),
P5 (full verification). AC1–AC6 unverified; review + docs steps owed after P3–P5.
Notes for successor: pi-core vendor-neutral gate refuses any `\bnan\b` word in
`packages/pi-core/src` and README (use `acme:` example spellings). `bun test
tests/red-first.test.ts` O4 case times out at the 5s default on this host
(pre-existing at base f8e2a3a40; the real gate runs via `run-root-suite.ts`).
`D5`/#1138: the Clef 2 donation (AC5) is partial until #1138's pi-core consumer
lands — do not block P3/P4 on it, record the partial delivery.
Review: pending
Blockers: none
