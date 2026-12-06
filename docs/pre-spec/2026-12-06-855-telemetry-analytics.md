# Pre-spec — 855 telemetry-analytics

```text
pre-spec@1
id: 2026-12-06-855-telemetry-analytics
request: "Read old telemetry issues to add all requested features that were left as well." · "I want completely anon stats" · "With anonymous stats I mean no secret details, user must be able to disable certain stats and be able to add a writer of the telemetry/stats to external provider"
shape: feature
elicitor: glm (nan/glm5.3-flash)
implementer: glm (this lane session's family; dispatched execution phases inherit it unless the operator overrides at the hand-off)
same-family: the lane runs on one provider/session; no second family is reachable without an operator-side model override, so one family ran the checklist while dispatched phases inherit it
questions: none — the tracked request (issue #855) names the deliverable set, its surfaces and nine acceptance criteria, the owner's comment extends it with the historical-reconstruction items, and two follow-up chat turns answered the privacy posture (completely anonymous samples, no secret details, per-stat opt-out, an operator-added writer to an external provider); the remaining choices (PR-detection method, anonymity granularity, writer shape, retention) are design-tier and ride the design step's batched ask
```

| field | value | provenance | receipt |
|---|---|---|---|
| user-scenario | The operator installs the workflow and sees analytics across PRs, features, models and time: sessions auto-carry their PR number and unit, wall-clock duration, a `telemetry query` CLI answers filter/aggregation questions, `readTelemetry()`/`filterSamples()`/`aggregateBy()` are importable from the crate, JSON/CSV export feeds external tools, old Pi transcripts reconstruct in without duplication — and every egress point carries only anonymous, operator-approved fields | request | issue #855 body ("Enable cost attribution per PR/feature, model performance comparison, time investment tracking, and programmatic access to telemetry data for analysis and visualization.") + chat turns 2–3 |
| non-goals | Web UI (future, data layer only), real-time streaming, prompt-text storage, secrets in any payload; backward-compat shims for the widened sample (IR6); automatic upload — an external writer exists only where the operator declared one | request | issue #855 body (Out of scope) + charter `Data/PII` slot ("the repo processes no personal or production data"; doctor bundles ship anonymized) |
| observation | The commands and imports the issue's ACs name: PR branch → tagged session, `telemetry query` filters/aggregations, `telemetry export --format json` or `--format csv`, library imports, auto-reconstruction merge proof in the suites; the anonymity posture rides the same validators (payload field assertions in the sibling suites) | request | issue #855 Acceptance criteria 1–9 |
| lane-collision | No unit occupies the telemetry surfaces today: roadmap rows naming telemetry are 494 (done) and 812 (`idea` — an advisory report that *reads* the ledger, occupies no telemetry code path); the nearest pending fragments, #817 (review-change persist step) and #819 (fold/obligation ledger posture), touch other crate/schema files, so the batch planner orders lanes if they land concurrently | repository | `rg "telemetry" docs/ROADMAP.md` → lines 53 (494 done) and 243 (812 idea) |
| reversibility | Reversible — additive sample fields on the `#504` additive-widening pattern, new CLI subcommands (`query`, `export`), new library exports, new config keys, one publisher wiring; the reconstruction merge is dedup-keyed and idempotent (#623/#624 mechanism), so a full revert of the diff restores the pre-unit corpus | repository | `packages/agentic-workflow-schema/src/telemetry.ts` (additive widening rationale), `packages/agentic-workflow/src/telemetry/reconstruct.mjs` (keyed idempotent merge) |

No row ended `unknown`, so this file carries no `open-questions@1` block.
