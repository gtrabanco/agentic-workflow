# Research — 766 flow-loop-semantics

> The unit's research deposit (the research step's fixed output). Claim sources
> are repository evidence — the closed decision body, the driver code and the
> pi command that consumes its answer. No external fetch was needed: the
> domain is this repository's own driver, and every descriptive question the
> loop raises is already answered in-tree (R rows below).

## What the repo already answers (descriptive questions — receipt-substituted)

| # | Question the loop raises | Answered by | Receipt |
|---|---|---|---|
| R1 | Where does the auto-continue loop actually live? | Not in the runner: the driver (`flow.mjs`) is sense→decide→print only — one run, one decision. The `/flow` handler (`flow-command.ts`) runs the driver, parses the decision, dispatches the one handed command and returns. The loop is the pi command's concern; the driver's concern is composing and bounding the policy the loop obeys. | `packages/agentic-workflow/src/runner/flow.mjs:245-570` (`run`/`decideFlow`/`renderFlow`), `packages/pi-agentic-workflow/src/extension/flow-command.ts:174-206` (dispatch once, return) |
| R2 | What decision fields does the consumer read today? | `next-step`, `next`, `stop`, `session` (plus the prose block above them). `session` already carries the composed mode as a string — a loop honored on `session === "single-session"` needs no new output field; the same goes for the refusals (`status !== 0` → `FLOW REFUSAL —`). | `flow-command.ts:110-119` (`parseDecision`), `flow.mjs` JSON block fields (`contract ≤ flow@…`: contract/unit/scope/stop/nextStep/next/session/readSet/fingerprint) |
| R3 | How does a routed turn settle, and can the caller continue after it? | Yes — `dispatch()` returns a `DispatchOutcome` after the routed turn (`idle → routing → dispatched → settled → restored`); restore puts the operator's model/thinking back. The loop binds directly on the outcome after each settle. | `packages/pi-agentic-workflow/src/routing/dispatch.ts` (the machine doc-comment, `dispatch()` sig L207) |
| R4 | Which stop conditions exist for a single-session trip? | `explicit` (`--stop-after plan`, never cancelled by `--yes`), `tier-high` (`--yes`-overridable, always recorded in decisions.md), `decision-required` route halt, the `needs-input` route (its `open-questions@1` halt), errors (driver refusal exit 2 / dispatch failure). All already returned by `decideStop`/the router's route; the loop consumes. | `flow.mjs:69-104` (stop rule table + decideStop), `flow.mjs:261-268` (decision-required halt) |
| R5 | What does the composed mode decide today? | `relay` (live packet) > `phase-per-turn` (recorded tier high) > `orchestrate` (size large/xlarge) > `single-session` (size trivial/xs/small) > default `phase-per-turn`. Deterministic composition from the recorded verdict — never a keyboard choice. The policy S1 names rides the SAME rows; #758 changes nothing in composition, only in how far a run goes per mode. | `flow.mjs:106-117` (`composeSession`), `docs/workflow/LIFECYCLE.md:137` (`flow-session-modes@1`) |
| R6 | How is the mode getting into the unit's record? | `--record` writes a `D` row into `decisions.md` naming `flow-session-modes@1` as the authority before execution, and the approval block prints `session:` — the recorded mitigation #758's risk paragraph names is shipped machinery, not new work. | `flow.mjs:389-401` (`sessionDecisionRow`), `flow.mjs:331-342` (`approvalLines` `session:` line) |
| R7 | Where does the unit's `## Tasks` bullet-count shape come from (relay leg count)? | `parseUnitDocPhases` reads the P1…Pn bullets; the router's relay bootstrap hint counts them plus `RELAY_REVIEW_LEGS`. 766 has P1–P6 → a `7 = 6 phases + 1 coherence review` hint, so the phase count is exactly what the plan cuts. | `unit-route.mjs:700-705` (`phaseCountOf`), the triage block pasted 2026-12-02 |
| R8 | Who proves the loop? (test shelf) | Two suites: the driver suite proves the decided policy/composition/boundaries; the pi command suite proves the loop honors it (per-mode trip length, stop-rule binding, no silent continue after a refusal). Existing files, extended in place. | `packages/agentic-workflow/test/flow.test.mjs` and `packages/pi-agentic-workflow/test/flow-command.test.mjs` (their headers and handler injected deps of `flow-command.ts`) |
| R9 | What happens for unplanned units today (and what stays)? | The first `/flow` answers the planning route: `decideFlow` names the first unplanning step in the triage's list and hands the lane command; nothing stops there (the post-plan rules are the only stop points). Auto-continue wraps that exactly the same: after the planning step settles, re-sense → the planned route's hand-off. | `flow.mjs:255-268` (planning branch); the lane's own turn contract owns the per-step discipline inside planning |

## Uncertainties stated explicitly (design-tier, not assumed)

1. **Where the loop halts exactly.** `decision-required` and `needs-input` are
   routes, not stop-rule ids; the loop's binding on them needs the design step's
   decision (bind on `step === "halt"` and route names vs. binding on the
   dispatch outcome — D-decision).
2. **Does any runner-side output change?** The research lean: no new field, no
   new flag — the session field plus stop semantics is enough, but the
   `--json` envelope and the block must agree (the fingerprint record already
   carries `session`), so the design pins whether the loop is a documentable
   contract over today's output or the loop needs one added field (e.g. the
   `--record`'s policy legibility). D-decision.
3. **Does the re-sense loop touch the fingerprint contract?** The record's
   fingerprint covers step/command/route/stop/session/read-set; a loop is a
   sequence of ordinary decisions, each with its own fingerprint — expected
   safe, pinned in design.

## Sources (≤3 per design question, cited as observations)

1. #758 body (closed owner decision; the per-mode contract 766 implements) —
   forge issue, quoted verbatim in SPEC S1.
2. `packages/agentic-workflow/src/runner/flow.mjs` + `unit-route.mjs`
   (`decideStop`, `composeSession`, `decideFlow`, `run`, `relayAnswer`) — the
   code path the loop wraps.
3. `packages/pi-agentic-workflow/src/extension/flow-command.ts` +
   `src/routing/dispatch.ts` + their `test/flow-command.test.mjs` /
   `packages/agentic-workflow/test/flow.test.mjs` — the consumer contract and
   the proving suites.
