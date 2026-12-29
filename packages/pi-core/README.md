# @gtrabanco/pi-core

> The reader-facing documentation — install guides, journey walkthroughs,
> reference and release notes — lives on the site: [agwo.party](https://agwo.party).
> This README stays development-facing: the package surface and how to work on it.

The host-neutral core of the agentic-workflow Pi integration: routing, the
conductor, the guards, config, state flow, telemetry, and the `capabilities@1`
manifest every host adapter composes.

## What is here

| Family | Import | What it owns |
|---|---|---|
| `routing` | `@gtrabanco/pi-core/routing` | the model catalogue, dispatch and the relay dispatch seam |
| `conductor` | `@gtrabanco/pi-core/conductor` | the session loop: decide, invoke, journal, resume, close out |
| `guards` | `@gtrabanco/pi-core/guards` | the tool-choice, plan-ledger, relay-complete and git-identity guards |
| `config` | `@gtrabanco/pi-core/config` | the unified config: load, merge, defaults, presets, the donation profiles and their env-channel materialization |
| `stateflow` | `@gtrabanco/pi-core/stateflow` | the state-flow lifecycle over an injected backend seam |
| `telemetry` | `@gtrabanco/pi-core/session-telemetry` | the session telemetry sample/sink contract |
| `runner-bin` | `@gtrabanco/pi-core/runner-bin` | the resolved `agentic-workflow` runner binary |
| `capabilities@1` | `@gtrabanco/pi-core` | the capability manifest host adapters compose |

## The package boundary

This package carries **no host import**: nothing under `src/` imports
`@earendil-works/*`, `pi-tui`, or any host adapter. The invariant is
machine-checked by `test/core-boundary.test.ts` (AC1), which also refuses a
host package in `package.json`'s dependency sets. A host adapter (the
`@gtrabanco/pi-agentic-workflow` package today) imports this package and adds
only the host-side leaves — the extension entry, the pi-tui settings picker, the
subagent wiring, the session-title factory.

## Capabilities — `capabilities@1`

The capability manifest is derived from this package's own tree by
`scripts/capabilities.ts` — a capability exists when its module exists under
`src/` — and committed as `src/capabilities.generated.ts`. A host composes from
the manifest instead of keeping its own list:

- the **capability set** is closed (`CAPABILITY_IDS` in the schema package);
- the **host-requirement vocabulary** is closed (`HOST_REQUIREMENTS`): what the
  capability asks the host to provide.

```text
capabilities-grammar@1
id | requires
routing | model-selection
conductor | fs+model-selection
guards | none
config | fs
stateflow | fs
telemetry | fs+session-store
```

The matrix of which host provides which requirement is `docs/workflow/HOSTS.md`
— its single owner (IR11).

## Commands

```sh
bun run --cwd packages/pi-core build     # emit dist/ (index + every module)
bun run --cwd packages/pi-core test      # build, type-check, then the suite
bun scripts/capabilities.ts --check      # report manifest drift, write nothing
```

## Consumers

- `@gtrabanco/pi-agentic-workflow` — the Pi classic adapter (the first consumer;
  its public surface is unchanged).
- a provider companion package — a preset donor that registers its ladder through
  `config/presets` (the config family).

## License

MIT.
