# Log — 1030-telemetry-durable-sample-capture

## Bootstrap

2026-12-22 — conductor session: pre-spec → design → plan (fused) complete; unit
doc `docs/features/1030-telemetry-durable-sample-capture/SPEC.md` at dacd77349
(AC-hash frozen `fb29cad1…`); owner answered the seam question: relay legs (D2).
Packet created; baton `State: Active`, `Legs: none → 1`, `Phase: P1`.

## Leg 0 (bootstrap — conductor session, no dispatch)

- What: pre-spec, design (sources.md, decisions D1–D3, charter headlight), plan
  (ACs frozen, obligations O1–O5, triage pasted) — commits 7ff5f5d2b, 566536f4a,
  dacd77349.
- Checks: `runner relay budget` exit 0 (PASS, 379 est / 1200 ceiling); unit-doc
  validate exit 0.
- Handoff: baton Active, `Legs: none → 1`, `Phase: P1`; leg 1 = P1 via
  `agentic_workflow_dispatch_relay`.

## Leg 1 (P1 — compose the sample on every route; the C2 lifecycle tail)

- What: P1 executed and committed on `feat/1030-telemetry-durable-sample-capture`.
  - `packages/pi-agentic-workflow/src/extension/telemetry-wiring.ts`: composition moves to
    `session_start` with a lazy `unit: () => unit`; a git-hinted unit-doc write (write/edit
    `tool_execution_start` path under `docs/(fix|features)/<NN-slug>` whose dir exists)
    attributes the session; a session with no measurable work emits nothing; registers
    `tool_execution_start` (7 events now) and `docs/workflow/CONFIG.md` matrix gains its row.
  - `packages/pi-agentic-workflow/src/session-telemetry.ts`: `unit` accepts `null` (published
    `raw/telemetry-sample` allows it); abort classes `{cancel-signal, provider-retryable,
    hard-failure}` from `stopReason` + error keywords; separated `stall_ms` + cause + bounded
    error text (≤200 chars) as a `TelemetryTail` second argument; `hasWork()` gate.
  - `packages/pi-agentic-workflow/src/telemetry-sinks.ts` + `packages/agentic-workflow/src/telemetry/ledger.ts`:
    `appendJsonlSample` appends the tail after the ordered 27 fields; the ledger sink ignores it.
- Decisions: D4 (tail rides as a sink second argument, not inside `TelemetrySample`), D5
  (composition at session_start, lazy unit, git-hinted route) in unit decisions.md.
- Commits: red `41c2b37d6`, `63e3316b4` · test-contract updates + shipped-path case `a6538f7cd` ·
  green `2ba2fc64b` · docs projection + changeset `134aba09a` · reading-coverage row `e058295ea` ·
  unit doc evidence/decisions `59fff755d`.
- Checks: pi package 1405 pass / 0 fail; crate telemetry 74/0; schema telemetry 17/0;
  `bun scripts/local-gate.ts --jobs 4 --no-bail` → all steps green except the pre-existing
  `tests/corpus-delta-check.test.ts` failure (also fails on base `a2d810a7e`).
- Known limitation for the successor: the ledger row for an unattributed session carries
  `unit: null` in a `tier-cost@1`/`@2` ledger (its text cell); `changed_paths` counts via git
  like before. The tail is JSONL-only (`stall_ms`, `stall_cause`, `error`, `aborts`).
- Handoff: baton `Legs: 1 → 2`, `Phase: P2`; leg 2 = P2 via `agentic_workflow_dispatch_relay`.

## Leg 2 (P2 — the reconstructor reads the transcript's real fields)

- What: P2 executed and committed on `feat/1030-telemetry-durable-sample-capture`.
  - `packages/agentic-workflow/src/telemetry/reconstruct.ts`: reads
    `pi-workflows:tool-timing` custom entries (`tool_ms` sum + `tools_by_name`
    breakdown), the session window from the transcript's first and last entry
    timestamps (`started_at`/`ended_at`/`duration_ms`), executed `mcp__` names
    from `toolResult.toolName`/`toolCall.name` → `mcps` server segment, abort
    classes `{cancel-signal, provider-retryable, hard-failure}` from
    `stopReason`/`errorMessage`, and the separated `stall_ms` budget (gaps after
    a failed turn; sequential failures never double-count). The C2 tail rides the
    JSONL line only (`aborts`, `stall_ms`, `stall_cause`, `error`,
    `tools_by_name`) — `appendJsonlSample({path, sample, tail})`; the ledger
    projection keeps its 27 declared columns. The false absence docstring claims
    are corrected (S6): re-verified against the live store (1242 transcripts,
    9926 tool-timing entries, 4 executed mcp hits, stopReason distribution).
  - `packages/agentic-workflow/test/telemetry-reconstruct.test.ts` + fixture
    `fixtures/telemetry-reconstruct/sessions/session-tail.jsonl`: red-first suite
    (7 new cases), updated the two pre-P2 pins (`started_at`/`duration_ms`/
    `mcps` are no longer invented-null), and verified the 40-case suite green.
  - docs currency: `packages/agentic-workflow/README.md` reconstruct row and
    `docs/workflow/TELEMETRY.md` (new "What a reconstructed record reads from the
    transcript" section + the stale `.mjs` path fixed to `.ts`).
- Decisions: D6 (tail spells P1's key names, JSONL-only + `tools_by_name` as a
  JSON string because the JSONL writer's tail map is flat), D7 (live wiring writes
  no `tool-timing` emitter — E12 names the O4 live-vs-reconstructed gap; an S3
  finding for P4, never P2's scope) in unit decisions.md.
- Commits: red `2ee6d7bb0` · green + docs `7a7cff528` · evidence/decisions
  `7db90e4dc`.
- Checks: crate 206/206 exit 0 · pi package 1405/0 · telemetry 81/0 · typecheck
  exit 0 · gate: all green except the pre-existing `corpus-delta-check` failure.
- Known limitation for the successor: the reconstructed record's `tool_ms` is
  `null` when a transcript carries no `tool-timing` entry (absent, never a zero);
  this repo's own worktree transcripts carry none today (D7).
- Handoff: baton `Legs: 2 → 3`, `Phase: P3`; leg 3 = P3 via
  `agentic_workflow_dispatch_relay`.
