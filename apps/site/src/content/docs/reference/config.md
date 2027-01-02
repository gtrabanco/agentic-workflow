---
title: Configuration
description: "Where the unified config lives, its two scopes and the precedence between them, and what every section controls."
---

One schema, two files, two scopes, one CLI. This page is the site reference
for the unified config: where the file lives, how the scopes resolve against
each other, and what each section controls. The machine contract (section list,
defaults, `config.schema.json`) is owned by
[`@gtrabanco/agentic-workflow-schema`](https://github.com/gtrabanco/agentic-workflow/blob/main/packages/agentic-workflow-schema/README.md),
and the operator surface by `config` on the CLI. The full in-repo human guide
is [`docs/workflow/CONFIG.md`](https://github.com/gtrabanco/agentic-workflow/blob/main/docs/workflow/CONFIG.md)
— the site page is a reader-facing summary that links it, never a second copy.

## Files and scopes

| Scope | Directory | Base file stem | Extension file stem |
|---|---|---|---|
| global (per user) | `~/.pi/agent/` (the host's agent directory) | `agentic-workflow` | `pi-agentic-workflow` |
| project | `.pi/` | `agentic-workflow` | `pi-agentic-workflow` |

A config file may be `<stem>.json`, `<stem>.jsonc` or `<stem>.json5`, and a
scope resolves the **first** that exists in that order. The stem is the
identity; the extension is the location. A write always lands in the file that
already exists when one does, and a missing file is created as `<stem>.json5`.

- **Base file** — feature config every agentic-workflow install shares:
  `logSession`, `memory`, `telemetry`, `guard`, `gitIdentity`, `advance`,
  `pathProtection`, `contentGuard`, `docRetention`, `batchScheduler`,
  `extensions`, `decisions`, `secretsScan`, `relay`.
- **Extension file** — package-specific config (`pi-agentic-workflow` owns
  model routing, profiles, passes, subagent limits, State Flow, shell-tool
  choice). A package that is not installed contributes neither a section nor a
  file, so the base config never breaks.

The dialect is **JSON5**: comments, trailing commas, single-quoted strings,
and the ES5 identifier keys. Writes stay standard JSON so a JSON5-only value
is refused before any byte moves. The project config is not read while the
project is untrusted.

## Resolution

```
1. shipped defaults (in code)     fill only keys the operator left UNDEFINED
2. global file                    overlay defined keys
3. project file                   overlay defined keys (project wins)
→ validate against the schema
→ EffectiveConfig
```

There is no deep merge of defaults over user config: a key the operator wrote
stands and the shipped default does not replace it. Project over global merges
per key for objects and whole for arrays. `pathProtection` is the one
tighten-only section — globs union and requirements take the higher rank, so a
project can never silently drop a global glob or lower a requirement.

A file that **parses** but no longer matches the schema degrades at load: an
unknown key or an invalid value is dropped silently and the default fills in.
`config validate` (and the doctor's divergence report) is the on-demand trail
for everything dropped. Only a file that does not parse refuses the load.

## Sections

Every section below is the unified config's — the base rows are bounded by
`config list` (94 rows today), so a base key named here that the crate does not
publish is a defect. The `pi` row is the package-owned extension's own file,
outside `config list`.

| Section | File | Default | Controls |
|---|---|---|---|
| `logSession` | base | `false` | the mechanical LOGS.md entry (`true`/`false`, or a `{ publisher, enabled }` object whose publisher is the operator's command) |
| `memory` | base | `{ "engram": false }` | `{ "engram": true }` opts in to Engram MCP registration |
| `telemetry` | base | `{ "enabled": true, "jsonFile": ".pi/.telemetry/sessions.jsonl", "disabledStats": [], "writer": null, "autoReconstruct": true }` | the per-unit cost sample — local and anonymized by default; `disabledStats` names collected params to switch off (`null`, absent, never a zero); `writer` is the operator's own egress; `autoReconstruct` fills an empty ledger once from Pi's own transcripts |
| `guard` | base | `{ "default": "ask" }` | one disposition per guard — `allow`, `deny` or `ask` — with a global fallback; see [Guards](#guards) for the reference table and the resolution order |
| `gitIdentity` | base | `{ "enforce": "off", "approved": {}, "agentGuard": { "allow": [] } }` | `enforce` = `off`/`commit`/`push`/`push-upstream`/`commit-and-push`/`commit-and-push-upstream`; `approved` = the declared identity facts (`name`, `email`, `fullName`, `format`, `signingKey`, `signingKeys`, `signing`); `agentGuard.allow` = config keys the agent may write without asking |
| `advance` | base | `{ "iterationsCap": 12, "sensitivePaths": [], "securityPaths": [], "runLogPath": ".agentic-workflow/advance-run.log" }` | conductor knobs |
| `pathProtection` | base | `{}` | `protectedGlobs` plus `requirements.<pre-freeze\|post-freeze\|always>.<create\|modify\|delete\|rename>` = `none`/`justification`/`approval` |
| `contentGuard` | base | `{ "trustedRoles": ["OWNER", "MEMBER", "COLLABORATOR"], "allowLogins": [], "denyLogins": [] }` | which forge authors may be ingested; there is no `enabled` switch and the merge between scopes only tightens |
| `docRetention` | base | `{ "mode": "keep-all", "pendingTrimAfterDays": 0, "archiveDir": ".agentic-workflow/archive", "archiveRetentionDays": null, "seamHook": null }` | `mode` = `keep-all` or `archive`; the window `workflow-status` waits before offering a merge; the gitignored archive and its retention |
| `batchScheduler` | base | `{ "surfaces": [] }` | the project's lane trees for the batch scheduler; empty means undeclared (shipped roots + discovered directories) |
| `extensions` | base | `{ "enabled": false, "consent": [] }` | the shipped-off master switch and the per-directory consent list; the gate reads the project scope only |
| `secretsScan` | base | `{ "extraRules": [], "canaries": [] }` | project-declared extension shapes and canary prefixes for the secret scan |
| `decisions` | base | `{ "provider": null, "consumers": {} }` | the optional decision-model adapter — `provider` is `{ base_url, model, auth_env_var }` (the env-var NAME, never a secret), `consumers` switches a published consumer `on`/`off`/`shadow` |
| `relay` | base | `{ "seam": "relays", "transport": "auto", "leaseTtl": 900 }` | the lane's Relay seam (`ask`/`inline`/`relays`/`never`), the leg transport (`auto`/`subagent`/`pi-web`) and the stale-lease TTL |
| `pi` | extension | routing defaults | `default`, `commands`, `onUnavailableRoute`, `onSettle`, `recommendedModels`, `profiles`, `profileOrder`, `profileFallback`, `passes`, `subagents`, `stateFlow`, `toolChoice`, `phaseBatching`, `guardPlugins` |

Unknown keys are refused, never merged or coerced, and a value that does not
match its schema is refused the same way; `config validate` reports each one by
path. `--sanitize` writes the file back with every unknown key and invalid value
dropped (a valid sibling survives), and `config default` fills the missing
declared options.

## Guards

Every guard answers one of three dispositions:

- **`allow`** — the guard stands down and the action runs untouched.
- **`deny`** — the guard refuses without asking, and its reason teaches the
  supported route.
- **`ask`** — the guard asks the operator when the host has a UI, and answers
  `deny` when it cannot ask. A headless session is never asked, and the refusal
  says so. Only `gitIdentity` can really ask; `toolChoice`, `receipt` and
  `planLedger` cannot, so `ask` answers as `deny` for those three.

`deny` replaced the retired `block` spelling. The guard's own entry wins;
`guard.default` is what every guard falls back to; the shipped default is `ask`.
A value the schema refuses is never honoured — a typo cannot allow a guard.

| guard | what it decides | shipped default | can it ask | configured by |
|---|---|---|---|---|
| `gitIdentity` | an agent's `git config` write | `ask` | yes | `guard.gitIdentity.mode`, plus `gitIdentity.agentGuard.allow` |
| `toolChoice` | a `grep`-as-search or `node`-as-default command | `ask` | no — `ask` answers as `deny` | `guard.toolChoice.mode`, plus `pi.toolChoice` |
| `receipt` | an inline `gh pr comment` carrying a review marker | `ask` | no — `ask` answers as `deny` | `guard.receipt.mode` |
| `planLedger` | a unit-doc write that leaves plan outputs with no obligation ledger | `ask` | no — `ask` answers as `deny` | `guard.planLedger.mode` |
| `pathProtection` | a write or rename to a protected path | always on | not configurable | `pathProtection.protectedGlobs` and `pathProtection.requirements` |
| `contentGuard` | who may be ingested from forge content | always on | not configurable | `contentGuard.trustedRoles`, `.allowLogins`, `.denyLogins` |

The last two rows are always on: a global `allow` that reached them would be a
security regression. Their own sections stay the only knobs, and they are
tighten-only. The table's owner is `docs/workflow/CONFIG.md` §Guards
(`guard-reference@1`); the guard vocabulary (`GUARD_MODES`, `GUARD_NAMES`) is
the schema package's.

## The Relay seam and the transport

- **`relay.seam`** records the owner's answer at the lane's relay-or-inline
  question. `relays` is the shipped default and an absent key means `relays` — a
  **decided** answer the lane executes by code; `never` is the other decided
  answer; `ask` and `inline` keep the question printed. No value bypasses
  pi-web's own `dispatch_relay` human-consent gate, so there is no `auto` value.
- **`relay.transport`** is the transport a leg dispatches on: `auto` probes the
  consented extension transports, then pi-web's session-dispatch bridge, then
  the subagent transport; `subagent` and `pi-web` pin one and fail closed when
  it is unavailable.
- **`relay.leaseTtl`** is the checkout lease's stale-lease TTL in seconds (900
  seeded): a claims row older than this reads as abandoned and may be reclaimed.

The owner of all three meanings is
[`skills/unit-lane/references/RELAY.md`](https://github.com/gtrabanco/agentic-workflow/blob/main/skills/unit-lane/references/RELAY.md).

## Phase batching and guard plugins

- **`pi.phaseBatching.enabled`** is the model-aware phase-batching switch,
  shipped **off** until the tier-cost corpus shows a measured saving at equal
  review parity. It reads the model's capability record and recommends how many
  `execute-phase` steps one context can hold; the gates do not move.
- **`pi.guardPlugins`** declares the project's own guards as data (`enabled`
  and a `guards` map).

## Running the CLI

```sh
agentic-workflow config list                              # every declared key
agentic-workflow config get logSession
agentic-workflow config set logSession true               # project scope
agentic-workflow config validate                          # report per-key refusals
agentic-workflow config default --scope project           # materialize the declared defaults
agentic-workflow config init --scope project              # a commented template
```

Inside pi the same mappings run through `runner config …`
(`agentic_workflow_run`); outside an agent host use the launcher at the version
this tree documents. The full command surface, the programmatic API and the
extension contract live in
[`docs/workflow/CONFIG.md`](https://github.com/gtrabanco/agentic-workflow/blob/main/docs/workflow/CONFIG.md)
§CLI.

## Where to go next

- [Forge-text trust](/reference/forge-text-trust/) — the `contentGuard` section
  and its policy in action.
- [Doc index](/reference/doc-index/) — the retrieval index's own committed block
  (`.agentic-workflow/index.json`).
- [Choosing your ceremony](/guides/choosing-your-ceremony/) — the charter's
  ceremony profile.
