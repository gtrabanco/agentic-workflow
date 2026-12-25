# Hosts — the per-capability common/particular matrix

> Single owner (IR11). Every host adapter composes from the `capabilities@1`
> manifest; this page is the one place the matrix lives, so no adapter README
> restates it. A capability or host that lands updates the table here — the unit
> that lands it owns the row.

## What a host is

A host is anything that runs the agentic-workflow's core in front of a user or a
driver: **Pi classic** (the `@gtrabanco/pi-agentic-workflow` adapter, the first
consumer), and the planned Pi Roam, CLI and web adapters. A host is a **thin
adapter**: it imports `@gtrabanco/pi-core` and adds only the leaves the host
alone owns — the extension entry, a host-native picker, the subagent wiring, the
session-title factory. The core never imports a host (ARCHITECTURAL_INVARIANTS
`AI-002`).

## The matrix

`common` — the capability is host-neutral and runs the same way in every
adapter; `particular` — the host provides the named requirement from the
capability's `requires` cell of the `capabilities@1` manifest.

| Capability | id | Common (every host) | Particular (host provides) |
|---|---|---|---|
| model routing | `routing` | the catalogue, dispatch and relay-dispatch seam | `model-selection` — the host's model registry and selection surface |
| session conductor | `conductor` | the decide/invoke/journal/resume loop | `fs` (the run journal), `model-selection` |
| guards | `guards` | tool choice, plan ledger, relay complete, git identity | `none` — pure core |
| unified config | `config` | load, merge, defaults, schema, the donation profiles | `fs` — the config file read |
| state flow | `stateflow` | the lifecycle over an injected backend seam | `fs` |
| session telemetry | `telemetry` | the sample/sink contract | `fs`, `session-store` — where the host keeps session records |
| capability manifest | `capabilities@1` | the closed vocabulary + the derived manifest | `none` |
| host adapter | `host-adapter` | (the adapter itself — not core) | the host's own leaves: `ui-picker`, `shell-tool`, `subprocess`, `git` |

The `requires` tokens are the closed `HOST_REQUIREMENTS` vocabulary
(`@gtrabanco/agentic-workflow-schema`, `capability-manifest.ts`). A requirement
outside that set is refused by the validator — there is no free-text escape.

## How a host composes

1. Read the `capabilities@1` manifest from `@gtrabanco/pi-core`
   (`CAPABILITIES_CONTRACT`, `CAPABILITIES`) — never keep a second list.
2. For each row, satisfy its `requires` tokens from the host. A host that cannot
   satisfy a token composes the capabilities whose `requires` it does satisfy and
   declares the gap; it does not invent a requirement token.
3. Add only the host-side leaves. The core stays host-neutral.

## Conversation rule (IR11)

A host adapter's README says which capabilities it composes and links here for
the matrix; it never restates the table. A capability that lands in the core
gains its row in the same PR — a row without a capability, or a capability
without a row, is the drift this owner page exists to prevent.

## The matrix's machine

- Capability ids + host-requirement tokens: `packages/agentic-workflow-schema/src/capability-manifest.ts`
  (`CAPABILITY_IDS`, `HOST_REQUIREMENTS`), the JSON Schema projection
  `capability-manifest.schema.json`, and the `normative-surfaces@1` rows in
  `AGENTS.md` (`capability-id-vocabulary`, `host-requirement-vocabulary`,
  `capabilities-grammar`). The manifest instance itself is data, not a
  normative surface — it is derived from the core tree at build time.
- The manifest itself is derived at build time from the core package tree:
  `packages/pi-core/scripts/capabilities.ts` → `src/capabilities.generated.ts`.
- The no-host-import invariant is machine-checked: `packages/pi-core/test/core-boundary.test.ts`.
