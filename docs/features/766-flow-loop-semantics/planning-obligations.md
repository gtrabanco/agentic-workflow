# Planning obligations — 766 flow-loop-semantics

> One row per normative behaviour, compatibility invariant, affected use case,
> and required failure state. The closed row shape is owned by
> `skills/pre-execution-review/references/LEDGERS.md`
> (`obligation-id | authority-source | affected-use-case-or-invariant | phase |
> task | implementation-owner | validator | required-evidence | status`).
> Every row is `planned` at cut time; `verified` (or evidenced `n/a`) before the
> unit ships.

| obligation-id | authority-source | affected-use-case-or-invariant | phase | task | implementation-owner | validator | required-evidence | status |
|---|---|---|---|---|---|---|---|---|
| O1 | S1, D3 | a single-session unit's `/flow` invocation auto-continues handing steps until a stop rule, a `needs-input` halt, or an error | P2/P3 | P2, P3 | execute-phase (pi leg) | `bun test packages/pi-agentic-workflow/test/flow-command.test.mjs` | trip case output: N dispatches in one invocation, halt on the binding | verified — P2 (commit `feat(766)` head below, E11): the AC1 trip cases and the one-sense-per-hand pin pass 25/25 after the loop landed |
| O2 | S1 | a `phase-per-turn` unit stops at the hand-off after each phase; the owner re-invokes (unchanged today) | P1/P2 | P1, P3 | execute-phase | `bun test packages/pi-agentic-workflow/test/flow-command.test.mjs` | one-dispatch case for a phase-per-turn composed mode stays green (P1: `74f20a92f`, the AC2 pin) | verified |
| O3 | S1 | an `orchestrate` unit stops at the hand-off after each step (unchanged) | P1/P2 | P1, P3 | execute-phase | `bun test packages/pi-agentic-workflow/test/flow-command.test.mjs` | composed mode for large/xlarge dispatches once and returns (P1: `74f20a92f`, the AC3 pin) | verified |
| O4 | S1 | a relay unit stops at the hand-off; the packet owns continuity (unchanged) | P1/P2 | P1, P3 | execute-phase | `bun test packages/pi-agentic-workflow/test/flow-command.test.mjs` | composed relay mode dispatches once, no inline loop (P1: `74f20a92f`, the AC4 pin) | verified |
| O5 | S2 | every existing stop rule binds on the auto path: `explicit`, `tier-high`, `decision-required`, `needs-input`, error | P1/P2 | P1, P3 | execute-phase | `bun test packages/pi-agentic-workflow/test/flow-command.test.mjs` | five binding cases, one per rule, each halting the trip | verified — P2 (E11): the five AC5 bindings the P1 suite pinned are all green against the loop (each halts at its own re-sense; the refusal shapes end without a next sense) |
| O6 | S1 (rejected option b), AC7 | no new flag enters the driver surface for loop policy; the flag set stays `--stop-after plan · --yes · --retriage · --record · --json` | P1/P3 | P1, P3 | execute-phase | `bun test packages/agentic-workflow/test/flow.test.mjs` | unknown-flag refusal case + the driver's USAGE string unchanged | planned |
| O7 | S3 | `flow-session-modes@1` names the loop policy per mode AND the `normative-surfaces@1` row + budgets move in the same change | P4 | P4 | docs phase (lane) | `bun scripts/normative-drift.test.mjs` · `bun scripts/check-skill-context.mjs --documents` | both green; PE-005's red-before proof recorded in the Log | planned |
| O8 | S4 | the superseded narration (`LIFECYCLE.md:62-66`, `LANE_FLOW.md:492`) is replaced by the per-mode loop narration | P4 | P4 | docs phase (lane) | `rg 'never chains two steps inside one invocation'` → 0 on narration surfaces (the decision history in 758's SPEC and the issue bodies stay as history) | before/after counts in the Log | planned |
| O9 | S5 | README/driver docs describing the changed surface update in the same PR; superseded prose deleted | P4 | P4 | docs phase (lane) | the P4 sweep post-edit (`rg` counts) | citation of changed file set + counts | planned |
| O10 | S1, D4 | a non-advancing trip halts and reports (two consecutive identical fingerprints, no stop) — never loops silently | P1/P2 | P1, P2 | execute-phase | `bun test packages/pi-agentic-workflow/test/flow-command.test.mjs` | convergence-cap case red-before (`74f20a92f`, E10: 8 trip cases fail on the missing re-sense)/green-after (P2) | verified — P2 (E11): the two identical-fingerprint cases pass, the cap fires before the re-hand with the `did not advance` warning naming it, and the O10 case ends at sense 2 |
| O11 | S1–S5 (whole unit) | the project gate stays green; the merge gate's receipts carry the evidence | P5 | P5 | execute-phase | `bun scripts/local-gate.mjs` | gate exit 0 logged in Evidence | planned |
