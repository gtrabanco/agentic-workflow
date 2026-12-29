# Measured acceptance — what the risk tier cost

The classifier (`packages/agentic-workflow/src/runner/risk-tiers.mjs`) decides which tier a unit is; this
ledger records what that tier cost, one row per measured session, and
`scripts/tier-cost.ts` reads it. It exists because #360's non-goal forbids a
ceremony reduction that cannot show its measured delta: a `passive` unit that
skips the unit doc must be able to prove it skipped something.

**Row contract.** The block below is the grammar; `tests/normative-drift.test.mjs`
reads it (`normative-surfaces@1`) and `scripts/tier-cost.ts` refuses a table whose
header is not exactly its column list. A new column is a versioned grammar change,
never an extra cell: `tier-cost@2` (issue #504) added the work's identity and the
provider's token breakdown to the `@1` eight, `tier-cost@3` (issue #855) publishes
the widened sample's full column list and lets **any** cell be the literal `null`,
and all three grammars are read — a project still on `@1` or `@2` keeps appending
and reading the columns it was written with, and the writer follows whichever
block the file declares.

**`null` is the current grammar's way of saying "absent"** (issue #855). An
operator may switch a collected stat off (`telemetry.disabledStats`), and a
session may honestly not observe one; both are `null` in the sample and in every
projection of it, while `0` always means a measured zero. That is why this
repository's own ledger keeps `@2`: its ten committed rows were written with
digits-only cells, and a project's ledger is a document nothing rewrites to follow
a reader. The crate README carries `tier-cost@3`'s block; `telemetry query` and
`telemetry export` read either generation through the same reader.

**The wider sample lives in the JSONL, not in this table.** The `@2` row below
carries the cost projection (the identity, the provider's counts, the runtime's
milliseconds) and no session span. The per-session JSONL line carries every
published field — including the session's window (`started_at`, `ended_at`,
`duration_ms`), the wider identity (`provider`, `pr`, `issue`, `title`) and the
usage corpus (`subcommands`, `skills`, `tools`, `mcps`) — and that is what
`telemetry query` reads by default. The span is a session's own wall clock,
asked for explicitly (#855 S3); the row keeps the rule that model time and tool
time are the only durations it scores.

**Who writes a row.** The metric sink of `@gtrabanco/pi-agentic-workflow`
(`turn_start` → `turn_end` → `agent_settled` → `session_shutdown`), from the numbers the model
provider and the tool runtime already produced. No human and no model types a
value here: a cell that came from a prompt would be the defect #383 S7 forbids.
Since #623 the sample leaves memory at every settled run, and the sink keeps one
row per session: a later emission whose `source` the ledger already carries
replaces that row, while a new session appends its own. Two sessions append from
separate processes and the append is atomic, so neither row is lost to the other;
`session_shutdown` is the final, latched flush, not the only chance. The same
sample is also appended to a per-session JSONL file (`telemetry.jsonFile`,
`.pi/.telemetry/` `sessions.jsonl` by default — #504 S3) as one JSON object per
line, one line per settled run and cumulative, for a consumer that streams
instead of reading this document (a consumer differences consecutive lines; the
ledger holds the session's latest totals).

**The one reconstruction row.** `bunx -y @gtrabanco/agentic-workflow@$(awk -F'"' '/"version"/{print $4; exit}' "${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}/npm/node_modules/@gtrabanco/pi-agentic-workflow/package.json") telemetry reconstruct write`
(issue #624) is the second writer, and it is manual: when the sink never flushed
(a pi-web session stays alive between prompts, so `session_shutdown` never fires),
the command rebuilds the session from Pi's own transcript and appends it here. The
row is visibly not a unit sample: `unit`, `phase` and `version` are the literal
`null` (a transcript cannot attribute any of them), `changed_paths` and `tool_ms`
are `0` (the grammar's cells are digits only and the transcript cannot answer
them), and `source` is `pi:reconstruct=<session id>`. The reconstructed record's
usage corpus derives per cell from the transcript (#948): `tools` from the
executed `toolCall`/`toolResult` names, `subcommands` from the
`agentic_workflow_run` call's `subcommand` argument, `skills` from the first
user message's `<skill name>` tag, and `mcps` stays `null` — a catalog mention is
an offer, never an observation. A row already reconstructed has its null corpus
cells filled in place on the next `reconstruct write`, idempotently; a live row
is never touched and a second run is a no-op. `scripts/tier-cost.ts`
skips an unattributed row instead of refusing the ledger, so a reconstruction
never enters a tier or size comparison; a *named* unit that resolves to no carrier
is still refused. The grammar itself is unchanged: its one reader and writer live
in the crate's `src/telemetry/ledger.mjs`, and both `scripts/tier-cost.ts` and
the Pi sink consume them.

**What a row never carries.** No derived fact: the tier and the ceremony counts are repository facts that `scripts/tier-cost.ts` resolves from the unit's own carrier at read time, so a stored copy could only drift.  No prompt text, no model output, no diff, no file
content — and, in this table, no session span: the row's time is `model_ms` and
`tool_ms`, measured at turn boundaries. The wider sample's `duration_ms` is the
session's wall clock, asked for explicitly by #855 S3, and it lives in the JSONL
line and in the query answer — never in the scored row, where a session's
first-to-last timestamps would measure how long a person was away (the same
corpus shows gaps of 123 h against minutes of work).

**One row per session, not per day.** The unit and the date do not identify a
sample: one unit is worked across many sessions, and the second one would be
written over. The session half of `source` is what separates them, and the
writer's duplicate guard compares a whole row — an identical row is a repeated
emission, a different one is always a new sample.

**One row per (session, phase): `phase` names the command that started the
measured work.** Since #946 a settled run that ends in a different phase than the
last written row emits its own row, and the session's `source` identity carries
the phase discriminator — `pi:session=<id>#<phase>` — so the sink's
one-row-per-session guard never collapses two phases of one session. The phase
column equals the suffix; a session that ran one phase still emits exactly one
row, byte-identical in shape to before. The phase is carried by the spine
`source`, never by the nullable `phase` column, so a disabled `phase` stat keeps
its identity. What stays session-wide across a phase slice is the usage corpus
(`subcommands`, `skills`, `tools`, `mcps`) — "which commands did this session
run" is a property of the session, not of one phase (D5).

```text
tier-cost@2
column | shape | what it holds
unit | `<issue>-<slug>` | the unit the sample belongs to, as its directory is named under `docs/fix/` or `docs/features/`, or its `docs/passive/` id
phase | `<command \| null>` | the command that started the measured work, from the closed `PHASE_LABELS` vocabulary the schema package publishes
version | `<semver \| null>` | the `@gtrabanco/pi-agentic-workflow` version that produced the sample, read from its manifest at emit time
model | `<model id \| null>` | the model that served the most turns of the session, the first seen on a tie; a session that named none carries `null`
changed_paths | `<integer>` | how many paths the unit changed, counted when the sample is written — a count taken earlier would describe the tree before the session worked; the size tier (`prose \| small \| large`) is derived from it at read time, never stored
tokens | `<integer>` | the provider's own token count, summed over the unit's turns
turns | `<integer>` | how many assistant turns the unit took
input_tokens | `<integer>` | the provider's `usage.input`, summed over the unit's turns
output_tokens | `<integer>` | the provider's `usage.output`, summed over the same turns
cache_read_tokens | `<integer>` | the provider's `usage.cacheRead`, summed over the same turns
cache_write_tokens | `<integer>` | the provider's `usage.cacheWrite`, summed over the same turns
reasoning_tokens | `<integer>` | the provider's `usage.reasoning`, summed over the same turns
model_ms | `<integer>` | milliseconds the model spent producing those turns
tool_ms | `<integer>` | milliseconds the unit's tools spent, from the runtime's monotonic clock
observed | `<YYYY-MM-DD>` | the date the sample was taken
source | `<producer>:<ref>` | the producer's own provenance string, so a row traces back to the run that wrote it — the shipped sink writes `pi:session=<session id>`, or `pi:session=instance-<ref>` for a caller that had no session id at hand, never a shared constant
```

The `tier-cost@1` grammar — `unit`, `changed_paths`, `tokens`, `turns`,
`model_ms`, `tool_ms`, `observed`, `source` — is still read and still written to
a ledger that declares it. A ledger declares exactly one grammar; two blocks in
one file is a refusal.

Ceremony steps, as `skills/execute-phase/references/risk-tiers.md` declares them:
a unit doc, its phases, an evidence table and a review pass. A `passive` unit
owes none of them, so it records `0` and skips `4` — and that number is derived
from its carrier, never from a promise.

## Attribution

Measurement rows land here when a review-shape A/B runs: the numbers the
decision reads, the window they were taken in, and the command that produced
them (provenance per the observability requirement — a measurement row cites
its command and its date). The results CSV lives with the instrument; the row
names it. The rows are prose bullets, not a table: the telemetry reader owns
the first table after the grammar block and a second table here would be read
as sample rows.

- **ATTRIBUTION — 2026-12-16 — S7 (#836) — non-adoption recorded.** Campaign
  `docs/research/2026-11-28-review-on-slices-ab/harness/campaign.mjs` (CSV:
  `results/campaign-2026-12-16.csv`). Question: do the four prose-reading axes
  (seo/a11y/brand/design) delegated to a cheap unlimited model match the strong
  solo reviewer inside the ±1-id tolerance at a cost drop? Measured: U1
  delegate best 2/8 GT ids vs solo 7–8/8; U2 delegate 0–2/9 vs solo 6–7/9 —
  delta −5 to −7 ids, far outside the ±1 tolerance; the delegate context is
  18–99k tokens vs 174–177k strong-tier (~2× cheaper, cheap models unbilled).
  Verdict: quality delta far outside tolerance → the four axes are NOT
  delegated; the cost drop exists but not at the claimed quality.
- **ATTRIBUTION — 2026-12-16 — S8 (#839) — the flip is NOT measured in.** Same
  campaign (CSV: `results/campaign-2026-12-16.csv`). Question: does the
  parallel form (N=2 independent reviewers unioned) lift recall over a single
  reviewer (N=1) on a real repo unit? Measured: U1: N=1 glm 8, N=2-union 8;
  U1 deepseek N=1 7, N=2-union 7; U2: deepseek N=1 7, N=2-union 7; U2 glm N=1
  6, N=2-union 6 (one run errored) — no recall lift at ~2× tokens (N=2-union
  68k–353k vs N=1 35k–176k). Verdict: 2612.02313's parallel lift is refuted on
  this instrument at this scale → the adversarial default stays opt-in and the
  ladder stays "surfaced as a report line only".

- **ATTRIBUTION — 2026-12-21 — probe cost (#866) — under the wall.** Measurement
  run of the co-live lane rehearsal's `git merge-tree --write-tree --name-only
  --no-messages` plumbing: a 6-branch `/tmp` fixture repository (15 conflicting
  pairs) looped 20 times through the spawn the probe uses — 300 calls, 1967 ms
  total, **6.56 ms per pair-call**
  (`{"pairs_per_run":15,"runs":20,"calls":300,"total_ms":1967,"ms_per_call":6.56}`).
  A wave of 10 co-live lanes is 45 pairs ≈ 0.3 s, and a run with fewer than two
  in-flight lanes spawns nothing, so the probe stays always-on (never opt-in): it
  sits far under the 180 s push-gate wall `WALL_BUDGET_SECONDS` declares in
  `scripts/local-gate.ts`. Command: a `bun -e` harness over `spawnSync("git", …)`
  in a `mktemp -d` scratch repo (removed after the reading), per-call cost from
  the same `spawnSync` the probe uses.

## Reading it

```bash
bun scripts/tier-cost.ts read --ledger docs/workflow/TIER_COST.md
bun scripts/tier-cost.ts aggregate --ledger docs/workflow/TIER_COST.md
bun scripts/tier-cost.ts compare --ledger docs/workflow/TIER_COST.md
```

The reader stops at the first line of the table that is not a row, so the samples
table has to be last for the same reason the writer appends there.

**The review-composition economy fold's after-samples (#972, #825/#827/#826).**
Three of the fold's acceptance criteria are measured, never claimed: the
per-review token cost after the two ceremony passes retire (AC3, against the
12.2M/53-session baseline #825 cites), the first `size_tier:small` compressed
lane's cost (AC6, against the 817/816 baselines), and the first quoted one-shot
run (AC9, baseline 777-combined at 0.57M). Each row lands here only once its
sample exists — the sink writes it, never a hand — and the aggregation belongs
to #812's ceremony re-measure. Until then the unit doc's `## Future` and
`## Evidence` carry the open posture, and no figure is invented.

**What `aggregate` and `compare` project.** The row has carried
`cache_read_tokens`/`cache_write_tokens` since `tier-cost@2`; the comparison
started projecting them under issue #631, so every risk tier and every size tier
group answers the same five cells beside the counts it already answered — and so
does the top-level `cache` roll-up, which is the command-level answer to "does
this corpus measure cache at all". The block below is the output's fixed grammar
(`tests/normative-drift.test.mjs` reads it, and `tests/tier-cost.test.ts`
pins its verdict tokens to the module's exported set). **The row grammar does not
move**: no column was added, so `tier-cost@2` stays the current one and no adopted
ledger rewrites its declared block for a grammar it already writes.

```text
tier-cost-compare@1
key | shape | what it holds
cache_hit_rate | `<decimal \| null>` | the group's cached reads divided by every input-side token the provider reported — uncached input plus cache reads plus cache writes, to four decimals — or `null` when the group carries no rate (the verdict beside it says why); a cache write counts as a miss that populated the cache, never as a hit
cache_hit_rate_verdict | `measured` \| `no-cache-fields` \| `no-input-tokens` | which answer the rate is: `measured` when the group's rows answered the cells and they sum to more than nothing, `no-cache-fields` when no row answered them (an earlier grammar, an empty group), `no-input-tokens` when they were read and sum to zero input-side tokens — a fourth token is a new block version, never a quiet addition
cache_read_tokens_sum | `<integer \| null>` | the group's `cache_read_tokens` cells summed; `null`, never `0`, when no row answered the cell
cache_write_tokens_sum | `<integer \| null>` | the group's `cache_write_tokens` cells summed; `null` for the same reason
rows_with_cache_fields | `<integer>` | how many of the group's rows answered all three input-side cells, so a rate over a subset can never be read as a rate over the whole group
cache | `{verdict, rows, rows_with_cache_fields}` | the same three answers for the whole corpus, so the command says whether it measures cache at all before a reader hunts through the tiers
```

The per-session JSONL is read by the report CLI, which answers JSON by default
and a markdown table on request:

```bash
bun scripts/telemetry-report.ts --ledger docs/workflow/TIER_COST.md
bun scripts/telemetry-report.ts --ledger docs/workflow/TIER_COST.md --by phase --human
bun scripts/telemetry-report.ts --schema
```

`compare` exits `2` with `insufficient-corpus` while any tier that has samples
holds fewer than three units, naming the counts it saw. That is the honest
answer for this repository today: one unit of 128 recorded a tier. The
comparison is not a gate on anything — it reports.

## Samples

One row per measured session — a unit worked across three sessions is three
samples, and the per-tier aggregate is what reads them together. The table is
empty until the sink writes its first row; an empty table is a corpus of zero,
and the comparison says so instead of inventing a figure.

**Two branches appending here merge, they do not conflict.** The file is one of
the shared documents the `shared-merge` command owns (issue #630; the mechanics are `src/writer/shared-merge.mjs`): `.gitattributes`
names it `merge=agentic-shared-telemetry`, and the armed driver unions rows by
their `source` cell, appending the incoming branch's rows to this table instead of
rewriting the file — an identical row lands once, and a side that edited a
committed row instead of appending refuses closed (the row stays as it was and the
merge is left for a human). Two installation surfaces keep that true: the scaffold
(`init-workspace`, which appends the registry lines and runs
`bunx -y @gtrabanco/agentic-workflow@$(awk -F'"' '/"version"/{print $4; exit}' "${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}/npm/node_modules/@gtrabanco/pi-agentic-workflow/package.json") shared-merge --install`) and, for a project that had telemetry
before the class existed, `bunx -y @gtrabanco/agentic-workflow@$(awk -F'"' '/"version"/{print $4; exit}' "${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}/npm/node_modules/@gtrabanco/pi-agentic-workflow/package.json") telemetry merge-install`. The
reconciliation below arms the driver too. An un-armed clone degrades to git's
textual merge, which is the conflict this exists to prevent — `agentic-workflow
doctor` reports that state.

**This section is the file's last one, and that is a contract.** Two sessions of
one project append their rows from separate processes, so the writer takes an
`O_APPEND` on this file: the kernel places each line atomically and no byte of
what is already here is touched. No lock, no queue, no row lost to a concurrent
writer — and nothing may follow this table, because a row appended after
trailing prose would land outside it.

| unit | phase | version | model | changed_paths | tokens | turns | input_tokens | output_tokens | cache_read_tokens | cache_write_tokens | reasoning_tokens | model_ms | tool_ms | observed | source |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| null | null | null | qwen3.6 | 0 | 14807559 | 95 | 2059966 | 39593 | 12708000 | 0 | 13597 | 1119486 | 0 | 2026-11-20 | pi:reconstruct=01a1f83e-3635-7286-a21a-2bd682cd5a94 |
| null | null | null | qwen3.6 | 0 | 8467946 | 83 | 2785633 | 29401 | 5652912 | 0 | 10392 | 839016 | 0 | 2026-11-21 | pi:reconstruct=01a1fef7-d2b1-7521-b641-36d733bbf88a |
| null | null | null | qwen3.6 | 0 | 523797 | 9 | 142763 | 1658 | 379376 | 0 | 0 | 30138 | 0 | 2026-11-22 | pi:reconstruct=01a204d0-6010-738d-aa16-947293bd9f0f |
| null | null | null | qwen3.6 | 0 | 198036 | 5 | 52342 | 1070 | 144624 | 0 | 270 | 16344 | 0 | 2026-11-22 | pi:reconstruct=01a20515-97ae-738d-aa16-947a1d7a4222 |
| 719-nan-default-embed | execute-phase | 5.0.0-canary.20261122.1 | deepseek-v4-flash | 26 | 26892810 | 188 | 202789 | 52069 | 26637952 | 0 | 0 | 711715 | 2858436 | 2026-11-25 | pi:session=01a20fea-1d25-7011-a8cb-06c47b8c1c85 |
| 719-nan-default-embed | unit-lane | 5.0.0-canary.20261122.1 | glm5.3-flash | 18 | 4115012 | 35 | 325202 | 63218 | 3726592 | 0 | 42083 | 868584 | 6243 | 2026-11-25 | pi:session=01a21061-2b21-7011-a8cb-06e1d8be57dc |
| 719-nan-default-embed | execute-phase | 5.0.0-canary.20261122.1 | deepseek-v4-flash | 15 | 77452358 | 380 | 740668 | 114186 | 76597504 | 0 | 0 | 1447621 | 1244208 | 2026-11-25 | pi:session=01a21256-8244-7011-a8cb-06e5f918636a |
| 719-nan-default-embed | execute-phase | 5.0.0-canary.20261125.1 | deepseek-v4-flash | 44 | 7847823 | 97 | 494059 | 17124 | 7336640 | 0 | 0 | 281685 | 2993867 | 2026-11-26 | pi:session=01a213bc-f698-708b-a681-cd7e3c2fa0c8 |
| 753-review-on-slices | unit-lane | 5.0.0-canary.20261128.2 | glm5.3-flash | 30 | 14984033 | 71 | 421867 | 28534 | 14533632 | 0 | 15493 | 511033 | 1144022 | 2026-11-30 | pi:session=01a229d9-0e76-7755-ad77-4e066461cc8d |
| null | null | null | qwen4-35b-a3b | 0 | 993892 | 19 | 233129 | 4027 | 756736 | 0 | 1490 | 82341 | 0 | 2026-12-06 | pi:reconstruct=01a248f2-4616-7391-93fa-a4bb87379177 |
| null | null | null | qwen4-35b-a3b | 0 | 209184005 | 1333 | 13156615 | 404382 | 195623008 | 0 | 32037 | 7466219 | 37511 | 2026-12-06 | pi:reconstruct=01a24d90-f228-7391-93fa-a4d17b9d3765 |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 67092034 | 494 | 24073776 | 289666 | 42728592 | 0 | 286 | 3860280 | 39877 | 2026-12-10 | pi:reconstruct=01a25d90-6385-7423-9d87-6c4179df8cbe |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 10603907 | 91 | 2603124 | 54415 | 7946368 | 0 | 0 | 805309 | 0 | 2026-12-11 | pi:reconstruct=01a2672a-3cbb-765e-80eb-5bea6eec3319 |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 7046569 | 77 | 1788434 | 11031 | 5247104 | 0 | 0 | 310789 | 0 | 2026-12-12 | pi:reconstruct=01a268f3-d74d-7515-a9d3-b9324beb74b1 |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 10865430 | 119 | 476496 | 36806 | 10352128 | 0 | 0 | 514499 | 0 | 2026-12-14 | pi:reconstruct=01a27240-d0ac-777e-8e21-266fd0e33164 |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 49131368 | 268 | 859520 | 44264 | 48227584 | 0 | 0 | 1073856 | 0 | 2026-12-14 | pi:reconstruct=01a275ed-7eef-7534-979f-a34c2c8325c5 |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 3871986 | 53 | 152569 | 25465 | 3693952 | 0 | 0 | 247931 | 0 | 2026-12-14 | pi:reconstruct=01a27635-6b29-70f1-a30e-5fb70d05b341 |
| null | null | null | qwen4-35b-a3b | 0 | 1173954 | 23 | 204180 | 6014 | 963760 | 0 | 567 | 86250 | 0 | 2026-12-17 | pi:reconstruct=01a2824b-dc6c-7053-bbfb-8b9c9e4449fe |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 301486 | 7 | 46596 | 682 | 254208 | 0 | 0 | 19986 | 0 | 2026-12-17 | pi:reconstruct=01a28250-8aa0-7053-bbfb-8b9ef91efa5b |
| 55-executable-golden-fixture | fold-findings | 5.1.0-canary.20261217.2 | unlimited:z.ai/glm-5.3-flash | 5 | 11677580 | 73 | 346204 | 20784 | 11310592 | 0 | 0 | 322006 | 538166 | 2026-12-17 | pi:session=01a28501-6064-7066-9703-1cca2967b1d7#fold-findings |
| 55-executable-golden-fixture | log-session | 5.1.0-canary.20261217.2 | unlimited:z.ai/glm-5.3-flash | 6 | 1180327 | 6 | 6977 | 1766 | 1171584 | 0 | 0 | 21178 | 14636 | 2026-12-17 | pi:session=01a28501-6064-7066-9703-1cca2967b1d7#log-session |
| 55-executable-golden-fixture | workflow-status | 5.1.0-canary.20261217.2 | deepseek-v4-flash | 2 | 2018033 | 16 | 11252 | 3581 | 2003200 | 0 | 0 | 29467 | 34441 | 2026-12-17 | pi:session=01a28536-832e-7066-9703-1cd801e0bd64#workflow-status |
| 55-executable-golden-fixture | log-session | 5.1.0-canary.20261217.2 | unlimited:z.ai/glm-5.3-flash | 3 | 768691 | 6 | 120065 | 1970 | 646656 | 0 | 0 | 35812 | 7299 | 2026-12-17 | pi:session=01a28536-832e-7066-9703-1cd801e0bd64#log-session |
| 1042-bun-150-migration-d9 | flow | 5.1.0-canary.20261222.2 | unlimited:z.ai/glm-5.3-flash | 6 | 7791679 | 36 | 15374 | 8753 | 7767552 | 0 | 0 | 495560 | 7759 | 2026-12-22 | pi:session=01a29c3b-a17c-75ce-9242-670dc3290e25#flow |
| 1042-bun-150-migration-d9 | null | 5.1.0-canary.20261222.2 | deepseek-v4-flash | 9 | 14523093 | 100 | 70654 | 23511 | 14428928 | 0 | 0 | 350117 | 57973 | 2026-12-22 | pi:session=01a29c68-ab19-75ce-9242-67366b805a04 |
| 1042-bun-150-migration-d9 | null | 5.1.0-canary.20261222.2 | deepseek-v4-flash | 9 | 27981745 | 221 | 138394 | 60183 | 27783168 | 0 | 0 | 785481 | 1845611 | 2026-12-22 | pi:session=01a29c70-db41-75ce-9242-673a349661bd |
| 1042-bun-150-migration-d9 | null | 5.1.0-canary.20261222.2 | deepseek-v4-flash | 7 | 15881410 | 109 | 70498 | 26336 | 15784576 | 0 | 0 | 329550 | 79948 | 2026-12-22 | pi:session=01a29c9a-fcb9-75ce-9242-67445fcb2e09 |
| 1042-bun-150-migration-d9 | null | 5.1.0-canary.20261222.2 | deepseek-v4-flash | 12 | 11166866 | 102 | 68049 | 20929 | 11077888 | 0 | 0 | 305110 | 323151 | 2026-12-22 | pi:session=01a29ca3-439a-75ce-9242-6747e2c7c6bc |
| 1042-bun-150-migration-d9 | null | 5.1.0-canary.20261222.2 | deepseek-v4-flash | 10 | 7093362 | 71 | 98532 | 16142 | 6978688 | 0 | 0 | 258904 | 271158 | 2026-12-22 | pi:session=01a29cae-1904-75ce-9242-6749442ebb88 |
| 646-docs-skills-reconciliation | null | 5.1.0-canary.20261222.2 | deepseek-v4-flash | 6 | 29612474 | 185 | 442931 | 33031 | 29136512 | 0 | 0 | 621171 | 3086910 | 2026-12-22 | pi:session=01a29cba-efba-75ce-9242-674ad47db539 |
| null | null | 5.1.0-canary.20261222.2 | unlimited:z.ai/glm-5.3-flash | 4 | 7789505 | 41 | 22771 | 14286 | 7752448 | 0 | 0 | 200737 | 304392 | 2026-12-22 | pi:session=01a29cf6-cdcd-75ce-9242-67512ca038cf |
| 1042-bun-150-migration-d9 | null | 5.1.0-canary.20261222.2 | unlimited:z.ai/glm-5.3-flash | 14 | 105812827 | 528 | 226729 | 158770 | 105427328 | 0 | 0 | 2842318 | 2647231 | 2026-12-22 | pi:session=01a29d22-683c-75ce-9242-67535a7d618c |
| 1042-bun-150-migration-d9 | null | 5.1.0-canary.20261222.2 | unlimited:z.ai/glm-5.3-flash | 17 | 27992638 | 150 | 284827 | 41891 | 27665920 | 0 | 0 | 2138008 | 3424309 | 2026-12-22 | pi:session=01a29d7d-5134-75ce-9242-675512ad6607 |
| 1042-bun-150-migration-d9 | log-session | 5.1.0-canary.20261222.2 | unlimited:z.ai/glm-5.3-flash | 40 | 1156000 | 7 | 129679 | 1681 | 1024640 | 0 | 0 | 266142 | 6442 | 2026-12-22 | pi:session=01a29c9a-fcb9-75ce-9242-67445fcb2e09#log-session |
| 1042-bun-150-migration-d9 | log-session | 5.1.0-canary.20261222.2 | unlimited:z.ai/glm-5.3-flash | 41 | 2060144 | 12 | 164656 | 3008 | 1892480 | 0 | 0 | 419282 | 5676 | 2026-12-22 | pi:session=01a29c70-db41-75ce-9242-673a349661bd#log-session |
| 1042-bun-150-migration-d9 | log-session | 5.1.0-canary.20261222.2 | unlimited:z.ai/glm-5.3-flash | 43 | 1960101 | 12 | 157537 | 3652 | 1798912 | 0 | 0 | 433892 | 5998 | 2026-12-22 | pi:session=01a29c68-ab19-75ce-9242-67366b805a04#log-session |
| 1042-bun-150-migration-d9 | log-session | 5.1.0-canary.20261222.2 | unlimited:z.ai/glm-5.3-flash | 42 | 1965267 | 15 | 97161 | 2890 | 1865216 | 0 | 0 | 561358 | 4409 | 2026-12-22 | pi:session=01a29ca3-439a-75ce-9242-6747e2c7c6bc#log-session |
| 646-docs-skills-reconciliation | log-session | 5.1.0-canary.20261222.2 | unlimited:z.ai/glm-5.3-flash | 30 | 990282 | 5 | 198721 | 1417 | 790144 | 0 | 0 | 239571 | 7067 | 2026-12-22 | pi:session=01a29cba-efba-75ce-9242-674ad47db539#log-session |
| null | log-session | 5.1.0-canary.20261222.2 | unlimited:z.ai/glm-5.3-flash | 27 | 2486437 | 12 | 209166 | 2583 | 2274688 | 0 | 0 | 491717 | 8176 | 2026-12-22 | pi:session=01a29cf6-cdcd-75ce-9242-67512ca038cf#log-session |
| 1042-bun-150-migration-d9 | log-session | 5.1.0-canary.20261222.2 | unlimited:z.ai/glm-5.3-flash | 35 | 4356029 | 38 | 88230 | 8471 | 4259328 | 0 | 0 | 1130200 | 8178 | 2026-12-22 | pi:session=01a29cae-1904-75ce-9242-6749442ebb88#log-session |
| 1042-bun-150-migration-d9 | log-session | 5.1.0-canary.20261222.2 | unlimited:z.ai/glm-5.3-flash | 26 | 18233308 | 61 | 316838 | 7862 | 17908608 | 0 | 0 | 1617925 | 9762 | 2026-12-22 | pi:session=01a29d22-683c-75ce-9242-67535a7d618c#log-session |
| 1042-bun-150-migration-d9 | log-session | 5.1.0-canary.20261222.2 | unlimited:z.ai/glm-5.3-flash | 18 | 697905 | 3 | 232927 | 1234 | 463744 | 0 | 0 | 85024 | 2482 | 2026-12-22 | pi:session=01a29d7d-5134-75ce-9242-675512ad6607#log-session |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 14642623 | 110 | 269289 | 106710 | 14266624 | 0 | 0 | 2845367 | 247188 | 2026-12-16 | pi:reconstruct=01a27feb-acce-7053-bbfb-8b1982926c6e |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 395971 | 9 | 9984 | 6211 | 379776 | 0 | 0 | 108167 | 0 | 2026-12-16 | pi:reconstruct=01a2802f-f5d1-7053-bbfb-8b33381c4621 |
| null | null | null | unlimited:qwen/qwen4-35b-pi | 0 | 41304222 | 287 | 2898238 | 265440 | 38140544 | 0 | 0 | 3628848 | 609611 | 2026-12-16 | pi:reconstruct=01a280b3-1aca-7053-bbfb-8b5f250ff01c |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 179144 | 4 | 116679 | 3585 | 58880 | 0 | 0 | 45358 | 0 | 2026-12-17 | pi:reconstruct=01a2848f-ed52-7066-9703-1cbb30602d92 |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 3177530 | 44 | 138514 | 25896 | 3013120 | 0 | 0 | 607426 | 0 | 2026-12-18 | pi:reconstruct=01a28991-10d0-756c-8884-d0073c3787d6 |
| null | null | null | unlimited:qwen/qwen4-35b-pi | 0 | 1425212 | 27 | 231061 | 12583 | 1181568 | 0 | 0 | 173734 | 0 | 2026-12-19 | pi:reconstruct=01a28c9f-f9a3-756c-8884-d09860eb6bec |
| null | null | null | subscription:openai/gpt-6.3-astra | 0 | 55599800 | 191 | 2173983 | 135367 | 53290450 | 0 | 0 | 4480424 | 0 | 2026-12-20 | pi:reconstruct=01a29534-15dd-756c-8884-d135662fecf7 |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 262652 | 6 | 79723 | 1425 | 181504 | 0 | 0 | 39522 | 0 | 2026-12-21 | pi:reconstruct=01a29aba-63fb-77ac-be38-d5c1ffa4c903 |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 3356349 | 53 | 142203 | 11970 | 3202176 | 0 | 0 | 226454 | 57018 | 2026-12-22 | pi:reconstruct=01a29c27-2ac4-77ac-be38-d5f6860480f7 |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 3902848 | 68 | 114055 | 9977 | 3778816 | 0 | 0 | 272397 | 669352 | 2026-12-22 | pi:reconstruct=01a29c2d-7246-77ac-be38-d5f856b47bbe |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 77985222 | 466 | 803363 | 107811 | 77074048 | 0 | 0 | 10210215 | 9262301 | 2026-12-22 | pi:reconstruct=01a29e47-5298-75ce-9242-675a15b2b9af |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 1127122 | 20 | 92934 | 3020 | 1031168 | 0 | 0 | 134957 | 275501 | 2026-12-22 | pi:reconstruct=01a29e53-acf6-76fa-9df9-1969fe26be81 |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 43610775 | 284 | 463373 | 152074 | 42995328 | 0 | 0 | 2645752 | 458224 | 2026-12-22 | pi:reconstruct=01a29c3b-a17c-75ce-9242-670dc3290e25 |
| null | log-session | 5.1.0-canary.20261222.2 | unlimited:z.ai/glm-5.3-flash | 11 | 7232835 | 28 | 263965 | 4006 | 6964864 | 0 | 0 | 189625 | 120190 | 2026-12-22 | pi:session=01a29e47-5298-75ce-9242-675a15b2b9af#log-session |
| 1042-bun-150-migration-d9 | log-session | 5.1.0-canary.20261222.2 | unlimited:z.ai/glm-5.3-flash | 65 | 6562115 | 28 | 232044 | 6487 | 6323584 | 0 | 0 | 192123 | 180232 | 2026-12-22 | pi:session=01a29c3b-a17c-75ce-9242-670dc3290e25#log-session |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 2025679 | 36 | 71096 | 3607 | 1950976 | 0 | 0 | 192976 | 581892 | 2026-12-22 | pi:reconstruct=01a29f7a-db7f-75ce-9242-678d8edd6431 |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 1101038 | 21 | 61238 | 5432 | 1034368 | 0 | 0 | 148251 | 13850 | 2026-12-22 | pi:reconstruct=01a29fa1-d37a-75ce-9242-6794cf34bb46 |
| null | log-session | 5.1.0-canary.20261222.2 | unlimited:z.ai/glm-5.3-flash | 5 | 418087 | 7 | 6486 | 849 | 410752 | 0 | 0 | 48859 | 19303 | 2026-12-22 | pi:session=01a29fa1-d37a-75ce-9242-6794cf34bb46#log-session |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 2644546 | 54 | 23092 | 4238 | 2617216 | 0 | 0 | 438281 | 1759926 | 2026-12-22 | pi:reconstruct=01a29fb2-7eb9-75ce-9242-67981b47e466 |
| null | null | null | subscription:deepseek/deepseek-v4.1-flash-1214 | 0 | 92221725 | 182 | 3313549 | 222224 | 88685952 | 0 | 0 | 1135289 | 1769923 | 2026-12-22 | pi:reconstruct=01a29fcd-d899-75ce-9242-679e5759e9bc |
| null | log-session | 5.1.0-canary.20261222.2 | unlimited:z.ai/glm-5.3-flash | 58 | 1835098 | 3 | 611814 | 756 | 1222528 | 0 | 0 | 59015 | 9489 | 2026-12-22 | pi:session=01a29fcd-d899-75ce-9242-679e5759e9bc#log-session |
| null | null | null | subscription:deepseek/deepseek-v4.1-flash-1214 | 0 | 10652657 | 100 | 601931 | 37926 | 10012800 | 0 | 0 | 450768 | 796984 | 2026-12-22 | pi:reconstruct=01a2a022-2701-75ce-9242-67a983b30a19 |
| null | workflow-status | 5.1.0-canary.20261222.2 | subscription:deepseek/deepseek-v4.1-flash-1214 | 10 | 2632962 | 18 | 163219 | 7791 | 2461952 | 0 | 0 | 75451 | 69116 | 2026-12-23 | pi:session=01a2a022-2701-75ce-9242-67a983b30a19#workflow-status |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 2392679 | 34 | 80020 | 12499 | 2300160 | 0 | 0 | 227040 | 28814 | 2026-12-22 | pi:reconstruct=01a29c4f-5e19-75ce-9242-671c8561ddb1 |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 9281244 | 111 | 202528 | 65340 | 9013376 | 0 | 0 | 2172765 | 112293 | 2026-12-22 | pi:reconstruct=01a29c5f-5662-75ce-9242-672b532b2f19 |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 1327023 | 24 | 121369 | 7702 | 1197952 | 0 | 0 | 383433 | 24103 | 2026-12-22 | pi:reconstruct=01a29fc5-16f9-75ce-9242-679c5bf92b0f |
| 1050-materialization-gap-rungs | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 27596522 | 197 | 413779 | 64279 | 27118464 | 0 | 0 | 5434502 | 962385 | 2026-12-23 | pi:reconstruct=01a2a110-152d-74f0-a135-dd1104dca9c6 |
| 1050-materialization-gap-rungs | null | null | deepseek-v4-flash | 0 | 14652881 | 135 | 265171 | 26110 | 14361600 | 0 | 0 | 1027563 | 1246153 | 2026-12-23 | pi:reconstruct=01a2a163-88d2-74f0-a135-dd33f00dd2fd |
| 1050-materialization-gap-rungs | null | null | deepseek-v4-flash | 0 | 35669055 | 220 | 438143 | 58688 | 35172224 | 0 | 0 | 1352110 | 2311871 | 2026-12-23 | pi:reconstruct=01a2a169-e9c1-74f0-a135-dd367dfea902 |
| 1050-materialization-gap-rungs | null | null | deepseek-v4-flash | 0 | 30808419 | 206 | 751045 | 46750 | 30010624 | 0 | 0 | 1114299 | 3316831 | 2026-12-23 | pi:reconstruct=01a2a192-269f-74f0-a135-dd383645388b |
| 1050-materialization-gap-rungs | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 4098233 | 47 | 167428 | 36533 | 3894272 | 0 | 0 | 1445999 | 849370 | 2026-12-23 | pi:reconstruct=01a2a1c9-4b74-74f0-a135-dd40b9c4cf85 |
| 1050-materialization-gap-rungs | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 13148245 | 123 | 210181 | 58064 | 12880000 | 0 | 0 | 1233903 | 1907596 | 2026-12-23 | pi:reconstruct=01a2a1e0-9796-74f0-a135-dd4467cf00b6 |
| 1050-materialization-gap-rungs | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 24837865 | 171 | 358491 | 73230 | 24406144 | 0 | 0 | 1632459 | 2981267 | 2026-12-23 | pi:reconstruct=01a2a204-43f2-74f0-a135-dd4949c4b8a5 |
| 1050-materialization-gap-rungs | log-session | 5.1.0-canary.20261223.1 | unlimited:z.ai/glm-5.3-flash | 32 | 4343038 | 22 | 201875 | 3819 | 4137344 | 0 | 0 | 626663 | 384001 | 2026-12-23 | pi:session=01a2a169-e9c1-74f0-a135-dd367dfea902#log-session |
| 1050-materialization-gap-rungs | log-session | 5.1.0-canary.20261223.1 | unlimited:z.ai/glm-5.3-flash | 38 | 5009553 | 25 | 205110 | 3803 | 4800640 | 0 | 0 | 603794 | 264414 | 2026-12-23 | pi:session=01a2a110-152d-74f0-a135-dd1104dca9c6#log-session |
| 1050-materialization-gap-rungs | log-session | 5.1.0-canary.20261223.1 | unlimited:z.ai/glm-5.3-flash | 27 | 3250379 | 18 | 170748 | 3919 | 3075712 | 0 | 0 | 232169 | 521366 | 2026-12-23 | pi:session=01a2a192-269f-74f0-a135-dd383645388b#log-session |
| 1050-materialization-gap-rungs | log-session | 5.1.0-canary.20261223.1 | unlimited:z.ai/glm-5.3-flash | 35 | 3122345 | 25 | 125734 | 5251 | 2991360 | 0 | 0 | 438865 | 1135724 | 2026-12-23 | pi:session=01a2a163-88d2-74f0-a135-dd33f00dd2fd#log-session |
| 1050-materialization-gap-rungs | log-session | 5.1.0-canary.20261223.1 | unlimited:z.ai/glm-5.3-flash | 22 | 1969668 | 20 | 75303 | 3421 | 1890944 | 0 | 0 | 617234 | 127770 | 2026-12-23 | pi:session=01a2a1c9-4b74-74f0-a135-dd40b9c4cf85#log-session |
| 1050-materialization-gap-rungs | log-session | 5.1.0-canary.20261223.1 | unlimited:z.ai/glm-5.3-flash | 22 | 2704889 | 20 | 111936 | 4025 | 2588928 | 0 | 0 | 597936 | 190641 | 2026-12-23 | pi:session=01a2a1e0-9796-74f0-a135-dd4467cf00b6#log-session |
| 1050-materialization-gap-rungs | log-session | 5.1.0-canary.20261223.1 | unlimited:z.ai/glm-5.3-flash | 13 | 10392555 | 54 | 170138 | 7505 | 10214912 | 0 | 0 | 1027836 | 1347998 | 2026-12-23 | pi:session=01a2a204-43f2-74f0-a135-dd4949c4b8a5#log-session |
| 1050-materialization-gap-rungs | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 18389263 | 175 | 152140 | 30147 | 18206976 | 0 | 0 | 1073051 | 8547228 | 2026-12-23 | pi:reconstruct=01a2a3ab-2108-74f0-a135-dd678f5e994b |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 25179020 | 207 | 805266 | 143098 | 24230656 | 0 | 0 | 3184484 | 2654503 | 2026-12-23 | pi:reconstruct=01a2a053-ba0f-75ce-9242-67acf280d8f5 |
| 444-decision-substrate | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 27893606 | 187 | 196406 | 75312 | 27621888 | 0 | 0 | 5615971 | 76488 | 2026-12-23 | pi:reconstruct=01a2a15b-a1fa-74f0-a135-dd2f4bb45d03 |
| null | null | null | deepseek-v4-flash | 0 | 14612760 | 121 | 589741 | 26091 | 13996928 | 0 | 0 | 710509 | 67041 | 2026-12-23 | pi:reconstruct=01a2a1b2-8462-74f0-a135-dd3b84e70db1 |
| 444-decision-substrate | null | null | deepseek-v4-flash | 0 | 20375755 | 161 | 151014 | 30181 | 20194560 | 0 | 0 | 602099 | 189698 | 2026-12-23 | pi:reconstruct=01a2a1be-7999-74f0-a135-dd3eff9199ea |
| 444-decision-substrate | null | null | deepseek-v4-flash | 0 | 33578024 | 215 | 375458 | 65542 | 33137024 | 0 | 0 | 1106193 | 2465646 | 2026-12-23 | pi:reconstruct=01a2a1ca-a4ef-74f0-a135-dd42bd6daec9 |
| 444-decision-substrate | null | null | deepseek-v4-flash | 0 | 13107684 | 110 | 259118 | 22966 | 12825600 | 0 | 0 | 638837 | 116270 | 2026-12-23 | pi:reconstruct=01a2a1fe-28e0-74f0-a135-dd46c9afeb8a |
| 444-decision-substrate | null | null | deepseek-v4-flash | 0 | 58114625 | 341 | 741253 | 60604 | 57312768 | 0 | 0 | 1531644 | 11910534 | 2026-12-23 | pi:reconstruct=01a2a204-faf1-74f0-a135-dd4a7ae1d0f1 |
| null | null | null | deepseek-v4-flash | 0 | 30541780 | 231 | 473904 | 45732 | 30022144 | 0 | 0 | 1285231 | 1156232 | 2026-12-23 | pi:reconstruct=01a2a2ce-ca6f-74f0-a135-dd4d9b94ba28 |
| 444-decision-substrate | null | null | deepseek-v4-flash | 0 | 77592308 | 428 | 779596 | 74024 | 76738688 | 0 | 0 | 2093639 | 3521540 | 2026-12-23 | pi:reconstruct=01a2a2ee-5d09-74f0-a135-dd4f1b2825e1 |
| 444-decision-substrate | log-session | 5.1.0-canary.20261223.1 | unlimited:z.ai/glm-5.3-flash | 21 | 2581818 | 10 | 222983 | 1459 | 2357376 | 0 | 0 | 161444 | 39971 | 2026-12-23 | pi:session=01a2a2ee-5d09-74f0-a135-dd4f1b2825e1#log-session |
| 444-decision-substrate | log-session | 5.1.0-canary.20261223.1 | unlimited:z.ai/glm-5.3-flash | 35 | 3301721 | 15 | 186759 | 2130 | 3112832 | 0 | 0 | 202688 | 17426 | 2026-12-23 | pi:session=01a2a204-faf1-74f0-a135-dd4a7ae1d0f1#log-session |
| 444-decision-substrate | log-session | 5.1.0-canary.20261223.1 | unlimited:z.ai/glm-5.3-flash | 43 | 1616944 | 8 | 167097 | 1527 | 1448320 | 0 | 0 | 164340 | 92994 | 2026-12-23 | pi:session=01a2a1ca-a4ef-74f0-a135-dd42bd6daec9#log-session |
| 444-decision-substrate | log-session | 5.1.0-canary.20261223.1 | unlimited:z.ai/glm-5.3-flash | 48 | 1960864 | 13 | 143741 | 1699 | 1815424 | 0 | 0 | 201399 | 82265 | 2026-12-23 | pi:session=01a2a1b2-8462-74f0-a135-dd3b84e70db1#log-session |
| 444-decision-substrate | log-session | 5.1.0-canary.20261223.1 | unlimited:z.ai/glm-5.3-flash | 53 | 3421964 | 17 | 204777 | 3107 | 3214080 | 0 | 0 | 210786 | 97418 | 2026-12-23 | pi:session=01a2a15b-a1fa-74f0-a135-dd2f4bb45d03#log-session |
| 444-decision-substrate | log-session | 5.1.0-canary.20261223.1 | unlimited:z.ai/glm-5.3-flash | 25 | 2639061 | 14 | 153795 | 3474 | 2481792 | 0 | 0 | 168683 | 179340 | 2026-12-23 | pi:session=01a2a2ce-ca6f-74f0-a135-dd4d9b94ba28#log-session |
| null | log-session | 5.1.0-canary.20261223.1 | unlimited:z.ai/glm-5.3-flash | 37 | 2647726 | 18 | 114495 | 2287 | 2530944 | 0 | 0 | 229517 | 78910 | 2026-12-23 | pi:session=01a2a1fe-28e0-74f0-a135-dd46c9afeb8a#log-session |
| null | log-session | 5.1.0-canary.20261223.1 | unlimited:z.ai/glm-5.3-flash | 47 | 2957665 | 19 | 123384 | 2281 | 2832000 | 0 | 0 | 198802 | 138255 | 2026-12-23 | pi:session=01a2a1be-7999-74f0-a135-dd3eff9199ea#log-session |
| null | null | 5.1.0-canary.20261222.2 | unlimited:z.ai/glm-5.3-flash | 2 | 4629167 | 45 | 31550 | 31089 | 4566528 | 0 | 0 | 935127 | 14184 | 2026-12-23 | pi:session=01a2a053-ba0f-75ce-9242-67acf280d8f5 |
| null | null | null | qwen4-35b-a3b | 0 | 997868 | 16 | 19151 | 5405 | 973312 | 0 | 2474 | 119247 | 23345 | 2026-12-23 | pi:reconstruct=01a2a10e-0837-74f0-a135-dd0fcb161b3f |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 1225156 | 19 | 140443 | 6953 | 1077760 | 0 | 1730 | 437847 | 315789 | 2026-12-23 | pi:reconstruct=01a2a150-ab75-74f0-a135-dd290200e094 |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 8866152 | 80 | 339318 | 101362 | 8425472 | 0 | 0 | 1826712 | 310762 | 2026-12-23 | pi:reconstruct=01a2a35c-c6ac-74f0-a135-dd5589716076 |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 3371955 | 59 | 85665 | 7954 | 3278336 | 0 | 0 | 155908 | 523324 | 2026-12-23 | pi:reconstruct=01a2a370-b230-74f0-a135-dd5f795e984d |
| 1050-materialization-gap-rungs | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 38486754 | 258 | 755188 | 136942 | 37594624 | 0 | 0 | 3107920 | 9262492 | 2026-12-23 | pi:reconstruct=01a2a376-4722-74f0-a135-dd65643149ca |
| 1050-materialization-gap-rungs | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 5739800 | 58 | 301533 | 25147 | 5413120 | 0 | 12571 | 415183 | 832053 | 2026-12-23 | pi:reconstruct=01a2a3b2-1cff-74f0-a135-dd6ae371b09b |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 1808817 | 28 | 63207 | 3018 | 1742592 | 0 | 0 | 113670 | 510909 | 2026-12-23 | pi:reconstruct=01a2a46b-34fa-74f0-a135-dd715ac16032 |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 27076284 | 268 | 327952 | 43948 | 26704384 | 0 | 0 | 800500 | 5690027 | 2026-12-25 | pi:reconstruct=01a2adbd-357e-76e0-9f19-0f2aa95469ae |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 21069345 | 162 | 662198 | 95339 | 20311808 | 0 | 6342 | 1233289 | 1119374 | 2026-12-24 | pi:reconstruct=01a2a669-61af-73a9-9dfe-646b3de459df |
| null | null | null | deepseek-v4-flash | 0 | 3324957 | 47 | 243828 | 7209 | 3073920 | 0 | 225 | 112021 | 74323 | 2026-12-24 | pi:reconstruct=01a2a6ae-7d3b-77e0-a3e5-11935da5d2dd |
| null | null | null | deepseek-v4-flash | 0 | 4511590 | 56 | 200706 | 11620 | 4299264 | 0 | 0 | 158124 | 558496 | 2026-12-24 | pi:reconstruct=01a2a870-ca14-77e0-a3e5-11a005361568 |
| null | null | null | deepseek-v4-flash | 0 | 41013887 | 253 | 436619 | 67572 | 40509696 | 0 | 0 | 972798 | 5779517 | 2026-12-24 | pi:reconstruct=01a2a875-3212-77e0-a3e5-11a3a4ba765a |
| null | log-session | 5.1.0-canary.20261224.2 | unlimited:z.ai/glm-5.3-flash | 6 | 307997 | 3 | 93573 | 1048 | 213376 | 0 | 0 | 15363 | 16961 | 2026-12-24 | pi:session=01a2a870-ca14-77e0-a3e5-11a005361568#log-session |
| null | log-session | 5.1.0-canary.20261224.2 | unlimited:z.ai/glm-5.3-flash | 9 | 1476069 | 18 | 85044 | 1585 | 1389440 | 0 | 0 | 31088 | 55287 | 2026-12-24 | pi:session=01a2a6ae-7d3b-77e0-a3e5-11935da5d2dd#log-session |
| null | null | null | deepseek-v4-flash | 0 | 18377082 | 172 | 241863 | 32563 | 18102656 | 0 | 0 | 601151 | 751269 | 2026-12-24 | pi:reconstruct=01a2a8d9-d2b3-77e0-a3e5-11b413c2739d |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 92514520 | 480 | 741084 | 201852 | 91571584 | 0 | 44845 | 3530005 | 11451586 | 2026-12-24 | pi:reconstruct=01a2a8eb-5884-77e0-a3e5-11ba86f511d1 |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 88555790 | 546 | 365592 | 136694 | 88053504 | 0 | 12063 | 2766050 | 7633203 | 2026-12-24 | pi:reconstruct=01a2a95e-28f8-76e0-9f19-0ee3a46ed7d6 |
| 1053-tla-ts-model-checking-dogfooding | log-session | 5.1.0-canary.20261224.2 | unlimited:z.ai/glm-5.3-flash | 22 | 39368592 | 157 | 408781 | 88515 | 38871296 | 0 | 62791 | 1872585 | 5969748 | 2026-12-25 | pi:session=01a2a8eb-5884-77e0-a3e5-11ba86f511d1#log-session |
| null | null | null | unlimited:qwen/qwen4-35b-pi | 0 | 2784280 | 37 | 142926 | 21706 | 2619648 | 0 | 0 | 377896 | 400107 | 2026-12-25 | pi:reconstruct=01a2adad-135e-76e0-9f19-0f22fece0a5d |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 10190777 | 121 | 200837 | 24500 | 9965440 | 0 | 0 | 492614 | 1257638 | 2026-12-25 | pi:reconstruct=01a2adaf-1b5c-76e0-9f19-0f2424405226 |
| null | log-session | 5.1.0-canary.20261224.2 | unlimited:z.ai/glm-5.3-flash | 4 | 7114157 | 76 | 115324 | 6705 | 6992128 | 0 | 0 | 105240 | 1119766 | 2026-12-25 | pi:session=01a2adaf-1b5c-76e0-9f19-0f2424405226#log-session |
| 1109-pi-core-extract | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 74790234 | 394 | 452737 | 116825 | 74220672 | 0 | 0 | 1586162 | 1086066 | 2026-12-25 | pi:reconstruct=01a2ae32-9249-7418-9480-a24f6c00c9bf |
| 1109-pi-core-extract | null | null | deepseek-v4-flash | 0 | 17954766 | 145 | 476490 | 25604 | 17452672 | 0 | 0 | 437464 | 270224 | 2026-12-25 | pi:reconstruct=01a2ae48-52a6-7418-9480-a25dbf79a455 |
| 1109-pi-core-extract | null | null | deepseek-v4-flash | 0 | 79549591 | 420 | 539972 | 77267 | 78932352 | 0 | 0 | 1288288 | 3224148 | 2026-12-25 | pi:reconstruct=01a2ae72-dadb-7418-9480-a2662220b37f |
| null | null | null | deepseek-v4-flash | 0 | 98145727 | 481 | 603391 | 83008 | 97459328 | 0 | 0 | 1397311 | 1397421 | 2026-12-25 | pi:reconstruct=01a2aeb4-1f44-7418-9480-a271fe4e2428 |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 6967827 | 98 | 180126 | 58997 | 6728704 | 0 | 0 | 613653 | 2045414 | 2026-12-25 | pi:reconstruct=01a2aed6-c4ec-7418-9480-a27311164468 |
| 1109-pi-core-extract | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 42604150 | 325 | 548294 | 65072 | 41990784 | 0 | 0 | 1489356 | 12174937 | 2026-12-25 | pi:reconstruct=01a2aefb-5223-7418-9480-a27e32dc802d |
| null | log-session | 5.1.0-canary.20261225.1 | unlimited:z.ai/glm-5.3-flash | 24 | 1426642 | 16 | 91778 | 2768 | 1332096 | 0 | 0 | 79647 | 152957 | 2026-12-25 | pi:session=01a2aed6-c4ec-7418-9480-a27311164468#log-session |
| null | log-session | 5.1.0-canary.20261225.1 | unlimited:z.ai/glm-5.3-flash | 393 | 7741327 | 30 | 255137 | 3694 | 7482496 | 0 | 0 | 118605 | 127837 | 2026-12-25 | pi:session=01a2ae72-dadb-7418-9480-a2662220b37f#log-session |
| 1109-pi-core-extract | log-session | 5.1.0-canary.20261225.1 | unlimited:z.ai/glm-5.3-flash | 395 | 3070521 | 20 | 149130 | 3375 | 2918016 | 0 | 0 | 102725 | 200993 | 2026-12-25 | pi:session=01a2ae48-52a6-7418-9480-a25dbf79a455#log-session |
| 1109-pi-core-extract | log-session | 5.1.0-canary.20261225.1 | unlimited:z.ai/glm-5.3-flash | 54 | 26105623 | 93 | 288969 | 10318 | 25806336 | 0 | 0 | 280058 | 269854 | 2026-12-25 | pi:session=01a2aeb4-1f44-7418-9480-a271fe4e2428#log-session |
| 1109-pi-core-extract | log-session | 5.1.0-canary.20261225.1 | unlimited:z.ai/glm-5.3-flash | 398 | 42774893 | 177 | 240065 | 24364 | 42510464 | 0 | 0 | 527630 | 928919 | 2026-12-25 | pi:session=01a2ae32-9249-7418-9480-a24f6c00c9bf#log-session |
| 1109-pi-core-extract | log-session | 5.1.0-canary.20261225.1 | unlimited:z.ai/glm-5.3-flash | 26 | 33163397 | 192 | 399298 | 24771 | 32739328 | 0 | 0 | 993447 | 11969295 | 2026-12-26 | pi:session=01a2aefb-5223-7418-9480-a27e32dc802d#log-session |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 42879992 | 369 | 458542 | 68938 | 42352512 | 0 | 0 | 1740049 | 15201582 | 2026-12-26 | pi:reconstruct=01a2afe3-af61-7418-9480-a2b9844645b4 |
| null | log-session | 5.1.0-canary.20261225.1 | unlimited:z.ai/glm-5.3-flash | 6 | 34002904 | 237 | 207331 | 31605 | 33763968 | 0 | 0 | 696391 | 9053983 | 2026-12-26 | pi:session=01a2afe3-af61-7418-9480-a2b9844645b4#log-session |
| 1023-product-proj-purge | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 27417241 | 193 | 472195 | 84886 | 26860160 | 0 | 0 | 1235274 | 231962 | 2026-12-25 | pi:reconstruct=01a2ae33-33cc-7418-9480-a250b2637506 |
| 1023-product-proj-purge | null | 5.1.0-canary.20261225.1 | deepseek-v4-flash | 10 | 8388458 | 69 | 37120 | 15466 | 8335872 | 0 | 0 | 186144 | 2920394 | 2026-12-25 | pi:session=01a2ae73-d880-7418-9480-a26ae5902df2 |
| 1023-product-proj-purge | null | null | subscription:deepseek/deepseek-v4.1-flash-1214 | 0 | 203155728 | 507 | 787949 | 398883 | 201968896 | 0 | 0 | 4999080 | 3086837 | 2026-12-25 | pi:reconstruct=01a2aea5-9e6d-7418-9480-a26ff8ea550d |
| 1023-product-proj-purge | null | 5.1.0-canary.20261225.1 | deepseek-v4-flash | 17 | 32509706 | 196 | 103138 | 41256 | 32365312 | 0 | 0 | 538684 | 2943124 | 2026-12-25 | pi:session=01a2af60-e45c-7418-9480-a2a5d4f55366 |
| 1023-product-proj-purge | null | null | deepseek-v4-flash | 0 | 12150904 | 95 | 279323 | 22621 | 11848960 | 0 | 0 | 493679 | 155845 | 2026-12-25 | pi:reconstruct=01a2af98-1e8c-7418-9480-a2a981188818 |
| 1023-product-proj-purge | null | null | deepseek-v4-flash | 0 | 14571956 | 146 | 203778 | 23346 | 14344832 | 0 | 0 | 605056 | 594483 | 2026-12-25 | pi:reconstruct=01a2af9b-e6a5-7418-9480-a2aa22836a48 |
| 1023-product-proj-purge | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 26067865 | 205 | 378183 | 54738 | 25634944 | 0 | 0 | 843515 | 7008355 | 2026-12-26 | pi:reconstruct=01a2afa8-2055-7418-9480-a2acc82c069c |
| 1023-product-proj-purge | log-session | 5.1.0-canary.20261225.1 | unlimited:z.ai/glm-5.3-flash | 107 | 905450 | 7 | 93861 | 1989 | 809600 | 0 | 0 | 213452 | 18399 | 2026-12-26 | pi:session=01a2ae73-d880-7418-9480-a26ae5902df2#log-session |
| null | log-session | 5.1.0-canary.20261225.1 | unlimited:z.ai/glm-5.3-flash | 102 | 5181182 | 10 | 510047 | 2079 | 4669056 | 0 | 0 | 254916 | 53090 | 2026-12-26 | pi:session=01a2aea5-9e6d-7418-9480-a26ff8ea550d#log-session |
| 1023-product-proj-purge | log-session | 5.1.0-canary.20261225.1 | unlimited:z.ai/glm-5.3-flash | 27 | 5778188 | 29 | 195498 | 4322 | 5578368 | 0 | 0 | 384943 | 56115 | 2026-12-26 | pi:session=01a2af60-e45c-7418-9480-a2a5d4f55366#log-session |
| 1023-product-proj-purge | log-session | 5.1.0-canary.20261225.1 | unlimited:z.ai/glm-5.3-flash | 12 | 3433706 | 26 | 100404 | 4022 | 3329280 | 0 | 0 | 429449 | 87206 | 2026-12-26 | pi:session=01a2af9b-e6a5-7418-9480-a2aa22836a48#log-session |
| 1023-product-proj-purge | log-session | 5.1.0-canary.20261225.1 | unlimited:z.ai/glm-5.3-flash | 16 | 5669266 | 37 | 123338 | 6856 | 5539072 | 0 | 0 | 826478 | 230242 | 2026-12-26 | pi:session=01a2af98-1e8c-7418-9480-a2a981188818#log-session |
| 1023-product-proj-purge | null | null | deepseek-v4-flash | 0 | 42481645 | 272 | 428483 | 62762 | 41990400 | 0 | 0 | 999745 | 3285734 | 2026-12-26 | pi:reconstruct=01a2afe5-82cb-7418-9480-a2ba2f93010c |
| 1023-product-proj-purge | log-session | 5.1.0-canary.20261225.1 | unlimited:z.ai/glm-5.3-flash | 13 | 3930466 | 21 | 190962 | 2800 | 3736704 | 0 | 0 | 98380 | 29275 | 2026-12-26 | pi:session=01a2afa8-2055-7418-9480-a2acc82c069c#log-session |
| 1023-product-proj-purge | null | null | deepseek-v4-flash | 0 | 57999278 | 332 | 742880 | 65486 | 57190912 | 0 | 0 | 1317553 | 4971253 | 2026-12-26 | pi:reconstruct=01a2b022-d500-7418-9480-a2cd5e5c7473 |
| 1023-product-proj-purge | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 40982255 | 318 | 395956 | 97723 | 40488576 | 0 | 0 | 1654687 | 1385880 | 2026-12-26 | pi:reconstruct=01a2b0af-b451-7418-9480-a2f1c26fc222 |
| 1023-product-proj-purge | log-session | 5.1.0-canary.20261225.1 | unlimited:z.ai/glm-5.3-flash | 19 | 1540375 | 6 | 248770 | 2261 | 1289344 | 0 | 0 | 76843 | 7901 | 2026-12-26 | pi:session=01a2b022-d500-7418-9480-a2cd5e5c7473#log-session |
| null | log-session | 5.1.0-canary.20261225.1 | unlimited:z.ai/glm-5.3-flash | 29 | 3329672 | 16 | 176061 | 3019 | 3150592 | 0 | 0 | 177773 | 88852 | 2026-12-26 | pi:session=01a2afe5-82cb-7418-9480-a2ba2f93010c#log-session |
| null | log-session | 5.1.0-canary.20261225.1 | unlimited:z.ai/glm-5.3-flash | 8 | 6701630 | 35 | 197841 | 3821 | 6499968 | 0 | 0 | 292905 | 32182 | 2026-12-26 | pi:session=01a2b0af-b451-7418-9480-a2f1c26fc222#log-session |
| 1023-product-proj-purge | log-session | 5.1.0-canary.20261225.1 | unlimited:z.ai/glm-5.3-flash | 125 | 4556901 | 25 | 150674 | 4947 | 4401280 | 0 | 0 | 242176 | 123041 | 2026-12-26 | pi:session=01a2ae33-33cc-7418-9480-a250b2637506#log-session |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 36009247 | 197 | 680335 | 180752 | 35148160 | 0 | 0 | 2609076 | 236328 | 2026-12-26 | pi:reconstruct=01a2b125-b086-7418-9480-a3225768a192 |
| 1129-telemetry-session-row-pingpong | null | null | deepseek-v4-flash | 0 | 16336461 | 148 | 268772 | 28265 | 16039424 | 0 | 0 | 824318 | 421676 | 2026-12-26 | pi:reconstruct=01a2b2dc-ccc9-7418-9480-a33846ff5057 |
| 1129-telemetry-session-row-pingpong | null | null | deepseek-v4-flash | 0 | 20853702 | 163 | 342796 | 59194 | 20451712 | 0 | 0 | 1010092 | 1551679 | 2026-12-26 | pi:reconstruct=01a2b2e4-4507-7418-9480-a33f8c925bc8 |
| 1129-telemetry-session-row-pingpong | null | null | deepseek-v4-flash | 0 | 13118436 | 120 | 205889 | 32803 | 12879744 | 0 | 0 | 660399 | 1541140 | 2026-12-26 | pi:reconstruct=01a2b302-a6fe-7418-9480-a344620ca34e |
| 1129-telemetry-session-row-pingpong | null | null | deepseek-v4-flash | 0 | 35571168 | 214 | 435355 | 62789 | 35073024 | 0 | 0 | 1029470 | 379131 | 2026-12-26 | pi:reconstruct=01a2b31f-862b-7418-9480-a34b7212dd28 |
| null | null | null | deepseek-v4-flash | 0 | 39215382 | 262 | 632915 | 59587 | 38522880 | 0 | 0 | 970164 | 4036968 | 2026-12-26 | pi:reconstruct=01a2b32e-2e02-7418-9480-a3509ddd8aff |
| 1129-telemetry-session-row-pingpong | log-session | 5.1.0-canary.20261225.1 | unlimited:z.ai/glm-5.3-flash | 21 | 1321772 | 10 | 96739 | 1481 | 1223552 | 0 | 0 | 227947 | 55321 | 2026-12-26 | pi:session=01a2b302-a6fe-7418-9480-a344620ca34e#log-session |
| 1129-telemetry-session-row-pingpong | log-session | 5.1.0-canary.20261225.1 | unlimited:z.ai/glm-5.3-flash | 16 | 2227165 | 10 | 188409 | 2148 | 2036608 | 0 | 0 | 261770 | 48900 | 2026-12-26 | pi:session=01a2b31f-862b-7418-9480-a34b7212dd28#log-session |
| 1129-telemetry-session-row-pingpong | log-session | 5.1.0-canary.20261225.1 | unlimited:z.ai/glm-5.3-flash | 24 | 4100614 | 25 | 159383 | 4335 | 3936896 | 0 | 0 | 323203 | 234742 | 2026-12-26 | pi:session=01a2b2e4-4507-7418-9480-a33f8c925bc8#log-session |
| 1129-telemetry-session-row-pingpong | log-session | 5.1.0-canary.20261225.1 | unlimited:z.ai/glm-5.3-flash | 24 | 19720921 | 143 | 174776 | 13985 | 19532160 | 0 | 0 | 532271 | 539288 | 2026-12-26 | pi:session=01a2b2dc-ccc9-7418-9480-a33846ff5057#log-session |
| 1129-telemetry-session-row-pingpong | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 28350814 | 216 | 1315782 | 70168 | 26964864 | 0 | 0 | 1355406 | 22944683 | 2026-12-26 | pi:reconstruct=01a2b383-b4dd-7418-9480-a36ac4a34c32 |
| 646-docs-skills-reconciliation | log-session | 5.1.0-canary.20261225.1 | unlimited:z.ai/glm-5.3-flash | 11 | 1318678 | 6 | 211169 | 1589 | 1105920 | 0 | 0 | 32274 | 51764 | 2026-12-26 | pi:session=01a2b32e-2e02-7418-9480-a3509ddd8aff#log-session |
| 1129-telemetry-session-row-pingpong | log-session | 5.1.0-canary.20261225.1 | unlimited:z.ai/glm-5.3-flash | 34 | 8300860 | 34 | 252518 | 6486 | 8041856 | 0 | 0 | 210964 | 358208 | 2026-12-27 | pi:session=01a2b125-b086-7418-9480-a3225768a192#log-session |
| 1129-telemetry-session-row-pingpong | log-session | 5.1.0-canary.20261225.1 | unlimited:z.ai/glm-5.3-flash | 8 | 4613998 | 24 | 412689 | 8669 | 4192640 | 0 | 3663 | 134278 | 3105979 | 2026-12-27 | pi:session=01a2b383-b4dd-7418-9480-a36ac4a34c32#log-session |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 54078589 | 359 | 1427768 | 162245 | 52488576 | 0 | 0 | 2348194 | 6911392 | 2026-12-26 | pi:reconstruct=01a2b374-7033-7418-9480-a35fee37b3b9 |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 266676579 | 1338 | 1042325 | 93774 | 265540480 | 0 | 0 | 3241832 | 14910086 | 2026-12-26 | pi:reconstruct=01a2b451-b1e5-7418-9480-a3b060fe09f4 |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 2647698 | 33 | 95828 | 69054 | 2482816 | 0 | 0 | 680016 | 327103 | 2026-12-27 | pi:reconstruct=01a2b5b2-d0e5-7418-9480-a40286ba0a09 |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 27545871 | 224 | 237189 | 113162 | 27195520 | 0 | 0 | 1678337 | 2402221 | 2026-12-26 | pi:reconstruct=01a2b37c-1602-7418-9480-a3672afc5bed |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 3690344 | 53 | 160074 | 35870 | 3494400 | 0 | 0 | 658962 | 155820 | 2026-12-26 | pi:reconstruct=01a2b413-b967-7418-9480-a397653e10ff |
| null | log-session | 5.1.0-canary.20261225.1 | unlimited:z.ai/glm-5.3-flash | 512 | 3814877 | 22 | 178027 | 3058 | 3633792 | 0 | 0 | 68735 | 128145 | 2026-12-26 | pi:session=01a2b37c-1602-7418-9480-a3672afc5bed#log-session |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 28244294 | 193 | 763499 | 111835 | 27368960 | 0 | 0 | 1915021 | 134954 | 2026-12-26 | pi:reconstruct=01a2b125-765a-7418-9480-a31f722fc825 |
| 1037-guard-relay-packet-writes | null | null | deepseek-v4-flash | 0 | 45963346 | 283 | 492198 | 68140 | 45403008 | 0 | 0 | 1265548 | 1331472 | 2026-12-26 | pi:reconstruct=01a2b2dd-17a3-7418-9480-a33ade1aece2 |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 72588044 | 428 | 569852 | 116496 | 71901696 | 0 | 0 | 1942487 | 21007401 | 2026-12-26 | pi:reconstruct=01a2b2fc-8d1e-7418-9480-a342c0a5ae26 |
| 1037-guard-relay-packet-writes | log-session | 5.1.0-canary.20261225.1 | unlimited:z.ai/glm-5.3-flash | 27 | 5887964 | 26 | 222471 | 3925 | 5661568 | 0 | 0 | 84602 | 446325 | 2026-12-26 | pi:session=01a2b2dd-17a3-7418-9480-a33ade1aece2#log-session |
| 1037-guard-relay-packet-writes | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 104094679 | 570 | 1384738 | 211381 | 102498560 | 0 | 12408 | 3361359 | 16949276 | 2026-12-26 | pi:reconstruct=01a2b3fe-b594-7418-9480-a38ab073ce38 |
| 1037-guard-relay-packet-writes | log-session | 5.1.0-canary.20261225.1 | unlimited:z.ai/glm-5.3-flash | 20 | 24715075 | 92 | 285906 | 11377 | 24417792 | 0 | 0 | 342867 | 6804853 | 2026-12-27 | pi:session=01a2b2fc-8d1e-7418-9480-a342c0a5ae26#log-session |
| 1037-guard-relay-packet-writes | log-session | 5.1.0-canary.20261225.1 | unlimited:z.ai/glm-5.3-flash | 38 | 1422586 | 7 | 194922 | 1424 | 1226240 | 0 | 0 | 42314 | 75212 | 2026-12-27 | pi:session=01a2b125-765a-7418-9480-a31f722fc825#log-session |
| 1037-guard-relay-packet-writes | log-session | 5.1.0-canary.20261225.1 | unlimited:z.ai/glm-5.3-flash | 20 | 25745473 | 89 | 306296 | 10697 | 25428480 | 0 | 0 | 228436 | 113010 | 2026-12-27 | pi:session=01a2b3fe-b594-7418-9480-a38ab073ce38#log-session |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 9152976 | 59 | 179979 | 60485 | 8912512 | 0 | 0 | 1727081 | 0 | 2026-12-29 | pi:reconstruct=01a2c2c1-81ca-70ef-acee-9161c806fbde |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 4746883 | 44 | 203088 | 65971 | 4477824 | 0 | 0 | 1708458 | 0 | 2026-12-29 | pi:reconstruct=01a2c2c1-81fe-70ef-acee-916259b307af |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 14617117 | 67 | 323052 | 54961 | 14239104 | 0 | 0 | 1708426 | 0 | 2026-12-29 | pi:reconstruct=01a2c2c1-832e-70ef-acee-91648955333d |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 6247984 | 55 | 128503 | 42553 | 6076928 | 0 | 0 | 1252894 | 0 | 2026-12-29 | pi:reconstruct=01a2c2c1-93f4-70ef-acee-9167ae055c14 |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 7330994 | 82 | 117180 | 28918 | 7184896 | 0 | 0 | 398990 | 0 | 2026-12-29 | pi:reconstruct=01a2c310-f493-70ef-acee-91705cb6a939 |
