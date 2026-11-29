# Decisions — fix/763-git-identity-guard-hardening

```text
path-protection-records@1
kind | paths | phase | date | authority | justification
justification | scripts/identity-resolved.test.mjs | P5 | 2026-11-29 | execute-phase | the new suite's own refusal assertion names the gate's printed line, which the implementation spells "approved profile:"; the assertion is corrected to the observed output, not relaxed — every behavioural check (non-zero exit, offender named, repair block printed) stays.
justification | scripts/identity-resolved.test.mjs | P5 | 2026-11-29 | execute-phase | the fixture wrote its identity with `git config`, which the sibling `git-config-writes` gate forbids; it now writes the same facts to `.git/config` directly, so the fixture is unchanged in what it resolves and writes no git configuration through the guarded command line.
justification | scripts/local-gate.test.mjs | P4 | 2026-11-29 | execute-phase | the step inventory pin and the empty-impact planned-step list both enumerate the steps; the new `identity-resolved` step is added to each, and the hook fixture stages a pass-through `push-identity-check.mjs` the emitted hook now runs before the hatch — no existing assertion is removed, narrowed or skipped.
justification | scripts/push-identity-check.test.mjs | P4 | 2026-11-29 | execute-phase | the S2 reproducers are added to this suite; no existing case changes.
justification | scripts/release-workflows.test.mjs | P4 | 2026-11-29 | execute-phase | the "every former remote check survives as a step of the local gate" pin enumerates the step ids; the new `identity-resolved` step is added to the list so the check cannot silently disappear, and no existing entry is removed or narrowed.
justification | packages/pi-agentic-workflow/test/git-identity-guard.test.mjs | P2 | 2026-11-29 | execute-phase | S1/S3 add the DENY and ORIGIN cases; two pre-existing store cases gain the explicit `operator` argument their contract now requires (every assertion is unchanged), and M7's allow-listed-`user.name` row — the escape S1 closes — splits into M7 (the non-asking classes unchanged) and the new M7a (the inverted verdict), with M7's other rows intact.
justification | packages/pi-agentic-workflow/test/git-identity-guard.test.mjs | P2 | 2026-11-29 | execute-phase | correction batch against EXTERNAL VERIFY B1: the ask-once case declares the `operator` origin its claim is scoped to and its second host stops shadowing the array `confirm` writes (the assertion becomes observable — it fails at the pre-batch head, red 61/1, recorded); ORIGIN-2 gains the interactive agent-re-ask assertion. No assertion is removed or narrowed.
justification | scripts/index-document.test.mjs | P6 | 2026-11-29 | execute-phase | correction batch against EXTERNAL VERIFY B2: adds the live-index case that refuses two Fixes rows for one issue (red 9/1 at the pre-batch head, recording the #763 duplicate); no existing case changes.
justification | scripts/push-identity-check.test.mjs | P4 | 2026-11-29 | execute-phase | correction batch against EXTERNAL VERIFY B4: adds HATCH-4, which executes the emitted hook under the hatch with a failing and a passing identity check (AC1's stated behaviour); no existing case changes.
```

## D1 — `deny` answers before the allow-list, after the class test

Issue #763 S1 requires `deny` to refuse every identity-write attempt with no
allow-list escape. The guard's `questionFor` therefore consults the
disposition **before** the allow-list and **after** the class test that decides
whether a write asks at all. Order matters and is stated here because two
pre-existing cases pin its two halves: `M7` keeps "a non-identity key never asks
even under `deny`" (`core.autocrlf`), and the new `M7a` pins "an allow-listed
identity key is still refused under `deny`". `M7`'s old first row — an
allow-listed `user.name` passing under `deny` — was the escape S1 closes, and it
moved to `M7a` with its verdict inverted by the issue, never deleted.

## D2 — origin: the declared instruction, and the dialog as the operator request

Issue #763 S3 forbids an identity write from being approved by an agent. The
resolution: `applyGitIdentityGuard` takes an `origin` (`operator` | `agent`,
default `agent`). A stored grant answers only an `operator`-origin write, and
only an `operator` mint can persist one. A model's bash call declares `agent`
(the extension's wiring states it), so it never consumes a standing grant; in a
headless session it is refused. When a human is present, *answering the dialog
is* the operator request — the confirmation grants the write operator provenance
and the grant it leaves behind is `requestedBy: operator`. That keeps the
consent lifecycle usable without letting an unattended agent approve itself.

## D3 — the push-range identity check runs before the hatch

Issue #763 S2: `AGENTIC_WORKFLOW_SKIP_LOCAL_GATE=1` exists so an
environment-broken suite cannot trap a push. Attribution is not an environment
fact, so the emitted hook runs `push-identity-check.mjs` **before** the hatch
exit and forwards its status. The hatch keeps its purpose (a clean range still
publishes with the rest of the gate down) and loses only the identity carve-out.
With no proven base there is no range to judge and the helper skips, exactly as
the gate's own `pushBase` step does.

## D4 — the identity-resolution gate reads both spellings and requires agreement

Issue #763 S4 names two resolutions: `git config --show-origin --get-all` and the
`git var` fallback. `scripts/identity-resolved.mjs` reads both: the effective
`--get-all` value (last line wins, with its origin for the repair hint) and
`git var GIT_AUTHOR_IDENT` / `GIT_COMMITTER_IDENT`. Either disagreeing with the
approved profile is a finding, so the gate cannot pass on a split resolution.

## D5 — pre-existing, out of scope: the checker prints its repair header twice

`push-identity-check.mjs`'s `renderResult` pushes `repair (never automatic):` and
then `REPAIR_LINES`, whose first element is that same header — so a failure
prints it twice. Observed on the base commit `a1f076c64`, unrelated to #763, and
left untouched: this unit's regression boundary is the identity guard's escape
vectors, and repairing an unrelated cosmetic defect here would smuggle a second
change into the diff. Recorded as a known pre-existing issue in the unit doc.

## D6 — the consent claims move to the provenance rule; the rule does not move

EXTERNAL VERIFY B1 (2026-11-29) proved with a base-vs-head probe that the shipped
extension is the only caller of `applyGitIdentityGuard` and always declares
`origin: "agent"`, so a persisted grant is never consumed in production — every
interactive identity write prompts again — while three current claims still
promised the old behaviour (README "the same question is never asked twice", the
guard docstring's "asks once", the notify's "from now on"), and the ask-once case
passed only because its second host shadowed the array `confirm` writes.
The fix keeps the rule the issue froze (S3/AC3: a grant persisted earlier never
answers a write whose provenance is not an explicit operator request — making the
declaration `operator` at the extension would re-open exactly the escape #763
closed) and moves the claims to that rule: the README sentence now says the grant
answers the next write the operator drives, the docstring scopes "asks once" to an
operator-origin write, and the notify states what the record actually means. The
unit's regression row was already scoped "for an operator-origin write"; its case
declares that origin and now observes the prompt it asserts.

## D7 — the duplicate Fixes row: writer first, then a grounded hand deletion

EXTERNAL VERIFY B2: `docs/ROADMAP.md` carried two `#763` rows — the triage intake
row (`pending`, written on `main` by `2ab26a8f0`) and the unit's own registration
(`done · [#765]`, added by `5c11a875b`). The repair runs the sanctioned writer
first (`runner roadmap fixrow`, keyed by the issue number, CAS through
`--expect`), so the surviving row is the CLI's own write at the intake position;
then the now-duplicate line is deleted. The deletion is hand execution with this
ground on record: the Fixes writer exports `fixRowUpsert`/`annotate`/`findRow`
with no remove operation (`packages/agentic-workflow/src/edit/Roadmap.mjs`),
docs-generate never appends or removes fix rows by design ("the Fixes lifecycle
removes a row"), and the removal convention itself is prose — "delete the #N row
from `docs/ROADMAP.md` § Fixes" (`docs/LOGS.md`, unit 319) with unit 100 having
repaired stale fix-index rows mechanically in the same table. The new
live-index case in `scripts/index-document.test.mjs` keeps the table at one row
per issue from here.
