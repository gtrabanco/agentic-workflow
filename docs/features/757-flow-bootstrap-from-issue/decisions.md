# Decisions — 757-flow-bootstrap-from-issue

```text
open-questions@1
id | date | type | question | blocks | search-receipt | options | route
```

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

## Assumptions

- **A1** (2026-11-30) — the untracked-number refusal keeps the existing
  `unknown unit: <n>` wording verbatim: #757's AC2 orders the exit code and the
  fail-closed behaviour, not richer text; the wording refinement (if the owner
  ever wants it) stays beside the forge-reads Future row. Correctable by the
  owner.
- **A2** (2026-11-30) — the bootstrap decision block renders the driver's own
  fixed block shape (`flow@1`) carrying the router's command as `next:`; no new
  contract id is coined. Correctable by the owner.

## Residual promise (strictly additive surfaces)

```text
residual-promise@1
surface | consumer | date | owner
flow bootstrap plan-from-issue branch (no-folder consult -> router hand-off) | unit:757-flow-bootstrap-from-issue | 2026-11-30 | gtrabanco
```

The branch's consumers are this unit's own updated suites
(`packages/agentic-workflow/test/flow.test.mjs` bootstrap cases and the pi
door's `flow-command.test.mjs`), shipped in the same change, plus the two pi
doors the docs re-document (P5). No orphan surface ships: the docs task lands in
the same unit.

## Repository facts found (not asks)

- The SPEC's P2 cites `packages/agentic-workflow/src/draft.mjs`, which does not
  exist — `/draft` is the same program (`src/runner/flow.mjs`) stopped after the
  plan (`packages/agentic-workflow/src/runner/flow.mjs:6,152`). The plan step
  carries the task's file citation into `flow.mjs`; only the citation moves,
  never the acceptance wording.
- The relay seam is `ask` (`relay.seam` absent): the lane asks the owner
  (relay legs or inline) at the execution hand-off, per
  `unit-route --triage`'s `relay: bootstrap-needed` line.
