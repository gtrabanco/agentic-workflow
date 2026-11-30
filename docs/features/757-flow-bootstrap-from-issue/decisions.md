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

## Repository facts found (not asks)

- The SPEC's P2 cites `packages/agentic-workflow/src/draft.mjs`, which does not
  exist — `/draft` is the same program (`src/runner/flow.mjs`) stopped after the
  plan (`packages/agentic-workflow/src/runner/flow.mjs:6,152`). The plan step
  carries the task's file citation into `flow.mjs`; only the citation moves,
  never the acceptance wording.
- The relay seam is `ask` (`relay.seam` absent): the lane asks the owner
  (relay legs or inline) at the execution hand-off, per
  `unit-route --triage`'s `relay: bootstrap-needed` line.
