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

## Leg 3 (P3 — the pre-commit capture net)

- What: P3 executed and committed on `feat/1030-telemetry-durable-sample-capture`.
  - `packages/agentic-workflow/src/telemetry/hook-install.ts` (new): the one owner
    of `HOOK_MARKER`, `TELEMETRY_CARRIERS` (`docs/workflow/TIER_COST.md`,
    `.pi/.telemetry/sessions.jsonl`), `preCommitHookBody()` (bash hook: runs
    `telemetry reconstruct write` via bun-else-node against the checkout's crate
    bin, stages only the two carriers, reports a reconstructor failure to stderr
    and always exits 0), `stageCarriers`, `ensureJsonlException`,
    `installPreCommitHook` (per-clone `.git/hooks/pre-commit`, idempotent, a
    foreign hook refused without `--force`) and the CLI `main` for
    `runner telemetry hook-install [--repo <dir>] [--force]`.
  - `packages/agentic-workflow/bin/agentic-workflow.ts`: `telemetry hook-install`
    dispatch; `src/runner/help.ts`: `hook-install` added to the `telemetry` ops.
  - `scripts/telemetry-precommit-hook.ts` (new): the checkout-local door
    (`--install-hook [--repo <dir>] [--force]`), re-exporting the crate module's
    helpers so the sibling suite imports them from one place.
  - `tests/telemetry-precommit-hook.test.ts` (new): 9 cases red-first — body
    marker/exit 0, carrier list, stageCarriers only-changed + never unstages,
    clean-store no-op, install idempotence, foreign refusal + `--force`,
    `.gitignore` exception written once, AC9 fail-open, AC2/AC3 end-to-end
    (the installed hook stages its carriers into the commit; a second commit
    with no new work appends no duplicate row).
  - `.gitignore`: `.pi/.telemetry/` → `.pi/.telemetry/*` + the narrow
    `!.pi/.telemetry/sessions.jsonl` exception + `# 1030:` comment (refusing the
    bare negation: git never descends into an ignored directory — D8).
  - docs currency: `docs/workflow/SETUP.md` (the git hooks table, per-clone
    opt-in install route), `packages/agentic-workflow/README.md` (the
    `telemetry hook-install` command row), `docs/generated/code.md` regenerated,
    and `docs/workflow/TELEMETRY.md` tightened from 100/1374 back inside its
    83/1106 budget (P2's docs addition had overrun it; the P3 crate suite caught
    `check-skill-context.test.ts` red — re-tighter, no budget re-pin).
- Decisions: D8 (the gitignore narrowing mechanics), D9 (the install route is the
  explicit opt-in installer; no `telemetry.preCommitHook` config key this phase —
  the spec's Future cost defers it, config-policy) in unit decisions.md.
- Commits: red `63222f784` · cases `be38f1e3a` · green `2ce5039ed` ·
  end-to-end case `7058f1e05` · docs `3cc542c23` · evidence `fc8e01e2c` ·
  fixture-identity fix `d41756fc4` (+ justification record) · gate E21 `c9668d6db`.
- Checks: hook suite 9/0 exit 0; crate 206/206; pi package 1405/0; typecheck
  exit 0; structural-sibling-pins exit 0; red-first 48 pairs 0 findings PASS;
  `local-gate --jobs 4 --no-bail` all green except the pre-existing
  `tests/corpus-delta-check.test.ts` failure (fails on base `a2d810a7e`).
  The gate first named `tests/git-config-writes.test.ts` (6 findings: the new
  suite's fixture called `git config user.email/user.name`); fixed to per-invocation
  `-c` flags (the local-gate suite's `FIXTURE_IDENTITY` pattern), no assertion
  changed.
- Known limitation for the successor: the hook stages from the reconstructor's
  own dedup guard (`added: 0` → nothing staged); `tool_ms` stays reconstructed-only
  until an S3 live emitter lands (E12/D7, the O4 cross-check input for P4). The
  `telemetry.preCommitHook` config posture and any auto-install route stay
  deferred (Future cost; config-policy four questions at the next config addition).
- Handoff: baton `Legs: 3 → 4`, `Phase: P4`; leg 4 = P4.

## Leg 4 (P4 + coherence review — close-out)

- What: P4 executed and the coherence review done in this leg.
  - O4/S3 gap closed at the live side: `packages/pi-agentic-workflow/src/extension/telemetry-wiring.ts`
    writes one `pi-workflows:tool-timing` entry per finished tool call (the carrier
    `reconstructRecord()` sums) and `packages/pi-agentic-workflow/src/session-telemetry.ts`
    carries `tools_by_name` on the JSONL tail. Red `d57f84922`, green `df7e081f4`.
  - AC4 cross-check run (E24): `tool_ms` 2000=2000, `started_at`/`ended_at`/`duration_ms`
    agree, `tools_by_name` agrees; `turns` and `model_ms` named as differing (D10).
  - AC1–AC10 sweep (E25), gate receipt (E26), `ceremony-re-measure` ran (advisory).
  - Coherence review (E27): two doc-accuracy fixes `f5ecf4858` (`hook-install.ts`
    docstring → its real suite; AC4 row names the differing fields). No blocker.
  - Close-out ladder: merged `origin/main` (cleared the pre-existing
    `corpus-delta-check` failure — `ef0b93d1a` compacted the base pin) → full gate
    PASS 21 steps; pushed; PR #1114 opened (`Closes #1030`); `review-receipt emit`
    current at the reviewed head.
- Decisions: D10 (O4 closed at the live side, not by narrowing the claim) in
  decisions.md.
- Commits: red `d57f84922` · green `df7e081f4` · P4 evidence `c1391df7d` · review
  fixes `f5ecf4858` · merge `a0c74282a` · leg 4 record `0fe8e541a`.
- Checks: gate `PASS — 21 steps` at `a0c74282a`; pre-push gate PASS; pi suite
  1411/0; crate 206/206; hook suite 9/0; `relay check` PASS (Complete);
  `relay closeout` PASS (receipt current, `/audit-pr` next).
- Handoff: relay Complete. Next is the owner's `/audit-pr` on PR #1114.
