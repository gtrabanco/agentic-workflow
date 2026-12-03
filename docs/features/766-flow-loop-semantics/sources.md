# Sources — 766 flow-loop-semantics

> The design/plan claim ledger. `INV-*` rows are the design pass's claims; the
> `CLAIM-*` rows are the plan's delta claims the design pass had not already
> journaled. Provenance ceiling and the no-assumption rule are owned by
> `skills/unit-lane/references/DESIGN.md` — the search receipt the research
> step recorded (`research.md`, R1–R9) backs the repository rows below.

| id | claim  | source | provenance | certainty |
|---|---|---|---|---|
| INV-001 | The unit's objective is the per-mode loop contract of decision #758 option c, quoted verbatim in S1 | `#766` body (In scope bullet 1), decision `#758` body (Decision paragraph) | owner answer | confirmed |
| INV-002 | One runner invocation = one sense→decide→print answer; the runner never executes a step — the consumer (`flow-command.ts`) runs the driver, parses the block, dispatches the one handed command, returns | `packages/agentic-workflow/src/runner/flow.mjs:443-570` (`run`), `packages/pi-agentic-workflow/src/extension/flow-command.ts:174-206` | repository | confirmed |
| INV-003 | The decision block already carries every field the loop needs: `next-step`, `next`, `stop`, `session` (JSON mirror has the same) — no new output field is required by the consumer contract | `flow-command.ts:110-119` (`parseDecision`), `flow.mjs` JSON block | repository | confirmed |
| INV-004 | A dispatched routed turn settles before returning (`idle → routing → dispatched → settled → restored`), and `dispatch` resolves to a `DispatchOutcome` — so the consumer can re-sense after each settle | `packages/pi-agentic-workflow/src/routing/dispatch.ts` (`dispatch()` L207, the machine doc-comment) | repository | confirmed |
| INV-005 | The five stop bindings exist on the decision surface: `explicit` (`--stop-after plan`, `--yes` never cancels), `tier-high` (`--yes`-overridable, always recorded), `decision-required` route halt (`decideFlow`), `needs-input` (route + the sensor's `open-questions@1` halt), errors (driver refusal exit 2, dispatch failure) | `flow.mjs:69-104` (`FLOW_STOP_RULES_V1`, `decideStop`), `flow.mjs:261-268` (decision halt); route side read at design time from `unit-route.mjs` | repository | confirmed |
| INV-006 | Session composition is the recorded, tiered table already read row-for-row from `flow-session-modes@1`: relay > phase-per-turn (tier high) > orchestrate (large/xlarge) > single-session (trivial/xs/small) > default phase-per-turn; `composeSession` needs no change for the loop contract | `flow.mjs:106-117` (`composeSession`), `docs/workflow/LIFECYCLE.md:137` (`flow-session-modes@1`) | repository | confirmed |
| INV-007 | The recorded mitigations #758 names are shipped machinery: `--record` writes the composed mode as a D row before execution and the approval block prints `session:` | `flow.mjs:331-342` (`approvalLines`), `flow.mjs:389-401` (`sessionDecisionRow`), test `flow.test.mjs:374` | repository | confirmed |
| INV-008 | Today's trip per invocation is exactly one handed command for every mode — the pin the non-single-session modes keep (S1 "verbatim") | `flow-command.ts` (`handlerFor`: parse → dispatch once → return; tests `flow-command.test.mjs:119-148`) | repository | confirmed |
| INV-009 | The `/draft` door keeps its own contract: forced `--stop-after plan`, `--yes` dropped, one planning step per invocation, never past the plan | `flow-command.ts:70-97` (`operatorTokens`/`driverArgs`), `flow-command.test.mjs:134-148` | repository | confirmed |
| INV-010 | The owner's session directive (contextual approval): relay legs for this unit's execution phases, and no plan-confirmation re-ask — one-time, scoped to this unit, never persisted as a standing preference | owner statement in this session's turn (quoted in SPEC §Triaged steps note) | owner answer | confirmed |
| INV-011 | A `needs-input` route is reachable mid-trip and re-entering it on the same session is the halt the S2 contract names (the route answers with the sensor's open-questions block and no further command runs) | `flow.mjs` route resolution + `unit-route.mjs` needs-input route; confirmed by reading the route table's route ids | repository | confirmed |
| INV-012 | The AC phrase "driver suite proves it" spans the two suites this unit extends: the runner suite (`flow.test.mjs`, composition + stop binding) and the pi command suite (`flow-command.test.mjs`, the loop trips) | both files read today (headers + case lists) | repository | confirmed |
| INV-013 | The relay leg count machinery counts the `## Tasks` P-bullets and adds `RELAY_REVIEW_LEGS` — 766 cut five execution phases + a verification phase = 6 legs + 1 coherence review, matching the triage hint | `unit-route.mjs:620-705` (`relayAnswer`, `phaseCountOf`), triage block 2026-12-02 | repository | confirmed |
| CLAIM-001 | The loop trip tests are new behavior: they must land first and be observed red against the current one-dispatch-and-return handler (tests-first rule; IR4's ordering for new suites does not apply — this suite exists, only its cases extend it) | AGENTS.md tests-first rule; `flow-command.test.mjs` exists | repository | confirmed |
| CLAIM-002 | The loop's re-sense is a plain re-run of the same driver over disk state — no daemon, no session held state; each iteration is an ordinary `run()` | `flow-command.ts` `defaultRun` (spawnSync) + `flow.mjs` reads state from files only | repository | confirmed |
| CLAIM-003 | A non-advancing loop (two consecutive re-senses with an identical fingerprint and no stop) is the one unbounded-trip hazard; a convergence cap halts it and reports | design decision D4 (own decision row) | owner answer (D4) | confirmed |
| CLAIM-004 | The drift gate refuses a table-row change that does not move the `normative-surfaces@1` inventory row in the same change (`flow-session-modes` row at `AGENTS.md:750`); budgets live in `docs/workflow/SKILL_CONTEXT_BUDGETS.json` and its `--documents` ceiling row is a recorded hand edit when it re-pins | `scripts/normative-drift.test.mjs` + `docs/workflow/SKILL_CONTEXT_BUDGETS.json:168` note | repository | confirmed |
| CLAIM-005 | The superseded narration this unit retires is named and located: `docs/workflow/LIFECYCLE.md:62-66` ("the driver never chains two steps inside one invocation") and `docs/workflow/LANE_FLOW.md:492` ("the default wiring stops after one invocation…") — the P4 task replaces both with the per-mode loop narration and runs the sweep | read today (see P4's before-count) | repository | confirmed |

## Certainty notes

- Every `repository` row was read this run (`path:line` named); no claim rests
  on model memory.
- CLAIM-003 is a design decision recorded in `decisions.md` (D4) — its
  `unbounded-trip` hazard is demonstrated by the code paths INV-004/INV-005
  describe, not assumed.
