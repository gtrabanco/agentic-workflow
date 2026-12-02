---
type: fix
scope: small
roadmap_summary: Two failed cuts of 2026-12-01 — no step re-plans after the train is applied, an empty canary is a no-op, and GitHub generates the release body on both channels
---

# fix/784-publish-cut-robustness

> Fix specification — one single unit document. Fix unit (no Product half): its
> authority is reproduction, root cause, regression scope, and the affected use
> case.

```text
doc-provenance@1
written_by: agentic-workflow@5.0.1
schema: @gtrabanco/agentic-workflow-schema@5.0.1
format: unit-doc@2
grammars: {"findings-table":1,"log-kind":1,"obligations":1,"unit-doc":1}
```

## Issue

#784 — tracked issue in the project's forge. The PR must close it via
`Closes #784` in the body.

Ground (owner-requested, 2026-12-02): two publish runs failed and both failures
were a step re-deriving state the run had already resolved.

- **Run [46745895533](https://github.com/gtrabanco/agentic-workflow/actions/runs/46745895533)** —
  `mode: cut`, `channel: stable`. The job applied the train, committed it and
  merged its release PR (#782, `ade43d0dd`, versions at 5.0.1), then died in
  `Generate release notes`:

  ```
  error: the canary base 5.0.0 is already the stable tag v5.0.0 — nothing left to promote; add changesets or pass --version
  ```

  `release-notes` re-resolves the plan against the tree at that moment; `apply`
  had already consumed the changesets, so the plan fell back to the canary base
  and refused. No `v5.0.1` tag, no `stable` fast-forward, no GitHub Release, no
  `mode: publish` dispatch.

- **Run [46754848784](https://github.com/gtrabanco/agentic-workflow/actions/runs/46754848784)** —
  `mode: cut`, `channel: canary`. No pending changesets (the stable cut consumed
  them), so `publish-plan` printed zero rows. The availability wait was gated on
  `hashFiles('publish-plan.tsv') != ''` — an existing but EMPTY file has a hash —
  and `scripts/npm-availability-wait.mjs` treated an empty plan as a usage error:

  ```
  npm-availability-wait: no package@version to wait for
  Process completed with exit code 2
  ```

## Specs

The unit's seven requirements, cut from the owner's request (`## Log` L1) and
its diagnosis, with `S7` appended by the 2026-12-02 correction batch from the
external-verify receipt. The id is what a task links and a finding cites;
`### In scope` below points here instead of restating them. (`S7` was briefly
withdrawn as D5 and restored by D6, once this repository's own precedent for
repairing a fragment terminator was read — both lines are in `## Log`.)

**S1 — Stable cut names the version the commit step recorded.**
> `release.mjs release-notes` is removed; the `cut` job opens its release with `gh release create "v$VERSION" --generate-notes`, reading the `$VERSION` the commit step exported. No step after `apply` resolves the plan.

**S2 — GitHub generates the release body on both channels.**
> The `cut-prerelease` job asks for the same generated notes instead of rendering a backlog.

**S3 — The changeset intent still reaches a reader.**
> The `cut` job copies `.changeset/*.md` into `$RUNNER_TEMP/release-pr-body.md` before `apply` consumes them, and creates its release PR with `--body-file`. The applied summaries remain in `CHANGELOG.md` and each declared package's changelog.

**S4 — An empty canary plan is a no-op.**
> `npm-availability-wait.mjs` exits 0 with a stderr note when a plan it read declares no package, and still exits 2 for an unreadable plan or a bare invocation. The workflow drops the `hashFiles()` gate.

**S5 — The removal is total** (IR6).
> the renderer, its exported helpers, its `release-notes` mode, its tests, and the workflow steps that ran it are gone in this change; the surviving tests pin the new contract.

**S6 — Docs currency.**
> `docs/workflow/PACKAGES.md` owns the release-body rule and the changeset-format bullet's notes clause.

**S7 — The branch ships no malformed journal fragment.**
> ".agentic-workflow/journal/20261202T170000Z-fix-publish-release-robustness-narrative-01a23755-session.md (added on this branch by 4a5ed84a4; last byte is not `\n`) — the branch ships a malformed fragment into the carrier its own SPEC says it never touches" (`external-verify.md` blocker B6, 2026-12-02), so `journal aggregate --check` stops naming a fragment this branch added and the `## Known pre-existing issues` claim below is true again.

## Impact

- **Consumes:** `.github/workflows/publish.yml` (`cut`, `cut-prerelease`),
  `scripts/release.mjs`, `scripts/npm-availability-wait.mjs`,
  `scripts/lint-changeset.mjs`.
- **Consumed by:** the three sibling suites named under `## Applicable tests`,
  the root gate, and the two release jobs — which this unit never dispatches.
- **Stops being true:** `scripts/release.mjs release-notes` renders the GitHub
  release body; `NOTE_GROUPS`/`LEVEL_RANK` live in `scripts/release.mjs`; a
  changeset body's first line is "the release-note heading"; the force-version
  marker reaches the release body through `--notes-file`.
- **Ask before touching:** feature 40's AC-10 and
  `docs/workflow/FEATURE_WORKFLOW.md` §Force-version — the forced-operator
  marker is a shipped feature's contract, so its carrier is an owner decision,
  never an edit made here for convenience.

## Branch

`fix/publish-cut-robustness`, cut from `origin/main` (`ade43d0dd`).

## Depends on

None.

## Root cause

Two shapes of the same mistake: a component that re-derives state instead of
consuming the value the pipeline already resolved.

1. **The release body re-planned the train.** `release-notes` was a planner
   wearing a renderer's name: it called `resolveReleasePlan` again to learn the
   version it was about to describe. `apply` consumes the changesets, so the
   second resolution is not a repeat of the first — it is a different question
   against a different tree. On 2026-12-01 the answer was 5.0.0 for a run that
   had just released 5.0.1.
2. **An empty plan was read as malformed input.** `hashFiles()` answers "the
   file exists", not "the file has rows"; the script's zero-package branch
   conflated "no argument at all" with "a plan that declares nothing". A canary
   with no pending changeset is a legitimate cut, and the record step already
   tested the plan for content (`-s`) — the wait step was the outlier.

## Scope

### In scope

Seven requirements — `S1`–`S7`, each stated in full under [`## Specs`](#specs),
and nothing else. Every task below names the `S#` it implements; the
obligations ledger cites the same ids.

Nothing outside that list is in scope: the correction batch that follows the
external-verify receipt (2026-12-02) repairs only surfaces `S1`–`S7` already
reach — the unit-doc shape the tasks link against, the sibling mentions the
removal left behind, and the one journal fragment this branch added.

### Out of scope

- Publishing anything. No npm command and no workflow dispatch runs from this
  unit; the branch is verified by the root gate only.
- Back-filling the `v5.0.0` release body or the `canary` dist-tag of the three
  packages published by hand — owner-run repairs, not code.

## Regression scope

- `scripts/release.mjs`: plan/apply/publish-plan/publish-stage unchanged in
  behaviour; only the notes mode and its helpers are removed, and the printed
  release command changes shape.
- `scripts/npm-availability-wait.mjs`: an empty plan changes from exit 2 to
  exit 0; every other verdict (available, timeout WARNING, FATAL, usage) is
  unchanged.
- `.github/workflows/publish.yml`: `suggest`, the four `*-publish` jobs and
  every gate in `cut`/`cut-prerelease` keep their steps and their order.

## Non-goals

Widening the gate, changing the channel set, changing the version arithmetic, or
replacing `gh release create` with a release-drafter style flow.

## Risk tier

- **Tier** — `standard` · **Task Size** — Understood + Contained risk +
  Resumable-from-diff
- **Named high-risk item** — none — not a high-tier unit

## Future

none

## Future cost

A release body is now GitHub's, so a note that the generated list cannot express
(a manual timeline rewrite, a hand-published package) is corrected in the GitHub
release UI, never in the repository. Recorded here so a later unit does not
re-add a renderer to "fix" it.

## Applicable tests

- `scripts/release.test.mjs` — the printed command asks GitHub for the notes; a
  third-party body never reaches a command line; the removed mode is refused.
- `scripts/release-workflows.test.mjs` — the two run reproducers, the
  capture-before-apply ordering, and the both-channels `--generate-notes` rule.
- `scripts/npm-availability-wait.test.mjs` — an empty plan is a no-op (run
  46754848784).

## Known pre-existing issues

- **Fragment terminators are resolved for this branch** — issue #783 landed on
  `main` and was merged into this branch, terminating the two `20261201T1953…`
  fragments; P12 terminates this branch's own
  `20261202T170000Z-…01a23755-session.md` with a terminator-only `1 1` repair on
  the approved identity, pushed under the hook's documented
  `AGENTIC_WORKFLOW_SKIP_LOCAL_GATE=1` with the transient
  `fragment-hand-edited` red disclosed — the route issue #783's `O10`/`PE-004`
  recorded and the owner merged (`## Log` D6). The carrier answers `exit 0`
  with `refusals: []`.
- **`doc.query` / `doc.hybrid` degradation drift** — the two crate suites expect
  `unavailable-embeddings-not-configured` where the tree now answers
  `unavailable-embeddings-not-indexed` (both are published
  `DOC_DEGRADATIONS` values). Reproduces unchanged on `origin/main` with a clean
  `XDG_DATA_HOME` — `does-not-affect` this unit (no doc or embedding surface is
  touched here), and no issue is filed yet.
- **The 5.0.1 train left two copied versions behind** — `AGENTS.md`'s
  `rendered-facts@1` row still named `bunx @gtrabanco/agentic-workflow@5.0.0`
  while the packages carried 5.0.1, and `scripts/workflow-doctor.test.mjs`
  hardcoded `5.0.0` for the crate version it derives from the manifest. Both went
  red without any behaviour changing. `does-not-affect` this unit's behaviour,
  but it is the same failure class (a version that traveled and a second copy
  that did not), so it is repaired here: the literal is re-pinned and the suite
  derives the value.

## Acceptance criteria

One observable, testable criterion per `S#`, each naming the check that proves
it. `AC7` is feature 40's AC-10 applied to the surface this unit owns.

- **AC1 (S1)** — No step after `apply` resolves the plan, and the cut's release
  command is `gh release create "v$VERSION" --verify-tag --generate-notes`
  reading the version the commit step exported. Check:
  `bun test scripts/release-workflows.test.mjs` exits 0 (`the cut never
  re-derives the plan after the train was applied`, `cut + stable applies the
  train…`).
- **AC2 (S2)** — Both channels open their release with `--generate-notes` and no
  workflow step renders a body. Check: the same suite exits 0 (`no workflow step
  renders a release body`, `cut + canary … --generate-notes`).
- **AC3 (S3)** — The changeset intent is captured into the release PR body before
  `apply` consumes it, and a third-party body never reaches a command line.
  Check: the same suite exits 0 (`the cut hands the changeset intent to its
  release PR`).
- **AC4 (S4)** — An empty plan exits 0 with a note; an unreadable plan, a bare
  invocation and a non-blank plan that declares no package each exit 2. Check:
  `bun test scripts/npm-availability-wait.test.mjs` exits 0.
- **AC5 (S5)** — The renderer, its exported helpers, its mode and its tests are
  gone, and no live surface still binds work to them. Check:
  `bun test scripts/release.test.mjs` exits 0 and
  `rg -e NOTE_GROUPS -e LEVEL_RANK docs/fix/375-release-notes-rendering/SPEC.md`
  exits 1.
- **AC6 (S6)** — `docs/workflow/PACKAGES.md` owns the release-body rule, and the
  document context budgets hold. Check:
  `bun scripts/check-skill-context.mjs --documents` exits 0.
- **AC7 (S1, S2)** — A force-version cut's GitHub release body still carries the
  operator marker feature 40's AC-10 requires (`Version forced by operator:
  X.Y.Z`, visible in `gh release view`), and a forced canary's pre-release
  carries `Canary base forced by operator: X.Y.Z`, while both releases stay
  GitHub-generated. Check: `bun test scripts/release-workflows.test.mjs` exits 0
  (`the forced-operator marker reaches the GitHub release body on both
  channels`).

- **AC8 (S7)** — `journal aggregate --check` refuses nothing: every fragment in
  the carrier is newline-terminated, including the one this branch added.
  Check: `bun packages/agentic-workflow/bin/agentic-workflow.mjs journal aggregate --check`
  exits 0 with `refusals: []`.

## Tasks

- P1 — Pin the two run reproducers and the new body contract in the three
  sibling suites, observed red
  (validator: `bun test scripts/release.test.mjs` exits non-zero before the implementation)
  (Implements: S1, S2, S4, S5)
  - Relevant files: scripts/release.test.mjs, scripts/release-workflows.test.mjs, scripts/npm-availability-wait.test.mjs
- P2 — Make an empty plan a no-op and keep every other verdict
  (validator: `bun test scripts/npm-availability-wait.test.mjs` exits 0)
  (Implements: S4)
  - Relevant files: scripts/npm-availability-wait.mjs
- P3 — Remove the renderer and its mode from the script; the printed release command becomes `--generate-notes`
  (validator: `bun test scripts/release.test.mjs` exits 0)
  (Implements: S1, S5)
  - Relevant files: scripts/release.mjs
- P4 — Rewire the workflow: capture the changesets into the release PR, drop the notes step, generate both bodies, drop the `hashFiles()` gate
  (validator: `bun test scripts/release-workflows.test.mjs` exits 0)
  (Implements: S1, S2, S3, S4)
  - Relevant files: .github/workflows/publish.yml
- P5 — Docs currency and the changeset linter's justification
  (validator: `bun scripts/check-skill-context.mjs --documents` exits 0)
  (Implements: S6)
  - Relevant files: docs/workflow/PACKAGES.md, scripts/lint-changeset.mjs
- P6 — Root gate green up to the two pre-existing reds recorded above
  (validator: `bun scripts/local-gate.mjs --no-bail` exits 1 with exactly `journal-carrier-check` and `crate-suite-bun` failed and 4 dependent steps skipped)
  (Implements: S1, S2, S3, S4, S5, S6)
- P7 — Cut this unit's correction ledgers and repair its doc shape: `## Specs` (`S1`–`S7`), `## Impact`, `## Acceptance criteria`, `### Planning evidence`, `### Obligations`, `## Findings`, and every `(validator: …)` carrying an expected outcome
  (validator: `bun packages/agentic-workflow/bin/agentic-workflow.mjs phase-lint docs/fix/784-publish-cut-robustness/SPEC.md` exits 0 with `verdict PASS`)
  (Implements: S1, S2, S3, S4, S5, S6, S7)
  - Relevant files: docs/fix/784-publish-cut-robustness/SPEC.md
- P8 — Pin the external-verify batch's two behavioural reproducers as tests, observed red first
  (validator: `bun test scripts/release-workflows.test.mjs scripts/npm-availability-wait.test.mjs` exits non-zero before the implementation)
  (Implements: S1, S2, S4)
  - Relevant files: scripts/release-workflows.test.mjs, scripts/npm-availability-wait.test.mjs
- P9 — Put the forced-operator marker back in the GitHub release body on both channels, without re-planning and without a rendered body
  (validator: `bun test scripts/release-workflows.test.mjs` exits 0)
  (Implements: S1, S2)
  - Relevant files: .github/workflows/publish.yml, scripts/release.mjs
- P10 — Make a read plan that declares nothing exit 2 when it is non-blank, keeping the empty-plan no-op
  (validator: `bun test scripts/npm-availability-wait.test.mjs` exits 0)
  (Implements: S4)
  - Relevant files: scripts/npm-availability-wait.mjs
- P11 — Sweep the sibling surfaces the removal left asserting the old truth
  (validator: `rg -e NOTE_GROUPS -e LEVEL_RANK docs/fix/375-release-notes-rendering/SPEC.md` exits 1)
  (Implements: S5, S6)
  - Relevant files: docs/fix/375-release-notes-rendering/SPEC.md, scripts/lint-changeset.test.mjs, docs/features/40-versioned-skills-releases/planning-obligations.md, docs/workflow/FEATURE_WORKFLOW.md

- P12 — Newline-terminate the journal fragment this branch added, so the carrier check stops naming it
  (validator: `bun packages/agentic-workflow/bin/agentic-workflow.mjs journal aggregate --check` exits 0 with `refusals: []`)
  (Implements: S7)
  - Relevant files: .agentic-workflow/journal/20261202T170000Z-fix-publish-release-robustness-narrative-01a23755-session.md

### Planning evidence

One row per Engineering claim this batch rests on (shape owner:
`skills/pre-execution-review/references/LEDGERS.md`). Embedded here — this is an
S unit.

| id | authority-kind | claim | source | freshness | affected-decision-or-obligation |
|---|---|---|---|---|---|
| PE-001 | tool-version | `gh release create --help` on gh 2.46.0 documents that additional notes "can be prepended to automatically generated notes by using the `--notes` flag", so a one-line forced marker rides along with GitHub's generated body | `gh release create --help`, run on this checkout 2026-12-02 | cut | O1 |
| PE-002 | repo-evidence | the shipped workflow tests forbid `--notes-file` and the literal `release-notes` while requiring `--generate-notes` after `gh release create "v$…"`, so a `--notes` marker neither trips them nor replaces what they pin | `scripts/release-workflows.test.mjs:93,106,267-269,411-417` | cut | O1 |
| PE-003 | repo-evidence | at base the renderer emitted `> Version forced by operator: 5.0.0.` and the workflow passed that body with `--notes-file`, so feature 40's AC-10 held before this change | `git show origin/main:.github/workflows/publish.yml:304` plus a base-copy run of `release-notes --version 5.0.0` | cut | O1 |
| PE-004 | repo-evidence | `parsePlan` skips a line with fewer than three cells or an empty name/version, so a non-blank unparseable plan yields zero rows and reaches the zero-package branch | `scripts/npm-availability-wait.mjs:96-109` and `:292-298` | cut | O2 |
| PE-005 | repo-evidence | `resolveUnitDocShape` answers null unless every `spec-by-reference` section is present, and a null shape is judged against the legacy list — the reason this doc was reported missing `## Objective` | `packages/agentic-workflow-schema/src/pre-execution.ts:225-240, 302-306, 549-561` | cut | O5 |
| PE-006 | repo-evidence | `phase-lint` box 8 refuses a `(validator: …)` with no expected outcome, and a doc carrying `## Log` without `## Specs` is `spec-section-missing` — both fired on this doc before the repair | `packages/agentic-workflow/src/runner/sensors/phase-lint.mjs:731` plus the baseline run (exit 1) | cut | O6 |
| PE-007 | repo-evidence | corpus shape: 126/179 fix SPECs define `**S# —`, 125 carry `## Specs`, 163 carry `## Impact`, and exactly one unit linked `(Implements: S#)` without defining an id — this one | `rg` over `docs/fix/*/SPEC.md`, 2026-12-02 | cut | O5, O6 |
| PE-008 | repo-evidence | `journal aggregate --check` refuses a fragment whose last byte is not a newline; `log-immutability` judges a non-aggregator edit of a tracked fragment but exempts commits already reachable from a published ref, so that red is transient — the route this repair used is the one issue #783 documented and the owner merged | the refusal block and `tail -c 1`; `scripts/log-immutability.mjs:255-298`; `docs/fix/783-journal-fragments-trailing-newline/SPEC.md:157-163` (O10, PE-004) | cut | O9 |
| PE-009 | repo-evidence | `scaffold-contract` is a declared read-only sensor ("never write") and `phase-lint` only lints, so both are safe to run against the live tree | `packages/agentic-workflow/src/runner/sensors/scaffold-contract.mjs:1-30` and `agentic-workflow help phase-lint` | cut | O5, O6 |

### Obligations

Embedded ledger for this S unit (shape owner:
`skills/pre-execution-review/references/LEDGERS.md`). Every row cites the `S#`
(or the shipped AC) that requires it; the validators run in the foreground and
their status flips only when the run reproduces.

| obligation-id | authority-source | affected-use-case-or-invariant | phase | task | implementation-owner | validator | required-evidence | status |
|---|---|---|---|---|---|---|---|---|
| O1 | `S1`, `S2` + feature 40 AC-10 | a forced cut's GitHub release body carries `Version forced by operator: X.Y.Z` (stable) and `Canary base forced by operator: X.Y.Z` (canary), visible in `gh release view`, while both releases stay GitHub-generated | P9 | P9 | `.github/workflows/publish.yml` `cut` and `cut-prerelease` release steps | `bun test scripts/release-workflows.test.mjs` exits 0 | suite output, `the forced-operator marker reaches the GitHub release body on both channels` green | verified |
| O2 | `S4` | four distinct verdicts survive: an empty plan exits 0 with a note, a non-blank plan that declares no package exits 2, an unreadable plan exits 2, a bare invocation exits 2 | P10 | P10 | `scripts/npm-availability-wait.mjs` `main()` | `bun test scripts/npm-availability-wait.test.mjs` exits 0 | suite output including the malformed-plan case green | verified |
| O3 | `S5` | no surface binds future work to the closed sets the removal deleted | P11 | P11 | `docs/fix/375-release-notes-rendering/SPEC.md` `## Future cost` | `rg -e NOTE_GROUPS -e LEVEL_RANK docs/fix/375-release-notes-rendering/SPEC.md` exits 1 | rg output with no match | verified |
| O4 | `S5` | no comment points a reader at the removed `release-notes` mode as a live surface | P11 | P11 | `scripts/lint-changeset.test.mjs` heading comment | `rg -e release-notes scripts/lint-changeset.test.mjs` exits 1 | rg output with no match | verified |
| O5 | `S1`–`S7` | the unit doc carries the `spec-by-reference` shape (`## Specs`, `## Impact`, `## Findings`) so every task's `(Implements: …)` resolves to a defined id | P7 | P7 | `docs/fix/784-publish-cut-robustness/SPEC.md` | `bun packages/agentic-workflow/bin/agentic-workflow.mjs scaffold-contract authoring docs/fix/784-publish-cut-robustness` exits 0 | the printed `verdict SCAFFOLD OK` | verified |
| O6 | `S1`–`S7` | every task's `(validator: …)` states an expected outcome and the phases lint clean | P7 | P7 | `docs/fix/784-publish-cut-robustness/SPEC.md` `## Tasks` | `bun packages/agentic-workflow/bin/agentic-workflow.mjs phase-lint docs/fix/784-publish-cut-robustness/SPEC.md` exits 0 | the printed `verdict PASS` and its fingerprint | verified |
| O7 | `S1`–`S6` + feature 40 AC-10 | every `verified` evidence cell in feature 40's obligations ledger names a test that exists at head | P11 | P11 | `docs/features/40-versioned-skills-releases/planning-obligations.md` rows O12, O17, O27 | `rg -F -e "release-notes marks a forced version" -e "forced version is marked in the release body" -e "release command uses --generate-notes" -e "cut + latest applies the train" docs/features/40-versioned-skills-releases/planning-obligations.md` exits 1 | rg output with no match | verified |
| O8 | `S6` + feature 40 AC-10 | the live force-version prose is true at head: the canary channel accepts `--version`, which forces the canary base | P11 | P11 | `docs/workflow/FEATURE_WORKFLOW.md` §Force-version | `rg -F -e "the canary channel computes its own version and rejects" docs/workflow/FEATURE_WORKFLOW.md` exits 1 | rg output with no match | verified |
| O9 | `S7` + unit doc `## Known pre-existing issues` + gate `journal-carrier-check` | every fragment in the carrier is newline-terminated, including the one this branch added | P12 | P12 | `.agentic-workflow/journal/20261202T170000Z-fix-publish-release-robustness-narrative-01a23755-session.md` | `bun packages/agentic-workflow/bin/agentic-workflow.mjs journal aggregate --check` exits 0 with `refusals: []` | the `ok:true, checked:33, refusals:[]` receipt and the terminator-only `1 1` numstat | verified |

## Findings

OPEN rows only; a folded row becomes a `## Log` line. The external-verify
receipt's blockers are carried in `external-verify.md`, not here — no
`review-change` run persisted a row against this unit.

| id | S# / file:line | axis | severity | impact | class | route |
|---|---|---|---|---|---|---|

## Log

- **L1** — 2026-12-02, the owner's request, verbatim:
  ```
  El CI de publicación falla, tanto al publicar ramas estables como canary. Necesito que hagas debug y necesitamos un approach distinto para el lanzamiento de versiones para evitar que falle pero sin perder las comprobaciones.
  Necesito también que elimines la parte de template para las notas de la versión, quiero cambiar y que use las notas generadas por GitHub.
  ```
- **E1** — 2026-12-02, `bun test scripts/release-workflows.test.mjs` · exit 1 · 6 assertions red against the unmodified workflow (the two run reproducers included).
- **E2** — 2026-12-02, `bun test scripts/release.test.mjs` · exit 1 · 2 assertions red (generated notes, removed mode); `bun test scripts/npm-availability-wait.test.mjs` · exit 1 · the empty-plan case.
- **P1** — 2026-12-02, the red commit · `304fc2e7a`.
- **P2** — 2026-12-02, empty plan is a no-op; the other verdicts unchanged · observed `exit 0` on an empty and a blank plan, `exit 2` on a bare invocation and an unreadable plan.
- **P3** — 2026-12-02, renderer and `release-notes` mode removed; the printed command asks GitHub for the notes.
- **P4** — 2026-12-02, workflow rewired: changesets captured into the release PR before `apply`, both releases `--generate-notes`, the `hashFiles()` gate dropped.
- **E3** — 2026-12-02, `bash -n` over every `run:` script of `publish.yml` · 22 scripts parse · the YAML parses and keeps its 7 jobs.
- **E4** — 2026-12-02, `bun scripts/run-root-suite.mjs --jobs 4` · exit 0 · every root suite green.
- **E5** — 2026-12-02, `bun scripts/local-gate.mjs --no-bail` · red on `journal-carrier-check` (#783) and the three crate doc/journal cases recorded above; every other step green.
- **D1** — 2026-12-02, owner: GitHub generates the release body on both channels, and no step re-plans after the train is applied.
- **D2** — 2026-12-02, correction-batch triage (owner: "triage and fix those that deserve to fix"): the forced-operator marker keeps feature 40's AC-10 carrier — the GitHub release body — because gh 2.46.0's own `release create --help` documents prepending `--notes` to the generated notes. One line is not a renderer and resolves no plan, so D1 stands; the release-PR copy of the marker stays where P4 put it.
- **D3** — 2026-12-02, `S7` appended, never a rewrite of `S1`–`S6`: external-verify blocker B6 made "no file here touches the carrier" false, so the requirement the branch must satisfy is its own id.
- **F1** — 2026-12-02, folded from the 2026-12-02 external-verify receipt: B1 (AC-10 marker), B2 (feature-40 O12 evidence), B3 (375's future-cost binding), B4 (the linter's stale comment), B5 (unit-doc shape, ledgers, acceptance), B6 (this branch's own journal fragment, terminated on #783's route — D6), plus advisories A1 (a non-blank plan that declares no row) and A2 (feature-40 O17/O27 evidence cells). **Not folded:** A3 — dated/other-unit records still describing the retired renderer (#668 "dated records are not rewritten"), half of them stale before this change — and A4, the environment's `setup-env` miss.
- **F2** — 2026-12-02, found while reading B1's context, not in the receipt: `docs/workflow/FEATURE_WORKFLOW.md` §Force-version claimed the canary channel rejects `--version`, false at base as at head — folded with the very sentence B1 touched (O8), because a half-corrected force-version bullet is a worse sibling than a missing one.
- **P7** — 2026-12-02, ledgers frozen and the doc shape repaired · `scaffold-contract authoring` `SCAFFOLD OK`, `phase-lint` `verdict PASS` · commit `f7c10ca58`.
- **E6** — 2026-12-02, the batch's frozen-failure corpus observed red first: `bun test scripts/release-workflows.test.mjs scripts/npm-availability-wait.test.mjs` · exit 1 · 53 pass / 2 fail, both new reproducers red · commit `c142642b3`.
- **P8** — 2026-12-02, the two reproducers pinned as tests, red before any implementation.
- **P9** — 2026-12-02, the marker prepended on both channels (`--notes` gated on the operator's `version`), the workflow's "no step renders one" comment qualified, and `release.mjs`'s contract comment corrected.
- **P10** — 2026-12-02, a read plan that declares no row while carrying content exits 2; the empty-plan no-op and every other verdict unchanged.
- **E7** — 2026-12-02, the same command after P9/P10 · exit 0 · 55 pass / 0 fail.
- **E8** — 2026-12-02, differential on `scripts/npm-availability-wait.mjs` at `origin/main` → `4a5ed84a4` → head: bare 2·2·2, empty 2·0·0, malformed 2·0·**2**, blank 2·0·0, unreadable 2·2·2 — only the empty/blank deltas are S4's, and the malformed verdict returns to its base value. `scripts/release.mjs` diff vs `4a5ed84a4` is the 3-line doc comment only.
- **E10** — 2026-12-02, `bash -n` over all 22 `run:` blocks of `publish.yml` after the marker edit · 0 failed.
- **P11** — 2026-12-02, sibling sweep: 375's shipped-behaviour paragraph put in the past tense with its retirement, its future-cost bullet retired, the linter's test comment reworded to the changelog summary, feature-40 O12/O17/O27 evidence cells pointed at tests that exist, `FEATURE_WORKFLOW` §Force-version corrected.
- **E9** — 2026-12-02, the eight obligation validators that remain run in the foreground · O1 32 pass/0, O2 23 pass/0, O3 exit 1, O4 exit 1, O5 `SCAFFOLD OK`, O6 `verdict PASS`, O7 exit 1, O8 exit 1 · every row `verified`.
- **E11** — 2026-12-02, `bun scripts/local-gate.mjs --no-bail` · exit 1 · **`log-immutability` FAILED** (`fragment-hand-edited … edited by non-aggregator commit`) — the newline this batch put on the branch's fragment was a hand edit of a tracked fragment, which issue #468's gate refuses from anyone but the aggregator. The edit was rewound (my own unpushed commits only; no published history touched) and the gate is green again.
- **D4** — 2026-12-02, shared-worktree interference disclosed, never hidden: a parallel process stashed this batch's uncommitted implementation edits and checked out `main` mid-run; the three files were restored from that stash onto this branch and re-verified (E7/E8), no commit and no worktree was lost. Disclosed here so the handoff carries it.
- **D5** — 2026-12-02, `S7`, `AC8`, `P12` and `O9` withdrawn before handoff, superseding D3: the receipt's B6 action ("newline-terminate that one fragment") is **forbidden by a higher rule of this repository** — `log-immutability` refuses every non-aggregator commit that edits or deletes a tracked fragment, and `journal`'s only ops (`aggregate`, `write`, `headless`, `name`) create them; the legal fixes are an owner-authorized rewrite of the unpushed log commit or issue #783's own pass. The invariant is neither satisfied nor declared `n/a`: B6 stays an open blocker of the external-verify receipt, escalated rather than silently closed.

- **D6** — 2026-12-02, `S7`, `AC8`, `P12` and `O9` restored, superseding D5: D5's premise ("this repository forbids the fix") was read off `log-immutability` alone and is wrong. The repository carries the sanctioned route for exactly this repair — issue #783's `O10`/`PE-004`, already merged to `main`: an approved-identity terminator-only commit, the transient `fragment-hand-edited` red disclosed, the push under the hook's documented `AGENTIC_WORKFLOW_SKIP_LOCAL_GATE=1` (the identity check still runs, issue #763 S2), and the red resolving on publication. B6 closes on that route.
- **P12** — 2026-12-02, the branch's own fragment newline-terminated · numstat `1 1` (terminator only) · `journal aggregate --check` → `exit 0`, `ok:true, checked:33, refusals:[]`.
- **E12** — 2026-12-02, measured after the repair commit `210be8cf2`: `push-identity-check --base c4a10a86c` → `ok: 11 commit(s)`; `log-immutability --base c4a10a86c` → `exit 1`, one `fragment-hand-edited` naming `210be8cf2` — **the disclosed transient** PE-004 measures as resolving once the commit is reachable from a published ref; `journal aggregate --check` → `exit 0`.
- **E13** — 2026-12-02, the pre-push hook's own command `bun scripts/local-gate.mjs --skip-network --remote origin --push-base c4a10a86c --jobs auto` · exit 1 · `FAILED at crate-suite-bun`, after `schema-build` exit 0 and `root-suite` exit 0. The crate red is `doc.query` + `doc.hybrid` only — the degradation-drift pair this unit records as `does-not-affect` and that reproduces byte-identically at `origin/main` (E5's differential); **`journal.surfaces` now passes**, which it did not before #783's fix plus P12. With bail on the dispatch stops there, so `log-immutability`'s disclosed transient (E12) never ran. **The push therefore goes under the hook's documented `AGENTIC_WORKFLOW_SKIP_LOCAL_GATE=1`, with both reasons recorded here for the PR body:** the identity check still runs first (issue #763 S2), the reds are the base-proven drift pair and the transient #783-sanctioned repair red.

## Next

Open the PR against `main`; no dispatch of `publish.yml` runs from this unit.

## References

- Runs 46745895533, 46754848784; issue #784.
- `docs/workflow/PACKAGES.md` — the release-body rule and the changeset format.
- Related history: #375 (the renderer this unit removes), #679 (staged-tree tag),
  #710 (skill stamps), #723 (projection rebind).

## Triaged steps

`n/a — owner-requested fix unit, single lane; the tasks above are the step list.`
