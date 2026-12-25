# planning-evidence — 1109-pi-core-extract

One row per Engineering claim the SPEC's Engineering half makes (shape owner:
`skills/pre-execution-review/references/LEDGERS.md` §1). An unsampled
assumption is `unknown` with an owner, never a silent citation.

| id | claim | source | provenance | certainty | affected-decision-or-obligation |
|---|---|---|---|---|---|
| PE-001 | `conductor/`, `config/`, `guards/`, `hooks/`, `routing/`, `stateflow/` carry zero host imports (`@earendil-works/*`, `pi-tui`); coupling lives in `extension/` (3 files of 19) and `settings/picker.ts` | coupling scan, 2026-12-25: `rg -l '@earendil-works|pi-tui' packages/pi-agentic-workflow/src` → `src/extension/{index,subagents,subagents-entry}.ts`, `src/settings/picker.ts` | repository | confirmed | AC1 (P2/P7 scope) |
| PE-002 | the crate owns the SystemOne client (`packages/agentic-workflow/src/signalone/`); the pi package wires only the producer leaf and the donation seams | `rg -ln signalone packages/agentic-workflow/src` → `src/signalone/index.ts`, `src/runner/runner-commands.ts`; pi package `rg -l 'signalone' src` → none | repository | confirmed | D1 (signals re-export), P8 |
| PE-003 | the pi package's public surface is the `pi` manifest key (extensions/skills/prompts), `files`, and `agentic-workflow.config.json` (contract `config-extension@1`) | `packages/pi-agentic-workflow/package.json` lines 23–39 | repository | confirmed | D2, AC2 |
| PE-004 | all three current source packages carry `version: 5.0.3`; the parity gate derives its trigger set from the tree, so a new `packages/pi-core` member inherits it | `package.json` of the three packages; `scripts/version-parity-gate.ts` (`evaluateContentAll` over `packages/*/package.json`) | repository | confirmed | AC5, P9 |
| PE-005 | the schema package publishes 18 JSON-Schema projections and ~54 vocabulary consts from `src/`; the `capabilities@1` export + projection lands in the same pattern | `ls packages/agentic-workflow-schema/src`; `rg -c 'export const' src/vocabularies.ts` → 54; `package.json` `exports` list | repository | confirmed | P5, AC3 |
| PE-006 | red-first ordering is enforced by `scripts/red-first.ts` (IR4) — a new suite lands alone (red commit) before its implementation, and a case line added to an existing suite commits alone | AGENTS.md Working rules; `scripts/red-first.ts` | repository | confirmed | P4, AC5 |
| PE-007 | the pi package's test estate is 118 suites; moved families (telemetry, conductor, config, guards, hooks, routing) travel with their modules | `ls packages/pi-agentic-workflow/test | wc -l` → 118 | repository | confirmed | P2/P8 scope |
| PE-008 | the donation validators in `config/presets.ts` reject loudly (TypeError with the field named); the decision-profile seam mirrors that shape | `rg -n 'rerankProfile must be an object' packages/pi-agentic-workflow/src/config/presets.ts` | repository | confirmed | O9, P8 |
| PE-009 | the adapter's SettingsUi seam (`routing/types.ts`) and the picker's Pi-free filter live separable; rendering stays host-side | `src/settings/picker.ts` header comments; `src/routing/types.ts` `SettingsUi` | repository | confirmed | P7, S9 |
| PE-010 | the host's SettingUrl/windowed-picker requirement vocabulary is pi-tui's `fuzzyFilter` — the interface stays in core, the host binding stays host-side | #1109 Open-questions note; picker header (verified exported since pi-tui 1.1.0 against pinned 1.4.0) | repository | confirmed | P7, S9 |
