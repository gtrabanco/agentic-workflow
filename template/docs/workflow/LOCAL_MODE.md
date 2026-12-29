# The minimal mode — a small change without the workflow's substrate

> The fast path: a one-file fix, a docs repair, an evidenced small change. It
> needs no unit document, no roadmap row and no lane. What it does need is a
> reader who did not write the diff.

The full workflow earns its cost on a unit — something that wants a spec,
phases, acceptance criteria and a review pack. A change that fits in one head
does not, and bootstrapping the scaffold to land it makes the ceremony the cost
centre instead of the change. This page is the minimal route, and it is
deliberately small: two shapes, one gate, one verifier.

## When this is the right tool

Use it for a change whose blast radius you can state in one sentence:

- a documentation fix — a wrong path, a stale sentence, a broken link;
- a wording or formatting repair in a guide the project already ships;
- a small fix with an evidenced defect — you have the reproducer;
- a test that pins a behaviour nobody pinned.

Do not use it to introduce a subsystem, a public surface, a schema field, a
configuration key or a cross-cutting rule. Those need a plan someone can review
before the code exists — that is what the workflow's lane is for, and the two
routes are not stages of each other.

## The apply shape

The shape the `aw-apply` prompt carries. Run it in order; the order is the
contract, not a suggestion. Every workflow command it names is reached through
the resolved universal CLI — resolve once per session (`<cli> bunx -y @gtrabanco/agentic-workflow@$(awk -F'"' '/"version"/{print $4; exit}' "${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}/npm/node_modules/@gtrabanco/pi-agentic-workflow/package.json") runner resolve`
with the project's own pinned form), run every command at the answered form,
re-resolve when the pin, the shell or the override changes.

1. **Resolve the intent from the state first.** Read what the repository already
   says before you act — the unit folder, the issue, the last verdict — and name
   which of four answers you have: `proceed` (the state supports the intent),
   `empty` (there is nothing matching to do — record the search and stop),
   `ambiguous` (two continuations are possible: ask one question), `mismatch`
   (the state contradicts the intent: report it with evidence). Never guess
   between them.
2. **Quote the intent verbatim.** Number the asks `S1..Sn` in the requester's
   own words — exact strings, error messages, examples. Never paraphrase, never
   add a requirement nobody asked for, and mark an assumption as an assumption.
   Every later decision cites its `S#`.
3. **Make the failure red first.** If the change repairs something known, its
   reproducer becomes a failing check before any code is written; the change is
   done when it passes. A change that repairs nothing known says so and adds no
   reproducer — nothing is padded in.
4. **Validate a new mechanic on a scratch copy.** A new grammar, lint, script or
   template is exercised on a throwaway copy — a temp directory outside the
   repository — before the real tree changes. Scratch is removed afterwards.
5. **Freeze a small ledger.** Even here: what the change owes, what proves it,
   and what it must not break. Three lines in the issue or a scratch note is
   enough — the point is that a reader can check each claim, not that the ledger
   has a format.
6. **Implement in one slice, test-first.** A red test per requested rule, then
   the code. For a file the change touches that has an existing check, prove the
   old behaviour still holds. Commit in one work unit with tests and docs beside
   the behaviour.
7. **Ship the documentation and the state with it.** The README the change
   invalidates, the index row, the changelog note — same change, never a
   follow-up. A generated surface is written by its generator, never by hand;
   an index row is written by its writer with the guards it carries, never by
   hand, and a state change no writer owns is routed to the owner, not
   hand-deleted.
8. **Hand off; do not self-approve.** Run the project's gate in the foreground,
   then stop and present the diff, the ledger state, and every failed, skipped or
   pending check. A passing suite is not a verdict: the owner — or any reader
   who did not write the diff — is the external verifier.

Keep the corrections bounded too: after the review, one batch fixing every
reported blocker, one recheck limited to those blockers, a second pass only if
the same blocker still fails — then a decision request naming the open blockers.
A new finding never earns another cycle; it goes to the owner.

## The review shape

The shape the `aw-review` prompt carries: **read-only by mechanics** — no
commit, no push, no branch, no forge mutation, no file edit. It produces one
verdict from six products:

- **Blockers versus the baseline.** A blocker is a defect the change caused: it
  reproduces with realistic input at the head and did not reproduce at the base.
  Prove the base side on a copy, never by assertion.
- **Advisories.** A defect already present at base, or an out-of-domain input, is
  an advisory. Report it; never count it as a blocker — and only a new finding is
  recounted here.
- **The already-recorded filter.** A defect the record already owns — a prior
  receipt, the fix index, known issues, the timeout allowlist, or the issues
  those records name — is counted once on the receipt's `Known:` line with its
  pointer and blocks nothing; it becomes a blocker only when this change
  worsened it, and then only the delta is the blocker.
- **The ceremony scope.** The verdict judges the mode's own contract (the
  verbatim specs, the frozen ledger, their checks, the declared commands, the
  base-vs-head diff, the sweep, the spot check) plus the delivery surfaces the
  apply shape promises. It never demands what only the workflow's full lane
  produces or what only the owner decides, and a sibling page that is merely
  silent is not a finding.
- **The sibling sweep.** Grep every mention of what the change removed or
  rewrote. A surviving mention that asserts the old truth is a blocker — the fix
  landed in one surface and its siblings kept lying.
- **The spot check.** Re-run one reported verification command end to end and
  compare it with what was reported. A disagreement invalidates the report. A
  count or enumeration the prose records is validated by the claim it carries,
  never recomputed with another denominator.

Then the receipt, dated and kept beside the change, so a later run is a delta
verdict instead of a full one:

```text
EXTERNAL VERIFY — base: <sha> · head: <sha>
Blockers: <n> — file:line, reproducer, base-vs-head evidence
Advisories: <n> — file:line, why advisory (new findings only)
Known: <n> — file:line → the pointer that already owns it
Sibling sweep: <clean | list>
Completeness: <S#s resolved | open ids>
Spot check: <command> → <match | mismatch>
Verdict: VERIFIED | NEEDS-DECISION (<open blockers>)
```

## The gate is the project's own

This page adds no gate and relaxes none. The commands a project declares in its
own guide — its tests, its lint, its build — are the verification, and the
minimal mode runs exactly those. When a project has no gate yet, declaring one is
a bigger change than any fix this page covers: do that first, in the workflow's
own lane.

## Installing the two commands

If the workflow's host package is installed, both commands already exist — they
ship as prompt templates. Otherwise copy the two Markdown files
(`aw-apply`, `aw-review`) into your host's prompt directory: a prompt
template is text the host expands into the conversation, so there is nothing to
build and nothing to install.

Either way the text is the contract, so treat a local edit as a fork: if the
project needs a different rule, write it where the project's guide owns its own
rules, not inside a copy that will drift from its source.

## What this is not

- **It is not the lane.** No spec, no phases, no unit document, no review pack.
  A change that needs any of those needs the lane, and trying to grow the minimal
  mode into it produces the worst of both: ceremony without the evidence.
- **It is not a smaller review.** The verifier is independent, the gate is real,
  and the verdict names what it could not check.
- **It is not authority.** Merging, removing a hold label, rewriting published
  history and pushing to the default branch belong to the owner — in every route,
  always.
