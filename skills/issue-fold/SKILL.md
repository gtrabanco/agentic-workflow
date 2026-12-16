---
name: issue-fold
user-invocable: false
version: 5.1.0-canary.20261216.2
description: >
  Issue-reduction pass for this repository's forge (repo-internal, never
  distributed): reviews the open issues for combinables, duplicates and
  bugs that no longer reproduce — folds same-surface families into one
  umbrella issue, closes verified-fixed bugs, reports pending decisions.
  Triggers: "issue-fold", "reduce the issues", "combine the issues",
  "fold the backlog".
metadata:
  internal: true
---

# issue-fold — the forge's issue-reduction pass

**Repo-internal** (`metadata.internal: true`): invoked by reference in this
repository's sessions (read this file and follow it); this skill operates on
gtrabanco/agentic-workflow's own forge and is never offered to a target
project — a target project's issue policy belongs to its own charter, not to
this skill.

`gh` is the only forge surface. Read-only until Close/Fold/Re-verify steps;
those mutate the forge and the roadmap, so each names its writes.

## Turn contract

Load and verify the **canonical**
[Turn contract](../orchestration-envelope/references/TURN_CONTRACT.md) —
this skill declares the **read-only profile** by default; the Close/Fold
steps temporarily enable their own write box. Skill-specific additions:

```
✓ No manufacturing: this skill never creates scope — a fold re-scopes, it
  never merges two deliverables into one that neither issue asked for; the
  umbrella quotes each origin issue's acceptance criteria verbatim
✓ A closure is evidence-first: an issue closes only on a check run in this
  session (a command, its observed output), citing the tree state at head —
  "I could not reproduce" without the reproduction attempt is not evidence
✓ IR6 wording on every fold: the fold comment says why the origin issue's
  work moves (same design, same surface, sequenced slices) and states that
  nothing is dropped — each origin body stays the slice's spec
✓ The roadmap follows the forge in the same change: every status change on
  the forge lands its `docs/ROADMAP.md` row edit in the same session, and
  `runner docs-generate --check` answers PASS before the turn ends
```

## When to use

- The owner asks to review the open issues for reduction work.
- Before planning a wave: combining same-surface issues first cuts the
  session count the wave costs.
- A batch of triage verdicts just landed and the backlog needs the
  duplicate/no-longer-reproduces sweep.

## Step 0 — Read the forge (always first)

1. `gh issue list --state open --limit 200 --json number,title,labels,updatedAt --jq '...'` — the full open set with labels; per-issues bodies with comments into a `/tmp` scratch file (`mktemp -d`), never the repo tree.
2. `gh pr list --state open` — in-flight work; an open PR carrying an issue's work is that issue's live state, folded issues never shadow it.
3. `docs/ROADMAP.md` both tables — each open issue's row, its status (`idea`/`pending`/`planned`/`in-progress`), and its declared dependencies (the roadmap cell is one of the two places dependencies are declared; the forge native `blocked-by` is authoritative).
4. Print the found set compactly before judging anything.

## The four verdicts

Judge each open issue into exactly one verdict, evidence recorded per issue:

1. **In-progress / excluded** — the owner excluded it, a PR carries it, or its
   roadmap row reads `in-progress`. Never judged further this pass.
2. **Blocked** — a native `blocked-by` (or the prose `## Dependencies`
   section when no native relation exists) points at an open issue or a
   parked gate the tree cannot satisfy. Report it; nothing else to do.
3. **Fixed-on-tree** — the defect it reports does not reproduce at head:
   verify with the tree (the actual lines, the actual command), not from
   memory; on confirmation → Close step.
4. **Foldable** — another open issue shares its design, its schema surface
   and its landing order: not a duplicate (identical reports), a *family*
   (same surface, distinct mechanisms, declared relations between them).
   → Fold step.

A same-report duplicate (two issues describing one defect) is verdict 3's
sibling: close one as duplicate-of-the-other, keep the better report.

## Ruling a fold

Before creating an umbrella, check every condition; one failing → no fold:

- ✓ **Same surface, not same text**: the issues share the files/package they
  change and a landing order exists between them; a diff of their bodies
  shows distinct mechanisms and distinct acceptance criteria.
- ✓ **Relations declared**: they already reference each other (body,
  roadmap dependency cell, or a family comment). Inventing a relation to
  justify a fold is manufacturing scope.
- ✓ **Same tier**: `postponed`/`blocked` labels stay out; a parked issue
  nests inside the umbrella only as a slice the umbrella's out-of-scope
  section names explicitly.
- ✓ **Sizes sum honestly**: the combined slice count stays a size the
  executor tier can carry — if the union is L+ and the slices are
  independent, prefer a wave of separate issues over one giant.
- ✓ **Nothing handed off is lost**: each origin issue's ACs are quoted
  verbatim as the umbrella's slices; the umbrella records the landing
  order and the `→ Next:` route.

## Close step — fixed-on-tree

1. Verify the defect on the tree: the file, the line, the command that
   reproduces (or that no longer reproduces). Paste the observed output into
   the closing comment.
2. `gh issue close <n> --reason completed` with a dated comment naming the
   evidence (the file/line state at head, the command and its output).
3. If a fixes-table row exists (`docs/ROADMAP.md ## Fixes`), move its status
   to `done` and its note to closed-with-evidence, in the same session.

## Fold step — foldable family

1. Create the umbrella issue (`gh issue create --label feature`):
   - title: `feat(<area>): <family-name> fold — folds #a #b #c`;
   - body: the `## What` (why the fold exists), one section per slice with
     each origin issue's acceptance criteria **verbatim** (quote, never
     summarize), the landing order, an `## Out of scope` naming what stays
     out (parked dependants, sibling families), and the Surfaces block.
2. Close each origin issue `--reason "not planned"` with a fold comment:
   which umbrella (#n), the slice number it becomes, that its body/ACs are
   the slice's spec, and the IR6 statement (re-scoped, nothing dropped).
3. Roadmap in the same change: each origin row → `folded → <NNN> · #n` with
   a dependency cell naming the umbrella and its slice; add the umbrella's
   own row `defined · #n` with the family summary. `runner docs-generate
   --check` must answer PASS before the turn ends.

## Guardrails

Allowed: reading issues/PRs/roadmap; closing with evidence; creating one
umbrella per family; roadmap row edits through the same session as the forge
change (hand-edited rows never go through `rowUpsert` here because fold
status cells are not upsertable tokens — the hand edit is declared in the
commit and `docs-generate --check` backs it).

Forbidden: manufacturing a relation to enable a fold; folding across tiers
(`postponed`/`blocked` stay out); closing without a reproduction attempt;
silently editing an origin issue's body to fit the umbrella (quote it
instead); touching an issue named in-progress or owner-excluded; starting
implementation of any folded or closed issue.

## Relationship to other skills

- [`triage-issue`](../triage-issue/SKILL.md) — owns the per-issue verdict
  vocabulary this skill consumes (`fix-now`/`promote`/`postpone`);
  issue-fold never re-triages, it only re-groups.
- [`unit-lane`](../unit-lane/SKILL.md) — the lane the umbrellas route to;
  this skill creates no units, no worktrees, no PRs.
- [`aw-apply`](../aw-apply/SKILL.md) — the implementer; a fold's slices are
  applied through the lane or the local route, never inline here.

## Done when

- Every open issue carries exactly one verdict with its evidence, and the
  report names the four buckets (in-progress/excluded · blocked ·
  fixed-on-tree · foldable) with the actions taken per issue.
- Every fold's umbrella exists, every origin issue carries its fold comment,
  the roadmap rows agree, and `runner docs-generate --check` is PASS.
- Every closure cites the reproducing (or non-reproducing) command output
  from this session.
- The pending-decision list (folds the owner must approve,
  wave ordering, remaining URLs) is the report's closing section — the
  owner decides, this skill never starts a wave on its own.

→ Next: report the buckets + pending decisions — the owner orders the wave
  · /unit-lane --from-issue <NNN> → the owner ordered an umbrella's lane
  · /triage-issue <#a + #b + …> → unresolved no-label issues need their verdict first
