---
type: fix
scope: large
roadmap_summary: Issue [#858](https://github.com/gtrabanco/agentic-workflow/issues/858) — retire the `cli-command:` shim class under `scripts/`: the gate composes every product-shaped step through the crate's own runner resolver (never a shim path, never a hard-coded launcher), the 38 shims delete in the same change as their consumers, the 36 sibling suites re-point to the crate entry, and the live prose re-pins runner-first with the `AGENTS.md` frontier row.
---

# fix/858-cli-shim-retirement

> Fix specification — the `cli-command:` forwarders under `scripts/` were the seam
> #553 left behind: one thin file per product command, marked so a reader could
> tell a product command from this repository's own tooling. Nothing pinned the
> frontier, and the incident that opened the thread proved the cost — `/batch-scheduler`
> resolved to `node scripts/batch-scheduler.mjs`, a shell route through a
> checkout-local shim instead of the runner, which works, which is exactly why the
> habit survives. This unit deletes the class: the gate composes its product steps
> through the crate's resolver, everything that spawned a shim spawns the crate
> entry, and the prose says one thing.

```text
doc-provenance@1
written_by: agentic-workflow@5.0.1
schema: @gtrabanco/agentic-workflow-schema@5.0.1
format: unit-doc@2
grammars: {"findings-table":1,"log-kind":1,"obligations":1,"unit-doc":1}
created_by: {"tool":"pi-coding-agent","reasoning_effort":"high"}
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

## Issue

`#858` — tracked issue in the project's forge. The PR closes it via `Closes #858`
in the body.

## Specs

**S1 — Apply issue #858 to this repository.**
> Apply to this repository: issue #858

**S2 — Retire the shim class, product-side.**
> This unit retires the shim class product-side: the gate re-routes to the runner closed set, every retired shim and its pairing surface delete in the **same** change that supersedes it (IR6 — no backward-compat support), and the prose re-pins so the ambiguity can never teach the habit again.

**S3 — Gate re-route first, delete second — one PR.**
> **Gate re-route first, delete second — one PR.** Every gate step whose argv names a product shim (`scripts/test-impact.mjs`, `scripts/docs-generate.mjs`, `scripts/gate-receipt.mjs`, `scripts/relay-packet.mjs`, `scripts/findings-corpus.mjs`, …) switches to the runner form (`bunx -y @gtrabanco/agentic-workflow@$(awk -F'"' '/"version"/{print $4; exit}' "${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}/npm/node_modules/@gtrabanco/pi-agentic-workflow/package.json") <subcommand> [args]`) with the equivalences verified step by step (`--root`, `--issues-file`, `--push-base`, `--json`, …). The closed candidate set resolves, never a hard-coded launcher.

**S4 — Delete in the superseding change (IR6).**
> **Delete in the superseding change (IR6).** Each product shim is deleted in the same change; nothing stays alive for an older caller. The retired shims' sibling suites either re-point to the crate module (the tests keep judging the module a target project gets — through the crate's own tree now) or die with the shim, same PR. `scripts/structural-sibling-pins` and `scripts/red-first` stop asserting the deleted pairs in the same change.

**S5 — The prose re-pin — one lockstep sweep.**
> **The prose re-pin — one lockstep sweep.** The live citations that name shims by path (`docs/workflow/SETUP.md` ~5, `skills/runner-contract/references/RUNNER.md` ~3, `AGENTS.md` ~12 product routes mixed with legitimate project routes, `docs/workflow/SKILL_CONTEXT_BUDGETS.json` ~13, `docs/workflow/GATE_INVENTORY.md` + `docs/workflow/FEATURE_MAP.md` ~2) re-pin runner-first in the same PR — no dual-read window. `docs/workflow/MIGRATION.md`'s history stays untouched (it is a record, not an instruction).

**S6 — The frontier row.**
> `AGENTS.md` gains the **frontier row**: shims under `scripts/` are gate-only surfaces, never a skill invocation route — the only skill invocation route is the runner (owner: `RUNNER.md`).

**S7 — Fail loudly at the pin boundary.**
> **Fail loudly at the pin boundary.** Before any step lands, verify the pinned bin carries every subcommand the gate needs — the `Unknown service:` refusal must never be the thing that breaks a push silently; the re-route step enumerates the subcommand/flag matrix and refuses the whole landing if the pin is short.

**S8 — Verify before designing (IR10).**
> - [ ] Re-enumerate the shim set live (38 product-marked files measured 2026-12-05; re-count at lane start) and diff it against the gate's actual step argvs — delete only what the gate provably stops citing.
> - [ ] Verify every runtime flag the gate passes (`--root`, `--issues-file`, `--push-base`, `--json`, `--remote`, …) has a runner-form equivalent, or enumerate the gap file:line.
> - [ ] Verify each shim's target module path resolves in the crate (all 38 verified alive today; re-check) and decide per-suite: re-point vs delete, with the list in the unit doc.
> - [ ] Confirm the `session-close` lesson (c830b2879 — `process.exit(main(...) ?? process.exitCode ?? 0)`) holds for every shim the gate will call through the bin; a flattened exit code is a silent green gate.
> - [ ] Confirm `local-gate`'s `--list` step ids unchanged by the re-route (the ids are contract; only the locus moves).

**S9 — Non-goals.**
> - No project-domain script (the ~49 unmarked files: `local-gate`, `red-first`, `worktree-guard`, release pipeline, fixtures) is touched — this change retires the product class only.
> - No behavior change of any gate: machine receipts, exit codes and step ids must survive the PR byte-identically (outputs identical pre/post, modulo the citation itself).
> - No runtime-detection elimination (`runtimeBin`, `installedCandidate`, `runnerLaunch`) — that surface is #802's phase list, entirely out of this unit's scope.
> - No new gate vocabulary, no new gate, unless the re-pin leaves a drift the existing gates cannot see — and in that case the reason ships in the unit's decisions.
>
> Amendment (2026-12-07, correction batch on the external verify): the first bullet's
> literal "no project-domain script … is touched" cannot hold in the superseding
> change — the deletion itself forced import/usage-string re-points in
> `scripts/update-tools.mjs`, `scripts/update-dev-tools.mjs`,
> `scripts/product-audit-journal-fixture.mjs`, `scripts/invocation-drift.mjs` and two
> `scripts/fixtures/promise-coherence/*.md` fixtures, none of which changes behaviour
> beyond naming the surviving module. The touched set is declared in AC9 and
> `## Non-goals` (D7).

**S10 — The issue's acceptance criteria.**
> 1. The gate runs green with every product-shaped step citing the runner form; each step's receipt names the resolved candidate set, not a shim path.
> 2. No `cli-command:` file survives under `scripts/`; no live prose (skills, docs, guide) cites a deleted shim; the file-by-file delete list ships in the unit doc.
> 3. The retired shims' suites re-point or die in the same PR; `structural-sibling-pins` and the root suite stay green under both runtimes.
> 4. `AGENTS.md` carries the frontier row and its `scripts/x.mjs` citations split project from product; a grep-style full-read claim declares the sweep's coverage.
> 5. Gate outputs are output-identical pre/post (machine receipts unchanged); any unexpected delta is a finding, never accepted silently.

## Acceptance criteria

1. `rg -c '^// cli-command: ' scripts/*.mjs` answers 0 matches, and the 38 files named in
   `## Retirements` are absent from `git ls-files scripts` (S1, S2, S4, S10.2).
2. `bun scripts/local-gate.mjs --dry-run --only docs-generated-projection,unit-lineage,dimension-regression`
   names `packages/agentic-workflow/bin/agentic-workflow.mjs <subcommand>` as each step's program
   and argv, names the resolved candidate (`source: installed`), and names no `scripts/<shim>.mjs`
   anywhere in the plan (S3, S7, S10.1).
3. The subcommand/flag matrix is verified before the deletion: every one of the 38 commands
   resolves in `RUNNER_COMMANDS`, carries a `RUNNER.md` `## Subcommands` row and a crate README
   `## Commands` row, and each gate-passed flag (`--check`, `--branch --stage plan`, `--base`)
   is accepted by the bin — proved by `bun test scripts/cli-coverage.test.mjs` exiting 0 (S7, S8, S10.1).
4. Each retired command's no-argument behaviour through the crate entry is byte-identical to the
   deleted shim's, measured as a differential over the base commit in a scratch tree with every
   difference declared (`## Log` E17: 22 byte-identical, 24 equivalent after normalising the root,
   a temp path and the live claim markers, 13 declared deltas with their causes); the one
   refusal-contract delta is `relay`, whose head is the published `RELAY REFUSAL —` the shim's own
   second implementation had drifted from (S3, S8, S10.5).
5. The 36 sibling suites judge the crate entry: `bun scripts/run-root-suite.mjs` and
   `node scripts/run-root-suite.mjs` exit 0 at the head (S4, S10.3).
6. `bun test scripts/test-obligation-tags.test.mjs` exits 0 — every re-pointed suite's
   `protects=` surface exists — and `bun test scripts/structural-sibling-pins.test.mjs`
   plus `bun scripts/red-first.mjs` exit 0 with no deleted pair asserted (S4, S10.3).
7. No live instruction surface cites a deleted shim: `rg -n 'scripts/(<the 38 stems>)\.mjs'
   AGENTS.md README.md docs/workflow docs/CAPABILITIES.md template skills packages/*/README.md`
   answers 0 lines, with the records (`docs/workflow/MIGRATION.md`, `docs/LOGS.md`, the
   historical `sources` notes that record a past measurement,
   `docs/workflow/REPOSITORY_STATE.md`'s frozen evidence cells F003/F010/AD-008, and unit docs of
   closed units) declared and excluded by name (S5, S10.2, S10.4).
8. `AGENTS.md` carries the frontier row verbatim in `## Working rules`, and the
   `blockLines`-pinned `inviolable-rules@1` block still parses
   (`bun scripts/inviolable-rules.mjs` exits 0) (S6, S10.4).
9. `git diff` touches no project-domain script beyond `local-gate.mjs` (product step argv), the two
   project tools that spawned a shim (`unit-cycle.mjs`, `gate-producer-drift.mjs`), the four forced
   re-points the deletion itself requires (`update-tools.mjs`, `update-dev-tools.mjs`,
   `product-audit-journal-fixture.mjs`, `invocation-drift.mjs` — their imports, usage strings or
   allowlist comments name files or rows this change deletes) and two
   `scripts/fixtures/promise-coherence/*.md` fixture re-points; it changes nothing
   under `packages/pi-agentic-workflow/src/runtime.ts` or `runner-bin.ts`, and adds no gate: the
   `local-gate --list` step ids are unchanged (S9, S10.5; the forced set is D7).
10. An armed checkout's drivers name files that exist: `git config merge.docs-generated.driver`
    and `merge.agentic-shared-*.driver` all cite `packages/agentic-workflow/bin/*`, and
    `bun packages/agentic-workflow/bin/agentic-workflow.mjs shared-merge --install` is
    idempotent on the re-armed tree (S2, S5).

## Impact

- **The gate.** `scripts/local-gate.mjs` composes the four product loci that named a shim — the
  three steps (`docs-generated-projection`, `unit-lineage`, `dimension-regression`) and the
  push-range impact probe (`checkImpact` → `test-impact`) — through the crate's `resolveRunner`
  instead of a literal path, so the plan and the step receipt name the resolved candidate. The
  step that already named the crate bin (`skill-context-budgets`) joins the same composition, so
  there is one way a product step is built. The remaining gate steps are this repository's own
  tooling and stay as they are (S9).
- **The crate.** `bin/agentic-workflow.mjs` read `scripts/audit-pr-gate.mjs` out of the judged
  tree to resolve `GATE_NAMES`; it reads the crate module now. `src/telemetry/merge-install.mjs`
  armed the project's `scripts/shared-doc-merge.mjs` when a project replicated the workflow; it
  arms the package entry. `src/doctor/checks.mjs` printed `scripts/*-merge.mjs --install` as a
  repair; it prints the runner form. `src/promise-coherence/index.mjs` declares which validator
  each gate re-runs; those cells name the crate entry now. `src/tool-choice/policy.mjs`'s
  bootstrap allowlist and the schema package's published `NODE_SANCTIONED_SCRIPTS` drop the
  retired bootstrap path — no tree carries it any more.
- **The pi package.** `extension/workflow-tools.ts` spawned the project's
  `scripts/audit-pr-gate.mjs`; `log-session-invocation.ts` names the project's writer script;
  `extension/receipt-guard.ts` prints the two receipt commands as repair hints. All three name
  the runner, which is the only invocation route a target project has.
- **The suites.** 36 sibling suites stop spawning `bun scripts/<name>.mjs` and import/spawn the
  crate entry instead, and their `// test-obligation:` `protects=` cells re-point off the
  deleted files (`test-obligation-tags` refuses a dead protected surface). `cli-coverage.test.mjs`
  keeps its documentation-coverage rules but derives the command set from `RUNNER_COMMANDS`
  instead of from the markers, and pins the marker class as extinct.
- **The prose.** `AGENTS.md` gains the frontier row and loses its product `scripts/` citations;
  `docs/workflow/SETUP.md`, `RUNNER.md`, `FEATURE_MAP.md`, `CLI.md`, the crate and pi READMEs and
  `.gitattributes`' arming comments re-pin. The excluded records and judged-data citations, named
  here for the Retirements receipt's `rg` count: `docs/workflow/MIGRATION.md`, `docs/LOGS.md`, the
  budgets manifest's historical `sources` notes, `docs/workflow/REPOSITORY_STATE.md`'s frozen
  evidence cells F003/F010/AD-008 (the snapshot's own contract keeps them), `scripts/fixtures/**`
  and the suites' judged-path strings (test data, never instructions), the surviving
  `bin/<stem>.mjs` crate entries (files that exist), and closed unit docs — none re-pinned.
- **Live local state.** This checkout's `.git/config` is armed with the two deleted driver
  entries. Re-arming it is part of landing the change, not a side effect: the drivers name files
  that exist again (AC10).

## Surfaces

- `scripts/`
- `packages/agentic-workflow/`
- `packages/pi-agentic-workflow/`
- `packages/agentic-workflow-schema/`
- `docs/workflow/`
- `skills/`

## Integration surfaces

| Surface or consumer | Wiring this unit delivers | Status |
|---------------------|--------------------------|--------|
| `local-gate` product steps (3) | argv composed by `resolveRunner({ installed: <checkout bin> })`, printed in the plan and the machine receipt | delivered in `scripts/local-gate.mjs` |
| `bin/agentic-workflow.mjs` `GATE_NAMES` read | reads `src/audit-pr-gate/index.mjs` from the crate tree instead of the judged project's shim | delivered |
| `src/telemetry/merge-install.mjs` driver entry | arms `bin/shared-merge.mjs` unconditionally (the project entry no longer exists) | delivered |
| `src/doctor/checks.mjs` repair rows | the two merge-install repairs print `runner shared-merge --install` / `runner docs-generated-merge --install` | delivered |
| `src/promise-coherence/index.mjs` validator cells | the re-run cell names `bin/agentic-workflow.mjs <subcommand>` | delivered |
| `packages/pi-agentic-workflow` extension sources | `workflow-tools`, `receipt-guard`, `log-session-invocation` name the runner, never a `scripts/` path | delivered |
| `NODE_SANCTIONED_SCRIPTS` (schema) + `BOOTSTRAP_SCRIPTS` (crate) | the retired bootstrap path leaves both allowlists together (one vocabulary, two readers) | delivered |
| `.git/config` merge drivers | re-armed to the package entries; `.gitattributes` comments re-pin | delivered (local state + prose) |
| `scripts/test-route-map.json` | the glob that named a deleted shim names the crate module that now carries the behaviour | delivered |

## Non-functional requirements

| Requirement | Applies to | Status |
|-------------|-----------|--------|
| error states (fail closed, typed refusal, one repair) | the resolver in `local-gate` | covered: a step whose argv cannot be composed refuses the run with the resolver's own attempt table instead of silently skipping the step |
| observability (`IR12`, stderr-only progress, machine receipt intact) | every re-pointed command | covered: the re-route changes argv only; each command keeps its own `feedback` channel and its stdout envelope (differential, AC4) |
| security-by-default | the removed `scripts/*.mjs` entries | n/a: no privilege, secret or trust boundary moves; the files deleted are argument forwarders |
| a11y | — | n/a: no user-facing surface |
| i18n-and-copy | the re-pinned prose | covered: every edited line stays English (`IR9`); no translated sibling is created |

## Retirements

One row per deleted surface. The `rg` receipt in the last column is the
`rg -c '<stem>\.mjs' scripts AGENTS.md docs/workflow skills template packages/*/README.md`
count after the sweep (0 = no live instruction cites it; every excluded record and
judged-data citation is named in `## Impact`). Every row's ground is `dead-surface` — the marker class
itself is what the unit deletes, and the command each file forwarded to is
reachable through the crate entry (`RUNNER_COMMANDS`, `RUNNER.md`, crate README).

| Deleted surface | Replaced by | Ground | Live citations after the sweep |
|---|---|---|---|
| `scripts/adversarial-verdict.mjs` | `runner adversarial-verdict` | dead-surface | 0 |
| `scripts/audit-pr-gate.mjs` | `runner audit-pr-gate` | dead-surface | 0 |
| `scripts/batch-scheduler.mjs` | `runner batch-scheduler` | dead-surface | 0 |
| `scripts/check-skill-context.mjs` | `runner skill-context` | dead-surface | 0 |
| `scripts/correction-budget.mjs` | `runner correction-budget` | dead-surface | 0 |
| `scripts/coverage-gap.mjs` | `runner coverage-gap` | dead-surface | 0 |
| `scripts/decision-promotion.mjs` | `runner decision-promotion` | dead-surface | 0 |
| `scripts/delivery-conditions.mjs` | `runner delivery-conditions` | dead-surface | 0 |
| `scripts/dependency-advisory-pass.mjs` | `runner dependency-advisory-pass` | dead-surface | 0 |
| `scripts/differential-baseline.mjs` | `runner differential-baseline` | dead-surface | 0 |
| `scripts/dimension-regression.mjs` | `runner dimension-regression` | dead-surface | 0 |
| `scripts/docs-generated-merge.mjs` | `runner docs-generated-merge` (driver: `bin/docs-generated-merge.mjs`) | dead-surface | 0 |
| `scripts/docs-generate.mjs` | `runner docs-generate` | dead-surface | 0 |
| `scripts/findings-corpus.mjs` | `runner findings-corpus` | dead-surface | 0 |
| `scripts/gate-receipt.mjs` | `runner gate-receipt` | dead-surface | 0 |
| `scripts/journal-corpus.mjs` | `runner journal-corpus` | dead-surface | 0 |
| `scripts/promise-coherence.mjs` | `runner promise-coherence` | dead-surface | 0 |
| `scripts/prose-gate-inventory.mjs` | `runner prose-gate-inventory` | dead-surface | 0 |
| `scripts/relay-packet.mjs` | `runner relay` | dead-surface | 0 |
| `scripts/relevant-files.mjs` | `runner relevant-files` | dead-surface | 0 |
| `scripts/repair-receipt.mjs` | `runner repair-receipt` | dead-surface | 0 |
| `scripts/repository-state.mjs` | `runner repository-state` | dead-surface | 0 |
| `scripts/residual-classify.mjs` | `runner residual-classify` | dead-surface | 0 |
| `scripts/restatement-sweep.mjs` | `runner restatement-sweep` | dead-surface | 0 |
| `scripts/retention-debt.mjs` | `runner retention-debt` | dead-surface | 0 |
| `scripts/review-receipt.mjs` | `runner review-receipt` | dead-surface | 0 |
| `scripts/review-state.mjs` | `runner review-state` | dead-surface | 0 |
| `scripts/roadmap-settle.mjs` | `runner roadmap-settle` | dead-surface | 0 |
| `scripts/scope-manifest.mjs` | `runner scope-manifest` | dead-surface | 0 |
| `scripts/session-close.mjs` | `runner session-close` | dead-surface | 0 |
| `scripts/setup-env.mjs` | `runner setup-env` (bootstrap: `npx --yes @gtrabanco/agentic-workflow@<pin> setup-env`) | dead-surface | 0 |
| `scripts/shared-doc-merge.mjs` | `runner shared-merge` (driver: `bin/shared-merge.mjs`) | dead-surface | 0 |
| `scripts/single-repo-leaks.mjs` | `runner single-repo-leaks` | dead-surface | 0 |
| `scripts/test-impact.mjs` | `runner test-impact` | dead-surface | 0 |
| `scripts/test-obligation-tags.mjs` | `runner test-obligation-tags` | dead-surface | 0 |
| `scripts/test-route.mjs` | `runner test-route` | dead-surface | 0 |
| `scripts/unit-lineage.mjs` | `runner unit-lineage` | dead-surface | 0 |
| `scripts/workflow-doctor.mjs` | `runner workflow-doctor` | dead-surface | 0 |

Per-suite disposition (S8's third checkbox) — every suite is **re-pointed**, never
deleted: each one asserts a behaviour of a command that still ships, so the
suite keeps judging the same module through the crate entry.

| Suite | Disposition |
|---|---|
| the 36 `<shim>.test.mjs` siblings of the files above | re-pointed: crate-entry spawn, crate-module import, `protects=` on the crate module |
| `scripts/cli-coverage.test.mjs` | rules kept, command set re-derived from `RUNNER_COMMANDS`; the three shim-shaped cases die with their subject (recorded below) |
| `scripts/unit-cycle.mjs` (project tooling) | re-pointed: spawns the crate entry |
| `scripts/gate-producer-drift.mjs` (project tooling) | re-pointed: imports the crate module |

Test cases deleted with their subject (deletion authority `scheduled`, ground
`dead-surface`, evidence: the deleted subject is a `cli-command:` file, listed in
this table):

| Case | Why it cannot survive |
|---|---|
| `cli-coverage` "the shim and the runner table call the same module export" | its subject is the shim; with no shim there is no second door to compare |
| `cli-coverage` "the documented fallback and the crate entry point print identical bytes" | its subject is the shim as the documented fallback |
| `cli-coverage` `shims()`'s member assertions (`>= 2 migrated shims`, module-existence, README-flag checks keyed on a shim) | the same subject; replaced by the `RUNNER_COMMANDS`-keyed equivalents |

## Non-goals

- No project-domain script is touched beyond `local-gate.mjs` (product step argv), the two
  project tools that spawned a shim (`unit-cycle.mjs`, `gate-producer-drift.mjs`), the four forced
  re-points the deletion requires (`update-tools.mjs`, `update-dev-tools.mjs`,
  `product-audit-journal-fixture.mjs`, `invocation-drift.mjs`) and two
  `scripts/fixtures/promise-coherence/*.md` fixture
  re-points. `red-first`, `worktree-guard`, `run-root-suite`, the release pipeline and every other
  fixture stay as they are (D7).
- No gate behaviour changes: step ids, exit codes, machine receipts and the offline/test
  classification are untouched; only the locus of three step argvs moves.
- Runtime detection is untouched: `packages/pi-agentic-workflow/src/runtime.ts` and
  `runner-bin.ts` are exactly as they were; #802 owns that surface.
- No new gate and no new vocabulary. The one published-vocabulary edit is a removal
  (`NODE_SANCTIONED_SCRIPTS` loses a path no tree carries), which is the IR6 half of this unit.
- `docs/fix/` and `docs/features/` unit docs of closed units, `docs/workflow/MIGRATION.md`,
  `docs/LOGS.md` and the historical `sources` notes in `SKILL_CONTEXT_BUDGETS.json` are records:
  they are not re-pinned, because they record what ran at a past change.

## Risk tier

```text
risk-tier-verdict@1
tier: high
reason: 5 path(s) touch a named high-risk surface: destructive (packages/agentic-workflow/bin/agentic-workflow.mjs · ../src/doc/retrieval.mjs · (module-level)), publish (scripts/lint-changeset.test.mjs)
reason_kind: named-high-risk
task_size: understood=true contained_risk=named resumable_from_diff=true ceremony=unit-doc+review-change verification=review-change
signals:
  - packages/agentic-workflow/bin/agentic-workflow.mjs — destructive
  - scripts/lint-changeset.test.mjs — publish
```

- **Tier** — `high` · **Task Size** — understood, named risk, resumable from the diff
- **Named high-risk item** — `destructive` on
  `packages/agentic-workflow/bin/agentic-workflow.mjs` (the capability analyser
  follows the bin's import of `../src/doc/retrieval.mjs` and reads the module-level
  walk as a removal path; the change itself adds a display helper and three env
  re-points) and `publish` on `scripts/lint-changeset.test.mjs` (the path-pattern
  table matches the file's name, not its content: the case's cited sample moved to
  the crate module). Both are quoted in `## Impact`.

The verdict is the classifier's at the head (`runner ceremony tier classify --base
main`). Its ceremony names `review-change`; this unit was applied inline under the
owner's own instruction that its surgery is never reviewed by the workflow it
changes (§4 of the request), with the owner as the external verifier — recorded as
`D5`.

The verdict is the classifier's at cut (an empty diff at lane start). The
implementation re-runs `runner ceremony tier classify --base main` at the head and
re-pins the block if the change escalates it (recorded in `## Log`).

## Future

- **Deferred to #802 (soft, declared).** `runnerLaunch`/`installedCandidate`/
  `runtimeBin` stay as they are; a deferred-tool factory over the same subcommands
  is #802's. Deferred 2026-12-07, status `planned`.
- **Deferred to #859 (soft, declared).** The project-declared extension registry is
  what makes a *third* party able to add a command without touching the crate;
  nothing here needs it. Deferred 2026-12-07, status `planned`.

## Future cost

- Every new product command lands in `RUNNER_COMMANDS`, `RUNNER.md` and the crate
  README — `cli-coverage` refuses a command missing from any of the three. Binds
  whoever adds a command.
- A new bootstrap-shaped command that must run before bun exists needs a prose
  route without a `node scripts/` literal (`invocation-drift` refuses one) and, if
  it is a node invocation the guard must not rewrite, a row in
  `NODE_SANCTIONED_SCRIPTS`. Binds whoever adds a provisioner.
- A new in-checkout merge driver needs a `bin/` entry, because a driver line is a
  file git executes: the subcommand form cannot be armed. Binds whoever adds a
  driver class.

## Applicable tests

- `bun test scripts/cli-coverage.test.mjs` — the retirement pin (no marker survives;
  every runner command documented and module-backed).
- `bun test scripts/local-gate.test.mjs` — the three product steps compose through the
  resolver and print the resolved candidate.
- the 36 re-pointed sibling suites, via `bun scripts/run-root-suite.mjs`.
- `bun test scripts/test-obligation-tags.test.mjs`, `bun test scripts/structural-sibling-pins.test.mjs`,
  `bun scripts/red-first.mjs`.
- `bun test packages/agentic-workflow/test/*.test.mjs` and
  `bun test packages/pi-agentic-workflow/test/*.test.mjs` for the re-pointed consumers.

## Known pre-existing issues

- **The doc-index suites need the environment's embedding provider unset.**
  `packages/agentic-workflow/test/doc.query.test.mjs` (3 cases) and
  `doc.hybrid.test.mjs` (6) fail on a box exporting
  `AGENTIC_WORKFLOW_DOC_EMBEDDINGS_*`: their fixtures declare "no provider
  configured" and expect `unavailable-embeddings-not-configured`, while a
  configured provider answers `unavailable-embeddings-not-indexed`. Measured with
  the change stashed (the identical 9 failures) and green with those variables
  unset (53/53) — `does-not-affect` this unit, and the gate run recorded in
  `## Log` names the unset it used.
- The same class in the pi package: `embed-profile-e2e` and
  `embed-profile-default-on` (6 cases) read the same variables — `does-not-affect`,
  same measurement (30/30 with them unset).
- `scripts/phase-lint.test.mjs` declares its own 240 s suite bound and a
  six-worker node run on a loaded box can exceed it — `does-not-affect`: the
  CI-shaped run (`node scripts/run-root-suite.mjs`, four workers) exits 0 with 153
  PASS, and the suite holds 72 s standalone.
- `batch-scheduler`'s no-argument plan is not byte-stable across two runs in the
  same tree (the claim/lane marker differs) — `does-not-affect`: it is no gate step
  and the unit does not touch it; recorded so the differential's unstable row is
  not read as a regression.
- `scripts/fixtures/ceremony-findings-ledger/review-findings.md` cites shim paths as
  a fixture of a *past* unit's ledger — `does-not-affect`: it is a fixture, never an
  instruction.
- `workflow-status --rag` is documented in the crate README and in `help.mjs` and
  parsed by no module (measured 2026-12-07 by the new table-wide flag rule, which
  allowlists that one pair with its reason) — `does-not-affect`: pre-existing drift,
  and repairing or withdrawing a documented flag is a product decision this unit
  does not own.

## Tasks

- P1 — Pin the retirement in the suites it belongs to: `cli-coverage` gains the
  marker-extinction pin and derives its documentation rules from `RUNNER_COMMANDS`,
  and `local-gate.test.mjs` pins the composed argv of the product steps and the
  impact probe. Observed RED before any file is deleted. (validator:
  `bun test scripts/cli-coverage.test.mjs` and `bun test scripts/local-gate.test.mjs`
  exit 1 with the new cases red)
  (Implements: S2, S3, S7, S10)
  - Relevant files: scripts/cli-coverage.test.mjs, scripts/local-gate.test.mjs
- P2 — Compose the gate's four product loci (three steps plus the push-range impact probe)
  through `resolveRunner` (installed candidate = the checkout's crate bin;
  `AGENTIC_WORKFLOW_RUNNER` still wins), refuse the run loudly when nothing composes, and
  print the resolved candidate in `--dry-run` and on each composed step's receipt line.
  (validator: `bun test scripts/local-gate.test.mjs` exits 0 and
  `bun scripts/local-gate.mjs --dry-run --only docs-generated-projection,unit-lineage,dimension-regression`
  names the crate bin and `runner: installed` with no `scripts/<shim>.mjs` line)
  (Implements: S3, S7, S10)
  - Relevant files: scripts/local-gate.mjs
- P3 — Re-point the crate's own consumers of the shim paths (bin `GATE_NAMES` read,
  telemetry driver entry, doctor repair rows, promise-coherence validator cells, the
  bootstrap allowlists in `policy.mjs` and `NODE_SANCTIONED_SCRIPTS`) and the two project
  tools that spawn a shim (`unit-cycle`, `gate-producer-drift`).
  (validator: `bun test packages/agentic-workflow/test/` and
  `bun run test` in `packages/agentic-workflow-schema` exit 0)
  (Implements: S2, S4, S9)
  - Relevant files: packages/agentic-workflow/bin/agentic-workflow.mjs,
    packages/agentic-workflow/src/telemetry/merge-install.mjs,
    packages/agentic-workflow/src/doctor/checks.mjs,
    packages/agentic-workflow/src/promise-coherence/index.mjs,
    packages/agentic-workflow/src/tool-choice/policy.mjs,
    packages/agentic-workflow-schema/src/vocabularies.ts,
    scripts/unit-cycle.mjs, scripts/gate-producer-drift.mjs
- P4 — Delete the 38 `cli-command:` files and their `protects=`-dead surfaces in the
  same commit that supersedes them. (validator: `rg -c '^// cli-command: ' scripts/*.mjs`
  matches 0 and `git ls-files scripts` carries none of the 38)
  (Implements: S2, S4, S10)
  - Relevant files: scripts/*.mjs
- P5 — Re-point the 36 sibling suites (spawn the crate entry with `cwd` = the checkout,
  import the crate module, `protects=` on the crate module) and retire the three
  shim-shaped `cli-coverage` cases with their subject.
  (validator: `bun scripts/run-root-suite.mjs` exits 0)
  (Implements: S4, S10)
  - Relevant files: scripts/*.test.mjs
- P6 — Re-point the pi package's three consumers (audit-pr-gate spawn, writer script,
  the two receipt repair hints).
  (validator: `bun test packages/pi-agentic-workflow/test/` exits 0)
  (Implements: S2, S5)
  - Relevant files: packages/pi-agentic-workflow/src/extension/workflow-tools.ts,
    packages/pi-agentic-workflow/src/extension/receipt-guard.ts,
    packages/pi-agentic-workflow/src/log-session-invocation.ts
- P7 — The prose re-pin: the `AGENTS.md` frontier row plus its product citations,
  `SETUP.md`, `RUNNER.md`, `FEATURE_MAP.md`, `CLI.md`, the crate and pi READMEs,
  `.gitattributes`' arming comments, the live usage strings inside the crate's own
  modules, and `test-route-map.json`'s globs.
  (validator: the AC7 sweep — `rg -n 'scripts/(<the 38 stems>)\.mjs'` over the live
  surfaces matches 0 lines)
  (Implements: S5, S6, S10)
  - Relevant files: AGENTS.md, docs/workflow/SETUP.md,
    skills/runner-contract/references/RUNNER.md, docs/workflow/FEATURE_MAP.md,
    docs/workflow/CLI.md, packages/agentic-workflow/README.md,
    packages/pi-agentic-workflow/README.md, ./.gitattributes, scripts/test-route-map.json
- P8 — Re-arm this checkout's merge drivers to the package entries and verify the
  install is idempotent. (validator: `git config --get merge.docs-generated.driver`
  names an existing file and `runner shared-merge --install` reports `unchanged`,
  both exit 0)
  (Implements: S2, S5)
- P9 — Verify the whole unit: the differential over the base commit, the root suite
  under both runtimes, the crate and pi suites, `inviolable-rules`, and `local-gate
  --skip-network`. (validator: `bun scripts/local-gate.mjs --skip-network` exits 0
  and `node scripts/run-root-suite.mjs` exits 0)
  (Implements: S1, S8, S10)
- P10 — Correction batch (external verify 2026-12-07, B1/B2/B4): pin the runner
  citation form in coverage-gap's command heads with its RED-first case, and re-pin
  the dead forwarder paths left in the touched scripts' comments and messages.
  (validator: `bun test scripts/coverage-gap.test.mjs` exits 0 and
  `rg -n '(scripts/)?(gate-receipt|setup-env)\.mjs' scripts/local-gate.mjs scripts/update-dev-tools.mjs scripts/invocation-drift.mjs`
  matches 0)
  (Implements: S1, S4)
  - Relevant files: packages/agentic-workflow/src/coverage-gap/index.mjs,
    scripts/coverage-gap.test.mjs, scripts/local-gate.mjs, scripts/update-dev-tools.mjs,
    scripts/invocation-drift.mjs, scripts/differential-baseline.test.mjs
- P11 — Correction batch, the docs half (B3/B5/B6/B8): restore CLI.md's absolute
  migration rule, re-pin the state snapshot's freshness footer, amend the unit's
  scope claims (AC4, AC7, AC9, Non-goals, the S9 note) and repair the task metadata
  phase-lint refuses.
  (validator: `bun packages/agentic-workflow/bin/agentic-workflow.mjs phase-lint docs/fix/858-cli-shim-retirement/SPEC.md`
  exits 0 with verdict PASS)
  (Implements: S1, S5)
  - Relevant files: docs/workflow/CLI.md, docs/workflow/REPOSITORY_STATE.md,
    docs/fix/858-cli-shim-retirement/SPEC.md

### Planning evidence

This unit is M/L, so the ledger is frozen beside the document:
[`planning-evidence.md`](planning-evidence.md).

### Obligations

This unit is M/L, so the ledger is frozen beside the document:
[`planning-obligations.md`](planning-obligations.md).

## Triaged steps

```text
TRIAGE — 858-cli-shim-retirement (fix)
Steps: plan, implement, tests, evidence, review, docs
Tiers: plan: cheap, implement: cheap, tests: strong, evidence: strong, review: strong, docs: cheap
Skipped: research: trivial scope, design: trivial scope, release: not a feature
Budget: strong
relay: bootstrap-needed — no packet at .agentic-workflow/relays/858-cli-shim-retirement
relay-seam: ask (relay.seam; absent = ask) — the question stays open
relay-next: create .agentic-workflow/relays/858-cli-shim-retirement/ (charter → docs/fix/858-cli-shim-retirement/SPEC.md) · ASK the owner: relay legs, or inline `/execute-phase 858-cli-shim-retirement P1` · STOP for the answer · on "relay" set `State: Active` in .agentic-workflow/relays/858-cli-shim-retirement/status.md then dispatch_relay(packet: ".agentic-workflow/relays/858-cli-shim-retirement", leg: "1") as the final action · legs: 10 = 9 phases + 1 coherence review
```

## Findings

| id | S# / file:line | axis | severity | impact | class | route |
|---|---|---|---|---|---|---|

## Log

- **L1** — 2026-12-07, the request, verbatim:
  ```
  Apply to this repository: issue #858
  ```
- **D1** — 2026-12-07, owner instruction (§3/§4 of the request, and `IR6`): the 38
  `cli-command:` files are all deleted, `setup-env.mjs` included. The bootstrap route
  becomes the launcher form at the pin (`npx --yes @gtrabanco/agentic-workflow@<pin>
  setup-env`), because an exception for one shim would re-create the second class the
  unit deletes — and the bootstrap is exactly where the habit is taught.
- **D2** — 2026-12-07, owner instruction (§4): `docs/workflow/MIGRATION.md`,
  `docs/LOGS.md`, closed unit docs and the historical `sources` notes in
  `SKILL_CONTEXT_BUDGETS.json` are records and are not rewritten; the issue's own words
  say so for MIGRATION.md, and the same ground covers the rest.
- **D3** — 2026-12-07, `S3` read against the resolver the crate already ships: the gate
  composes through `resolveRunner` with the checkout's bin as the `installed` candidate,
  which is what makes the step offline, judges the working copy, and still answers
  `AGENTIC_WORKFLOW_RUNNER` first. A literal `bunx` would put the published train in the
  local gate's path and a network fetch in the pre-push hook.
- **D4** — 2026-12-07, `S5` read against the two gates that read prose: the budgets
  manifest's historical measurement notes cite the *command* a past change measured
  with, and `promise-coherence` reads a `scripts/…` path as a claim about the head —
  so those spellings re-pin (`runner skill-context`, `runner restatement-sweep`, …)
  while the numbers and the dates stay untouched. Three ceilings re-base by the
  manifest's own arithmetic, each with its `sources` row: `AGENTS.md`
  (817/567/18,175), `runner-contract`'s references (5,379) and both `audit-pr`
  routes (12,149).
- **D5** — 2026-12-07, owner instruction (§4 of the request): the change's `high` risk
  tier names `review-change` as its ceremony, and this unit does not run it on its own
  surgery — the owner is the external verifier, and the deterministic gates still ran.
- **D6** — 2026-12-07, `S7` read against `cli-coverage`'s existing scope: the pin that
  matters is "every command the gate calls is a documented, module-backed runner
  command", so the suite derives it from the gate's own `runner:` declarations
  instead of a frozen list (which would rot), and keeps the documentation and module
  rules over the whole `RUNNER_COMMANDS` table.

- **E1** — 2026-12-07, `rg -c 'marker regex' scripts/*.mjs` (the `// cli-command:` head) · no output · 0 markers remain (O1).
- **E2** — 2026-12-07, `git ls-files scripts` intersected with the 38 retired stems · 0 tracked · none of them is in the tree (O2).
- **E3** — 2026-12-07, `bun test scripts/cli-coverage.test.mjs` · exit 0 · 11 pass — the marker-extinction pin and its counter-example, the table-wide documentation/module/flag rules, the gate-composition pin (O5, O6).
- **E4** — 2026-12-07, `bun test scripts/local-gate.test.mjs` · exit 0 · 70 pass — the composed argv, the override's precedence, the refusal when nothing composes, the two impact degradations (O3, O4).
- **E5** — 2026-12-07, `bun scripts/local-gate.mjs --dry-run --skip-network --only docs-generated-projection,unit-lineage,skill-context-budgets` · exit 0 · each plan line carries its candidate, and no shim path appears:

  ```text
  plan: docs-generated-projection — Generated docs projection is current (offline)
    runner: installed · node packages/agentic-workflow/bin/agentic-workflow.mjs docs-generate --check
  plan: unit-lineage — The branch's unit lineage is current when the ceremony piece is due (offline)
    runner: installed · node packages/agentic-workflow/bin/agentic-workflow.mjs unit-lineage --branch --stage plan
  plan: skill-context-budgets — Skill context budgets (offline)
    runner: installed · node packages/agentic-workflow/bin/agentic-workflow.mjs skill-context
  ```

  (O8.)
- **E6** — 2026-12-07, `bun scripts/local-gate.mjs --list` against the base commit's ids · base 26, head 26, lists identical, 0 added, 0 removed (O7).
- **E7** — 2026-12-07, `bun scripts/run-root-suite.mjs` · 153 suites, 0 FAIL; `node scripts/run-root-suite.mjs` · exit 0, 153 PASS, 0 FAIL (both with the doc-index/embed variables unset — see `## Known pre-existing issues`) (O9).
- **E8** — 2026-12-07, `runner test-obligation-tags` · `153 suite(s) · 0 finding(s)` · `verdict: PASS` — no re-pointed suite protects a surface that is gone (O10).
- **E9** — 2026-12-07, `bun scripts/red-first.mjs` · `0 finding(s)` · `verdict: PASS`; `bun test scripts/structural-sibling-pins.test.mjs` · 8 pass (O11).
- **E10** — 2026-12-07, `bun run test` in `packages/agentic-workflow` · green except the 9 declared environment cases; the `rg` sweep over `src/` and `bin/` for the five crate-consumed shim names · no output (O12).
- **E11** — 2026-12-07, `bun run test` in `packages/pi-agentic-workflow` · 1227 pass, the 6 declared environment cases only (O13).
- **E12** — 2026-12-07, `bun scripts/invocation-drift.mjs` · `verdict: PASS` with `allow: scripts/update-tools.mjs`; `bun test scripts/tool-choice-parity.test.mjs` · 4 pass; `bun run test` in `packages/agentic-workflow-schema` · 985 pass (O14).
- **E13** — 2026-12-07, the AC7 sweep over `AGENTS.md README.md docs/workflow docs/CAPABILITIES.md docs/ROADMAP.md template skills packages/*/README.md packages/agentic-workflow/src packages/agentic-workflow/bin packages/pi-agentic-workflow/src .gitattributes` · 0 live instruction lines cite a retired stem. Declared records, counted and left untouched: `docs/workflow/MIGRATION.md` (33 lines), `docs/LOGS.md` (126), `docs/workflow/REPOSITORY_STATE.md` (4), the closed-unit roadmap rows, the budget manifest's historical notes (16), the pi README's incident narrative (2), and the crate's own `bin/docs-generated-merge.mjs`/`bin/shared-merge.mjs` names, which are the surviving entries (O15).
- **E14** — 2026-12-07, `bun scripts/inviolable-rules.mjs` · `PASS inviolable rules: 14 rows · 1 home`; `runner skill-context --documents` · `PASS context documents: 8 budgeted documents` — AGENTS.md at 817 lines / 250 machine / 567 prose / 18,175 est, inside its re-pinned ceilings (O16).
- **E15** — 2026-12-07, `bun test scripts/normative-drift.test.mjs` · 24 pass (O17).
- **E16** — 2026-12-07, `git config --get-regexp merge\.` · every armed driver cites `packages/agentic-workflow/bin/docs-generated-merge.mjs` or `bin/shared-merge.mjs`; a second `runner shared-merge --install` and `runner docs-generated-merge --install` answer `unchanged` for every class with `verdict: PASS` (O18).
- **E17** — 2026-12-07, the differential over a clone of `add640235` carrying the same node_modules and a built `dist` (37 non-mutating commands; `setup-env` excluded because it provisions the tree): 22 byte-identical, 24 equivalent after normalising the root, a temp path and the live claim markers, and 13 declared deltas, each with its cause — `docs-generate` (87 to 49 scripts: the deletion), `findings-corpus`/`restatement-sweep`/`retention-debt`/`roadmap-settle`/`coverage-gap`/`prose-gate-inventory`/`promise-coherence` and the two budget counters (+1 unit doc, +1 script row), `check-skill-context` (audit-pr +1 est: the re-pin), `correction-budget`/`differential-baseline` (the usage string names the runner now), `relay-packet` (the published `RELAY REFUSAL —` head, PE-006's declared delta) and `batch-scheduler` (the base clone has no git remote, so it degrades there and plans here) (O19).
- **E18** — 2026-12-07, `bun scripts/local-gate.mjs --skip-network` · `local-gate: PASS — 18 step(s) in 515s` — the four network steps skipped by the subset, the doc-index/embed variables unset as declared (O20).
- **E19** — 2026-12-07, the final offline gate at the head, after the prose sweep and the budget re-pins: `bun scripts/local-gate.mjs --skip-network --only <every step but worktree-guard>` · `local-gate: PASS — 17 step(s) in 592s`. `worktree-guard` is excluded because a **concurrent session's** detached scratch checkout (`.worktrees/tmp-857-basecheck`, created 02:19 by the #857 worktree, no commit of this unit's) fails it with `DETACHED: a detached worktree is a leftover`; the step is green in this checkout's own state and belongs to whoever owns that worktree.
- **P7** — 2026-12-07 05:10, the prose sweep, the three budget re-pins, the re-armed drivers, the changeset, the projection and the roadmap rows · `60c8515b3`.
- **E20** — 2026-12-07, `runner dimension-regression --base origin/main` · first run: `finding — missing-reverification-evidence` · `verdict | refused` — the range touches two review surfaces (`skills/audit-pr/SKILL.md`, `skills/unit-lane/references/REVIEW.md`) and no changed unit doc recorded a run yet, which this line is. Re-run after recording it below.
- **E21** — 2026-12-07, the same run recorded as its evidence: `evidence | docs/fix/858-cli-shim-retirement/SPEC.md` · `verdict | clean` — 22 dimensions at the base equal 22 at the head, so no review surface the workflow applies was dropped.
- **G1** — 2026-12-07, the unit's commits: `a1dbd0536` (plan + ledgers), `a778a4a5c` (the RED pins), `385098ecb` (the gate composition), `e7d27acc6` (the crate consumers), `419d58925` (the class deleted, the judges re-pointed), `5eaf2cdfb` (the pi consumers), and the documentation/state commit that carries this log.
- **P1** — 2026-12-07 02:40, the plan cut and the two ledgers frozen · `a1dbd0536`.
- **P2** — 2026-12-07 03:05, the retirement pinned RED in both suites · `a778a4a5c`.
- **P3** — 2026-12-07 03:20, the gate composed through the resolver, 70/70 · `385098ecb`.
- **P4** — 2026-12-07 03:45, the crate's consumers re-pointed, the two allowlists shrunk together · `e7d27acc6`.
- **P5** — 2026-12-07 04:30, 38 files deleted, 36 suites re-pointed, the root suite green · `419d58925`.
- **P6** — 2026-12-07 04:50, the pi package's three consumers named the runner · `5eaf2cdfb`.
- **L2** — 2026-12-07, the correction-batch request, verbatim:
  ```
  Apply to this repository: triage and fix those that deserve to fix but understand the context before fix and check you haven't broke another different thing, if you have done, start the loop again until you fixed full symbol/related stuff
  ```
- **D7** — 2026-12-07, the correction batch on the external verify (B6): `S9`'s literal
  "no project-domain script … is touched" cannot hold in the superseding change — the
  deletion forced import/usage-string/comment re-points in `update-tools.mjs`,
  `update-dev-tools.mjs`, `product-audit-journal-fixture.mjs`, `invocation-drift.mjs`
  and two `promise-coherence` fixtures, none of which changes behaviour beyond naming
  the surviving module or row. AC9 and `## Non-goals` now declare that set; `S9` keeps
  the issue's words with a dated amendment beneath them.
- **E22** — 2026-12-07, the batch's RED/GREEN pair: `bun test scripts/coverage-gap.test.mjs` ·
  RED observed at `836b447e4` (19 pass / 1 fail — the `by runner form` row unresolved), GREEN
  at `802d2b28e` (20 pass / 0 fail); the live differential over base `4433b7fd6` after the fix:
  only the `VERIFICATION_CRITERIA.md:30` wording echo of the declared re-pin remains, the `:28`
  row is gone, `verdict | gaps 105` equals the base (O21).
- **E23** — 2026-12-07, `rg -n '(scripts/)?(gate-receipt|setup-env)\.mjs' scripts/local-gate.mjs scripts/update-dev-tools.mjs scripts/invocation-drift.mjs` · 0 matches (O22).
- **E24** — 2026-12-07, `rg -n 'scripts/repository-state\.mjs' docs/workflow/REPOSITORY_STATE.md` ·
  0 matches; `runner repository-state docs/workflow/REPOSITORY_STATE.md` · `verdict: fresh` ·
  exit 0; the F003/F010/AD-008 evidence cells stay frozen and are declared as records in AC7
  and `## Impact` (D8) (O23).
- **E25** — 2026-12-07, `rg -c 'unchanged but for the' docs/workflow/CLI.md` · 1; the
  `*assertions*` narrowing · 0 matches — the migration rule is absolute again with one declared
  exception (O24).
- **E26** — 2026-12-07, the AC9 scope sweep · the first run caught this batch's own
  `scripts/invocation-drift.mjs` edit undeclared (recorded, not hidden); declared in AC9,
  `## Non-goals` and D7, re-run · 0 matches (O25).
- **E27** — 2026-12-07, `bun packages/agentic-workflow/bin/agentic-workflow.mjs phase-lint docs/fix/858-cli-shim-retirement/SPEC.md` ·
  `verdict PASS`, P1–P11 all 6/6, exit 0 — BLOCKED with four findings at the receipt's head
  (O26).
- **E28** — 2026-12-07, the batch's deterministic gates: `bun scripts/red-first.mjs` · PASS (the
  case line lands in `836b447e4` before its implementation `802d2b28e`),
  `bun scripts/run-root-suite.mjs` · 153 suites exit 0, `node scripts/run-root-suite.mjs` ·
  153 suites exit 0, `runner test-obligation-tags` · 153 suites 0 findings PASS,
  `bun scripts/inviolable-rules.mjs` · PASS 14 rows, `promise-coherence` · PASS 45 checked,
  `unit-lineage --branch --stage plan` · LINEAGE OK with 26 obligations, `docs-generate --check` ·
  PASS (O9, O15, O16, O17 currency at the batch head).
- **E29** — 2026-12-07, `bun scripts/local-gate.mjs --skip-network` · `local-gate: PASS — 18
  step(s) in 504s` — the O20 red in the external-verify receipt was environmental
  (`.worktrees/feat-859-extensible-command-surface`, since pruned by its owner); the guard's
  bytes are identical base/head (PE-021) (O20).
- **G2** — 2026-12-07, the correction batch's commits: `ffbef559f` (the verify receipt),
  `836b447e4` (the RED case), `802d2b28e` (the runner head), `bd237aabd` (the comment
  re-pins), `54114c467` (the CLI rule and the state footer), `2fc81e8f9` (the amendments,
  ledgers and evidence), and this loop-close commit.
- **E30** — 2026-12-07, the S4 loop's second sweep over every live surface for all 38 stems:
  only the declared records remain (the closed-unit `docs/ROADMAP.md` rows, MIGRATION, LOGS,
  the budgets manifest's `sources` notes, REPOSITORY_STATE's frozen cells, fixtures and the
  suites' judged strings); it caught one more change-caused mention —
  `scripts/test-timeout-allowlist.json`'s reason still quoted the deleted
  `setup-env.mjs --check` spawn while the suite spawns the crate entry — re-pinned, the json
  parses, `bun test scripts/setup-env.test.mjs` · 85 pass, and the extended O22 sweep ·
  0 matches.
- **D8** — 2026-12-07, `REPOSITORY_STATE.md` split (B3): the footer's freshness
  command is a live reader instruction and re-pins to `runner repository-state`;
  the F003/F010/AD-008 evidence cells record what ran at the freeze and stay
  byte-frozen, declared as records in AC7's exclusion list and `## Impact` instead
  of rewritten.

## Next

Hand the diff to the owner as the external verifier.

## References

- Issue [#858](https://github.com/gtrabanco/agentic-workflow/issues/858) — the unit's request.
- Issue [#553](https://github.com/gtrabanco/agentic-workflow/issues/553) — the migration that left the shim class.
- Issue [#555](https://github.com/gtrabanco/agentic-workflow/issues/555) / `skills/runner-contract/references/RUNNER.md` — the runner pin and the resolved candidate set.
- `docs/workflow/MIGRATION.md` — the history record this unit does not rewrite.
- Roadmap row 858 (`docs/ROADMAP.md` §Features) — marked `carried by fix #858`.

## Branch

`fix/858-retire-cli-command-shims`

## Depends on

None.

## Regression scope

| Scenario | Verified by |
|---|---|
| The three re-routed gate steps produce the same verdict they did at the base commit | `bun scripts/local-gate.mjs --only docs-generated-projection,unit-lineage,dimension-regression` before/after, recorded in `## Log` |
| Every retired command's no-argument behaviour is unchanged through the crate entry | the 37-command differential over the base commit (scratch tree), recorded in `## Log` |
| A target project that carries no `scripts/` tree still gets the same blocks | the crate suites (`bun test packages/agentic-workflow/test/`) and the re-pointed root suites |
| The pre-push hook still runs the offline subset and its step ids are unchanged | `bun scripts/local-gate.mjs --list` diffed against the base commit |
| An armed checkout still merges shared documents and the generated projection | the driver config re-pointed to `bin/*` entries plus `shared-merge --install` reporting `unchanged` |
