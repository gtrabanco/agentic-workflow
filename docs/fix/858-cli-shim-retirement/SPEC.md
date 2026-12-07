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
> **Gate re-route first, delete second — one PR.** Every gate step whose argv names a product shim (`scripts/test-impact.mjs`, `scripts/docs-generate.mjs`, `scripts/gate-receipt.mjs`, `scripts/relay-packet.mjs`, `scripts/findings-corpus.mjs`, …) switches to the runner form (`bunx @gtrabanco/agentic-workflow@<pin> <subcommand> [args]`) with the equivalences verified step by step (`--root`, `--issues-file`, `--push-base`, `--json`, …). The closed candidate set resolves, never a hard-coded launcher.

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
   deleted shim's, measured as a differential over the base commit in a scratch tree; the one
   declared delta is `relay`, whose refusal head is the published `RELAY REFUSAL —` contract the
   shim's own second implementation had drifted from (S3, S8, S10.5).
5. The 36 sibling suites judge the crate entry: `bun scripts/run-root-suite.mjs` and
   `node scripts/run-root-suite.mjs` exit 0 at the head (S4, S10.3).
6. `bun test scripts/test-obligation-tags.test.mjs` exits 0 — every re-pointed suite's
   `protects=` surface exists — and `bun test scripts/structural-sibling-pins.test.mjs`
   plus `bun scripts/red-first.mjs` exit 0 with no deleted pair asserted (S4, S10.3).
7. No live instruction surface cites a deleted shim: `rg -n 'scripts/(<the 38 stems>)\.mjs'
   AGENTS.md README.md docs/workflow docs/CAPABILITIES.md template skills packages/*/README.md`
   answers 0 lines, with the records (`docs/workflow/MIGRATION.md`, `docs/LOGS.md`, the
   historical `sources` notes that record a past measurement, and unit docs of closed units)
   declared and excluded by name (S5, S10.2, S10.4).
8. `AGENTS.md` carries the frontier row verbatim in `## Working rules`, and the
   `blockLines`-pinned `inviolable-rules@1` block still parses
   (`bun scripts/inviolable-rules.mjs` exits 0) (S6, S10.4).
9. `git diff` touches no project-domain script beyond `local-gate.mjs`, changes nothing under
   `packages/pi-agentic-workflow/src/runtime.ts` or `runner-bin.ts`, and adds no gate: the
   `local-gate --list` step ids are unchanged (S9, S10.5).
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
  `.gitattributes`' arming comments re-pin; `docs/workflow/MIGRATION.md`, `docs/LOGS.md` and the
  closed unit docs are records and stay untouched.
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
count after the sweep (0 = no live instruction cites it; records are excluded by
name in `## Impact`). Every row's ground is `dead-surface` — the marker class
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

- No project-domain script is touched beyond `local-gate.mjs` (product step argv) and the two
  project tools that spawned a shim (`unit-cycle.mjs`, `gate-producer-drift.mjs`). `red-first`,
  `worktree-guard`, `run-root-suite`, the release pipeline and the fixtures stay as they are.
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
tier: standard
reason: the change names no path, so nothing proves it inert — fail closed upward
reason_kind: empty-change
task_size: understood=true contained_risk=contained resumable_from_diff=true ceremony=unit-doc verification=gates
signals: none
```

- **Tier** — `standard` · **Task Size** — understood, contained risk, resumable from the diff
- **Named high-risk item** — none — not a high-tier unit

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

- `worktree-guard` reports the worktree namespace of this session's own checkout —
  `does-not-affect` this unit (it is the container's layout, not the change).
- `batch-scheduler`'s no-argument plan is not byte-stable across two runs in the
  same tree (the claim/lane marker differs) — `does-not-affect`: it is no gate step
  and the unit does not touch it; recorded so the differential's one unstable row is
  not read as a regression.
- `scripts/fixtures/ceremony-findings-ledger/review-findings.md` cites shim paths as
  a fixture of a *past* unit's ledger — `does-not-affect`: it is a fixture, never an
  instruction.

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
  - Relevant files: the 38 `scripts/<stem>.mjs` files named in `## Retirements`
- P5 — Re-point the 36 sibling suites (spawn the crate entry with `cwd` = the checkout,
  import the crate module, `protects=` on the crate module) and retire the three
  shim-shaped `cli-coverage` cases with their subject.
  (validator: `bun scripts/run-root-suite.mjs` exits 0)
  (Implements: S4, S10)
  - Relevant files: the 36 `scripts/<stem>.test.mjs` files, scripts/cli-coverage.test.mjs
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
    packages/pi-agentic-workflow/README.md, .gitattributes, scripts/test-route-map.json
- P8 — Re-arm this checkout's merge drivers to the package entries and verify the
  install is idempotent. (validator: `git config --get merge.docs-generated.driver`
  names an existing file and `runner shared-merge --install` reports `unchanged`)
  (Implements: S2, S5)
- P9 — Verify the whole unit: the differential over the base commit, the root suite
  under both runtimes, the crate and pi suites, `inviolable-rules`, and `local-gate
  --skip-network`. (validator: `bun scripts/local-gate.mjs --skip-network` exits 0
  and `node scripts/run-root-suite.mjs` exits 0)
  (Implements: S1, S8, S10)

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

## Next

Run P1.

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
