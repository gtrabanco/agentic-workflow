# Obligations — 975 doc-index-retrieval-perf-fold

One row per normative behaviour, applicable compatibility invariant, affected
use case, and required failure state
(`obligation-id | authority-source | affected-use-case-or-invariant | phase |
task | implementation-owner | validator | required-evidence | status` — shape
owned by `skills/pre-execution-review/references/LEDGERS.md`). Every row
`planned` at cut; `verified` (or evidenced `n/a`) before the unit ships.

| obligation-id | authority-source | affected-use-case-or-invariant | phase | task | implementation-owner | validator | required-evidence | status |
|---|---|---|---|---|---|---|---|---|
| O1 | AC1 + AC1a | the query hot path answers <1s warm with result-identical ordering | P2 | P2 | execute-phase | bench probe on the live-store-shaped fixture `<1s>` + parity fixture order match | E-line with the probe output + discriminated-at record | planned |
| O2 | AC1a | the escalation gate (B→C at ~22k vectors) is recorded machine-readably before any sqlite-vec work | P2 | P2 | execute-phase | readback: decisions.md D1 carries floor + threshold, sources.md INV-014 the derivation | both citations present | planned |
| O3 | AC7 (#867/#868 verbatim) | no regression in retrieval quality — every existing doc.* suite stays green through the funnel rewrite | P3/P4 | P3 | execute-phase | `bun test doc.query.test.mjs doc.hybrid.test.mjs` (provider vars stripped) `exits 0` | suite output in the E-line | planned |
| O4 | AC4 (conditional) | when the D1 gate arms: sqlite-vec loads per platform, degrades `unavailable-sqlite-vec` when not | P5 | P5 | execute-phase | gate probe names the arm; load-probe suite green; degradation marker accepted by `degradationIsKnown` all three surfaces (schema enum + runtime pattern + parity pin) | suite + probe receipts | planned |
| O5 | PE-012 | the degradation vocabulary enters in one change across schema + runtime + parity test | P5 | P5 | execute-phase | `bun test doc.degradations.test.mjs` `exits 0` + schema build green | suite output | planned |
| O6 | AC2 | the sensor wall probe stays <8s on this box's shape | P6 | P6 | execute-phase | `workflow-status --json-only` wall probe `<8s>` | probe line | planned |
| O7 | AC2a + AC3 | the eager forge facts are byte-identical (Envelope v2): same fields, same degradation codes, same section set through the one GraphQL read | P6 | P6 | execute-phase | sensor suites green (`workflow-status-sensor.test.mjs` et al) + a facts-diff probe vs the pre-change shape on the same repo state | suite output + diff probe receipt | planned |
| O8 | D3 (owner-accepted) | the windowed allPrStates records the semantics change: outside-window done PRs resolve optimistic-merged; the degradation class is named in the envelope's observations | P6 | P6 | execute-phase | readback: the sensor's observation/observation list carries the window note; decisions.md D3 cites PR-494 | readback citation | planned |
| O9 | AC6 (#867 AC3/AC4 verbatim) | the A/B fixture measures rank agreement; S4 ships at ≤5% or records the measured negative — either resolution lands in the unit doc | P7 | P7 | execute-phase | fixture run output naming the disagreement rate `<≤5%>` or the recorded negative | E-line with the run | planned |
| O10 | PE-014 | every suite command this unit runs carries the provider vars stripped (or an env-stripped wrapper) so the mock fixtures stay hermetic | P3-P7 | P3 | execute-phase | the task's suite commands run via the documented `env -u` form `exits 0` | the E-lines name the stripped form | planned |
| O11 | #975 §Out of scope verbatim | scope guard: #911 stays out; the one-read-only-pass contract holds (no write spawn in the sensor path); the measured-slower-than-parallel comment is not touched to justify git batching (git stays per-call) | all | P2-P7 | execute-phase | `rg -n "architectural changes" docs/features/975-doc-index-retrieval-perf-fold/SPEC.md` names the non-goal; `rg -n "shell\\(" packages/agentic-workflow/src/runner/sensors/workflow-status.mjs` unchanged for git paths | readback citations | planned |
| O12 | AC8 | docs currency: measured benchmarks + (when armed) the sqlite-vec install/platform matrix land in the same PR | P8 | P8 | execute-phase | `bun scripts/docs-generate.mjs` (or the runner docs-generate) `exits 0` + README row present | E/G-line | planned |
| O13 | #867/#868 ACs verbatim | every origin-issue AC maps to exactly one AC1-AC8 row (verbatim-keep discipline) with its slice named | design | P1 | unit-lane (design close) | readback: the AC section's mapping `(#867 ACn)/(#868 ACn)` covers both issues' six-item lists | AC section citations | planned |
