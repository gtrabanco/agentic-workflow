# The runner — one invocation, one pin, one closed set

> Owner of the runner's invocation contract (the closed set and the pinned
> citation live here). Every skill that runs a
> deterministic workflow command cites this file for the **launcher** and the
> **version** and nothing else; the command itself it states with the pinned
> invocation below.

## The invocation

Copy this line, replace `<subcommand>` with the command the skill names, and
append its arguments. The pin is stamped at release time by the release tool;
the drift gate recomputes it against the crate's own `package.json` and fails
closed on a mismatch.

```text
runner-pin@1
# channel: stable
field | value
invocation | bunx @gtrabanco/agentic-workflow@5.0.3 <subcommand> [args...]
```

```text
runner-set@1
candidate | requires | invocation
bunx | bun >= the crate's engines.bun | bunx @gtrabanco/agentic-workflow@<pin> <subcommand> [args...]
npx | node >= the crate's engines.node | npx --yes @gtrabanco/agentic-workflow@<pin> <subcommand> [args...]
pnpm dlx | pnpm on PATH, and node >= its floor when node is present | pnpm dlx @gtrabanco/agentic-workflow@<pin> <subcommand> [args...]
```

The set is **closed and ordered**: the first candidate present and at or above
its floor launches the package, and a later one is a fallback only — never a
second launch, never a probe that guesses. The floors are the crate's own
`engines` (its manifest is the authority, the numbers are not restated here), and
a standalone `pnpm` ships its own runtime, so the node floor binds it only when a
node is present. `npx` carries `--yes` because a skill is non-interactive: the
install prompt would be a hang, not a question.

The same order is implemented **once**, in `runner resolve`: it prints the answer a
caller spawns, and its sibling suite refuses a drift between
this table and that module. A new candidate is one row here plus one entry there,
in the same change — the set is a contract, not a list of habits.

### The compiled binary and the installer fallback

The runner ships as an AOT-compiled, bun-only single executable (`bun compile --trim` — argv `bun build --compile --aot --trim`: plain `bun build --compile` is a JIT executable, not AOT): `runner resolve` answers the **installed binary first** — the caller's already-installed crate is tried before the closed set — then the package-installer set as the fallback (owner decision D2). The npm package ships a launcher that executes the matching optional platform package's compiled binary (selected by `os`/`cpu`/`libc`, so only the host package downloads) and falls back to its bundled JS CLI when that package is absent.

```text
runner-bin@1
candidate | requires | invocation
installed binary | a compiled binary or an installed crate on PATH | <crate-bin> <subcommand> [args...]
package installer | the closed set above | <the first eligible candidate in runner-set@1>
```

## What a skill cites

A skill that runs a runner command states it with the pinned invocation and names
this contract beside it:

```text
bunx -y @gtrabanco/agentic-workflow@$(awk -F'"' '/"version"/{print $4; exit}' "${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}/npm/node_modules/@gtrabanco/pi-agentic-workflow/package.json") <subcommand> [args...]
```

`<pin>` is the version the `runner-pin@1` block above stamps, and the version to
execute is what `runner resolve` answers: `bunx -y @gtrabanco/agentic-workflow@$(awk -F'"' '/"version"/{print $4; exit}' "${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}/npm/node_modules/@gtrabanco/pi-agentic-workflow/package.json")
runner resolve <subcommand> [args...]` prints the argv a caller spawns. A skill
never spells the scope-less package name, never restates the launcher order and
never guesses the version: the words live here, the choice lives in code, and
the two cannot drift apart.

The bare word `runner` followed by a subcommand is **not** a citation: no
executable carries the name `runner`, so a reader who copies it hits `command not
found`. The repository's launcher-drift gate reads the shipped pages under `skills/`,
`template/` and `docs/workflow/`, and a code context — a
fenced line, an inline span, a line beginning with it — that spells either the
scope-less package name (`agentic-workflow <subcommand>`, a `0.0.0` placeholder
with no `bin`) or the retired bare-`runner` form is a finding naming the file and
the line. What the spelling names is the CLI's own registry
(`HELP_REGISTRY`) and the form sanctioned here, so a subcommand added to the
crate is covered the day it lands and a contract that stops declaring this form
fails the pin closed.

`<pin>` is read from this file — never restated, never guessed, never replaced by
`latest`. A skill that hard-codes a version re-opens the per-release maintenance
this contract exists to remove, and the drift gate fails closed on a pin that
drifts from the crate's own version.

## The two-step resolution

No executable carries the name `runner`: it is the CLI's own subcommand that
answers the resolution, never a launcher. Outside pi, a session or a person
resolves the invocation once, then runs what the resolver answered.

**1. Resolve.** Append the `runner resolve` operation and then the subcommand and arguments
the skill names — the answer carries them, so nothing is appended by hand:

```text
bunx -y @gtrabanco/agentic-workflow@$(awk -F'"' '/"version"/{print $4; exit}' "${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}/npm/node_modules/@gtrabanco/pi-agentic-workflow/package.json") runner resolve <subcommand> [args...]
```

**2. Run the answered `argv`.** The text form is the same fact on two lines — the
candidate that answered, and the command to spawn:

```text
RUNNER RESOLVED — bunx
argv: bunx -y @gtrabanco/agentic-workflow@$(awk -F'"' '/"version"/{print $4; exit}' "${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}/npm/node_modules/@gtrabanco/pi-agentic-workflow/package.json") <subcommand> [args...]
```

A script reads the same answer as one object — `runner resolve --json` with the
same trailing subcommand and arguments — which prints `source`, `program`,
`argv` and every candidate it tried.

`source` names where the answer came from, in the resolver's own order:
`AGENTIC_WORKFLOW_RUNNER` when it is set, the caller's already-installed crate (a
pi session's dependency), then the closed set in **The invocation** — `bunx`,
`npx --yes`, `pnpm dlx` — the first candidate at or above its floor. A canary or
a local build is that override, never a floating tag on this line;
**The local and canary override** owns that spelling. Resolve again when the pin,
the shell or the override changes: the answer is deterministic for one
environment at one pin, and a cached copy of it is a claim about a tree that may
no longer be there.

A tree where nothing resolves is answered, never guessed: exit `2` with
`RUNNER REFUSAL —` naming every candidate it tried and why each was ineligible,
so the repair — install a candidate, or set the override — is the message. A
skill still cites the pinned invocation and never this line: resolving is the
reader's step, and the ban above is absolute for an instruction.

## What the pin buys: one download, then a cache hit

The first run of a candidate downloads `@gtrabanco/agentic-workflow@<pin>`; every
run after it is a cache hit — `bunx` keeps its installs in Bun's global cache for
future use, `npx` installs a specifier's package into a folder of the npm cache,
and `pnpm dlx` reuses its own cached install. The exact pin is what makes that
cache correct rather than merely convenient: it names one immutable train, so
the behaviour a skill describes and the behaviour a caller gets are the same
release until a cut moves the pin and the package together. `latest` would let
the cache serve a contract nobody wrote; an exact pin cannot.

## The local and canary override

Testing a local build never touches the pin. Set the override in the
environment, in the same shape `AGENTIC_WORKFLOW_RUNTIME` uses:

```text
AGENTIC_WORKFLOW_RUNNER="bun /absolute/path/to/agentic-workflow/bin/agentic-workflow.ts"
```

- The value is one command, tokenised on whitespace, so the spaced form above is
  the legal form — and every consumer honours it: the crate's resolver, the
  distributable action in `actions/journal/`, and the pi package. An empty value is the
  unset spelling.
- A skill or a test that finds `AGENTIC_WORKFLOW_RUNNER` set runs **that**
  command instead of the closed set, and says so in its output.
- Unset, the closed set decides. The repository's own suite sets it to the
  working tree's bin, which is how the crate is dogfooded before a cut.
- **This repository's authoring checkout arms the override by default**:
  `bunx -y @gtrabanco/agentic-workflow@$(awk -F'"' '/"version"/{print $4; exit}' "${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}/npm/node_modules/@gtrabanco/pi-agentic-workflow/package.json") setup-env` writes a gitignored `.pi/vehicle.env` naming this
  checkout's bin, and the tool doctor's `dogfooding-vehicle` row reports the state
  (owner: `docs/workflow/SETUP.md` § The vehicle). This file stays the only home
  of the value's shape and of what honours it.
- A canary cut stages its version into this file for the duration of the publish,
  records the staged tree as the canary tag, and restores the worktree
  afterwards, so the committed pin always names a stable release. The skills
  installed at that tag therefore cite the canary they shipped with. A project
  that never upgrades keeps the pair (skills at vX, package at vX) coherent with
  zero maintenance: the pin is exact, so vX stays installable forever.

### When the pin is older than the command

An install at a branch ref (`#main`) can be ahead of the last canary cut: the
skills cite a service the pinned stable does not carry. The pin is exact and
immutable by contract, so the run is refused rather than silently resolved —
`EDIT REFUSAL — Unknown service: <name>` names the crate it ran and the two
repairs: install the canary tag at or after the service
(`npx skills add …#v<canary tag>`), or point `AGENTIC_WORKFLOW_RUNNER` at a crate
that carries it. The next canary cut makes the branch tree coherent again.

## In a pi session

```text
runner-mapping@1
field | value
in-pi | in a pi session the pinned `bunx -y @gtrabanco/agentic-workflow@<version>` invocation a skill carries is the `agentic_workflow_run` tool (or its typed twin), never a shell command; `subcommand` is the service alone, every later token an `args` entry
discovery | the tools are deferred; call `agentic_workflow_run` by name in codemode — the primary route; `tool_search` over the `agentic-workflow` namespace is the fallback only and matches terms present in a tool's document (or a paraphrase)
outside-pi | outside pi, the launcher and pin come from `runner-contract/references/RUNNER.md`
```

This block is the mapping's one owner. A pi session that never opens
this file still gets it: the pi package's skill bundler
injects it after the frontmatter of every staged `SKILL.md` that cites the
pinned invocation, and the pi extension's bash seam answers a literal `runner …`
shell call with the same bytes. Nothing else owns the wording — an edit here
reaches the bundle at the next build, and a hand-edited copy fails its suite.

The shape row is why a call body composes the way it does: the
tool's `subcommand` is one argv token, so it carries the service and nothing
else — `bunx -y @gtrabanco/agentic-workflow@$(awk -F'"' '/"version"/{print $4; exit}' "${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}/npm/node_modules/@gtrabanco/pi-agentic-workflow/package.json") journal write --kind narrative` becomes `subcommand: "journal"`
with `args: ["write", "--kind", "narrative"]`. A spaced `"journal write"` is a
service the crate does not have, which is the refusal the row prevents.

Pi resolves the runner for you, so nothing here asks a session to pick one. The
crate ships as this package's own dependency and the extension spawns its bin
under the `bun` runtime the crate is bun-only on (`createRequire`, never a
download); the resolver above is the fallback for a tree where that dependency is
missing. The
closed set exists for the standalone skills and for code without an installed
crate.

## Subcommands

One package, one bin. The editor services and the runtime commands share it;
the runner half is this table, and a name outside it is a usage error, never a
shell fallback.

| Subcommand | What it runs |
|---|---|
| `runner resolve` | the programmatic launcher answer — `source`, `program`, `argv` and every candidate it tried; exit 2 with `RUNNER REFUSAL —` when none of the set resolves |
| `workflow-status` | the workflow sensor — the Envelope v2 result the drivers consume |
| `phase-lint <plan-path>` | the phase linter over a unit doc's `## Tasks` |
| `diff-guard --base <ref>` | the diff-size guard |
| `pre-execution-snapshot <build\|verify\|contract\|claims>` | the pre-execution snapshot and its drift check |
| `needs-input <unit-dir> [--workspace <dir>]` | the open-question sensor — the third route (`init-workspace:<class>`) is verified against the workspace's substrate census before it is granted |
| `substrate check --workspace <dir> [--guide AGENTS.md] [--json]` | the substrate coverage gate — one row per class (`present`/`declined`/`absent`), the summary and the verdict |
| `ledger-provenance <ledger> [--check\|--annotate]` | the fold-queue recount |
| `quality-metrics [--window <days>] [--until <instant>] [--repo <dir>] [--out <path>]` | the project-quality sensor — the DORA four keys plus the reversion ratio as one `quality-metrics@1` document (definitions in the crate README) |
| `forge-read <issue\|pr> <number> [--comments] [--reviews] [--json]` | the guarded forge read — one issue or pull request, its threads on request, every content field through the content guard and printed as the fenced delivery (or as the `forge-read@1` envelope with `--json`); `forge-read shim <install\|check\|exec>` is the ad-hoc `gh` interceptor the same route drives |
| `unit-route <unit\|issue> [--triage <unit> [--json]]` | the unit router and the triage step list |
| `flow <unit> [--stop-after plan] [--yes] [--retriage] [--record] [--json]` | the deterministic lane driver — sense the unit, decide the next closed-catalog step (or stop after the plan) and hand it over |
| `skills <discover\|register\|inventory> [flags]` | the skill-discovery route's machine half — the screen, the consented install decision and the registration/decay inventory (grammars in the crate README) |
| `relevant-files <unit-doc> [--phase P<k>\|all] [--changed <a,b> \| --base <ref>]` | the phase read-set resolver and its changed-file discipline — the paths a phase must read, and the one failure it reports |
| `scaffold-contract <check\|authoring> [<unit-doc>] [--workspace <dir>] [--json]` | the scaffold contract that travels — a project's exported unit-doc templates compared with the installed release's section contract, and the same check on a staged unit doc at emission |
| `roadmap-settle [--root <dir>] [--json]` | the offline roadmap done-settle gate — a doc carrying a PR URL must have its row settled to `done` with the same link |
| `docs-generate [--root <dir>] [--check\|--dry-run]` | the generated documentation projection — the pages, plus the roadmap tables it keeps in sync, and the drift report `--check` prints |
| `docs-generated-merge [--install [--repo <dir>]] \| <base> <ours> <theirs> [marker-size] [path]` | the generated-projection merge driver — the incoming side, or a fail-closed refusal on a path it does not cover |
| `shared-merge [--install [--repo <dir>]] \| <class> <base> <ours> <theirs> [marker-size] [path]` | the shared-document merge drivers — one class registry for the roadmap, the budgets, the frozen repository state, the journal and the telemetry ledger |
| `test-impact --base <rev> [--paths <p>…] [--references <file>]` | the test impact set — the suites a change can affect, or `empty`, with the reason |
| `test-budget --base <rev> [--paths <p>…] \| --trend [--json] \| --check --coverage <lcov> [--cwd <dir>] [--json]` | the test-economy ladder — a unit's added test LOC against its production LOC (≤10/15/20% ceilings, over → fix-now finding) plus the per-surface trend table (unit 840, D1 option C); `--check` composes one receipt with the ratio + coverage verdicts (80% line floor / 90% ideal) and exits 1 fail-closed on an ungrounded under-floor surface (unit 1040) |
| `delivery-conditions --close-check <issue> \| --sweep [--issues-file <json>] [--repo <owner/name>] [--root <dir>] [--limit <n>] [--json]` | the delivery-condition carrier — the close-time guard that refuses covering an issue with one that is still open, and the sweep that re-judges every recorded condition against the issues it cites (the report block is in the crate README) |
| `session-close render \| close` | the session's mechanical half — the entry's facts, the append-only proof and the alone-commit |
| `findings-corpus` | the retrospective findings corpus — the one join `coverage-gap` and `dimension-regression` build on |
| `correction-budget` | the correction budget as a measurement — batch size, bounded budget and the typed stop |
| `differential-baseline` | the differential baseline — the base revision materialized for a real comparison |
| `review lint [--root <dir>] [--candidates <json>] [--findings-table <path>] [--base <rev>]` | the pre-review lint — the `review-lint@1` block: the closed mechanical-class registry (`es-mirror` → lint-row, `fmt-drift` → report-note, `changeset-fragment` → lint-row, `findings-dedupe` → report-note), each hit naming its class, its row settlement and its subject; exit 0 clean, 1 at least one finding (named on stderr), 2 usage (unit 1162 S2) |
| `review-finder brief [--env <json>] [--shell <command>] [--raw-env]` | the finder session's sharp binary gate — the secret-env deny-list, the network-shell refusal and the printed `review-finder-brief@1` brief; exit 1 refused with the code on stderr, 2 usage (unit 1162 S1) |
| `review-finder proof [--env <json>] [--raw-env]` | the spawn plane's proof row — the `review-finder-spawn-plane@1` receipt: the verdict, the deny-listed names the plane strips and the leaks that refuse the spawn (a caller cannot turn the filter off); exit 1 refused with the code on stderr, 2 usage (unit 1162 S1·D) |
| `review-finder recover --runs <json> [--reclaim] [--no-redispatch]` | the finder run's recovery ladder — the `review-finder-run@1` receipt; exit 0 recovered, 1 an axis degraded inline (named on stderr), 2 usage (unit 1162 S1·B) |
| `fold verify --claims <file> [--root <dir>]` | the fold's claim verification receipt — the `fold-verify@1` block: every fold claim row re-derived at the current head (a sweep re-run, a byte transform re-hashed); exit 0 every claim verified, 1 any claim failed (named on stderr), 2 usage (unit 1162 S3) |
| `review-state` | the per-unit review-state ledger — which axes ran, at which head (feature 32) |
| `scope-manifest` | the digest-bound scope manifest — `sign` and `verify` (feature 25) |
| `review-receipt` | the SHA-bound review receipt — `emit`, `verify`, `post` (feature 25) |
| `repair-receipt <emit\|verify> [flags]` | the fold's typed repair receipt — `emit` derives and posts the encoded re-review route, `verify` re-derives every claim and answers merge currency |
| `gate-receipt` | the gate receipt — `run` records the gate's evidence, `verify` re-derives it; since unit 1162 S6 `run` also folds identical failed test ids into the standing-red ledger (`gate-debt@1`) whose `fix-debt` finding `workflow-status` emits past N |
| `staged-verification <plan|run|verify> [flags]` | the staged verification family — `plan <NN-slug>` freezes a unit's acceptance criteria into a verified `VerificationPlan v1` at `.agentic-workflow/verify/<unit>/plan.json`, `run --stage fast|full --unit <NN-slug>` executes that stage and emits a SHA-bound `VerificationReceipt v1` (verdict derived, never proposed), `verify --unit <NN-slug>` re-derives the newest receipt's freshness and names the reason code |
| `adversarial-verdict` | the adversarial pass's checker over its record and the reviewed diff |
| `audit-pr-gate <evaluate\|hygiene\|comment> [flags]` | the merge gate — the verdict from the review receipt, the gate receipt and the terminal hygiene, plus its one idempotent marker writer |
| `unit-lineage (--unit <slug> \| --branch) [--stage plan\|close] [--json]` | the lineage gate — the triage re-derived from the facts and the obligations judged when the piece is due: `plan` (the ledger exists) is the push-time and producer-time verdict, `close` (every row `verified` or an evidenced `n/a`, the default) the merge gate's; `--branch` resolves the branch's unit |
| `dependency-advisory-pass [--root <dir>] [--json]` | the dependency advisory scan — pins drifted from the registry, with a declared degradation when the registry cannot be read (feature 67) |
| `skill-context [<skill>…] [--routes] [--documents] [--manifest-only] [--json]` | the context-budget sweep — every skill and reference measured against its declared ceiling |
| `guide-bytes [--root <dir>] [--guide <path>]... [--json]` | the always-loaded guide byte-ceiling guard — measures the guide against the declared host ceiling (whole-file, or the transfer prefix ahead of a `host-byte-split` marker) and fails closed (feature 807) |
| `signal <run\|explain> [--template <id>] [--state <file\|->] [--shadow] [--json] [--root <dir>]` | the optional, config-gated SystemOne decision adapter — `run` asks one template's typed question over the resolved provider and records the call (fail-closed off), `explain <id>` prints the closed option set offline |
| `promise-coherence [<path>…] [--json]` | the promise-coherence pass — a "measured at the head" claim re-measured, never assumed |
| `batch-scheduler [--root <dir>] [--issues-file <json>] [--json-only]` | the batch planner — the parallel-execution batches as the `batch-plan@4` envelope (feature 88) |
| `test-route (--check <path> \| --list) [--map <path>]` | the bounded gate planner — which suites a changed path needs, or the full suite when it cannot prove less |
| `prose-gate-inventory [--root <dir>] [--json]` | the gate-inventory reader — the carriers, reasons, tiers and priorities the audit joins over |
| `coverage-gap [--root <dir>] [--json]` | the forward-looking coverage join — criterion, class and detector gaps as one typed receipt |
| `decision-promotion [--root <dir>] [--json]` | the decision-promotion sweep — a cross-unit decision that names no owner doc is a finding |
| `dimension-regression [--base <ref>] [--root <dir>] [--remote <name>]` | the dimension-regression gate — a review surface touched without a recorded run, where the receipt must be committed: the report names `none`, `uncommitted` or the carrying unit doc, and the receipt is its `## Log` entry's whole text, so a wrapped line counts and a fenced quote never does |
| `journal-corpus [--root <dir>] [--json]` | the journal corpus reader — the session journal joined into the audit's corpus |
| `repository-state [--root <dir>] [--json]` | the Normalized Repository State reader — what is frozen and what a contradiction is (feature 18) |
| `residual-classify <surface> [--inventory --base <rev>] [--root <dir>] [--json]` | the residual classifier — consumed, promised, orphan or half-built, with the consuming line named |
| `single-repo-leaks [--root <dir>] [--json]` | the single-repo-leak census — every subcommand declares the root it resolves against, and the read-only project rows are probed on a consumer-shaped tree |
| `self-supervising-diff [--diff <file> | --base <rev> [--head <rev>] | --list] [--root <dir>] [--json]` | the judge-immunity detector — a diff touching a declared supervisory surface emits the mandatory typed finding itself, from the code-declared self-verifying list |
| `ceremony-re-measure [--root <dir>] [--previous <file>] [--json]` | the ceremony re-measure report — one verdict candidate per ceremony piece joining the telemetry rows, the gate receipt and the declared profile, `not-measured` when the telemetry cannot measure it, cadence keyed to the model generation, advisory only |
| `restatement-sweep [--root <dir>] [--json]` | the restatement sweep — a seeded rule worded a second time outside its owner |
| `workflow-doctor <mine\|battery\|bundle\|route\|publish> [--root <dir>] [--json]` | the ceremony-failure doctor — the project's own record mined, anonymized and routed upstream with consent |
| `test-obligation-tags [--root <dir>] [--sweep] [--json]` | the test-obligation tag gate — every suite declares what it protects and what it proves |
| `retention-debt [--root <dir>] [--json]` | the retention debt sensor — proved-merged units still carrying the full carrier |
| `machine-region-retirement [--root <dir>] [--json]` | the machine-region retirement report — which always-loaded `normative-surfaces@1`/`rendered-facts@1` row lost its last live consumer, with the evidence, as a recommendation the owner decides on (feature 808) |
| `materialize-audit [<dir> \| --root <dir>] [--baseline <path>] [--json]` | the on-demand materialization-gap sweep — rung-classified candidates read from the target's own declarations, reporting not materializing; the guide is fixed to the target's `AGENTS.md` |
| `setup-env [--check] [--root <dir>]` | the authoring toolchain check and its consent-gated install. It provisions bun, so it is the one command that cannot be launched by bun; its bootstrap form is the launcher at the pin, whose spelling and order this contract owns (§ What a skill cites) and whose route `docs/workflow/SETUP.md` documents — never a `scripts/` forwarder |
| `ceremony <object> <op> [flags...]` | the closed ceremony CLI — `workspace`, `docs`, `findings`, `ledger`, `unit`, `plan`, `tier`, `passive`, `review`, `acceptance`, `refutation`, `fusion`, `delta`, `progress`, `evidence`, `commit`, `roadmap`, `pr` (see the crate README's ceremony row for the live object set) |
| `unit-doc`, `roadmap`, `changelog`, `budgets`, `manifest`, `config` (including `config default`, the materialization the console and `init-workspace` run), `doc`, `section`, `relay`, `memory`, `log`, `journal`, `resolve-passes`, `verify`, `resources`, `provision` | the typed file services and the other guards (see the crate README) |

## Exit codes

Two contracts coexist and neither is negotiable:

- **Editor services and the runner's guards**: `0` success, `1` usage error,
  `2` refusal or ceremonial block — a refusal prints
  `EDIT REFUSAL — <reason>` (or the service's own `<SERVICE> REFUSAL —` line)
  **before** any byte moves.
- **The ceremony CLI**: `0` success with JSON on stdout, `1` usage error as
  JSON, `2` a ceremonial block. A sensor keeps its own published code
  (`needs-input`: `0` answered, `1` refused, `2` usage; `phase-lint`: `0` pass,
  `1` blocked or usage).

A caller reads the exit code and the fixed block; it never parses stderr to
decide what happened.
