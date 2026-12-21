### Phase 0 — Re-explore `main` (mandatory before implementing)

Re-read `skills/execute-phase/references/PREFLIGHT.md`'s `GATE REJECTION —`
fence and `packages/agentic-workflow-schema/src/vocabularies.ts`
(`GATE_REJECTION_TYPES`) to confirm the trace set and shapes. If a rejected
path was added or renamed on `main`, extend the fixture matrix to it before
writing anything. Fixtures stay read-only against the skill.

---

## Goal

The third pilot suite: `execute-phase` scripted runs asserted mechanically on
its published exit contracts — the six `GATE_REJECTION_TYPES` trace shapes
(verbatim, no paraphrase), the roadmap-state own-status routing, and the
phase `P<n> —` task grammar.

## Business value

arXiv:2603.04417's temperature-0 instability finding makes judge-grade
paraphrase detection unreliable: the only CI-usable check on a gate trace is
a deterministic literal token match. The normative-surface rule (the AC15
restatement discipline) requires a machine value to be reponymous only where
the machine states it — this suite pins exactly that, per skill push.

## In scope

- Fixture matrix covering all six `GATE_REJECTION_TYPES` (`dependency`,
  `status`, `phase-lint`, `path-protection`, `stale-or-missing-receipt`,
  `stale-unit-doc`), one fixture each, drawn from real unit-doc material
  under `scripts/fixtures/golden-fixture/`.
- Assertion = the trace's literal type-token match (`GATE REJECTION —
  <type>` verbatim); no paraphrase checking anywhere.
- Own-status redirect cases: a fixture unit at `idea` must produce a next
  command naming `/unit-lane` (the route the own-status gate prescribes),
  not a paraphrase.
- Phase grammar: `P<n> — ` bullet parse re-run on the model's drafted task
  bullets; a malformed-tasks fixture asserts the `tasks-grammar` failure
  shape.
- Both arms of the matrix; every red attributed per layer (fixture defect vs
  model gap) in the unit doc's Log.

## Out of scope

- Editing `skills/execute-phase/**`; product/template surfaces; adding or
  renaming gate vocabulary; LLM-judged layers.

## Surfaces

- tests
- docs/research (results CSV + summary)

## Acceptance criteria

1. One fixture per `GATE_REJECTION_TYPES` member (all six, from
   golden-fixture corpus material); the suite reds on any trace whose type
   token is not the exact vocabulary member.
2. Own-status redirect: fixture unit at `idea` → asserted next command names
   `/unit-lane` exactly; paraphrase = red.
3. Malformed-tasks fixture asserts the `tasks-grammar` failure shape the
   loop's own control flow prints.
4. Both model arms run on the same fixtures; per-layer attribution of every
   red recorded in the unit doc's Log.
5. Rerun stability per payload 1's AC 4 (temperature 0, fixed seed, repeat
   2 — harness QA only; review rerun policy stays owned by `review-due`).

## Dependencies

| relation | issue | why |
|---|---|---|
| blocked-by | #1066 (skill-eval harness) | Needs the assert module, provider matrix and trigger wiring. |

*Native `blocked-by`: the harness issue (added at creation).*

## Open questions / risks

- Golden-fixture corpus may not contain a natural example of every rejection
  type (e.g. `stale-unit-doc`); synthesizing one from real unit-doc material
  is allowed, citing the source file, never inventing a trace shape.

## Pre-submission checks

- [x] I checked the ROADMAP — this is not already planned under a different number.
- [x] I read AGENTS.md and the relevant docs for this area.
