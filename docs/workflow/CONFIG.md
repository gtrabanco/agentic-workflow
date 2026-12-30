# Unified config

One schema, two files, two scopes, one CLI. This page is the human guide; the
machine contract (section list, defaults, `config.schema.json`) is owned by
`@gtrabanco/agentic-workflow-schema`, and the operator surface by
`@gtrabanco/agentic-workflow config`.

## Files and scopes

| Scope | Directory | Base file stem | Extension file stem |
|---|---|---|---|
| global (per user) | `~/.pi/agent/` (the host's agent directory) | `agentic-workflow` | `pi-agentic-workflow` |
| project | `.pi/` | `agentic-workflow` | `pi-agentic-workflow` |

- **The stem is the identity; the extension is the location (issue #740).** A
  config file may be `<stem>.json`, `<stem>.jsonc` or `<stem>.json5`, and a scope
  resolves the first that exists in that order — silently, so a `.json` file left
  from an older install keeps winning over a `.jsonc` beside it. A write always
  lands in the file that already exists (a `.jsonc` operator file is never
  renamed); when none exists the file is created as `<stem>.json5`. `config
  init` and `config default` follow the same rule. This repository commits its own
  config as `.jsonc` to exercise the middle extension.

- **Base file** — feature config every agentic-workflow install shares:
  `logSession`, `memory`, `telemetry`, `guard`, `gitIdentity`, `advance`,
  `pathProtection`, `contentGuard`, `docRetention`, `batchScheduler`,
  `extensions`, `decisions`, `secretsScan`, `relay`.
  It is cross-tool: the value means the same on Claude Code, Codex, OpenCode2
  and π; only the implementation of each feature differs.
- **Extension file** — package-specific config. The `pi-agentic-workflow`
  package owns the `pi-agentic-workflow` stem (model routing, profiles, passes,
  subagent limits, State Flow, shell-tool choice). A package that is not installed contributes
  neither a section nor a file, so the base config never breaks.
- The dialect is **JSON5**: `//` and `/* */` comments, trailing commas, ES5
  identifier keys (`{ logSession: true }`), single-quoted strings with the ES5
  escapes (`\x`, `\u`, the line continuation), hex and leading/trailing-dot
  numbers, a leading `+`, and `Infinity`/`NaN`. On Bun the runtime's own parser
  (`Bun.JSONC.parse`) reads the file first; the schema package's `parseJsonc`
  remains the acceptance boundary on both runtimes, reports every refusal with
  its line and column, and refuses bytes after the root value, so a concatenated
  or truncated file fails closed on both. Writes stay standard JSON, so a value
  only JSON5 can spell (`NaN`, `±Infinity`) would become `null` in the file: the
  validator refuses it with `must be a finite number` before any byte moves. The
  settings console edits the file it read, so a save keeps your comments and
  rewrites only what changed; adding or removing a key re-renders the object that
  holds it, and a removed key takes its own comment with it.
- The project config is not read while the project is untrusted.
- **A file that parses but no longer matches the schema degrades at load.** A key
  or section the schema no longer declares, and a value that no longer validates,
  are dropped silently and the shipped default fills in — `config validate` (and
  the doctor's divergence report) is the on-demand trail for everything dropped.
  Only a file that does not **parse** refuses the load, because present-but-broken
  stays evidence.

## Resolution

```
1. shipped defaults (in code)     fill only keys the operator left UNDEFINED
2. global file                    overlay defined keys
3. project file                   overlay defined keys (project wins)
→ validate against the schema
→ EffectiveConfig
```

There is no deep merge of defaults over user config. If the operator writes
`"logSession": false`, the result is `{ enabled: false, publisher: null }`; the
default `publisher` does not replace anything the operator defined. Project over
global merges per key for objects (a project that sets only `logSession.enabled`
keeps the global `publisher`), and whole for arrays. `pathProtection` is the one
tighter-only section: globs union and requirements take the higher rank, so a
project can never silently drop a global glob or lower a requirement.

## Sections

| Section | File | Default | Values |
|---|---|---|---|
| `logSession` | base | `false` | `true`/`1`/`"on"` enable the mechanical LOGS.md entry; `false`/`0`/`"off"` disable it; `{ "publisher": { "command": [...], "timeoutMs": 5000 }, "enabled": true }` runs the publisher and (when `enabled`) appends too |
| `memory` | base | `{ "engram": false }` | `{ "engram": true }` opts in to Engram MCP registration |
| `telemetry` | base | `{ "enabled": true, "jsonFile": ".pi/.telemetry/sessions.jsonl", "disabledStats": [], "writer": null, "autoReconstruct": true }` | measures the per-unit cost sample by default — the sample stays local and anonymized (no prompt text, no model output, no diff, no file content); `"enabled": false` opts a project out. `jsonFile` is the per-session JSONL path, resolved against the project root (issue #504). `disabledStats` names collected params the operator switches off (`tokens`, `tools`, `duration_ms`, …) from the published sample vocabulary: a disabled stat is `null` — absent in every destination, never a zero that reads as measured — and the sample's three identity keys (`unit`, `observed`, `source`) are not stats, so naming one is refused (issue #855). `writer` is the operator's own egress: `{ "command": "<program>", "args": ["…"] }`, spawned without a shell, receiving one JSON line of the post-opt-out sample on stdin beside the local stores, off unless declared, its failure reported like any other sink's (issue #855). `autoReconstruct` fills an empty ledger once from Pi's own transcripts at session start (issue #855 S11/S12); `"enabled": false` turns it off with the rest. A sample the wiring never flushed (`session_shutdown` does not fire while a pi-web session stays alive) is recovered by hand with `bunx -y @gtrabanco/agentic-workflow@$(awk -F'"' '/"version"/{print $4; exit}' "${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}/npm/node_modules/@gtrabanco/pi-agentic-workflow/package.json") telemetry reconstruct write` (issue #624), which reads Pi's own transcripts and merges only the sessions a store does not already carry |
| `guard` | base | `{ "default": "ask" }` | one disposition per guard — `allow`, `deny` or `ask` — with a global fallback; see [Guards](#guards) for the reference table, the resolution order and the guards that are always on. Issue #626 replaced the retired `guards` section and the `gitIdentity.agentGuard.mode` pair |
| `advance` | base | `{ "iterationsCap": 12, "sensitivePaths": [], "securityPaths": [], "runLogPath": ".agentic-workflow/advance-run.log" }` | conductor knobs |
| `gitIdentity` | base | `{ "enforce": "off", "approved": {}, "agentGuard": { "allow": [] } }` | `enforce` = `off`/`commit`/`push`/`push-upstream`/`commit-and-push`/`commit-and-push-upstream` (`push` judges a push to any remote, `push-upstream` only the branch's tracked upstream remote); `approved` = `name`, `email`, `fullName`, `format` (`openpgp`/`ssh`), `signingKey`, `signingKeys` (per-machine keys), `signing` (`required`/`allowed`/`off` — `off` is a sign-off workflow) — only the declared facts are verified; `agentGuard.allow` = config keys the agent may write without asking. The guard's own disposition is `guard.gitIdentity.mode`, never a second `mode` here |
| `pathProtection` | base | `{}` | `protectedGlobs` plus `requirements.<pre-freeze\|post-freeze\|always>.<create\|modify\|delete\|rename>` = `none`/`justification`/`approval` |
| `contentGuard` | base | `{ "trustedRoles": ["OWNER", "MEMBER", "COLLABORATOR"], "allowLogins": [], "denyLogins": [] }` | `trustedRoles` = the author associations whose forge content may be ingested (any value `packages/agentic-workflow-schema/src/content-guard.ts` publishes); `allowLogins` admits a login regardless of association, `denyLogins` refuses one regardless of role. There is no `enabled` switch: the layer is always active and an unconfigured project runs the strictest policy. The merge between scopes tightens only — roles intersect, the login lists union — and a list that is not the declared shape (a wrong type, or an entry that is not a string) is never narrowed into an empty one: the section is refused whole, the caller gets the shipped strictest policy and the refusal is declared (`malformed-config`) |
| `docRetention` | base | `{ "mode": "keep-all", "pendingTrimAfterDays": 0, "archiveDir": ".agentic-workflow/archive", "archiveRetentionDays": null, "seamHook": null }` | `mode` = `keep-all` (detection only — the shipped posture) or `archive` (the trim step may run); `pendingTrimAfterDays` is the window `workflow-status` waits before offering a merge, measured from the unit's last `## Log` entry; `archiveDir` is the repo-relative, gitignored archive (`doc archive` refuses a directory git does not ignore); `archiveRetentionDays` = `null` never prunes the archive, a number prunes it after that many days; `seamHook` is the project-declared offsite copy, run after the local archive is durable with `AGENTIC_WORKFLOW_UNIT` and `AGENTIC_WORKFLOW_ARCHIVE_DIR` in its environment. The section gates the trim step only — it never makes a document invalid (see [RETENTION.md](RETENTION.md)) |
| `batchScheduler` | base | `{ "surfaces": [] }` | the project's lane trees for the batch scheduler, one project-relative directory per entry (`src/pages`, `apps/web`). Empty means *undeclared*: the shipped roots are recognized and the project's own top-level directories are discovered, so an unconfigured project still plans in parallel lanes. A non-empty list is authoritative for that project and a directory it omits resolves to nothing. A wildcard, an absolute path and a `<name>` metavariable are refused by path. Owner of the vocabulary's meaning: [PLAN.md](../../skills/batch-scheduler/references/PLAN.md) § The surface vocabulary (issue #716) |
| `extensions` | base | `{ "enabled": false, "consent": [] }` | project-declared extensions (issue #859): `enabled` is the shipped-off master switch, `consent` names — one directory at a time — the extensions under `.agentic-workflow/extensions/<name>/` an operator agreed to run. Declaring an extension is never loading it: an extension the switch enables but the list omits stays inert and names this file. The gate reads the **project** scope only — a global `extensions` section grants nothing, because the code it would authorize is the project's. The descriptor's own shape, its contract version and its refusal states are the crate's published contract ([the crate README](../../packages/agentic-workflow/README.md) § Extension contract), never a second copy here |
| `secretsScan` | base | `{ "extraRules": [], "canaries": [] }` | the secret scan's project-declared extension shapes and canary prefixes (issues #937 S4, #969): `extraRules` is a list of `{ "name", "pattern", "description" }`, where `name` is the lower-case slug the finding prints, `pattern` is a JavaScript regular expression matched against each added line, and `description` says what the shape is. The scanner matches them beside its closed provider table and refuses a name that shadows a shipped rule — the table stays that vocabulary's owner (IR11). `pattern` is compiled when the config is validated, so an uncompilable expression is a config refusal rather than a scan-time surprise. `canaries` is a list of constant canary prefixes (never full values — an entry whose own form clears the scan's payload floors is refused at validation and by the scanner, so no canary value enters config or tree), matched literally at a token boundary so a tracked line carrying one is the typed fail-closed `secret-canary-match` finding that names the rule and file:line and never echoes the value. Both lists default empty (the shipped table alone, no canary rule). Owner of the scan's declared level: `.agentic-workflow/hooks/README.md` §Push-range secret scan |
| `decisions` | base | `{ "provider": null, "consumers": {} }` | the optional decision-model adapter (issue #444): `provider` is the one provider formula `{ "base_url", "model", "auth_env_var" }` — an `http(s)` endpoint, the model id and the NAME of the environment variable that carries the credential, never a secret value — or `null` for no provider configured; `consumers` maps a published consumer name (`triage-issue`, `route-triage`, `ask-vs-assume`, `command-risk`, `test-surplus`, `batch-order`) to one switch, `on` | `off` | `shadow`, with every consumer off until an operator turns it on. The closed vocabularies live in `packages/agentic-workflow-schema/src/decision-model.ts`, the wire contract's one owner (IR1) |
| `relay` | base | `{ "seam": "relays", "transport": "auto", "leaseTtl": 900 }` | three keys, all read by the lane. `seam` is the owner's answer at the lane's relay-or-inline question: `ask` and `inline` keep the #722 behavior (the question is printed with no preselection, or with the inline per-phase hand-off preselected), while `relays` (the shipped default, and what an absent key means) and `never` are the **decided** answers the lane executes by code — no question is printed. Neither value bypasses pi-web's own `dispatch_relay` human-consent gate, so there is no `auto` value; see [The Relay seam](#the-relay-seam--relayseam). `transport` is the transport a leg dispatches on: `auto` (the shipped default, and what an absent key means) probes the consented extension transports, then pi-web's session-dispatch bridge, then the subagent transport; `subagent` and `pi-web` pin one and fail closed named when it is unavailable; see [Transport](#transport--relaytransport). `leaseTtl` is the checkout lease's stale-lease TTL in seconds (issue #1161 S5): a `Claims:` row in the baton older than this reads as abandoned and may be reclaimed (the previous holder is named in the reclaim's decision row). A positive integer; 900 is the seeded default an absent key reads. Owner of the meaning: [RELAY.md](../../skills/unit-lane/references/RELAY.md) §Single-writer-per-checkout. Owners of all three meanings: [RELAY.md](../../skills/unit-lane/references/RELAY.md) §The seam's default, §Transport and §Single-writer-per-checkout (issues #722, #963, #1161) |
| `pi` | extension | routing defaults | `default`, `commands`, `onUnavailableRoute`, `onSettle`, `recommendedModels`, `profiles`, `profileOrder`, `profileFallback`, `passes`, `subagents`, `stateFlow`, `toolChoice` (`enabled: true`, `mode: "block"` — the command-time `rg`/`bun` carrier; `mode: "rewrite"` forwards instead of refusing), `phaseBatching` (`enabled: false` — the model-aware phase-batching switch; see [Phase batching](#phase-batching)), `guardPlugins` (`enabled: true`, `guards: {}` — the project's own guards, declared as data; see [Guard plugins](#guard-plugins)) |

Unknown keys are refused, never merged or coerced, and a value that does not
match its schema is refused the same way. `config validate` reports each one by
path; `--sanitize` writes the file back with every unknown key **and** every value
that no longer validates dropped (a valid sibling survives an invalid one); a
second `validate` is then clean, and `config default` fills the missing declared
options. `--no-warn-unknown` suppresses only the unknown-key class.

### The Relay seam — `relay.seam`

In a pi-web session whose unit packet is unapproved (`bootstrap-needed` or
`draft`), the lane asks one question — Relay legs, or the inline per-phase
hand-off — and stops for the answer (owner:
[RELAY.md](../../skills/unit-lane/references/RELAY.md) §Bootstrap). `relay.seam`
records the owner's answer for that question:

```jsonc
{ "relay": { "seam": "inline" } }   // the inline answer is preselected; the question is still asked
```

- `relays` is the shipped default; an absent key = `relays`. It is a **decided**
  answer: every unit seeds its baton and dispatches every leg, and the question
  is never printed.
- `never` is the other decided answer: every unit runs inline per-phase, the
  question is never printed.
- `ask` keeps the #722 meaning — the question is printed with no preselection.
- `inline` keeps the #722 meaning — the question is printed with the inline
  per-phase hand-off preselected. Under either non-decided value the question is
  still asked, nothing is dispatched by the key, and it never bypasses pi-web's
  own `dispatch_relay` human-consent gate — there is no `auto` value.
- A decided answer executes **by code, not by question**: the lane reads the
  resolved value and acts on it. The host's per-call dispatch consent and the
  subagent delegation policy stay exactly as they are — only the lane's own
  question is collapsed (issue #963 D5). The seam records the lane's answer,
  never the operator's consent (issue #722).
- The router is the key's runtime consumer: `unit-route` prints the resolved
  value on its `relay-seam:` line beside `relay-next:`, and the lane reads that
  line rather than the file. `ask` and `inline` resolve byte-identically to the
  #722 behavior, so a #722-era config file changes nothing (issue #963 S11).

### Transport — `relay.transport`

The dispatch tool resolves which transport carries a relay leg. `relay.transport`
records what it probes for (owner:
[RELAY.md](../../skills/unit-lane/references/RELAY.md) §Transport):

- `auto` is the shipped default; an absent key = `auto`. Dispatch time resolves
  in the owner's order (issue #963 D6): a consented extension transport first
  (the #859 contract: `extensions.enabled` + `consent[]`, off by default), then
  pi-web's `pi-web:session-dispatch:v1` bridge when the daemon answers, then the
  `subagent` transport — which is always available, so pi-web absent still keeps
  legs alive. A probe that fails degrades on the receipt with its reason; it
  never falls back silently.
- `subagent` pins the `pi-extensible-workflows` subagent transport (the shared
  manager handle, never a second manager).
- `pi-web` pins the bridge transport; an explicit value skips the probe and fails
  closed **named** when its transport is unavailable — it never silently inherits
  `subagent`. The bridge's own human-consent gate stays intact.
- A third-party transport is a project extension under
  `.agentic-workflow/extensions/<name>/` (issue #859), reached through `auto`'s
  discovery — the closed vocabulary is the shipped natives only
  (`RELAY_TRANSPORTS`: `auto`, `subagent`, `pi-web`).
- The resolved transport and its source are recorded on the receipt
  (`transport: <transport> (<source>)`, printed by `relay check` and
  `relay tiers`) and one line in the packet log names the transport used
  (issue #963 D10).

| Value | What it does | What it never does |
|---|---|---|
| `auto` (shipped default, absent = `auto`) | probes consented extensions, then the pi-web bridge, then `subagent` | fall back silently — a failed probe degrades on the receipt with its reason |
| `subagent` | runs the leg through the shared subagent manager | bypass the subagent delegation policy |
| `pi-web` | emits on `pi-web:session-dispatch:v1` | dispatch with no bridge — an explicit unavailable value refuses named |

Both keys pass the config policy's four questions as the unit's SPEC answers
them (issue #963 S9): they are operator policy, not derivable (1); both are
cross-tool lane behavior, so the base `agentic-workflow` file (2); the schema
owner is `packages/agentic-workflow-schema/src/config.ts` — `RELAY_SEAMS` and
`RELAY_TRANSPORTS` with `RELAY_SEAM_DEFAULT` and `RELAY_TRANSPORT_DEFAULT` —
with `config.schema.json` generated from it (3); the rows and sections here,
`.changeset/963-relay-crate-ownership.md`, and the roadmap row are the
distribution half (4).

## Phase batching

The `phaseBatching` switch asks the provider preset to recommend how many
execute-phase steps one context holds on the model the session is running — the
whole-unit mode that has always been an operator choice, now backed by the
model's recorded capability instead of an assumption. It is one optional
boolean and there is no second knob: the thresholds are preset data, because the
kernel has no business knowing a vendor's context windows.

```jsonc
{ "phaseBatching": { "enabled": true } }
```

- **Absent or `false` is the shipped posture, and it is byte-identical to the
  workflow before the key existed**: the policy inspects nothing and answers one
  phase per turn. Nothing else moves — one phase is still one commit, the diff
  guard still runs per phase, and the evidence rows are the same rows.
- **The policy lives where the model knowledge lives.** `@gtrabanco/pi-nan-agentic-workflow`
  owns the capability record and the recommendation
  (`phase-batching@1`), and `@gtrabanco/pi-qdiv0-agentic-workflow` owns its own
  record derived from its provider's measured catalog; with only
  `@gtrabanco/pi-agentic-workflow` installed the key is a documented no-op, and
  `/nan-phase-batching` is the command that prints the document from a live
  session.
- **The record is a generated artifact, not a transcription** (issue #695). Each
  companion preset derives each model's `context_window`, `tool_harness` and
  `cache_posture` from its provider's exported model-facts catalog —
  `@gtrabanco/pi-nan-provider`'s `NAN_MODEL_FACTS` for the nan companion,
  `pi-qdiv0-unlimited`'s measured catalog for the qdiv0 companion — at build
  time: `bun run derive:model-facts` writes
  `src/model-capabilities.generated.ts`, `bun run check:model-facts` proves the
  committed copy, and the file records the exact provider version and the
  source class of every cell. Nothing reads the provider at runtime, and a
  provider release that moves no recorded cell rewrites nothing: an immaterial
  catalog change lights no package. The phase counts stay policy-owned —
  `max_phases_per_context` is computed here from the preset's declared
  thresholds and never enters the generated file.
- **A misspelled key is refused by name** (`unknown phaseBatching key`), never
  resolved to the shipped default, so an operator cannot believe batching is on
  while `false` runs.
- **Default OFF until the measurement says otherwise.** The default flips only
  when the tier-cost corpus (issue #631's surface) shows, over at least three
  real units per tier, a measured saving at equal first-review PASS parity. The
  trigger is a measurement contract, not a roadmap note: flipping the default
  without that evidence is the change this paragraph forbids.

## Guards

Every guard answers one of three dispositions (issue #626):

- **`allow`** — the guard stands down and the action runs untouched.
- **`deny`** — the guard refuses without asking, and its reason teaches the
  supported route.
- **`ask`** — the guard asks the operator when the host has a UI, and answers
  `deny` when it cannot ask. A headless session is never asked, and the refusal
  says so.

`deny` replaced the retired `block` spelling: `block` named the mechanism rather
than the decision and read as "stops" instead of "refuses". A config carrying
`block` is refused by validation, not silently mapped.

**Resolution order.** The guard's own entry wins; `guard.default` is what every
guard falls back to; the shipped default is `ask`. So an install that never
writes the section behaves exactly as it did before #626, and
`"default": "allow"` is the global off switch the issue asked for:

```jsonc
{
  "guard": {
    "default": "allow"          // every guard stands down
  }
}
```

A value the schema refuses is never honoured — a typo cannot allow a guard: the
resolved value falls back to the shipped `ask`.

### The guard reference — guard-reference@1

| guard | what it decides | modes | shipped default | can it ask | configured by |
|---|---|---|---|---|---|
| `gitIdentity` | an agent's `git config` write (issue #514) | `allow`/`deny`/`ask` | `ask` | yes — the consent store remembers an `operator` answer and only an `operator`-origin write is answered by it (issue #763); a session with no UI is refused in every mode except `allow` | `guard.gitIdentity.mode`, plus the per-key exemption list `gitIdentity.agentGuard.allow` |
| `toolChoice` | a `grep`-as-search or `node`-as-default command (issue #610) | `allow`/`deny`/`ask` | `ask` | no — `ask` answers as `deny` | `guard.toolChoice.mode`, plus the carrier's own `enabled` and `mode` (`block`/`rewrite`) under `pi.toolChoice` |
| `receipt` | an inline `gh pr comment` carrying a review marker (issue #182) | `allow`/`deny`/`ask` | `ask` | no — `ask` answers as `deny` | `guard.receipt.mode` |
| `planLedger` | a unit-doc write that leaves plan outputs with no obligation ledger (issue #842) | `allow`/`deny`/`ask` | `ask` | no — `ask` answers as `deny`, and the due-condition (plan outputs present) is what keeps a design-stage write silent | `guard.planLedger.mode` |
| `pathProtection` | a write or rename to a protected path (feature 60), and the out-of-root refusal for the file tools (OS-temp scratch excepted, issue #654) | always on (no disposition) | `approval` per phase/operation | not configurable — the section is tighten-only, so no scope can lower the floor | `pathProtection.protectedGlobs` and `pathProtection.requirements` |
| `contentGuard` | who may be ingested from forge content (issue #470) | always on (no disposition) | the strictest role set | not configurable — there is no bypass switch on purpose | `contentGuard.trustedRoles`, `.allowLogins`, `.denyLogins` |

The last two rows are the deliberate boundary: a global `allow` that reached
them would be a security regression wearing a UX fix's clothes. Their own
sections stay the only knobs, and they are tighten-only where they can be
configured at all.

The relay-packet bash pre-filter (issue #1037) is a closed direct-write
vocabulary, not a configurable guard:

| pattern id | direct-write form |
|---|---|
| `sed-i` | an in-place `sed -i` edit (every flag spelling) |
| `redirect` | a `>` redirect whose target is a guarded packet document |
| `append` | a `>>` append to a guarded packet document |
| `tee` | a `tee` writing a guarded packet document |
| `truncate` | a `truncate` of a guarded packet document |
| `cp` | a `cp` whose destination is a guarded packet document |

A guarded packet document is one of the packet's closed document set (its
normative documents plus the optional reasoning document) under
`.agentic-workflow/relays/<slug>/`. A device sink, an embedded path and an
out-of-project path never reach the filter (issues #606/#654), and no shell
grammar is parsed beyond this set. Growing the vocabulary is an owner decision
recorded in this section — never a code-only edit (S6).

Three worked examples:

```jsonc
{
  // Refuse identity writes outright; keep every other guard at the default.
  "guard": { "gitIdentity": { "mode": "deny" } }
}
```

```jsonc
{
  // Silence the shell-tool-choice carrier in a project that has its own rule.
  "guard": { "toolChoice": { "mode": "allow" } }
}
```

```jsonc
{
  // Ask everywhere the host can ask, and let the two guards without a question
  // path behave as they always did (they answer `ask` as `deny`).
  "guard": { "default": "ask" }
}
```

## Guard plugins

A project's restrictions are its own, so the extension accepts guards as **data**:
`guardPlugins` in the `pi-agentic-workflow` config declares them, and the same
declaration is enforced by whichever carrier is installed. The section is the one
authoring surface — `bunx -y @gtrabanco/agentic-workflow@$(awk -F'"' '/"version"/{print $4; exit}' "${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}/npm/node_modules/@gtrabanco/pi-agentic-workflow/package.json") provision permissions` projects it into the
operator-level permission layer's own policy file, so a rule is written once.

```jsonc
{
  "guardPlugins": {
    "guards": {
      "no-dotenv": {
        "kind": "deterministic",
        "surface": "path",
        "rules": [
          { "match": "**/.env", "verdict": "deny", "reason": "secrets never enter the agent's reach" }
        ]
      }
    }
  }
}
```

- **Surfaces** — `bash`, `path`, `tool`, `skill`, `mcp`. **Verdicts** — `allow`,
  `ask`, `deny` (the published disposition vocabulary), with an omitted verdict
  asking. **Order** — the LAST matching rule wins, so a specific rule belongs
  after its catch-all; patterns use `*` as the only metacharacter, and it crosses
  separators.
- **Kinds** — `deterministic` is evaluated locally with no model and no network.
  `model-backed` is accepted and enforced only once an adapter supplies that
  kind's handler (a case-by-case reviewer); until then it registers nothing and
  the extension says so once per session rather than pretending.
- **Two carriers, one decision.** The deterministic kind reaches the permission
  layer's static policy (projected by the command above) and its authorizer chain
  (an ask the static policy left open). The chain is only consulted for an `ask`,
  so a declared `ask` rule answers exactly like the prompt it defers to.
- **Strict, never merged.** An unknown section key, guard key or rule key, a
  malformed guard name, an unknown kind or surface, and a malformed verdict are
  each refused by path; nothing is coerced into a shipped default.
- **Merge between scopes.** `enabled` resolves per field, project over global; the
  guards resolve per name, and a project's declaration replaces the global one
  WHOLE — a rule list is one ordered policy, and a half-merged list would silently
  evaluate a different one.
- **`enabled: false` stands the whole chain down** without deleting the
  declarations, which is the off switch a project needs to try a rule safely.

The command writes the projection; it never owns the file:

```bash
bunx -y @gtrabanco/agentic-workflow@$(awk -F'"' '/"version"/{print $4; exit}' "${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}/npm/node_modules/@gtrabanco/pi-agentic-workflow/package.json") provision permissions [--scope project|global] [--write] [--json]
```

`--write` creates the policy file only when it does not exist; an existing file is
refused with the block printed for a hand merge. Without `--write` it prints the
block and touches nothing.

## A complete example file

`bunx -y @gtrabanco/agentic-workflow@$(awk -F'"' '/"version"/{print $4; exit}' "${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}/npm/node_modules/@gtrabanco/pi-agentic-workflow/package.json") config init --scope project` writes this template, every value commented
out so the file starts at the shipped defaults. `bunx -y @gtrabanco/agentic-workflow@$(awk -F'"' '/"version"/{print $4; exit}' "${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}/npm/node_modules/@gtrabanco/pi-agentic-workflow/package.json") config default` is the
other half: it writes those values out explicitly, each with the same
documentation, keeping whatever the operator already set. The template is
reproduced here as the reference: every section, every option this repository
publishes, and the default each one resolves to.

```jsonc
{
  // logSession — Automatic session logging: a boolean-like switch and an optional publisher command.
  // default: {"enabled":false,"publisher":null}
  // "logSession": {"enabled":false,"publisher":null},

  // memory — Memory-substrate consent (the Engram MCP registration is ask-first).
  // default: {"engram":false}
  // "memory": {"engram":false},

  // telemetry — Per-unit cost measurement, its opt-out and its egress.
  // default: {"enabled":true,"jsonFile":".pi/.telemetry/sessions.jsonl","disabledStats":[],"writer":null,"autoReconstruct":true}
  // "telemetry": {"enabled":true,"jsonFile":".pi/.telemetry/sessions.jsonl","disabledStats":[],"writer":null,"autoReconstruct":true},

  // guard — Guard dispositions — allow, deny or ask — as one global default plus one override per guard.
  // default: {"default":"ask"}
  "guard": {
    "default": "ask",
    "gitIdentity": { "mode": "ask" },
    "toolChoice": { "mode": "ask" },
    "receipt": { "mode": "ask" },
    "planLedger": { "mode": "ask" }
  },

  // gitIdentity — Approved commit identity and the agent config-write guard.
  // default: {"enforce":"off","approved":{},"agentGuard":{"allow":[]}}
  // "gitIdentity": {"enforce":"off","approved":{},"agentGuard":{"allow":[]}},

  // advance — Conductor knobs: iteration ceiling, sensitive/security path sets, run-log path.
  // default: {"iterationsCap":12,"sensitivePaths":[],"securityPaths":[],"runLogPath":".agentic-workflow/advance-run.log"}
  // "advance": {"iterationsCap":12,"sensitivePaths":[],"securityPaths":[],"runLogPath":".agentic-workflow/advance-run.log"},

  // pathProtection — Path-protection override: extra globs and raised requirements (never a lowering).
  // default: {}
  // "pathProtection": {},

  // contentGuard — Author-provenance policy for third-party forge content.
  // default: {"trustedRoles":["OWNER","MEMBER","COLLABORATOR"],"allowLogins":[],"denyLogins":[]}
  // "contentGuard": {"trustedRoles":["OWNER","MEMBER","COLLABORATOR"],"allowLogins":[],"denyLogins":[]},

  // batchScheduler — The batch scheduler's lane vocabulary.
  // default: {"surfaces":[]}
  // "batchScheduler": {"surfaces":[]},

  // relay — The lane's Relay seam answer, the transport a leg dispatches on and the checkout lease TTL.
  // default: {"seam":"relays","transport":"auto","leaseTtl":900}
  // "relay": {"seam":"relays","transport":"auto","leaseTtl":900},
}
```

The package-owned extension file is the `pi` section, defined by
`@gtrabanco/pi-agentic-workflow` (routing, profiles, passes, subagent limits,
State Flow, shell-tool choice); `bunx -y @gtrabanco/agentic-workflow@$(awk -F'"' '/"version"/{print $4; exit}' "${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}/npm/node_modules/@gtrabanco/pi-agentic-workflow/package.json") config list --category pi` prints every
node it publishes and its shipped default.

## Pi event reliability

The extension registers 13 of Pi's events, and they do not all fire in every
host. The ones a session cannot count on are exactly the ones a *session
lifecycle* event suggests: `session_shutdown` tears a runtime down, and a host
whose sessions stay alive between prompts never tears one down. So every
observable effect the package produces — the cost sample, the journal entry, the
marker — hangs off the run boundary (`agent_settled`), and the shutdown stays the
closing call rather than the only one.

This table is the surface the wiring is built against. It also carries the
evidence behind each `reliable` claim, because a documented host behaviour that
nobody sampled is an assumption wearing a heading.

```text
pi-event-reliability@1
source | pi.dev/docs/latest/extensions (every one of the 41 event names is present there, checked 2026-12-12) and the installed @earendil-works/pi-coding-agent@1.10.0 docs/extensions.md, which is authoritative: both carry the same 41 events the installed `pi.on` overloads declare (re-counted 2026-12-12: 41), an event set unchanged since 1.5.2 and identical in 1.6.1, 1.7.0, 1.8.0, 1.9.0/1.9.1 and 1.10.0, plus the installed pi-web session service, which branches on agent_settled on every run and names no session_shutdown
column | meaning
event | the Pi event, spelled exactly as pi.on() spells it
listeners | the handlers this package registers, by file
fires | when Pi emits it, in any host
tui | the terminal host
web | the pi-web host
headless | pi -p and RPC-driven hosts
reliability | reliable | unreliable | host-dependent
effect | the observable effect the listeners produce
gap | what a session loses when the event does not fire
cells | fires | not-fire | conditional
reliability-vocabulary | reliable | unreliable | host-dependent
| event | listeners | fires | tui | web | headless | reliability | effect | gap |
| session_start | index.ts (readiness notice, hooks session:start seam, wiring registration, guard-plugin registration), telemetry-wiring.ts (session id, accumulator, phase reset), auto-log-session-wiring.ts (marker, stale sweep) | a session runtime starts: startup, /new, /resume, /fork, reload | fires | fires | fires | reliable | the session's marker, its accumulator, and a cleared AG_WF_PHASE | — |
| session_info_changed | session-titles-wiring.ts (repairs a name that already is the raw skill XML) | the session display name is set: /name, RPC, or pi.setSessionName() | fires | fires | fires | reliable | a raw `<skill …>` name is replaced with `Skill: <name>` (or the lane title already composed) | a host that never sets a name never fires it, and nothing is lost because nothing was named |
| before_agent_start | session-titles-wiring.ts (the session name follows the skill invocation) | a run starts from a submitted prompt, an RPC prompt, or pi.sendUserMessage() | fires | fires | fires | reliable | the session display name becomes `Skill: <name>` or `unit-lane <unit>: <step>` before the run's first turn | a run that never starts reports no title, so the session keeps whatever name it had — the first message when nothing named it |
| agent_settled | index.ts (router and stateflow settle, terminal and /log-session notices), telemetry-wiring.ts (per-run sample and its ledger commit), auto-log-session-wiring.ts (the session's journal entry) | a run settles: after retries, compaction and queued follow-ups | fires | fires | fires | reliable | the cost sample reaches its sinks, the telemetry ledger commits the row it wrote, and the journal entry lands, with no teardown involved | — |
| turn_start | telemetry-wiring.ts (the turn window opens) | each turn begins | fires | fires | fires | reliable | — | — |
| turn_end | telemetry-wiring.ts (tokens, model, turn count) | each turn ends | fires | fires | fires | reliable | the sample's token, model and turn fields | — |
| tool_execution_end | telemetry-wiring.ts (tool duration) | a tool call finishes | fires | fires | fires | reliable | the sample's tool_ms | — |
| tool_execution_start | telemetry-wiring.ts (a write/edit path names a unit directory → git-hinted attribution, #1030) | a tool call begins, before its execution | fires | fires | fires | reliable | the sample's unit when the tool's path resolves a unit directory; no other effect | a host that never fires it leaves the unit unattributed (`unit: null`), never invented — the settled-run composition and the ledger row are unaffected |
| session_shutdown | index.ts (hooks session:end seam), telemetry-wiring.ts (final flush, phase clear, commit when the flush wrote a row), auto-log-session-wiring.ts (fallback entry, marker removal) | a runtime is torn down: exit (Ctrl+C/D, SIGHUP, SIGTERM), session replacement (/new, /resume, /fork, /clone), reload, ctx.shutdown() | fires | conditional | fires | unreliable | the final sample and its commit when the flush wrote one, the fallback entry, the marker removal, and the hooks session:end seam | a web session that stays alive between prompts never tears down, so this event does not fire there between prompts — and a hook declared for the session:end seam therefore never runs in it. That is a known-issue, warned about here: the seam cannot move earlier (it reports on a session that has ended), so the sample, the entry and the marker removal were moved to agent_settled instead, and the seam's own gap stays declared rather than silently repaired |
| model_select | index.ts (routing state note) | the host selects a model | conditional | conditional | conditional | host-dependent | — | a host without model selection never fires it, and no observable effect depends on it |
| thinking_level_select | index.ts (routing state note) | the thinking level changes | conditional | conditional | conditional | host-dependent | — | the same: a routing note, never a persistence trigger |
| tool_call | index.ts (path protection, tool-choice carrier, receipt guard; hooks pre:commit and pre:push) | before a tool runs | fires | fires | fires | reliable | block decisions and rewritten inputs | — |
| tool_result | index.ts (hooks post:commit notice) | after a tool ran | fires | fires | fires | reliable | the post-commit warning notice | — |
```

`test/event-reliability-matrix.test.ts` derives the registered set from
`src/extension/` and compares it with this table: a listener with no row, a row
for an event nobody listens to, a host cell outside the declared vocabulary or an
empty `effect`/`gap` fails the suite, so the table cannot drift away from the
code it describes.

**Warning — `session:end` hooks do not run in a long-lived web session.** The
seam is dispatched only at `session_shutdown`; a session that never tears down
never dispatches it. Nothing can undo that from inside the extension (a session
that has not ended has no `session:end` to report), so a web-hosted project that
declares one gets no report until its session is closed or replaced. The
`session:start` half of the seam is unaffected.

What the wiring does with this table:

- `telemetry` emits at `agent_settled` and keeps `session_shutdown` as the final
  flush. Each settled run appends one cumulative line to `jsonFile`, and the
  ledger keeps one row per session, upserted on the sample's `source`, so a
  session that settles ten times is ten lines and one row. The machine-ledger
  commit follows the write at both boundaries: a boundary that wrote a row
  commits it (path-scoped, alone), and one that wrote nothing spawns nothing.
- `logSession` publishes the session's entry at the first boundary it reaches —
  the settled run, or the shutdown when no run settled — and removes the marker
  there. A second boundary adds no second entry: the journal is append-only, so
  "later" cannot mean "replaces".
- A marker a crash or an older build stranded is swept at `session_start` once it
  is older than seven days. The sweep dates each file by the epoch it records and
  never adopts one.

## Materialize the explicit defaults — `config default`

Resolution fills defaults in code, so a config file shows only what the operator
wrote and the rest of the surface is invisible. `config default` makes every
declared option explicit: each key is written with its shipped default, and an
English comment naming the option, its type and that default — the same data
`config list` exposes, so neither can drift.

```bash
bunx -y @gtrabanco/agentic-workflow@$(awk -F'"' '/"version"/{print $4; exit}' "${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}/npm/node_modules/@gtrabanco/pi-agentic-workflow/package.json") config default                 # every file of both scopes
bunx -y @gtrabanco/agentic-workflow@$(awk -F'"' '/"version"/{print $4; exit}' "${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}/npm/node_modules/@gtrabanco/pi-agentic-workflow/package.json") config default --scope project
bunx -y @gtrabanco/agentic-workflow@$(awk -F'"' '/"version"/{print $4; exit}' "${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}/npm/node_modules/@gtrabanco/pi-agentic-workflow/package.json") config default --no-backup
bunx -y @gtrabanco/agentic-workflow@$(awk -F'"' '/"version"/{print $4; exit}' "${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}/npm/node_modules/@gtrabanco/pi-agentic-workflow/package.json") config default --json
```

- **Merge, never clobber.** A value the operator set is preserved exactly; only
  an `undefined` key gains its default. A key the schema no longer declares is
  dropped.
- **Backup first.** An existing file is copied to `<file>.bak-<timestamp>` beside
  it before anything changes. `--no-backup` skips the copy, never the write; the
  settings console has no opt-out.
- **Idempotent.** A second run changes no byte and takes no second backup, so the
  operation is safe to re-run after every upgrade.
- **Every installed file.** The base `agentic-workflow` stem always; the
  `pi-agentic-workflow` stem only while `pi-agentic-workflow` is installed, and
  any other extension the same way, through `config-extension@1` discovery — the
  mechanism is generic, never a per-package case. Each file is written where it
  already lives, or created as `<stem>.json5`.
- **Refuse before writing.** A file that does not parse, and a merge that fails
  validation, exit 2 with `CONFIG REFUSAL — <reason>` and leave every file of the
  run untouched — no write, no backup, in any scope.
- **A written default resolves exactly like the absent key.** Materializing is a
  visibility change, never a resolution change.
- **The divergence check.** `doctor` compares each existing project config file's
  key set with the schema and reports "new options available … run config
  default" or the removed keys, so an upgrade that adds or retires an option has
  a reporter. The doctor only observes: it writes nothing.

The receipt is JSON on stdout and the progress lines are stderr only:

```json
{ "contract": "config-materialize@1", "scope": "both",
  "files": [ { "scope": "project", "file": "agentic-workflow",
               "path": ".pi/agentic-workflow.jsonc", "existed": true,
               "written": true, "backup": ".pi/agentic-workflow.jsonc.bak-20261121T013000Z",
               "materialized": ["logSession.publisher"], "removed": [] } ] }
```

`file` is the canonical stem; `path` is the file the write landed on.

## CLI

```bash
# Read (default scope: project; `resolved` merges both scopes and defaults)
bunx -y @gtrabanco/agentic-workflow@$(awk -F'"' '/"version"/{print $4; exit}' "${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}/npm/node_modules/@gtrabanco/pi-agentic-workflow/package.json") config get logSession
bunx -y @gtrabanco/agentic-workflow@$(awk -F'"' '/"version"/{print $4; exit}' "${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}/npm/node_modules/@gtrabanco/pi-agentic-workflow/package.json") config get --scope resolved pi.default.model

# Write (validated before the file changes; no coercion)
bunx -y @gtrabanco/agentic-workflow@$(awk -F'"' '/"version"/{print $4; exit}' "${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}/npm/node_modules/@gtrabanco/pi-agentic-workflow/package.json") config set logSession true
bunx -y @gtrabanco/agentic-workflow@$(awk -F'"' '/"version"/{print $4; exit}' "${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}/npm/node_modules/@gtrabanco/pi-agentic-workflow/package.json") config set pi.model.default "nan/qwen3-32b" --scope global

# Discover every writable node, its type, category and shipped default
bunx -y @gtrabanco/agentic-workflow@$(awk -F'"' '/"version"/{print $4; exit}' "${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}/npm/node_modules/@gtrabanco/pi-agentic-workflow/package.json") config list
bunx -y @gtrabanco/agentic-workflow@$(awk -F'"' '/"version"/{print $4; exit}' "${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}/npm/node_modules/@gtrabanco/pi-agentic-workflow/package.json") config list --category pi --json

# Resolved view, validation, reset, initializer, composed schema
bunx -y @gtrabanco/agentic-workflow@$(awk -F'"' '/"version"/{print $4; exit}' "${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}/npm/node_modules/@gtrabanco/pi-agentic-workflow/package.json") config show
bunx -y @gtrabanco/agentic-workflow@$(awk -F'"' '/"version"/{print $4; exit}' "${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}/npm/node_modules/@gtrabanco/pi-agentic-workflow/package.json") config validate --scope both
bunx -y @gtrabanco/agentic-workflow@$(awk -F'"' '/"version"/{print $4; exit}' "${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}/npm/node_modules/@gtrabanco/pi-agentic-workflow/package.json") config validate --sanitize
bunx -y @gtrabanco/agentic-workflow@$(awk -F'"' '/"version"/{print $4; exit}' "${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}/npm/node_modules/@gtrabanco/pi-agentic-workflow/package.json") config reset logSession.publisher
bunx -y @gtrabanco/agentic-workflow@$(awk -F'"' '/"version"/{print $4; exit}' "${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}/npm/node_modules/@gtrabanco/pi-agentic-workflow/package.json") config init --scope project
bunx -y @gtrabanco/agentic-workflow@$(awk -F'"' '/"version"/{print $4; exit}' "${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}/npm/node_modules/@gtrabanco/pi-agentic-workflow/package.json") config default [--scope global|project|both] [--no-backup]
bunx -y @gtrabanco/agentic-workflow@$(awk -F'"' '/"version"/{print $4; exit}' "${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}/npm/node_modules/@gtrabanco/pi-agentic-workflow/package.json") config schema
```

`--project <dir>` points at the project root (default: cwd); `--global-dir <dir>`
overrides `$PI_CODING_AGENT_DIR` / `~/.pi/agent`. A refusal exits 2 with
`CONFIG REFUSAL — <reason>` and leaves the file untouched. The writer re-parses
the bytes it is about to write before the atomic rename, so a render that would
not parse is refused the same way and the file keeps its previous bytes (issue
#915 S3). A file that is present but broken is named by `config validate` with
its path and `line:column`; the pi package's own refusal names the file the same
way at `session_start`, so the bytes an operator has to open are in the message.
`bunx -y @gtrabanco/agentic-workflow@$(awk -F'"' '/"version"/{print $4; exit}' "${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}/npm/node_modules/@gtrabanco/pi-agentic-workflow/package.json") doctor --check config-files` reports the same file as a mismatch — as it
does a file that exists but cannot be read, never as an absent file.

## Programmatic API

`@gtrabanco/agentic-workflow` exports the same operations as a library:

```js
import { createConfigApi } from "@gtrabanco/agentic-workflow/config/api";

const config = createConfigApi({ projectDir, globalDir, extensions });
config.get("resolved", ["logSession"]);
config.set("project", ["pi", "model", "default"], "nan/qwen3-32b");
config.list({ scope: "resolved", category: "feature" });
config.showResolved();
config.validate("both", { sanitize: false, noWarnUnknown: false });
```

The materialization engine is exported beside the API, because it is not a
single-path operation — it reconciles every file of a scope:

```js
import { configDivergence, materializeConfig } from "@gtrabanco/agentic-workflow/config/materialize";

const receipt = materializeConfig({ projectDir, globalDir, scope: "both", backup: true });
const divergence = configDivergence({ projectDir, globalDir, scope: "project" });
```

Every write validates first. `list` returns `{ path, type, writable,
defaultValue, description, category }` for each node.

## Extension contract (plugin / strategy)

A package publishes its own section without this repository knowing it:

1. Ship a `config-extension@1` descriptor (JSON):

   ```json
   {
     "contract": "config-extension@1",
     "key": "pi",
     "file": "pi-agentic-workflow",
     "description": "package-internal config",
     "schema": { "type": "object", "additionalProperties": false, "properties": { } },
     "defaults": { }
   }
   ```

   `file` is the **stem**, never a name with an extension (a `.json`-suffixed
   value is refused with that rule): the scopes carry `<stem>.json`,
   `<stem>.jsonc` or `<stem>.json5`.

2. Name it from `package.json`:

   ```json
   { "agenticWorkflow": { "config": "./agentic-workflow.config.json" } }
   ```

3. Or drop the descriptor into `config-extensions/` at either scope
   (`<project>/config-extensions/`,
   `<globalDir>/config-extensions/`).

Discovery reads data only — it never executes extension code. A key may be
claimed once; a duplicate or a descriptor that redefines a base section is
reported, never silently overwritten. This is the same strategy the
`pi-agentic-workflow` package uses for its `pi` section.

A **command** extension is the other half of the same idea, and a different
surface: it may execute code, so it is opt-in twice and its consent is the
`extensions` section above. The descriptor's shape, the contract version and the
refusal states belong to the crate that loads it —
[the crate README](../../packages/agentic-workflow/README.md) § Extension
contract. This page owns only the consent keys.

The `extensions` key's own four answers, recorded so the next reader does not
re-derive them (the questions themselves are §Adding a config key to a feature, below):

1. **Configurable** — consent is a project's policy decision, never derivable
   from the tree: a directory on disk is a declaration, not an agreement to run
   its code.
2. **Base section** — `extensions`, because the consent posture is cross-tool;
   the descriptor's own shape is the crate's, not this page's.
3. **Schema first** — `EXTENSIONS_CONSENT_SCHEMA` in
   `packages/agentic-workflow-schema/src/config.ts` is the one declaration (the
   off-by-default switch and the per-extension consent list, both optional,
   unknown keys refused), and `config.schema.json` is generated from it.
4. **Docs, init, changeset, roadmap** — the `extensions` row in §Sections above
   is the human entry, `skills/init-workspace/references/CONFIG.md` names the
   section for the install offer, `.changeset/859-extension-registry.md` carries
   the release intent, and the roadmap row is issue #859's.

## Adding a config key to a feature

Before a new key enters the unified config, these four questions are answered in
order. The guide's `## Config policy for new features` points here for them and
does not restate them. A section's shipped defaults are read from that section's
owner, so this page documents them and never becomes their second definition.

1. **Is it really configurable?** A flag, a derived default or a value inferred
   from context is not config. Only an intentionally user-tunable setting is.
2. **Which section?** Cross-tool behaviour goes in a base feature section
   (`agentic-workflow.<json|jsonc|json5>`, the stem is the identity); behaviour
   that only makes sense inside one package goes in that package's extension
   section (`pi-agentic-workflow.<json|jsonc|json5>`). The two never overlap.
3. **Schema first.** Define the type, the JSON Schema fragment and the shipped
   default together in the section owner (the base sections' is
   `packages/agentic-workflow-schema/src/config.ts`; a package's is its
   `config-extension@1` descriptor), then regenerate `config.schema.json` with
   `bun run generate:config-schema` — never by hand. New keys are optional, no
   coercion, and unknown keys are refused rather than merged.
4. **Docs, init, changeset, roadmap.** Add the section's row to §Sections above
   (its file, shipped default and meaning), offer the value in `init-workspace`
   when it has a meaningful default, add a `.changeset/` entry (`feat` for a new
   key), and record the section in the roadmap when it ships.

A key no runtime reads is not shipped: publish the consumer or keep the key out.
The runtime reads a section's defaults from its owner, so the CLI and the
extension cannot disagree about "absent".

## Migration from the pre-unified files

- Feature keys (`memory`, `telemetry`, `advance`, `pathProtection`,
  `autoLogSession`) moved out of the `pi-agentic-workflow` file into the base
  `agentic-workflow` file.
- `autoLogSession: { "mode": "mechanical" }` became `logSession: true`;
  `autoLogSession: { "mode": "off" }` became `logSession: false` (or absent).
  A publisher moves to `logSession.publisher`.
- Routing and profile keys stay in the `pi-agentic-workflow` file unchanged; they
  are now the `pi` section.
- Run `config validate --scope both` after moving values; it names every key
  that is now in the wrong file.

### Issue #626 (breaking)

- **`guards` retired.** Its four keys (`merge`, `history`, `ci`,
  `cost.maxTokens`) had no runtime consumer in this repository; a file that still
  carries the section is refused with the ordinary unknown-key report. Delete the
  key.
- **`gitIdentity.agentGuard.mode` retired.** The identity guard's disposition is
  `guard.gitIdentity.mode`. `block` became `deny`, and `allow` is new. A file
  that still carries the old key is refused — and, because the guard never reads
  it, a rewritten mode there would decide nothing.
- **`block` is not mapped.** It is the retired spelling of `deny`; validation
  refuses it against the published enum instead of translating it.
- **A shared first path segment needs its section prefix.** `guard.default` and
  the `pi` section's own `default` now share a segment, so `config get
  default.model` is refused with `"default" belongs to several sections: guard,
  pi; prefix the section key` — write `config get pi.default.model`.
