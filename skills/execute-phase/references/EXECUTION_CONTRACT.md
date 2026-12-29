## Review checkpoint triggers

The recommended, skippable checkpoint fires on **what accumulated since the
last checkpoint**, not on a step count — a step-counter cadence re-miscalibrates
whenever step size changes. After each step commit, check all three; recommend
the checkpoint (naming which trigger fired) the moment any one does:

1. **Layer boundary** — the step about to start declares a different `Layer:`
   (the phase-lint enum) than the step just committed. The just-closed layer is
   a coherent reviewable unit.
2. **Accumulation** — the unreviewed diff since the last-reviewed marker
   exceeds **> 400 changed lines (insertions + deletions) OR > 8 changed
   files**, measured with `git diff --stat <baseline>..HEAD`.
3. **Sensitivity** — the step just committed touches auth, payments,
   destructive migrations, secrets, or CI config → recommend an **immediate**
   checkpoint on closing it. This is a single-reviewer recommendation and does
   not change `review-change`'s own once-per-unit adversarial cadence — the two
   are independent mechanisms.

**Last-reviewed marker.** Home: the unit doc's Evidence section header line
`Last reviewed: <sha>`. Sole writer: `execute-phase` — stamped after a checkpoint
is taken (the next step records the sha the user confirmed was reviewed). If
absent (unit's first checkpoint), the baseline is
`git merge-base <default-branch> HEAD` — never treat a missing marker as a
blocker or crash condition.

## Allowed & forbidden (fixed lists — no interpretation)

**Allowed changes in a step:**
- The step's own tasks (from the unit doc's `Tasks` section)
- Tests for the behavior this step adds or alters
- A test the step's own task schedules for deletion, on the ground that task's
  evidence row cites — the authority, its three grounds and the row shape are
  `skills/unit-lane/references/TESTS.md` § Deletion authority's, and a deletion
  no scheduled task names is not allowed here
- The per-step doc updates listed in the step completion gate below
- The smallest refactor strictly required to land a task (state why in the commit)
- An `Autofix` or `Opportunistic Fix` that passes every box in the
  *Opportunistic finding policy* below

**Forbidden — never, even if it "would help":**
- Weakening, emptying or skipping a test so the step's gate passes, and deleting
  a test no scheduled task names (the allowed item above is a planned task, never
  a repair: a red suite is fixed by the code it judges)
- New abstractions beyond what the unit doc's Acceptance criteria name
- New dependencies not justified in the unit doc
- Public API / contract changes the unit doc doesn't name
- Architecture changes (layers, boundaries, patterns)
- Refactoring unrelated code
- Building future steps or features early
- Folding a discovered finding into the branch before it passes the
  *Opportunistic finding policy*
- Creating an issue that descopes an acceptance criterion without explicit user
  approval and a dated `## References` entry (see *Descope guard* below)
  — an issue may never be the first record of a descope

Something forbidden looks necessary → stop, record it in `decisions.md` or
`known-issues.md`, and surface it — never do it silently.

## Step completion gate

The step completion gate verifies that the step's acceptance criteria have
complete evidence in the unit's own carrier — the `## Evidence` table rows for a
legacy-shape unit, `## Log` `E` lines (command, exit, ≤2 lines of output) for a
re-cut one — that the unit doc is committed clean, and that the diff guard
(if applicable) passed. The mark's shape, ownership, and reuse rule are
declared in `LEDGERS.md` (§gate-ran@1).

An `E` line cited as AC evidence carries the record
`skills/verification-contract/SKILL.md` § discriminated-at orders: the grammar,
its states, the advisory cap and the malformed cases it refuses are that
owner's, cited here and never restated.

```
GATE-RAN | HEAD <40-hex sha> | <cmds> | exit <code>
```

- **Record**: whoever runs the gate records a mark at the head the gate
  actually ran (green or red). A red run (exit code ≠ 0) is recorded as
  evidence, not silence.
- **Produce**: the recorded run *is* the receipt's run — the step's verification
  gate is executed as `bunx -y @gtrabanco/agentic-workflow@$(awk -F'"' '/"version"/{print $4; exit}' "${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}/npm/node_modules/@gtrabanco/pi-agentic-workflow/package.json") gate-receipt run`, and the mark's `manifest <sha>`
  slot carries the receipt's `manifest.digest`. It is the step's **last
  signed-byte write**, after the step's final document edit and before the commit
  that closes the step; a step whose project declares no handshake gate runs its
  own gate command and records that absence instead. The rule and its six fields
  are `LEDGERS.md` §The producer (`gate-producer@1`).
- **Consume**: any skill may consume a green run only at the identical HEAD.
  A changed head ⇒ re-run the gate.
- **Recorder column-sets**: `execute-phase:gate-ran-marks` (executor steps)
  and `review-change:review-gate-ran-marks` (reviewer steps) are declared in
  the Evidence truth-class row's owner cell.

## Step completion gate — pass only if (every box, every step)

```
✓ Verification gate green — type-check + tests + build actually RUN (paste exit
  status), never assumed
✓ Every task of this step checked off in the unit doc's `Tasks` section, each
  mapped to an Evidence row (legacy shape) or an `E` log line (re-cut shape) —
  code path or test name
✓ Tests updated/added for every behavior this step changed
✓ Tests-first red run recorded (core/domain + orchestration steps, n/a for
  test-after UI/adapter steps) — the failing first run's command, exit status,
  and failing test names are in the unit doc's `Progress` log
✓ No TODO/FIXME/HACK markers left in the diff
✓ No duplicated logic (reuse the existing helper — cite it if one existed)
✓ No dead code introduced (unused imports, functions, unreachable branches)
✓ No hidden breaking change (changed public contracts diffed against their
  consumers)
✓ Architecture doc respected (dependency directions, layer boundaries)
✓ Architectural invariants preserved or backed by an explicit recorded decision
✓ The step's ACs have complete evidence in the unit's carrier — unit doc committed
  clean (one dated `YYYY-MM-DD HH:MM` Progress entry or `P` log line, all evidence
  current)
✓ Docs COMMITTED with the step — the unit doc carries all required sections of its
  own shape (Tasks + Evidence + Progress + References for legacy; Specs + Tasks +
  Findings + Log + References for re-cut); no orphan files remain
```

A step that cannot tick every box is **not done**: fix within the step's
scope, or record the blocker in the unit doc's `Progress` log, leave the
work uncommitted, and stop with a clear report. Never commit red; never tick
a box you didn't verify.

## Branch

| Mode | Format |
|------|--------|
| unit step | `feat/<NN-slug>` |
| fix unit | `fix/<issue-number>-<topic>` |

Read the SPEC's `Branch` field; create with `git switch -c <name>`. If absent/ambiguous, ask. Never commit, amend, or force-push on the project's **default branch**, and never force-push **any published history** at all — the ban is the guide's (`AGENTS.md` `IR2`), and it is not scoped to one branch name.

**Honor the project's declared Git workflow** (Workflow conventions — `branches`
or `worktrees`). Default and assumption everywhere: **`branches`** — one active
unit at a time, sequential, plain `git switch -c`; **never create a worktree**.
Only when the project explicitly declares `worktrees` may a unit get its own
checkout — and then one worktree per unit, removed after merge.

## Normalized Repository State

When present, consume frozen facts and decisions in
`docs/workflow/REPOSITORY_STATE.md`. Inspect directly only for an absent fact;
route contradictory evidence to `resolve-repository-state`. Documentation,
planned work, and inference never prove implementation. A present ledger whose
status is `draft`, `contradicted`, or `resolved` stops implementation and routes
to discovery or resolution first. If no ledger exists, inspect the repository
directly and record `n/a: no normalized repository state`; NRS is optional.
Unit doc evidence is the single source of truth for step completion — the
`## Evidence`/`## Progress log` sections of a legacy-shape doc, the `## Log` lines of
a re-cut one — never a separate ACCEPTANCE.md, progress.md, or TASKS.md.

## Architectural invariants

Before any edit, discover the optional project invariant document declared in
the documentation map (normally
`docs/architecture/ARCHITECTURAL_INVARIANTS.md`). If absent, record
`n/a: no project invariants declared` and continue. For every applicable rule,
cite its ID and repository evidence and classify the step as `preserves`,
`violates`, `introduces`, or `changes`. Use frozen NRS facts when present, but
the repository remains authoritative and conflicting evidence routes to the
resolver.

Only `preserves` may continue. A `violates`, `introduces`, or `changes` result
stops before edits and requires an explicit architectural decision through the
project's declared authority. A decision record alone is not sufficient: the
declared authority must apply the decision to the invariant document, and the
resulting rule must be re-evaluated and evidenced as `preserves` before the
phase can resume. The executor does not edit the invariant document itself.
Do not alter the unit doc or tests to make the step pass, and do not convert
the decision into step work. Return exactly:

```
ARCHITECTURAL INVARIANT GATE — <NN-slug> <P<k>> BLOCKED
Invariant: <ID> — <violates|introduces|changes>
Evidence: <repository path:line or command result>
Decision required: <project-declared architectural authority>

→ Next: <decision path> — record the explicit architectural decision, then re-run this step
  · evidence conflict → /resolve-repository-state — reconcile the frozen fact first
  · no invariant document → record n/a and continue only when no other rule applies
```

## Claim-evidence loop (S5 — before post-step)

Before running post-step, verify every claim the step's repair introduces. This
is the repairer-owned verification that prevents the unit 79 F50-class failure
(closed gate-green with an unreproduced figure "170" without re-deriving via
`git diff --numstat`).

1. **Claim ledger.** Enumerate every claim: each new figure, cross-reference,
   "X is now Y"; in code: each behavior the step declares.
2. **Mandatory reproduction.** Re-derive the figure with the command, resolve
   the reference with grep, reproduce the behavior. Paste command + observed
   output into the claim table — never type the expected result by hand.
3. **Loop until green.** red → repair → re-run, *inside the same turn*, until
   every claim verifies.
4. **Admission rule.** If no command can verify the sentence, it is not a
   claim, it is an opinion, and it does not get written.

Output:

```
| claim | command | output | status |
|---|---|---|---|
| <claim> | `<command>` | `<observed output>` | ✓ |
```

The row shape is published grammar (`evidence-row@1` in
`@gtrabanco/agentic-workflow-schema`), so a row missing its command, its
observed output or a ✓/✗ verdict is a shape violation rather than a style nit.

**Bounded checkpoint (S13/S14).** The claim-evidence loop is only paid if it is
cheap: `bunx -y @gtrabanco/agentic-workflow@$(awk -F'"' '/"version"/{print $4; exit}' "${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}/npm/node_modules/@gtrabanco/pi-agentic-workflow/package.json") test-route --check <changed path>` names the minimal
suite a path needs, so an intermediate verification costs seconds instead of the
full gate. An unmatched path answers `route: full-suite` — never fewer tests —
and the full gate stays what the merge gate and CI run.
