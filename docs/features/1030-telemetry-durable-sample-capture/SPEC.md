---
type: feature
scope: standard
ac-hash: fb29cad1e0725d2054db4f937d40db38f2aa3490ff1dc7278bc99c5893f36370
---

# 1030 — telemetry-durable-sample-capture

> One-line: make the telemetry sample durable for long-lived hosts — a settled-run
> write for bash-driven sessions and a git pre-commit hook that reconstructor-writes
> the two telemetry carriers into the commit that produced them.

```text
doc-provenance@1
written_by: agentic-workflow@5.1.0-canary.20261220.1
schema: @gtrabanco/agentic-workflow-schema@5.1.0-canary.20261220.1
format: unit-doc@1
grammars: {"obligations":1,"unit-doc":1}
created_by: {"tool":"pi (pi-web session)","model":{"name":"GLM","version":"5.3 Flash (unlimited:z.ai/glm-5.3-flash via qdiv0)"},"reasoning_effort":"xhigh"}
```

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
- **D1 (staging posture, re-confirmed 2026-12-25):** the hook stages **both carriers** — the ledger and the session JSONL. The interim ledger-only posture (owner-reported staged residue, 2026-12-25) was superseded the same day by the owner's session-store re-classification: the telemetry a change produces is part of that change, so `.pi/.telemetry/sessions.jsonl` is the `auto` zone (machine-ledger `MACHINE_LEDGER_CLASSES`), never `out-of-scope`. The staged-residue complaint was the hook-fails-the-mechanical-commit bug (fixed in the same change: the mechanical commit runs with `AGENTIC_WORKFLOW_SKIP_TELEMETRY_HOOK=1`), not the staging posture.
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

## Acceptance criteria

Numbered from the issue's own ACs, each tied to its user scenario and validator:

- **AC1** — A session that runs the workflow only through bash still produces a sample whose identity is honest: composition covers the runner door and git-hinted/worktree routes, `unit: null` when attribution evidence is absent (issue AC; scenario: an operator drives the gate + `bun test` in one long-lived pi-web session and the next settled run appends a row to the JSONL).
- **AC2** — A commit made with the hook installed carries its own telemetry deltas in the same commit (`git show --stat` includes the ledger row delta; scenario: the operator commits after a working session and the diff lists `docs/workflow/TIER_COST.md` staged by the hook).
- **AC3** — The hook is idempotent: a second commit with no new work adds no duplicate row (the ledger writer's session-dedup guard holds).
- **AC4** — The live sample and the reconstructed sample of the same session carry the same fields — `tool_ms`, `started_at`, `ended_at`, `duration_ms` answer for both producers, or the record names honestly why one cannot (verified by the P4 cross-check).
- **AC5** — A stuck session is diagnosable from the JSONL alone: the reader names the tool/turn where wall-clock time went (per-tool record + `stall_ms` with cause class and bounded error text).
- **AC6** — Aborts are counted and classified into the closed classes {cancel-signal, provider-retryable, hard-failure} from `stopReason` + `errorMessage` keywords only; cancel-signal is never subdivided.
- **AC7** — Every C2 lifecycle statistic is extractable with fixed markers/tool names/tool-call args alone; extraction code never invokes a model; a unit's session record answers how it started, ran, reviewed, closed from the JSONL without opening the transcript.
- **AC8** — The "what a transcript does not carry" docstring claims are corrected to match today's transcript formats (verified by the P2 suite asserting the corrected reads).
- **AC9** — A reconstructor failure inside the hook reports to stderr and the commit proceeds (tested in the hook suite).
- **AC10** — No grammar / tier-cost block change: `tier-cost@2` (this repo's declared contract) stays untouched; richer readings ride the JSONL tail only.
- **AC11** — New suites land red-first beside their module; `bun scripts/local-gate.ts` exits 0 at this unit's own head (discriminated-at records on the E lines).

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
| O1 | S1 | a bash-only session still composes a sample (worktree identity honest, `unit: null` when evidence is absent) | P1 | P1 | lane | AC1 check (below) | Evidence row | verified |
| O2 | S2 | hook stages only the two carriers; never blocks a commit | P3 | P3 | lane | AC2/AC3 + suite | Evidence rows | verified |
| O3 | S5 | honest-accounting invariant: `stall_ms` separated, never absorbed into `model_ms` | P1/P2 | P1, P2 | lane | suite asserts | Evidence row | verified |
| O4 | S3/S6 | live sample and reconstructed sample carry the same fields for the same session (or named honestly) | P2 | P2 | lane | cross-check in P4 | Evidence row | verified |
| O5 | decision D1 | JSONL carrier handling: stage both carriers (narrow gitignore exception, one file) | P3 | P3 | lane | suite + AC2/AC3 checks | Evidence rows | verified |

## Triaged steps

> Pasted verbatim from `runner unit-route --triage 1030-telemetry-durable-sample-capture` (2026-12-22, on the filled doc — the skeleton's earlier read was a sample-of-nothing artifact; AC-hash `fb29cad1…` unchanged).

```text
TRIAGE — 1030-telemetry-durable-sample-capture (feature)
Steps: research, design, plan, implement, tests, evidence, review, docs
Tiers: research: cheap, design: strong, plan: cheap, implement: cheap, tests: strong, evidence: strong, review: strong, docs: cheap
Skipped: release: small scope
Budget: strong
Fused: design + plan — one investigate→orient→ask→decide pass, carriers separated (activity-fusion@1)
relay: bootstrap-needed — no packet at .agentic-workflow/relays/1030-telemetry-durable-sample-capture
relay-seam: ask (relay.seam; absent = relays) — the question stays open
relay-next: create .agentic-workflow/relays/1030-telemetry-durable-sample-capture/ (charter → docs/features/1030-telemetry-durable-sample-capture/SPEC.md) · ASK the owner: relay legs, or inline `/execute-phase 1030-telemetry-durable-sample-capture P1` · STOP for the answer · on "relay" set `State: Active` in .agentic-workflow/relays/1030-telemetry-durable-sample-capture/status.md then agentic_workflow_dispatch_relay(packet: ".agentic-workflow/relays/1030-telemetry-durable-sample-capture", leg: "1") as the final action · legs: 5 = 4 phases + 1 coherence review · final duty (coherence-review leg): push the branch, open the PR with `Closes #<issue>` and the unit doc as verification record, post the `/review-change` receipt at the PR head, record `Review: receipt current at <40-hex>[ · pr <url>]`, and run `runner relay check 1030-telemetry-durable-sample-capture` to PASS before writing `State: Complete`
```

Research/design/plan ran inline in this conductor session (the fused pass, E1–E4 + D1–D3 above); research was folded into design's provenance search — every claim it would have researched carries a tier-0 receipt (sources.md). Execution runs as relay legs per D2.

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
- **E4** — 2026-12-22, AC-freeze hash · `fb29cad1e0725d2054db4f937d40db38f2aa3490ff1dc7278bc99c5893f36370` recorded as `ac-hash:` (sectionText semantics; discriminated-at: designed at this head).
- **D1** — 2026-12-22, staging posture — owner's own words in the issue decide (solution B + AC2): stage both carriers; JSONL via a narrow gitignore exception. recorded in decisions.md · scope unit-only.
- **D2** — 2026-12-22, execution route — owner answer: relay legs. packet bootstraps after re-triage; decisions.md D2 · scope unit-only.
- **D3** — 2026-12-22, charter reads (`Active objective`, `Standing requirements`) → slot absent ×2 (E-record in sources.md INV-014); the lane states the alignment it can: this unit advances the charter's named "Repo purpose" line (the deterministic runner that applies the flow in order) — telemetry is how that runner is measured. No new standing obligation invented.
- **E5** — 2026-12-22, P1 red commit `41c2b37d6` — `bun test packages/pi-agentic-workflow/test/telemetry-wiring.test.ts` · exit 1 · 4 new cases failed, 29 pre-existing passed: `a session that never named a unit still composes an honest unattributed sample`, `a git-hinted unit-doc write attributes the sample when no command named a unit`, `a git hint that names no existing unit leaves the sample honest: unit null, never invented`, `a phase-only command composes the sample and keeps the phase while the unit stays honestly null` (composition did not exist yet — the accumulator was built only after a unit-scoped command).
- **E6** — 2026-12-22, P1 red commit `63e3316b4` — `bun test packages/pi-agentic-workflow/test/session-telemetry.test.ts` · exit 1 · 6 new cases failed, 37 pre-existing passed: `a failed turn is classified into the closed abort set…`, `a clean session states the abort counts as measured zeros…`, `stall time is a separated budget…`, `bounded error text is capped…`, `the tail never touches a scored cell…`, `a disabled lifecycle stat is absent in the tail…` (no tail existed yet).
- **E7** — 2026-12-22, P1 green commit `2ba2fc64b` — `bun test packages/pi-agentic-workflow/test/telemetry-wiring.test.ts test/session-telemetry.test.ts test/auto-log-session-wiring.test.ts` · exit 0 · 92 pass / 0 fail; the shipped-path AC1 case and the JSONL-tail case land in `a6538f7cd` (observed red during development before the source commit: no sample appended while the wiring composed at `session_start` only after a command).
- **E8** — 2026-12-22, P1 package suite — `bun test packages/pi-agentic-workflow/test/*.test.{mjs,ts}` · exit 0 · 1405 pass / 0 fail across 113 files; `bun test packages/agentic-workflow/test/telemetry-*.test.ts` · exit 0 · 74 pass / 0 fail; `bun test packages/agentic-workflow-schema/test/telemetry.test.ts` · exit 0 · 17 pass / 0 fail.
- **E9** — 2026-12-22, P1 gate — `bun scripts/local-gate.ts --jobs 4 --no-bail` · exit 1 · every step green except the pre-existing `tests/corpus-delta-check.test.ts` failure (fails on base `a2d810a7e` too: two corpus files already inside the integrated base) — unrelated to this unit's diff.
- **E10** — 2026-12-22, P2 red commit `2ee6d7bb0` — `bun test packages/agentic-workflow/test/telemetry-reconstruct.test.ts` · exit 1 · 7 new cases failed, 33 pre-existing passed (the fixture `session-tail.jsonl`: three `pi-workflows:tool-timing` entries, an executed `mcp__nan_search__web_search` toolResult, `stopReason` `error`/`aborted` with `errorMessage`, a 13s gap after the 429).
- **E11** — 2026-12-22, P2 green commit `7a7cff528` — `bun test packages/agentic-workflow/test/telemetry-reconstruct.test.ts` · exit 0 · 40 pass / 0 fail; `bun run --cwd packages/agentic-workflow test` · exit 0 · 206/206 suites; `bun test packages/pi-agentic-workflow/test/*.test.ts` · exit 0 · 1405/0; `bun run --cwd packages/agentic-workflow typecheck` · exit 0.
- **E12** — 2026-12-22, P2 real-store re-verification (S6's own rule, read-only) — corpus probe over `~/.pi/agent/sessions` · 1242 transcripts, 9926 `pi-workflows:tool-timing` entries (none malformed, fields toolCallId/toolName/startedAt/completedAt/durationMs/isError), 4 executed `mcp__` toolResults, `stopReason` distribution `toolUse 8133 / aborted 251 / stop 186 / error 204 / length 1`; `telemetry reconstruct samples --project <this worktree>` answered all three worktree sessions with `started_at`/`duration_ms` measured and `tool_ms: null` (the `telemetry-wiring.ts:416` listener sets `toolMs` without emitting a `tool-timing` entry — an S3 finding for P4, NOT P2's scope, recorded in decisions D7).
- **E13** — 2026-12-22, P2 gate — `bun scripts/local-gate.ts --jobs 4 --no-bail` · exit 1 · every step green except the pre-existing `tests/corpus-delta-check.test.ts` failure (the same two corpus files inside the integrated base as E9); the earlier `tests/golden-fixture.test.ts` transient (`DOC_DEGRADATIONS` from a racing schema build) did not reproduce on the second run.
- **E14** — 2026-12-22, P3 red commit `63222f784` — `bun test tests/telemetry-precommit-hook.test.ts` · exit 1 · module missing (`Cannot find module '../scripts/telemetry-precommit-hook.ts'`) — the hook contract (body marker, carriers, staging) had no implementation.
- **E15** — 2026-12-22, P3 cases commit `be38f1e3a` — `bun test tests/telemetry-precommit-hook.test.ts` · exit 1 · module still missing: install idempotence, foreign-hook refusal, JSONL gitignore exception, AC9 fail-open.
- **E16** — 2026-12-22, P3 green commit `2ce5039ed` — `bun test tests/telemetry-precommit-hook.test.ts` · exit 0 · 8 pass / 0 fail (hook body, carriers, stageCarriers only-carriers + no-op, install idempotence, foreign refusal, gitignore exception, AC9 fail-open).
- **E17** — 2026-12-22, P3 end-to-end case commit `7058f1e05` — `bun test tests/telemetry-precommit-hook.test.ts` · exit 0 · 9 pass / 0 fail (AC2/AC3: the installed hook stages its two carriers into the commit, a second commit with no new work appends no duplicate row). Live fixture confirmation: the installed body in a throwaway checkout made `git show --stat` list `docs/workflow/TIER_COST.md` and `.pi/.telemetry/sessions.jsonl`.
- **E18** — 2026-12-22, P3 docs commit `3cc542c23` — `bun packages/agentic-workflow/bin/agentic-workflow.ts skill-context --documents` · exit 0 · `docs/workflow/TELEMETRY.md` 80 lines / estimate 1106 (within its 83/1106 ceiling — P2 had pushed it to 100/1374 and the P3 crate suite caught the budget failure; the page was tightened, no budget re-pin). `docs-generate` regenerated `docs/generated/code.md` (+1 script row); `local-gate --only docs-generated-projection,secret-scan,skill-context-budgets,typecheck` PASS.
- **E19** — 2026-12-22, P3 suite checks — `bun run --cwd packages/agentic-workflow test` · exit 0 · 206/206 suites; `bun test packages/pi-agentic-workflow/test/*.test.ts` · exit 0 · 1405/0; `bun run --cwd packages/agentic-workflow typecheck` · exit 0; `bun scripts/structural-sibling-pins.ts` exit 0; `bun scripts/red-first.ts` 48 pairs · 0 findings · PASS.
- **E20** — 2026-12-22, P3 install route live check — `runner telemetry hook-install --repo <throwaway>` installed `.git/hooks/pre-commit` (mode 0755, `HOOK_MARKER`), wrote the narrow `.gitignore` exception (`.pi/.telemetry/*` + `!.pi/.telemetry/sessions.jsonl` + `# 1030:` comment), idempotent on a second run; `--help` prints the usage.
- **E21** — 2026-12-22, P3 gate — `bun scripts/local-gate.ts --jobs 4 --no-bail` · exit 1 · every step green except the pre-existing `tests/corpus-delta-check.test.ts` failure (same two corpus files inside the integrated base as E9/E13). It first named `tests/git-config-writes.test.ts` (6 findings, the suite fixture's `git config user.email/user.name`); fixed to per-invocation `-c` identity flags (the local-gate suite's own `FIXTURE_IDENTITY` pattern, commit `d41756fc4`, no assertion changed) and the gate is green again.
- **D8** — 2026-12-22, P3 JSONL gitignore exception requires narrowing `.pi/.telemetry/` to `.pi/.telemetry/*` first (git does not descend into an ignored dir); recorded in decisions.md · unit-only.
- **D9** — 2026-12-22, P3 install route is the explicit opt-in installer (`telemetry hook-install` + `scripts/telemetry-precommit-hook.ts --install-hook`), no `telemetry.preCommitHook` config key this phase (config-policy; the spec's Future cost defers it) · decisions.md · unit-only.
- **E22** — 2026-12-22, P4 O4 cross-check (the S3 finding D7 carried) — red commit `d57f84922` · `bun test packages/pi-agentic-workflow/test/telemetry-wiring.test.ts` · exit 1 · 4 new cases failed on the live side: no per-tool breakdown, no `pi-workflows:tool-timing` entry, no error-tool entry, no unpaired-end entry (the wiring set `toolMs` from `tool_execution_end` without emitting the carrier the reconstructor sums).
- **E23** — 2026-12-22, P4 O4 green commit `df7e081f4` — `bun test packages/pi-agentic-workflow/test/telemetry-wiring.test.ts` · exit 0 · 39 pass / 0 fail; the live wiring now writes one `pi-workflows:tool-timing` entry per finished tool call (`toolCallId`, `toolName`, `startedAt`, `completedAt`, `durationMs`, `isError`; a host with no `appendEntry` is a no-op) and carries `tools_by_name` on its JSONL tail (`{"bash":300,"read":200}` — the D6 spelling, absent when no tool ran). `packages/pi-agentic-workflow` suite · exit 0 · 1411 pass / 0 fail across 113 files.
- **E24** — 2026-12-22, P4 AC4 live-vs-reconstructed cross-check (`/tmp` harness, removed) — one session driven through the live wiring and through `reconstructRecord()` over a transcript carrying the wiring's own entries: AC4's four fields agree — `tool_ms` 2000 = 2000, `started_at` 2026-12-22T10:00:00.000Z = same, `ended_at` 10:00:08.000Z = same (with the session's closing entry in the transcript), `duration_ms` 8000 = 8000 — and `tokens` 1500 = 1500, `model` m1 = m1, `tools_by_name` `{"read":2000}` = `{"read":2000}`; the fields the two producers derive differently are named, not equalised: `turns` (live 2 on `turn_end`, reconstructed 3 on every assistant message), `model_ms` (live measures the turn window minus tool time, reconstructed sums the transcript's message `durationMs` — 0 here because this fixture's messages carry none), and the usage corpus (`subcommands`/`skills` are live-only: the reconstructor reads the `<skill name>` tag and the runner door's arg, which this fixture's transcript does not spell).
- **E25** — 2026-12-22, P4 AC sweep (AC1–AC10) — AC1 E7 + `telemetry-wiring.test.ts` composition cases (bash-only session composes, `unit: null` when no evidence); AC2/AC3 E17 (hook stages both carriers; second commit adds no duplicate row); AC4 E24; AC5 `session-telemetry.test.ts` per-tool/stall cases + E23; AC6 `session-telemetry.test.ts` + `telemetry-reconstruct.test.ts` abort cases (closed set, `cancel-signal` never subdivided); AC7 reconstruct.ts has no network/spawn (grep: only regex `.exec`), the C2 stats read from markers alone; AC8 `telemetry-reconstruct.test.ts` corrected-claims case; AC9 E16 (fail-open); AC10 `git diff a2d810a7e..HEAD -- docs/workflow/TIER_COST.md packages/agentic-workflow-schema/src/` is empty (`tier-cost@2` untouched; the tail rides the JSONL line only).
- **E26** — 2026-12-22, P4 gate receipt at the unit's head `df7e081f4` (recorded before this evidence commit) — `bun scripts/local-gate.ts --jobs 4 --no-bail` · exit 1 · every step green except the pre-existing `tests/corpus-delta-check.test.ts` failure (two corpus-delta files — `20261221-1102-pin-drift-fold-review-1.json`, `20261221-1107-receipt-staleness-attribution-review-1.json` — already belong to the integrated base `a2d810a7e`; verified `de71f6329` is an ancestor of the base) — unrelated to this unit's diff. `--only crate-suite-bun,pi-compat-guard` PASS (2 steps, 483s); the remaining 17 non-suite steps PASS. `runner ceremony-re-measure --root .` · exit 0 · 6 pieces `no model measured · cadence due` (advisory only; the fresh stores carry no live row for this checkout, so the re-measure names no candidate).
- **E27** — 2026-12-22, coherence-review leg (fresh context) — whole-relay review against the charter and the ACs: two doc-accuracy fixes landed (`f5ecf4858`): `hook-install.ts`'s docstring named a sibling suite that does not exist (`packages/agentic-workflow/test/telemetry-hook-install.test.ts` → the real `tests/telemetry-precommit-hook.test.ts`), and the AC4 cross-check now names the fields the two producers derive differently (`model_ms`, `turns`, the usage corpus) instead of implying full equality; `docs/workflow/TELEMETRY.md` says the same at 80 lines / 1106 est (its ceiling). Gate at `f5ecf4858`: `bun scripts/local-gate.ts --only root-suite --jobs 4 --no-bail` → every suite green except the pre-existing `tests/corpus-delta-check.test.ts` failure (the same two delta files inside base `a2d810a7e`, E26); `bun test tests/telemetry-precommit-hook.test.ts` 9/0; `skill-context-budgets` PASS; `unit-doc validate` ok. Review verdict: no concrete in-scope blocker remains — AC1–AC10 evidenced (E7/E17/E23/E24/E25), the O4 gap closed at the live side (E22–E24, D10), the gate green but the pre-existing delta test (named, unrelated to this diff).
- **D10** — 2026-12-22, P4 O4 closed at the live side, not by narrowing the claim: the wiring writes the `pi-workflows:tool-timing` entry the reconstructor sums and the `tools_by_name` tail breakdown, so one extraction contract has two producers; `turns` stays a named honest difference (a transcript counts every assistant message). `docs/workflow/TELEMETRY.md` says so at 80 lines / 1106 est, its ceiling (four phrases tightened elsewhere on the page, no budget re-pin) · decisions.md · unit-only.

## Next

P1, P2, P3 and P4 complete. P4 closed the O4 cross-check at the live side (E22–E24, D10), the AC1–AC10 sweep (E25) and the gate receipt (E26 — every step green except the pre-existing `corpus-delta-check` failure). O1/O3/O4 verified; O2/O5 verified in P3. Remaining: the coherence-review leg (whole-relay review against the charter + the unit doc, then the close-out ladder — push the branch, open the PR with `Closes #1030`, post the `/review-change` receipt at the PR head, then `runner relay check 1030-telemetry-durable-sample-capture` PASS before `State: Complete`). The diff-guard breach (`2094 lines > 400 · 35 files > 8` over the four-phase relay branch) is the relay's whole-branch scope, not one phase: each phase landed its own red-first suite and gate (E5–E21).

## References

- Issue #1030 (`Closes #1030`); depends (closed) #1045; cluster: #855, #947, #976, #624, #383, #623, #727.
- `docs/pre-spec/2026-12-22-1030-telemetry-durable-sample-capture.md`
- `docs/workflow/TELEMETRY.md` (docs step owns the corrected claims row)
