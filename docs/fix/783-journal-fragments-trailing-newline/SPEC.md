---
type: fix
scope: small
---

# fix/783-journal-fragments-trailing-newline

> One-line: two truncated fragments on `main` stop the weekly aggregation — the
> bytes are terminated again, and the carrier shape gains a PR-time carrier so
> "a malformed fragment never reaches main" stops depending on one laptop's
> pre-push hook.

```text
doc-provenance@1
written_by: agentic-workflow@5.0.1
schema: @gtrabanco/agentic-workflow-schema@5.0.1
format: unit-doc@2
grammars: {"findings-table":1,"log-kind":1,"obligations":1,"unit-doc":1}
```

## Issue

`#783` — [journal aggregate refuses W49 batch — 2 fragments missing trailing newline (+ CI shape check gap)](https://github.com/gtrabanco/agentic-workflow/issues/783).
The PR closes it via `Closes #783`.

Triage: the issue carries its own decision (A + D, both parts of one fix), so no
`triage-issue` pass reclassifies it. The label `needs-triage` stays until the
owner's verdict.

## Specs

The issue's own words, one requirement per distinct ask, in issue order. The
two quirks of this unit are frozen as built constraints rather than paraphrased:
S4 is the issue's rejected-alternatives list, which the implementation must keep
rejected, not restate.

**S1 — The two malformed fragments get their terminating newline.**
> **A — Repair the data (blocking, do first).** Add the missing trailing newline to the two malformed fragments on `main`. Evidence: `journal aggregate --check` goes green and the week-2026-W49 workflow completes its aggregation.

**S2 — A PR-time carrier checks the fragment shape.**
> **D — CI coverage (prevention, distinct unit).** A workflow/job that runs `journal aggregate --check` (offline) on every PR touching `.agentic-workflow/journal/**`, so "a malformed fragment never reaches main" stops depending on a local pre-push gate. It does not unblock W49 by itself — it lands after A.

**S3 — The expected behaviour after the fix.**
> - `journal aggregate --check` exits 0 on `main`.
> - The next `journal-aggregate` scheduled run (or a manual dispatch) opens/updates the week branch and merges the batch PR.

**S4 — The two rejected routes stay rejected.**
> - Making the aggregator tolerant (normalize/trim on read) — breaks the fail-closed refusal contract and splits the single shared grammar between read and write sides (contradicts the vocabulary-residency invariant and IR6 no-compat).
> - Deleting the two fragments — loses two legitimate session-log entries from the append-only journal, against the workflow's own "fragments are never lost, only delayed" rule.

## Impact

| Surface | Why it changes | Its consumers |
|---|---|---|
| `.agentic-workflow/journal/20261201T195334Z-…md`, `…195339Z-…md` | S1: the only byte change is the missing terminator — both files end without `\n`, which `contentFault` reads as `newline` | `journal aggregate --check`, `journal aggregate`, `session-close close`, the crate's `journal.surfaces` suite |
| `.github/workflows/journal-carrier.yml` (new) | S2: the carrier check runs on every PR that touches `.agentic-workflow/journal/**` | the forge; every PR author touching the carrier; `scripts/journal-carrier-ci.test.mjs` |
| `scripts/journal-carrier-ci.test.mjs` (new) | S2: pins the workflow's trigger, its command (read from the gate's own step table), its prerequisites and its exit contract | the root suite / local gate |
| `scripts/local-gate.mjs` | unchanged — it stays the ONE owner of the command; the workflow reads the same tokens | — |

Sweep at cut: `rg -n 'journal aggregated|journal aggregate --check' .github/workflows`
names only `agentic-workflow-journal.yml` (the writer) — no workflow validates the
carrier, which is the gap S2 closes. `rg -n 'journal-carrier-check' scripts docs skills`
names the gate step, the gate inventory row and the crate docs; no second
proposal exists for a PR-time carrier (that absence is #462/#675's recorded note).

## Surfaces

- `.github`
- `.agentic-workflow`
- `scripts`

## Integration surfaces

| Surface or consumer | Wiring this unit delivers | Status |
|---------------------|--------------------------|--------|
| The forge's PR trigger | `pull_request` on `.agentic-workflow/journal/**` runs the job | `journal-carrier.yml` |
| The crate CLI (`agentic-workflow journal aggregate --check`) | invoked with the argv the local gate's `journal-carrier-check` step declares | `journal-carrier.yml` |
| The workspace packages the CLI resolves at import time | install + schema `dist/` build, the same two prerequisites the gate declares for the step | `journal-carrier.yml` |
| `docs/ROADMAP.md` `## Fixes` row | written through `roadmap fixrow`, never by hand | a table row |

## Non-functional requirements

The charter declares no standing requirements list for a repo with no running
service, so each row is answered from the request and `n/a` is legal.

| Requirement | Applies to | Status |
|-------------|-----------|--------|
| security-by-default | the new job | covered — `permissions: contents: read`, no token, no secret, no write path; the command is read-only (`--check`) |
| error states | the new job | covered — the command's own exit contract is the verdict; the refusal block is written to the run summary, so a red run explains itself |
| observability | the new job | covered — the job's name names the carrier; the refusal lines land in `GITHUB_STEP_SUMMARY` |
| a11y | every surface | n/a — no user-facing surface (no UI, no rendered page) |
| i18n-and-copy | every surface | n/a — no committed artifact is user copy; artifacts stay English (IR9) |

## Retirements

Nothing is retired. The unit is strictly additive apart from one byte per
fragment: no workflow, gate step, command, flag, config key or doc section is
superseded, so no negative-capability pin is owed. `journal-carrier-check` keeps
its id, its argv and its `tests: false` posture — S2 adds a *second carrier* for
the same check, never a second check.

## Non-goals

- **No read-side tolerance** (S4). `contentFault` stays the one predicate for
  both sides.
- **No fragment deletion, no re-write of the entries' text** (S4): the repair is
  one appended `\n` per file.
- **No gate amendment.** `log-immutability`'s "only the aggregator edits a
  fragment" contract is left exactly as it is; this unit takes the route the
  owner authorized twice before (`docs/fix/539-push-identity-range/decisions.md`
  D6, unit 744's D5) instead of widening the gate to admit itself.
- **No branch-protection change.** The new job is deliberately not a required
  status check: a `paths`-filtered workflow leaves its check "pending" on a PR
  that touches nothing in the carrier, and a required one would block every such
  PR. Wiring it into required checks is a forge-side owner decision, out of this
  unit and out of any offline gate's reach.
- **No unparseable-name coverage.** S2 asks for the shape check on the carrier;
  the name half is already refused by the same command (`fragmentFault`).

## Risk tier

- **Tier** — `standard` · **Task Size** — understood / contained / resumable-from-diff
- **Named high-risk item** — none — not a high-tier unit
- **Reason** — `executable-content`: the planned paths carry executable content

The tier is copied from `runner ceremony tier classify` on the planned paths
(`.github/workflows`, `.agentic-workflow/journal`, `scripts`, `docs`) — a
workflow file and a root suite are executable content, so `passive` is not
available.

## Future

none

## Future cost

- **A carrier lint is only as good as its carriers.** A PR-time job and a
  pre-push step read the same command; a future step that forks the argv must
  update `scripts/journal-carrier-ci.test.mjs`'s derivation instead of adding a
  literal. Binds whoever touches the `journal-carrier-check` step.
- **The repair route is per-instance, not policy.** A future malformed fragment
  on `main` faces the same two walls (the aggregator refuses it, the gate forbids
  the edit) and needs its own recorded owner decision. The errata path (#676)
  does not clear a per-fragment fault. Binds every session that finds one.

## Applicable tests

- `bun test scripts/journal-carrier-ci.test.mjs`
- `bun test packages/agentic-workflow/test/journal.test.mjs`
- `bun scripts/docs-generate.mjs --check`

## Known pre-existing issues

- **`log-immutability` red on this branch's repair commit — resolved on publication** — `affects`
  this unit by design, not by defect: a fragment edit is legal only for the
  aggregator identity, and `push-identity-check` refuses a non-approved author,
  so no identity satisfies both. Proved at cut in a `mktemp -d` clone and
  recorded as D2; the red was transient (the commit stops being judged once
  published — measured, PE-004, observed 2026-12-02: the gate step answers
  `exit 0` at head) and is disclosed in the PR body. The push used the hook's
  documented `AGENTIC_WORKFLOW_SKIP_LOCAL_GATE=1`, which still runs the identity
  check (issue #763 S2); O10's explicit `--base fd5985cc9` reproducer still
  exits 1 as its validator declares, so the authorized red remains re-runnable.
- **`journal.surfaces` (crate suite) reads the live carrier** — `does not affect`
  this unit: it goes green with the repair, since it reads the same bytes.
- **The weekly aggregator's own PR touches the carrier** — `does not affect` this
  unit: the new job runs there too and passes (deletions leave a conforming
  carrier).
- **`scripts/normative-drift.test.mjs` (4 cases) and `scripts/workflow-doctor.test.mjs`
  (2 cases) are red at `origin/main`** — `does not affect` this unit: reproduced
  identically on a base clone at cut (G2/E11). The drift cases name a stale
  `bunx @gtrabanco/agentic-workflow@5.0.0` pin against package version 5.0.1 and
  the restatement set; the doctor cases name an absent launcher pin in the
  installed tree. Both are other units'.
- **The crate's `doc.*` and the pi package's provider cases are red at
  `origin/main`** on this host (6 + 6, embeddings and provider-profile defaults)
  — `does not affect` this unit: base-identical (G3).

## Acceptance criteria

- **AC1 (S1)** — both fragments are newline-terminated and their entries are
  otherwise byte-identical. Check: `bun packages/agentic-workflow/bin/agentic-workflow.mjs journal aggregate --check`
  exits 0 with `"checked":29,"refusals":[]`, and
  `git diff --numstat origin/main..HEAD -- .agentic-workflow/journal` names
  the two repaired files at `1 1` each — the only other carrier row is this
  unit's own session fragment at `6 0`, never another repaired entry and never
  a deletion.
- **AC2 (S2)** — a PR touching `.agentic-workflow/journal/**` runs the carrier
  check as its own offline job, and the job carries no second copy of the
  command. Check: `bun test scripts/journal-carrier-ci.test.mjs` exits 0.
- **AC3 (S3)** — `journal aggregate --check` exits 0 on the merged tree. Check:
  the same command at the branch head exits 0 (the aggregator's next scheduled
  run is the forge-side observation, not an offline check).
- **AC4 (S4)** — the read path is untouched and nothing is deleted. Check:
  `git diff origin/main..HEAD -- packages/agentic-workflow/src/journal` prints
  nothing, and `git diff --diff-filter=D --name-only origin/main..HEAD --
  .agentic-workflow/journal` prints nothing.

## Tasks

- P1 — freeze the unit doc and its two embedded ledgers at cut (validator: `bun test scripts/pre-execution-quality.test.mjs` exits 0 — the `planning-ledger-shape` carrier of `docs/workflow/GATE_INVENTORY.md:92`)
  (Implements: S1, S2, S3, S4)
  - Relevant files: docs/fix/783-journal-fragments-trailing-newline/SPEC.md
- P2 — the RED suite: the PR-time carrier pin fails on the absent workflow (validator: `bun test scripts/journal-carrier-ci.test.mjs` exits 1 at the red commit `3addbce0e` with 5 cases naming the missing workflow, and exits 0 after P3)
  (Implements: S2)
  - Relevant files: scripts/journal-carrier-ci.test.mjs
- P3 — the PR-time carrier workflow, carrying the gate's own argv and prerequisites (validator: `bun test scripts/journal-carrier-ci.test.mjs` exits 0)
  (Implements: S2)
  - Relevant files: .github/workflows/journal-carrier.yml
- P4 — the data repair: one terminating newline per truncated fragment (validator: `bun packages/agentic-workflow/bin/agentic-workflow.mjs journal aggregate --check` exits 0)
  (Implements: S1, S3, S4)
  - Relevant files: .agentic-workflow/journal/20261201T195334Z-main-narrative-01a224cd-739d-7755-ad77-4db30835bcce.md, .agentic-workflow/journal/20261201T195339Z-main-narrative-01a22d1c-fb86-7755-ad77-4e2558c8d609.md
- P5 — the roadmap row through the writer, the generated projection re-emitted (validator: `bun scripts/docs-generate.mjs --check` exits 0)
  (Implements: S3)
  - Relevant files: docs/ROADMAP.md, docs/generated/units.md
- P6 — verification: every obligation validator run in the foreground, the disclosed red recorded (validator: `bun scripts/local-gate.mjs --skip-network` exits 1 reporting `local-gate: FAILED at root-suite` and no other failed step — the disclosed base-red set (normative-drift, workflow-doctor); `log-immutability` answers exit 0 post-publication, PE-004's transient resolved)
  (Implements: S1, S2, S3, S4)

### Planning evidence

Embedded ledger for this S unit (owner: `skills/pre-execution-review/references/LEDGERS.md`).

| id | authority-kind | claim | source | freshness | affected-decision-or-obligation |
|---|---|---|---|---|---|
| PE-001 | file-read | `journal aggregate --check` validates the whole carrier and exits 2 with one `fragment "<name>" is not a newline-terminated entry block` line per fault; it is validate-only, so it writes nothing | `packages/agentic-workflow/bin/agentic-workflow.mjs:1440-1475`; `packages/agentic-workflow/src/journal/aggregate.mjs:198-226` | verified 2026-12-02 | O1, O2, O9 |
| PE-002 | file-read | `log-immutability` judges a fragment edit in both halves — the push range and the working tree — and skips only the judgment of commits already reachable from a published ref | `scripts/log-immutability.mjs:255-360` | verified 2026-12-02 | O1, O7 |
| PE-003 | file-read | a commit whose author or committer is not the approved profile is refused by `push-identity-check`, and the pre-push hook runs it before honouring `AGENTIC_WORKFLOW_SKIP_LOCAL_GATE=1` | `scripts/push-identity-check.mjs:1-60`; `scripts/local-gate.mjs:871-975` (`hookBody`) | verified 2026-12-02 | O1 |
| PE-004 | measured | the repair's `fragment-hand-edited` red is transient: the same range re-judged after the repair commit is reachable from a published ref answers `verdict: PASS` | run at cut in a `mktemp -d` clone of `fd5985cc9` (`git update-ref refs/remotes/origin/main HEAD` → `log-immutability --base fd5985cc9`, exit 0) | verified 2026-12-02 | O1 |
| PE-005 | file-read | no workflow validates the carrier on a pull request: `root-suite.yml` is `workflow_dispatch`-only and `agentic-workflow-journal.yml` only writes | `.github/workflows/root-suite.yml:1-20`; `.github/workflows/agentic-workflow-journal.yml` | verified 2026-12-02 | O3, O4, O5, O6 |
| PE-006 | file-read | `journal aggregate` without `--check` refuses a local run (CI only, issue #706) and needs no flag in the forge; `--check` stays legal anywhere, so the new job needs no `CI=true` | `packages/agentic-workflow/bin/agentic-workflow.mjs:1440-1458`; `src/journal/aggregate.mjs:73` (`isCiRun`) | verified 2026-12-02 | O3, O6 |
| PE-007 | file-read | the gate's `journal-carrier-check` step cannot resolve the workspace without `workspace-install` + `schema-build`, and the step table plus `DEPS` are exported so a suite can read them instead of copying the argv | `scripts/local-gate.mjs:196` (`STEPS`), `:265-274`, `:447` (`DEPS`) | verified 2026-12-02 | O4, O5 |
| PE-008 | upstream-doc | a `pull_request` `paths` filter runs the workflow when at least one changed path matches, and a skipped run leaves its check `pending` — so the job must not be made a required check | GitHub Docs, *Workflow syntax for GitHub Actions* § `on.pull_request.paths` (fetched 2026-12-02) | verified 2026-12-02 | O3, O6 |
| PE-009 | file-read | an offline crate job's shape in this repository is: checkout → setup-node (`node-version-file`) → setup-bun (`1.4.0`) → `bun install --frozen-lockfile` → schema build → the command with its exit contract unmasked | `.github/workflows/delivery-conditions.yml:44-92` | verified 2026-12-02 | O5, O6 |

### Obligations

Embedded ledger for this S unit (shape owner:
`skills/pre-execution-review/references/LEDGERS.md`).

| obligation-id | authority-source | affected-use-case-or-invariant | phase | task | implementation-owner | validator | required-evidence | status |
|---|---|---|---|---|---|---|---|---|
| O1 | S1 | the two truncated fragments are newline-terminated and their entry text is otherwise untouched, so the aggregator accepts them | P4 | P4 | execute-phase | `bun packages/agentic-workflow/bin/agentic-workflow.mjs journal aggregate --check` exits 0 | the receipt line `{"ok":true,…,"refusals":[]}`, and `git diff --numstat origin/main..HEAD -- .agentic-workflow/journal` naming the two repaired files at `1 1` each (the only other row is this unit's own session fragment at `6 0`) | verified |
| O2 | S4 | the refusal stays fail-closed: a truncated fragment is still refused by name, never normalized on read | P4 | P4 | execute-phase | `bun test packages/agentic-workflow/test/journal.test.mjs` exits 0 | the suite's two truncation cases green (the refusal case and the writer's `newline` fault) | verified |
| O3 | S2 | a PR whose diff touches `.agentic-workflow/journal/**` runs the carrier check as its own offline job, and the job fails when the carrier is non-conforming | P3 | P3 | execute-phase | `bun test scripts/journal-carrier-ci.test.mjs` exits 0 | the suite green, cases `CI-1`…`CI-6` | verified |
| O4 | S2 | the workflow carries no second copy of the command: its argv is the gate's `journal-carrier-check` argv, read from `STEPS` | P3 | P3 | execute-phase | `bun test scripts/journal-carrier-ci.test.mjs` exits 0 | case `CI-2` green — the assertion derives the tokens from `STEPS` and finds them in the workflow | verified |
| O5 | S2 | the job declares the same two prerequisites the gate declares for the step, so the CLI resolves the workspace packages in CI | P3 | P3 | execute-phase | `bun test scripts/journal-carrier-ci.test.mjs` exits 0 | case `CI-4` green — every `DEPS["journal-carrier-check"]` id maps to its command in the workflow | verified |
| O6 | S2 | the job's verdict is the command's exit code: nothing masks a refusal into a green run, and the refusal lands in the run summary | P3 | P3 | execute-phase | `bun test scripts/journal-carrier-ci.test.mjs` exits 0 | case `CI-3` green — `pipefail` present, no `\|\| true`, no `continue-on-error`, the summary sink named | verified |
| O7 | S4 | the aggregator's read path and the fragment predicate are unmodified by this unit (no tolerance, no second grammar) | P5 | P5 | execute-phase | `git diff --quiet origin/main..HEAD -- packages/agentic-workflow/src/journal` exits 0 | the empty diff, recorded as an `E` line | verified |
| O8 | S4 | no fragment is deleted or re-written beyond its terminator | P5 | P5 | execute-phase | `git diff --diff-filter=D --name-only origin/main..HEAD -- .agentic-workflow/journal` prints nothing | the empty output, recorded as an `E` line next to O1's numstat | verified |
| O9 | S3 | the unit is registered where the readers look: a `## Fixes` row written through the writer and a current generated projection | P5 | P5 | execute-phase | `bun scripts/docs-generate.mjs --check` exits 0 | the `--check` PASS line and `roadmap fixrow`'s receipt | verified |
| O10 | S1 | the repair is legal under the repository's own write-path contract only through the disclosed, owner-authorized route — an approved-identity commit, the `fragment-hand-edited` red disclosed, the push under the documented hatch | P4 | P4 | execute-phase | `bun scripts/log-immutability.mjs --base fd5985cc9` exits 1 naming exactly the two repaired fragments | the red recorded as this unit's authorized red (D2, PE-002/PE-004), named in the PR body | verified |

## Triaged steps

No `runner unit-route --triage` block exists for this issue: the owner's decision
is the issue's own (A + D), and the `## Tasks` order above is that decision cut
into commits. The lane never re-derives a step list that no triage produced.

## Findings

| id | S# / file:line | axis | severity | impact | class | route |
|---|---|---|---|---|---|---|

## Log

- **L1** — 2026-12-02, the request, verbatim: `Apply to this repository: issue #783`
  under the owner's local, unpublished workflow (work inline, no review machinery
  on the repository's own surgery, the owner is the external verifier). The issue
  text is quoted in `## Specs` S1–S4.
- **D1** — 2026-12-02, the owner's answer to the route question, in their own
  word: `Create the PR` — the recommended route is taken as authorized: the
  repair lands with the approved identity, its `fragment-hand-edited` red is
  disclosed, and the single push runs under the documented
  `AGENTIC_WORKFLOW_SKIP_LOCAL_GATE=1` hatch with this reason recorded (the
  hatch still runs `push-identity-check`, issue #763 S2). Precedent:
  `docs/fix/539-push-identity-range/decisions.md` D6 and unit 744's D5 — the same
  repair, the same walls, the same route.
- **D2** — 2026-12-02, the repair route is per-instance, not policy: `log-immutability`
  keeps "only the aggregator edits a fragment" unchanged (no gate amendment), and
  the alternative identity is refused by `push-identity-check`. Both proved in a
  `mktemp -d` clone at cut (PE-004).
- **L2** — 2026-12-02, the intent resolution reported before any action: `ambiguous`
  for S1's route, `proceed` for S2 — the repo's own write-path gate refuses a
  hand repair, so the route was asked with three concrete options; the owner's
  word then authorized it (D1). No file was touched before that answer.
- **E1** — 2026-12-02, `bun packages/agentic-workflow/bin/agentic-workflow.mjs journal aggregate --check`
  at `fd5985cc9` · exit 2 · `JOURNAL REFUSAL — 2 non-conforming fragment(s) in
  .agentic-workflow/journal`, naming `…-01a224cd-…` and `…-01a22d1c-…`, each
  `is not a newline-terminated entry block`.
- **E2** — 2026-12-02, the same command after P4 · exit 0 ·
  `{"ok":true,"checked":29,"refusals":[],"journalDir":".agentic-workflow/journal"}`.
- **E3** — 2026-12-02, `bun test scripts/journal-carrier-ci.test.mjs` at the red
  commit `3addbce0e` · 1 pass, 5 fail · the five fail on `ENOENT …
  .github/workflows/journal-carrier.yml`, and `CI-5` (the issue's reproducer)
  passes before the fix because it judges the command, not the workflow.
- **E4** — 2026-12-02, the same suite at `d869986f0` · 6 pass, 0 fail ·
  mutation-checked: rewriting the run line to `journal aggregate` (no `--check`),
  `set -o pipefail` to `set -e` and the summary sink to `/dev/null` turns `CI-2`
  and `CI-3` red, and restoring the file turns them green — the pins are live,
  not vacuous.
- **E5** — 2026-12-02, `bun test packages/agentic-workflow/test/journal.test.mjs` ·
  43 pass, 0 fail; `bun test packages/agentic-workflow/test/journal.surfaces.test.mjs` ·
  14 pass, 0 fail (the live-carrier case included).
- **E6** — 2026-12-02, `git diff --numstat origin/main..HEAD -- .agentic-workflow/journal` ·
  two rows at `1 1` each and nothing else; `git diff --diff-filter=D --name-only
  origin/main..HEAD -- .agentic-workflow/journal` prints nothing. The entry text
  is untouched: the diff is the final line plus its terminator.
- **E7** — 2026-12-02, `git diff origin/main..HEAD -- packages/agentic-workflow/src/journal` ·
  empty (0 lines): the read path and the one shape predicate are unmodified (S4).
- **E8** — 2026-12-02, `bun scripts/log-immutability.mjs --base origin/main` ·
  exit 1 · `2 violations · base ade43d0dd · range 6 commits · verdict: FAIL`, both
  `fragment-hand-edited` naming `ab7932843` — this unit's authorized red (D1/D2),
  disclosed in the PR body, transient by measurement (PE-004).
- **E9** — 2026-12-02, `bun scripts/log-immutability.mjs`'s sibling `bun scripts/push-identity-check.mjs --base origin/main`
  · exit 0 · `PUSH IDENTITY — ok: 6 commit(s) verified against Gabriel Trabanco
  Llano <1969593+gtrabanco@users.noreply.github.com>` — the repair's identity is
  the approved one, so the hatch's non-skippable half passes.
- **E10** — 2026-12-02, `bun packages/agentic-workflow/bin/agentic-workflow.mjs roadmap fixrow docs/ROADMAP.md …`
  · `Receipt: pass · Before: 66cf595d · After: 3cb4f90f`; `bun scripts/docs-generate.mjs --check`
  · `verdict: PASS` (3 files checked, 0 stale).
- **E11** — 2026-12-02, the differential against a base export of `origin/main`
  (`mktemp -d`, installed and schema-built, removed): `scripts/reading-coverage.test.mjs`
  0 fail on base → 1 fail at the head, `[unrowed] .github/workflows/journal-carrier.yml`,
  repaired by the ledger row (P6); `scripts/normative-drift.test.mjs` 4 fail and
  `scripts/workflow-doctor.test.mjs` 2 fail **identically** on base and head —
  pre-existing, outside this unit's boundary.
- **P1** — 2026-12-02, the unit doc and its two embedded ledgers frozen at cut ·
  `d3dd1fff5`.
- **P2** — 2026-12-02, the RED suite · `3addbce0e`.
- **P3** — 2026-12-02, the PR-time carrier workflow · `d869986f0`.
- **P4** — 2026-12-02, the data repair, one terminator per fragment · `ab7932843`.
- **P5** — 2026-12-02, the `## Fixes` row through the writer and the re-emitted
  projection · `092904773`.
- **P6** — 2026-12-02, the ledgers closed and the coverage row the gate demanded
  (E11) · `f9517aca9`.
- **G1** — 2026-12-02, `bun scripts/local-gate.mjs --skip-network --no-bail` at
  `f9517aca9` · FAILED exactly two steps: `log-immutability` (E8's disclosed red)
  and `root-suite`. Every other step passed, `journal-carrier-check` (green now)
  and `docs-generated-projection` included. The four steps the bail left unsaved
  were run directly: `crate-suite-bun` exit 1, `crate-suite-node` exit 1,
  `pi-node-compat` exit 1, `schema-node-compat` exit 0 (16s).
- **G2** — 2026-12-02, `bun scripts/run-root-suite.mjs` at the head · 149 suites
  PASS, 2 FAIL — `scripts/normative-drift.test.mjs` (4 cases) and
  `scripts/workflow-doctor.test.mjs` (2 cases). Both reproduced **identically**
  on a clone of `origin/main` (E11), so neither is this unit's; the full picture
  is 151 suites, 2 base-red.
- **G3** — 2026-12-02, the three dependent package steps against that base clone:
  `crate-suite-bun` and `crate-suite-node` fail 6 `doc.*` cases at head and base
  alike, and the base's seventh — `S15 the opted-in carrier holds only parseable
  fragments` — is **green at head**: the repair fixed the very case the
  `## Known pre-existing issues` row predicted; `pi-node-compat` 1196 pass / 6
  fail at head against 1192 / 10 at base, so the head's failing set is a strict
  subset and nothing new was introduced.
- **G4** — 2026-12-02, the new workflow parsed as YAML before any push
  (`js-yaml` added in a throwaway directory, removed after): `on.pull_request.paths`
  is the single carrier glob, `permissions` is `contents: read`, the job declares
  six steps, and every run block is the gate's argv behind
  `set -o pipefail … | tee -a "$GITHUB_STEP_SUMMARY"`.
- **L3** — 2026-12-02, the owner's correction request, verbatim: `Apply to this repository: triage and fix those that deserve to fix but understand the context before fix and check you haven't broke another different thing, if you have done, start the loop again until you fixed full symbol/related stuff` — one correction batch on this unit's 2026-12-02 `external-verify.md` receipt: B1–B3 folded, A1 folded, A2/A3 triaged report-only.
- **F1** — 2026-12-02, folded in `ab8069a64`: the receipt's **B1** (AC1 `:183` and O1's required-evidence `:238` re-scoped from "exactly those two files at `1 1`" to the two repaired files plus this unit's own session fragment at `6 0`; E6 stays append-only history, measured with HEAD at `092904773` before `f9517aca9` landed the fragment), **B2** (P1's validator `local-gate.mjs --only planning-ledger-shape` exited 2 — unknown step; now `bun test scripts/pre-execution-quality.test.mjs`, the `planning-ledger-shape` carrier), **B3** (P6's validator claimed the gate reports "the single disclosed `log-immutability` red and nothing else"; the exact argv reports exit 1 with `FAILED at root-suite` only, `log-immutability` exit 0, and the Known-issues bullet records the publication resolution), **A1** (`docs/generated/code.md`, the re-emit's base-stale version refresh required by O9, added to P5's relevant files), and the in-batch loop's same-class find **P2** (its validator carried no phase-lint box-8 exit outcome — blocked since cut, pre-existing before the batch; now states both red and green exits). Verified: the three corpus reproducers green (numstat → 3 rows matching the amended text; `pre-execution-quality` exit 0, 2 pass/1 skip; gate exit 1 with exactly `FAILED at root-suite`), `phase-lint` verdict PASS 6/6 (pre-batch BLOCKED on P2+P6; fingerprint `60304482…` unchanged), `promise-coherence` PASS, `docs-generate --check` PASS, `journal-carrier-ci` 6/6, `reading-coverage`/`unit-doc-contract`/`relevant-files` 0 fail, `journal aggregate --check` exit 0 (`checked":29`), root suite 149 pass / 2 fail with a FAIL set identical to the pre-edit baseline (`normative-drift`, `workflow-doctor`, both base-proved). Not folded: **A2** (the red-first standalone timeout — `scripts/test-timeout-allowlist.json` owns it as pre-existing, measured at `f349d7b5`, green inside the runner) and **A3** (the disclosed base-red suites — other units' surfaces, byte-identical at `ade43d0dd`).

## Next

Push the branch under the documented hatch (D1) and open the PR against `main`
with `Closes #783`, naming the disclosed `log-immutability` red and why the
fragments' entries are untouched.
## References

- Issue [#783](https://github.com/gtrabanco/agentic-workflow/issues/783)
- Siblings: [#452](https://github.com/gtrabanco/agentic-workflow/issues/452)
  (the write CLI and the carrier lint), [#468](https://github.com/gtrabanco/agentic-workflow/issues/468)
  (`log-immutability`), [#539](https://github.com/gtrabanco/agentic-workflow/issues/539)
  (D6, the route precedent), [#675](https://github.com/gtrabanco/agentic-workflow/issues/675)
  (the entry slot), [#676](https://github.com/gtrabanco/agentic-workflow/issues/676)
  (errata — it cannot clear a per-fragment fault), [#706](https://github.com/gtrabanco/agentic-workflow/issues/706)
  (CI-only aggregation)

## Branch

`fix/783-journal-fragments-trailing-newline`

## Depends on

none — the issue declares no blocker; the route precedent (#539) is already
merged.

## Regression scope

| Scenario | Verifies |
|---|---|
| A carrier holding a truncated fragment is still refused with exit 2, named | `bun test packages/agentic-workflow/test/journal.test.mjs` |
| The aggregator still consumes conforming fragments and appends their blocks | same suite |
| A conforming carrier answers `--check` green, unchanged by the new job | `bun packages/agentic-workflow/bin/agentic-workflow.mjs journal aggregate --check` |
| The gate's step table keeps its `journal-carrier-check` argv (the workflow derives from it, never copies it) | `bun test scripts/local-gate.test.mjs` |
