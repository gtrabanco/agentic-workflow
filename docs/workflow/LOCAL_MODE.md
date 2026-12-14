# The minimal mode — `/aw-apply` and `/aw-review`

> The light authoring route: apply a change directly and have it verified by a
> reader that did not write it. It exists because a workflow that judges its own
> surgery pays for the loop instead of the change.

## Why it exists

The lane is built for a unit whose substrate it must create: a spec with
requirements, phases, evidence, cross-cutting wiring, a scaffold write. Most
changes to this repository are not that shape. They are one file, one wording,
one evidenced repair — and running them through the lane's review→fold ladder
makes the ceremony the cost centre rather than the change.

The failure that produced this mode is recorded, not hypothetical: unit fix-258
burned twelve review→fold cycles judging a diff its own session had written.
The measurement that kept it: a combined fix cost 0.57M tokens in one session
through this mode against 7.1M across sixteen sessions through the lane (the
owner's measurement, issue #890 — reported, not re-measured here).

The mode is **not** a smaller lane and not a bypass. It is a different answer to
a different question: *who verifies this change?* In the lane, the workflow's
review pack does. Here, a reader that did not write the diff does — a fresh
session, another person, or the same person after a context reset — and the
deterministic gate still runs in both.

## The two commands

They ship as prompt templates with the pi package (`pi.prompts`), so
`pi install npm:@gtrabanco/pi-agentic-workflow` gives any session both. The
bytes are `packages/pi-agentic-workflow/prompts/aw-apply.md` and
`…/aw-review.md`; a host without the package copies those two files into
its own prompt directory — a prompt template is Markdown the host expands, so
there is nothing to build.

Both commands reach every workflow command through the **resolved universal
CLI** (owner: [`skills/runner-contract/references/RUNNER.md`](../skills/runner-contract/references/RUNNER.md)):
bootstrap once per session with `bunx
@gtrabanco/agentic-workflow@canary runner resolve --json`, read the launcher
and the exact pin from the answer's `argv`, and run every later command at
that answered form — re-resolving when the pin, the shell or the override
changes. Neither command spells a version, `latest`, or the scope-less bare
name; a refusal names its own repair.

### `/aw-apply` — apply the change

The contract, in the order the template states it:

| Step | What it orders |
|---|---|
| 0 | Resolve the intent from the state before acting, and answer one of four ways: `proceed`, `empty`, `ambiguous`, `mismatch` |
| 1 | Number the request `S1..Sn` and quote it verbatim — never a paraphrase |
| 2 | Extract the frozen-failure corpus first: every known failure's reproducer becomes a failing check before anything is implemented; a change that repairs no known failure answers `empty`, and nothing is padded in |
| 3 | Validate a new mechanic on a throwaway copy before the real tree, and remove the scratch after |
| 4 | Work inline: this route never runs the workflow's review machinery on the change it is applying; the deterministic gate always runs |
| 5 | Freeze the planning ledgers — obligations, planning evidence, acceptance criteria — before the first line of code, and paste the **computed risk tier** (`ceremony tier classify --paths …`) into the unit doc |
| 6 | Implement test-first and differentially, in slices; a claim carried from model memory is `inferred` until it is checked against the version the project pins |
| 7 | Ship the documentation and the state in the same change, through the writers that own them: roadmap rows only via `ceremony roadmap row-upsert`/`fixrow` with the CAS expectation, the key-cell rule and the composed `done · [#N](url)` settle cell, and a row removal only via `ceremony roadmap row-remove` (keyed like the upserts, CAS-guarded); the journal through `journal write` (corrections via `--supersedes`); `unit-doc validate` after every consumed-ledger write; the renderer for projections — never a hand edit or a hand deletion |
| 8 | Close the ledger, run the declared validators in the foreground, then stop and hand the diff to the external verifier |
| 9 | Bound the corrections: one batch, one blockers-only recheck, a second pass only if the same blocker persists, then `Needs your decision` |

Two rules in it are load-bearing and easy to lose when the text is copied:

- **The live-tree guard.** Code the change introduces — a command, a hook, an
  emitter, anything with a side effect — is never executed against the live
  repository or a shared worktree before it is verified; mutating paths run in
  `mktemp -d` scratch. An accidental side effect is disclosed and cleaned, never
  hidden.
- **No self-approval.** A checkbox or a passing suite grants nothing. The route
  ends with a diff, a ledger state and an honest list of failed, skipped or
  pending checks, and the verifier decides.

### `/aw-review` — the external verdict

Strictly read-only by mechanics: no commit, no push, no branch, no forge
mutation, no file edit. It produces one verdict from six products:

1. **Blockers versus the baseline.** A blocker is a change-caused defect that
   reproduces with realistic input and **did not** reproduce at the base commit
   — proved by materializing the base revision in scratch when needed, never
   asserted.
2. **Advisories.** A defect already present at base, or an out-of-domain input,
   is an advisory. It is reported, never as a blocker — and only a **new**
   finding is recounted here.
3. **The already-recorded filter.** A defect the record already owns — a prior
   receipt, the fix index, `known-issues.md`, the timeout allowlist, or the
   forge issues those records name — is counted once on the receipt's `Known:`
   line with its pointer and blocks nothing; it becomes a blocker only when
   this change worsened it, and then only the delta is the blocker.
4. **The ceremony scope.** The verdict judges the mode's own contract (the
   verbatim specs, the frozen ledgers, their validators, the declared commands,
   the base-vs-head diff, the sweep, the spot check) plus the delivery surfaces
   the apply shape promises. It never demands what only the lane produces or
   what only the owner decides — the review pack, adversarial runs, phase-lint
   over untouched docs, the roadmap row's lifecycle, the changeset train — and
   a sibling page that is merely silent is not a finding.
5. **The sibling sweep.** Every mention of what the change removed or rewrote —
   comments, prose, declared validators, sibling sections — is grepped; a
   surviving mention that asserts the old truth is a blocker.
6. **The spot check.** One reported verification command is re-run end to end and
   compared with the reported output; a disagreement invalidates everything
   reported. A count or enumeration the prose records is validated by the claim
   it carries, never recomputed with another denominator — a number measured
   over a different input set is a note, not a finding, when the claim itself
   reproduces.

Then the receipt, dated and verbatim, appended to the unit's evidence carrier so
the next run is a delta verdict instead of a full one:

```text
EXTERNAL VERIFY — base: <sha> · head: <sha>
Blockers: <n> — each: file:line, reproducer, base-vs-head evidence
Advisories: <n> — each: file:line, why advisory (new findings only)
Known: <n> — each: file:line → the pointer that already owns it
Sibling sweep: <clean | list>
Completeness: <S#s resolved | open ids>
Spot check: <command> → <match | mismatch>
Verdict: VERIFIED | NEEDS-DECISION (<open blockers>)
```

A prompt template that is shipped is also a prompt template that can drift, so
the package pins what matters about it: both files are read by the host's own
frontmatter path, the manifest declares them, and each keeps the halves the
issue names as its source (the ledger freeze and the correction bounds; the
read-only limits and the receipt).

## When it is the right tool

| Use the minimal mode | Use the lane |
|---|---|
| One file, one wording, one evidenced repair | A unit that needs a spec, phases or acceptance criteria it does not have yet |
| A change whose blast radius fits in one head | Cross-cutting wiring — a new command family, a schema field, a package surface |
| A correction batch on a reviewed diff | A scaffold write into a target project |
| Prose that a reader can check by reading | Anything whose verification is a matrix rather than an argument |

The choice is about verification cost, not about size labels: if the honest
answer to "who can check this?" is one reader with the gate, the minimal mode is
cheaper and no less strict.

## What it does not do

- It does not relax a gate. The project's deterministic gate is the same one the
  lane runs, and the review's verdict is not a substitute for it.
- It does not move authority. Merge, the removal of `human-revision-needed`
  (law `IR5`), published history (law `IR2`) and pushes to the default branch
  stay with the owner; the laws are owned by [`AGENTS.md`](../../AGENTS.md) and
  the label's semantics by
  [`skills/triage-issue/references/LABELS.md`](../../skills/triage-issue/references/LABELS.md).
- It does not create a second ledger. The planning ledgers it freezes are the
  ones the unit-doc contract already defines; their row shapes are owned by
  [`skills/pre-execution-review/references/LEDGERS.md`](../../skills/pre-execution-review/references/LEDGERS.md)
  and their template by the project's fix template.
- It does not write a stub for the review. A verdict needs the base revision, the
  evidence and a rule that a blocker must reproduce at the head and not at the
  base — a reader who cannot bind those answers `mismatch` and stops.

## Using it in another project

A project that uses this workflow inherits the same two commands. A project that
does not — or that should not bootstrap the full substrate for a one-file fix —
uses the shape the template documents in
[the scaffold's fast path](../../template/docs/workflow/LOCAL_MODE.md): the
intent ledger, the project's own gates, and the owner as the external verifier.
That page is the copying surface; this one is the reference.

## Related

- [`REVIEW_AND_CLASSIFY.md`](REVIEW_AND_CLASSIFY.md) — the full review pack the
  lane's `review-change` composes, for a change that needs more than a reader.
- [`LIFECYCLE.md`](LIFECYCLE.md) — the entries (`/draft`, `/flow`, `/unit-lane`)
  and what the driver does next.
- [`WORKTREES.md`](WORKTREES.md) — where a change lives while it is being made.
