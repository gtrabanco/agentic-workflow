---
type: feature
scope: standard
---

# 1030 — telemetry-durable-sample-capture

> One-line: make the telemetry sample durable for long-lived hosts — a settled-run
> write for bash-driven sessions and a git pre-commit hook that reconstructor-writes
> the two telemetry carriers into the commit that produced them.

## Issue

`#1030` — tracked issue in the project's forge
(https://github.com/gtrabanco/agentic-workflow/issues/1030). The PR closes it via
`Closes #1030`. Hard dependency #1045 (TypeScript conversion) reads `closed` on
the forge — satisfied.

## Specs

Requirements quoted verbatim from the issue. Later corrections are appended
under their own id and never rewrite an id.

**S1 — Settled-run ledger write: the sample leaves memory regardless of dispatch route.**
> **A — Settled-run ledger write (the broad fix):** the sample leaves memory at every `agent_settled` *and* is composed whenever the session has measurable work, regardless of whether the unit came from the command registrar, the runner door, a git-hinted path, or the worktree identity. The path that today produces "tool-only session, no unit, no accumulator" must produce a (possibly unattributed-but-staged) sample instead of nothing.

**S2 — Pre-commit hook: the capture net.**
> **B — Pre-commit hook (the capture net):** a `pre-commit` hook (installed alongside the existing gate hook pattern — `scripts/local-gate.mjs --install-hook` is the precedent, with its `HOOK_MARKER` discipline) that:
> - runs the telemetry reconstructor (`runner telemetry reconstruct write` / the crate's own entry) at commit time,
> - stages only the two telemetry carriers (`docs/workflow/TIER_COST.md`, `.pi/.telemetry/` JSONL) into the in-flight commit, never other files,
> - silently no-ops when the stores are already current (idempotent — the same dedup guard the ledger writer owns),
> - never blocks a commit on a reconstructor failure: the hook reports to stderr and returns exit 0 (telemetry is a best-effort signal, not a gate), so it is **not** one of the gate's enforcement steps.

**S3 — Reconstructor reads every field the transcript actually carries.**
> This unit extends `reconstructRecord()` to read all of it (with the same conservative rule: a field the transcript kind does not carry stays `null`, never a zero), and — where the live wiring is missing the event that would carry the same datum for a live emission — **adds the missing Pi event listener** so the live sample and the reconstructed sample carry the same detail.

**S4 — Lifecycle/flow statistics, 100% programmatic (C2), riding the JSONL tail.**
> These lifecycle stats ride the **JSONL tail only** (the #855 tail fields accept richer detail without touching the `tier-cost@2` ledger grammar); the ledger row keeps its scored columns unchanged. ... **No model in the extraction loop.** Every stat answers from fixed markers, tool names and tool-call args the workflow already emits.

**S5 — Aborts classified into the closed classes; `stall_ms` is a separated budget (C3).**
> Stall/wait time is a separated budget (`stall_ms`): a failed turn's wait (retry gaps, post-abort gaps) is captured from timestamp distances, carries its cause class and bounded error text, and is never merged into `model_ms` or counted as feature-elaboration time.

**S6 — Honest docstring claims; a claimed-absence is re-verified at implementation time.**
> The "what a transcript does not carry" docstring claim is corrected to match the transcript formats that exist today; a claimed-absence must be re-verified at implementation time, not inherited from prose.

## Impact

- **Callers/consumers changed:** `packages/pi-agentic-workflow/src/extension/telemetry-wiring.ts` (accumulator construction widened beyond `noteCommand` — the runner door and git-hinted paths must compose a sample too), `packages/pi-agentic-workflow/src/session-telemetry.ts` (new listeners + a sample with tool/turn detail), `packages/agentic-workflow/src/telemetry/reconstruct.ts` (read `pi-workflows:tool-timing`, the session window, executed `mcp__` names, abort classes, stall gaps).
- **What stops being true:** reconstruct.ts's docstring "a transcript has no branch, no PR, no tool durations and no command log" — verified false for pi-workflows transcripts (`tool-timing` events exist with `durationMs`, `startedAt`, `completedAt`; S6). `mcps: null` "never executed in a transcript" is also false (executed `mcp__nan_search__web_search` found with `role: toolResult` + `toolName`). Both prose claims are corrected in the same change.
- **Gitignored carrier tension (the ask Q1):** the JSONL store `.pi/.telemetry/` is gitignored by design (`#504 S3`), but S2 stages it into commits. The design decision resolves this for this repo (Q1).
- **Long-lived host shape unchanged:** `session_shutdown` stays the teardown flush; `agent_settled` stays the boundary — the unit adds composition routes, not a new boundary.
- **Not the gate's business:** the hook is best-effort (exit 0 on reconstructor failure), never an enforcement step (S2).

## Surfaces

- docs
- packages/agentic-workflow
- packages/pi-agentic-workflow
- scripts

## Integration surfaces

| Surface or consumer | Wiring this unit delivers | Status |
|---------------------|--------------------------|--------|
| `.git/hooks/pre-commit` (per-clone, opt-in) | enabled-dev + `installHook: true` auto-installs via the CLI's `--install-hook`, `HOOK_MARKER` discipline, with a `telemetry.preCommitHook` config posture | planned |
| `runner telemetry reconstruct write` | the hook's engine, invoked in-process from the re-entrant crate entry (no shell) | planned |
| `tier-cost@2`/`@3` ledger + `.pi/.telemetry/sessions.jsonl` | the hook stages exactly these two carriers when they changed | planned |
| live wiring ↔ reconstruct | one extraction contract, two producers (fields answer for both or named honestly) | planned |

## Non-functional requirements

| Requirement | Applies to | Status |
|-------------|-----------|--------|
| observability | every telemetry write reports via `notify`/stderr; hook failures to stderr, commit proceeds | covered — S2/S6 design |
| error states | a reconstructor failure never blocks the commit (exit 0); sink refusals stay latched per sink | covered — S2 |
| performance | the hook runs one in-process reconstruct over changed transcripts; silent no-op when current | covered — reconstruction is transcript-bounded |
| security-by-default | the hook stages only the two telemetry carriers, never other files; no shell interpolation | covered — S2 |
| i18n-and-copy | stderr lines in the crate's existing English receipts | covered |

## Retirements

Strictly additive unit — no surface is removed. Computed inventory: `runner
residual-classify --inventory --base <base-rev>` planned at the plan-freeze;
anticipated rows (new hook script, config keys) carry these planned consumers:
`decisions.md` `residual-promise@1` (below) pre-declares them per
`residual-promise@1`'s rule.

## Non-goals

Issue §Out of scope, verbatim: no host-specific shutdown handling; no
`tier-cost@2`/`@3` grammar or column changes; no re-attribution of this repo's
existing `unit: null` rows; no replacement of the gate's pre-push hook or
widening of its offline subset; no timing mechanism beyond the listeners this
unit wires. Additionally (the AC's own rule): no credit-priced cost join (C4's
provider usage report) unless the owner decides a grammar for it — the corpus
evidence for the join ships as *evidence*, not as a producer.

## Risk tier

- **Tier** — `standard` · **Task Size** — understood / contained / resumable-from-diff
- **Named high-risk item** — none — not a high-tier unit
- Classified 2026-12-22 by `runner ceremony tier classify --paths
  packages/pi-agentic-workflow,packages/agentic-workflow,scripts,docs` →
  `standard`, `signals: []`.

## Future

none — the issue's deferred ideas ride §Out of scope (C4 cost-in-money, the
pi-web-shutdown equivalent rejected as option C), already bounded by
non-goals; nothing new was deferred during the lane.

## Future cost

- The pre-commit hook is an install-time surface: `docs/workflow/SETUP.md` must name the install route (the docs step owns the row); `$AG_WF_HOOKS` / `hooks.preCommit` config keys bind future config-policy questions (the four config questions at the next config addition).
- `stall_ms` and the tail fields are #855's tail contract extended: a consumer (e.g. #1074) reads them from the JSONL only.

## Applicable tests

Declared: sibling suites red-first beside their module (IR4) —
`packages/pi-agentic-workflow/test/session-telemetry.test.mjs` +
`extension-telemetry-wiring.test.mjs` (composition routes, tail fields, stall
classification), `packages/agentic-workflow/test/telemetry-reconstruct.test.ts`
(transcript reads: tool-timing, window, executed mcps, abort classes), and a
sibling suite for the hook script. Validator: `bun test <suite>` exits 0; the
root gate `bun scripts/local-gate.ts` exits 0 at the unit's own head.

## Known pre-existing issues

- `runner batch-scheduler --no-state` refuses this repo (`batches[0].lanes exceeds 100`, 2026-12-22) — environmental; does-not-affect (collision was checked by name instead).
- Engram probe `degraded` (session-ambiguity, 2026-12-22) — does-not-affect this unit's memory writes.
- The empty-ledger auto-fill merge-only behaviour (#855 S11) — affects: it is why the JSONL stayed unattributed on this checkout; resolved by this unit's design (composition fix), not patched blindly.

## Tasks

- P1 — Compose the sample on every route: widen accumulator construction (runner door `agentic_workflow_run`, git-hinted attribution fallback → unit when resolvable, worktree identity, tool-only sessions → honest unattributed sample with `unit: null`); extended sample carries the C2 lifecycle tail + `stall_ms` + abort classes (validator: `bun test packages/pi-agentic-workflow/test/session-telemetry.test.mjs` exits 0 after new suites land red-first)
  (Implements: S1, S3, S4, S5)
  - Relevant files: packages/pi-agentic-workflow/src/session-telemetry.ts, packages/pi-agentic-workflow/src/extension/telemetry-wiring.ts, packages/pi-agentic-workflow/src/extension/workflow-tools.ts, packages/pi-agentic-workflow/src/extension/index.ts, packages/pi-agentic-workflow/test/session-telemetry.test.mjs
- P2 — Reconstructor reads the transcript's real fields: `pi-workflows:tool-timing` (+ per-tool record for the JSONL tail), session window (`started_at`/`ended_at`/`duration_ms` from first/last entry timestamps), executed `mcp__` names (fix the INV-009-style category when toolResult persists `toolName`), abort classification `{cancel-signal, provider-retryable, hard-failure}` from `stopReason`+`errorMessage`, `stall_ms` from timestamp-gap waits; docstring claim correction (S6); no model in the loop (validator: `bun test packages/agentic-workflow/test/telemetry-reconstruct.test.ts` exits 0 after the suite lands red-first)
  (Implements: S3, S4, S5, S6)
  - Relevant files: packages/agentic-workflow/src/telemetry/reconstruct.ts, packages/agentic-workflow/test/telemetry-reconstruct.test.ts
- P3 — Pre-commit hook + install route: hook body (in-process reconstruct → stage only the two carriers → idempotent no-op when current → stderr report + exit 0 on failure), installed via the CLI alongside the gate hook pattern (`HOOK_MARKER` discipline, per-clone opt-in), resolve Q1 (JSONL gitignore); suite red-first (validator: `bun test scripts/telemetry-precommit-hook.test.mjs` exits 0; live-repo AC2/AC3 check per Evidence)
  (Implements: S2)
  - Relevant files: scripts/telemetry-precommit-hook.mjs, scripts/telemetry-precommit-hook.test.mjs, packages/agentic-workflow/src/telemetry/hook-install.ts, docs/workflow/SETUP.md (install row)
- P4 — Verification: AC sweep (AC1–AC10 per Evidence), diff guard, gate receipt at the unit's own head, `runner ceremony-re-measure` recheck on the fresh stores (validator: `bun scripts/local-gate.ts` exits 0)
  (Implements: S1, S2, S3, S4, S5, S6)
  - Relevant files: docs/features/1030-telemetry-durable-sample-capture/SPEC.md

### Planning evidence

| id | claim | evidence | source | confidence |
|---|---|---|---|---|
| PE-01 | `agent_settled`+`session_shutdown` are wired; a session without a unit builds no accumulator, so bash-driven sessions emit nothing | telemetry-wiring.ts build() returns null when unit===null; noteCommand is the only noteCommand caller paths (extension/index.ts:541,285,582) | `packages/pi-agentic-workflow/src/extension/telemetry-wiring.ts:187-206` | confirmed |
| PE-02 | Ledger `@2`/`@3` accepts `unit: null` (text cell), counts digits-only | ledger.ts:331-343 text cells keep the historical `null` literal for text cells; INTEGER_COLUMNS excludes `unit` | `packages/agentic-workflow/src/telemetry/ledger.ts:331-343` | confirmed |
| PE-03 | Transcripts carry tool-timing (`customType: pi-workflows:tool-timing` with toolCallId/toolName/startedAt/completedAt/durationMs/isError) | corpus probe 2026-12-22 (108 hits in biggest session) | `~/.pi/agent/sessions/2026-12-16T23-56-54-….jsonl` | confirmed |
| PE-04 | Executed `mcp__` tool results persist `toolName` (three hits, `role: toolResult`) | corpus probe 2026-12-22 | `~/.pi/agent/sessions/--home-agent-projects-librechat--/…jsonl` | confirmed |
| PE-05 | `.pi/.telemetry/` is gitignored by design (#504 S3) | `.gitignore:38-40` | `.gitignore:38-40` | confirmed |
| PE-06 | Existing transcripts' tool windows + windowing dates: reconstruct.ts currently derives neither | reconstruct.ts: start/end written by the live sink only; record keeps nulls | `packages/agentic-workflow/src/telemetry/reconstruct.ts:690-704` | confirmed |

### Obligations

| obligation-id | authority-source | affected-use-case-or-invariant | phase | task | implementation-owner | validator | required-evidence | status |
|---|---|---|---|---|---|---|---|---|
| OB-1 | S1 | a bash-only session still composes a sample (worktree identity honest, `unit: null` when evidence is absent) | P1 | P1 | lane | AC1 check (below) | Evidence row | pending |
| OB-2 | S2 | hook stages only the two carriers; never blocks a commit | P3 | P3 | lane | AC2/AC3 + suite | Evidence rows | pending |
| OB-3 | S5 | honest-accounting invariant: `stall_ms` separated, never absorbed into `model_ms` | P1/P2 | P1, P2 | lane | suite asserts | Evidence row | pending |
| OB-4 | S3/S6 | live sample and reconstructed sample carry the same fields for the same session (or named honestly) | P2 | P2 | lane | cross-check in P4 | Evidence row | pending |
| OB-5 | decision D2 | JSONL carrier handling per Q1's owner decision | P3 | P3 | lane | Evidence row | Evidence row | pending |

## Triaged steps

> Paste the `## Triaged steps` block from `runner unit-route --triage <slug>`
> here verbatim after re-triage on the filled doc (pending — run at the end of
> the fused pass).

## Findings

OPEN rows only: a row a review persisted as fix-now work and no fold has closed
yet. A folded row leaves this table and becomes a `## Log` line.

| id | S# / file:line | axis | severity | impact | class | route |
|---|---|---|---|---|---|---|

## Log

- **L1** — 2026-12-22, the request, verbatim:
  ```
  --from-issue #1030
  ```
- **E1** — 2026-12-22, `runner ceremony tier classify --paths packages/pi-agentic-workflow,packages/agentic-workflow,scripts,docs` · exit 0 · tier `standard`, task_size understood/contained/resumable, `signals: []`.
- **E2** — 2026-12-22, `runner memory probe` · exit 0 · MEMORY PROBE — degraded (session-ambiguity failed:doctor-error; 21 findings) — record and keep working.
- **E3** — 2026-12-22, `runner unit-doc 1030-telemetry-durable-sample-capture create` · exit 0 · unit-doc-template@1 receipt pass (Before: empty · After: 52787055).

## Next

Run the ask stage (decisions.md), freeze ACs, re-run triage on the filled doc.

## References

- Issue #1030 (`Closes #1030`); depends (closed) #1045; cluster: #855, #947, #976, #624, #383, #623, #727.
- `docs/pre-spec/2026-12-22-1030-telemetry-durable-sample-capture.md`
- `docs/workflow/TELEMETRY.md` (docs step owns the corrected claims row)
