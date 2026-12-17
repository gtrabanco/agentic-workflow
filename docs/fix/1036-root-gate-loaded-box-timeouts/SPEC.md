---
type: fix
scope: small
ac-hash: d57bab761d9c6cf4c7381e75fdb52507e34606044e7d24a72d9b34788e69c71f
---

# fix/1036-root-gate-loaded-box-timeouts

> One-line: root-gate suites that cross a declared wall-clock or per-test bound
> under pool load are re-run alone once with the same bounds; a green solo run
> counts PASS, so a standalone-green suite never blocks a push, while a
> deterministic timeout or an assertion failure still fails.

```text
doc-provenance@1
written_by: agentic-workflow@5.0.3
schema: @gtrabanco/agentic-workflow-schema@5.0.3
format: unit-doc@2
grammars: {"findings-table":1,"log-kind":1,"obligations":1,"unit-doc":1}
created_by: {"tool":"pi","model":{"name":"deepseek-v4-flash","version":"deepseek-v4-flash"},"reasoning_effort":"medium"}
```

```text
retention-declaration@1
path | disposition
TASKS.md | trimmable · legacy carrier
PLAN.md | trimmable
progress.md | trimmable · legacy carrier
ACCEPTANCE.md | trimmable · legacy carrier
testing.md | trimmable
CHECKLIST.md | trimmable
BRIEF.md | trimmable
pr-body.md | trimmable
external-verify.md | trimmable
review-findings.md | trimmable
planning-findings.md | trimmable
SPEC.md | kept
decisions.md | kept
known-issues.md | kept
planning-obligations.md | kept
planning-evidence.md | kept
architecture-notes.md | kept
sources.md | kept
research.md | kept
```

## Issue

`#1036` — tracked issue in the project's forge. The PR closes it via
`Closes #1036`. Applied through the owner's local inline workflow: the planning
ledgers are frozen in this folder at cut, no `review-change`/`audit-pr`/fold
cycle runs on this change, and the only machinery this unit runs is the
repository's deterministic gate (owner instruction, `## Log` L1).

## Specs

Verbatim requirements from the issue body (`gh issue view 1036`), one ask each.

**S1 — the loaded-box push succeeds under the hook default.**
> `bun scripts/local-gate.mjs --jobs auto` (the pre-push hook's default) exits 0 on a host with 2–5 concurrent sessions.

**S2 — wall advisory stays report-only and timeout never blocks a standalone-green suite.**
> The wall advisory stays report-only; the timeout class never blocks a push whose suites are standalone-green.

**S3 — no weakened assertion; bounds re-measured, never widened to taste.**
> No assertion may be weakened to pass (IR3); bounds are re-measured under declared load, never widened to taste (the allowlist's own rule).

**S4 — the declared suite wall bound and its allowlist home.**
> The per-suite wall bound is 120 s; a suite declaring more does so in `scripts/test-timeout-allowlist.json` with its reason and cost.

## Acceptance criteria

Frozen at the cut; the `ac-hash:` frontmatter line is this section's SHA-256.

1. **S1 — a standalone-green timeout passes the gate.** `bun test tests/run-root-suite.test.mjs` exits 0 with the timeout-retry contract cases — an external `SUITE TIMEOUT` or an inner per-test timeout is deferred out of the pool failure path, re-run alone once with the same declared bounds, and a green solo retry is reported `PASS` with the run exiting 0, proven both with the scripted spawn and by an end-to-end fixture whose first attempt times out and whose solo retry passes.
2. **S2 — the timeout class never blocks a standalone-green push; wall advisory stays report-only.** The same suite exits 0 with the `--bail` case (a pending timeout does not abort the pool while other suites still run) and the red-retry case (a solo retry that fails still yields a named timeout verdict and a non-zero exit); `bun test tests/local-gate.test.mjs` exits 0 with the wall-report over-budget case unchanged.
3. **S3 — no assertion weakened and no bound widened.** `git diff --exit-code origin/main -- scripts/test-timeout-allowlist.json` exits 0 (no allowlist bound changed), and `bun test tests/run-root-suite.test.mjs` exits 0 with the deterministic-timeout, per-test-timeout, assertion-failure and memory-cap classification cases proving the retry reuses the original bounds and only timeout outcomes are retried.
4. **S4 — the 120 s wall and the allowlist declaration hold.** `bun test tests/run-root-suite.test.mjs` exits 0 with the shipped allowlist and `suiteBudgetFor`/`testBudgetFor` cases unchanged (shared suite bound 120 s, per-test default 10 s, declared exceptions carry reason and measured cost).

## Impact

- `scripts/run-root-suite.mjs` — the root gate classifies timeout outcomes
  (`SUITE TIMEOUT` from the external wall-clock killer and the `test timed out
  after Nms` line from bun/node's per-test timer), defers them out of the
  failure/bail path, drains the worker pool, then re-runs each deferred suite
  alone with the same `spawnReal` bounds; a green solo retry is a `PASS` with a
  named retry receipt, a red retry is the terminal `FAIL` with its original
  timeout verdict. Assertion failures, bail kills and `SUITE MEMORY CAP` kills
  are never deferred or retried.
- `tests/run-root-suite.test.mjs` — new cases only (no existing assertion
  edited): classification, deferral, solo ordering, `--bail`, deterministic red
  retry, and end-to-end fixture proofs for both timeout forms.
- `docs/workflow/TEST_ECONOMY.md` — the timeout-class contract is documented
  where the wall report and per-suite bounds already live.
- `scripts/test-timeout-allowlist.json` — deliberately untouched: the retry
  reuses each suite's declared bound instead of widening any row (S3/S4).
- `docs/fix/1036-root-gate-loaded-box-timeouts/SPEC.md` and `docs/ROADMAP.md` —
  the unit record and its Fixes row (through the roadmap writer).
- Consumers: the pre-push hook's `local-gate --jobs auto`, the root-suite step
  and every package suite routed through `run-root-suite.mjs`.

## Surfaces

- `scripts`
- `tests`
- `docs`

## Integration surfaces

| Surface or consumer | Wiring this unit delivers | Status |
|---------------------|--------------------------|--------|
| pre-push hook (`local-gate.mjs --jobs auto`) | each suite step's `run-root-suite.mjs` invocation inherits the solo-retry guarantee, so a wall-clock or per-test timeout under pool load retries alone before failing the gate step | P3 |
| root-suite step and package via `scripts/run-root-suite.mjs` | the same runner path (`spawnReal`/`runSuites`) carries the retry for every suite tree (`--dir` package roots included) | P3 |
| `tests/run-root-suite.test.mjs` | sibling suite pins the new contract in its own RED commit before the implementation | P2 |
| `docs/workflow/TEST_ECONOMY.md` | documents the timeout-class retry beside the wall report and allowlist ownership | P4 |

## Non-functional requirements

| Requirement | Applies to | Status |
|-------------|-----------|--------|
| `manual:` the charter names no standing quality list; the review answers each row from the request | every surface | recorded |
| error states (`API posture`: fail closed at every machine boundary) | timeout classification and retry | only the two timeout shapes are retried; memory cap, assertion failures and bail kills fail exactly as before; a failed solo retry still fails with its named verdict |
| observability (stderr progress, stdout receipt) | runner output | the PASS/FAIL stdout receipt gains a `solo retry` suffix while keeping its `PASS/FAIL <file> (N.Ns)` shape the gate's wall parser reads; deferral progress goes to stderr |
| performance | shared loaded hosts | no extra run on the green path; a timeout pays one bounded solo retry only, and the same bounds (never widened) keep the cost bounded |
| i18n-and-copy | all | `n/a` — every committed artifact is English (`IR9`) |

## Retirements

Strictly additive — no step, flag, bound or allowlist row is retired or
widened. The only added behaviour is the timeout-solo retry inside the existing
`runSuites` scheduler; the existing `SUITE TIMEOUT` / `FAIL` / `KILLED` receipts
remain for every outcome that is not a green retry.

## Non-goals

- Not a flaky-test suppressor: assertion failures never retry (S3), and a
  deterministic timeout still fails after its one solo retry.
- Not a memory-cap retry: `SUITE MEMORY CAP` remains terminal on the first run.
- Not an allowlist widening or assertion rewrite: every declared bound stays as
  measured; the shared 120 s suite wall and 10 s per-test default are unchanged.
- Not a change to the wall advisory's report-only status or the push hook's
  step graph.
- Not a self-review: no `review-change`/`audit-pr`/fold cycle runs on this
  change.

## Risk tier

Computed, never chosen —
`bun packages/agentic-workflow/bin/agentic-workflow.mjs ceremony tier classify --paths scripts/run-root-suite.mjs,tests/run-root-suite.test.mjs,docs/workflow/TEST_ECONOMY.md,docs/fix/1036-root-gate-loaded-box-timeouts,docs/ROADMAP.md`
returned, verbatim:

```text
{
  "contract": "risk-tier-verdict@1",
  "tier": "standard",
  "reason": "3 path(s) carry executable content: docs/fix/1036-root-gate-loaded-box-timeouts, scripts/run-root-suite.mjs, tests/run-root-suite.test.mjs",
  "reason_kind": "executable-content",
  "task_size": {
    "understood": true,
    "contained_risk": "contained",
    "resumable_from_diff": true,
    "ceremony": "unit-doc",
    "verification": "gates"
  },
  "signals": []
}
```

- **Tier** — `standard` · **Task Size** — `{understood: true, contained_risk: "contained", resumable_from_diff: true, ceremony: "unit-doc", verification: "gates"}`
- **Named high-risk item** — none — not a high-tier unit.

## Future

none

## Future cost

- A future timeout-shaped outcome added to the runner must be classified in one
  place (`timeoutKind`) so the retry remains timeout-only; an assertion failure
  that happens to print timeout prose only pays one extra solo run and still
  fails.
- The allowlist remains the sole owner of declared bounds: a future loaded-box
  re-measure edits its row with the measured condition, never the retry logic.

## Applicable tests

- `bun test tests/run-root-suite.test.mjs` — classification, deferral, solo
  retry, bail interaction, deterministic red retry and end-to-end fixtures.
- `bun test tests/local-gate.test.mjs` — the wall report stays report-only and
  the gate table/selection contracts stay green.
- `bun scripts/run-root-suite.mjs` — verified directly on fixture suites and
  the real root suite via the gate.

## Known pre-existing issues

- ~~`scripts/test-timeout-allowlist.json` carries two `roadmap-settle.test.mjs`
  rows (same measured values)~~ — **resolved** in this unit's owner-directed
  follow-up batch: the strayed duplicate row (a strict subset of row 3's reason
  and measured cells; every load-bearing measured reading lives in row 3) was
  deleted, and `readAllowlist` now refuses a duplicate path instead of a silent
  last-wins overwrite (RED `3fb617c68`, GREEN `86ad323ef`) · Log P9/E9.
- The loaded-box wall advisory (`wall: budget 180s — this run took …`) remains
  report-only by design (S2); **does-not-affect** the exit contract.

## Tasks

- P1 — Cut this unit doc with embedded planning evidence and obligations, the frozen acceptance criteria and the computed risk tier, and register the Fixes row through the roadmap writer (validator: `bun packages/agentic-workflow/bin/agentic-workflow.mjs phase-lint docs/fix/1036-root-gate-loaded-box-timeouts/SPEC.md` prints `verdict PASS` AND `bun packages/agentic-workflow/bin/agentic-workflow.mjs unit-doc 1036-root-gate-loaded-box-timeouts validate` exits 0)
  (Implements: S1, S2, S3, S4)
  - Relevant files: docs/fix/1036-root-gate-loaded-box-timeouts/SPEC.md, docs/ROADMAP.md
- P2 — RED: land the new timeout-retry cases in `tests/run-root-suite.test.mjs` alone and observe them fail on the unchanged runner (validator: `bun test tests/run-root-suite.test.mjs` exits 1 naming the missing timeout classification/retry behaviour)
  (Implements: S1, S2, S3)
  - Relevant files: tests/run-root-suite.test.mjs
- P3 — Implement timeout classification and the bounded solo retry in `scripts/run-root-suite.mjs`, with deferral out of the pool/bail failure path, one-at-a-time retry after drain, same bounds, and named retry receipts (validator: `bun test tests/run-root-suite.test.mjs` exits 0)
  (Implements: S1, S2, S3, S4)
  - Relevant files: scripts/run-root-suite.mjs
- P4 — Document the timeout-class retry in `docs/workflow/TEST_ECONOMY.md` and write the session journal fragment through the runner writer; keep the allowlist untouched (validator: `bun packages/agentic-workflow/bin/agentic-workflow.mjs skill-context --documents` exits 0 AND `bun scripts/lint-changeset.mjs .changeset` exits 0 if a changeset is required)
  (Implements: S1, S2, S3, S4)
  - Relevant files: docs/workflow/TEST_ECONOMY.md, .agentic-workflow/journal/, scripts/test-timeout-allowlist.json
- P5 — Verification: foreground tests, allowlist-unchanged proof, differential against the base runner and the full gate under `--jobs auto` (validator: `bun test tests/run-root-suite.test.mjs tests/local-gate.test.mjs` exits 0 AND `git diff --exit-code origin/main -- scripts/test-timeout-allowlist.json` exits 0 AND `bun scripts/local-gate.mjs --skip-network --jobs auto` exits 0)
  (Implements: S1, S2, S3, S4)
  - Relevant files: scripts/run-root-suite.mjs, tests/run-root-suite.test.mjs, scripts/test-timeout-allowlist.json

### Planning evidence

| id | authority-kind | claim | source | freshness | affected-decision-or-obligation |
|---|---|---|---|---|---|
| PE-001 | repository | `scripts/run-root-suite.mjs` treats every non-zero child exit as terminal FAIL; it has no classification or retry of external `SUITE TIMEOUT` or inner per-test timeout outcomes | `scripts/run-root-suite.mjs` (`spawnReal`, `runSuites`, `onResult`) read 2026-12-17 | current | O1, O2, O3 |
| PE-002 | repository · issue | `local-gate --jobs auto` sizes only the outer step pool while each suite step spawns its own `run-root-suite` worker pool (default one worker per CPU), so 2–5 sessions on one 6-CPU box oversubscribe the host and standalone-green suites cross bounds | issue #1036 evidence (43 pass/0 fail, 70.9 s standalone; timed out at 90 s per-test at `--jobs 4`/`--jobs 2`; 44.8 s at `--jobs 1`); `scripts/local-gate.mjs` step table; `packages/agentic-workflow/package.json` test script | current | S1, S2, O2, O6 |
| PE-003 | measured this session (fixtures) | bun prints `error: test timed out after Nms` for an in-file/runner per-test timeout and node prints `'test timed out after Nms'`; external wall kills are the runner's own `SUITE TIMEOUT` verdict, distinct from assertion output | `/tmp` timeout fixtures under bun and node, 2026-12-17; `scripts/run-root-suite.mjs` verdict strings | current | O1, O3 |
| PE-004 | repository | the shared per-suite wall bound is 120 s and the per-test default is 10 s; `scripts/test-timeout-allowlist.json` carries the annotated higher declarations (30/90/120 s per-test, 240/300/360 s suite) with reason/measured cells | `scripts/run-root-suite.mjs` constants and `suiteBudgetFor`/`testBudgetFor`; `scripts/test-timeout-allowlist.json` | current | S3, S4, O4 |
| PE-005 | repository | the local gate's wall report is advisory only (`report.over` writes a stderr line and does not alter exit code) | `scripts/local-gate.mjs` completion path; `tests/local-gate.test.mjs` wall-report cases | current | S2, O5 |
| PE-006 | repository | a deterministic hang fixture killed at its suite bound is pinned by `tests/run-root-suite.test.mjs` to fail with a named `SUITE TIMEOUT` verdict, and the memory-cap fixture to fail with `SUITE MEMORY CAP` (not to be retried) | `tests/run-root-suite.test.mjs` end-to-end hang/alloc cases | current | O3 |

### Obligations

| obligation-id | authority-source | affected-use-case-or-invariant | phase | task | implementation-owner | validator | required-evidence | status |
|---|---|---|---|---|---|---|---|---|
| O1 | S1 · S2 · PE-001 · PE-003 | timeout classifier recognizes only external `SUITE TIMEOUT` and the bun/node per-test timeout line; assertion failures, bail kills and `SUITE MEMORY CAP` are not timeouts | P2 | P2 | direct application (this session) | `bun test tests/run-root-suite.test.mjs` exits 0 with the `timeoutKind` classification cases | the E line naming the classification cases | verified |
| O2 | S1 · S2 · PE-002 | a timed-out suite is deferred out of the pool failure path, retried alone exactly once after the pool drains with the same declared bounds, and a green solo retry counts PASS with exit 0; `--bail` does not abort on a pending timeout | P3 | P3 | direct application (this session) | `bun test tests/run-root-suite.test.mjs` exits 0 with the scripted solo-retry, bail-deferral and end-to-end fixture cases | the E line naming the retry cases and fixture run | verified |
| O3 | S2 · S3 · PE-001 · PE-006 | a deterministic timeout still fails after its one solo retry with a named verdict, and a plain assertion failure fails immediately without retry; the first failing status is forwarded verbatim | P3 | P3 | direct application (this session) | `bun test tests/run-root-suite.test.mjs` exits 0 with the red-retry, assertion-no-retry and memory-cap-no-retry cases | the E line naming the red-retry cases | verified |
| O4 | S3 · S4 · PE-004 | no assertion is weakened and no allowlist bound is widened: `scripts/test-timeout-allowlist.json` is unchanged, the shared 120 s suite wall and 10 s per-test default stay, and the retry reuses each suite's own declared bound | P5 | P5 | direct application (this session) | `git diff --exit-code origin/main -- scripts/test-timeout-allowlist.json` exits 0 AND `bun test tests/run-root-suite.test.mjs` exits 0 with the unchanged `suiteBudgetFor`/`testBudgetFor` and shipped-allowlist cases | the E line naming the diff and suite run | verified |
| O5 | S2 · PE-005 | the wall advisory stays report-only and the root-suite timeout contract is documented where the wall/bounds live | P4 | P4 | direct application (this session) | `bun test tests/local-gate.test.mjs` exits 0 AND `bun packages/agentic-workflow/bin/agentic-workflow.mjs skill-context --documents` exits 0 | the E lines naming both runs | verified |
| O6 | S1 · S2 · PE-002 | the repository's deterministic gate passes under the push default on this host with the change applied | P5 | P5 | direct application (this session) | `bun scripts/local-gate.mjs --skip-network --jobs auto` exits 0 | the G line naming the gate command and exit code | verified |
| O7 | A1 (external-verify 2026-12-17) | the solo-retry stderr note announces a retry that actually spawns — a bail red cancels the retry and the note stays silent | P7 | P8 | direct application (this session) | `bun test tests/run-root-suite.test.mjs` exits 0 with the retry-note-only-on-spawn case (RED at `522e4838d`, GREEN at `9f66077aa`) | the E6/E7 lines naming both runs | verified |

## Triaged steps

> Pasted from `bun packages/agentic-workflow/bin/agentic-workflow.mjs unit-route 1036-root-gate-loaded-box-timeouts --triage` after this unit doc exists; the machine's block is authoritative.

```text
TRIAGE — 1036-root-gate-loaded-box-timeouts (fix)
Steps: plan, implement, tests, evidence, review, docs
Tiers: plan: cheap, implement: cheap, tests: strong, evidence: strong, review: strong, docs: cheap
Skipped: research: trivial scope, design: trivial scope, release: not a feature
Budget: strong
relay: bootstrap-needed — no packet at .agentic-workflow/relays/1036-root-gate-loaded-box-timeouts
relay-seam: ask (relay.seam; absent = relays) — the question stays open
relay-next: create .agentic-workflow/relays/1036-root-gate-loaded-box-timeouts/ (charter → docs/fix/1036-root-gate-loaded-box-timeouts/SPEC.md) · ASK the owner: relay legs, or inline `/execute-phase 1036-root-gate-loaded-box-timeouts P1` · STOP for the answer · on "relay" set `State: Active` in .agentic-workflow/relays/1036-root-gate-loaded-box-timeouts/status.md then agentic_workflow_dispatch_relay(packet: ".agentic-workflow/relays/1036-root-gate-loaded-box-timeouts", leg: "1") as the final action · legs: 6 = 5 phases + 1 coherence review · final duty (coherence-review leg): push the branch, open the PR with `Closes #<issue>` and the unit doc as verification record, post the `/review-change` receipt at the PR head, record `Review: receipt current at <40-hex>[ · pr <url>]`, and run `runner relay check 1036-root-gate-loaded-box-timeouts` to PASS before writing `State: Complete`
```

## Findings

| id | S# / file:line | axis | severity | impact | class | route |
|---|---|---|---|---|---|---|

## Log

Append-only; kinds are the closed set in `log-kind@1`.

- **L1** — 2026-12-17, the issue, verbatim: `Root-gate suites time out under pool load on shared hosts — the loaded-box class #882 routed to #840's Constraint 2 has no open owner` (full body and Expected behaviour/Constraints read from `gh issue view 1036`; S1–S4 quote them verbatim).
- **P1** — 2026-12-17, the unit doc cut with embedded planning evidence (PE-001..PE-006), obligations O1–O6, four frozen acceptance criteria, the computed `standard` risk tier and the planned tasks; the `## Fixes` row written through `roadmap fixrow` with CAS `34d9e3ec` → `7656c995` and the projection re-emitted by `docs-generate` · `bc2046fab`.
- **P2** — 2026-12-17, RED: the timeout-classification and solo-retry cases landed alone in `tests/run-root-suite.test.mjs` (no existing assertion edited) · `6ce77870c`.
- **E1** — 2026-12-17, RED foreground run: `bun test tests/run-root-suite.test.mjs` · exit 1 · 68 pass / 8 fail — `timeoutKind` absent and the solo-retry, deferral, bail, deterministic-red, per-test-timeout and end-to-end cases red while the pre-existing cases stayed green · red commit `6ce77870c`.
- **P3** — 2026-12-17, implementation landed: `scripts/run-root-suite.mjs` classifies external `SUITE TIMEOUT` and inner bun/node per-test timeouts, defers them out of the pool/bail failure path, drains the pool and retries each alone once through the same spawn closure (same declared bounds), reporting a green retry as `PASS … — solo retry passed after …` and a red retry with its timeout verdict · `eb70ce6bc`.
- **E2** — 2026-12-17, GREEN foreground runs: `bun test tests/run-root-suite.test.mjs` · exit 0 · 76 pass / 0 fail (O1–O3: classification, solo retry ordering, `--bail` deferral, deterministic red retry, assertion/memory no-retry, end-to-end suite-timeout and per-test-timeout fixtures); `node --test --test-timeout=30000 tests/run-root-suite.test.mjs` · exit 0 · 76 pass / 0 fail; green commit `eb70ce6bc`.
- **P4** — 2026-12-17, documentation currency landed: `docs/workflow/TEST_ECONOMY.md` §Concurrency and worker pool gains the timeout solo-retry subsection; `scripts/test-timeout-allowlist.json` stays untouched; the session fragment `20261217T162923Z-fix-1036-root-gate-loaded-box-timeouts-narrative-01a284c6-be43-7066-9703-1cc0b8801042.md` wrote through `runner journal write` · docs commit `41a918b37`.
- **E3** — 2026-12-17, docs/state foreground validators: `bun packages/agentic-workflow/bin/agentic-workflow.mjs skill-context --documents` · exit 0 · 9 budgeted documents PASS (AGENTS 18,685 est); `bun packages/agentic-workflow/bin/agentic-workflow.mjs unit-doc 1036-root-gate-loaded-box-timeouts validate` · exit 0 · `ok: true`, `violations: []`; `docs-generate --check` · exit 0 · 3 checked / 0 stale / 0 orphaned, PASS; `bun scripts/version-parity-gate.mjs --content --base origin/main` · exit 0 · VERDICT PASS (no triggered package change); `bun test tests/local-gate.test.mjs` · exit 0 · 87 pass / 0 fail (O5).
- **E4** — 2026-12-17, base-vs-change differential (`origin/main` runner extracted under `/tmp`, fixture suites beside it, scratch removed): passing suite, assertion failure, memory-cap kill and bail kill identical in exit status and normalized receipt/output; the deterministic hang fixture differs only by the requested solo-retry receipt (`FAIL … — SUITE TIMEOUT (solo retry after SUITE TIMEOUT)`) and the stderr retry note, still exit 1 — no unrequested regression.
- **E5** — 2026-12-17, bounds and assertion immutability foreground: `git diff --exit-code origin/main -- scripts/test-timeout-allowlist.json` · exit 0 (no bound changed); `bun test tests/run-root-suite.test.mjs tests/local-gate.test.mjs` · exit 0 · 163 pass / 0 fail (O4; the 120 s shared suite wall and 10 s per-test default cases are unchanged).
- **G1** — 2026-12-17, full deterministic offline gate in the foreground at `41a918b37`: `bun scripts/local-gate.mjs --skip-network --jobs auto` · exit 0 · `local-gate: PASS — 19 step(s) in 433s` with the 180 s wall advisory report-only (`wall: budget 180s — this run took 433s`, slowest `doc.structure` 107.8s) (O6).
- **V1** — 2026-12-17, handoff: obligations O1–O6 `verified` on E1–E5/G1, allowlist unchanged, final head carries only this unit record and the journal fragment over the green gate at `41a918b37`; the owner is the external verifier.
- **P6** — 2026-12-17, release settle: branch pushed (the pre-push offline gate ran `PASS — 20 step(s) in 25s`) and PR [#1039](https://github.com/gtrabanco/agentic-workflow/pull/1039) opened against `main` with `Closes #1036`; the `## Fixes` row settled to `done · [#1039]` through `roadmap fixrow` (CAS `7656c995` → `36b96e7d`), the projection re-emitted, and the journal fragment corrected through `journal write --supersedes` · `docs(1036)` commit.
- **P7** — 2026-12-17, correction batch 1 (owner-directed, from the 2026-12-17 external verify): the RED rule for the advisory A1 shipped alone · `522e4838d`.
- **E6** — 2026-12-17, RED foreground run: `bun test tests/run-root-suite.test.mjs` · exit 1 · 76 pass / 1 fail — the new retry-note-only-on-spawn rule red, all pre-existing cases green · red commit `522e4838d`.
- **P8** — 2026-12-17, correction applied: `runSuites` gains `onRetry`, fired in the solo-retry lane at spawn time (after the bail skip check); `main`'s reporter switches from `onDeferred` to `onRetry`, so the stderr note can no longer precede a bail red that cancels the retry · `9f66077aa`.
- **E7** — 2026-12-17, GREEN foreground runs: `bun test tests/run-root-suite.test.mjs` · exit 0 · 77 pass / 0 fail (O7); `node --test --test-timeout=30000 tests/run-root-suite.test.mjs` · exit 0 (node leg). Base-vs-change probes: `--bail` red-first with a pending timeout → no stderr note, `KILLED … timeout pending solo retry`, exit 1; green-retry fixture → the note then `PASS … — solo retry passed after SUITE TIMEOUT`, exit 0 — the two shapes are now disjoint (O7).
- **E8** — 2026-12-17, no-regression sweep: retry contract unchanged for non-bail paths (assertion/no-retry, memory-cap/no-retry, deterministic-red-retry and `--bail`-deferral cases all still green in E7's run); `timeoutKind` untouched; allowlist untouched.
- **P9** — 2026-12-17, owner-directed follow-up batch (RED `3fb617c68`, GREEN `86ad323ef`): the duplicate `roadmap-settle.test.mjs` allowlist row deleted and `readAllowlist` hardened to refuse a duplicate path with a named error instead of the silent last-wins overwrite.
- **E9** — 2026-12-17, GREEN foreground runs: `bun test tests/run-root-suite.test.mjs` · exit 0 · 78 pass / 0 fail; `bun test tests/local-gate.test.mjs tests/invocation-drift.test.mjs` · exit 0 · 100 pass / 0 fail; `bun scripts/red-first.mjs` · verdict PASS, 0 findings (the O4 shipped-history case green again); shipped allowlist audit: 20 rows / 0 duplicates.

## Next

Owner is the external verifier: review the diff and issue the verdict. No new finding or deferred work remains open in this unit.

## References

- Issue [#1036](https://github.com/gtrabanco/agentic-workflow/issues/1036) — the loaded-box timeout class and its expected behaviour.
- Issue [#882](https://github.com/gtrabanco/agentic-workflow/issues/882) — the corpus-delta instance this class inherited.
- Issue [#840](https://github.com/gtrabanco/agentic-workflow/issues/840) — the test-economy ladder and the push-gate wall constraint.
- `scripts/run-root-suite.mjs` and `scripts/test-timeout-allowlist.json` — the runner and the declared-bound owner.

## Branch

`fix/1036-root-gate-loaded-box-timeouts`

## Depends on

none — #882 and #840 are closed.

## Regression scope

| Scenario | What must not break | Verifying check |
|---|---|---|
| a suite that hangs past its bound | still fails with the named `SUITE TIMEOUT` verdict after the one solo retry | `bun test tests/run-root-suite.test.mjs` end-to-end hang case exits 0 |
| a suite that allocates past the memory cap | still fails with `SUITE MEMORY CAP`, never retried as a timeout | `bun test tests/run-root-suite.test.mjs` end-to-end alloc case exits 0 |
| an assertion failure | still fails immediately without a retry and forwards the first failing status | `bun test tests/run-root-suite.test.mjs` pool cases exit 0 |
| `--bail` in-flight kills | still reported `KILLED`, never `FAIL`, partial output stays out of the log | `bun test tests/run-root-suite.test.mjs` bail-kill case exits 0 |
| the allowlist and bounds | no bound widened and reason/measured validation intact | `git diff --exit-code origin/main -- scripts/test-timeout-allowlist.json` exits 0 |
| the local gate's wall advisory | over-budget runs still report on stderr and exit by step verdicts only | `bun test tests/local-gate.test.mjs` exits 0 |
