# Telemetry — the session sample, its stores and the unit attribution rule

> Every settled session leaves one `telemetry-sample@2` row in
> `.pi/.telemetry/sessions.jsonl` and a cost projection in
> `docs/workflow/TIER_COST.md`. The live sink writes the row; a session that
> died before its sink fired is rebuilt from Pi's own transcript by
> `telemetry reconstruct`. This page owns the attribution rule reconstruction
> applies — it binds every future writer of reconstructed rows — and its receipt.

## The sample's `unit` is a spine field

`unit` is one of the three identity fields
(`TELEMETRY_SPINE_FIELDS = ["unit", "observed", "source"]`, owner:
`packages/agentic-workflow-schema/src/telemetry.ts`): a `null` unit is an
**unattributable** row, never a disabled stat, and `source` keeps the
`pi:reconstruct=<id>` or `pi:session=<id>` prefix that says which writer wrote
it. Attribution fills `unit` only — it never rewrites `source` or makes a
reconstructed row look live.

## The attribution rule (D1, issue #947)

A reconstructed sample's `unit` is decided from the transcript's **own evidence**
— the tool calls the session actually made — against the target checkout's **real
unit census** (the `docs/features|fix/<NN-slug>` directories it holds):

- **worktree evidence (strongest).** A `.worktrees/<name>` path the session's own
  `bash` command names settles the unit: the name carries the slug
  (`feat-424-foo` → `424-foo`, `fix-808-bar` → `808-bar`).
- **unit-doc WRITE.** A `docs/(features|fix)/<NN-slug>` path counts **only** when
  the transcript shows the session wrote there (`write`/`edit` under that dir); a
  `read` or a prose mention never attributes.
- **the honesty bar.** The named slugs must resolve to **exactly one** unit in the
  target census, else `unit: null` with a named reason: `none` (no evidence),
  `ambiguous` (more than one), `unresolved` (absent from this tree's census).

The rule is single-homed: `packages/agentic-workflow/src/telemetry/reconstruct.ts`
(`unitCensus`, `attributionOf`, the one `collectAttributionEvidence` that reads a
tool call) owns it; this page states it and no module re-derives it.

## What a reconstructed record reads from the transcript (#1030 S6)

Re-verified against the live store (2026-12-22), not inherited:
`pi-workflows:tool-timing` entries (9926, none malformed) sum into `tool_ms` and
`tools_by_name` on the JSONL tail; `started_at`/`ended_at`/`duration_ms` are the
first and last entry timestamps' distance; an executed `mcp__<server>__<tool>`
persists `toolName` on the `toolResult`, so `mcps` answers the server segment;
and the lifecycle tail — `aborts` (`cancel-signal`/`provider-retryable`/
`hard-failure`, from `stopReason` + `errorMessage` keywords only, never
subdivided), `stall_ms` (the wait after a failed turn, charged to its class, never
folded into `model_ms`/`tool_ms`) and bounded `error` text — rides the JSONL line
alone, the ledger row keeping its columns. No tool-timing entry → `tool_ms: null`;
absence stays absence. The live producer writes the same entry and tail, so
`tool_ms`, the window and `tools_by_name` agree (#1030 O4); `turns` and
`model_ms` differ (a transcript counts messages, sums durations).

## Where the answer is observable

The `telemetry reconstruct write` receipt (`telemetry-reconstruct@1`) reports
the answers it applied:

```text
attribution | attributed — rows that carry a unit | unattributed — rows left `unit: null` | by_source — counts keyed by `worktree` | `unit-doc-write` | `none` | `ambiguous` | `unresolved`
```

`telemetry query --by unit` groups the corpus on the same `unit` key the live
rows carry, so an attributed reconstructed row forms its unit group and an
unattributed one stays `(unnamed)` — no rollup store is invented to answer.

## Reading order

- `packages/agentic-workflow/src/telemetry/reconstruct.ts` — the rule and its
  receipt (the executable owner).
- `packages/agentic-workflow/test/telemetry-reconstruct.test.ts` — the
  attribution suite (worktree evidence, unit-doc write, read-only refusal,
  multi-unit refusal, evidence-less refusal, unknown-unit refusal, receipt,
  prefix preservation).
- `packages/agentic-workflow/test/telemetry-query.test.ts` — what an
  attributed reconstructed corpus answers under `--by unit`.
- `docs/workflow/TIER_COST.md` — the `tier-cost@2` row grammar the ledger
  projection feeds.
