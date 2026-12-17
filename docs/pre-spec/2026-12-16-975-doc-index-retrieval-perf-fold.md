# Pre-spec — 975 doc-index-retrieval-perf-fold (id: 2026-12-16-975-doc-index-retrieval-perf-fold)

```text
pre-spec@1
id: 2026-12-16-975-doc-index-retrieval-perf-fold
request: "One unit carrying the doc-index latency work as four sub-slices. Both origin issues target the same hot path (`packages/agentic-workflow/src/doc/query.mjs`, `sqlite.mjs`, `sync.mjs`) and #868 itself recorded "combining both yields maximum benefit". Each slice keeps its origin issue's acceptance criteria verbatim."
shape: feature
elicitor: glm
implementer: glm
same-family: one model family on this box — the lane runs elicitation and implementation in the same session by constraint, recorded as the degradation the artifact grammar declares
questions: none — the four design inputs the checklist leaves open are the fold's recorded design-stage capacity (the native-dependency policy exception, the funnel shape behind the verbatim ACs, the batch shape behind the verbatim ACs, the A/B target), asked at the design step per DESIGN.md's batched ask; the pre-spec owns none of them
```

The request was issued as forge issue #975 (owner-authored, the fold umbrella for
#867 + #868, both closed not-planned into it). Quoted verbatim above; the four
slices and their landing order are the issue's own text.

## Checklist — elicitation-checklist@1 rows, applicable families

| field | value | provenance | receipt |
|---|---|---|---|
| user-scenario | every install's agents: `doc query`/`doc_search` answers in <1s warm, `workflow-status` polls in <8s; measured on this repo's live store (15,053 vectors) | repository | `rg -n "where embedding is not null" packages/agentic-workflow/src/doc/query.mjs` (line 348) + workflow-status wall probe run 2026-12-16 recorded in the unit doc Log |
| non-goals | #911 provider-side rerank stays its own issue; the sensor's one-read-only-pass contract unchanged; the measured-slower-than-sequential git-parallel comment stays untouched | request | #975 body §Out of scope (verbatim) |
| observation | per-slice commands: `doc --status`/`doc query` timing probes, `workflow-status --json-only` wall probe, `bun test packages/agentic-workflow/test/doc.*.test.mjs`, `bun test packages/agentic-workflow/test/workflow-status-*.test.mjs`, benchmark fixture | request | #867/#868 acceptance criteria (verbatim, kept per-slice) |
| reproducer | n/a — feature shape, no failing command; the baseline is measured, not broken | repository | `rg -n "latency" docs/ROADMAP.md` hits rows 867/868 |
| expected-behaviour | n/a — feature shape | repository | `rg -n "identical results to current JS implementation" docs/ROADMAP.md` (row 868) |
| blast-radius | the doc-index suite family (11 files) + workflow-status suite family (5 files) share the touched paths; no open PR or worktree occupies them (checked 2026-12-16) | repository | `rg -l "sensors/workflow-status" packages/agentic-workflow/test` (5 suite files) + `rg -l "doc/query.mjs" packages/agentic-workflow/test` — the touched set's own readers |
| held-constant | n/a — no module boundary moves; the hybrid result order is held (identical-within-float-tolerance is #868's own AC) | repository | `rg -n "identical results to current JS" docs/ROADMAP.md` (row 868, line 29) |
| boundary | none moves — `query.mjs` keeps its envelope contract; the sensor keeps Envelope v2 byte-for-byte | request | #975 body §Out of scope |
| reader | install operators (platform matrix) + this repo's docs (benchmarks) | request | #868 AC6, #867 AC6 |
| superseded | none — no existing prose states the new numbers; #867's measured-slower-than-sequential comment stays untouched | request | `rg -n "spawnSync beats" packages/agentic-workflow/src/runner/sensors/workflow-status.mjs` (line 379) |
| version-target | sqlite-vec npm package, exact pin, one lockfile (bun workspace) | repository | `rg -n "exact pins in one bun-workspace lockfile" AGENTS.md` (§Dependency policy) |
| removal-cost | reversible by reverting the lockfile + the seam's fallback tree; the native-dependency *policy* exception is the expensive half — the design step's question | repository | `rg -n "native dependency policy exception" docs/ROADMAP.md` (row 868, line 29) |
| measurement | current: `workflow-status` 6.6–7.1s (22 spawns: 17 git + 5 gh; gh ≈ 4.3–5.0s of it, `allPrStates` 2.4–3.5s alone); `doc query` vector pool: fetch-489ms/score-591ms ≈ 1.08s full-pool JS on 15,053×4099-floats, lazy top-200 candidate-scoped ≈ 101ms; sqlite-vec kNN k=200 ≈ 186–206ms with identical ordering (same top-5 rowids as JS cosine), vec0 build ≈ 4.3s, extension loads under bun (`sqlite-vec@0.1.6`, `vec_version()` v0.1.6); dimension probe: cos512 27ms vs cos4099 176ms | repository | `rg -n "lazy loading" docs/ROADMAP.md` (row 867, line 30) + probe runs recorded 2026-12-16 in the unit doc Log (E1–E4)
| budget | the origin ACs' numbers are the budget: `doc query` warm <1s, `workflow-status` <8s, cosine <150ms, store <100MB (via #867 AC3), precision within 5% | request | #867 §Acceptance criteria, #868 §Acceptance criteria (verbatim) |
| lane-collision | none — sibling worktrees 812/963 touch neither the doc/* nor workflow-status.mjs paths; no open PR does | repository | `rg -l "sensors/workflow-status.mjs" /home/agent/projects/agentic-workflow/.worktrees/feat-812-review-system-fold/docs feat-963-relay-pi-package/docs` — zero surface hits; `gh pr list --state open` none touch the paths (2026-12-16) |
| reversibility | each slice reverts as its own diff; the sqlite-vec slice additionally needs the optionalDependency removed — reversible, recorded | repository | `rg -n "four slices in ROI order" docs/ROADMAP.md` (row 975, line 263) |

## The four open design inputs (design step's, never the pre-spec's)

1. **#868's native-dependency policy exception** — the repo's rule is exact pins
   in one lockfile; a native C extension + optionalDependencies needs the four
   config-policy questions answered (AGENTS.md §Config policy for new features).
   The fold's own text routes it to design ("decided at design, never assumed").
2. **The funnel shape** — #867's ACs (<1s, precision ≤5%) do not prescribe how
   keys and vectors compose; the measured 101ms lazy probe replaces the fetch
   but reshapes which vectors join the fusion (vector-only candidates vs
   FTS-scoped). The design step owes the funnel decision.
3. **The batch shape** — the 22-spawn census is dominated by gh API latency
   (4.3–5.0s), not fork/exec; "one batched spawn emitting the same facts"
   (issue words) meets the one-read-only-pass contract and the F19 dimension
   budget at design.
4. **The A/B target** — #867 AC4's "within 5% of baseline" names the fixture the
   design step must declare (dataset, query set, metric) before the
   dimensionality slice can ship or be recorded as negative.

## Calibration

- One question maximum here: none earned — every checklist row was settled by
  the request or the probes; the four items above are design-tier by the
  layer's own boundary rule (ELICITATION.md §Boundary).
- Cross-family: same-family declared (this box runs one family; the degradation
  is the artifact's own shape, not a hidden assumption).
