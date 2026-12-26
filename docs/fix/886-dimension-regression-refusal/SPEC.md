---
type: fix
scope: small
roadmap_summary: Issue [#886](https://github.com/gtrabanco/agentic-workflow/issues/886) (S) — the `dimension-regression` evidence leg enumerated changed unit docs from the committed range only, so an evidence line written but not committed reported `evidence | none` with no hint of the next step; the gate now reads the unit-doc set from the tree as well as the range, names the state in its report (`committed` / `uncommitted` / `none`), and refuses an uncommitted line naming the exact step that clears it · PR [#887](https://github.com/gtrabanco/agentic-workflow/pull/887).
ac-hash: 4b4294ffda57e6b2de2f76bf533440c17358cfebc69a0b0b37e64e89d83b2185
---

# fix/886-dimension-regression-refusal

> One-line: the evolution-regression gate judged the pushed range but diagnosed only
> one of the two states an operator can be in — "the receipt exists but is not
> committed" collapsed into "no receipt" — so the natural order (run, write, re-run)
> looked broken. The state becomes a reported fact and the refusal names the step.

```text
doc-provenance@1
written_by: agentic-workflow@5.0.3
schema: @gtrabanco/agentic-workflow-schema@5.0.3
format: unit-doc@3
grammars: {"log-kind":1,"obligations":1,"unit-doc":1}
created_by: {"tool":"pi","model":{"name":"deepseek-v4-flash","version":"deepseek-v4-flash"},"reasoning_effort":"high"}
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

Requirements, numbered `S#`, quoting the issue's own words verbatim. A later
correction appends its own id and never rewrites the line it corrects.

**S1 — the reported friction: the gate is self-referential until the receipt is committed.**
> The `dimension-regression` evolution-regression gate is self-referential at the moment it matters: it refuses with `missing-reverification-evidence` until a changed unit doc's `## Log` records a run of the gate, but the run you record also reports `refused` (evidence: none) until that Log line is committed — because the gate reads the changed-path set and the unit docs from `git diff --name-only <base>..HEAD`, i.e. the **committed** tree, never the working tree. The result is a two-step dance that is not documented anywhere in the gate's own output: commit the evidence first, then the gate sees it on the next run.
>
> This is friction, not a correctness bug — the gate eventually passes once the evidence line is committed — but it confuses every operator who hits it mid-push, because the natural order (run the gate, see it refuse, write the evidence, re-run) does not work: the re-run still says `evidence: none` until the write is committed.

**S2 — the field run that detected it.**
> Push-gate run on branch `fix/874-typebox-pin-drift` (2026-12-08). `runner dimension-regression --base ca8efc963` reported `finding — missing-reverification-evidence · the range touches 1 review surface(s); record a runner dimension-regression run in a changed unit doc's ## Log` with `verdict: refused`. After appending the E19 line to `docs/fix/874-typebox-pin-drift/SPEC.md`'s Log (uncommitted), the same command still reported `evidence: none` / `verdict: refused`. Only after committing the line did it report `evidence: docs/fix/874-typebox-pin-drift/SPEC.md` / `verdict: clean`.

**S3 — the reproduction steps, which are the frozen reproducer corpus.**
> 1. On a branch whose push range touches a review surface (e.g. a `skills/review-*/SKILL.md` change) with no recorded dimension-regression run, run `runner dimension-regression --base <rev>`.
> 2. Observe `verdict: refused`, `evidence: none`.
> 3. Append a `## Log` line naming `runner dimension-regression` to a changed unit doc's SPEC.md, without committing.
> 4. Re-run — still `evidence: none` / `verdict: refused`, because the gate reads `git diff ..HEAD`, not the working tree.
> 5. Commit the line, re-run — now `verdict: clean`.

**S4 — the expected behaviour, offered as one of two acceptable answers.**
> Either (a) the gate reads the working tree for the evidence check so an uncommitted Log line counts, or (b) the refusal message states the two-step requirement explicitly ("commit the evidence line, then re-run") so the operator is not left guessing why the re-run still fails.

**S5 — the actual behaviour that makes the two states indistinguishable.**
> The gate's refusal gives no hint that the evidence must be committed before it is visible, and the working-tree-vs-committed distinction is invisible in the output. Operators burn a cycle discovering it.

**S6 — the root cause as the issue states it.**
> `packages/agentic-workflow/src/dimension-regression/index.mjs` gathers `changedPaths` via `gitOut(root, ["diff", "--name-only", commit+"..HEAD"])` and reads unit-doc text from the committed tree (`readTree`). The evidence predicate `recordsRun` therefore only ever sees committed Log lines. The per-commit sweep leg has the same committed-tree bias by design (it judges what the push would publish), but the evidence leg could reasonably consult the working tree, or the refusal could name the commit-first requirement.

**S7 — the surface the fix is confined to.**
> - packages/agentic-workflow

**S8 — acceptance criterion 1: the requirement is stated, or the working tree is counted, with a test.**
> - [ ] The refusal message for `missing-reverification-evidence` names the requirement that the evidence line must be committed before the gate sees it (or the evidence check reads the working tree, with a test proving both orders behave as documented).

**S9 — acceptance criterion 2: the "written but uncommitted" state has a case.**
> - [ ] A case in the suite covers the "evidence written but uncommitted" state and asserts the documented behaviour (either counted, or refused with the explanatory message).

**S10 — acceptance criterion 3: the report distinguishes the two states.**
> - [ ] The gate's rendered report distinguishes "no evidence line exists" from "evidence line exists but is not committed", so the operator knows which step is missing.

**S11 — the rollback strategy.**
> Revert the gate/test commit; the change is local to the dimension-regression module and its suite, reversible by reverting its own diff.

**S12 — severity and dependencies.**
> low (cosmetic / docs) — workflow friction, no correctness or shipped-behaviour impact.
>
> ## Depends on
>
> none

## Acceptance criteria

- **AC1 (S8, S4)** — the refusal names the requirement: with no evidence line the
  gate refuses and both its finding detail and its report name the commit step —
  `bun test scripts/dimension-regression.test.mjs` exits 0 with the case
  `no evidence line names the commit-first requirement` (O1).
- **AC2 (S9, S3)** — the "written but uncommitted" state is covered and asserted
  as refused with the explanatory message: the same command exits 0 with
  `uncommitted evidence is refused naming the commit step` (O2) and
  `the #874 reproducer reports uncommitted, not none` (O5).
- **AC3 (S10)** — the report distinguishes the three states: the same command
  exits 0 with `the report names the evidence state` asserting
  `evidence | none`, `evidence | uncommitted · <path>` and `evidence | <path>`
  as three distinct renderings (O3).
- **AC4 (S4 option b, S1)** — the verdict stays honest for the pushed range: an
  evidence line present only in the working tree never renders `verdict | clean`
  — the CLI case `the CLI refuses an uncommitted evidence line` exits 1 with
  `^verdict \| refused$` (O4), and after committing it the same range exits 0
  with `^verdict \| clean$` (O6).
- **AC5 (S5, S1)** — the operator sees the next step without a second run: the
  rendered block carries `commit` in the uncommitted state and the same command
  exits 1 (the suite case in AC2 matches `/commit/` on both the report line and
  the finding detail).
- **AC6 (regression scope)** — every previously working behaviour holds: the
  four pre-existing cases (`not-applicable`, `clean once committed`,
  `dimension-dropped`, `carrier-missing`) still pass in the same suite (O7).
- **AC7 (S7, S11)** — the change is local: `git diff --name-only origin/main...HEAD`
  names only the declared paths — the module, its suite, the three docs rows, the
  changeset, this unit's folder, the generated projections and this unit's session
  journal fragment (O9; the fragment added by the 2026-12-08 correction batch is
  named here — E9's 9-path enumeration predates the fragment commit, E11).
- **AC8 (S6)** — the root cause the issue states is corrected where it is
  re-derivable: this document's `## Impact` and PE-001/PE-002 record that
  `readTree` already reads the filesystem (since `9016eaf23`, before #874's cut)
  and the operative cause is the committed-range path enumeration — verified by
  the fixture pair E1 (doc outside the range → `none`) vs E2 (doc inside the
  range → `clean`).
- **AC9 (external-verify B2; S6)** — the D-decision leg judges the published side:
  an owner `D` line that exists only in the working tree never clears
  `dimension-dropped`, in or out of the committed range — `bun test
  scripts/dimension-regression.test.mjs` exits 0 with `an uncommitted decision line
  never clears a dropped dimension` and `the CLI refuses a decision cleared only by
  an uncommitted line` (O13).
- **AC10 (external-verify A4; S10, S4)** — a receipt written into a never-committed
  unit dir is diagnosed, never collapsed into `none`: the same command exits 0 with
  `an untracked unit dir receipt reports uncommitted, not none` (O14).

## Impact

- `packages/agentic-workflow/src/dimension-regression/index.mjs` — the evidence
  leg. `inspectRange` enumerates the range's changed unit docs **and** the
  working tree's (`git status --porcelain`), reading each path's committed text
  (`git show HEAD:<path>`) beside its working-tree text; `evaluateEvolution`
  judges the verdict on the committed line and returns a third fact,
  `evidenceState` (`committed` | `uncommitted` | `none`); `renderReport` prints
  the state; the `missing-reverification-evidence` detail is state-specific.
- `scripts/dimension-regression.test.mjs` — the gate's sibling suite. Three new
  cases (the no-evidence message, the uncommitted state over a real range, the
  #874 reproducer where the unit doc sits outside the committed range) and one
  report-shape case; the four pre-existing behaviours keep their cases.
- `packages/agentic-workflow/README.md` — the `dimension-regression` command row
  states the evidence states and the commit-first requirement.
- `skills/runner-contract/references/RUNNER.md` — the runtime command table row
  gains the same one-line statement (the shipped contract a target reads).
- `docs/workflow/GATE_INVENTORY.md` — the gate's `statement` cell names the
  third state; its `token` cell (`missing-reverification-evidence`) and `file`
  cell are unchanged, so `prose-gate-inventory` keeps resolving.
- `.changeset/886-dimension-regression-evidence-state.md` — the release intent
  (crate patch). `docs/ROADMAP.md` `## Fixes` row via `runner roadmap fixrow`,
  `docs/generated/**` via `runner docs-generate`.
- No consumer parses the report: `rg -n 'dimension-regression' packages/agentic-workflow/src/runner/sensors/`
  answers nothing (PE-003), so the added line is operator-facing only.

## Non-goals

- Option (a) of S4 ("the working tree counts"). Counting an uncommitted receipt
  as `clean` would report a clean verdict for a range that does not carry it —
  the push publishes commits, so the next push from a clean tree would refuse the
  same range for a receipt nobody can find. D1 records the choice.
- The `dimension-dropped` leg's committed-tree bias. It reads the same unit-doc
  rows this unit's enumeration widens, but S1–S10 ask about the evidence leg
  only; a `D` line written and not committed keeps counting only once committed.
- The wrapped-`## Log` line. `recordsRun` reads one physical line, so a receipt
  split across lines stays invisible (recorded under Known pre-existing issues,
  not repaired here; since repaired by #892 — PR
  [#904](https://github.com/gtrabanco/agentic-workflow/pull/904), 2026-12-09:
  the reader now judges the whole entry, so this shape is read).
- Any second gate, vocabulary, flag or exit code. No `--json` is added and the
  usage block is unchanged.

## Future cost

| Standing obligation | Who it binds |
|---|---|
| An evidence receipt is a committed fact: a gate never reports `clean` for a receipt the pushed range does not carry | every future receipt leg of a push-range gate |
| A state the operator can be in is named in the report, never collapsed into its neighbour — "not there" and "not committed yet" are different answers | every future gate refusal message |

## Known pre-existing issues

- **`recordsRun` reads one physical Log line** — a `## Log` entry whose
  `runner dimension-regression` mention wraps onto the next physical line is
  invisible to the predicate. **Affects** the S3 reproducer's other observed
  shape (an operator who wraps the line keeps seeing `evidence | none` even
  after committing); **does not affect** this unit's deliverable, which names
  the state for a line the predicate can read. Recorded for the owner — a
  repair would change the reader's grammar, which S1–S10 do not ask for. This
  defect was repaired by #892 — PR
  [#904](https://github.com/gtrabanco/agentic-workflow/pull/904), 2026-12-09:
  the reader judges the whole entry (a fenced quote still never counts as a
  receipt), so a wrapped receipt is read; this bullet stays as the record of
  what this unit saw.
- **The head-side dimension table is read from the working tree** while the base
  side is read at the commit (`dimensionsOf(headText)` over `readTree`) — a
  pre-existing asymmetry from unit 590. **Does not affect** this unit (the
  dimension set is unchanged and neither leg is touched). **Superseded
  2026-12-09 by issue #893** (fix/893-dimension-regression-working-tree-read):
  the head side and the carrier's presence are read at the committed head, so
  the asymmetry no longer exists — this bullet records what external verify
  observed here on 2026-12-08, not the current code.
- **`ceremony roadmap check --slug` answers `row-missing` for every `## Fixes`
  row** — the fixes table's key cell is a markdown link (`[#863](url)`), while the
  check compares its first cell against the bare number, so the check can only
  match a bare-number cell. Measured on three long-standing rows (`863`, `819`,
  and this unit's) at this head. **Does not affect** this unit's obligations (the
  row is written by `ceremony roadmap row-upsert` and verified by
  `roadmap-settle`), and it is not repaired here: it is the bare-number key
  family issue #843 already owns. Recorded for the owner.

## Log

- **L1** — 2026-12-08, the issue, verbatim:
  ```
  ## What's broken

  The `dimension-regression` evolution-regression gate is self-referential at the moment it matters: it refuses with `missing-reverification-evidence` until a changed unit doc's `## Log` records a run of the gate, but the run you record also reports `refused` (evidence: none) until that Log line is committed — because the gate reads the changed-path set and the unit docs from `git diff --name-only <base>..HEAD`, i.e. the **committed** tree, never the working tree. The result is a two-step dance that is not documented anywhere in the gate's own output: commit the evidence first, then the gate sees it on the next run.

  This is friction, not a correctness bug — the gate eventually passes once the evidence line is committed — but it confuses every operator who hits it mid-push, because the natural order (run the gate, see it refuse, write the evidence, re-run) does not work: the re-run still says `evidence: none` until the write is committed.

  ## Detected in

  Push-gate run on branch `fix/874-typebox-pin-drift` (2026-12-08). `runner dimension-regression --base ca8efc963` reported `finding — missing-reverification-evidence · the range touches 1 review surface(s); record a runner dimension-regression run in a changed unit doc's ## Log` with `verdict: refused`. After appending the E19 line to `docs/fix/874-typebox-pin-drift/SPEC.md`'s Log (uncommitted), the same command still reported `evidence: none` / `verdict: refused`. Only after committing the line did it report `evidence: docs/fix/874-typebox-pin-drift/SPEC.md` / `verdict: clean`.

  ## Reproduction steps

  1. On a branch whose push range touches a review surface (e.g. a `skills/review-*/SKILL.md` change) with no recorded dimension-regression run, run `runner dimension-regression --base <rev>`.
  2. Observe `verdict: refused`, `evidence: none`.
  3. Append a `## Log` line naming `runner dimension-regression` to a changed unit doc's SPEC.md, without committing.
  4. Re-run — still `evidence: none` / `verdict: refused`, because the gate reads `git diff ..HEAD`, not the working tree.
  5. Commit the line, re-run — now `verdict: clean`.

  ## Expected behaviour

  Either (a) the gate reads the working tree for the evidence check so an uncommitted Log line counts, or (b) the refusal message states the two-step requirement explicitly ("commit the evidence line, then re-run") so the operator is not left guessing why the re-run still fails.

  ## Actual behaviour

  The gate's refusal gives no hint that the evidence must be committed before it is visible, and the working-tree-vs-committed distinction is invisible in the output. Operators burn a cycle discovering it.

  ## Root cause (if known)

  `packages/agentic-workflow/src/dimension-regression/index.mjs` gathers `changedPaths` via `gitOut(root, ["diff", "--name-only", commit+"..HEAD"])` and reads unit-doc text from the committed tree (`readTree`). The evidence predicate `recordsRun` therefore only ever sees committed Log lines. The per-commit sweep leg has the same committed-tree bias by design (it judges what the push would publish), but the evidence leg could reasonably consult the working tree, or the refusal could name the commit-first requirement.

  ## Surfaces

  - packages/agentic-workflow

  ## Acceptance criteria

  - [ ] The refusal message for `missing-reverification-evidence` names the requirement that the evidence line must be committed before the gate sees it (or the evidence check reads the working tree, with a test proving both orders behave as documented).
  - [ ] A case in the suite covers the "evidence written but uncommitted" state and asserts the documented behaviour (either counted, or refused with the explanatory message).
  - [ ] The gate's rendered report distinguishes "no evidence line exists" from "evidence line exists but is not committed", so the operator knows which step is missing.

  ## Rollback strategy (if known)

  Revert the gate/test commit; the change is local to the dimension-regression module and its suite, reversible by reverting its own diff.

  ## Severity

  low (cosmetic / docs) — workflow friction, no correctness or shipped-behaviour impact.

  ## Depends on

  none
  ```
- **E0** — 2026-12-08, `bun install` in this worktree · exit 0 · 169 packages installed; `bun --version` · `1.4.6` (PE-006).
- **E1** — 2026-12-08, the frozen reproducer (§2/§3) on a `mktemp -d` fixture: base commit carries the review surface, a unit doc and no run; a second commit touches only `skills/review-x/SKILL.md`; then the `E1` line is appended to `docs/fix/001-x/SPEC.md` **uncommitted** — `bun packages/agentic-workflow/bin/agentic-workflow.mjs dimension-regression --root <fixture> --base <base>` · **exit 1** · `evidence | none`, `finding — missing-reverification-evidence`, `verdict | refused`, with `git status --porcelain` showing ` M docs/fix/001-x/SPEC.md` — the issue's steps 3–4, reproduced at `a14c799e7` (PE-005, the issue confirmed).
- **E2** — 2026-12-08, the coherence probe on a second `mktemp -d` fixture: the same uncommitted line, but the unit doc is **inside** the committed range — the same command · **exit 0** · `evidence | docs/fix/001-x/SPEC.md`, `verdict | clean`. So `readTree` already reads the filesystem and the operative cause is the committed-range **path enumeration**, not the read (PE-001, PE-002, AC8; corrects S6's stated root cause).
- **E3** — 2026-12-08, `bun test scripts/dimension-regression.test.mjs` at `6c8a05f91` (the cases landed alone) · **exit 1** · `12 pass / 5 fail`: the five new cases fail on the missing state, the twelve pre-existing pass (O7's red half, P2's validator).
- **E4** — 2026-12-08, `bun test scripts/dimension-regression.test.mjs` at `80f25dd43` (the implementation) · **exit 0** · `17 pass / 0 fail` — `no evidence line names the commit-first requirement`, `uncommitted evidence is refused naming the commit step`, `the report names the evidence state`, `the #874 reproducer reports uncommitted, not none` and `the CLI refuses an uncommitted evidence line` all pass, the twelve pre-existing cases unchanged (O1–O7, P3's validator).
- **E5** — 2026-12-08, the differential (§6) over five fixtures in `mktemp -d`, base module `a14c799e7` vs head module, same repos and same bases, scratch removed: **f2** (committed evidence), **f3** (no review surface) and **f5** (dimension dropped) byte-identical; **f1** and **f4** differ only in the `missing-reverification-evidence` detail (the requested S8 wording); **f6** (uncommitted, doc inside the range) `evidence | docs/fix/001-x/SPEC.md` / `verdict | clean` / exit 0 → `evidence | uncommitted · docs/fix/001-x/SPEC.md` / `verdict | refused` / exit 1 — the deliberate delta D1 names; **f7** (the #874 reproducer) `evidence | none` → `evidence | uncommitted · …` with the commit step. Nothing else moved (O3–O5, O7).
- **E6** — 2026-12-08, the prose currency: `bun packages/agentic-workflow/bin/agentic-workflow.mjs skill-context` · exit 0 · `PASS context budgets: 35 skills`; `skill-context --documents` · exit 0 · `PASS context documents: 8 budgeted documents`; `rg -c 'uncommitted' packages/agentic-workflow/README.md skills/runner-contract/references/RUNNER.md` · `2` and `1`; `runner prose-gate-inventory` · exit 0 · `verdict: PASS` (O8).
- **P1** — 2026-12-08 16:44, unit doc + embedded planning ledgers cut, `## Fixes` row through `ceremony roadmap row-upsert` (`in-progress`, topic re-keyed to the unit slug so `roadmap check` resolves it) · `3acb7c446`.
- **P2** — 2026-12-08 16:47, the five cases landed alone, observed red (E3) · `6c8a05f91`.
- **P3** — 2026-12-08 16:49, the evidence state implemented in the module, observed green (E4), differential run (E5) · `80f25dd43`.
- **E7** — 2026-12-08, `runner dimension-regression --base origin/main` on this unit's own push range (the gate's first run, before this receipt existed) · **exit 1** · `base | a14c799 · 22 dimensions`, `head | 22 dimensions · changed review surfaces 1`, `evidence | none`, `finding — missing-reverification-evidence · the range touches 1 review surface(s); record a `runner dimension-regression` run in a unit doc's `## Log` and commit it — this gate reads the committed tree, so an uncommitted line stays invisible`, `verdict | refused` — the one surface is `docs/workflow/GATE_INVENTORY.md`, which this unit's statement cell edits. The refusal states the step the old message withheld (S5); the receipt it asks for is this line.
- **E8** — 2026-12-08, the same command re-run after E7 was committed · **exit 0** · `evidence | docs/fix/886-dimension-regression-refusal/SPEC.md`, `verdict | clean` — 22 dimensions at both ends, none dropped, the carrier present (O10's push-range half, and the documented order S3 step 5 still ends clean).
- **D1** — 2026-12-08, S4 offers two answers and the committed-tree verdict is the one that keeps the gate honest: counting an uncommitted receipt (option a) would report `clean` for a range the push does not publish, and the friction would return one push later as a `none` refusal for a receipt nobody can find. So the verdict keeps judging the committed tree, the working tree is **diagnosed and never counted**, and the report names which state it found. Consequence, accepted and disclosed: an uncommitted line inside the committed range used to render `clean` and now refuses with the commit step (E5 fixture f6) — the opposite false signal, removed. · scope: unit-only
- **D2** — 2026-12-08, the correction batch's triage over the EXTERNAL VERIFY receipt (2 blockers, 5 advisories). **B1** fixed by declaring the session journal fragment in AC7's enumeration — E9's 9-path list predates the fragment commit; the fragment is this repo's own workflow state, so declaring it is the honest repair (precedent: unit 489's D5 corrected the same kind of claim). **B2** fixed in code by judging the D-decision leg on the published side (`publishedText`), the modality D1 already gave the evidence leg and the modality S6 states for this leg ("judges what the push would publish"); two deltas disclosed: an uncommitted `D` line inside the range now refuses where it once cleared (the same direction as E5's f6), and a published `D` line in a doc the range does not name now counts (the same enumeration bias this unit fixes, in the other direction). **A4** fixed in the porcelain parser (directory collapse → the dir's `SPEC.md`); **A3** and **A5** are text currency; **A1** is wontfix here — the ambient-embeddings red is issue #885's unit, not this one's; **A2** is wontfix — post-fix "changed unit doc" and "unit doc" denote the same set (a committed receipt always lands in the range, an uncommitted one always modifies its doc), so restoring the qualifier would be noise. · scope: unit-only
- **E9** — 2026-12-08, `git diff --name-only origin/main...HEAD` · 9 paths: the module, its suite, `packages/agentic-workflow/README.md`, `skills/runner-contract/references/RUNNER.md`, `docs/workflow/GATE_INVENTORY.md`, `.changeset/886-dimension-regression-evidence-state.md`, this unit doc, `docs/generated/units.md` and the `## Fixes` row — nothing else (O9, AC7).
- **E10** — 2026-12-08, the state half: `roadmap-settle` · exit 0 · `verdict: PASS`, `violations: 0`; `docs-generate` · `Files: 1 written`, `verdict: PASS` then `--check` · `verdict: PASS`; `bun scripts/lint-changeset.mjs .changeset/886-dimension-regression-evidence-state.md` · exit 0 · `ok 886-dimension-regression-evidence-state.md` (O10, O11). The `## Fixes` row settled to `done · [#887](https://github.com/gtrabanco/agentic-workflow/pull/887)` through the crate's `fixRowUpsert` service — `ceremony roadmap settle` reads a fixes row's summary at index 4, which a four-column fixes table does not have, so it skips every fixes row (recorded with the `roadmap check` defect above); the writer itself is the same service the ceremony wrapper calls.
- **G1** — 2026-12-08, `env -u AGENTIC_WORKFLOW_DOC_EMBEDDINGS_BASE_URL -u AGENTIC_WORKFLOW_DOC_EMBEDDINGS_MAX_REQUEST_CHARS -u AGENTIC_WORKFLOW_DOC_EMBEDDINGS_API_KEY -u AGENTIC_WORKFLOW_DOC_EMBEDDINGS_MODEL -u NAN_API_KEY bun scripts/local-gate.mjs` at `219269bb4` · **PASS — 22 step(s) in 1378s** — every step green (`version-parity-content` was the one red of the first attempt: the runner-contract row is `@gtrabanco/pi-agentic-workflow`'s content source, repaired by declaring that package in the changeset, which is the lint's own documented alternative to a manual bump).
- **G2** — 2026-12-08, the pre-push hook on the same range · **PASS — 21 step(s) in 1416s** — the first attempt reddened `pi-node-compat` on the ambient `AGENTIC_WORKFLOW_DOC_EMBEDDINGS_*`/`NAN_API_KEY` exports (issue #885's defect, unchanged here); the push was re-run with those variables stripped and every step passed. No gate exception was used.
- **P4** — 2026-12-08 16:58, the prose currency, the release intent and the projection · `219269bb4`, `daa389af5`.
- **P5** — 2026-12-08 17:05, the gate runs (G1, G2), PR [#887](https://github.com/gtrabanco/agentic-workflow/pull/887) opened and the roadmap row settled · `8a88bcda5` + this commit.
- **E11** — 2026-12-08, the correction batch's B1 recheck: `git diff --name-only origin/main...HEAD` · 10 paths at this line's head — the nine E9 declared plus this unit's session journal fragment, every one named by AC7 as amended (the fragment commit postdates E9; the batch's own receipt and session fragment join the list when the evidence commit lands, both declared — the obligation is the property, which is why O12's count cell was replaced before its first run) (O12, AC7).
- **E12** — 2026-12-08, the B2/A4 recheck and its red-first pair: the three reproducers landed alone at `d39035463` observed **exit 1 · 17 pass / 3 fail** (each new case failing on the missing behaviour, the 17 pre-existing green), the repair at `28f5cf2a9` observed `bun test scripts/dimension-regression.test.mjs` · **exit 0 · 20 pass / 0 fail** — `an uncommitted decision line never clears a dropped dimension`, `the CLI refuses a decision cleared only by an uncommitted line` and `an untracked unit dir receipt reports uncommitted, not none` all pass (O13, O14, AC9, AC10). The differential (§6) over nine fixture states, base `a14c799e7` vs the fixed tree: byte-identical on the committed-receipt, not-applicable and committed-`D` control states; the asked-for deltas only (#886's uncommitted states, A4's untracked dir); B2's shape returns to base behaviour (both refuse `dimension-dropped`); the two deltas D2 discloses are exactly two — an uncommitted `D` inside the range now refuses, a published `D` outside the range now counts — and nothing else moved.
- **E13** — 2026-12-08, the text-currency and close-out recheck: `rg -n -A3 '^## Next' docs/fix/886-dimension-regression-refusal/SPEC.md` prints the heading and the correction-batch handoff (O15's first frozen pattern matched its own ledger row — amended before its first run, disclosed here); `rg -n 'dimension-regression \[--base <ref>\] \[--root <dir>\] \[--remote <name>\]' skills/runner-contract/references/RUNNER.md` matches 1 with no `[--json]` on the line (O15, O16, A3, A5). The derived set (`runner test-impact --base origin/main` over the four touched paths) stays `targeted · 2 suites`, both green: `dimension-regression` 20/0 and — with the ambient embedding exports stripped, issue #885's env and G1's isolation — `single-repo-leaks` 15/15. The repo gate at the batch head: `local-gate` · **PASS — 22 step(s) in 961s** (root-suite exit 0 in 288s, both crate legs green).

## References

Issue [#886](https://github.com/gtrabanco/agentic-workflow/issues/886) · the field
run that detected it, unit
[874-typebox-pin-drift](../874-typebox-pin-drift/SPEC.md) (E19) · the gate's
introducing unit, [590-coverage-gap-audit](../../features/590-coverage-gap-audit/SPEC.md)
· the leak repair that gave it a carrier row, [717-audit-single-repo-leaks](../717-audit-single-repo-leaks/SPEC.md)
· `docs/workflow/GATE_INVENTORY.md` (its row) ·
`skills/pre-execution-review/references/LEDGERS.md` (the ledger shapes).

## Issue

`#886` — tracked issue in the project's forge, label `bug`, severity recorded as
`low (cosmetic / docs) — workflow friction, no correctness or shipped-behaviour
impact`. The PR closes it via `Closes #886`.

## Surfaces

- `packages/agentic-workflow`

## Integration surfaces

| Surface or consumer | Wiring this unit delivers | Status |
|---------------------|--------------------------|--------|
| `runner dimension-regression` (the CLI dispatch, `src/runner/runner-commands.mjs`) | unchanged signature and exit contract; the returned `evidenceState` reaches the rendered block only | delivered — `runner-commands.mjs:103` untouched, E11 proves the CLI |
| `local-gate` step `dimension-regression` (push-range step) | unchanged wiring `runner.dimension-regression`, `pushBase: true` | delivered — `scripts/local-gate.mjs:410-421` untouched |
| `scripts/dimension-regression.test.mjs` (the gate's declared carrier in the gate inventory) | the three new cases land in the file the inventory row names | delivered — `docs/workflow/GATE_INVENTORY.md:66` file cell unchanged |

## Non-functional requirements

| Requirement | Applies to | Status |
|-------------|-----------|--------|
| Error states | the refusal still exits 1 with one fixed block, and a usage error still exits 2 | covered — the suite's exit assertions; no new exit code |
| Observability | the operator learns which step is missing without a second run | covered — the report line plus the finding detail (O1–O3) |
| Security | no new input, no shell interpolation; the added `git status` call is argv-only through the existing `gitOut` helper | covered — the same redirected-argv pattern as the existing range reads |
| Performance | one extra `git status --porcelain` and one `git show` per changed unit doc; the gate stays offline and read-only | covered — measured on the push range at E11 |
| Accessibility, i18n-and-copy | not applicable — this is a CLI report, English-only per the repository's standing rule | n/a — no user-facing rendering surface |

## Retirements

None — strictly additive. The change removes no token, flag or finding code:
`missing-reverification-evidence`, `dimension-dropped` and `carrier-missing` keep
their names and their exit semantics, the `evidence |` line keeps its committed
form, and the module's surface set (`DIMENSION_SURFACES`) is untouched.
`rg -c 'evidenceState' <scope before this unit>` → 0: the new fact had no prior
spelling to retire.

## Risk tier

Computed by the crate's own classifier over this unit's declared paths at the
cut, copied verbatim, never written from memory.

- **Cut verdict** — `standard` (`reason_kind: executable-content` — 2 paths carry
  executable content: `packages/agentic-workflow/src/dimension-regression/index.mjs`,
  `scripts/dimension-regression.test.mjs`) · **Task Size** — `understood: true`,
  `contained_risk: contained`, `resumable_from_diff: true`, `ceremony: unit-doc`,
  `verification: gates` · **signals** — `[]` (`ceremony tier classify --paths …`)
- **Named high-risk item** — none — not a high-tier unit

## Future

none — nothing was deferred. The wrapped-`## Log` line and the `dimension-dropped`
leg's committed-tree read are recorded under Known pre-existing issues with
`does-not-affect`/`affects` verdicts, not as deferred rows of this unit.

## Triaged steps

> Verbatim from `bun packages/agentic-workflow/bin/agentic-workflow.mjs unit-route
> --triage 886-dimension-regression-refusal` after the doc was cut:

```
TRIAGE — 886-dimension-regression-refusal (fix)
Steps: plan, implement, tests, evidence, review, docs
Tiers: plan: cheap, implement: cheap, tests: strong, evidence: strong, review: strong, docs: cheap
Skipped: research: trivial scope, design: trivial scope, release: not a feature
Budget: strong
relay: bootstrap-needed — no packet at .agentic-workflow/relays/886-dimension-regression-refusal
relay-seam: ask (relay.seam; absent = ask) — the question stays open
relay-next: create .agentic-workflow/relays/886-dimension-regression-refusal/ (charter → docs/fix/886-dimension-regression-refusal/SPEC.md) · ASK the owner: relay legs, or inline `/execute-phase 886-dimension-regression-refusal P1` · STOP for the answer · on "relay" set `State: Active` in .agentic-workflow/relays/886-dimension-regression-refusal/status.md then dispatch_relay(packet: ".agentic-workflow/relays/886-dimension-regression-refusal", leg: "1") as the final action · legs: 6 = 5 phases + 1 coherence review
```

The lane runs inline (the owner's local apply workflow): no Relay packet is cut
for this unit and the `relay-next`/`relay-seam` addendum is not acted on — the
review step is the owner's external verification, and the deterministic readers
(`phase-lint`, `unit-lineage`, `scaffold-contract`, `roadmap-settle`,
`docs-generate --check`) still run over the document.

## Branch

`fix/886-dimension-regression-refusal`

## Depends on

none — independent.

## Regression scope

| Scenario | Verified by |
|---|---|
| A range touching no review surface answers `not-applicable` and never a pass | the suite case `a range touching no review surface is not-applicable, never a pass` (O7) |
| A range touching a review surface with no recorded run still refuses `missing-reverification-evidence` | the suite case `adding a dimension without the recorded run is refused` and the CLI case `the CLI refuses a pushed range that adds a dimension without the run` (O7) |
| A dropped dimension without a `D` line still refuses `dimension-dropped`, and a naming `D` line still clears it | the suite case `dropping a prior dimension is refused unless a D line names it` (O7) |
| A tree without the dimensions carrier still refuses `carrier-missing` and prints the absent carrier | the suite case `S7: an absent carrier is named instead of compared` (O7) |
| A committed evidence line still renders `evidence \| <path>` byte-identically and exits 0 | the CLI case `the CLI is clean once the unit records the re-verification run` (O6) |
| The CLI's argument contract is unchanged: `--root`, `--base`, `--remote` parse, an unknown argument exits 2, and no base is `not-applicable` | the suite cases `the CLI without a base is not-applicable, never a pass` plus the usage path (exit 2) |
| The push-range step still wires the gate as a `pushBase` step | `scripts/local-gate.test.mjs` (dispatched in the differential set) |
