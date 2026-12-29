# Risk tiers — ceremony proportional to risk

> Owner of the `risk-tier-verdict@1` grammar and of the per-tier ceremony table.
> The roadmap row is the issue's canonical link.
> Every other file cites this one; nothing restates the table.

The tier is **computed, never chosen**. `bunx -y @gtrabanco/agentic-workflow@$(awk -F'"' '/"version"/{print $4; exit}' "${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}/npm/node_modules/@gtrabanco/pi-agentic-workflow/package.json") ceremony tier classify` — the
classifier the crate ships — reads repo evidence — the changed
paths, their contents, and nothing else — and emits one of the published tiers.
No skill, phase or model may decide a tier, and no input accepts one: the tier
arrives as a verdict to read.

```text
risk-tier-verdict@1
field | shape | what it holds
tier | passive | standard | high | the ceremony the change owes (machine: `RISK_TIER_KINDS`)
reason | <one sentence> | why the classifier answered what it answered
reason_kind | no-executable-effect | comment-only | executable-content | named-high-risk | empty-change | the closed reason (machine: `RISK_TIER_REASONS`)
signals | auth | security | destructive | ci | publish | content | the *named* item that raised `high` (machine: `RISK_TIER_SIGNAL_KINDS`)
task_size | {understood, contained_risk, resumable_from_diff, ceremony, verification} | the Task Size the verdict implies
size_tier | prose | small | large | the change's size, a **different fact** from the tier (machine: `SIZE_TIER_KINDS`)
changed_paths | <n> | how many paths the verdict saw — reported, never read as a reason
```

## Task Size

**Task Size = Understood + Contained risk + Resumable-from-diff** (the "resume
test"). **File counts never decide**: four hundred prose files are `passive`, one
auth file is `high`. The count is *reported* by the classifier and *read* by
nobody.

| Signal | `passive` | `standard` | `high` |
|---|---|---|---|
| Understood | yes — a prose change has one reading | yes | yes, once a high-risk item is named |
| Contained risk | contained | contained | named: the `signals[]` entry *is* the containment statement |
| Resumable-from-diff | yes | yes | yes |

Ambiguity fails closed **upward**: an empty scope, an unknown path class or a
mixed change never falls to `passive`. A change the classifier cannot prove inert
pays the ceremony that proves it.

## Two callers, two scopes (and when their answers may differ)

The classifier is a **pure function of `path → contents`**: no git, no branch, no
history, no clock. Two different directories whose files carry the same relative
paths and the same bytes classify **identically** — a scratch copy is not a
special case. *Where* the tree lives never changes the verdict.

What changes it is **which paths you hand it**, and there are two callers:

| Caller | Scope it classifies |
|---|---|
| `workflow-status` (the sensor) | the branch's whole change: `git diff --name-only` against the merge base, plus every uncommitted path |
| `ceremony tier classify --paths a,b` | exactly the paths passed |
| `ceremony tier classify --unit <slug>` | that unit's own folder (`docs/<kind>/<slug>/`) plus the two shared carriers it settles (`docs/ROADMAP.md`, the generated units projection) — a sibling unit's change on the same branch never enters the verdict |

So the two answers **agree whenever the scopes agree**, and may diverge when they
do not: a long-lived branch with commits from earlier sessions classifies wider
through the sensor than through a `--paths` call naming only today's files. That
is a scope difference, never a content difference — the same scope always yields
the same tier, byte for byte.

A caller that wants the sensor's answer passes the sensor's scope; a caller that
wants "what am I about to touch" passes `--paths`. Neither may report the other's
answer as its own.

Both callers pass the same **repo-rooted resolver**, so a relative import is
followed identically on either route — the resolver is what keeps the two answers
byte-identical for one scope. A caller that supplies none analyses the change
set's own files only and never guesses a capability.

## The three tiers (and the one size modulation)

Three tiers decide what the work owes; a fourth row modulates the `standard`
tier when the change is also `size_tier: small` (the row states its own limit).

| Tier | What it owes | Verification |
|---|---|---|
| `passive` | inline work, **no unit doc ceremony**: no unit folder, no phases, no evidence table, no review pass | structural readback (below) |
| `standard` | the current unit-doc ceremony: the unit doc with its `## Tasks` phases, `## Log` evidence lines, and the declared gates | the project's gates; closeout is receipt-only on the machine gate (`bunx -y @gtrabanco/agentic-workflow@$(awk -F'"' '/"version"/{print $4; exit}' "${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}/npm/node_modules/@gtrabanco/pi-agentic-workflow/package.json") audit-pr-gate evaluate` over the `review-change:pass` receipt + the `gate-receipt@1`) |
| `size_tier:small` | a **modulation of `standard`**, never a tier of its own: a **compressed one-doc lane** — investigate, design and plan fold into one short unit doc (objective, ACs, tasks; no separate research/design artifact), then implement + log, **one fused review run** — on a model distinct from the implementer's (`ORCHESTRATE.md`'s floor), and **no `audit-pr` session** | the same gates the `standard` tier owes, condensed into the one doc; the fused review's receipt is the durable review record |
| `high` | the unit-doc ceremony **plus** a named high-risk item in the unit doc's `Impact`/`Non-goals` half, and the full review pass | `/review-change`, then `/audit-pr` before merge |

**The `size_tier:small` row modulates, never replaces.**
`size_tier` is a different fact from the risk tier (the verdict block above), so
the row only modulates the `standard` lane the tier already chose; a unit that
classifies `prose`, `passive` or `high` keeps its own ceremony. The `high`
licence never yields to the size licence: a `high` signal on the same paths
keeps the full ceremony with no extra decision (AC5), and a compressed lane that
outgrows `small` **re-routes to the full ceremony by the existing fail-closed
rule** — the **diff-size guard**, **path-protection** and the **scope guard**
stay as the expanders, so the lane may grow into the standard ceremony and never
the other way. The modulation is the charter's to adopt, never a silent change
to an install that never declared it (the `ceremony-profile@1` slot).

**The closeout is tier-gated.** The `audit-pr` **session** runs
for the `high` tier only: its ordered terminal stage (`/review-change`, then
`/audit-pr`) is unchanged. A `standard`-tier PR merges with **zero audit-pr
sessions** — the machine gate's own verdict is the terminal evidence, with the
`review-change:pass` receipt and the gate receipt as the pair (no new receipt
family). `/audit-pr` stays the `standard` owner's **optional escalation**, never a
required session on small diffs; the machine gate's strictness, commands, exit
codes and freshness rules are unchanged.

`high` is never bare: the verdict carries at least one `signals[]` entry, and the
unit doc repeats it verbatim. A `high` with no named item is a classifier bug, not
a tier.

## What makes a change destructive (capability, not spelling)

`destructive` is the one signal that is not path-shaped, and it is decided by
what a file **can do**, never by a list of operation names:
the classifier's capability pass reads the imports a file declares and the effects they
enable — per language family (`js`, `py`, `sh`), resolved through a catalogue
keyed by provider (`node:fs/promises` *can* remove entries), with a relative
import followed one module deep — and the classifier asks it. A removal is caught
by its capability, so an unlisted spelling, an alias, a namespace member, a
destructured `require`, a language the table never had, or a helper one module
away all raise the signal. A guarded scratch cleanup (`recursive` **and** `force`)
is hygiene, not a removal; a script that embeds a shell command or a SQL statement
is a destructive surface whatever its own language. The catalogue is that rule's
one home: this file names no operation.

## The passive carrier

A passive unit records its readback in `docs/passive/<id>.md`: a file, not a unit
doc — no phases, no evidence table, no review pass. It carries exactly five
fields and nothing else:

```text
passive-record@1
id | `<YYYY-MM-DD>-<slug>` | the passive unit's stable id
tier | passive | the verdict as the classifier emitted it
paths | <comma-separated repo-relative paths> | the readback's own scope
readback | <what was read and what it showed> | the structural readback: every changed file read and classified
gate | `<command>` · exit <code> | the deterministic gate that ran beside it
```

The readback is *structural*: every changed path is read and classified against
the classifier's own table, and the sentence says what it showed. A passive unit
that turns out to touch executable content is not passive — it is routed to the
standard ceremony, never patched into passivity.

The record's **only writer** is `ceremony passive add`:
never `echo`, `sed -i` or a hand edit. The id is the file name, so a second `add`
on a taken id is a ceremonial block (exit 2) and two passive units cannot collide;
`add` records the tier the classifier computed for the record's own `--paths`, and
refuses a scope it does not call `passive` (exit 2, `route: standard-ceremony`)
rather than recording a false claim. `passive read --id <id>` answers one record
and `passive list` enumerates them, both as JSON on stdout.

## Review cadence — when review arrives during execution

The tier owns how deep review goes (the table above); the `review_due` verdict owns
when it arrives. At every task boundary `execute-phase` computes the verdict from
the unit's own state — `ceremony review due <unit>` — and acts on what it
answers:

- **Task-boundary parity.** A boundary triggers the computation and nothing else:
  review starts only when the verdict is `due` or the user explicitly asks. A task
  boundary alone neither starts a review nor advances a reviewed boundary.
- **Slice review is the `high` tier's cadence.** The verdict
  couples to the tier: a `high`-tier unit reviews each pending slice at its
  boundary (`escalation_line`); a `standard`-tier unit runs **one** review, at
  close, over the union diff — a boundary answers `not_due` with no ground. A
  mid-lane high-risk signal re-raises the cadence (`## Rerank`), never lowers
  it back. The standard tier's one review is the whole branch against its base,
  never a single slice.
- **Degradation is never a review.** When the assessment input is unavailable or
  fails to resolve, the verdict answers `not_due` with a named unavailability
  receipt: no review starts, the receipt is recorded in the unit's Evidence, and
  nothing is inferred into `due` and no tier is lowered.
- **Depth does not move.** The verdict schedules when review happens, never how
  deep it goes — the review pack stays whatever the tier's ceremony declares.
  The sensor reads the same verdict as `detail.review_due` (owner:
  `skills/workflow-status/references/SENSOR_CORE.md` step 8c).

## Where the tier is read

| Consumer | Reads | Never |
|---|---|---|
| `unit-lane` triage | the verdict, to route the unit (`passive` → the carrier, otherwise the unit doc) | re-derives or overrides it |
| `execute-phase` | `task_size.ceremony` + `task_size.verification` for the work it is executing | lets a phase lower its own tier |
| `workflow-status` | the classifier's verdict for the branch in scope, as `detail.risk_tier` | computes a tier of its own |
| `execute-phase` on a `standard` unit | `detail.size_tier`: `small` selects the compressed row of the table above | lets the size licence lower a `high` signal or escape the expanders |
| any driver | the ceremony CLI's JSON | accepts a tier from a prompt |
