---
"@gtrabanco/pi-core": minor
"@gtrabanco/pi-agentic-workflow": minor
"@gtrabanco/pi-nan-agentic-workflow": patch
"@gtrabanco/agentic-workflow-schema": minor
"@gtrabanco/agentic-workflow": patch
---

feat(1109): extract the host-neutral core package `@gtrabanco/pi-core` (issue #1109)

The Pi-free half of `packages/pi-agentic-workflow` moves — never copies (IR6) —
into a new host-neutral workspace member, `@gtrabanco/pi-core`: `routing/`,
`conductor/`, `guards/`, `config/`, `stateflow/`, `session-telemetry.ts` and
`runner-bin.ts` (43 modules, each family its own barrel and export subpath).
The pi package becomes a thin adapter importing
`@gtrabanco/pi-core/<family>/<module>`; its public surface (commands, prompts,
skills, envelopes, the `pi` manifest and `config-extension@1` contract) is
unchanged.

`@gtrabanco/pi-core` publishes its central deliverable, the `capabilities@1`
manifest: the closed capability-id and host-requirement vocabularies and the
validator live in `@gtrabanco/agentic-workflow-schema`
(`capability-manifest.ts` + `capability-manifest.schema.json`), and the manifest
itself is mechanically derived from the package tree by
`packages/pi-core/scripts/capabilities.ts` into `src/capabilities.generated.ts`.
Hosts compose from it instead of keeping their own lists.

The decision-profile donation seam (the third donation kind beside the embed and
rerank profiles) is born in pi-core: `config/decision-profiles.ts`
(`registerDecisionProfile` / `getDecisionProfiles`, registration-time refusal of
an unusable profile with a TypeError naming the provider, provider-neutral — no
vendor fact crosses).

New suites: `packages/pi-core/test/core-boundary.test.ts` (core never imports a
host), `packages/pi-core/test/capabilities.test.ts` (grammar + deterministic
derivation), `packages/pi-core/test/decision-profiles.test.ts` (the seam's
registration/refusal contract), `packages/pi-agentic-workflow/test/adapter-surface.test.ts`
(no deep core imports; public surface frozen). `vendor-neutral.test.ts`
re-homes to pi-core. Docs ship with the unit: `docs/workflow/HOSTS.md` (the
per-capability host matrix's single owner), the ARCHITECTURAL_INVARIANTS row
(core never imports a host), the charter boundary slot, and `PACKAGES.md`'s
five-source-package update.
