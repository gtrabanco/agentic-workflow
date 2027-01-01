# Relay log — 1187-unit-doc-setsection-fail-open

## Leg 0 (bootstrap — conductor session, no dispatch)

- 2026-12-31 — issue read through the guarded route (`runner forge-read issue 1187`,
  trusted-author content, guards clean); probes E1/E2/E4 reproduced both faces on
  toy repos at 5.0.3 working-copy sources (recorded in the SPEC's `## Log`).
- Pre-spec `docs/pre-spec/2026-12-31-1187-unit-doc-setsection-fail-open.md`
  written (checklist-qualified, 5 fix-family rows, `questions: none` with the why).
- Unit doc cut: SPEC (S1–S5, AC1–AC6 frozen at ac-hash `0ea65243…`, Tasks P0–P5),
  `decisions.md` (D1 narrow scope = owner answer; D2 fill-then-refuse + the diff-size
  exception), `planning-obligations.md` (OB1–OB7 planned + 1 evidenced n/a), stamp
  minted, `unit-doc validate` ok, `phase-lint` PASS 6/6 (fingerprint `2e07f73d…`),
  triage block pasted verbatim into `## Triaged steps`; `staged-verification plan`
  frozen (29 commands: 6 fast / 23 full).
- Fixes row registered `pending` through the roadmap fixrow writer (CAS
  `432f7e1f → a07119c1`); commits `882559e2e`, `1cfc59589`, `edd0208b2`,
  `2bf2f573e`.
- Seam answered (2026-12-31, owner on the pi-web ask form): **relay legs** —
  baton `State: Active`, `Legs: none → 1`, `Phase: P1`.
- Environment notes for every leg:
  - `runner memory probe` — degraded: `session-ambiguity` (20 findings) — record
    and continue; the lane's own memory writes carry explicit `project`.
  - Tool choice every turn: `bun` before `node`, `rg` before `grep`.
  - The 5.0.3 runner pin is not on npm (canary trains only): run the runner as
    `bun packages/agentic-workflow/bin/agentic-workflow.ts <subcommand> …` from the
    repo root, never `bunx` at the pin.
  - `relay tiers` from the standalone CLI needs the routing files named
    explicitly (the strict #798 fail-closed rule): `--global
    /home/agent/.pi/agent/pi-agentic-workflow.json` (or without flags, where the
    dispatch tool resolves them the same way the host does — the pi sessiond's
    `configFilePaths(agentDir, workspace)`).
  - The diff-size exception stands (`decisions.md` D2): report the real count per
    phase, never shrink the diff.
- Next: leg 1 = P1 (the red-first suite `unit-doc.setsection.test.ts`, observed
  failing on today's writer) — dispatch via `agentic_workflow_dispatch_relay`
  as the turn's final action.
- 2026-12-31 — Leg 1 dispatched on transport: pi-web (auto: bridge present)
