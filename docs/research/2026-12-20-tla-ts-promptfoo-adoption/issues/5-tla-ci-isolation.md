### Phase 0 — Re-explore `main` (mandatory before implementing)

Verify on `main`: (a) `packages/agentic-workflow/src/batch-scheduler/` and
`scripts/unit-cycle.*` state as of implementation day — the models import
**converted TS sources** from #1045's merged tree (the worktree
`.worktrees/feat-1045-runner-crate-typescript` currently holds
`batch-scheduler/index.ts`, `scripts/unit-cycle.ts`; 522 commits ahead),
(b) `.node-version` still reads `v26.13.0` and `.bun-version` `1.5.0`,
(c) #1053's scope text unchanged, and (d) the Bun runtime finding still
reproduces: one `mktemp -d` + `npm install --no-save tla@0.0.23` + one
`bun <prefix>/node_modules/tla/dist/cli.js` toy-model run giving the same
verdict class the 2026-12-20 probe recorded (and the #1053 comment reports).
If (d) fails on a future Bun, the Node fallback recipe in the job covers the
pilot while the regression is investigated. Anything drifted ⇒ re-scope first.

---

## Goal

Standing CI isolation for TLA-ts model checking plus the first pilot models:
the batch-scheduler cohesion core and `unit-cycle`'s `decide()` — the two
purest stateful surfaces the crate owns. Verdicts are **unit evidence,
never a gate**, exactly per #1053's framing; this issue is the execution
sibling inside that frame, not a second umbrella.

## Business value

Newcombe et al. (CACM 2015, doi:10.1145/2699417): exhaustive model checking
surfaced the 35-step DynamoDB data-loss bug that design review, code review
and testing missed; protocol-order defects are the exact class in
`refineLanesByCohesion`'s serialisation and `decide()`'s budget logic.
tla-ts (`tla` 0.0.23, MIT) transpiles TS→TLA+ and re-checks; its conformance
(test262 95.88 %) and speedups (1.1–2.4× TLC) are **author-self-reported**
and stay labelled as such wherever quoted. `[HYPOTHESIS — MEASURE IN PILOT]`
— no evidence yet that this technique finds anything on this tree; both
exits (violation found / honest null) are pre-declared, per #1053.

## In scope

- `tests/formal/` with exactly two model files:
  - `batch-lanes.tla.ts` — imports the pure cohesion core
    (`refineLanesByCohesion`, `parallelPairs`; hub threshold 3), asserts
    lane exclusivity (no two same-lane issues share a claimed file), hub
    serialisation, the no-drop guarantee and greedy termination.
  - `unit-cycle-decide.tla.ts` — imports the converted `decide()` pure
    decision function; asserts terminal coherence (done-condition ⇒
    `OUTCOME.DONE` bounded budget), no-progress detection, budget
    soundness, fail-closedness.
- A dedicated `formal-checks.yml` job running **the repo's own Bun**
  (`.bun-version` 1.5.0; verified live 2026-12-20: `tla@0.0.23` produces the
  same verdicts, state counts, worker and dump behaviour under Bun 1.5.0 as
  under Node 26 — the runtime finding posted to #1053); installs `tla@0.0.23`
  with `npm install --no-save` inside a scratch `mktemp -d` prefix **outside
  the workspace install** — `bun.lock` and every published package's
  `dependencies` stay untouched; the Node 26 path (`setup-node
  node-version-file: .node-version` + `npx tla`) stays as the documented
  fallback inside the same job.
- Job triggers: `workflow_dispatch` + `pull_request` with a
  `packages/agentic-workflow/src/**` path filter; **always non-blocking**
  (`continue-on-error: true`), output parsed into PR annotations as
  evidence-for-triage, never a merge condition.
- Green-skip discipline: a worktree with no `tests/formal/` models yields an
  empty matrix = green skip, not red.
- Minimum cardinalities, asserted in the model fixtures themselves (the
  #865 hub regime / `COHESION_HUB_THRESHOLD = 3`): ≥3 issues claiming one
  shared file, ≥2 claiming a different file (hub-inactive branch), ≥1
  untokenizable issue (the never-dropped branch), and — for `decide()` — a
  done-condition state and a budget-exhausted state.
- ATTRIBUTION.md row for tla-ts (`idea adapted`; every self-reported
  benchmark figure carries the label) in the same PR.

## Out of scope

- No shipped gate, no gate-inventory row, no crate dependency, no
  `template/` surface, no `SKILL.md` change, no runtime dependency in any
  published package, and #1054's runner-server pattern (Related, not in
  scope).

## Surfaces

- tests (the new `tests/formal/` directory)
- .github (the isolated job)
- docs/research (pilot note; ATTRIBUTION.md row)

## Acceptance criteria

1. `tests/formal/` exists with exactly the two model files named above,
   importing the merged TS paths (tracked to the #1045 worktree's current
   names at implementation time).
2. The CI job runs the repo's own Node 26 pin, boxes the tla install in a
   scratch prefix, and never writes `bun.lock` — a test asserts the lockfile
   is byte-unchanged after a job simulation.
3. Minimum cardinalities hold in the model fixtures (the three batch
   scenarios + the two `decide` scenarios).
4. Temporal invariants declared per model (lane exclusivity / hub
   serialisation / termination for batch; terminal coherence / budget
   soundness / fail-closedness for `decide`); failure output includes the
   step trace, saved as pilot evidence.
5. Any violation found is triaged by the usual ladder and recorded — a merge
   never blocks on this job's result.
6. One PR annotation per model file carrying the invariant name and failing
   step (or the clean verdict); no-models tree ⇒ green skip.
7. `[HYPOTHESIS — MEASURE IN PILOT]` verdict section in the unit doc names
   either the found violation or the honest null.
8. ATTRIBUTION.md row in the same PR; README §References gains the Newcombe
   (CACM 2015) row.

## Dependencies

| relation | issue | why |
|---|---|---|
| blocked-by | #1045 | Both models import converted TS sources; tla-ts consumes TS, so the `.mjs` crate state blocks this pilot. |
| blocked-by | #1053 | This pilot is execution-sibling scope inside #1053's dogfooding frame — its scope decision owns the fences this issue operates in. |
| blocked-by | #1042 | The Bun 1.5.0 audit's toolchain decisions configure the runtime the job and the models run under. |
| Related | #1054 | The runner-server invariant pattern re-evaluates once this pilot's evidence exists — no blocker, order helps. |

*Native `blocked-by`: #1045, #1053, #1042 (added at creation via
`addBlockedBy`; the native relationship is authoritative).*

## Open questions / risks

- tla-ts maturity: 0.0.x, `NOASSERTION` repo license while package + LICENSE
  read MIT, Node-26-hungry repo toolchain — all reasons for the scratch-prefix
  isolation and the non-blocking posture.
- State-space sizing is conjecture until the pilot logs real numbers
  (~2^18 order for `decide`; 3–6 issues × 1–3 files for batch) — logged per
  run in the pilot note, never quoted as evidence before it exists.

## Pre-submission checks

- [x] I checked the ROADMAP — this is not already planned under a different number.
- [x] I read AGENTS.md and the relevant docs for this area.
