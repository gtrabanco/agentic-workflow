# Sources — 757-flow-bootstrap-from-issue

One row per design claim. Provenance search receipt: `rg -n "resolveUnit|unknown unit|computeRoute|runTriage" packages/agentic-workflow/src/runner/flow.mjs`; `rg -n "plan-from-issue" packages/agentic-workflow/src/runner/unit-route.mjs`; `rg -n "resolveUnit" packages/agentic-workflow/src/runner/unit-route.mjs`; `rg -n "/flow|/draft|/unit-lane" docs/workflow/LIFECYCLE.md packages/pi-agentic-workflow/README.md docs/workflow/SKILLS.md`; forge body read via `runner forge-read issue 757 --json` (2026-11-30).

| id | claim | source | provenance | certainty |
|---|---|---|---|---|
| INV-001 | `/flow` and `/draft` cannot start from a tracked issue number: `resolveUnit` returns no matches and the driver fails `unknown unit` before the router is asked (flow.mjs:415–416) | `packages/agentic-workflow/src/runner/flow.mjs:415-416` | repository (tree, re-read 2026-11-30) | confirmed |
| INV-002 | The router already resolves the exact no-folder numeric token: fix-index number → `/unit-lane --fix <n>`, roadmap row → `/unit-lane --from-issue <n>`, else exit 1 `unknown unit` (F34, #319) | `packages/agentic-workflow/src/runner/unit-route.mjs:1213-1226` | repository | confirmed |
| INV-003 | The fix is the driver consuming the router's plan-from-issue answer: consult `computeRoute` on no-folder match, emit the router's own `next:` and stop; the driver never invents a unit or folder name | owner answer — #757 §In scope (forge body) | owner answer | confirmed |
| INV-004 | The same lane invocation is handed over "exactly as it prints it" by both doors; the folder-resolved path keeps `--yes`, `--retriage`, `--record` semantics unchanged | owner answer — #757 §In scope (bullets 1 and 3) | owner answer | confirmed |
| INV-005 | The three refusal/bridge outcomes each have an observable driver outcome, never a silent guess — exit codes and refusal grammar stay the driver's | owner answer — #757 §In scope (bullet 2) | owner answer | confirmed |
| INV-006 | Suites to update in the same change: `packages/agentic-workflow/test/flow.test.mjs` (bootstrap + refusal cases) and `packages/pi-agentic-workflow/test/flow-command.test.mjs`; no new script expected (IR4 not triggered) | owner answer — #757 §In scope (bullet 5) | owner answer | confirmed |
| INV-007 | v1 reads the index only — forge live reads for an untracked number stay a `triage-issue`-time concern; recorded as this unit's `## Future` | owner answer — #757 §Open questions / risks (forge body) | owner answer | confirmed |
| INV-008 | `/draft` is the same program stopped after the plan — no separate `draft.mjs` exists; the bootstrap edit lands in `flow.mjs` for both doors | `packages/agentic-workflow/src/runner/flow.mjs:6,152` | repository | confirmed |
| INV-009 | `docs/workflow/LIFECYCLE.md` and `docs/workflow/SKILLS.md` already frame `/unit-lane` as the portable conductor behind `/flow` and `/draft`, but neither documents the bootstrap seed; the pi package README still tabulates `/unit-lane` as a first-class entry ("Run the adaptive lane on a unit") | `docs/workflow/LIFECYCLE.md:5-7,19-25`, `docs/workflow/SKILLS.md:21-29`, `packages/pi-agentic-workflow/README.md:58,71-72` | repository | confirmed |
| INV-010 | The driver's routed session modes and stop rules stay untouched (`flow-stop-rules@1`, `flow-session-modes@1`); the bootstrap handshake is the router's answer, not a new decision layer | `packages/agentic-workflow/src/runner/flow.mjs:48-71`, #757 (D4/D6 hold) | repository + owner answer | confirmed |
| INV-011 | An untracked number keeps the fail-closed `unknown unit` refusal at exit 1 — unchanged | owner answer — #757 §Acceptance criteria (bullet 2) | owner answer | confirmed |
| INV-012 | The docs demotion is a re-documentation, not a command retirement: no command name changes., removal or rename — the two doors keep their names | owner answer — #757 §Out of scope (bullet 1) | owner answer | confirmed |
| INV-013 | The tree comment "Read-only except for the two writes the operator asks for by name" in flow.mjs:14–16 still names the only output writes — a prose claim re-read against the neighborhood 2026-11-30 (the bootstrap adds stdin/stdout prints, not new writes) | `packages/agentic-workflow/src/runner/flow.mjs:14-16` | repository | confirmed |

| CLAIM-001 | The pi door dispatches only from the decision block's `next:` / `next-step:` fields (`parseDecision`), so a bootstrap block must keep the `flow@1` field set for the door to hand the router's lane command over | `packages/pi-agentic-workflow/src/extension/flow-command.ts:104-115,190-214` | repository | confirmed |
| CLAIM-002 | The door composes `/draft` as the same driver with `--stop-after plan` always first (and `--yes` dropped), so no separate draft code path exists to modify | `packages/pi-agentic-workflow/src/extension/flow-command.ts:63-87` | repository | confirmed |
| CLAIM-003 | The suite's fixture mechanism is `UNIT_ROUTE_REPO` throwaway trees under `os.tmpdir()` with `PI_WEB_SESSION` cleared — the bootstrap cases reuse it, never a committed tree | `packages/agentic-workflow/test/flow.test.mjs:15-44,155` | repository | confirmed |
| CLAIM-004 | The router's no-folder branch answers inside `computeRoute` and its `fail()` exits the process, so the driver cannot consult it without pre-filtering — or the refusal frame changes; the single-owner consumption shape is assumption A3 | `packages/agentic-workflow/src/runner/unit-route.mjs:1213-1237`, assumption A3 (decisions.md) | repository | confirmed |

## Plan deltas (the plan pass, 2026-11-30)

The rows above are the delta claims this pass journaled — every `INV-*` row the
design pass wrote was swept there and is not re-searched. Provenance charters
where looked: `packages/pi-agentic-workflow/src/extension/flow-command.ts`,
`packages/agentic-workflow/test/flow.test.mjs`, `docs/features/*/decisions.md`
(753, 744, 526), `AGENTS.md` working rules — no contradict hits.

Rejected sources: none external — the domain is repo-internal and the issue is owner-authored; the skipped-research exit (`RESEARCH.md`, E6) applies.
