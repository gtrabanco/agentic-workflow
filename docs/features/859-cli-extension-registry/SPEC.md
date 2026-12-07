---
# Uncomment and set the keys the unit needs; until type/scope are set, the readers fall back to the folder
# (type) and to the requirement count (scope).
type: feature
scope: large
ac-hash: ef2ac36bc14917ae518cb352f5a6c51ccbaae71a8db22f27b71c392d4c5e94bb
roadmap_summary: Issue [#859](https://github.com/gtrabanco/agentic-workflow/issues/859) (M/L): an extensible command surface — project-declared extensions register runner subcommands through the single dispatch seam (`RUNNER_COMMANDS` in `src/runner/cli.mjs`) with a typed name-collision refusal, consent-gated deterministic loading, and the shipped execution contract (envelopes, IR12, feedback tiers); plus the CLI crate gains an `exports` map pinning its public API at the train version (schema-package precedent), superseded deep imports deleted in the same change (IR6).
---

# 859 — cli-extension-registry

> One-line: the runner's command surface becomes extensible — project-declared,
> consent-gated, versioned, typed extensions register subcommands through one
> dispatch seam that covers today's commands, tomorrow's shipped ones and
> future project ones — and the crate publishes that seam as a versioned
> library API typed for JS and TS.

```text
doc-provenance@1
written_by: agentic-workflow@5.0.1
schema: @gtrabanco/agentic-workflow-schema@5.0.1
format: unit-doc@2
grammars: {"findings-table":1,"log-kind":1,"obligations":1,"unit-doc":1}
created_by: {"tool":"pi-coding-agent","model":{"name":"glm5.3-flash"},"reasoning_effort":"high"}
```

```text
retention-declaration@1
path | disposition
TASKS.md | trimmable · legacy carrier
PLAN.md | trimmable
progress.md | trimmable · legacy carrier
ACCEPTANCE.md | trimmable · legacy carrier
testing.md | trimmable
CHECKLIST.md | trimmable
BRIEF.md | trimmable
pr-body.md | trimmable
external-verify.md | trimmable
review-findings.md | trimmable
planning-findings.md | trimmable
SPEC.md | kept
decisions.md | kept
known-issues.md | kept
planning-obligations.md | kept
planning-evidence.md | kept
architecture-notes.md | kept
sources.md | kept
research.md | kept
```

## Specs

Requirements, each numbered `S#` and quoting the requester's own words verbatim
between the quote markers. Cut one requirement per distinct ask, in the order the
request states them.

**S1 — the runner subcommand surface is extensible (issue #859, gap 1).**
> "1. **A runner subcommand is not extensible.** Every consumer of the universal CLI can only invoke the closed set `RUNNER_COMMANDS` ships that day. A project, an operator or a companion package cannot add or constrain a subcommand without touching agentic-workflow's code — the exact gap the charter names (*"some parts are and must stay opinionated … It must stay easy for a user to add their own hooks/plugins"*) and the reason this repository still keeps project-specific behavior stitched beside product code."

**S2 — the crate ships no library surface (issue #859, gap 2).**
> "2. **The crate ships no library surface.** `@gtrabanco/agentic-workflow` (the universal CLI) declares `bin` + `src` + `files` but **no `exports` map** — the only consumption shape today is a deep, unversioned import path that names bytes of whatever checkout or version happens to be reachable."

**S3 — a universal command-resolution strategy (owner steer).**
> "We need a universal strategy that makes available any current subcommand extensibility and future possible subcommands that currently doesn't exists"

**S4 — the extension contract is versioned and typesafe for JS/TS (owner steer).**
> "The extensibility should be also versioned and typesafe for js/ts"

The `spec-requirement@1` grammar and its correction rule are owned by
`docs/features/_TEMPLATE/SPEC.md` §Specs.

## Impact

- **The bin's duplicate command listing** (`packages/agentic-workflow/bin/agentic-workflow.mjs:702`) is a
  hand-written literal beside the frozen table; the universal seam (S3) supersedes it —
  any derived rendering of the command set is generated from the resolution seam
  (the registry), never hand-listed. The same holds for `help` output
  (`src/runner/help.mjs`) and the pi run tool's subcommand vocabulary.
- **Parallel unit #858 (PR #862, `fix-858-retire-cli-command-shims`).** It deletes the
  `scripts/` shim class and re-points every consumer through the crate's runner
  resolver. This unit composes with the resolver-route world 858 produces:
  extensions always resolve against the **project root** (the cwd), never against a
  checkout-local script path, so the single-repo-leak census (#717) keeps holding and
  the shim retirement never re-opens a second invocation class. Files both units
  touch: `packages/agentic-workflow/bin/agentic-workflow.mjs`, the crate README,
  `package.json` — the batch scheduler must order the lanes.
- **Downstream consumers named by the issue:** #802's deferred-tool factory (reads
  `RUNNER_COMMANDS`; an extension with an `outputSchema` must flow through it with no
  factory-side change), #844's destinations adapters (consume the same registry,
  never a second intake path), #855's library-API acceptance criterion (its
  `readTelemetry()`/`filterSamples()`/`aggregateBy()` exports land on this unit's
  exports surface).
- **Deep-import consumers inside the repo:** `docs/workflow/CONFIG.md` documents
  `@gtrabanco/agentic-workflow/src/config/api.mjs` and `src/config/materialize.mjs`
  as the config-CLI consumption shape, and the pi package's TS sources import deep
  paths (`@gtrabanco/agentic-workflow/src/…`, judged by `pi-compat-guard`). With an
  `exports` map, deep imports are blocked for externals — the mapped public surface
  must cover them or the superseded prose is deleted in the same change (IR6, AC3).
- **What stops being true:** the frozen-table-only dispatch narrative, the "no exports
  map" README statement, and the claim that the command set can never widen in a
  compatible way.

## Surfaces

- `package.json` (workspace) — version-parity gate reads it
- `packages/agentic-workflow` — bin, `src/runner`, README machine regions
- `.pi/` — the extension descriptor's project-side home (the separators of
  #858/#855 share this tree but occupy different files)

## Integration surfaces

| Surface or consumer | Wiring this unit delivers | Status |
|---------------------|--------------------------|--------|
| #802 deferred-tool factory | extensions with `outputSchema` register through the same registry the factory reads — no factory-side change | pending (review resolves) |
| #855 library-API criterion | the crate's `exports` map is the surface its `readTelemetry()`/`filterSamples()`/`aggregateBy()` criterion needs | pending (review resolves) |
| #844 destinations adapters | consume the same registry instead of growing a second intake path | pending (review resolves) |
| pi `agentic_workflow_run` run tool | its subcommand vocabulary is derived from the registry, not hand-listed (scope decided at design) | pending (review resolves) |

## Non-functional requirements

| Requirement | Applies to | Status |
|-------------|-----------|--------|
| error states (fail-closed) | every new refusal — collision, unknown contract version, consent absent, malformed descriptor | covered by AC2's typed statuses and the registry's refusal grammar |
| observability | extension loading states land on stderr through the feedback channel (IR12), declared once per session | covered by the shipped execution contract |
| security-by-default | extensions are consent-gated, off by default; shipped commands first; no silent shadowing | covered by AC2 |
| i18n-and-copy | the crate's committed artifacts stay English-only | n/a — no new user-facing copy beyond refusal lines |
| a11y | CLI-only surface | n/a |

## Acceptance criteria

Induced from the issue's six criteria (each maps to its requirement below), plus
the owner's two steers as S3/S4-derived additions (AC7, AC8).

1. A demo extension registers a subcommand that answers through the standard
   envelope; a name-collision refusal and a `run`-through return are pinned by
   test (the shipped dispatch contract). *(S1, S3)*
2. Extensions demand consent: absent consent is a declared inert state naming
   the consent file; a malformed extension degrades declared once per session. *(S1)*
3. The crate's `exports` map pins the public API at the train version; the
   version-parity gate re-pins green; the superseded deep paths are deleted in
   the same change. *(S2)*
4. The demo extension carries an `outputSchema` and answers as a deferred tool
   through #802's factory without a factory-side change. *(S1)*
5. The registry contract has exactly one owner doc; every new closed vocabulary
   appears in the normative-surfaces inventory exactly once; no prose restates a
   machine value. *(S1, S3)*
6. Shipped-command receipts are byte-identical with and without a loaded
   extension. *(S3)*
7. **Universal seam:** the shipped table, a future shipped subcommand and a
   project-declared extension all resolve through the same dispatch seam;
   `help` output, the bin's usage string and the derived command enumerations
   are generated from it — no second hand-maintained copy of the command list
   survives in the change (the `bin` literal at line 702 is one). *(S3)*
8. **Versioned + typable:** the extension descriptor carries an explicit
   contract version and an unknown or too-new one is a typed refusal (the pin
   rule's fail-closed bar); the public API is published typed — TypeScript
   resolves real declaration files through the exports map, plain JS reads the
   same shapes (JSDoc), and both compile clean in a scratch project against the
   pinned train. *(S4)*

## Retirements

Strictly additive at the crate level, with one declared supersession: the deep
import path class (`@gtrabanco/agentic-workflow/src/…`) as a **published**
consumption shape, superseded by the `exports` map in the same change that
supersedes it (IR6) — in-repo relative imports stay intra-repo and are
unaffected; the CONFIG.md prose naming deep config imports is re-pinned or
deleted in the same change. The `bin:702` usage literal is superseded by the
generated rendering (AC7). Planned consumer: #855's library-API criterion
(`residual-promise@1` rows land in `decisions.md` at plan time).

## Non-goals

- No network transport, no server, no plugin process — an extension runs in the
  same process as the dispatcher it registers into.
- No model-in-loop extension: extensions are deterministic only.
- No override of gate vocabularies, receipt families or the closed sets already
  published — extension kinds name seams, they never widen published sets
  (vocabulary-residency).
- Not the runner-server: hosting, sessions and remote execution stay out.
- No backward-compat support for the superseded deep paths (IR6) and no
  re-introduction of a second invocation class 858 retired.

## Risk tier

`runner ceremony tier classify` was run with no paths declared (the change is not
yet on disk): verdict **standard by fail-closure** ("the change names no path, so
nothing proves it inert — fail closed upward", `reason_kind: empty-change`,
task_size: understood, contained risk, resumable-from-diff, ceremony: unit-doc).
The planner re-runs `--paths` at cut time with the touched set; an escalation into
`high` carries the verdict's `signals[0]` verbatim into `## Impact`.

- **Tier** — standard (provisional) · **Task Size** — understood + contained + resumable
- **Named high-risk item** — none — provisional verdict ran on an empty path set

## Future

- 2026-12-07 — model-backed extension slot stays #444's, registered through the
  same seam when it un-postpones (from the issue body). Status: `open`.
- 2026-12-07 — a canary cut immediately after this unit so the mechanism is
  available to installs outside the authoring train (from the issue body).
  Status: `open` — release step decides.

## Future cost

- Every new closed vocabulary the registry publishes joins the
  normative-surfaces inventory exactly once (AC5) — binds the crate authors.
- The generated command enumeration must stay generated: any new hand-listed
  copy of the command set is a regression (IR11) — binds crate authors and
  reviewers.
- The exports map pins the public API at the train version; a surface leaving
  the map dies in the change that supersedes it (IR6) — binds the package.

## Applicable tests

Triage decides; the draft inventory: the crate's registry suite
(`packages/agentic-workflow/test/`), the universal-seam dispatch tests
(collision refusal, unknown-version refusal, consent inert, malformed degrade,
generated help/usage parity, receipt byte-identity), the exports-map parity test
(train pin), and a scratch-project TS/JS compile check for AC8. The test suite
lands red-first in its own commit before each implementation (IR4).

## Known pre-existing issues

- **`pi-compat-guard` TS2307 on deep imports** (recorded in `docs/fix/429-log-session-command/SPEC.md`
  E10/E12): the pre-existing failure class `Cannot find module '@gtrabanco/agentic-workflow/src/…'`
  in TS scratch projects — **affects** this unit: the exports map is the declared
  repair surface; the guard's verdict is re-pinned in this change, not excused.
- **Workspace install in this worktree** was missing at lane start
  (`node_modules` absent, schema `dist/` unbuilt); provisioned via the setup check
  during this lane. Does-not-affect: it is solver state, not the product.

## Tasks

Draft cut — the plan step re-cuts order and validators after the design answers.

- P1 — the universal dispatch seam: one registry-resolution seam that composes
  the shipped `RUNNER_COMMANDS` table with consent-gated extension registrations;
  every derived enumeration (bin usage, help, exported vocabularies) generated
  from it; the bin literal and every restated copy deleted in the same change
  (validator: the crate registry + seam suites exit 0; `rg` finds no second
  command-list copy)
  (Implements: S1, S3)
  - Relevant files: packages/agentic-workflow/src/runner/cli.mjs, packages/agentic-workflow/bin/agentic-workflow.mjs, packages/agentic-workflow/src/runner/help.mjs
- P2 — the extension registry: deterministic discovery from `.agentic-workflow/`
  with stem-resolution, typed collision refusal (shipped first, names both
  owners), consent gate (absent consent = declared inert naming the consent
  file, off by default, two explicit gates), malformed extension degrades
  declared once per session, unknown/too-new contract version typed refusal,
  execution under the shipped contract (envelopes, IR12, feedback tiers, the
  root census)
  (validator: `bun packages/agentic-workflow/test/runner.extensions.test.mjs` exits 0 —
  collision, consent, malformed, version, receipt byte-identity)
  (Implements: S1, S4)
- P3 — the versioned + typed library surface: the crate's `exports` map pins the
  public API at the train version with `types` conditions; declaration files
  compile clean in a scratch TS project and plain JS reads the same shapes
  (JSDoc); the superseded deep paths die in the same change and the CONFIG.md
  prose re-pins
  (validator: the exports/parity suites exit 0; scratch `tsc --noEmit` +
  `node import` exit 0)
  (Implements: S2, S4)
- P4 — the demo extension with an `outputSchema` answering through #802's
  factory without a factory-side change, and **one in-repo consumer** of the
  registry dogfooded in this unit (D5, below), so the wire carries real
  traffic the day it lands
  (validator: `bun packages/agentic-workflow/test/runner.extensions-factory.test.mjs`
  exits 0)
  (Implements: S1)
- P5 — contract ownership and inventory: the registry contract lands in ONE
  owner doc (the crate README machine region), new vocabularies join the
  normative-surfaces inventory once, config questions land in `docs/workflow/CONFIG.md`
  (validator: `bun scripts/normative-drift.test.mjs` and the claim-staleness
  checks exit 0)
  (Implements: S1, S3)
- P6 — verification: the full gate and the byte-identity receipt run described
  in AC6/AC7 (validator: `node scripts/run-root-suite.mjs` exits 0)
  (Implements: S3, S4)

### Planning evidence

M/L unit: the ledger lives in the unit folder's `planning-evidence.md`
(created by the plan step; this section names it — never both).

### Obligations

M/L unit: the ledger lives in the unit folder's `planning-obligations.md`
(created by the plan step; this section names it — never both). Before the unit
ships, every row is `verified` (or an evidenced `n/a`).

## Path protection

The plan-declaration block the Tier 1 gate reads (`path-protection-plan@1`,
owner: `skills/orchestration-envelope/references/TURN_CONTRACT.md`). Added at leg 1
execution: the planning cut omitted it, so the gate ran `malformed-declaration`
(fail-closed) over the planning range.

```text
path-protection-plan@1
freeze-after: P4
kind | path | justification
created | packages/agentic-workflow/test/runner.registry.test.mjs | the seam's own contract: the composed resolution over the shipped table, the registration door and its typed refusal, the derived enumerations and the shipped-set answer with no registrations (S1/S3, AC7); a new file, no pre-existing case touched
```

Each later phase appends its own created rows at phase close (forward
propagation) — the grading tiers are `tests: strong` for P2's registry, P3's
exports parity and P4's factory-composition suites.

## Triaged steps

> Pasted verbatim from `bun packages/agentic-workflow/bin/agentic-workflow.mjs unit-route --triage 859` · 2026-12-07 · exit 0.
> This block is the machine's authoritative step list; the lane never re-derives or reorders it
> (owner: `skills/unit-lane/SKILL.md` §Turn contract).

```text
TRIAGE — 859 (feature)
Steps: research, design, plan, implement, tests, evidence, review, docs, release
Tiers: research: cheap, design: strong, plan: cheap, implement: cheap, tests: strong, evidence: strong, review: strong, docs: cheap, release: strong
Skipped: none
Budget: strong

relay: bootstrap-needed — no packet at .agentic-workflow/relays/859-cli-extension-registry
relay-seam: ask (relay.seam; absent = ask) — the question stays open
```

## Findings

OPEN rows only: a row a review persisted as fix-now work and no fold has closed
yet. A folded row leaves this table and becomes a `## Log` line. Rows are appended
by `review-change` and `triage-issue`; this section is that ledger's collapsed
carrier, never a second ledger.

```text
findings-table@1
column | shape | what it holds
id | F<n> | the stable finding id a fold and a log line cite
target | S<n> · <file>:<line> | the requirement or the location the finding names
axis | <axis> | the review axis that found it
severity | BLOCKER \| CRITICAL \| WARNING \| SUGGESTION | the published ladder (meanings owned by `skills/review-implementation/references/CLASSIFY.md` §Severity ladder)
impact | blocking \| docs-only \| report-only | whether the finding affects behaviour, only documents, or nothing that blocks
class | product \| plan \| source \| environment \| runtime \| workflow | the owner that repairs it
route | fold \| replan-in-unit \| decision-required \| product owner — … \| <free prose> | where the row goes
```

| id | S# / file:line | axis | severity | impact | class | route |
|---|---|---|---|---|---|---|

## Log

- **L1** — 2026-12-07, the request, verbatim:
  ```
  feat(cli): an extensible command surface — extensions register runner subcommands as plugins, and the crate ships a declared library API (#859)
  ```
- **L2** — 2026-12-07, owner steer 1, verbatim: "We need a universal strategy that makes available any current subcommand extensibility and future possible subcommands that currently doesn't exists"
- **L3** — 2026-12-07, owner steer 2, verbatim: "The extensibility should be also versioned and typesafe for js/ts"
- **E1** — 2026-12-07, `elicitation check --bank skills/unit-lane/references/ELICITATION.md --spec docs/pre-spec/2026-12-07-859-cli-extension-registry.md` · exit 0 · `ELICITATION CHECK PASS — 5 row(s) · 0 question(s) · feature`.
- **E2** — 2026-12-07, `unit-doc 859-cli-extension-registry validate` · exit 0 · `{"ok":true,"violations":[]}` (after the obligations ledger landed).
- **E3** — 2026-12-07, `unit-route --triage 859` · exit 0 · block pasted to `## Triaged steps`; includes `relay: bootstrap-needed` + `relay-seam: ask`.
- **E4** — 2026-12-07, `runner memory probe` · exit 0 · `MEMORY PROBE — degraded` — `session-ambiguity failed: doctor-error sync_target_closed_space (20 findings)`; recorded once, work continues.
- **P1** — 2026-12-07 05:05, cut the unit: pre-spec pass, SPEC + planning-obligations seeded, triage block pasted → `575432950` — next: the design batched ask + the relay route (amended commit `83929ea75`).
- **D1** — 2026-12-07, design step: D1–D5 recorded from the owner's batched ask (form `a19854af`, five of five answered).
- **D2** — 2026-12-07, AC section frozen: frontmatter `ac-hash` set from `sectionText` (the scaffold reader, convention verified against unit 794) — the coherence check (d) now holds against that hash.
- **D3** — 2026-12-07, leg 1 (P1): the plan-record repair before execution — phase-lint box 8 blocked P2–P5 (validator spans with no backticked command; `Implements` links not on their own line). Repaired the `## Tasks` bullets mechanically only: backticked the concrete validator suites the sibling-suite convention names (`runner.extensions.test.mjs`, `runner.exports.test.mjs`, `runner.extensions-factory.test.mjs`), kept every word of the validators and no step content changed — the AC section is untouched.

## Next

The relay bootstrap: `runner relay check 859`, then leg 1 (P1, the universal
seam) — the owner chose Relay legs (decisions.md Q1, 2026-12-07).

## Design decisions (design step done 2026-12-07 — owner batched ask, form `a19854af`)

- **D1 — Execution route: Relay legs.** the packet bootstraps below; one leg
  per phase, legs 1–6 = P1–P6, leg 7 = the fresh-context coherence review.
- **D2 — Descriptor home: disk dir + config consent.** Extensions declare in
  `.agentic-workflow/extensions/<name>/` (descriptor + module); the unified
  config base section holds enablement/consent — operators manage extension
  state like every other config key (#427 mechanics). Off by default.
- **D3 — Contract types: the schema package owns them.**
  `@gtrabanco/agentic-workflow-schema` publishes the descriptor contract,
  envelope types and validation (its `dist/index.d.ts` + JSON-Schema exports
  precedent); the crate re-exports the typed contract.
- **D4 — pi tool surface: deferred to #802's composition.** This unit ships
  the seam and the exports map; widening the pi `agentic_workflow_run` tool is
  its filed consumer's change (no second ad-hoc schema pass).
- **D5 — Demo scope: core + one in-repo consumer.** The demo extension ships,
  and one in-repo consumer (a docs/telemetry demo-adjacent kind) consumes the
  registry in this unit, dogfooding the wire.

The design step's batched ask (descriptor home, consent route, types residency,
pi-tool scope) — then triage, then the plan re-cut.

## References

- Issue [#859](https://github.com/gtrabanco/agentic-workflow/issues/859) (roadmap row `859 · cli-extension-registry`); unblocks #855 and #802 (native `blocked-by` on the forge), related: #844, #654, #427
- Pre-spec: `docs/pre-spec/2026-12-07-859-cli-extension-registry.md`
- Import precedent: `packages/agentic-workflow-schema/package.json` exports map; `docs/workflow/CONFIG.md` § Adding a config key
- Parallel unit: docs/fix/858-cli-shim-retirement (PR #862) — compose, never fork
