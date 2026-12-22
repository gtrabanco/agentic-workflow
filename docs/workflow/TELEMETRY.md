# Telemetry — the session sample, its stores and the unit attribution rule

> Every settled session leaves one `telemetry-sample@2` row in
> `.pi/.telemetry/sessions.jsonl` and a cost projection in
> `docs/workflow/TIER_COST.md`. The live sink writes the row; a session that
> died before its sink fired is rebuilt from Pi's own transcript by
> `telemetry reconstruct`. This page owns the one attribution rule that
> reconstruction applies — it binds every future writer of reconstructed rows —
> and the surface the receipt prints it through.

## The sample's `unit` is a spine field

`unit` is the first of the three identity fields
(`TELEMETRY_SPINE_FIELDS = ["unit", "observed", "source"]`, owner:
`packages/agentic-workflow-schema/src/telemetry.ts`): a `null` unit is an
**unattributable** row, never a disabled stat, and `source` keeps the
`pi:reconstruct=<id>` or `pi:session=<id>` prefix that says which writer wrote
it. Attribution fills `unit` only — it never rewrites `source`, never turns a
reconstructed row into a live-looking one.

## The attribution rule (D1, issue #947)

A reconstructed sample's `unit` is decided from the transcript's **own
evidence** — the tool calls the session actually made — resolved against the
target checkout's **real unit census** (the `docs/features/<NN-slug>` and
`docs/fix/<NN-slug>` directories that checkout holds):

- **worktree evidence (strongest).** A `.worktrees/<name>` path a session's own
  `bash` command names settles the unit: the directory name carries the slug
  (`feat-424-foo` → the census row `424-foo`, `fix-808-bar` → `808-bar`).
- **unit-doc WRITE.** A `docs/(features|fix)/<NN-slug>` path counts **only**
  when the transcript shows the session wrote there — a `write` or `edit` tool
  call whose path falls under that directory. A `read`, a `grep`/`rg` mention
  or any other prose reference never attributes.
- **the honesty bar — what it refuses to guess.** The union of the named unit
  slugs must resolve to **exactly one** unit that exists in the target tree's
  census. Otherwise the answer is `unit: null`, with a named reason:
  - `none` — no worktree path and no unit-doc write: no evidence, no unit;
  - `ambiguous` — the session names more than one unit (a session that touched
    two branches is not either unit's session);
  - `unresolved` — the one unit the evidence names is not in the target tree's
    census (an older checkout's worktree, a renamed unit): the answer never
    leaves the local tree's real census.

A rule is single-homed: the executable rule is
`packages/agentic-workflow/src/telemetry/reconstruct.ts` (`unitCensus`,
`attributionOf`, and the one `collectAttributionEvidence` that reads a tool
call). This page states the rule; the code is its owner, and no second module
re-derives attribution.

## What a reconstructed record reads from the transcript (#1030 S6)

A transcript carries more than usage numbers, and the claims about what it
cannot answer were re-verified against the live store (1242 transcripts,
2026-12-22) instead of inherited from prose:

- **the tool budget:** `pi-workflows:tool-timing` custom entries carry
  `toolCallId`/`toolName`/`startedAt`/`completedAt`/`durationMs`/`isError`
  (9926 entries, none malformed), so `tool_ms` sums them and the JSONL tail
  keeps `tools_by_name` (`<toolName>` → milliseconds) beside it;
- **the session window:** `started_at`/`ended_at`/`duration_ms` are the first
  and last entry timestamps' own distance — wall clock, never model time;
- **executed MCP servers:** an executed `mcp__<server>__<tool>` name persists
  its `toolName` on the `toolResult` (4 hits), so `mcps` answers the server
  segment; a catalog mention alone still answers nothing;
- **the lifecycle tail:** `aborts` (`cancel-signal`/`provider-retryable`/
  `hard-failure`, classified from `stopReason` + `errorMessage` keywords only
  and never subdivided), `stall_ms` (the wait that follows a failed turn,
  charged to its class, never folded into `model_ms` or `tool_ms`) and bounded
  `error` text ride the JSONL line alone — the `tier-cost@2`/`@3` ledger row
  keeps its declared columns.

A transcript with no tool-timing entry answers `tool_ms: null` (never a zero),
and the counts answer their measured zeros; absence stays absence.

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
