# Decisions — 757-flow-bootstrap-from-issue

open-questions@1
id | date | type | question | blocks | search-receipt | options | route

```text
questions: none — no questions. The request arrived as a complete owner-authored
issue (#757) whose body already answers the actor, the observation commands, the
refusal outcomes and the non-goals (pre-spec
`docs/pre-spec/2026-11-30-757-flow-bootstrap-from-issue.md`, check PASS 5 rows /
0 questions). The issue's own "Open questions / risks" rows are recorded as its
`## Future` entries, not asked again.

The design step (2026-11-30) re-checked the question backlog against
`sources.md` INV-001…INV-013: none — no questions: every claim was settled by
provenance or research. The three research uncertainties closed on tier-0
sources, not on judgment: (1) the bootstrap consults `computeRoute` on the
no-folder resolution and emits the router's own `next:` then stops (INV-003,
#757 §In scope); (2) `/draft` hands the same lane invocation over, exactly as
printed (INV-004); (3) the untracked-number refusal stays `unknown unit` exit 1
(INV-011, #757 §Acceptance criteria bullet 2).

```
## Assumptions

- **A1** (2026-11-30) — the untracked-number refusal keeps the existing
  `unknown unit: <n>` wording verbatim: #757's AC2 orders the exit code and the
  fail-closed behaviour, not richer text; the wording refinement (if the owner
  ever wants it) stays beside the forge-reads Future row. Correctable by the
  owner.
- **A2** (2026-11-30) — the bootstrap decision block renders the driver's own
  fixed block shape (`flow@1`) carrying the router's command as `next:`; no new
  contract id is coined. Correctable by the owner.
- **A3** (2026-11-30, plan pass) — the plan-from-issue resolution is consumed
  through one pure exported helper inside `unit-route.mjs` that `computeRoute`
  delegates to (`computeRoute` fails the process via its own `fail()`), so the
  driver keeps its `FLOW REFUSAL` frame while routing stays single-owned
  (PE-001). The issue's literal "consult computeRoute" wording is honoured in
  outcome — the router module is the only authority — never in shape.
  Correctable by the owner.

## Plan sweep (stage 2, 2026-11-30)

Swept the delta claims (`sources.md` CLAIM-001…CLAIM-004) against the candidate
sources — prior unit decisions.md files (753, 744, 526), AGENTS.md's working
rules, `docs/workflow/LIFECYCLE.md`, `packages/pi-agentic-workflow/README.md`:
none contradicts a written decision; the D4/D6 no-second-router decision
(#669) is honoured — not settled — by the consumed-helper shape, and the pi
door's PLANNING_STEPS guard means `/draft` dispatches the router's lane command
at bootstrap exactly as `flow@1` orders. No `contradicts` hit, none asked.

## Residual promise (strictly additive surfaces)

```text
residual-promise@1
surface | consumer | date | owner
flow bootstrap plan-from-issue branch (no-folder consult -> router hand-off) | unit:757-flow-bootstrap-from-issue | 2026-11-30 | gtrabanco
```

```text
The branch's consumers are this unit's own updated suites
(`packages/agentic-workflow/test/flow.test.mjs` bootstrap cases and the pi
door's `flow-command.test.mjs`), shipped in the same change, plus the two pi
doors the docs re-document (P5). No orphan surface ships: the docs task lands in
the same unit.

```
## Repository facts found (not asks)

- The SPEC's P2 cites `packages/agentic-workflow/src/draft.mjs`, which does not
  exist — `/draft` is the same program (`src/runner/flow.mjs`) stopped after the
  plan (`packages/agentic-workflow/src/runner/flow.mjs:6,152`). The plan step
  carries the task's file citation into `flow.mjs`; only the citation moves,
  never the acceptance wording.
- The relay seam is `ask` (`relay.seam` absent): the lane asks the owner
  (relay legs or inline) at the execution hand-off, per
  `unit-route --triage`'s `relay: bootstrap-needed` line. The owner answered at
  the seam — the unit's phases run as relay legs (this packet); the charter
  carries the agreement.
- The relay-obligations check (`runner relay obligations`) reads only the
  separate-file shape — `planning-obligations.md` — and refuses an S/XS unit
  whose obligations ledger is embedded in the unit doc (observed 2026-11-30,
  exit 2 `planning-obligations.md is missing`). The ledger runs as
  `planning-obligations.md` since P1 (kept per `retention-declaration@1`); the
  unit doc keeps a pointer, never a second copy (IR11).
- The obligations table's `phase` cells drift from the Tasks bullets exactly
  once — O5 said P3 while the pi-door work is P4 — and the drift was repaired
  at P3 (2026-11-30), the cell moved to P4 before O5 is owed anything (the
  Tasks bullets are the plan). Nothing reorders the phases.

## Path-protection records

Append-only rows the Tier 1 checkpoint gate verifies (the
`path-protection-records@1` grammar in the turn contract).

```text
path-protection-records@1
kind | paths | phase | date | authority | justification
justification | packages/agentic-workflow/test/flow.test.mjs | P1 | 2026-11-30 | execute-phase | The roadmap bootstrap case and the untracked-refusal pin land in the phase that introduces the behavior they pin — tests-first per TEST_IMPACT.md: the case's failing first run is the moment AC1's obligation (O1) is named, and the pin guards the refusal the new branch must not disturb (O3's suite case completes at P3 per its own task bullet). Coverage only adds: no pre-existing case is touched, no assertion weakened, no test deleted.
justification | packages/agentic-workflow/test/flow.test.mjs | P2 | 2026-11-30 | execute-phase | The draft-entry bootstrap case (O4) pins behavior P1's phase already implemented — the driver consults the router before any stop composition, so the case is expected green on its first run (coverage-only; the pin, not the branch, is this phase's work). Coverage only adds: no pre-existing case is touched, no assertion weakened, no test deleted.
justification | docs/features/757-flow-bootstrap-from-issue/decisions.md | P2 | 2026-11-30 | execute-phase | The justification row above lands in this phase's own record block before the suite edit — the path-protection-checkpoint gate reads it.
justification | packages/agentic-workflow/test/flow.test.mjs | P3 | 2026-11-30 | execute-phase | The fix-index bridge case (O2) pins behavior P1's phase already implemented — `resolvePlanFromIssue`'s fix-index branch has answered `/unit-lane --fix <n>` since `7cf990c19`, so the case is expected green on its first run (coverage-only; the refusal case completing O3 is already in the suite since P1's untracked-refusal pin and needs no edit). Coverage only adds: no pre-existing case is touched, no assertion weakened, no test deleted.
justification | docs/features/757-flow-bootstrap-from-issue/decisions.md | P3 | 2026-11-30 | execute-phase | The justification row above lands in this phase's own record block before the suite edit — the path-protection-checkpoint gate reads it.
justification | packages/pi-agentic-workflow/test/flow-command.test.mjs | P4 | 2026-11-30 | execute-phase | The pi door mirror (O5) pins behavior the door already implements — `registerFlowCommands`' handler dispatches the block's `next:` verbatim when `stop: none` (flow-command.ts), and a bootstrap block's `next-step: plan` is a planning step the draft door proceeds on — so the cases are expected green on their first run (coverage-only; the door's refusal-by-name case has been in the suite since the door's own initial suite and needs no edit). Coverage only adds: no pre-existing case is touched, no assertion weakened, no test deleted.
justification | docs/features/757-flow-bootstrap-from-issue/decisions.md | P4 | 2026-11-30 | execute-phase | The justification row above lands in this phase's own record block before the suite edit — the path-protection-checkpoint gate reads it.
```
