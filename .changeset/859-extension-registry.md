---
"@gtrabanco/agentic-workflow": minor
"@gtrabanco/agentic-workflow-schema": minor
"@gtrabanco/pi-agentic-workflow": patch
---

feat(859): the consent-gated extension registry — project-declared extensions register runner subcommands

`src/runner/extensions.mjs` loads the project's extensions after two gates: the unified config's `extensions` section (shipped off, one consent entry per directory under `.agentic-workflow/extensions/<name>/`) and the module's own `register` export. Discovery is name-ordered and deterministic; each extension answers one declared state — `loaded`, `inert` (consent withheld, naming the file to edit), `degraded` (a descriptor defect, every reason joined), `refused` (the seam declined the registration) or `failed` (the module's own error) — and never throws at a caller. The descriptor contract is versioned and published (`EXTENSION_CONTRACT_VERSION`, `EXTENSION_STATES` in `src/extensions/contract.mjs`, re-exported by the loader): an absent, unknown or too-new `contractVersion` is a typed refusal naming the version this install loads, a module that escapes its own directory is refused, and `writes` is refused because an extension registers commands, never shipped bytes.

The bin loads the session after the feedback channel attaches, so the one diagnostic line lands on stderr through the feedback channel (IR12) and stdout stays the machine receipt; the usage line and `help` are generated after that load, so a registered command appears in both the day it registers. `resetExtensionsCache`/`resetRunnerRegistry` hand the process back its shipped-only state for a caller that re-reads a project.

The schema package publishes the consent section (`extensions`: `enabled`, shipped `false`, plus the per-name `consent` list) in `BASE_CONFIG_SECTIONS`, so the config CLI, the materialized defaults and `config.schema.json` carry it from one descriptor. The contract sections are owned by the crate README (§ Extension contract) and the consent keys by `docs/workflow/CONFIG.md` — one home each.

The `init-workspace` config reference gains the `extensions` section in the base-file list it documents, so the install guidance names the new keys beside the others (patch: the package ships that reference with its skills).
