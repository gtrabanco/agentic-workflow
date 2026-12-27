---
type: fix
scope: small
roadmap_summary: fix/1125 — stderr per-suite progress feedback for the gate's long test steps (crate-suite-bun, root-suite, targeted variants) so a multi-minute run is never silent; stdout stays the machine receipt (IR12).
ac-hash: 44aca87c9dca100ec245bec52b5e05579071bb91db6cde1e64ed415978b27b8f
---

# fix/1125-crate-suite-bun-progress-feedback

> One-line: the local gate's long-running test steps answer the feedback contract — start, per-suite progress and total duration on stderr — while stdout and the failure envelope stay untouched.

```text
doc-provenance@1
written_by: agentic-workflow@5.0.3
schema: @gtrabanco/agentic-workflow-schema@5.0.3
format: unit-doc@2
grammars: {"findings-table":1,"log-kind":1,"obligations":1,"unit-doc":1}
created_by: {"tool":"pi","model":{"name":"glm-5.3-flash","version":"glm-5.3-flash"},"reasoning_effort":"medium"}
```

```text
retention-declaration@1
path | disposition
SPEC.md | kept
decisions.md | kept
```

## Issue

#1125 — "gate: crate-suite-bun gives no progress feedback while running" (open,
no labels, no comments as of 2026-12-27). Requester: the owner.

## Specs

**S1 — stderr progress for long-running test steps.**
> "Emit stderr progress for long-running test steps: start line, per-suite tick (suite name as it starts/finishes), and total duration on completion."

**S2 — stdout stays the machine receipt, envelope unchanged.**
> "Keep stdout untouched as the machine receipt (stderr-only invariant, `IR12`)."

**S3 — consistent application across the gate's long steps, bail semantics intact.**
> "Apply consistently to `crate-suite-bun`, `root-suite` and any other gate step above a duration threshold, without changing the failure envelope or the bail semantics."

## Impact

- `scripts/run-root-suite.ts` is the runner both the root-suite step and every
  suite-selected spawn (`suiteStepArgv`) invoke; the natural home for per-suite
  ticks. Its stdout lines (`root gate: N suite(s)…`, `PASS/FAIL/KILLED …`) are
  pinned by `tests/run-root-suite.test.ts` — new lines must go to stderr.
- `scripts/local-gate.ts` wraps every step's streams (`onSpawnOutput`) and
  already relays the child's stderr live; whatever the runner prints flows
  through unchanged. A gate-side heartbeat would live here instead.
- `docs/workflow/FEEDBACK.md` owns the feedback grammar (`feedback@1`); the
  gate/runner are repo-internal tooling, but the shape (`start` / tick / done ·
  duration, stderr-only) follows it.
- The wall report (`wallReport`) already summarizes on stderr at completion —
  concurrent writers must not interleave badly; ticks are one line per event.
- Suite stdout parsing: `parseSuiteCosts` reads PASS/FAIL lines; adding stderr
  ticks cannot disturb it.

## Non-goals

- No change to the failure envelope, exit codes, bail behavior, retry (solo
  retry lane) or allowlist semantics.
- No new dependency; no environment sniffing (is-a-TTY checks are refused by
  the feedback contract).
- No per-test progress inside a suite — per-suite granularity only.
- No changes to the crates' own test invocations (`bun run test`).

## Future

none.

## Future cost

none.

## Applicable tests

n/a — no tests step for this fix. (Triage's `tests` step was skipped for
trivial scope; the deliverable's validators are the gate's own suites plus the
new assertions added to `tests/run-root-suite.test.ts` / `tests/local-gate.test.ts`
within P1.)

## Known pre-existing issues

- none recorded — a silent step is the issue's own defect, not a pre-existing
  separate finding.

## Tasks

- P1 — add stderr progress to `run-root-suite.ts` (per-suite start tick and
  completion line with elapsed time, one line each, stderr-only) and thread the
  gate's step wrapper so `crate-suite-bun`/`root-suite` (and the targeted
  `suiteStepArgv` variants) read live; add/extend the sibling suites' cases
  (validator: `bun test tests/run-root-suite.test.ts tests/local-gate.test.ts` exits 0,
  plus full `bun scripts/local-gate.ts` green)
  (Implements: S1, S2, S3)
  Relevant files: scripts/run-root-suite.ts, scripts/local-gate.ts, tests/run-root-suite.test.ts, tests/local-gate.test.ts, docs/workflow/FEEDBACK.md

### Planning evidence

| claim | evidence | authority | date | status |
|---|---|---|---|---|
| run-root-suite.ts is invocated by crate-suite-bun, root-suite and every `suiteStepArgv` spawn | `scripts/local-gate.ts:393-410,1080-1146` | scripts/local-gate.ts | 2026-12-27 | verified |
| its per-suite receipt lines print on stdout and are pinned by the sibling suite | `scripts/run-root-suite.ts:944-987`; `tests/run-root-suite.test.ts:1104-1109` | tests/run-root-suite.test.ts | 2026-12-27 | verified |
| the gate relays child stderr live and captures bounded tails | `scripts/local-gate.ts:1033-1050,1757-1767` | scripts/local-gate.ts | 2026-12-27 | verified |
| feedback grammar is stderr-only, start/tick/done·duration | `docs/workflow/FEEDBACK.md` § The three tiers, § The invariants | docs/workflow/FEEDBACK.md | 2026-12-27 | verified |

### Obligations

| obligation-id | authority-source | affected-use-case-or-invariant | phase | task | implementation-owner | validator | required-evidence | status |
|---|---|---|---|---|---|---|---|---|
| O1 | IR12 (stderr-only) | stdout stays the machine receipt for every gate step | P1 | P1 | execute-phase | `bun test tests/run-root-suite.test.ts` exits 0 | E2: `bun test tests/run-root-suite.test.ts` exit 0, 85 pass; stdout reads `root gate: …`/`PASS …` only, ticks on stderr | verified |
| O2 | feedback@1 (docs/workflow/FEEDBACK.md) | a long step says start, per-suite, and total duration | P1 | P1 | execute-phase | `bun test tests/run-root-suite.test.ts tests/local-gate.test.ts` exits 0 | E1: exit 0, 174 pass — per-suite start/done cases + gate heartbeat case pass | verified |
| O3 | issue #1125 S3 | failure envelope, exit codes and bail semantics unchanged | P1 | P1 | execute-phase | `bun scripts/local-gate.ts` green (or targeted selection exit 0) | E3 targeted run exit 0; E4 the full gate of record: `local-gate: PASS — 21 step(s) in 466s` at leg 2 | verified |

## Acceptance criteria

| AC | verified by |
|---|---|
| AC1 — every suite of a `run-root-suite.ts` invocation announces itself on stderr when it starts and again when it lands, with elapsed seconds (S1) | `bun test tests/run-root-suite.test.ts` — the new per-suite progress cases pass |
| AC2 — stdout is byte-identical to the pre-change receipts for a plain run and every selected-suite run (S2, IR12) | the existing pinned stdout cases still pass unmodified; new progress asserts land on the stderr stream only |
| AC3 — the failure envelope, exit codes, bail/killed verdicts and solo-retry semantics are unchanged (S3) | `tests/run-root-suite.test.ts` (verdict/retry cases) + `tests/local-gate.test.ts` (fail-fast / --no-bail cases) pass unmodified |
| AC4 — a full `bun scripts/local-gate.ts` run shows gate-level liveness (heartbeat) and the totals the wall report already carries, with exit 0 | `bun scripts/local-gate.ts` exit 0; G-line in the unit doc |

## Triaged steps

> Paste the `## Triaged steps` block from `runner unit-route --triage <slug>`
> here verbatim. This block is the machine's authoritative step list; the lane
> never re-derives or reorders it (owner: `skills/unit-lane/SKILL.md` §Turn contract).

```text
TRIAGE — 1125-crate-suite-bun-progress-feedback (fix)
Steps: plan, implement, evidence, review, docs
Tiers: plan: cheap, implement: cheap, evidence: strong, review: strong, docs: cheap
Skipped: research: trivial scope, design: trivial scope, tests: tests n/a, release: not a feature
Budget: strong
```

## Findings

| id | S# / file:line | axis | severity | impact | class | route |
|---|---|---|---|---|---|---|

## Log

- **P1** — 2026-12-27, implement phase (leg 1): per-suite stderr progress in `run-root-suite.ts` (onStart hook + start/done ticks, stdout untouched) and the gate-level step heartbeat in `local-gate.ts` (`GATE_HEARTBEAT_SECONDS` = 30, start/done/heartbeat lines on stderr); sibling-suite cases added red-first.
- **E1** — 2026-12-27, `bun test tests/run-root-suite.test.ts tests/local-gate.test.ts` — exit 0; 174 pass, 0 fail (the new per-suite start/done progress cases and the gate heartbeat case pass; the pinned stdout receipts unmodified)
- **E2** — 2026-12-27, `bun test tests/run-root-suite.test.ts` — exit 0; 85 pass, 0 fail; stdout reads `root gate: 1 suite(s)…` / `PASS …` only, stderr carries `root gate: start <suite>` + `root gate: done <suite> · ok · 0.1s`
- **E3** — 2026-12-27, `bun scripts/local-gate.ts --only typecheck,root-suite --skip-network` — exit 0; observed on stderr: `local-gate: start <step> (n/total)`, `local-gate: heartbeat root-suite · 30s/60s/90s elapsed`, `local-gate: done <step> · exit 0 · <s>`; stdout receipts (`[n/total]`, `exit 0 in Ns`, `local-gate: PASS — 2 step(s)`) unchanged (bench-aot red was pre-existing at HEAD — the crate's AOT binary was unbuilt; built and re-run green)
- **E4** — 2026-12-27 (leg 2), full `bun scripts/local-gate.ts` — exit 0; `local-gate: PASS — 21 step(s) in 466s`; all 21 steps exit 0 including `crate-suite-bun` (348s) and `root-suite` (107s), heartbeats visible throughout — the AC4 gate of record.
- **E5** — 2026-12-27 (leg 2), `bun scripts/red-first.ts` — exit 0, `0 finding(s)` after the done-tick test edit was split into its own red commit (`99396076c`) ahead of the implementation (`796f56fdc`); the shipped-history walk (O-class case of `tests/red-first.test.ts`) passes inside the runner.
- **G1** — 2026-12-27 (leg 2), close-out: branch pushed after the identity repair (`PUSH IDENTITY — ok: 7 commit(s) verified`); PR [#1134](https://github.com/gtrabanco/agentic-workflow/pull/1134) opened (`Closes #1125`, this doc as the verification record); `runner review-receipt emit --pr 1134 --scope-base main` posted `review-change:pass sha=2bc908adf…` and `review-receipt verify --pr 1134` exited 0 (current).
- **L1** — 2026-12-27, the issue, verbatim:
  ```
  gate: crate-suite-bun gives no progress feedback while running

  The local gate step `crate-suite-bun` (id in `scripts/local-gate.ts` ~line 393) runs
  `bun run test` inside `packages/agentic-workflow` and prints nothing until the whole
  suite finishes. During the run the terminal looks frozen: no output, no way to tell
  the gate is alive or how far along it is. The same applies to the suite-selected
  variant (`suiteStepArgv`), and possibly to `root-suite` and the other long test steps.

  Proposal (post-5.1.x):
  - Emit stderr progress for long-running test steps: start line, per-suite tick
    (suite name as it starts/finishes), and total duration on completion.
  - Keep stdout untouched as the machine receipt (stderr-only invariant, IR12).
  - Apply consistently to `crate-suite-bun`, `root-suite` and any other gate step
    above a duration threshold, without changing the failure envelope or the bail
    semantics.

  Surfaces: docs, packages/agentic-workflow, scripts
  ```

## Next

Bootstrap the relay packet (charter, baton `State: Active`, log), validate with
`runner relay check`, then dispatch leg 1 (`agentic_workflow_dispatch_relay`,
leg `1`) — the owner chose relay legs at the seam (D-OQ2).

## References

- Issue: https://github.com/gtrabanco/agentic-workflow/issues/1125
- `docs/workflow/FEEDBACK.md` — the feedback contract (owner)
- `AGENTS.md` §Verification — gate shape (`bun scripts/local-gate.ts`)

## Branch

`fix/1125-crate-suite-bun-progress-feedback`

## Depends on

none.

## Regression scope

| scenario | verified by |
|---|---|
| stdout receipts byte-identical (`root gate: N suite(s)…` header, PASS/FAIL/KILLED lines) | `tests/run-root-suite.test.ts` (the pinned header + receipt cases) |
| gate failure envelope, bail, `--no-bail` red reporting | `tests/local-gate.test.ts` (fail-fast / --no-bail cases) |
| wall report and `parseSuiteCosts` unchanged | `tests/local-gate.test.ts` (wall report cases) |
| solo-retry lane semantics | `tests/run-root-suite.test.ts` (retry cases) |
