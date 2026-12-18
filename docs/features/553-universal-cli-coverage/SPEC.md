---
type: feature
scope: large
roadmap_summary: Issue [#553](https://github.com/gtrabanco/agentic-workflow/issues/553) (M) — migrate every `scripts/*.mjs` a shipped skill cites into the universal CLI, re-point the citations to the symbolic `runner <sub>` form, close the `template/AGENTS.md` self-contradiction, and leave zero `bun scripts/` citations outside `metadata.internal` skills. The deferred half of #424. Owner decision 2026-11-14.
---

# 553 — universal-cli-coverage

> One-line: migrate every script a shipped skill tells a target agent to run into the universal CLI, so no shipping skill cites `bun scripts/*.mjs` and a target project never needs a `scripts/` tree.

```text
doc-provenance@1
written_by: agentic-workflow@4.10.0
schema: @gtrabanco/agentic-workflow-schema@4.10.0
format: unit-doc@2
grammars: {"findings-table":1,"log-kind":1,"obligations":1,"unit-doc":1}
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

**S1 — Migrate the target-critical scripts into the universal CLI.**
> "Migrate the target-critical scripts into the universal CLI (crate subcommands or sibling bins, the #352 pattern; MIGRATION.md's table grows), each with its tests"

**S2 — Re-point every shipped-skill citation to the pinned CLI invocation.**
> "Re-point every shipped-skill citation to the pinned invocation `bunx @gtrabanco/agentic-workflow@<pin> <sub>` (RUNNER.md's table grows; normative-drift pins it)"

**S3 — `docs-generate` becomes a CLI subcommand.**
> "docs-generate becomes a CLI subcommand so template/AGENTS.md and bootstrap cite a command that exists"

**S4 — Decide test-impact's seam.**
> "Decide test-impact's seam: CLI subcommand (portable tier in the crate) or a declared project seam with explicit skill prose"

**S5 — session-close becomes programmatically reachable.**
> "session-close becomes reachable programmatically so pi stops degrading to writer: \"absent\" in targets"

**S6 — Repo-authoring four stay in scripts/ but citations in shipped skill prose are reworded.**
> "The repo-authoring four stay in `scripts/`, but their citations in **shipped** skill prose are reworded so no shipped skill tells a target agent to run `bun scripts/*.mjs`"

**S7 — End state verifiable: grep skills/ for script citations.**
> "End state verifiable: `rg -n \"bun scripts/|node scripts/\" skills/` → 0 matches outside explicitly repo-internal (`metadata.internal`) skills"

**S8 — The migrated subcommand arrives with its carrier.**
> "**the migrated subcommand arrives with its carrier** — one `local-gate` step (or one live full-sweep assertion in its sibling suite) so a red budget cannot merge again. Migrating the command without a caller only relocates the hole."

```text
spec-requirement@1
kind | shape | what it orders
requirement | **S<n>[a-z]? — <title>.** | one requirement; the id is what a task links and a finding cites
quote | > <the requester's words, verbatim> | the requirement's own text, unedited apart from a marked elision
correction | **S<n><letter> — <title>.** | an appended amendment to requirement S<n>; never an edit of it
```

## Acceptance criteria

One criterion per `S#`, each naming the check that proves it. Frozen at cut; the
review's per-criterion coverage table dismantles this section, so a criterion
without a check that can fail is a defect here, not a finding later.

- **AC1 (S1)** — every `scripts/*.mjs` cited by a shipped skill resolves to a router subcommand that runs its module, and the module's own sibling suite still passes unmodified against the `scripts/` shim. Proven by `bun test scripts/cli-coverage.test.mjs` (router row + RUNNER row + README row per migrated command) and by each family's `bun test scripts/<cmd>.test.mjs`.
- **AC2 (S2)** — every shipped-skill executable step cites the symbolic form `runner <subcommand>`, never a launcher and never a version. Proven by `bun test scripts/cli-coverage.test.mjs` (`no-script-citation`, `no-launcher-in-skill`, `no-pin-in-skill` findings = 0).
- **AC3 (S3)** — `runner docs-generate` is a subcommand, and `template/AGENTS.md` and the bootstrap prose call it. Proven by the same suite's `template-script-citation` finding = 0 plus a scratch-scaffold run of `docs-generate --check` exiting 0.
- **AC4 (S4)** — `test-impact` is decided as a CLI subcommand, its prose stops promising a project-local script ("this repository ships one"), and `TEST_IMPACT.md` names the command. Proven by `rg -c 'this repository ships one' skills/` printing `0` and by `scripts/test-impact.test.mjs` exiting 0.
- **AC5 (S5)** — pi resolves the writer through the CLI, so a target that installed the package answers `writer: "cli"` instead of `writer: "absent"`. Proven by `bun run --cwd packages/pi-agentic-workflow test` exiting 0 with the CLI-present case green.
- **AC6 (S6)** — no shipped skill names `skill-lint`, `release`, `version-parity-gate` or `lint-changeset` in its prose; those four stay repo-side. Proven by the coverage suite's `repo-authoring-citation` finding = 0.
- **AC7 (S7)** — `rg -n "bun scripts/|node scripts/" skills/` returns matches only inside `metadata.internal` skills. Proven by the coverage suite's scan (it excludes `metadata.internal: true` skills and asserts the rest are empty).
- **AC8 (S8)** — `check-skill-context` ships as `runner skill-context` **and** a `local-gate` step runs the live sweep. Proven by the new step id in `scripts/local-gate.mjs` (pinned by `scripts/release-workflows.test.mjs`) and by that step's command exiting 0.

## Impact

- **What consumes this unit's deliverables.** Every shipped skill that runs a
  deterministic step (`unit-lane`, `execute-phase`, `review-change`, `audit-pr`,
  `audit-docs`, `product-audit`, `fold-findings`, `log-session`,
  `init-workspace`, `discover-repository-state`, `resolve-repository-state`,
  `triage-issue`, `batch-scheduler`, `review-verify`, `review-implementation`,
  `review-security`, `orchestration-envelope`): their executable steps stop
  naming a repository path and start naming the runner. The pi package's session
  handler (`packages/pi-agentic-workflow/src/log-session-invocation.ts`) stops
  degrading to `writer: "absent"`. The scaffold (`template/AGENTS.md`) stops
  citing a script tree it does not ship.
- **What this unit consumes.** `RUNNER.md`'s closed candidate set and symbolic
  citation (issue #555, block `runner-pin@1` / `runner-set@1`), the crate's
  router (`bin/agentic-workflow.mjs`), and each script's own sibling suite as
  the parity net.
- **What stops being true.** The claim that a deterministic step needs the
  project's own `scripts/` tree. The claim that a skill citation names a file
  instead of a command. `TEST_IMPACT.md`'s "the project's hint… this repository
  ships one" wording. `TURN_CONTRACT.md` teaching `bun scripts/x.mjs <unit-dir>`
  as the shape of a box that runs a command. The pi handler's `WRITER_SCRIPT`
  constant as the only resolution path.
- **What must be asked before touching.** The scripts are this repository's own
  gate carriers (`local-gate` steps, `run-root-suite` entries): a migration may
  not change their behaviour, so the shim keeps argv and exit codes identical,
  both doors print byte-identical output for the same argv (the usage line names
  the entry — `usage: agentic-workflow <sub>` — in both, D12's recorded re-points
  covering every spelling the move touches), and every sibling suite keeps its
  assertions: an assertion that has to weaken or disappear to keep passing is a
  behaviour change and is a different unit.

## Surfaces

- `packages/agentic-workflow`
- `packages/pi-agentic-workflow`
- `skills`
- `scripts`
- `template`
- `docs`

## Retirements

The migration retires **the skill-visible script path**, not the scripts: each
migrated `scripts/<x>.mjs` becomes a zero-logic shim (resolve the module, forward
argv and the exit code) exactly as `scripts/relay-packet.mjs` already does over
`src/relay/Packet.mjs`, because the repository's own gate and suites are its
callers. No `scripts/` file loses an exported symbol (`export *` keeps every
test-imported binding), and no entry leaves `run-root-suite`.

Retired outright:

| Surface | Consumer evidence |
|---|---|
| `TEST_IMPACT.md`'s project-local-script promise | `rg -c 'this repository ships one' skills/` → currently `1`; after this unit `0` |
| `template/AGENTS.md:117`'s `bun scripts/docs-generate.mjs` | `rg -c 'bun scripts/' template/` → currently `1`; after this unit `0` |
| `TURN_CONTRACT.md`'s placeholder shape for a box that runs a command | `rg -c "bun scripts/x" skills/` → currently `1`; after this unit `0` |
| pi's `WRITER_SCRIPT = "scripts/session-close.mjs"`-only resolution | `packages/pi-agentic-workflow/src/log-session-invocation.ts:46`; the CLI route replaces it, and the repo-script route stays as the fallback for an authoring checkout |

## Non-goals

- A `template/scripts/` folder — explicitly rejected by the owner; the CLI is the distribution.
- The repository's own gate suite moving into the crate (`MIGRATION.md`: "they gate this repository and never ship").
- Programmatic runner detection (`bunx`/`npx`/`pnpm dlx` resolution) — delivered by #555, consumed here, never reopened.
- A new `help` surface for the CLI — #603's unit, not this one.

## Risk tier

- **Tier** — `standard` · **Task Size** — `standard`
- **Named high-risk item** — `none — not a high-tier unit`

## Future

none

## Future cost

- A new deterministic step is born as a CLI subcommand: the authoring rule lands
  in `docs/workflow/CLI.md` and `SKILL_AUTHORING.md`, and the coverage suite
  refuses a shipped `bun scripts/` citation, so the hole cannot reopen quietly.
- The crate's router is a hand-written `switch`: every new subcommand touches one
  shared file. #603 replaces it with a registry and parity-pins the three
  surfaces (router, usage string, README); until then a new command is three
  edits and the coverage suite is what keeps them together.

## Applicable tests

- `scripts/cli-coverage.test.mjs` — the unit's own corpus: citation scan, router
  coverage, documentation rows, repo-only exemptions (new).
- Every migrated command's sibling suite under `scripts/<cmd>.test.mjs` —
  unmodified, run against the shim; they are the parity net.
- `packages/agentic-workflow/test/cli.surface.test.mjs` — the crate's own usage
  surface grows with each subcommand.
- `packages/pi-agentic-workflow/test/log-session-invocation.test.mjs` — the
  writer resolution (S5).
- `scripts/release-workflows.test.mjs` — the `local-gate` step-id set (S8).
- `scripts/run-root-suite.mjs`, `bun run --cwd packages/agentic-workflow test`,
  `bun scripts/check-skill-context.mjs`, `bun scripts/normative-drift.test.mjs`,
  `bun scripts/docs-generate.mjs --check`.

## Known pre-existing issues

- `scripts/check-skill-context.mjs` has no gate caller (the issue's own finding,
  #553 comment 2026-11-15) — **affects** this unit: S8 is its carrier.
- The roadmap row and `docs/generated/units.md` are stale the moment this unit
  doc lands (`bun scripts/docs-generate.mjs --check` exits 1, naming both) —
  **does not affect** delivery: the row and the projection are the emitter's to
  write (P9), never hand-edited.
- `docs/features/553-universal-cli/` carried a draft SPEC at a folder name the
  roadmap row does not link (`553-universal-cli-coverage`). **Affects** this
  unit: the folder moves to the linked name in P1, and the draft's invented
  sections (three internal CLI-maintenance skills the issue never asked for) are
  dropped rather than carried.

## Tasks

- P1 — Land the unit's own corpus as a red suite: `scripts/cli-coverage.test.mjs` derives the cited-script set from `skills/`, exempts `metadata.internal` skills, and refuses a citation whose command has no router case, RUNNER row and README row; it also refuses a shipped skill naming a launcher, a pin, a repo-authoring script or the placeholder. (validator: `bun test scripts/cli-coverage.test.mjs` exits 1 at cut, naming the unmigrated commands) (Implements: S1, S2, S6, S7)
  - Relevant files: scripts/cli-coverage.test.mjs, skills/, packages/agentic-workflow/bin/agentic-workflow.mjs, packages/agentic-workflow/README.md, skills/runner-contract/references/RUNNER.md
- P2 — Write the pattern down: `docs/workflow/CLI.md` (why the CLI is the distribution, the router, how to add a subcommand, how to migrate a script red-first, how a skill cites it) and the `SKILL_AUTHORING.md` rule that a runtime command is a subcommand, never a script. (validator: `rg -c 'runner <subcommand>' docs/workflow/CLI.md` prints a positive count and `bun packages/agentic-workflow/bin/agentic-workflow.mjs verify docs/features/553-universal-cli-coverage/SPEC.md` exits 0) (Implements: S1, S2)
  - Relevant files: docs/workflow/CLI.md, docs/workflow/SKILL_AUTHORING.md, docs/workflow/README.md
- P3 — Migrate the lane/docs family and re-point its citations: `relevant-files`, `roadmap-settle`, `docs-generate`, `docs-generated-merge`, `shared-merge`, `test-impact`, `session-close`. (validator: `bun test scripts/relevant-files.test.mjs scripts/roadmap-settle.test.mjs scripts/docs-generate.test.mjs scripts/docs-generated-merge.test.mjs scripts/shared-doc-merge.test.mjs scripts/test-impact.test.mjs scripts/session-close.test.mjs` exits 0) (Implements: S1, S2, S3, S4, S5)
  - Relevant files: packages/agentic-workflow/src/{relevant-files,roadmap-settle,docs-generate,docs-generated-merge,shared-merge,test-impact,session-close,}/, packages/agentic-workflow/bin/agentic-workflow.mjs, scripts/{relevant-files,roadmap-settle,docs-generate,docs-generated-merge,shared-doc-merge,test-impact,session-close}.mjs, skills/
- P4 — Migrate the receipts family and re-point its citations: `review-receipt`, `gate-receipt`, `correction-budget`, `differential-baseline`, `review-state`, `scope-manifest`, `adversarial-verdict`. (validator: `bun test scripts/review-receipt.test.mjs scripts/gate-receipt.test.mjs scripts/correction-budget.test.mjs scripts/differential-baseline.test.mjs scripts/review-state.test.mjs scripts/scope-manifest.test.mjs scripts/adversarial-verdict.test.mjs` exits 0) (Implements: S1, S2)
  - Relevant files: packages/agentic-workflow/src/{review-receipt,gate-receipt,correction-budget,differential-baseline,review-state,scope-manifest,adversarial-verdict}/, packages/agentic-workflow/bin/agentic-workflow.mjs, scripts/, skills/
- P5 — Migrate the audit and lane-graph family and re-point its citations: `audit-pr-gate`, `dependency-advisory-pass`, `unit-lineage`, `batch-scheduler`, `promise-coherence`. (validator: `bun test scripts/audit-pr-gate.test.mjs scripts/dependency-advisory-pass.test.mjs scripts/unit-lineage.test.mjs scripts/batch-scheduler.test.mjs scripts/promise-coherence.test.mjs` exits 0) (Implements: S1, S2)
  - Relevant files: packages/agentic-workflow/src/{audit-pr-gate,dependency-advisory-pass,unit-lineage,batch-scheduler,promise-coherence}/, packages/agentic-workflow/bin/agentic-workflow.mjs, scripts/, skills/
- P6 — Migrate the product-audit family and re-point its citations: `coverage-gap`, `decision-promotion`, `dimension-regression`, `journal-corpus`, `restatement-sweep`, `retention-debt`, `repository-state`, `test-obligation-tags`, each carrying its seeded fixture as a `--fixture <dir>` mode so no shipped skill names a fixture script. (validator: `bun test scripts/coverage-gap.test.mjs scripts/decision-promotion.test.mjs scripts/dimension-regression.test.mjs scripts/journal-corpus.test.mjs scripts/restatement-sweep.test.mjs scripts/retention-debt.test.mjs scripts/repository-state.test.mjs scripts/test-obligation-tags.test.mjs` exits 0) (Implements: S1, S2)
  - Relevant files: packages/agentic-workflow/src/{coverage-gap,decision-promotion,dimension-regression,journal-corpus,restatement-sweep,retention-debt,repository-state,test-obligation-tags}/, packages/agentic-workflow/bin/agentic-workflow.mjs, scripts/, skills/product-audit/
- P7 — Migrate the platform family and give `check-skill-context` its carrier: `skill-context`, `setup-env`, `test-route`, plus the `local-gate` step that runs the live sweep. (validator: `bun test scripts/check-skill-context.test.mjs scripts/setup-env.test.mjs scripts/test-route.test.mjs scripts/release-workflows.test.mjs` exits 0 and `bun packages/agentic-workflow/bin/agentic-workflow.mjs skill-context` exits 0) (Implements: S1, S2, S8)
  - Relevant files: packages/agentic-workflow/src/{skill-context,setup-env,test-route}/, packages/agentic-workflow/bin/agentic-workflow.mjs, scripts/local-gate.mjs, scripts/release-workflows.test.mjs, scripts/{check-skill-context,setup-env,test-route}.mjs
- P8 — Sweep the citations the script migrations do not own: `template/AGENTS.md`, `skills/orchestration-envelope/references/TURN_CONTRACT.md`'s placeholder, `TEST_IMPACT.md`'s seam prose, and every remaining shipped `bun scripts/` reference, each to the symbolic form. (validator: `bun test scripts/cli-coverage.test.mjs` exits 0) (Implements: S2, S3, S6, S7)
  - Relevant files: template/AGENTS.md, skills/, skills/execute-phase/references/TEST_IMPACT.md, skills/orchestration-envelope/references/TURN_CONTRACT.md
- P9 — Publish the surfaces: `RUNNER.md`'s subcommand table, `MIGRATION.md`'s mapping table, the crate README's `## Commands` rows, the roadmap row and the fix row through the emitters, and the session log entry. (validator: `bun scripts/docs-generate.mjs --check` exits 0 and `bun packages/agentic-workflow/bin/agentic-workflow.mjs roadmap check docs/features/553-universal-cli-coverage/SPEC.md` exits 0) (Implements: S1, S2)
  - Relevant files: skills/runner-contract/references/RUNNER.md, docs/workflow/MIGRATION.md, packages/agentic-workflow/README.md, docs/ROADMAP.md, docs/LOGS.md
- P10 — Verification: the unit's corpus green, the whole gate green, the budgets inside their ceilings, the projection current, and every obligation row closed with its validator run in the foreground. (validator: `bun scripts/local-gate.mjs` exits 0) (Implements: S1, S2, S3, S4, S5, S6, S7, S8)
  - Relevant files: scripts/local-gate.mjs, docs/features/553-universal-cli-coverage/planning-obligations.md

```text
task-spec-link@1
kind | shape | what it orders
link | (Implements: S<n>, S<m>, …) | the requirements this task delivers; metadata, never task text
```

### Planning evidence

M/L unit: the ledger is the unit folder's `planning-evidence.md`.

### Obligations

M/L unit: the ledger is the unit folder's `planning-obligations.md`.

## Triaged steps

> The lane's `plan` step for a local, unpublished change is this document's own
> `## Tasks` list plus the two frozen ledgers; the runner's `unit-route --triage`
> block is not generated for this unit (the owner's local flow substitutes for
> it, and a pasted copy would be a second, drifting owner).

## Findings

| id | S# / file:line | axis | severity | impact | class | route |
|---|---|---|---|---|---|---|

## Log

- **L1** — 2026-11-14, the owner's requirement, verbatim:
  ```
  it is exactly what I asked you: that there be no script using "bun scripts/*.mjs" in the skills, but that everything live in a universal CLI that would be built later, and that 'later' is now in this issue. But it is too late already, so create another issue for this.
  ``` (owner, translated from Spanish)
- **L2** — 2026-11-14, the boundary the owner stated beside it, verbatim:
  ```
  template has no scripts folder because it does not need one; the universal CLI is for that.
  ``` (owner, translated from Spanish)
- **L3** — 2026-11-15, the carrier requirement, from the owner's #553 comment, verbatim:
  ```
  the migrated subcommand arrives with its carrier — one `local-gate` step (or one live full-sweep assertion in its sibling suite) so a red budget cannot merge again. Migrating the command without a caller only relocates the hole.
  ```
- **P1** — 2026-11-20, the unit doc and both ledgers cut before the first line of code, and the folder renamed to the roadmap row's link · `26d17a6`.
- **E1** — 2026-11-20, `bun test scripts/cli-coverage.test.mjs` · exit 1 · 4 of 6 cases red, 101 shipped-skill citations and 6 template citations named with the command each must become.
- **E2** — 2026-11-20, `bun test scripts/cli-coverage.test.mjs` · exit 0 · 6/6 green after the sweep: `no-script-citation`, `launcher`, `pin`, `repo-authoring`, `template-citation` and `undocumented-command` all empty, and the shim-parity case green.
- **P2** — 2026-11-20, `docs/workflow/CLI.md` and the authoring rule published · `fb8680d`.
- **P3..P7** — 2026-11-20, the migration in five families: lane/docs (`f7b1ed1`, `b948a5f`), receipts (`d176e4f`), audit and lane graph (`e785957`, `d8780bb`, `5ce3d7b`), product-audit and platform (`9016eaf`).
- **D16** — 2026-11-20, this repository's own gates pin a script's *bytes* as often as its behaviour: eleven suites and three gates read the source they judge, so every migration re-points them where the code now lives (`84c1a11`). Two of them gained a real contract with the move: the crate's dispatch table is pinned to the 45 commands the sweep delivers, and `BATCH_BLOCKING_LABELS` is imported from the schema package instead of restated (`vocabulary-residency@1`).
- **D17** — 2026-11-20, the pi bundle's projection rule binds the exact bytes it removes, so the re-derived digest is the rule obeyed, not silenced (`88109b7`).
- **E3** — 2026-11-20, `bun test scripts/release-workflows.test.mjs` · exit 0 · 26/26 green with the new `skill-context-budgets` step in the pinned id list.
- **E4** — 2026-11-20, `bun scripts/check-skill-context.mjs` · exit 0 · `PASS context budgets: 30 skills`; `references/RUNNER.md` was re-based twice by the manifest's own arithmetic (measured 2864, then 3628, each with its growth source).
- **E5** — 2026-11-20, `bun test scripts/normative-drift.test.mjs` · exit 0 · 23/23 green.
- **E6** — 2026-11-20, `bun scripts/docs-generate.mjs --check` · exit 0 · `Roadmap: docs/ROADMAP.md — unchanged`, `verdict: PASS`; `roadmap check` on this unit doc `verdict: PASS`, 0 violations.
- **E7** — 2026-11-20, `bun run --cwd packages/agentic-workflow test` · exit 0 · 1361 pass across 77 files.
- **E8** — 2026-11-20, `bun run --cwd packages/pi-agentic-workflow test` and `test:node` · exit 0 on both legs · 1024 tests, 1023 pass 1 skipped.
- **E9** — 2026-11-20, `bun scripts/run-root-suite.mjs` · exit 0 · 136 suites PASS.
- **G1** — 2026-11-20, `bun scripts/local-gate.mjs` · exit 0 · `local-gate: PASS — 20 step(s) in 531s` at HEAD `88109b7a8`.
- **E10** — 2026-11-20, a scratch scaffold with no `scripts/` tree: `docs-generate` wrote the projection and `docs-generate --check` then exited 0 (`Files: 3 checked · 0 missing`, `verdict: PASS`).
- **E11** — 2026-11-20, the end state the issue names: the citation scan over `skills/` matches only `skills/skill-lint/**` (the declared internal skill, 6 lines) and zero outside it; the coverage suite's `pin-in-skill` findings are empty because the pin lives in RUNNER.md's fenced `runner-pin@1` carrier (D15).
- **E12** — 2026-11-20, `bun packages/agentic-workflow/bin/agentic-workflow.mjs verify docs/features/553-universal-cli-coverage/SPEC.md` · exit 0 · `VERIFY PASS`, obligations closed.

- **F1..F12** — 2026-11-20, the correction batch triaged after the owner's "fix those that deserve to fix" request (`bd1c8d6`). Twelve rows, each with its reproducer landed first:
  - **F1** (blocking, source) — `dimension-regression`'s closed surface set still named `scripts/coverage-gap.mjs` and `scripts/findings-corpus.mjs`; a change to the crate module that decides a dimension therefore recorded no run. Reproducer: the surface-set case; fix + D19.
  - **F2** (docs-only, source) — `coverage-gap`'s evidence cell cited `scripts/findings-corpus.mjs#classes`. Reproducer: the evidence assertion; fix names the crate owner.
  - **F3** (docs-only, source) — `shared-merge`'s generated-projection refusal told the reader to arm `scripts/docs-generated-merge.mjs`, a file a target does not ship. Fix names `bin/docs-generated-merge.mjs --install`.
  - **F4** (blocking for a reader, docs-only) — ten README rows advertised `--root`/`--json` their command never parses (`coverage-gap`, `journal-corpus`, `residual-classify`, `adversarial-verdict`, `prose-gate-inventory`, `dimension-regression`, `findings-corpus`, `repository-state`, `restatement-sweep`, `review-state`). Reproducer: the new `documented-flag` case in `scripts/cli-coverage.test.mjs`; fix + D18.
  - **F5** (docs-only, source) — `setup-env`'s runtime messages named the bootstrap script even when the CLI is the entry; D13's own consequence.
  - **F6** (docs-only, source) — the repository-side docs named retired commands: `README` (×2), `AGENTS.md` (×2), `ISSUE_WORKFLOW`, `FEEDBACK`, `TIER_COST`, `docs/workflow/README`.
  - **F7** (convention, source) — four imports the move left unused (`fileURLToPath` in batch-scheduler, `pathToFileURL` in promise-coherence and residual-classify, `FIX_INDEX_DOCUMENT` in roadmap-settle).
  - **F8** (blocking, runtime) — `unit-lineage`'s repository caller forwarded no root, so a run from a subdirectory answered `unit not found` for a unit that was there. Reproducer: the caller case in `lane-era-lineage.test.mjs`; fix forwards this checkout's root.
  - **F9** (blocking, runtime) — `restatement-sweep`, `repository-state` and `test-obligation-tags` ignored the injected root. Three reproducers (each suite now runs its caller from a scratch cwd); fix + D20.
  - **F10** (docs-only, source) — `relay` had no `MIGRATION.md` row although its citation was retired by this sweep.
  - **F11** (convention, source) — `restatement-sweep` still captured the cwd at module load. Fix + D20.
  - **F12** (docs-only, source) — two live-doc cells still named moved scripts (`README`'s relay cell, `docs/workflow/README`'s budget-manifest row).
- **F13** (blocking, runtime) — `runner promise-coherence` printed nothing and exited 0: the runner table pointed at the module's `main` (which returns `{lines, exitCode}`) while the repository shim calls `runCli` (which prints). A caller cannot tell that from success. Found on the second sweep, after F1–F12 were already green — reproducer: the new wiring case; fix + D21.
- **R1..R3** — 2026-11-20, reported, not fixed — each names its owner rather than being absorbed here:
  - **R1** — the commands disagree on how a project is named (`--repo`, a positional `<dir>`, or `--root`). Pre-existing; a normalizing unit of its own, and the docs now state each command's truth instead of a uniform lie.
  - **R2** — the doctor's `merge-drivers` installer only offers a project-local `scripts/*-merge.mjs`; a target mounts the crate's `bin/shared-merge.mjs` with no proposed action. Route: #630's owner surface.
  - **R3** — `docs/workflow/REPOSITORY_STATE.md` AD-008 cites `scripts/correction-budget.mjs`. It is a **frozen facts** document: only `resolve-repository-state` may replace it, so a prose repair here would be the domain violation it forbids.
- **G2** — 2026-11-20, `bun scripts/local-gate.mjs` · exit 0 · `local-gate: PASS — 20 step(s) in 527s`, run at the first correction batch's head `bd1c8d6a0`.
- **G3** — 2026-11-20, `bun scripts/local-gate.mjs` · exit 0 · `local-gate: PASS — 20 step(s) in 524s`, run at the second sweep's head `2480f15b5` (F13); the commit after it is this record only.

- **E13** — 2026-11-20, `runner dimension-regression --base c5fb2ba58` · exit 1 · `base c5fb2ba · 20 dimensions`, `head 20 dimensions · changed review surfaces 13`, `evidence none`, `verdict refused` — the first push attempt, and the gate refusing itself: F1's repair made the crate producers real surfaces, so this unit's own change now owes a recorded run. That refusal is the receipt that the fix works.
- **E14** — 2026-11-20, the external verify's verdict on this branch: `NEEDS-DECISION` with 3 blockers (O4's validator glob never excluded skill-lint; O12's validator named `id: "skill-context"`, which never existed — the step is `skill-context-budgets`; frozen fact F004 counted 135 suites after `scripts/cli-coverage.test.mjs` landed) and 5 advisories; the receipt is `external-verify.md` beside this doc.
- **E15** — 2026-11-20, the correction batch's red corpus before / green after, foreground: `rg -c "bun scripts/|node scripts/" skills/ --glob '!**/skill-lint/**'` → exit 1 (the old cell exited 0 with two counts); `rg -c 'id: "skill-context-budgets"' scripts/local-gate.mjs` → `1` (the old cell exited 1); `ls scripts/*.test.mjs | wc -l` → 136 = F004's amended cell (was 135 against a tree of 136); `bun scripts/repository-state.mjs docs/workflow/REPOSITORY_STATE.md` → `2026-11-20-553-suite-count-refreeze · verdict: fresh`; `repository-state` suite 10/0, `workflow-status-sensor` 81/0, `reading-coverage` 6/0 + `covered, 0 findings`.
- **E16** — 2026-11-20, the advisory folds and the no-regression sweep: the Impact boundary rewritten to the delivered contract (argv/exit codes identical, both doors byte-identical, suite assertions unmodified under D12's recorded re-points); the three F12-class live-doc cells re-pointed (`runner retention-debt`, `runner repository-state`, `runner skill-context`); `check-skill-context --documents` → `PASS context documents: 7 budgeted documents`; `cli-coverage` 8/8; `verify` → `VERIFY PASS`, 0 violations; `roadmap check` → PASS; `promise-coherence` → `PASS, 45 checked`; `docs-generate --check` → PASS; `normative-drift` 23/0; `restatement-sweep` → PASS, 0 findings; `bun scripts/local-gate.mjs` → `local-gate: PASS — 20 step(s) in 539s` at the corrected tree — the loop closed with no regression.
- **R4..R6** — 2026-11-20, reported, not fixed — each names its owner rather than being absorbed here:
  - **R4** (advisory A1) — the degit-shaped scaffold's `runner docs-generate` refuses with `roadmap-moved` because the template ships `template/docs/features/ROADMAP.md` while its guide (7 refs), `.gitattributes` and the bootstrap registry all name `docs/ROADMAP.md` — every component byte-identical at base, so this unit did not create it; the remedy (move the template index, document the legacy flag, or teach the bootstrap the move) is the owner's call on template layout.
  - **R5** (advisory A4) — the remaining frozen cells in `REPOSITORY_STATE.md` (`:30`, `:37`, `:89`) cite script forms that run green through the shims, and `resolve-repository-state`'s turn contract forbids changing unrelated facts in the same pass.
  - **R6** (advisory A5) — `packages/pi-agentic-workflow/src/extension/receipt-guard.ts:41,45` suggest script forms for the migrated receipt commands: pre-date this branch, correct through the repo-side shims, outside #553's declared scope.

## Next

The owner's external verification of this branch: the delivery is the 33
commands the sweep migrated, the citation sweep, the carrier step and the
docs — every obligation row is closed by its own validator, and the gate receipt
is `local-gate: PASS — 20 step(s)`. After the verdict: review the delivered head,
open the PR, and the merge-time `roadmap-settle` marks the row `done`.

## References

- PR: https://github.com/gtrabanco/agentic-workflow/pull/665 — opened 2026-11-20, base `main`, head `3d1c89c9b`.
- #424 (delivered the feedback channel; its Non-goals deferred exactly this adoption sweep)
- #555 (the symbolic `runner <sub>` citation and the closed candidate set this unit cites)
- #554 (the hook shims — the same one-implementation pattern applied to shell)
- #603 (the registry/help unit that replaces the hand-written router this unit extends)
- `docs/workflow/MIGRATION.md` — the boundary: runtime commands → crate; repo gates → `scripts/`
