# decisions.md — fix/1125-crate-suite-bun-progress-feedback

Append-only open-questions ledger (`open-questions@1`). One row per question;
resolution recorded as an owner answer, `Decide for me` + reason, or `none — no questions`.

open-questions@1
id | date | type | question | blocks | search-receipt | options | route
OQ1 | 2026-12-27 | open-question | How should per-suite progress reach the operator: emit per-suite `start`/`done` lines from `run-root-suite.ts` itself as each suite spawns/finishes (stderr), or a gate-level watchdog heartbeat in `local-gate.ts` while a long step runs? | The chosen mechanism decides which file P1 edits and which suite gets the new cases, and the two shapes read differently under the quad | `rg`'d `scripts/local-gate.ts` + `scripts/run-root-suite.ts` + `docs/workflow/FEEDBACK.md` (feedback@1 grammar, stderr-only IR12); `root gate: N suite(s)` header already prints on stdout, per-suite PASS/FAIL lines only on completion | A — emit-per-suite from the pool runner, stderr \| B — gate-level watchdog heartbeat in local-gate.ts \| both — runner ticks + gate heartbeat | unit-lane
OQ2 | 2026-12-27 | open-question | Execution route at the Relay seam: relay legs (2 legs — 1 implementation phase + 1 coherence review) or inline `/execute-phase`? | The route decides whether this session hands off or stops for packet bootstrap | `unit-route` addendum printed `relay: bootstrap-needed` with `relay-seam: ask` (issue #963 D5: `ask` preselects nothing) | A — relay legs \| B — inline execute-phase | unit-lane
D-OQ1 | 2026-12-27 | decision | OQ1 | human-owner | ask_user b6ae188e-269f-47f0-be3a-92d8be44402b: "selected both" | both — per-suite tick lines from run-root-suite.ts on stderr + gate-level watchdog heartbeat in local-gate.ts | progress stays stderr-only; stdout receipts byte-identical | unit-only
D-OQ2 | 2026-12-27 | decision | OQ2 | human-owner | ask_user b6ae188e-269f-47f0-be3a-92d8be44402b: "selected A-relay-legs" | relay legs (2 legs: P1 implementation; coherence review + PR/receipt close-out in the final leg) | baton seeded Active and leg 1 dispatched the same turn | unit-only
