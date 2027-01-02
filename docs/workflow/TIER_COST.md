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
| null | null | null | deepseek-v4-flash | 0 | 33436555 | 220 | 920834 | 57177 | 32458544 | 0 | 0 | 1037175 | 0 | 2026-11-24 | pi:reconstruct=01a20fea-1d25-7011-a8cb-06c47b8c1c85 |
| null | null | null | glm5.3-flash | 0 | 6630077 | 54 | 845076 | 67209 | 5717792 | 0 | 42083 | 1106021 | 0 | 2026-11-25 | pi:reconstruct=01a21061-2b21-7011-a8cb-06e1d8be57dc |
| null | null | null | deepseek-v4-flash | 0 | 77897078 | 386 | 852956 | 115450 | 76928672 | 0 | 0 | 1510008 | 0 | 2026-11-25 | pi:reconstruct=01a21256-8244-7011-a8cb-06e5f918636a |
| null | null | null | deepseek-v4-flash | 0 | 7847823 | 97 | 494059 | 17124 | 7336640 | 0 | 0 | 280480 | 0 | 2026-11-25 | pi:reconstruct=01a213bc-f698-708b-a681-cd7e3c2fa0c8 |
| null | null | null | glm5.3-flash | 0 | 36122338 | 233 | 2043238 | 110204 | 33968896 | 0 | 53820 | 2093462 | 0 | 2026-11-30 | pi:reconstruct=01a229d9-0e76-7755-ad77-4e066461cc8d |
| null | null | null | qwen4-35b-a3b | 0 | 577053 | 12 | 145300 | 2633 | 429120 | 0 | 1203 | 49050 | 0 | 2026-12-06 | pi:reconstruct=01a248f2-4616-7391-93fa-a4bb87379177 |
| null | null | null | qwen4-35b-a3b | 0 | 143912623 | 994 | 8673666 | 165773 | 135073184 | 0 | 32037 | 3790367 | 0 | 2026-12-06 | pi:reconstruct=01a24d90-f228-7391-93fa-a4d17b9d3765 |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 40586367 | 352 | 19159375 | 251936 | 21175056 | 0 | 286 | 2611770 | 0 | 2026-12-10 | pi:reconstruct=01a25d90-6385-7423-9d87-6c4179df8cbe |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 7326134 | 72 | 2236016 | 47814 | 5042304 | 0 | 0 | 654561 | 0 | 2026-12-11 | pi:reconstruct=01a2672a-3cbb-765e-80eb-5bea6eec3319 |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 7046569 | 77 | 1788434 | 11031 | 5247104 | 0 | 0 | 310789 | 0 | 2026-12-12 | pi:reconstruct=01a268f3-d74d-7515-a9d3-b9324beb74b1 |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 10865430 | 119 | 476496 | 36806 | 10352128 | 0 | 0 | 514499 | 0 | 2026-12-14 | pi:reconstruct=01a27240-d0ac-777e-8e21-266fd0e33164 |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 49131368 | 268 | 859520 | 44264 | 48227584 | 0 | 0 | 1073856 | 0 | 2026-12-14 | pi:reconstruct=01a275ed-7eef-7534-979f-a34c2c8325c5 |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 3871986 | 53 | 152569 | 25465 | 3693952 | 0 | 0 | 247931 | 0 | 2026-12-14 | pi:reconstruct=01a27635-6b29-70f1-a30e-5fb70d05b341 |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 16723237 | 140 | 498605 | 46440 | 16178192 | 0 | 5438 | 593131 | 0 | 2026-12-17 | pi:reconstruct=01a2824b-dc6c-7053-bbfb-8b9c9e4449fe |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 868488 | 18 | 57061 | 4387 | 807040 | 0 | 0 | 65707 | 0 | 2026-12-17 | pi:reconstruct=01a28250-8aa0-7053-bbfb-8b9ef91efa5b |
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
| 1042-bun-150-migration-d9 | log-session | 5.1.0-canary.20261222.2 | unlimited:z.ai/glm-5.3-flash | 41 | 1965267 | 15 | 97161 | 2890 | 1865216 | 0 | 0 | 561358 | 4409 | 2026-12-22 | pi:session=01a29ca3-439a-75ce-9242-6747e2c7c6bc#log-session |
| 646-docs-skills-reconciliation | log-session | 5.1.0-canary.20261222.2 | unlimited:z.ai/glm-5.3-flash | 30 | 990282 | 5 | 198721 | 1417 | 790144 | 0 | 0 | 239571 | 7067 | 2026-12-22 | pi:session=01a29cba-efba-75ce-9242-674ad47db539#log-session |
| null | log-session | 5.1.0-canary.20261222.2 | unlimited:z.ai/glm-5.3-flash | 27 | 2486437 | 12 | 209166 | 2583 | 2274688 | 0 | 0 | 491717 | 8176 | 2026-12-22 | pi:session=01a29cf6-cdcd-75ce-9242-67512ca038cf#log-session |
| 1042-bun-150-migration-d9 | log-session | 5.1.0-canary.20261222.2 | unlimited:z.ai/glm-5.3-flash | 35 | 4356029 | 38 | 88230 | 8471 | 4259328 | 0 | 0 | 1130200 | 8178 | 2026-12-22 | pi:session=01a29cae-1904-75ce-9242-6749442ebb88#log-session |
| 1042-bun-150-migration-d9 | log-session | 5.1.0-canary.20261222.2 | unlimited:z.ai/glm-5.3-flash | 26 | 18233308 | 61 | 316838 | 7862 | 17908608 | 0 | 0 | 1617925 | 9762 | 2026-12-22 | pi:session=01a29d22-683c-75ce-9242-67535a7d618c#log-session |
| 1042-bun-150-migration-d9 | log-session | 5.1.0-canary.20261222.2 | unlimited:z.ai/glm-5.3-flash | 18 | 697905 | 3 | 232927 | 1234 | 463744 | 0 | 0 | 85024 | 2482 | 2026-12-22 | pi:session=01a29d7d-5134-75ce-9242-675512ad6607#log-session |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 3475901 | 47 | 68961 | 28636 | 3378304 | 0 | 0 | 489186 | 0 | 2026-12-16 | pi:reconstruct=01a27feb-acce-7053-bbfb-8b1982926c6e |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 395971 | 9 | 9984 | 6211 | 379776 | 0 | 0 | 108167 | 0 | 2026-12-16 | pi:reconstruct=01a2802f-f5d1-7053-bbfb-8b33381c4621 |
| null | null | 5.1.0-canary.20261224.2 | unlimited:qwen/qwen4-35b-pi | 56 | 2710883 | 20 | 311911 | 24956 | 2374016 | 0 | 0 | 337157 | 584202 | 2026-12-25 | pi:session=01a280b3-1aca-7053-bbfb-8b5f250ff01c |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 179144 | 4 | 116679 | 3585 | 58880 | 0 | 0 | 45358 | 0 | 2026-12-17 | pi:reconstruct=01a2848f-ed52-7066-9703-1cbb30602d92 |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 3177530 | 44 | 138514 | 25896 | 3013120 | 0 | 0 | 607426 | 0 | 2026-12-18 | pi:reconstruct=01a28991-10d0-756c-8884-d0073c3787d6 |
| null | null | null | unlimited:qwen/qwen4-35b-pi | 0 | 1425212 | 27 | 231061 | 12583 | 1181568 | 0 | 0 | 173734 | 0 | 2026-12-19 | pi:reconstruct=01a28c9f-f9a3-756c-8884-d09860eb6bec |
| null | null | null | subscription:openai/gpt-6.3-astra | 0 | 55599800 | 191 | 2173983 | 135367 | 53290450 | 0 | 0 | 4480424 | 0 | 2026-12-20 | pi:reconstruct=01a29534-15dd-756c-8884-d135662fecf7 |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 262652 | 6 | 79723 | 1425 | 181504 | 0 | 0 | 39522 | 0 | 2026-12-21 | pi:reconstruct=01a29aba-63fb-77ac-be38-d5c1ffa4c903 |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 881390 | 19 | 14697 | 5381 | 861312 | 0 | 0 | 98527 | 0 | 2026-12-22 | pi:reconstruct=01a29c27-2ac4-77ac-be38-d5f6860480f7 |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 2678569 | 50 | 35803 | 7246 | 2635520 | 0 | 0 | 175213 | 0 | 2026-12-22 | pi:reconstruct=01a29c2d-7246-77ac-be38-d5f856b47bbe |
| null | null | 5.1.0-canary.20261222.2 | unlimited:z.ai/glm-5.3-flash | 8 | 34273148 | 156 | 328410 | 30114 | 33914624 | 0 | 0 | 4108069 | 4218970 | 2026-12-22 | pi:session=01a29e47-5298-75ce-9242-675a15b2b9af |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 522106 | 10 | 90388 | 1638 | 430080 | 0 | 0 | 79071 | 1493 | 2026-12-22 | pi:reconstruct=01a29e53-acf6-76fa-9df9-1969fe26be81 |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 41763807 | 276 | 457773 | 150322 | 41155712 | 0 | 0 | 2584708 | 396881 | 2026-12-22 | pi:reconstruct=01a29c3b-a17c-75ce-9242-670dc3290e25 |
| null | log-session | 5.1.0-canary.20261222.2 | unlimited:z.ai/glm-5.3-flash | 11 | 7232835 | 28 | 263965 | 4006 | 6964864 | 0 | 0 | 189625 | 120190 | 2026-12-22 | pi:session=01a29e47-5298-75ce-9242-675a15b2b9af#log-session |
| 1042-bun-150-migration-d9 | log-session | 5.1.0-canary.20261222.2 | unlimited:z.ai/glm-5.3-flash | 65 | 6562115 | 28 | 232044 | 6487 | 6323584 | 0 | 0 | 192123 | 180232 | 2026-12-22 | pi:session=01a29c3b-a17c-75ce-9242-670dc3290e25#log-session |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 82465 | 2 | 32039 | 122 | 50304 | 0 | 0 | 27080 | 47 | 2026-12-22 | pi:reconstruct=01a29f7a-db7f-75ce-9242-678d8edd6431 |
| null | null | 5.1.0-canary.20261222.2 | unlimited:z.ai/glm-5.3-flash | 1 | 270328 | 5 | 3203 | 2549 | 264576 | 0 | 0 | 26444 | 206 | 2026-12-22 | pi:session=01a29fa1-d37a-75ce-9242-6794cf34bb46 |
| null | log-session | 5.1.0-canary.20261222.2 | unlimited:z.ai/glm-5.3-flash | 5 | 418087 | 7 | 6486 | 849 | 410752 | 0 | 0 | 48859 | 19303 | 2026-12-22 | pi:session=01a29fa1-d37a-75ce-9242-6794cf34bb46#log-session |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 125730 | 3 | 6417 | 145 | 119168 | 0 | 0 | 21816 | 60 | 2026-12-22 | pi:reconstruct=01a29fb2-7eb9-75ce-9242-67981b47e466 |
| null | null | 5.1.0-canary.20261222.2 | subscription:deepseek/deepseek-v4.1-flash-1214 | 57 | 82172209 | 142 | 2415744 | 167601 | 79588864 | 0 | 0 | 834847 | 1748074 | 2026-12-22 | pi:session=01a29fcd-d899-75ce-9242-679e5759e9bc |
| null | log-session | 5.1.0-canary.20261222.2 | unlimited:z.ai/glm-5.3-flash | 58 | 1835098 | 3 | 611814 | 756 | 1222528 | 0 | 0 | 59015 | 9489 | 2026-12-22 | pi:session=01a29fcd-d899-75ce-9242-679e5759e9bc#log-session |
| null | null | 5.1.0-canary.20261222.2 | subscription:deepseek/deepseek-v4.1-flash-1214 | 8 | 4822627 | 47 | 38199 | 17708 | 4766720 | 0 | 0 | 90681 | 364581 | 2026-12-22 | pi:session=01a2a022-2701-75ce-9242-67a983b30a19 |
| null | workflow-status | 5.1.0-canary.20261222.2 | subscription:deepseek/deepseek-v4.1-flash-1214 | 10 | 2632962 | 18 | 163219 | 7791 | 2461952 | 0 | 0 | 75451 | 69116 | 2026-12-23 | pi:session=01a2a022-2701-75ce-9242-67a983b30a19#workflow-status |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 2392679 | 34 | 80020 | 12499 | 2300160 | 0 | 0 | 227040 | 28814 | 2026-12-22 | pi:reconstruct=01a29c4f-5e19-75ce-9242-671c8561ddb1 |
| null | null | 5.1.0-canary.20261222.2 | unlimited:z.ai/glm-5.3-flash | 109 | 7649373 | 82 | 139133 | 52320 | 7457920 | 0 | 0 | 1782306 | 70278 | 2026-12-23 | pi:session=01a29c5f-5662-75ce-9242-672b532b2f19 |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 885741 | 17 | 119155 | 6778 | 759808 | 0 | 0 | 259202 | 1767 | 2026-12-22 | pi:reconstruct=01a29fc5-16f9-75ce-9242-679c5bf92b0f |
| 1050-materialization-gap-rungs | null | 5.1.0-canary.20261223.1 | unlimited:z.ai/glm-5.3-flash | 9 | 18287143 | 115 | 103479 | 43888 | 18139776 | 0 | 0 | 3557229 | 672989 | 2026-12-23 | pi:session=01a2a110-152d-74f0-a135-dd1104dca9c6 |
| 1050-materialization-gap-rungs | null | 5.1.0-canary.20261223.1 | deepseek-v4-flash | 11 | 10192478 | 91 | 48586 | 17044 | 10126848 | 0 | 0 | 260622 | 109284 | 2026-12-23 | pi:session=01a2a163-88d2-74f0-a135-dd33f00dd2fd |
| 1050-materialization-gap-rungs | null | 5.1.0-canary.20261223.1 | deepseek-v4-flash | 13 | 27585700 | 158 | 112092 | 47048 | 27426560 | 0 | 0 | 592654 | 1926478 | 2026-12-23 | pi:session=01a2a169-e9c1-74f0-a135-dd367dfea902 |
| 1050-materialization-gap-rungs | null | 5.1.0-canary.20261223.1 | deepseek-v4-flash | 11 | 24263944 | 151 | 463087 | 38041 | 23762816 | 0 | 0 | 700448 | 2789723 | 2026-12-23 | pi:session=01a2a192-269f-74f0-a135-dd383645388b |
| 1050-materialization-gap-rungs | null | 5.1.0-canary.20261223.1 | unlimited:z.ai/glm-5.3-flash | 1 | 801424 | 9 | 6782 | 4370 | 790272 | 0 | 0 | 234837 | 848 | 2026-12-23 | pi:session=01a2a1c9-4b74-74f0-a135-dd40b9c4cf85 |
| 1050-materialization-gap-rungs | null | 5.1.0-canary.20261223.1 | unlimited:z.ai/glm-5.3-flash | 11 | 7713002 | 66 | 28811 | 18399 | 7665792 | 0 | 0 | 174292 | 1715400 | 2026-12-23 | pi:session=01a2a1e0-9796-74f0-a135-dd4467cf00b6 |
| 1050-materialization-gap-rungs | null | 5.1.0-canary.20261223.1 | unlimited:z.ai/glm-5.3-flash | 3 | 13151468 | 96 | 116711 | 56709 | 12978048 | 0 | 0 | 504774 | 1062351 | 2026-12-23 | pi:session=01a2a204-43f2-74f0-a135-dd4949c4b8a5 |
| 1050-materialization-gap-rungs | log-session | 5.1.0-canary.20261223.1 | unlimited:z.ai/glm-5.3-flash | 32 | 4343038 | 22 | 201875 | 3819 | 4137344 | 0 | 0 | 626663 | 384001 | 2026-12-23 | pi:session=01a2a169-e9c1-74f0-a135-dd367dfea902#log-session |
| 1050-materialization-gap-rungs | log-session | 5.1.0-canary.20261223.1 | unlimited:z.ai/glm-5.3-flash | 38 | 5009553 | 25 | 205110 | 3803 | 4800640 | 0 | 0 | 603794 | 264414 | 2026-12-23 | pi:session=01a2a110-152d-74f0-a135-dd1104dca9c6#log-session |
| 1050-materialization-gap-rungs | log-session | 5.1.0-canary.20261223.1 | unlimited:z.ai/glm-5.3-flash | 27 | 3250379 | 18 | 170748 | 3919 | 3075712 | 0 | 0 | 232169 | 521366 | 2026-12-23 | pi:session=01a2a192-269f-74f0-a135-dd383645388b#log-session |
| 1050-materialization-gap-rungs | log-session | 5.1.0-canary.20261223.1 | unlimited:z.ai/glm-5.3-flash | 35 | 3122345 | 25 | 125734 | 5251 | 2991360 | 0 | 0 | 438865 | 1135724 | 2026-12-23 | pi:session=01a2a163-88d2-74f0-a135-dd33f00dd2fd#log-session |
| 1050-materialization-gap-rungs | log-session | 5.1.0-canary.20261223.1 | unlimited:z.ai/glm-5.3-flash | 22 | 1969668 | 20 | 75303 | 3421 | 1890944 | 0 | 0 | 617234 | 127770 | 2026-12-23 | pi:session=01a2a1c9-4b74-74f0-a135-dd40b9c4cf85#log-session |
| 1050-materialization-gap-rungs | log-session | 5.1.0-canary.20261223.1 | unlimited:z.ai/glm-5.3-flash | 22 | 2704889 | 20 | 111936 | 4025 | 2588928 | 0 | 0 | 597936 | 190641 | 2026-12-23 | pi:session=01a2a1e0-9796-74f0-a135-dd4467cf00b6#log-session |
| 1050-materialization-gap-rungs | log-session | 5.1.0-canary.20261223.1 | unlimited:z.ai/glm-5.3-flash | 13 | 10392555 | 54 | 170138 | 7505 | 10214912 | 0 | 0 | 1027836 | 1347998 | 2026-12-23 | pi:session=01a2a204-43f2-74f0-a135-dd4949c4b8a5#log-session |
| null | null | 5.1.0-canary.20261223.1 | unlimited:z.ai/glm-5.3-flash | 54 | 17819893 | 165 | 90979 | 27922 | 17700992 | 0 | 0 | 1600865 | 8540501 | 2026-12-23 | pi:session=01a2a3ab-2108-74f0-a135-dd678f5e994b |
| null | null | 5.1.0-canary.20261223.1 | unlimited:z.ai/glm-5.3-flash | 3 | 4368684 | 28 | 10291 | 4217 | 4354176 | 0 | 0 | 70338 | 1871421 | 2026-12-24 | pi:session=01a2a053-ba0f-75ce-9242-67acf280d8f5 |
| 444-decision-substrate | null | 5.1.0-canary.20261223.1 | unlimited:z.ai/glm-5.3-flash | 12 | 21648979 | 128 | 67943 | 38636 | 21542400 | 0 | 0 | 2624869 | 62106 | 2026-12-23 | pi:session=01a2a15b-a1fa-74f0-a135-dd2f4bb45d03 |
| 444-decision-substrate | null | 5.1.0-canary.20261223.1 | deepseek-v4-flash | 7 | 12648598 | 97 | 489834 | 22444 | 12136320 | 0 | 0 | 614418 | 64189 | 2026-12-23 | pi:session=01a2a1b2-8462-74f0-a135-dd3b84e70db1 |
| null | null | 5.1.0-canary.20261223.1 | deepseek-v4-flash | 11 | 14299056 | 99 | 51437 | 20163 | 14227456 | 0 | 0 | 389207 | 129450 | 2026-12-23 | pi:session=01a2a1be-7999-74f0-a135-dd3eff9199ea |
| 444-decision-substrate | null | 5.1.0-canary.20261223.1 | deepseek-v4-flash | 18 | 28031037 | 159 | 123753 | 56660 | 27850624 | 0 | 0 | 800164 | 2430753 | 2026-12-23 | pi:session=01a2a1ca-a4ef-74f0-a135-dd42bd6daec9 |
| null | null | 5.1.0-canary.20261223.1 | deepseek-v4-flash | 7 | 7603803 | 58 | 55065 | 16962 | 7531776 | 0 | 0 | 266799 | 34740 | 2026-12-23 | pi:session=01a2a1fe-28e0-74f0-a135-dd46c9afeb8a |
| 444-decision-substrate | null | 5.1.0-canary.20261223.1 | deepseek-v4-flash | 19 | 52646690 | 301 | 402655 | 54339 | 52189696 | 0 | 0 | 1215181 | 11872450 | 2026-12-23 | pi:session=01a2a204-faf1-74f0-a135-dd4a7ae1d0f1 |
| 444-decision-substrate | null | 5.1.0-canary.20261223.1 | deepseek-v4-flash | 8 | 20641960 | 132 | 234462 | 29514 | 20377984 | 0 | 0 | 761579 | 959824 | 2026-12-23 | pi:session=01a2a2ce-ca6f-74f0-a135-dd4d9b94ba28 |
| 444-decision-substrate | null | 5.1.0-canary.20261223.1 | deepseek-v4-flash | 11 | 57900846 | 260 | 322659 | 51147 | 57527040 | 0 | 0 | 1194495 | 2410962 | 2026-12-23 | pi:session=01a2a2ee-5d09-74f0-a135-dd4f1b2825e1 |
| 444-decision-substrate | log-session | 5.1.0-canary.20261223.1 | unlimited:z.ai/glm-5.3-flash | 21 | 2581818 | 10 | 222983 | 1459 | 2357376 | 0 | 0 | 161444 | 39971 | 2026-12-23 | pi:session=01a2a2ee-5d09-74f0-a135-dd4f1b2825e1#log-session |
| 444-decision-substrate | log-session | 5.1.0-canary.20261223.1 | unlimited:z.ai/glm-5.3-flash | 35 | 3301721 | 15 | 186759 | 2130 | 3112832 | 0 | 0 | 202688 | 17426 | 2026-12-23 | pi:session=01a2a204-faf1-74f0-a135-dd4a7ae1d0f1#log-session |
| 444-decision-substrate | log-session | 5.1.0-canary.20261223.1 | unlimited:z.ai/glm-5.3-flash | 43 | 1616944 | 8 | 167097 | 1527 | 1448320 | 0 | 0 | 164340 | 92994 | 2026-12-23 | pi:session=01a2a1ca-a4ef-74f0-a135-dd42bd6daec9#log-session |
| 444-decision-substrate | log-session | 5.1.0-canary.20261223.1 | unlimited:z.ai/glm-5.3-flash | 48 | 1960864 | 13 | 143741 | 1699 | 1815424 | 0 | 0 | 201399 | 82265 | 2026-12-23 | pi:session=01a2a1b2-8462-74f0-a135-dd3b84e70db1#log-session |
| 444-decision-substrate | log-session | 5.1.0-canary.20261223.1 | unlimited:z.ai/glm-5.3-flash | 53 | 3421964 | 17 | 204777 | 3107 | 3214080 | 0 | 0 | 210786 | 97418 | 2026-12-23 | pi:session=01a2a15b-a1fa-74f0-a135-dd2f4bb45d03#log-session |
| 444-decision-substrate | log-session | 5.1.0-canary.20261223.1 | unlimited:z.ai/glm-5.3-flash | 25 | 2639061 | 14 | 153795 | 3474 | 2481792 | 0 | 0 | 168683 | 179340 | 2026-12-23 | pi:session=01a2a2ce-ca6f-74f0-a135-dd4d9b94ba28#log-session |
| null | log-session | 5.1.0-canary.20261223.1 | unlimited:z.ai/glm-5.3-flash | 37 | 2647726 | 18 | 114495 | 2287 | 2530944 | 0 | 0 | 229517 | 78910 | 2026-12-23 | pi:session=01a2a1fe-28e0-74f0-a135-dd46c9afeb8a#log-session |
| null | log-session | 5.1.0-canary.20261223.1 | unlimited:z.ai/glm-5.3-flash | 47 | 2957665 | 19 | 123384 | 2281 | 2832000 | 0 | 0 | 198802 | 138255 | 2026-12-23 | pi:session=01a2a1be-7999-74f0-a135-dd3eff9199ea#log-session |
| null | null | 5.1.0-canary.20261222.2 | unlimited:z.ai/glm-5.3-flash | 2 | 4629167 | 45 | 31550 | 31089 | 4566528 | 0 | 0 | 935127 | 14184 | 2026-12-23 | pi:session=01a2a053-ba0f-75ce-9242-67acf280d8f5 |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 126213 | 4 | 5624 | 1037 | 119552 | 0 | 0 | 42042 | 54 | 2026-12-23 | pi:reconstruct=01a2a10e-0837-74f0-a135-dd0fcb161b3f |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 473762 | 10 | 52936 | 4058 | 416768 | 0 | 0 | 377790 | 3926 | 2026-12-23 | pi:reconstruct=01a2a150-ab75-74f0-a135-dd290200e094 |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 1069404 | 17 | 69725 | 8703 | 990976 | 0 | 0 | 139860 | 1778 | 2026-12-23 | pi:reconstruct=01a2a35c-c6ac-74f0-a135-dd5589716076 |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 886179 | 20 | 39022 | 3893 | 843264 | 0 | 0 | 67956 | 21568 | 2026-12-23 | pi:reconstruct=01a2a370-b230-74f0-a135-dd5f795e984d |
| null | null | 5.1.0-canary.20261223.1 | unlimited:z.ai/glm-5.3-flash | 45 | 30564259 | 194 | 432946 | 68337 | 30062976 | 0 | 0 | 1695454 | 8972523 | 2026-12-24 | pi:session=01a2a376-4722-74f0-a135-dd65643149ca |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 1317914 | 21 | 79733 | 5541 | 1232640 | 0 | 0 | 86170 | 529571 | 2026-12-23 | pi:reconstruct=01a2a3b2-1cff-74f0-a135-dd6ae371b09b |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 252992 | 6 | 44014 | 978 | 208000 | 0 | 0 | 31539 | 7977 | 2026-12-23 | pi:reconstruct=01a2a46b-34fa-74f0-a135-dd715ac16032 |
| 1030-telemetry-durable-sample-capture | null | 5.1.0-canary.20261224.2 | unlimited:z.ai/glm-5.3-flash | 56 | 14705697 | 151 | 56094 | 19075 | 14630528 | 0 | 0 | 333081 | 3834766 | 2026-12-25 | pi:session=01a2adbd-357e-76e0-9f19-0f2aa95469ae |
| null | null | 5.1.0-canary.20261224.1 | unlimited:z.ai/glm-5.3-flash | 4 | 6408273 | 65 | 44968 | 24233 | 6339072 | 0 | 0 | 317287 | 909556 | 2026-12-24 | pi:session=01a2a669-61af-73a9-9dfe-646b3de459df |
| null | null | 5.1.0-canary.20261224.2 | deepseek-v4-flash | 2 | 642109 | 9 | 84484 | 2745 | 554880 | 0 | 225 | 27225 | 1286 | 2026-12-24 | pi:session=01a2a6ae-7d3b-77e0-a3e5-11935da5d2dd |
| null | null | 5.1.0-canary.20261224.2 | deepseek-v4-flash | 3 | 2522629 | 27 | 24788 | 6833 | 2491008 | 0 | 0 | 72116 | 91515 | 2026-12-24 | pi:session=01a2a870-ca14-77e0-a3e5-11a005361568 |
| 1053-tla-ts-model-checking-dogfooding | null | 5.1.0-canary.20261224.2 | deepseek-v4-flash | 11 | 36213219 | 207 | 153437 | 59654 | 36000128 | 0 | 0 | 772114 | 5577053 | 2026-12-24 | pi:session=01a2a875-3212-77e0-a3e5-11a3a4ba765a |
| null | log-session | 5.1.0-canary.20261224.2 | unlimited:z.ai/glm-5.3-flash | 6 | 307997 | 3 | 93573 | 1048 | 213376 | 0 | 0 | 15363 | 16961 | 2026-12-24 | pi:session=01a2a870-ca14-77e0-a3e5-11a005361568#log-session |
| null | log-session | 5.1.0-canary.20261224.2 | unlimited:z.ai/glm-5.3-flash | 9 | 1476069 | 18 | 85044 | 1585 | 1389440 | 0 | 0 | 31088 | 55287 | 2026-12-24 | pi:session=01a2a6ae-7d3b-77e0-a3e5-11935da5d2dd#log-session |
| 1053-tla-ts-model-checking-dogfooding | null | 5.1.0-canary.20261224.2 | deepseek-v4-flash | 6 | 3407320 | 25 | 15289 | 8735 | 3383296 | 0 | 0 | 96416 | 15103 | 2026-12-24 | pi:session=01a2a8d9-d2b3-77e0-a3e5-11b413c2739d |
| 1053-tla-ts-model-checking-dogfooding | null | 5.1.0-canary.20261224.2 | unlimited:z.ai/glm-5.3-flash | 14 | 46496906 | 251 | 122819 | 50631 | 46323456 | 0 | 0 | 921829 | 3543678 | 2026-12-24 | pi:session=01a2a8eb-5884-77e0-a3e5-11ba86f511d1 |
| 1053-tla-ts-model-checking-dogfooding | null | 5.1.0-canary.20261224.2 | unlimited:z.ai/glm-5.3-flash | 10 | 74472533 | 399 | 238720 | 89429 | 74144384 | 0 | 12063 | 1249934 | 4554555 | 2026-12-25 | pi:session=01a2a95e-28f8-76e0-9f19-0ee3a46ed7d6 |
| 1053-tla-ts-model-checking-dogfooding | log-session | 5.1.0-canary.20261224.2 | unlimited:z.ai/glm-5.3-flash | 22 | 39368592 | 157 | 408781 | 88515 | 38871296 | 0 | 62791 | 1872585 | 5969748 | 2026-12-25 | pi:session=01a2a8eb-5884-77e0-a3e5-11ba86f511d1#log-session |
| null | null | null | unlimited:qwen/qwen4-35b-pi | 0 | 637787 | 11 | 74726 | 10357 | 552704 | 0 | 0 | 143121 | 5225 | 2026-12-25 | pi:reconstruct=01a2adad-135e-76e0-9f19-0f22fece0a5d |
| null | null | 5.1.0-canary.20261224.2 | unlimited:z.ai/glm-5.3-flash | 1 | 653378 | 8 | 4953 | 3817 | 644608 | 0 | 0 | 103031 | 207 | 2026-12-25 | pi:session=01a2adaf-1b5c-76e0-9f19-0f2424405226 |
| null | log-session | 5.1.0-canary.20261224.2 | unlimited:z.ai/glm-5.3-flash | 4 | 7114157 | 76 | 115324 | 6705 | 6992128 | 0 | 0 | 105240 | 1119766 | 2026-12-25 | pi:session=01a2adaf-1b5c-76e0-9f19-0f2424405226#log-session |
| 1109-pi-core-extract | null | 5.1.0-canary.20261225.1 | unlimited:z.ai/glm-5.3-flash | 10 | 33150388 | 209 | 128678 | 70030 | 32951680 | 0 | 0 | 750845 | 61133 | 2026-12-25 | pi:session=01a2ae32-9249-7418-9480-a24f6c00c9bf |
| 1109-pi-core-extract | null | 5.1.0-canary.20261225.1 | deepseek-v4-flash | 11 | 9284838 | 64 | 197794 | 14148 | 9072896 | 0 | 0 | 197757 | 61049 | 2026-12-25 | pi:session=01a2ae48-52a6-7418-9480-a25dbf79a455 |
| null | null | 5.1.0-canary.20261225.1 | deepseek-v4-flash | 352 | 64790848 | 317 | 199356 | 61572 | 64529920 | 0 | 0 | 1001682 | 3087634 | 2026-12-25 | pi:session=01a2ae72-dadb-7418-9480-a2662220b37f |
| 1109-pi-core-extract | null | 5.1.0-canary.20261225.1 | deepseek-v4-flash | 39 | 70982921 | 373 | 226828 | 70397 | 70685696 | 0 | 0 | 1103868 | 1127123 | 2026-12-25 | pi:session=01a2aeb4-1f44-7418-9480-a271fe4e2428 |
| null | null | 5.1.0-canary.20261225.1 | unlimited:z.ai/glm-5.3-flash | 4 | 1458922 | 18 | 8116 | 5046 | 1445760 | 0 | 0 | 44127 | 17002 | 2026-12-25 | pi:session=01a2aed6-c4ec-7418-9480-a27311164468 |
| 1109-pi-core-extract | null | 5.1.0-canary.20261225.1 | unlimited:z.ai/glm-5.3-flash | 17 | 11690703 | 139 | 103300 | 42059 | 11545344 | 0 | 0 | 546199 | 539056 | 2026-12-25 | pi:session=01a2aefb-5223-7418-9480-a27e32dc802d |
| null | log-session | 5.1.0-canary.20261225.1 | unlimited:z.ai/glm-5.3-flash | 24 | 1426642 | 16 | 91778 | 2768 | 1332096 | 0 | 0 | 79647 | 152957 | 2026-12-25 | pi:session=01a2aed6-c4ec-7418-9480-a27311164468#log-session |
| null | log-session | 5.1.0-canary.20261225.1 | unlimited:z.ai/glm-5.3-flash | 393 | 7741327 | 30 | 255137 | 3694 | 7482496 | 0 | 0 | 118605 | 127837 | 2026-12-25 | pi:session=01a2ae72-dadb-7418-9480-a2662220b37f#log-session |
| 1109-pi-core-extract | log-session | 5.1.0-canary.20261225.1 | unlimited:z.ai/glm-5.3-flash | 395 | 3070521 | 20 | 149130 | 3375 | 2918016 | 0 | 0 | 102725 | 200993 | 2026-12-25 | pi:session=01a2ae48-52a6-7418-9480-a25dbf79a455#log-session |
| 1109-pi-core-extract | log-session | 5.1.0-canary.20261225.1 | unlimited:z.ai/glm-5.3-flash | 54 | 26105623 | 93 | 288969 | 10318 | 25806336 | 0 | 0 | 280058 | 269854 | 2026-12-25 | pi:session=01a2aeb4-1f44-7418-9480-a271fe4e2428#log-session |
| 1109-pi-core-extract | log-session | 5.1.0-canary.20261225.1 | unlimited:z.ai/glm-5.3-flash | 398 | 42774893 | 177 | 240065 | 24364 | 42510464 | 0 | 0 | 527630 | 928919 | 2026-12-25 | pi:session=01a2ae32-9249-7418-9480-a24f6c00c9bf#log-session |
| 1109-pi-core-extract | log-session | 5.1.0-canary.20261225.1 | unlimited:z.ai/glm-5.3-flash | 26 | 33163397 | 192 | 399298 | 24771 | 32739328 | 0 | 0 | 993447 | 11969295 | 2026-12-26 | pi:session=01a2aefb-5223-7418-9480-a27e32dc802d#log-session |
| null | null | 5.1.0-canary.20261225.1 | unlimited:z.ai/glm-5.3-flash | 4 | 7330686 | 95 | 190124 | 21330 | 7119232 | 0 | 0 | 737046 | 6132071 | 2026-12-26 | pi:session=01a2afe3-af61-7418-9480-a2b9844645b4 |
| null | log-session | 5.1.0-canary.20261225.1 | unlimited:z.ai/glm-5.3-flash | 6 | 34002904 | 237 | 207331 | 31605 | 33763968 | 0 | 0 | 696391 | 9053983 | 2026-12-26 | pi:session=01a2afe3-af61-7418-9480-a2b9844645b4#log-session |
| 1023-product-proj-purge | null | 5.1.0-canary.20261225.1 | unlimited:z.ai/glm-5.3-flash | 9 | 22644714 | 157 | 243769 | 66737 | 22334208 | 0 | 0 | 856300 | 55297 | 2026-12-25 | pi:session=01a2ae33-33cc-7418-9480-a250b2637506 |
| 1023-product-proj-purge | null | 5.1.0-canary.20261225.1 | deepseek-v4-flash | 10 | 8388458 | 69 | 37120 | 15466 | 8335872 | 0 | 0 | 186144 | 2920394 | 2026-12-25 | pi:session=01a2ae73-d880-7418-9480-a26ae5902df2 |
| null | null | 5.1.0-canary.20261225.1 | subscription:deepseek/deepseek-v4.1-flash-1214 | 88 | 199079038 | 457 | 718422 | 391464 | 197969152 | 0 | 0 | 4931810 | 3083103 | 2026-12-25 | pi:session=01a2aea5-9e6d-7418-9480-a26ff8ea550d |
| 1023-product-proj-purge | null | 5.1.0-canary.20261225.1 | deepseek-v4-flash | 17 | 32509706 | 196 | 103138 | 41256 | 32365312 | 0 | 0 | 538684 | 2943124 | 2026-12-25 | pi:session=01a2af60-e45c-7418-9480-a2a5d4f55366 |
| 1023-product-proj-purge | null | 5.1.0-canary.20261225.1 | deepseek-v4-flash | 9 | 6114999 | 43 | 26832 | 12519 | 6075648 | 0 | 0 | 113470 | 49579 | 2026-12-25 | pi:session=01a2af98-1e8c-7418-9480-a2a981188818 |
| 1023-product-proj-purge | null | 5.1.0-canary.20261225.1 | deepseek-v4-flash | 6 | 10660944 | 103 | 74266 | 16950 | 10569728 | 0 | 0 | 221636 | 507961 | 2026-12-26 | pi:session=01a2af9b-e6a5-7418-9480-a2aa22836a48 |
| 1023-product-proj-purge | null | 5.1.0-canary.20261225.1 | unlimited:z.ai/glm-5.3-flash | 5 | 5094205 | 29 | 13018 | 7779 | 5073408 | 0 | 0 | 126550 | 4382 | 2026-12-26 | pi:session=01a2afa8-2055-7418-9480-a2acc82c069c |
| 1023-product-proj-purge | log-session | 5.1.0-canary.20261225.1 | unlimited:z.ai/glm-5.3-flash | 107 | 905450 | 7 | 93861 | 1989 | 809600 | 0 | 0 | 213452 | 18399 | 2026-12-26 | pi:session=01a2ae73-d880-7418-9480-a26ae5902df2#log-session |
| null | log-session | 5.1.0-canary.20261225.1 | unlimited:z.ai/glm-5.3-flash | 102 | 5181182 | 10 | 510047 | 2079 | 4669056 | 0 | 0 | 254916 | 53090 | 2026-12-26 | pi:session=01a2aea5-9e6d-7418-9480-a26ff8ea550d#log-session |
| 1023-product-proj-purge | log-session | 5.1.0-canary.20261225.1 | unlimited:z.ai/glm-5.3-flash | 27 | 5778188 | 29 | 195498 | 4322 | 5578368 | 0 | 0 | 384943 | 56115 | 2026-12-26 | pi:session=01a2af60-e45c-7418-9480-a2a5d4f55366#log-session |
| 1023-product-proj-purge | log-session | 5.1.0-canary.20261225.1 | unlimited:z.ai/glm-5.3-flash | 12 | 3433706 | 26 | 100404 | 4022 | 3329280 | 0 | 0 | 429449 | 87206 | 2026-12-26 | pi:session=01a2af9b-e6a5-7418-9480-a2aa22836a48#log-session |
| 1023-product-proj-purge | log-session | 5.1.0-canary.20261225.1 | unlimited:z.ai/glm-5.3-flash | 16 | 5669266 | 37 | 123338 | 6856 | 5539072 | 0 | 0 | 826478 | 230242 | 2026-12-26 | pi:session=01a2af98-1e8c-7418-9480-a2a981188818#log-session |
| 1023-product-proj-purge | null | null | deepseek-v4-flash | 0 | 1960416 | 28 | 92161 | 4831 | 1863424 | 0 | 0 | 61523 | 33371 | 2026-12-26 | pi:reconstruct=01a2afe5-82cb-7418-9480-a2ba2f93010c |
| 1023-product-proj-purge | log-session | 5.1.0-canary.20261225.1 | unlimited:z.ai/glm-5.3-flash | 13 | 3930466 | 21 | 190962 | 2800 | 3736704 | 0 | 0 | 98380 | 29275 | 2026-12-26 | pi:session=01a2afa8-2055-7418-9480-a2acc82c069c#log-session |
| 1023-product-proj-purge | null | 5.1.0-canary.20261225.1 | deepseek-v4-flash | 15 | 49034582 | 250 | 362382 | 51528 | 48620672 | 0 | 0 | 1047214 | 4481213 | 2026-12-26 | pi:session=01a2b022-d500-7418-9480-a2cd5e5c7473 |
| null | null | 5.1.0-canary.20261225.1 | unlimited:z.ai/glm-5.3-flash | 2 | 31073412 | 232 | 120200 | 71420 | 30881792 | 0 | 0 | 1032941 | 1161641 | 2026-12-26 | pi:session=01a2b0af-b451-7418-9480-a2f1c26fc222 |
| 1023-product-proj-purge | log-session | 5.1.0-canary.20261225.1 | unlimited:z.ai/glm-5.3-flash | 19 | 1540375 | 6 | 248770 | 2261 | 1289344 | 0 | 0 | 76843 | 7901 | 2026-12-26 | pi:session=01a2b022-d500-7418-9480-a2cd5e5c7473#log-session |
| null | log-session | 5.1.0-canary.20261225.1 | unlimited:z.ai/glm-5.3-flash | 29 | 3329672 | 16 | 176061 | 3019 | 3150592 | 0 | 0 | 177773 | 88852 | 2026-12-26 | pi:session=01a2afe5-82cb-7418-9480-a2ba2f93010c#log-session |
| null | log-session | 5.1.0-canary.20261225.1 | unlimited:z.ai/glm-5.3-flash | 8 | 6701630 | 35 | 197841 | 3821 | 6499968 | 0 | 0 | 292905 | 32182 | 2026-12-26 | pi:session=01a2b0af-b451-7418-9480-a2f1c26fc222#log-session |
| 1023-product-proj-purge | log-session | 5.1.0-canary.20261225.1 | unlimited:z.ai/glm-5.3-flash | 125 | 4556901 | 25 | 150674 | 4947 | 4401280 | 0 | 0 | 242176 | 123041 | 2026-12-26 | pi:session=01a2ae33-33cc-7418-9480-a250b2637506#log-session |
| 1129-telemetry-session-row-pingpong | null | 5.1.0-canary.20261225.1 | unlimited:z.ai/glm-5.3-flash | 7 | 5235415 | 27 | 23130 | 15101 | 5197184 | 0 | 0 | 167413 | 9355 | 2026-12-26 | pi:session=01a2b125-b086-7418-9480-a3225768a192 |
| 1129-telemetry-session-row-pingpong | null | 5.1.0-canary.20261225.1 | deepseek-v4-flash | 4 | 2106341 | 17 | 9261 | 4792 | 2092288 | 0 | 0 | 76595 | 4645 | 2026-12-26 | pi:session=01a2b2dc-ccc9-7418-9480-a33846ff5057 |
| 1129-telemetry-session-row-pingpong | null | 5.1.0-canary.20261225.1 | deepseek-v4-flash | 9 | 15473214 | 119 | 107058 | 51980 | 15314176 | 0 | 0 | 597522 | 1315427 | 2026-12-26 | pi:session=01a2b2e4-4507-7418-9480-a33f8c925bc8 |
| 1129-telemetry-session-row-pingpong | null | 5.1.0-canary.20261225.1 | deepseek-v4-flash | 11 | 9170068 | 77 | 49898 | 23978 | 9096192 | 0 | 0 | 299944 | 1465423 | 2026-12-26 | pi:session=01a2b302-a6fe-7418-9480-a344620ca34e |
| 1129-telemetry-session-row-pingpong | null | 5.1.0-canary.20261225.1 | deepseek-v4-flash | 7 | 26105391 | 134 | 101356 | 46019 | 25958016 | 0 | 0 | 493156 | 261265 | 2026-12-26 | pi:session=01a2b31f-862b-7418-9480-a34b7212dd28 |
| 646-docs-skills-reconciliation | null | 5.1.0-canary.20261225.1 | deepseek-v4-flash | 10 | 37354132 | 240 | 377895 | 55789 | 36920448 | 0 | 0 | 908305 | 3056576 | 2026-12-26 | pi:session=01a2b32e-2e02-7418-9480-a3509ddd8aff |
| 1129-telemetry-session-row-pingpong | log-session | 5.1.0-canary.20261225.1 | unlimited:z.ai/glm-5.3-flash | 21 | 1321772 | 10 | 96739 | 1481 | 1223552 | 0 | 0 | 227947 | 55321 | 2026-12-26 | pi:session=01a2b302-a6fe-7418-9480-a344620ca34e#log-session |
| 1129-telemetry-session-row-pingpong | log-session | 5.1.0-canary.20261225.1 | unlimited:z.ai/glm-5.3-flash | 16 | 2227165 | 10 | 188409 | 2148 | 2036608 | 0 | 0 | 261770 | 48900 | 2026-12-26 | pi:session=01a2b31f-862b-7418-9480-a34b7212dd28#log-session |
| 1129-telemetry-session-row-pingpong | log-session | 5.1.0-canary.20261225.1 | unlimited:z.ai/glm-5.3-flash | 24 | 4100614 | 25 | 159383 | 4335 | 3936896 | 0 | 0 | 323203 | 234742 | 2026-12-26 | pi:session=01a2b2e4-4507-7418-9480-a33f8c925bc8#log-session |
| 1129-telemetry-session-row-pingpong | log-session | 5.1.0-canary.20261225.1 | unlimited:z.ai/glm-5.3-flash | 24 | 19720921 | 143 | 174776 | 13985 | 19532160 | 0 | 0 | 532271 | 539288 | 2026-12-26 | pi:session=01a2b2dc-ccc9-7418-9480-a33846ff5057#log-session |
| 1129-telemetry-session-row-pingpong | null | 5.1.0-canary.20261225.1 | unlimited:z.ai/glm-5.3-flash | 5 | 15304574 | 96 | 46629 | 21337 | 15236608 | 0 | 0 | 372265 | 3111085 | 2026-12-27 | pi:session=01a2b383-b4dd-7418-9480-a36ac4a34c32 |
| 646-docs-skills-reconciliation | log-session | 5.1.0-canary.20261225.1 | unlimited:z.ai/glm-5.3-flash | 11 | 1318678 | 6 | 211169 | 1589 | 1105920 | 0 | 0 | 32274 | 51764 | 2026-12-26 | pi:session=01a2b32e-2e02-7418-9480-a3509ddd8aff#log-session |
| 1129-telemetry-session-row-pingpong | log-session | 5.1.0-canary.20261225.1 | unlimited:z.ai/glm-5.3-flash | 34 | 8300860 | 34 | 252518 | 6486 | 8041856 | 0 | 0 | 210964 | 358208 | 2026-12-27 | pi:session=01a2b125-b086-7418-9480-a3225768a192#log-session |
| 1129-telemetry-session-row-pingpong | log-session | 5.1.0-canary.20261225.1 | unlimited:z.ai/glm-5.3-flash | 8 | 4613998 | 24 | 412689 | 8669 | 4192640 | 0 | 3663 | 134278 | 3105979 | 2026-12-27 | pi:session=01a2b383-b4dd-7418-9480-a36ac4a34c32#log-session |
| null | null | 5.1.0-canary.20261225.1 | unlimited:z.ai/glm-5.3-flash | 671 | 52730737 | 338 | 1337060 | 109965 | 51283712 | 0 | 0 | 1809202 | 6878550 | 2026-12-26 | pi:session=01a2b374-7033-7418-9480-a35fee37b3b9 |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 2109662 | 33 | 131035 | 50563 | 1928064 | 0 | 0 | 709870 | 120355 | 2026-12-26 | pi:reconstruct=01a2b451-b1e5-7418-9480-a3b060fe09f4 |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 48746 | 1 | 42505 | 6241 | 0 | 0 | 0 | 70132 | 126 | 2026-12-27 | pi:reconstruct=01a2b5b2-d0e5-7418-9480-a40286ba0a09 |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 27545871 | 224 | 237189 | 113162 | 27195520 | 0 | 0 | 1678337 | 2402221 | 2026-12-26 | pi:reconstruct=01a2b37c-1602-7418-9480-a3672afc5bed |
| null | null | null | unlimited:qwen/qwen4-35b-pi | 0 | 879617 | 14 | 66779 | 25126 | 787712 | 0 | 0 | 446622 | 11897 | 2026-12-26 | pi:reconstruct=01a2b413-b967-7418-9480-a397653e10ff |
| null | log-session | 5.1.0-canary.20261225.1 | unlimited:z.ai/glm-5.3-flash | 512 | 3814877 | 22 | 178027 | 3058 | 3633792 | 0 | 0 | 68735 | 128145 | 2026-12-26 | pi:session=01a2b37c-1602-7418-9480-a3672afc5bed#log-session |
| 1037-guard-relay-packet-writes | null | 5.1.0-canary.20261225.1 | unlimited:z.ai/glm-5.3-flash | 8 | 14732715 | 106 | 74824 | 44387 | 14613504 | 0 | 0 | 508235 | 30373 | 2026-12-26 | pi:session=01a2b125-765a-7418-9480-a31f722fc825 |
| 1037-guard-relay-packet-writes | null | 5.1.0-canary.20261225.1 | deepseek-v4-flash | 23 | 35928544 | 204 | 160208 | 57872 | 35710464 | 0 | 0 | 1000044 | 883211 | 2026-12-26 | pi:session=01a2b2dd-17a3-7418-9480-a33ade1aece2 |
| 1037-guard-relay-packet-writes | null | 5.1.0-canary.20261225.1 | unlimited:z.ai/glm-5.3-flash | 7 | 58461144 | 347 | 211379 | 99621 | 58150144 | 0 | 0 | 1540844 | 15128201 | 2026-12-26 | pi:session=01a2b2fc-8d1e-7418-9480-a342c0a5ae26 |
| 1037-guard-relay-packet-writes | log-session | 5.1.0-canary.20261225.1 | unlimited:z.ai/glm-5.3-flash | 26 | 5887964 | 26 | 222471 | 3925 | 5661568 | 0 | 0 | 84602 | 446325 | 2026-12-26 | pi:session=01a2b2dd-17a3-7418-9480-a33ade1aece2#log-session |
| 1037-guard-relay-packet-writes | null | 5.1.0-canary.20261225.1 | unlimited:z.ai/glm-5.3-flash | 15 | 48702368 | 276 | 122350 | 53298 | 48526720 | 0 | 0 | 1146550 | 8540102 | 2026-12-26 | pi:session=01a2b3fe-b594-7418-9480-a38ab073ce38 |
| 1037-guard-relay-packet-writes | log-session | 5.1.0-canary.20261225.1 | unlimited:z.ai/glm-5.3-flash | 20 | 24715075 | 92 | 285906 | 11377 | 24417792 | 0 | 0 | 342867 | 6804853 | 2026-12-26 | pi:session=01a2b2fc-8d1e-7418-9480-a342c0a5ae26#log-session |
| 1037-guard-relay-packet-writes | log-session | 5.1.0-canary.20261225.1 | unlimited:z.ai/glm-5.3-flash | 38 | 1422586 | 7 | 194922 | 1424 | 1226240 | 0 | 0 | 42314 | 75212 | 2026-12-27 | pi:session=01a2b125-765a-7418-9480-a31f722fc825#log-session |
| 1037-guard-relay-packet-writes | log-session | 5.1.0-canary.20261225.1 | unlimited:z.ai/glm-5.3-flash | 20 | 25745473 | 89 | 306296 | 10697 | 25428480 | 0 | 0 | 228436 | 113010 | 2026-12-27 | pi:session=01a2b3fe-b594-7418-9480-a38ab073ce38#log-session |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 9152976 | 59 | 179979 | 60485 | 8912512 | 0 | 0 | 1727081 | 0 | 2026-12-29 | pi:reconstruct=01a2c2c1-81ca-70ef-acee-9161c806fbde |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 4746883 | 44 | 203088 | 65971 | 4477824 | 0 | 0 | 1708458 | 0 | 2026-12-29 | pi:reconstruct=01a2c2c1-81fe-70ef-acee-916259b307af |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 14617117 | 67 | 323052 | 54961 | 14239104 | 0 | 0 | 1708426 | 0 | 2026-12-29 | pi:reconstruct=01a2c2c1-832e-70ef-acee-91648955333d |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 6247984 | 55 | 128503 | 42553 | 6076928 | 0 | 0 | 1252894 | 0 | 2026-12-29 | pi:reconstruct=01a2c2c1-93f4-70ef-acee-9167ae055c14 |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 7330994 | 82 | 117180 | 28918 | 7184896 | 0 | 0 | 398990 | 0 | 2026-12-29 | pi:reconstruct=01a2c310-f493-70ef-acee-91705cb6a939 |
| null | null | null | qwen3.6 | 0 | 74053 | 2 | 23648 | 101 | 50304 | 0 | 0 | 13603 | 0 | 2026-10-15 | pi:reconstruct=01a141a5-60fd-73cf-8c77-e960d2ad47a1 |
| null | null | null | glm5.3-flash | 0 | 522655 | 12 | 43071 | 2912 | 476672 | 0 | 1406 | 142678 | 0 | 2026-10-18 | pi:reconstruct=01a150dd-2861-71ca-b118-5b9db379cc4d |
| null | null | null | deepseek-v4-flash | 0 | 9786001 | 103 | 93991 | 26730 | 9665280 | 0 | 0 | 618659 | 0 | 2026-10-21 | pi:reconstruct=01a15e7f-e094-746d-ab88-43753a55e05e |
| null | null | null | qwen3.6 | 0 | 37777884 | 250 | 1002572 | 59680 | 36715632 | 0 | 0 | 1599882 | 0 | 2026-10-21 | pi:reconstruct=01a15ea9-6f1a-746d-ab88-437a7a578ada |
| null | null | null | glm5.3-flash | 0 | 396451 | 9 | 64649 | 2842 | 328960 | 0 | 2080 | 103344 | 0 | 2026-10-26 | pi:reconstruct=01a17a2a-0f34-7437-a0bc-cb86e3c5c5ba |
| null | null | null | qwen3.6 | 0 | 504422 | 12 | 167629 | 1433 | 335360 | 0 | 0 | 44341 | 0 | 2026-10-26 | pi:reconstruct=01a17a2a-8cb7-7437-a0bc-cb89241a08dd |
| null | null | null | qwen3.6 | 0 | 445793 | 11 | 189028 | 1053 | 255712 | 0 | 0 | 44284 | 0 | 2026-10-26 | pi:reconstruct=01a17a2b-7760-7437-a0bc-cb8e87d8590b |
| null | null | null | deepseek-v4-flash | 0 | 25349632 | 166 | 261454 | 112946 | 24975232 | 0 | 70919 | 1353900 | 0 | 2026-11-02 | pi:reconstruct=01a19cfa-3e2e-771b-af35-a02e711e5674 |
| 440-product-audit-rescope | null | null | glm5.3-flash | 0 | 26962139 | 204 | 1074253 | 92110 | 25795776 | 0 | 42669 | 2926421 | 0 | 2026-11-07 | pi:reconstruct=01a1b389-5cbf-75de-bd1f-9aef35bff0ef |
| 440-product-audit-rescope | null | null | qwen3.8-flash | 0 | 25624551 | 178 | 1194172 | 140619 | 24289760 | 0 | 76563 | 2750902 | 0 | 2026-11-07 | pi:reconstruct=01a1b56c-1bd4-718e-bd34-ca54feaabc66 |
| null | null | null | glm5.3-flash | 0 | 930555 | 23 | 89110 | 5541 | 835904 | 0 | 2979 | 178332 | 0 | 2026-11-08 | pi:reconstruct=01a1baf4-5827-718e-bd34-ca9c7005ab03 |
| 174-pi-state-flow-lifecycle | null | null | glm5.3-flash | 0 | 30692945 | 222 | 918567 | 93034 | 29681344 | 0 | 46838 | 2857210 | 0 | 2026-11-09 | pi:reconstruct=01a1bdb9-4b06-7704-8261-e30888e3b67b |
| 174-pi-state-flow-lifecycle | null | null | deepseek-v4-flash | 0 | 17953063 | 150 | 319187 | 92628 | 17541248 | 0 | 52418 | 2364524 | 0 | 2026-11-09 | pi:reconstruct=01a1bf66-981f-7704-8261-e312016847c5 |
| null | null | null | qwen3.6 | 0 | 2106399 | 56 | 175422 | 6849 | 1924128 | 0 | 0 | 194933 | 0 | 2026-11-09 | pi:reconstruct=01a1c01f-4e2b-7704-8261-e329a7b7f58d |
| 227-deterministic-artifact-emitters | null | null | glm5.3-flash | 0 | 13913000 | 114 | 696155 | 88589 | 13128256 | 0 | 54324 | 1795368 | 0 | 2026-11-09 | pi:reconstruct=01a1bdb9-812e-7704-8261-e30a28f0865b |
| 227-deterministic-artifact-emitters | null | null | deepseek-v4-flash | 0 | 22768907 | 167 | 316568 | 125171 | 22327168 | 0 | 80068 | 2703802 | 0 | 2026-11-09 | pi:reconstruct=01a1bf68-26a3-7704-8261-e315b30cf53a |
| null | null | null | qwen3.6 | 0 | 2682850 | 66 | 213816 | 8330 | 2460704 | 0 | 0 | 330143 | 0 | 2026-11-09 | pi:reconstruct=01a1c01d-164f-7704-8261-e3274542d0c6 |
| 410-projection-pipeline | null | null | glm5.3-flash | 0 | 24467722 | 210 | 933717 | 91829 | 23442176 | 0 | 50749 | 2728860 | 0 | 2026-11-09 | pi:reconstruct=01a1bdb9-bd94-7704-8261-e30de6abe7cf |
| 410-projection-pipeline | null | null | qwen3.6 | 0 | 18355639 | 166 | 1365505 | 65318 | 16924816 | 0 | 35664 | 2435506 | 0 | 2026-11-09 | pi:reconstruct=01a1bf69-31ab-7704-8261-e3160b8029b2 |
| 460-batch-scheduler-verification | null | null | glm5.3-flash | 0 | 39077007 | 250 | 1081854 | 100641 | 37894512 | 0 | 66600 | 4308911 | 0 | 2026-11-09 | pi:reconstruct=01a1bdb9-facf-7704-8261-e30ff2f46654 |
| null | null | null | qwen3.6 | 0 | 12131260 | 170 | 473511 | 27045 | 11630704 | 0 | 0 | 696211 | 0 | 2026-11-09 | pi:reconstruct=01a1c01c-c187-7704-8261-e3251dfea787 |
| null | null | null | qwen3.6 | 0 | 1076444 | 29 | 215629 | 3551 | 857264 | 0 | 0 | 177749 | 0 | 2026-11-09 | pi:reconstruct=01a1c01a-c912-7704-8261-e32320686187 |
| 107-mechanization-inventory | null | null | deepseek-v4-flash | 0 | 68777832 | 368 | 756790 | 209298 | 67811744 | 0 | 77690 | 2574240 | 0 | 2026-11-09 | pi:reconstruct=01a1c0e6-5f22-70ce-bba1-7232695530de |
| 107-mechanization-inventory | null | null | deepseek-v4-flash | 0 | 10996756 | 122 | 229036 | 64744 | 10702976 | 0 | 35270 | 1002378 | 0 | 2026-11-09 | pi:reconstruct=01a1c103-ecb5-70ce-bba1-7238ffbd946a |
| 443-doc-index-auto-hybrid | null | null | deepseek-v4-flash | 0 | 58682533 | 251 | 364746 | 157147 | 58160640 | 0 | 65401 | 1973767 | 0 | 2026-11-09 | pi:reconstruct=01a1c0f0-08f4-70ce-bba1-723781544ac7 |
| null | null | null | qwen3.6 | 0 | 5417099 | 134 | 274452 | 13735 | 5128912 | 0 | 0 | 334084 | 0 | 2026-11-09 | pi:reconstruct=01a1c158-de0e-70ce-bba1-72446f5c4954 |
| null | null | null | qwen3.6 | 0 | 5442901 | 96 | 289885 | 9432 | 5143584 | 0 | 0 | 257462 | 0 | 2026-11-09 | pi:reconstruct=01a1c159-8cc7-70ce-bba1-72468b91983c |
| null | null | null | qwen3.6 | 0 | 2604008 | 44 | 357831 | 7649 | 2238528 | 0 | 0 | 177175 | 0 | 2026-11-09 | pi:reconstruct=01a1c25f-e0b4-7208-b751-7c6eb02fac4f |
| null | null | null | qwen3.8-flash | 0 | 18352416 | 160 | 287989 | 96555 | 17967872 | 0 | 60982 | 2506676 | 0 | 2026-11-10 | pi:reconstruct=01a1c2dc-c974-7208-b751-7c88fecc09aa |
| null | null | null | glm5.3-flash | 0 | 2051024 | 32 | 163359 | 27505 | 1860160 | 0 | 21257 | 530982 | 0 | 2026-11-10 | pi:reconstruct=01a1c2eb-5daa-7208-b751-7c93f0c004ec |
| null | null | null | glm5.3-flash | 0 | 2510090 | 40 | 155011 | 22919 | 2332160 | 0 | 17717 | 469018 | 0 | 2026-11-10 | pi:reconstruct=01a1c2eb-965c-7208-b751-7c9552bbdccf |
| 493-bounded-test-execution | null | null | glm5.3-flash | 0 | 38476833 | 274 | 1340656 | 109473 | 37026704 | 0 | 48441 | 3459751 | 0 | 2026-11-10 | pi:reconstruct=01a1c304-4656-7208-b751-7c9ecb6862d7 |
| 493-bounded-test-execution | null | null | glm5.3-flash | 0 | 2729001 | 41 | 307398 | 21779 | 2399824 | 0 | 12634 | 502419 | 0 | 2026-11-10 | pi:reconstruct=01a1c4f8-32cc-7208-b751-7ca066dac70f |
| null | null | null | qwen3.6 | 0 | 989621 | 25 | 189155 | 3986 | 796480 | 0 | 0 | 331674 | 0 | 2026-11-10 | pi:reconstruct=01a1c593-5dcd-7208-b751-7cb7147867e4 |
| null | null | null | qwen3.6 | 0 | 34967 | 1 | 16093 | 10 | 18864 | 0 | 0 | 2100 | 0 | 2026-11-10 | pi:reconstruct=01a1c64b-2549-7011-91d5-a602e67357f8 |
| null | null | null | glm5.3-flash | 0 | 78228105 | 386 | 842275 | 153942 | 77231888 | 0 | 72637 | 4383975 | 0 | 2026-11-10 | pi:reconstruct=01a1c672-f9a2-7011-91d5-a60a4b64553c |
| null | null | null | mimo-v2.6-flash | 0 | 25263671 | 117 | 525458 | 215189 | 24523024 | 0 | 163743 | 3136081 | 0 | 2026-11-10 | pi:reconstruct=01a1c70e-972a-7011-91d5-a613b87e10a1 |
| null | null | null | mimo-v2.6-flash | 0 | 14573456 | 83 | 387628 | 166740 | 14019088 | 0 | 130544 | 1869867 | 0 | 2026-11-11 | pi:reconstruct=01a1cbc1-f9d8-7011-91d5-a662ceddc43c |
| 434-tier-fused-design-plan | null | null | glm5.3-flash | 0 | 54240853 | 287 | 998752 | 128197 | 53113904 | 0 | 68211 | 3519074 | 0 | 2026-11-10 | pi:reconstruct=01a1c7bd-c3b9-7011-91d5-a6225952caaf |
| 434-tier-fused-design-plan | null | null | mimo-v2.6-flash | 0 | 9443130 | 76 | 627523 | 94711 | 8720896 | 0 | 72899 | 1115601 | 0 | 2026-11-11 | pi:reconstruct=01a1c7ea-a2a8-7011-91d5-a62cb21eb568 |
| 502-nan-publish-stable | null | null | glm5.3-flash | 0 | 11525385 | 102 | 953031 | 58146 | 10514208 | 0 | 26886 | 1507821 | 0 | 2026-11-10 | pi:reconstruct=01a1c7be-0d2d-7011-91d5-a624f61d9095 |
| 502-nan-publish-stable | null | null | mimo-v2.6-flash | 0 | 35804795 | 184 | 908372 | 208647 | 34687776 | 0 | 156507 | 2729474 | 0 | 2026-11-11 | pi:reconstruct=01a1c7e9-5898-7011-91d5-a62a38504ba0 |
| 498-shared-writer-driver | null | null | glm5.3-flash | 0 | 107180720 | 429 | 3060766 | 232290 | 103887664 | 0 | 100894 | 7320802 | 0 | 2026-11-10 | pi:reconstruct=01a1c7be-43c6-7011-91d5-a62685ec8f12 |
| 498-shared-writer-driver | null | null | mimo-v2.6-flash | 0 | 16479830 | 112 | 759695 | 116407 | 15603728 | 0 | 82335 | 1610868 | 0 | 2026-11-11 | pi:reconstruct=01a1c7eb-286f-7011-91d5-a62e70ae6fbc |
| 507-driver-write | null | null | glm5.3-flash | 0 | 25354070 | 159 | 957436 | 90682 | 24305952 | 0 | 50642 | 2702207 | 0 | 2026-11-10 | pi:reconstruct=01a1c7c0-42be-7011-91d5-a62845ca5997 |
| null | null | null | mimo-v2.6-flash | 0 | 20602796 | 128 | 573700 | 154216 | 19874880 | 0 | 115102 | 1993151 | 0 | 2026-11-11 | pi:reconstruct=01a1c7eb-af10-7011-91d5-a631be1ebe1b |
| 507-driver-write | null | null | qwen3.6 | 0 | 20448798 | 171 | 1440350 | 33392 | 18975056 | 0 | 8516 | 972931 | 0 | 2026-11-11 | pi:reconstruct=01a1ca43-07e4-7011-91d5-a6403bcdf34f |
| 507-driver-write | null | null | glm5.3-flash | 0 | 36427044 | 221 | 473544 | 147308 | 35806192 | 0 | 74640 | 2931553 | 0 | 2026-11-11 | pi:reconstruct=01a1cad9-8132-7011-91d5-a64bf92c4699 |
| 507-driver-write | null | null | mimo-v2.6-flash | 0 | 17749599 | 102 | 470677 | 189402 | 17089520 | 0 | 151804 | 2144488 | 0 | 2026-11-11 | pi:reconstruct=01a1cb4e-244f-7011-91d5-a6553d4c897d |
| null | null | null | glm5.3-flash | 0 | 33551658 | 226 | 1180588 | 105918 | 32265152 | 0 | 42946 | 3477220 | 0 | 2026-11-11 | pi:reconstruct=01a1cbd5-0680-7011-91d5-a66903470c6b |
| null | null | null | mimo-v2.6-flash | 0 | 21904202 | 129 | 484940 | 149102 | 21270160 | 0 | 109003 | 2068235 | 0 | 2026-11-11 | pi:reconstruct=01a1cc32-3faf-7011-91d5-a66af27d6f78 |
| null | null | null | deepseek-v4-flash | 0 | 27837729 | 167 | 890298 | 85367 | 26862064 | 0 | 37403 | 1100570 | 0 | 2026-11-11 | pi:reconstruct=01a1cccc-173b-7011-91d5-a68365b43b7f |
| null | null | null | glm5.3-flash | 0 | 2686796 | 37 | 336778 | 29282 | 2320736 | 0 | 18553 | 659523 | 0 | 2026-11-12 | pi:reconstruct=01a1cd0f-9f62-7011-91d5-a68c4e706af8 |
| null | null | null | deepseek-v4-flash | 0 | 49306006 | 223 | 532484 | 183058 | 48590464 | 0 | 71728 | 1753851 | 0 | 2026-11-11 | pi:reconstruct=01a1cccc-5779-7011-91d5-a684c304eb6e |
| 509-batch-scheduler-stale-claims | null | null | qwen3.6 | 0 | 12693456 | 106 | 696852 | 71596 | 11925008 | 0 | 44864 | 1194768 | 0 | 2026-11-11 | pi:reconstruct=01a1cd0d-2525-7011-91d5-a68873713d6c |
| null | null | null | deepseek-v4-flash | 0 | 24978115 | 159 | 618858 | 97353 | 24261904 | 0 | 58824 | 1152902 | 0 | 2026-11-11 | pi:reconstruct=01a1ccce-ad71-7011-91d5-a686ef4134c3 |
| null | null | null | glm5.3-flash | 0 | 3678570 | 48 | 459940 | 30326 | 3188304 | 0 | 18124 | 836400 | 0 | 2026-11-12 | pi:reconstruct=01a1cd0e-1df0-7011-91d5-a68be0194472 |
| null | null | null | deepseek-v4-flash | 0 | 233957887 | 667 | 1951308 | 334771 | 231671808 | 0 | 124667 | 4766073 | 0 | 2026-11-12 | pi:reconstruct=01a1cd70-7d56-71f4-ad50-21e5d08c5091 |
| null | null | null | mimo-v2.6-flash | 0 | 39697658 | 175 | 703451 | 249263 | 38744944 | 0 | 181788 | 4254811 | 0 | 2026-11-13 | pi:reconstruct=01a1d6c9-22e8-723e-a6f9-e0faa0d96732 |
| null | null | null | deepseek-v4-flash | 0 | 1063706 | 20 | 123087 | 14155 | 926464 | 0 | 8749 | 161965 | 0 | 2026-11-12 | pi:reconstruct=01a1cd70-e61a-71f4-ad50-21e6334b821b |
| null | null | null | deepseek-v4-flash | 0 | 28243852 | 169 | 444389 | 109063 | 27690400 | 0 | 49367 | 1184904 | 0 | 2026-11-12 | pi:reconstruct=01a1cd71-12a4-71f4-ad50-21e8c14ef655 |
| null | null | null | qwen3.6 | 0 | 2149647 | 26 | 838049 | 3694 | 1307904 | 0 | 0 | 170671 | 0 | 2026-11-12 | pi:reconstruct=01a1d028-f048-71f4-ad50-21f0acad0c4c |
| null | null | null | mimo-v2.6-flash | 0 | 33839702 | 153 | 651196 | 232314 | 32956192 | 0 | 160921 | 3691023 | 0 | 2026-11-13 | pi:reconstruct=01a1d707-55e9-723e-a6f9-e10236a71668 |
| null | null | null | deepseek-v4-flash | 0 | 50368987 | 223 | 460990 | 173853 | 49734144 | 0 | 75439 | 2264538 | 0 | 2026-11-12 | pi:reconstruct=01a1cd71-37d1-71f4-ad50-21eabbce2afd |
| null | null | null | qwen3.6 | 0 | 6346669 | 91 | 890970 | 28083 | 5427616 | 0 | 12749 | 794381 | 0 | 2026-11-12 | pi:reconstruct=01a1d026-fe47-71f4-ad50-21ed5e59a613 |
| null | null | null | qwen3.6 | 0 | 1900265 | 29 | 540091 | 4062 | 1356112 | 0 | 0 | 340966 | 0 | 2026-11-12 | pi:reconstruct=01a1d027-3139-71f4-ad50-21ee2d0eaf52 |
| 514-git-identity-signing-guard | null | null | mimo-v2.6-flash | 0 | 17888696 | 111 | 277264 | 155176 | 17456256 | 0 | 114329 | 2948279 | 0 | 2026-11-12 | pi:reconstruct=01a1d1c5-9786-709b-a8c1-d0e059925193 |
| 531-engram-native-skip-remote-surfaces | null | null | qwen3.6 | 0 | 5569057 | 72 | 543213 | 14308 | 5011536 | 0 | 6295 | 467524 | 0 | 2026-11-13 | pi:reconstruct=01a1d47c-0700-76e5-b50d-7066a4f3f02b |
| null | null | null | mimo-v2.6-flash | 0 | 11597005 | 79 | 372215 | 115286 | 11109504 | 0 | 92340 | 3992094 | 0 | 2026-11-13 | pi:reconstruct=01a1d5c2-9281-76e5-b50d-706e64bf5b25 |
| 538-engram-startup-report | null | null | deepseek-v4-flash | 0 | 29272486 | 182 | 655004 | 122186 | 28495296 | 0 | 54602 | 1335034 | 0 | 2026-11-14 | pi:reconstruct=01a1d77a-53e8-723e-a6f9-e117ce68ff96 |
| 538-engram-startup-report | null | null | mimo-v2.6-flash | 0 | 28874867 | 142 | 462943 | 192436 | 28219488 | 0 | 143745 | 3530488 | 0 | 2026-11-14 | pi:reconstruct=01a1d959-9439-723e-a6f9-e121afddb04b |
| 539-push-identity-range | null | null | deepseek-v4-flash | 0 | 32332361 | 172 | 400553 | 116496 | 31815312 | 0 | 58154 | 1293248 | 0 | 2026-11-14 | pi:reconstruct=01a1d77a-a357-723e-a6f9-e119ffcdf8a4 |
| 539-push-identity-range | null | null | mimo-v2.6-flash | 0 | 16138681 | 105 | 517682 | 150359 | 15470640 | 0 | 111242 | 2772063 | 0 | 2026-11-14 | pi:reconstruct=01a1d79e-defe-723e-a6f9-e11dd27bddd7 |
| 540-embedding-pass-batch-limit | null | null | deepseek-v4-flash | 0 | 56332107 | 270 | 794160 | 159419 | 55378528 | 0 | 63994 | 1947517 | 0 | 2026-11-14 | pi:reconstruct=01a1d77c-0db6-723e-a6f9-e11abd483c69 |
| 540-embedding-pass-batch-limit | null | null | mimo-v2.6-flash | 0 | 15352734 | 101 | 697545 | 128677 | 14526512 | 0 | 99297 | 2524392 | 0 | 2026-11-14 | pi:reconstruct=01a1d983-a079-723e-a6f9-e12992b46fda |
| 546-review-guards-flexibility-portability | null | null | qwen3.6 | 0 | 917652 | 15 | 274882 | 3490 | 639280 | 0 | 440 | 96149 | 0 | 2026-11-14 | pi:reconstruct=01a1da22-241d-723e-a6f9-e14c7364e831 |
| 546-review-guards-flexibility-portability | null | null | deepseek-v4-flash | 0 | 53584658 | 242 | 448387 | 187279 | 52948992 | 0 | 76840 | 2017215 | 0 | 2026-11-14 | pi:reconstruct=01a1da23-5667-723e-a6f9-e14ebcbcc3d7 |
| 546-review-guards-flexibility-portability | null | null | mimo-v2.6-flash | 0 | 11153124 | 74 | 517260 | 126664 | 10509200 | 0 | 99531 | 1688139 | 0 | 2026-11-14 | pi:reconstruct=01a1da66-3044-723e-a6f9-e153f3a1880f |
| null | null | null | deepseek-v4-flash | 0 | 43129769 | 228 | 361976 | 136369 | 42631424 | 0 | 53455 | 1628845 | 0 | 2026-11-14 | pi:reconstruct=01a1daa3-1b9f-7202-8356-0a488392edca |
| null | null | null | mimo-v2.6-flash | 0 | 37361124 | 182 | 2426070 | 342510 | 34592544 | 0 | 292104 | 13143362 | 0 | 2026-11-14 | pi:reconstruct=01a1daed-816c-7202-8356-0a4d81c0c4a3 |
| 487-deterministic-secret-scanning | null | null | deepseek-v4-flash | 0 | 53783329 | 235 | 470204 | 158165 | 53154960 | 0 | 71675 | 1746413 | 0 | 2026-11-14 | pi:reconstruct=01a1daa3-8a1b-7202-8356-0a4af49bbbb6 |
| 487-deterministic-secret-scanning | null | null | mimo-v2.6-flash | 0 | 30134581 | 144 | 1453939 | 235202 | 28445440 | 0 | 188777 | 9128334 | 0 | 2026-11-14 | pi:reconstruct=01a1daee-da56-7202-8356-0a4f1b70d980 |
| null | null | null | deepseek-v4-flash | 0 | 9623461 | 93 | 506876 | 64297 | 9052288 | 0 | 38778 | 768042 | 0 | 2026-11-14 | pi:reconstruct=01a1dc55-68ce-7202-8356-0a6581f8f837 |
| 514-git-identity-signing-guard | null | null | mimo-v2.6-flash | 0 | 27881426 | 129 | 793639 | 214459 | 26873328 | 0 | 169743 | 3655630 | 0 | 2026-11-14 | pi:reconstruct=01a1dc57-53ee-7202-8356-0a6b8016b587 |
| null | null | null | deepseek-v4-flash | 0 | 73767954 | 284 | 995909 | 193389 | 72578656 | 0 | 84739 | 2191660 | 0 | 2026-11-14 | pi:reconstruct=01a1dc55-ca00-7202-8356-0a67590d921b |
| null | null | null | mimo-v2.6-flash | 0 | 16271096 | 112 | 855358 | 150666 | 15265072 | 0 | 120248 | 4537367 | 0 | 2026-11-14 | pi:reconstruct=01a1dc57-cf1e-7202-8356-0a6ca8d88c8d |
| null | null | null | deepseek-v4-flash | 0 | 54864639 | 238 | 487289 | 175398 | 54201952 | 0 | 92309 | 1968725 | 0 | 2026-11-14 | pi:reconstruct=01a1dc56-0710-7202-8356-0a6811e8029d |
| null | null | null | mimo-v2.6-flash | 0 | 10578803 | 68 | 510422 | 118781 | 9949600 | 0 | 90365 | 1842517 | 0 | 2026-11-14 | pi:reconstruct=01a1dc58-30fa-7202-8356-0a6efc369125 |
| null | null | null | deepseek-v4-flash | 0 | 58373478 | 241 | 852103 | 163055 | 57358320 | 0 | 79133 | 1820418 | 0 | 2026-11-15 | pi:reconstruct=01a1df56-306b-7202-8356-0a8850e1332a |
| null | null | null | mimo-v2.6-flash | 0 | 96517079 | 255 | 1304240 | 400359 | 94812480 | 0 | 299848 | 13578703 | 0 | 2026-11-15 | pi:reconstruct=01a1dfa8-3fcd-7202-8356-0a8c8d0317de |
| null | null | null | deepseek-v4-flash | 0 | 51955494 | 242 | 749847 | 149311 | 51056336 | 0 | 59915 | 1768382 | 0 | 2026-11-15 | pi:reconstruct=01a1dff4-f4c7-7202-8356-0a93acaebec9 |
| null | null | null | mimo-v2.6-flash | 0 | 11400128 | 85 | 599281 | 82447 | 10718400 | 0 | 53701 | 2640980 | 0 | 2026-11-15 | pi:reconstruct=01a1e0ab-9794-7202-8356-0aa028682559 |
| 471-journal-github-action | null | null | deepseek-v4-flash | 0 | 41277730 | 178 | 493566 | 129844 | 40654320 | 0 | 59235 | 1295724 | 0 | 2026-11-15 | pi:reconstruct=01a1e002-9c45-7202-8356-0a97fb81f0cb |
| null | null | null | qwen3.6 | 0 | 0 | 1 | 0 | 0 | 0 | 0 | 0 | 3355 | 0 | 2026-11-15 | pi:reconstruct=01a1e0aa-ceaa-7202-8356-0a9d39cb96cf |
| 471-journal-github-action | null | null | mimo-v2.6-flash | 0 | 25332864 | 140 | 972335 | 187265 | 24173264 | 0 | 137442 | 4122409 | 0 | 2026-11-15 | pi:reconstruct=01a1e0ab-5ff3-7202-8356-0a9efa671f8b |
| null | null | null | deepseek-v4-flash | 0 | 11591242 | 109 | 561089 | 54809 | 10975344 | 0 | 24964 | 729683 | 0 | 2026-11-16 | pi:reconstruct=01a1e1c1-3aa6-7202-8356-0ab862a90500 |
| 568-doctor-unreachable-gutter | null | null | mimo-v2.6-flash | 0 | 5008928 | 54 | 494776 | 60392 | 4453760 | 0 | 45247 | 1186713 | 0 | 2026-11-16 | pi:reconstruct=01a1e1e2-7016-7202-8356-0ac75018481a |
| null | null | null | deepseek-v4-flash | 0 | 14431736 | 108 | 518509 | 95147 | 13818080 | 0 | 57733 | 1006808 | 0 | 2026-11-16 | pi:reconstruct=01a1e3c2-b23f-7202-8356-0ad3d42ac423 |
| null | null | null | deepseek-v4-flash | 0 | 42440816 | 203 | 457565 | 134307 | 41848944 | 0 | 64852 | 1549449 | 0 | 2026-11-16 | pi:reconstruct=01a1e1c9-3bfd-7202-8356-0abc4827700f |
| null | null | null | mimo-v2.6-flash | 0 | 75038075 | 221 | 1005352 | 347075 | 73685648 | 0 | 234949 | 5884219 | 0 | 2026-11-16 | pi:reconstruct=01a1e21e-cbb1-7202-8356-0acd18120bfc |
| null | null | null | mimo-v2.6-flash | 0 | 22974213 | 102 | 509075 | 184850 | 22280288 | 0 | 140278 | 2253930 | 0 | 2026-11-16 | pi:reconstruct=01a1e416-479e-7202-8356-0add85ff6d48 |
| null | null | null | deepseek-v4-flash | 0 | 2694915 | 34 | 113614 | 20277 | 2561024 | 0 | 14594 | 231821 | 0 | 2026-11-16 | pi:reconstruct=01a1e1cc-7da7-7202-8356-0abe21612cc4 |
| null | null | null | deepseek-v4-flash | 0 | 55494182 | 265 | 1008810 | 155324 | 54330048 | 0 | 72685 | 2124857 | 0 | 2026-11-16 | pi:reconstruct=01a1e614-0bc0-7202-8356-0b2f0dc9a073 |
| null | null | null | mimo-v2.6-flash | 0 | 66232917 | 180 | 2185341 | 1155832 | 62891744 | 0 | 1093713 | 12014968 | 0 | 2026-11-16 | pi:reconstruct=01a1e68f-e5bf-7202-8356-0b4194e07141 |
| null | null | null | deepseek-v4-flash | 0 | 25314568 | 145 | 699528 | 113776 | 24501264 | 0 | 81882 | 2232589 | 0 | 2026-11-16 | pi:reconstruct=01a1e1d2-a635-7202-8356-0ac34b56d3a9 |
| null | null | null | mimo-v2.6-flash | 0 | 7883914 | 62 | 841235 | 87543 | 6955136 | 0 | 60552 | 1705238 | 0 | 2026-11-16 | pi:reconstruct=01a1e21e-55cb-7202-8356-0aca1af47c01 |
| null | null | null | qwen3.6 | 0 | 16430631 | 140 | 1188820 | 43715 | 15198096 | 0 | 15656 | 732170 | 0 | 2026-11-16 | pi:reconstruct=01a1e1d2-dadf-7202-8356-0ac46e9267b3 |
| null | null | null | mimo-v2.6-flash | 0 | 15624399 | 101 | 988866 | 137197 | 14498336 | 0 | 103551 | 2502227 | 0 | 2026-11-16 | pi:reconstruct=01a1e1ee-2e88-7202-8356-0ac92c4773de |
| null | null | null | qwen3.6 | 0 | 1117484 | 24 | 201129 | 4595 | 911760 | 0 | 0 | 162971 | 0 | 2026-11-16 | pi:reconstruct=01a1e3c8-2c2a-7202-8356-0ad40d0da44b |
| 580-pre-push-hook-no-publish | null | null | deepseek-v4-flash | 0 | 12389269 | 98 | 554586 | 93707 | 11740976 | 0 | 58275 | 899976 | 0 | 2026-11-16 | pi:reconstruct=01a1e416-8f48-7202-8356-0ade668ab3c2 |
| 580-pre-push-hook-no-publish | null | null | mimo-v2.6-flash | 0 | 5701182 | 54 | 577678 | 78208 | 5045296 | 0 | 61605 | 1060526 | 0 | 2026-11-16 | pi:reconstruct=01a1e46d-e1a0-7202-8356-0aeaf3388909 |
| null | null | null | deepseek-v4-flash | 0 | 19980664 | 150 | 817204 | 83172 | 19080288 | 0 | 38241 | 1179019 | 0 | 2026-11-16 | pi:reconstruct=01a1e425-b366-7202-8356-0ae48cf278c7 |
| 570-track-undici-advisories | null | null | mimo-v2.6-flash | 0 | 12042038 | 82 | 586600 | 119118 | 11336320 | 0 | 96774 | 1527196 | 0 | 2026-11-16 | pi:reconstruct=01a1e46e-59d8-7202-8356-0aed5ccb9a91 |
| null | null | null | deepseek-v4-flash | 0 | 65708484 | 279 | 288126 | 185238 | 65235120 | 0 | 80484 | 1871454 | 0 | 2026-11-16 | pi:reconstruct=01a1e427-5292-7202-8356-0ae6dd702d39 |
| null | null | null | mimo-v2.6-flash | 0 | 43203445 | 188 | 806168 | 237805 | 42159472 | 0 | 166312 | 5858311 | 0 | 2026-11-16 | pi:reconstruct=01a1e46e-c43b-7202-8356-0aee3e2a13f9 |
| null | null | null | glm5.3-flash | 0 | 3158511 | 48 | 255917 | 22578 | 2880016 | 0 | 11210 | 565484 | 0 | 2026-11-16 | pi:reconstruct=01a1e57b-930e-7202-8356-0b1afd7db505 |
| null | null | null | deepseek-v4-flash | 0 | 61154653 | 262 | 760587 | 153874 | 60240192 | 0 | 71922 | 2851373 | 0 | 2026-11-16 | pi:reconstruct=01a1e437-7283-7202-8356-0ae914524077 |
| null | null | null | mimo-v2.6-flash | 0 | 41811250 | 171 | 580950 | 244188 | 40986112 | 0 | 182392 | 3297476 | 0 | 2026-11-16 | pi:reconstruct=01a1e489-7759-7202-8356-0af9df18574b |
| null | null | null | deepseek-v4-flash | 0 | 65542257 | 228 | 1209282 | 210415 | 64122560 | 0 | 125586 | 2815603 | 0 | 2026-11-16 | pi:reconstruct=01a1e487-f832-7202-8356-0af71d59a28f |
| null | null | null | mimo-v2.6-flash | 0 | 17851392 | 148 | 754795 | 130869 | 16965728 | 0 | 94553 | 1948978 | 0 | 2026-11-16 | pi:reconstruct=01a1e48a-d9bd-7202-8356-0afb43056424 |
| null | null | null | deepseek-v4-flash | 0 | 35021808 | 200 | 2904471 | 102761 | 32014576 | 0 | 44190 | 1774997 | 0 | 2026-11-16 | pi:reconstruct=01a1e48b-f9f6-7202-8356-0afd9d24522a |
| 527-readme-evidence-rationale | null | null | mimo-v2.6-flash | 0 | 16397431 | 100 | 626796 | 142219 | 15628416 | 0 | 105040 | 1949926 | 0 | 2026-11-16 | pi:reconstruct=01a1e48c-6ab9-7202-8356-0afe0f871cab |
| null | null | null | deepseek-v4-flash | 0 | 25401082 | 156 | 799067 | 84895 | 24517120 | 0 | 36268 | 1149246 | 0 | 2026-11-16 | pi:reconstruct=01a1e558-88bd-7202-8356-0b1049aebb19 |
| 588-typebox-pin-drift | null | null | deepseek-v4-flash | 0 | 15124573 | 123 | 452472 | 64117 | 14607984 | 0 | 22950 | 825534 | 0 | 2026-11-16 | pi:reconstruct=01a1e595-8534-7202-8356-0b1d373af241 |
| null | null | null | deepseek-v4-flash | 0 | 46035926 | 225 | 505335 | 146831 | 45383760 | 0 | 56933 | 1613824 | 0 | 2026-11-16 | pi:reconstruct=01a1e613-3cd6-7202-8356-0b28c647afd4 |
| null | null | null | mimo-v2.6-flash | 0 | 34008049 | 170 | 540027 | 178678 | 33289344 | 0 | 135200 | 2529726 | 0 | 2026-11-16 | pi:reconstruct=01a1e66e-7ea2-7202-8356-0b37b6272296 |
| null | null | null | deepseek-v4-flash | 0 | 49757750 | 201 | 913378 | 175924 | 48668448 | 0 | 93637 | 1865830 | 0 | 2026-11-16 | pi:reconstruct=01a1e613-9d3b-7202-8356-0b2b98903065 |
| null | null | null | mimo-v2.6-flash | 0 | 26812677 | 130 | 499393 | 168820 | 26144464 | 0 | 123185 | 2623780 | 0 | 2026-11-17 | pi:reconstruct=01a1e897-0271-7202-8356-0b6ff63a8fe7 |
| 591-skill-discovery | null | null | deepseek-v4-flash | 0 | 40306427 | 198 | 448298 | 127153 | 39730976 | 0 | 47277 | 1378715 | 0 | 2026-11-16 | pi:reconstruct=01a1e613-c0ff-7202-8356-0b2de3ca7272 |
| 591-skill-discovery | null | null | mimo-v2.6-flash | 0 | 18833149 | 105 | 481709 | 130336 | 18221104 | 0 | 94592 | 1739969 | 0 | 2026-11-16 | pi:reconstruct=01a1e67b-704a-7202-8356-0b3a1d72df9b |
| null | null | null | deepseek-v4-flash | 0 | 70321725 | 288 | 574847 | 179646 | 69567232 | 0 | 80907 | 2145595 | 0 | 2026-11-16 | pi:reconstruct=01a1e620-278a-7202-8356-0b33a8dcd2a0 |
| null | null | null | mimo-v2.6-flash | 0 | 22083358 | 109 | 316813 | 155793 | 21610752 | 0 | 114147 | 1922693 | 0 | 2026-11-16 | pi:reconstruct=01a1e6b3-d7c1-7202-8356-0b4b6964f145 |
| null | null | null | deepseek-v4-flash | 0 | 17098975 | 143 | 1064458 | 59733 | 15974784 | 0 | 29174 | 926174 | 0 | 2026-11-17 | pi:reconstruct=01a1e6ff-eefc-7202-8356-0b543ec04629 |
| 470-content-guard-layer | null | null | deepseek-v4-flash | 0 | 84964400 | 437 | 1189913 | 217783 | 83556704 | 0 | 96050 | 3071514 | 0 | 2026-11-17 | pi:reconstruct=01a1e723-6675-7202-8356-0b5df23806ee |
| null | null | null | mimo-v2.6-flash | 0 | 28851296 | 132 | 472990 | 181826 | 28196480 | 0 | 138227 | 2899796 | 0 | 2026-11-17 | pi:reconstruct=01a1e896-826a-7202-8356-0b6c95f7dd52 |
| null | null | null | deepseek-v4-flash | 0 | 53158829 | 283 | 607591 | 170374 | 52380864 | 0 | 92470 | 1794937 | 0 | 2026-11-17 | pi:reconstruct=01a1e9b3-8d0f-7202-8356-0b9bb1f8c36a |
| null | null | null | deepseek-v4-flash | 0 | 23850117 | 159 | 1063183 | 79078 | 22707856 | 0 | 52397 | 1689101 | 0 | 2026-11-17 | pi:reconstruct=01a1e8ad-77d8-7202-8356-0b76e500a89c |
| 606-shell-guard-device-sinks | null | null | mimo-v2.6-flash | 0 | 8250641 | 77 | 462096 | 71937 | 7716608 | 0 | 50385 | 1139566 | 0 | 2026-11-17 | pi:reconstruct=01a1e91c-af15-7202-8356-0b7b43475450 |
| null | null | null | deepseek-v4-flash | 0 | 45821928 | 227 | 386533 | 136243 | 45299152 | 0 | 58716 | 1617847 | 0 | 2026-11-17 | pi:reconstruct=01a1e8b0-bf6d-7202-8356-0b7924fb870d |
| null | null | null | mimo-v2.6-flash | 0 | 10103946 | 72 | 218659 | 103271 | 9782016 | 0 | 79131 | 1386407 | 0 | 2026-11-17 | pi:reconstruct=01a1e91d-fe25-7202-8356-0b805a792529 |
| null | null | null | glm5.3-flash | 0 | 6419290 | 95 | 545197 | 24845 | 5849248 | 0 | 8693 | 825169 | 0 | 2026-11-17 | pi:reconstruct=01a1e95e-9d8d-7202-8356-0b8d061f8573 |
| 595-test-surplus-audit | null | null | deepseek-v4-flash | 0 | 48506834 | 246 | 431866 | 118424 | 47956544 | 0 | 49428 | 1620439 | 0 | 2026-11-17 | pi:reconstruct=01a1e931-f3a4-7202-8356-0b8979dea0fc |
| 595-test-surplus-audit | null | null | mimo-v2.6-flash | 0 | 24475763 | 144 | 588107 | 186680 | 23700976 | 0 | 141456 | 2458709 | 0 | 2026-11-17 | pi:reconstruct=01a1e9aa-4dd0-7202-8356-0b94ea99d1e4 |
| null | null | null | deepseek-v4-flash | 0 | 68659369 | 266 | 1193010 | 197047 | 67269312 | 0 | 66565 | 1827153 | 0 | 2026-11-17 | pi:reconstruct=01a1ea29-9619-7202-8356-0ba9357512b3 |
| null | null | null | mimo-v2.6-flash | 0 | 26760392 | 124 | 439407 | 190585 | 26130400 | 0 | 145826 | 2400611 | 0 | 2026-11-17 | pi:reconstruct=01a1eaed-27cf-7202-8356-0bba8de9fcdf |
| null | null | null | deepseek-v4-flash | 0 | 60175177 | 258 | 529652 | 175013 | 59470512 | 0 | 78268 | 1868816 | 0 | 2026-11-17 | pi:reconstruct=01a1ea29-d03c-7202-8356-0baa3a645dee |
| null | null | null | mimo-v2.6-flash | 0 | 31349119 | 147 | 523063 | 191592 | 30634464 | 0 | 130468 | 2482117 | 0 | 2026-11-17 | pi:reconstruct=01a1eaa9-1f73-7202-8356-0bb97d51021c |
| 615-upgrade-pi-extensible-workflows | null | null | deepseek-v4-flash | 0 | 25996263 | 156 | 1658530 | 96005 | 24241728 | 0 | 41412 | 1363827 | 0 | 2026-11-17 | pi:reconstruct=01a1ea4e-ed88-7202-8356-0bb2aad3f936 |
| null | null | null | mimo-v2.6-flash | 0 | 9606222 | 69 | 504612 | 106714 | 8994896 | 0 | 79348 | 1275402 | 0 | 2026-11-17 | pi:reconstruct=01a1eaa8-ace3-7202-8356-0bb4fc6fccf4 |
| null | null | null | glm5.3-flash | 0 | 3709262 | 51 | 534435 | 37979 | 3136848 | 0 | 19324 | 831982 | 0 | 2026-11-17 | pi:reconstruct=01a1eb37-a93f-7202-8356-0bc3988c7ec0 |
| 621-batch-scheduler-surface-verification | null | null | deepseek-v4-flash | 0 | 28611668 | 167 | 739969 | 106675 | 27765024 | 0 | 52430 | 1035230 | 0 | 2026-11-17 | pi:reconstruct=01a1eb76-8db9-7202-8356-0bcaa2c4d08b |
| null | null | null | mimo-v2.6-flash | 0 | 17838181 | 100 | 394693 | 156832 | 17286656 | 0 | 114844 | 1778237 | 0 | 2026-11-17 | pi:reconstruct=01a1eb9d-f82f-7549-b641-bf108458c24a |
| null | null | null | deepseek-v4-flash | 0 | 3425822 | 60 | 270841 | 21301 | 3133680 | 0 | 11895 | 297878 | 0 | 2026-11-18 | pi:reconstruct=01a1ebf8-0523-7549-b641-bf25541b85dd |
| 612-forge-read-transport-closure | null | null | deepseek-v4-flash | 0 | 63549838 | 248 | 528696 | 177222 | 62843920 | 0 | 75464 | 1786773 | 0 | 2026-11-17 | pi:reconstruct=01a1eba1-9788-7549-b641-bf15523d21af |
| null | null | null | qwen3.6 | 0 | 22879736 | 148 | 1175456 | 84280 | 21620000 | 0 | 41326 | 1304223 | 0 | 2026-11-18 | pi:reconstruct=01a1ebf5-a8bd-7549-b641-bf21ecb2b52e |
| 624-reconstruct-telemetry-from-pi-transcripts | null | null | qwen3.6 | 0 | 3974107 | 57 | 550556 | 11263 | 3412288 | 0 | 1936 | 204568 | 0 | 2026-11-18 | pi:reconstruct=01a1ebfa-edba-7549-b641-bf2740bd20c1 |
| null | null | null | deepseek-v4-flash | 0 | 44223033 | 210 | 580592 | 175913 | 43466528 | 0 | 101876 | 1711628 | 0 | 2026-11-18 | pi:reconstruct=01a1ec0f-8900-7549-b641-bf2c0bf578f5 |
| 624-reconstruct-telemetry-from-pi-transcripts | null | null | mimo-v2.6-flash | 0 | 12681791 | 94 | 747575 | 85048 | 11849168 | 0 | 53793 | 2966234 | 0 | 2026-11-18 | pi:reconstruct=01a1ee3b-873a-7549-b641-bf37c8f7998c |
| 623-pi-event-reliability-audit | null | null | glm5.3-flash | 0 | 3826715 | 57 | 445475 | 31080 | 3350160 | 0 | 11537 | 628302 | 0 | 2026-11-18 | pi:reconstruct=01a1ec10-d326-7549-b641-bf2fa05396dc |
| 623-pi-event-reliability-audit | null | null | deepseek-v4-flash | 0 | 45787968 | 239 | 735097 | 139591 | 44913280 | 0 | 61975 | 2441960 | 0 | 2026-11-18 | pi:reconstruct=01a1ec3c-126d-7549-b641-bf338f61d624 |
| 623-pi-event-reliability-audit | null | null | mimo-v2.6-flash | 0 | 88478841 | 243 | 5344801 | 1056344 | 82077696 | 0 | 980473 | 20924735 | 0 | 2026-11-18 | pi:reconstruct=01a1ee49-853a-7549-b641-bf39dbf8f134 |
| null | null | null | deepseek-v4-flash | 0 | 31540002 | 185 | 826527 | 123907 | 30589568 | 0 | 56543 | 1382716 | 0 | 2026-11-18 | pi:reconstruct=01a1ec2b-5914-7549-b641-bf3141f77e72 |
| null | null | null | mimo-v2.6-flash | 0 | 12677049 | 93 | 524016 | 104793 | 12048240 | 0 | 79842 | 3882336 | 0 | 2026-11-18 | pi:reconstruct=01a1ee39-9078-7549-b641-bf348564781e |
| null | null | null | deepseek-v4-flash | 0 | 44004819 | 245 | 698696 | 154987 | 43151136 | 0 | 73780 | 2168994 | 0 | 2026-11-18 | pi:reconstruct=01a1ef32-931d-7549-b641-bf4540abf98e |
| 630-telemetry-merge-safety | null | null | glm5.3-flash | 0 | 24026683 | 134 | 444969 | 146834 | 23434880 | 0 | 97653 | 3194498 | 0 | 2026-11-18 | pi:reconstruct=01a1efab-c38a-72af-8329-d60a130e57ca |
| 616-journal-carrier | null | null | deepseek-v4-flash | 0 | 1152153 | 32 | 90559 | 5338 | 1056256 | 0 | 2895 | 157666 | 0 | 2026-11-18 | pi:reconstruct=01a1ef36-f368-7549-b641-bf4890f98c0e |
| 616-journal-carrier | null | null | deepseek-v4-flash | 0 | 48454778 | 231 | 361024 | 133210 | 47960544 | 0 | 58750 | 1342737 | 0 | 2026-11-18 | pi:reconstruct=01a1f069-a384-7286-a21a-2b4eb95d0439 |
| 616-journal-carrier | null | null | glm5.3-flash | 0 | 6209474 | 51 | 594358 | 63772 | 5551344 | 0 | 44938 | 1265612 | 0 | 2026-11-18 | pi:reconstruct=01a1f0c2-76e4-7286-a21a-2b55a6c701aa |
| null | null | null | deepseek-v4-flash | 0 | 97242442 | 420 | 1168121 | 188113 | 95886208 | 0 | 82088 | 2611142 | 0 | 2026-11-18 | pi:reconstruct=01a1ef37-4032-7549-b641-bf4a29baac93 |
| null | null | null | deepseek-v4-flash | 0 | 104230 | 8 | 35013 | 225 | 68992 | 0 | 95 | 9665 | 0 | 2026-11-18 | pi:reconstruct=01a1ef38-c508-7549-b641-bf4da6746dbe |
| 611-dogfooding-vehicle | null | null | deepseek-v4-flash | 0 | 35582422 | 186 | 469109 | 137889 | 34975424 | 0 | 66157 | 1187819 | 0 | 2026-11-18 | pi:reconstruct=01a1f066-9076-72af-8329-d62e75cbe5b9 |
| 611-dogfooding-vehicle | null | null | glm5.3-flash | 0 | 9415917 | 64 | 202267 | 79826 | 9133824 | 0 | 56724 | 1628640 | 0 | 2026-11-18 | pi:reconstruct=01a1f0c4-b158-7286-a21a-2b595e6c6770 |
| 611-dogfooding-vehicle | null | null | deepseek-v4-flash | 0 | 4375740 | 59 | 426273 | 19451 | 3930016 | 0 | 9149 | 238520 | 0 | 2026-11-18 | pi:reconstruct=01a1f0f2-f96e-7286-a21a-2b65c11d38c2 |
| null | null | null | deepseek-v4-flash | 0 | 21978000 | 139 | 906176 | 98656 | 20973168 | 0 | 50820 | 1055779 | 0 | 2026-11-18 | pi:reconstruct=01a1f067-4063-72af-8329-d633b971c37a |
| null | null | null | glm5.3-flash | 0 | 5870236 | 56 | 357528 | 76420 | 5436288 | 0 | 58158 | 1064037 | 0 | 2026-11-18 | pi:reconstruct=01a1f0c3-0149-7286-a21a-2b57d5cb6e6e |
| null | null | null | deepseek-v4-flash | 0 | 34150204 | 210 | 431672 | 87396 | 33631136 | 0 | 35599 | 1045969 | 0 | 2026-11-18 | pi:reconstruct=01a1f069-d020-7286-a21a-2b5069367e3f |
| null | null | null | glm5.3-flash | 0 | 15479651 | 107 | 882451 | 130512 | 14466688 | 0 | 81511 | 2704970 | 0 | 2026-11-18 | pi:reconstruct=01a1f0c5-3bbe-7286-a21a-2b5a0a9c5e7e |
| null | null | null | qwen3.6 | 0 | 9702373 | 99 | 682356 | 56385 | 8963632 | 0 | 34239 | 1252282 | 0 | 2026-11-19 | pi:reconstruct=01a1f11f-0dac-7286-a21a-2b6f76d30632 |
| 596-test-relevance-sweep | null | null | deepseek-v4-flash | 0 | 48199963 | 224 | 516365 | 150702 | 47532896 | 0 | 72738 | 1640979 | 0 | 2026-11-19 | pi:reconstruct=01a1f2e0-84de-7286-a21a-2b735fa39213 |
| 596-test-relevance-sweep | null | null | mimo-v2.6-flash | 0 | 12852441 | 86 | 667815 | 113458 | 12071168 | 0 | 87526 | 1635905 | 0 | 2026-11-19 | pi:reconstruct=01a1f36d-6bf0-7286-a21a-2b7fdb214662 |
| null | null | null | deepseek-v4-flash | 0 | 62278717 | 267 | 858631 | 144390 | 61275696 | 0 | 60169 | 1576872 | 0 | 2026-11-19 | pi:reconstruct=01a1f2e0-e22c-7286-a21a-2b7474445473 |
| 643-single-source-vocabulary | null | null | mimo-v2.6-flash | 0 | 36192470 | 173 | 859028 | 176530 | 35156912 | 0 | 122940 | 2873871 | 0 | 2026-11-19 | pi:reconstruct=01a1f343-78ea-7286-a21a-2b7c5479a825 |
| 644-substrate-gap-alarm | null | null | deepseek-v4-flash | 0 | 54286110 | 247 | 860705 | 133677 | 53291728 | 0 | 55775 | 1366264 | 0 | 2026-11-19 | pi:reconstruct=01a1f3f9-73b8-7286-a21a-2b8ea9f4d3ae |
| 644-substrate-gap-alarm | null | null | mimo-v2.6-flash | 0 | 19249563 | 124 | 513484 | 118159 | 18617920 | 0 | 74150 | 4413696 | 0 | 2026-11-19 | pi:reconstruct=01a1f46d-f7ec-7286-a21a-2b96d49d3626 |
| null | null | null | deepseek-v4-flash | 0 | 44056126 | 206 | 738956 | 138290 | 43178880 | 0 | 61806 | 1479177 | 0 | 2026-11-19 | pi:reconstruct=01a1f3f9-b9d9-7286-a21a-2b90a1e3f2bd |
| null | null | null | mimo-v2.6-flash | 0 | 26826324 | 129 | 1120719 | 199013 | 25506592 | 0 | 158642 | 7157819 | 0 | 2026-11-19 | pi:reconstruct=01a1f448-d17a-7286-a21a-2b9507fee432 |
| null | null | null | deepseek-v4-flash | 0 | 34890838 | 188 | 414490 | 125308 | 34351040 | 0 | 69433 | 1237322 | 0 | 2026-11-19 | pi:reconstruct=01a1f5a0-697f-7286-a21a-2ba43f9870f5 |
| 597-test-justification | null | null | mimo-v2.6-flash | 0 | 12322871 | 84 | 822570 | 107149 | 11393152 | 0 | 82210 | 1058735 | 0 | 2026-11-19 | pi:reconstruct=01a1f5e9-66b0-7286-a21a-2bb173f9fb3a |
| 598-test-estate-sweep | null | null | deepseek-v4-flash | 0 | 1815602 | 29 | 158298 | 17752 | 1639552 | 0 | 13304 | 170329 | 0 | 2026-11-19 | pi:reconstruct=01a1f5a0-b38a-7286-a21a-2ba63b3019eb |
| 598-test-estate-sweep | null | null | deepseek-v4-flash | 0 | 43910164 | 230 | 799292 | 136280 | 42974592 | 0 | 71438 | 1336406 | 0 | 2026-11-20 | pi:reconstruct=01a1fa49-328c-74c8-a90a-0302d6d1edc6 |
| 598-test-estate-sweep | null | null | mimo-v2.6-flash | 0 | 61946282 | 141 | 1746062 | 627580 | 59572640 | 0 | 567961 | 6536145 | 0 | 2026-11-20 | pi:reconstruct=01a1faa5-5725-74c8-a90a-0304d557278a |
| 632-model-aware-phase-batching | null | null | deepseek-v4-flash | 0 | 81688436 | 331 | 933990 | 180382 | 80574064 | 0 | 76184 | 1887382 | 0 | 2026-11-19 | pi:reconstruct=01a1f5a7-30ef-7286-a21a-2bac5db1e22c |
| 632-model-aware-phase-batching | null | null | mimo-v2.6-flash | 0 | 22775904 | 106 | 427672 | 183864 | 22164368 | 0 | 145321 | 5292125 | 0 | 2026-11-19 | pi:reconstruct=01a1f61a-e7ff-7286-a21a-2bb804bfffcb |
| 650-decision-promotion | null | null | deepseek-v4-flash | 0 | 66533650 | 267 | 886843 | 167543 | 65479264 | 0 | 69214 | 1706985 | 0 | 2026-11-19 | pi:reconstruct=01a1f5a7-73b8-7286-a21a-2bae1c805c86 |
| 650-decision-promotion | null | null | mimo-v2.6-flash | 0 | 36714003 | 153 | 637258 | 252041 | 35824704 | 0 | 195419 | 2706708 | 0 | 2026-11-19 | pi:reconstruct=01a1f604-f149-7286-a21a-2bb3aeb58c55 |
| 646-docs-skills-reconciliation | null | null | deepseek-v4-flash | 0 | 91509440 | 341 | 1001825 | 204479 | 90303136 | 0 | 80006 | 2004212 | 0 | 2026-11-20 | pi:reconstruct=01a1f69f-94a4-7286-a21a-2bc95f2c32e6 |
| 646-docs-skills-reconciliation | null | null | mimo-v2.6-flash | 0 | 42665596 | 153 | 608618 | 223490 | 41833488 | 0 | 158496 | 2394578 | 0 | 2026-11-20 | pi:reconstruct=01a1f82a-262c-7286-a21a-2bd1342d558d |
| 651-doc-retention | null | null | deepseek-v4-flash | 0 | 87052921 | 349 | 1191400 | 196721 | 85664800 | 0 | 70450 | 2183149 | 0 | 2026-11-20 | pi:reconstruct=01a1f69f-ee69-7286-a21a-2bcaf8249002 |
| 651-doc-retention | null | null | mimo-v2.6-flash | 0 | 49033580 | 211 | 886507 | 221265 | 47925808 | 0 | 155717 | 3987901 | 0 | 2026-11-20 | pi:reconstruct=01a1f82a-c2bd-7286-a21a-2bd3c6b097d6 |
| 654-guard-layer | null | null | deepseek-v4-flash | 0 | 36111118 | 160 | 453530 | 146612 | 35510976 | 0 | 61880 | 1315654 | 0 | 2026-11-20 | pi:reconstruct=01a1f6a0-19b7-7286-a21a-2bcc2fdf84d0 |
| 654-guard-layer | null | null | mimo-v2.6-flash | 0 | 73788091 | 183 | 955902 | 590109 | 72242080 | 0 | 526448 | 5729983 | 0 | 2026-11-20 | pi:reconstruct=01a1f82a-f8cf-7286-a21a-2bd554f50233 |
| null | null | null | deepseek-v4-flash | 0 | 66339068 | 312 | 995559 | 162277 | 65181232 | 0 | 74004 | 2195059 | 0 | 2026-11-20 | pi:reconstruct=01a1f91b-6e8e-74c8-a90a-02e4316c0243 |
| 655-git-identity-guard | null | null | mimo-v2.6-flash | 0 | 10689560 | 68 | 461571 | 126085 | 10101904 | 0 | 96668 | 1401215 | 0 | 2026-11-20 | pi:reconstruct=01a1f940-76a3-74c8-a90a-02ea01906eb4 |
| 655-git-identity-guard | null | null | qwen3.6 | 0 | 2787041 | 43 | 734064 | 7281 | 2045696 | 0 | 0 | 316908 | 0 | 2026-11-20 | pi:reconstruct=01a1f9b0-6c6c-74c8-a90a-02ed618690c6 |
| null | null | null | deepseek-v4-flash | 0 | 242963936 | 669 | 1588322 | 310910 | 241064704 | 0 | 121262 | 3872768 | 0 | 2026-11-20 | pi:reconstruct=01a1f93b-901d-74c8-a90a-02e6bac214cf |
| null | null | null | mimo-v2.6-flash | 0 | 20601594 | 93 | 512218 | 182560 | 19906816 | 0 | 147093 | 1927858 | 0 | 2026-11-20 | pi:reconstruct=01a1f9cf-604f-74c8-a90a-02f18e6d6e28 |
| 646-docs-skills-reconciliation | null | null | glm5.3-flash | 0 | 12232517 | 117 | 1168055 | 109678 | 10954784 | 0 | 69072 | 2676088 | 0 | 2026-11-20 | pi:reconstruct=01a1fa33-e9a1-74c8-a90a-0301dd5315b1 |
| 600-config-default-materialization | null | null | deepseek-v4-flash | 0 | 63310615 | 285 | 669672 | 156655 | 62484288 | 0 | 65231 | 1792843 | 0 | 2026-11-21 | pi:reconstruct=01a1fbaf-0b4f-74c8-a90a-030e00929f08 |
| 600-config-default-materialization | null | null | mimo-v2.6-flash | 0 | 28942811 | 150 | 416478 | 160621 | 28365712 | 0 | 111025 | 6441349 | 0 | 2026-11-21 | pi:reconstruct=01a1fd34-dd09-74c8-a90a-03156b082570 |
| 600-config-default-materialization | null | null | glm5.3-flash | 0 | 3638895 | 49 | 508267 | 87060 | 3043568 | 0 | 69072 | 1386314 | 0 | 2026-11-21 | pi:reconstruct=01a1fdf1-429c-7521-b641-36cdfab6f13b |
| 668-rendered-facts-skill-counts | null | null | deepseek-v4-flash | 0 | 39228332 | 209 | 488672 | 132540 | 38607120 | 0 | 69788 | 1375327 | 0 | 2026-11-21 | pi:reconstruct=01a1fd3f-74f3-7521-b641-36b6ff8e8d80 |
| 668-rendered-facts-skill-counts | null | null | mimo-v2.6-flash | 0 | 9574675 | 75 | 406032 | 106627 | 9062016 | 0 | 82324 | 1136696 | 0 | 2026-11-21 | pi:reconstruct=01a1fde5-6bfb-7521-b641-36c459b4afd3 |
| null | null | null | deepseek-v4-flash | 0 | 729995 | 15 | 154157 | 6366 | 569472 | 0 | 3720 | 66244 | 0 | 2026-11-21 | pi:reconstruct=01a1ff9c-691c-738d-aa16-93e3d3138883 |
| null | null | null | deepseek-v4-flash | 0 | 30856861 | 171 | 532624 | 126381 | 30197856 | 0 | 73882 | 1297713 | 0 | 2026-11-21 | pi:reconstruct=01a1ff9d-110f-738d-aa16-93e4c7460124 |
| 675-journal-carrier-check | null | null | mimo-v2.6-flash | 0 | 27926425 | 142 | 894796 | 226045 | 26805584 | 0 | 178117 | 2781467 | 0 | 2026-11-21 | pi:reconstruct=01a1ffcf-e7d5-738d-aa16-93ece1f92f95 |
| null | null | null | deepseek-v4-flash | 0 | 37881870 | 236 | 928109 | 63553 | 36890208 | 0 | 0 | 1051755 | 0 | 2026-11-21 | pi:reconstruct=01a2007e-0409-738d-aa16-9416534df253 |
| null | null | null | mimo-v2.6-flash | 0 | 19337445 | 121 | 457882 | 163611 | 18715952 | 0 | 117989 | 1648908 | 0 | 2026-11-22 | pi:reconstruct=01a200ed-be58-738d-aa16-941a4bf3cc28 |
| null | null | null | deepseek-v4-flash | 0 | 869347 | 18 | 213384 | 3819 | 652144 | 0 | 1122 | 55960 | 0 | 2026-11-22 | pi:reconstruct=01a20295-9e28-738d-aa16-9434ece6c760 |
| null | null | null | deepseek-v4-flash | 0 | 34308708 | 237 | 869785 | 59515 | 33379408 | 0 | 0 | 994201 | 0 | 2026-11-21 | pi:reconstruct=01a2007e-556d-738d-aa16-94192664ca87 |
| null | null | null | mimo-v2.6-flash | 0 | 18999095 | 121 | 432087 | 128240 | 18438768 | 0 | 86258 | 4201709 | 0 | 2026-11-22 | pi:reconstruct=01a200ee-5a16-738d-aa16-941cbf37ec09 |
| 667-review-pack-preamble | null | null | deepseek-v4-flash | 0 | 77425904 | 378 | 1457211 | 165941 | 75802752 | 0 | 74799 | 1966260 | 0 | 2026-11-22 | pi:reconstruct=01a2030c-5c28-738d-aa16-94487d2575b9 |
| 667-review-pack-preamble | null | null | mimo-v2.6-flash | 0 | 13740894 | 81 | 920857 | 119045 | 12700992 | 0 | 95207 | 2180193 | 0 | 2026-11-22 | pi:reconstruct=01a203bb-c997-738d-aa16-945f4d1a1ba4 |
| 676-journal-errata-path | null | null | deepseek-v4-flash | 0 | 48259123 | 210 | 798238 | 146709 | 47314176 | 0 | 74279 | 1108563 | 0 | 2026-11-22 | pi:reconstruct=01a2030c-d049-738d-aa16-944b827cdc02 |
| 676-journal-errata-path | null | null | mimo-v2.6-flash | 0 | 22534502 | 117 | 664670 | 167960 | 21701872 | 0 | 123283 | 6687717 | 0 | 2026-11-22 | pi:reconstruct=01a20377-90d5-738d-aa16-9450bf007f67 |
| 684-ceremony-roadmap-upsert | null | null | deepseek-v4-flash | 0 | 25212284 | 177 | 982989 | 84175 | 24145120 | 0 | 35441 | 801147 | 0 | 2026-11-22 | pi:reconstruct=01a2030c-f4b2-738d-aa16-944d6a821fa7 |
| 684-ceremony-roadmap-upsert | null | null | deepseek-v4-flash | 0 | 7391612 | 74 | 556333 | 40159 | 6795120 | 0 | 24078 | 437274 | 0 | 2026-11-22 | pi:reconstruct=01a2037e-31df-738d-aa16-9455b81de24e |
| 684-ceremony-roadmap-upsert | null | null | mimo-v2.6-flash | 0 | 3882548 | 40 | 354218 | 46714 | 3481616 | 0 | 32885 | 790293 | 0 | 2026-11-22 | pi:reconstruct=01a20388-7a4b-738d-aa16-9459b879bb76 |
| 684-ceremony-roadmap-upsert | null | null | deepseek-v4-flash | 0 | 11869731 | 94 | 460023 | 72732 | 11336976 | 0 | 36835 | 406376 | 0 | 2026-11-22 | pi:reconstruct=01a2038b-8eda-738d-aa16-945b4fb327c4 |
| 684-ceremony-roadmap-upsert | null | null | mimo-v2.6-flash | 0 | 32828651 | 139 | 2252220 | 213583 | 30362848 | 0 | 158974 | 5078562 | 0 | 2026-11-22 | pi:reconstruct=01a20431-b6f6-738d-aa16-9461549f975c |
| null | null | null | deepseek-v4-flash | 0 | 29165531 | 149 | 436025 | 113554 | 28615952 | 0 | 62460 | 900429 | 0 | 2026-11-22 | pi:reconstruct=01a204cc-affe-738d-aa16-946f83f7af45 |
| null | null | null | mimo-v2.6-flash | 0 | 13673122 | 86 | 382403 | 115647 | 13175072 | 0 | 87930 | 1075742 | 0 | 2026-11-22 | pi:reconstruct=01a204f8-159d-738d-aa16-94766299fdd3 |
| null | null | null | deepseek-v4-flash | 0 | 45747390 | 238 | 455097 | 146917 | 45145376 | 0 | 66726 | 1328701 | 0 | 2026-11-22 | pi:reconstruct=01a2052c-f4df-738d-aa16-94812de3d368 |
| 690-telemetry-attr | null | null | mimo-v2.6-flash | 0 | 22149068 | 103 | 439172 | 183064 | 21526832 | 0 | 149503 | 4598942 | 0 | 2026-11-22 | pi:reconstruct=01a20561-7afa-70fb-82a0-a06ac78841fa |
| 696-runner-mapping | null | null | deepseek-v4-flash | 0 | 67294607 | 301 | 502016 | 161887 | 66630704 | 0 | 72019 | 1018020 | 0 | 2026-11-23 | pi:reconstruct=01a205c6-f3bf-7634-b761-20a3b92134d0 |
| 696-runner-mapping | null | null | mimo-v2.6-flash | 0 | 18314523 | 113 | 1274913 | 108282 | 16931328 | 0 | 75849 | 3455285 | 0 | 2026-11-23 | pi:reconstruct=01a207c3-22cf-7634-b761-20b5ea3c4acb |
| 603-self-documenting-cli | null | null | deepseek-v4-flash | 0 | 48114337 | 263 | 550208 | 85809 | 47478320 | 0 | 0 | 820708 | 0 | 2026-11-23 | pi:reconstruct=01a20842-5abd-7493-9282-ac3d2c610dd1 |
| null | null | null | mimo-v2.6-flash | 0 | 61451488 | 205 | 1399330 | 330750 | 59721408 | 0 | 259657 | 9001890 | 0 | 2026-11-23 | pi:reconstruct=01a20866-9967-7493-9282-ac4734d68ff0 |
| 693-worktree-prune-guard | null | null | deepseek-v4-flash | 0 | 23391428 | 207 | 472943 | 68389 | 22850096 | 0 | 0 | 633386 | 0 | 2026-11-23 | pi:reconstruct=01a20842-cd51-7493-9282-ac3e46b1213c |
| null | null | null | qwen3.6 | 0 | 0 | 1 | 0 | 0 | 0 | 0 | 0 | 2332 | 0 | 2026-11-23 | pi:reconstruct=01a20844-fbd0-7493-9282-ac41410edab4 |
| 693-worktree-prune-guard | null | null | mimo-v2.6-flash | 0 | 41619929 | 169 | 690350 | 304235 | 40625344 | 0 | 217031 | 5171858 | 0 | 2026-11-23 | pi:reconstruct=01a20867-5853-7493-9282-ac48e599d797 |
| 701-init-workspace-scaffold-v2 | null | null | deepseek-v4-flash | 0 | 42315911 | 279 | 722432 | 81159 | 41512320 | 0 | 0 | 1149279 | 0 | 2026-11-23 | pi:reconstruct=01a208fc-2998-7493-9282-ac5bbc545aa1 |
| 701-init-workspace-scaffold-v2 | null | null | mimo-v2.6-flash | 0 | 24180058 | 134 | 700001 | 150105 | 23329952 | 0 | 116700 | 3583116 | 0 | 2026-11-23 | pi:reconstruct=01a209db-075e-7493-9282-ac5ef11e8eb5 |
| 701-init-workspace-scaffold-v2 | null | null | glm5.3-flash | 0 | 19325782 | 205 | 1321906 | 103540 | 17900336 | 0 | 65748 | 2280718 | 0 | 2026-11-23 | pi:reconstruct=01a20a85-d52b-7493-9282-ac786e74dd46 |
| null | null | null | deepseek-v4-flash | 0 | 122158535 | 416 | 684386 | 213061 | 121261088 | 0 | 88686 | 1624022 | 0 | 2026-11-23 | pi:reconstruct=01a20a51-333c-7493-9282-ac693394fa13 |
| 702-ceremony-state-misreport | null | null | mimo-v2.6-flash | 0 | 17242768 | 110 | 516819 | 127277 | 16598672 | 0 | 86641 | 2715396 | 0 | 2026-11-23 | pi:reconstruct=01a20aa9-d3ca-7493-9282-ac7fb638481c |
| null | null | null | deepseek-v4-flash | 0 | 35907334 | 199 | 644683 | 134875 | 35127776 | 0 | 60473 | 1199703 | 0 | 2026-11-24 | pi:reconstruct=01a20b11-bb00-7493-9282-aca08484005d |
| null | null | null | glm5.3-flash | 0 | 6521531 | 63 | 944281 | 51666 | 5525584 | 0 | 30721 | 1219193 | 0 | 2026-11-24 | pi:reconstruct=01a20ca2-f59a-7493-9282-acad904f9ad3 |
| null | null | null | deepseek-v4-flash | 0 | 63673718 | 246 | 1422616 | 168126 | 62082976 | 0 | 81823 | 1330153 | 0 | 2026-11-24 | pi:reconstruct=01a20b12-6486-7493-9282-aca39fae0f7a |
| null | null | null | mimo-v2.6-flash | 0 | 0 | 1 | 0 | 0 | 0 | 0 | 0 | 5107 | 0 | 2026-11-24 | pi:reconstruct=01a20ca2-17bd-7493-9282-aca9aa77a046 |
| 704-prose-conditions-stall | null | null | glm5.3-flash | 0 | 6470130 | 65 | 792892 | 37622 | 5639616 | 0 | 21442 | 1087596 | 0 | 2026-11-24 | pi:reconstruct=01a20ca2-a247-7493-9282-acaac7ac151f |
| null | null | null | deepseek-v4-flash | 0 | 85384920 | 360 | 1473318 | 178274 | 83733328 | 0 | 72419 | 1946011 | 0 | 2026-11-24 | pi:reconstruct=01a20ce5-18c0-7493-9282-acbb7b12f61e |
| null | null | null | mimo-v2.6-flash | 0 | 15302920 | 103 | 421928 | 138992 | 14742000 | 0 | 107156 | 1772323 | 0 | 2026-11-24 | pi:reconstruct=01a20d2e-c104-7493-9282-acbd5d3dcf65 |
| null | null | null | deepseek-v4-flash | 0 | 110005441 | 357 | 553596 | 223893 | 109227952 | 0 | 103417 | 2027263 | 0 | 2026-11-24 | pi:reconstruct=01a20d89-cffb-7011-a8cb-067e12a31149 |
| null | null | null | mimo-v2.6-flash | 0 | 22329774 | 109 | 426782 | 162048 | 21740944 | 0 | 122482 | 1969620 | 0 | 2026-11-24 | pi:reconstruct=01a20df2-ef41-7011-a8cb-069077267fe7 |
| null | null | null | glm5.3-flash | 0 | 11028965 | 95 | 452379 | 57866 | 10518720 | 0 | 35655 | 1250811 | 0 | 2026-11-24 | pi:reconstruct=01a20e41-6395-7011-a8cb-069a5283eabf |
| null | null | null | deepseek-v4-flash | 0 | 57408805 | 271 | 471325 | 138312 | 56799168 | 0 | 52437 | 1462811 | 0 | 2026-11-24 | pi:reconstruct=01a20d8a-276a-7011-a8cb-06813217a1ef |
| null | null | null | mimo-v2.6-flash | 0 | 11218366 | 86 | 471198 | 81168 | 10666000 | 0 | 54125 | 1125944 | 0 | 2026-11-24 | pi:reconstruct=01a20ddc-ca3d-7011-a8cb-068dd40bf6e0 |
| null | null | null | glm5.3-flash | 0 | 1981587 | 31 | 373575 | 15788 | 1592224 | 0 | 7341 | 328690 | 0 | 2026-11-24 | pi:reconstruct=01a20e3a-2bdc-7011-a8cb-0699103a0d42 |
| null | null | null | deepseek-v4-flash | 0 | 46183039 | 204 | 2036004 | 150027 | 43997008 | 0 | 88512 | 1154895 | 0 | 2026-11-24 | pi:reconstruct=01a20eaf-8b2b-7011-a8cb-06b92e85bf30 |
| null | null | null | mimo-v2.6-flash | 0 | 10911261 | 69 | 644752 | 120749 | 10145760 | 0 | 91190 | 1282842 | 0 | 2026-11-25 | pi:reconstruct=01a2102f-f2ce-7011-a8cb-06cf82e64821 |
| null | null | null | glm5.3-flash | 0 | 9775075 | 91 | 682320 | 41907 | 9050848 | 0 | 16336 | 815151 | 0 | 2026-11-24 | pi:reconstruct=01a20fdd-ada0-7011-a8cb-06c0fc258067 |
| null | null | null | qwen3.6 | 0 | 7890942 | 90 | 1062587 | 22963 | 6805392 | 0 | 8545 | 680730 | 0 | 2026-11-24 | pi:reconstruct=01a20fec-6de8-7011-a8cb-06c791187d41 |
| null | null | null | qwen3.6 | 0 | 2942575 | 49 | 206774 | 8521 | 2727280 | 0 | 366 | 335106 | 0 | 2026-11-25 | pi:reconstruct=01a2102e-63ae-7011-a8cb-06c8b8ac8e1d |
| null | null | null | qwen3.6 | 0 | 2234301 | 40 | 234582 | 6423 | 1993296 | 0 | 0 | 259373 | 0 | 2026-11-25 | pi:reconstruct=01a2102f-0312-7011-a8cb-06cb105d05c1 |
| null | null | null | glm5.3-flash | 0 | 15915574 | 108 | 1221293 | 50681 | 14643600 | 0 | 27196 | 1554749 | 0 | 2026-11-25 | pi:reconstruct=01a2102f-9c42-7011-a8cb-06cd07057cff |
| null | null | null | glm5.3-flash | 0 | 5743427 | 67 | 357309 | 28550 | 5357568 | 0 | 21149 | 772097 | 0 | 2026-11-25 | pi:reconstruct=01a21035-091f-7011-a8cb-06d0b5ac3e14 |
| null | null | null | glm5.3-flash | 0 | 889200 | 17 | 227681 | 5775 | 655744 | 0 | 3619 | 208370 | 0 | 2026-11-25 | pi:reconstruct=01a21035-0cf1-7011-a8cb-06d3c0d4c138 |
| null | null | null | glm5.3-flash | 0 | 1561550 | 29 | 133096 | 14054 | 1414400 | 0 | 9184 | 324699 | 0 | 2026-11-25 | pi:reconstruct=01a21035-10bf-7011-a8cb-06d532fb486b |
| null | null | null | glm5.3-flash | 0 | 292525 | 7 | 56410 | 3411 | 232704 | 0 | 2243 | 59475 | 0 | 2026-11-25 | pi:reconstruct=01a21035-14c7-7011-a8cb-06d7661f9dad |
| null | null | null | glm5.3-flash | 0 | 129277 | 3 | 54135 | 3462 | 71680 | 0 | 2610 | 47565 | 0 | 2026-11-25 | pi:reconstruct=01a2103d-7988-7011-a8cb-06d945297558 |
| null | null | null | glm5.3-flash | 0 | 135811 | 3 | 51134 | 7621 | 77056 | 0 | 5939 | 84118 | 0 | 2026-11-25 | pi:reconstruct=01a21043-de38-7011-a8cb-06da7081c235 |
| null | null | null | glm5.3-flash | 0 | 149827 | 4 | 6661 | 2110 | 141056 | 0 | 1417 | 34282 | 0 | 2026-11-25 | pi:reconstruct=01a21047-0a42-7011-a8cb-06dd6ff9b74c |
| null | null | null | qwen3.6 | 0 | 2489147 | 35 | 296967 | 7108 | 2185072 | 0 | 928 | 205320 | 0 | 2026-11-25 | pi:reconstruct=01a2144f-fc75-708b-a681-cd86fec75cf5 |
| null | null | null | deepseek-v4-flash | 0 | 21709589 | 122 | 1373416 | 64221 | 20271952 | 0 | 27007 | 1349460 | 0 | 2026-11-25 | pi:reconstruct=01a21451-83a2-708b-a681-cd892785bce8 |
| null | null | null | glm5.3-flash | 0 | 303096 | 7 | 46994 | 1894 | 254208 | 0 | 1431 | 35428 | 0 | 2026-11-25 | pi:reconstruct=01a21456-c816-708b-a681-cd8b613636b6 |
| null | null | null | glm5.3-flash | 0 | 512561 | 11 | 53077 | 2524 | 456960 | 0 | 1768 | 50703 | 0 | 2026-11-25 | pi:reconstruct=01a21456-c817-708b-a681-cd8d2e5a4db3 |
| null | null | null | glm5.3-flash | 0 | 72821 | 2 | 35935 | 1046 | 35840 | 0 | 937 | 15586 | 0 | 2026-11-25 | pi:reconstruct=01a21456-c93c-708b-a681-cd8f1f386732 |
| null | null | null | glm5.3-flash | 0 | 1540022 | 22 | 84399 | 14343 | 1441280 | 0 | 12341 | 202910 | 0 | 2026-11-25 | pi:reconstruct=01a21456-c9a3-708b-a681-cd90c2771eea |
| null | null | null | glm5.3-flash | 0 | 326549 | 9 | 51736 | 1021 | 273792 | 0 | 174 | 36848 | 0 | 2026-11-25 | pi:reconstruct=01a21459-a63d-708b-a681-cd9283bea08c |
| 719-nan-default-embed | null | null | glm5.3-flash | 0 | 5997062 | 66 | 652664 | 35950 | 5308448 | 0 | 20141 | 741124 | 0 | 2026-11-26 | pi:reconstruct=01a2184c-d576-708b-a681-cd98a56b6469 |
| null | null | null | glm5.3-flash | 0 | 4413685 | 46 | 382561 | 30228 | 4000896 | 0 | 25298 | 635728 | 0 | 2026-11-26 | pi:reconstruct=01a21850-13fb-708b-a681-cd9f8a90ea48 |
| null | null | null | glm5.3-flash | 0 | 4592471 | 55 | 373502 | 23769 | 4195200 | 0 | 14502 | 583418 | 0 | 2026-11-26 | pi:reconstruct=01a21850-1420-708b-a681-cda0c5ccbd9e |
| null | null | null | glm5.3-flash | 0 | 375951 | 8 | 97840 | 4319 | 273792 | 0 | 3190 | 77759 | 0 | 2026-11-26 | pi:reconstruct=01a21850-1467-708b-a681-cda3637ab011 |
| null | null | null | glm5.3-flash | 0 | 493124 | 12 | 65404 | 3784 | 423936 | 0 | 2567 | 80592 | 0 | 2026-11-26 | pi:reconstruct=01a21850-1704-708b-a681-cda5b502fab0 |
| null | null | null | glm5.3-flash | 0 | 234039 | 4 | 82648 | 18911 | 132480 | 0 | 17060 | 441976 | 0 | 2026-11-26 | pi:reconstruct=01a2185c-0d72-708b-a681-cda6fa21cd99 |
| null | null | null | glm5.3-flash | 0 | 311046 | 6 | 77635 | 3779 | 229632 | 0 | 2096 | 99801 | 0 | 2026-11-26 | pi:reconstruct=01a21863-1be4-708b-a681-cda81a8b3df1 |
| null | null | null | mimo-v2.6-flash | 0 | 2798787 | 31 | 340543 | 32596 | 2425648 | 0 | 0 | 994659 | 0 | 2026-11-26 | pi:reconstruct=01a2187f-8999-708b-a681-cdad8b2558c8 |
| null | null | null | deepseek-v4-flash | 0 | 62358305 | 246 | 809346 | 156975 | 61391984 | 0 | 64486 | 2304188 | 0 | 2026-11-25 | pi:reconstruct=01a2126a-0697-7011-a8cb-06f4830bb8d5 |
| null | null | null | mimo-v2.6-flash | 0 | 78616045 | 268 | 1428294 | 302647 | 76885104 | 0 | 197521 | 4728336 | 0 | 2026-11-25 | pi:reconstruct=01a213bd-24cf-708b-a681-cd801e702cf6 |
| null | null | null | mimo-v2.6-flash | 0 | 5517620 | 48 | 313296 | 72548 | 5131776 | 0 | 31835 | 1473309 | 0 | 2026-11-26 | pi:reconstruct=01a2187f-c04b-708b-a681-cdaec3c39c70 |
| 729-workflow-doctor-hermetic-battery | null | null | mimo-v2.6-flash | 0 | 7323830 | 54 | 179932 | 99674 | 7044224 | 0 | 81462 | 1043548 | 0 | 2026-11-26 | pi:reconstruct=01a218a7-e33d-708b-a681-cdc9114ac0ba |
| null | null | null | mimo-v2.6-flash | 0 | 27527535 | 142 | 619948 | 146483 | 26761104 | 0 | 74480 | 2507994 | 0 | 2026-11-26 | pi:reconstruct=01a21902-e0d9-708b-a681-cdd03d78d46a |
| null | null | null | deepseek-v4-flash | 0 | 23918132 | 201 | 966770 | 93154 | 22858208 | 0 | 50613 | 749049 | 0 | 2026-11-26 | pi:reconstruct=01a2188c-d48e-708b-a681-cdb5e68129ca |
| 729-workflow-doctor-hermetic-battery | null | null | glm5.3-flash | 0 | 12463557 | 123 | 1465974 | 71631 | 10925952 | 0 | 48530 | 1433244 | 0 | 2026-11-26 | pi:reconstruct=01a21903-4238-708b-a681-cdd2951bc1b5 |
| 729-workflow-doctor-hermetic-battery | null | null | deepseek-v4-flash | 0 | 3154731 | 47 | 181848 | 18771 | 2954112 | 0 | 7764 | 108990 | 0 | 2026-11-26 | pi:reconstruct=01a2198c-2017-708b-a681-cdfd5a2ed078 |
| null | null | null | deepseek-v4-flash | 0 | 58811096 | 253 | 560270 | 144522 | 58106304 | 0 | 56879 | 1142956 | 0 | 2026-11-26 | pi:reconstruct=01a218a5-9756-708b-a681-cdc5d0114b18 |
| null | null | null | glm5.3-flash | 0 | 54016712 | 317 | 2901359 | 141577 | 50973776 | 0 | 71500 | 3331930 | 0 | 2026-11-26 | pi:reconstruct=01a21900-a112-708b-a681-cdcdf0b41ec4 |
| null | null | null | deepseek-v4-flash | 0 | 50509650 | 294 | 2103243 | 109111 | 48297296 | 0 | 31775 | 1788817 | 0 | 2026-11-26 | pi:reconstruct=01a21954-ed88-708b-a681-cdd742a946c3 |
| null | null | null | glm5.3-flash | 0 | 2314760 | 30 | 239552 | 29256 | 2045952 | 0 | 20555 | 359115 | 0 | 2026-11-26 | pi:reconstruct=01a21957-9239-708b-a681-cddb5d2c4885 |
| null | null | null | glm5.3-flash | 0 | 2873282 | 37 | 256493 | 27093 | 2589696 | 0 | 22924 | 372139 | 0 | 2026-11-26 | pi:reconstruct=01a21957-92f7-708b-a681-cddc41c4e909 |
| null | null | null | glm5.3-flash | 0 | 1189393 | 21 | 136307 | 11678 | 1041408 | 0 | 7456 | 137765 | 0 | 2026-11-26 | pi:reconstruct=01a21957-ca83-708b-a681-cddf4495635f |
| null | null | null | glm5.3-flash | 0 | 1835750 | 40 | 222952 | 9214 | 1603584 | 0 | 3850 | 124159 | 0 | 2026-11-26 | pi:reconstruct=01a21957-ca84-708b-a681-cde0a48d233e |
| null | null | null | glm5.3-flash | 0 | 1215452 | 21 | 126299 | 10881 | 1078272 | 0 | 7934 | 129485 | 0 | 2026-11-26 | pi:reconstruct=01a21957-f42c-708b-a681-cde37b400931 |
| null | null | null | glm5.3-flash | 0 | 249659 | 6 | 39708 | 7199 | 202752 | 0 | 5270 | 78079 | 0 | 2026-11-26 | pi:reconstruct=01a21962-a5f2-708b-a681-cde50403c4dc |
| null | null | null | glm5.3-flash | 0 | 269888 | 6 | 81165 | 3251 | 185472 | 0 | 2584 | 38080 | 0 | 2026-11-26 | pi:reconstruct=01a21962-c1cf-708b-a681-cde60f9453df |
| null | null | null | deepseek-v4-flash | 0 | 14481099 | 122 | 193347 | 51080 | 14236672 | 0 | 23145 | 300555 | 0 | 2026-11-26 | pi:reconstruct=01a219aa-9016-708b-a681-ce06a4fc7bbd |
| null | null | null | deepseek-v4-flash | 0 | 81120204 | 353 | 728019 | 186761 | 80205424 | 0 | 89240 | 1290339 | 0 | 2026-11-26 | pi:reconstruct=01a218a5-f193-708b-a681-cdc78665497b |
| 728-gate-receipt-producer | null | null | mimo-v2.6-flash | 0 | 26938164 | 154 | 816692 | 157184 | 25964288 | 0 | 93301 | 2278080 | 0 | 2026-11-26 | pi:reconstruct=01a21901-bcf9-708b-a681-cdce5226f70c |
| 728-gate-receipt-producer | null | null | deepseek-v4-flash | 0 | 14707930 | 125 | 900591 | 66523 | 13740816 | 0 | 36650 | 764836 | 0 | 2026-11-26 | pi:reconstruct=01a21976-cb2c-708b-a681-cdf1c2718057 |
| null | null | null | qwen3.6 | 0 | 0 | 1 | 0 | 0 | 0 | 0 | 0 | 2606 | 0 | 2026-11-26 | pi:reconstruct=01a21996-03cb-708b-a681-ce03801d091e |
| null | null | null | deepseek-v4-flash | 0 | 50034179 | 249 | 357976 | 140459 | 49535744 | 0 | 91940 | 806562 | 0 | 2026-11-26 | pi:reconstruct=01a21996-71a1-708b-a681-ce05aa604f17 |
| 728-gate-receipt-producer | null | null | glm5.3-flash | 0 | 12449066 | 110 | 789514 | 56608 | 11602944 | 0 | 33238 | 683549 | 0 | 2026-11-26 | pi:reconstruct=01a21a10-4545-708b-a681-ce0fface0c4b |
| null | null | null | deepseek-v4-flash | 0 | 70282865 | 295 | 375494 | 171563 | 69735808 | 0 | 74619 | 1220311 | 0 | 2026-11-26 | pi:reconstruct=01a218c3-6093-708b-a681-cdcaf867d282 |
| 716-batch-scheduler-surface-vocab | null | null | glm5.3-flash | 0 | 1858890 | 31 | 323866 | 15920 | 1519104 | 0 | 8030 | 272546 | 0 | 2026-11-26 | pi:reconstruct=01a2194a-0375-708b-a681-cdd5ddcd4ece |
| 716-batch-scheduler-surface-vocab | null | null | glm5.3-flash | 0 | 10729089 | 104 | 762496 | 59393 | 9907200 | 0 | 34145 | 691358 | 0 | 2026-11-26 | pi:reconstruct=01a21955-4337-708b-a681-cdd8806461c8 |
| null | null | null | deepseek-v4-flash | 0 | 48665708 | 227 | 819623 | 171973 | 47674112 | 0 | 90645 | 912846 | 0 | 2026-11-27 | pi:reconstruct=01a21a65-aeb5-75d3-bb4c-b3128df59214 |
| null | null | null | mimo-v2.6-flash | 0 | 34988456 | 151 | 553955 | 233285 | 34201216 | 0 | 168804 | 2763754 | 0 | 2026-11-27 | pi:reconstruct=01a21c7b-9efe-75d3-bb4c-b31a0fc3611f |
| null | null | null | deepseek-v4-flash | 0 | 38730124 | 166 | 1273013 | 103271 | 37353840 | 0 | 53930 | 1582664 | 0 | 2026-11-27 | pi:reconstruct=01a21d30-897d-75d3-bb4c-b33f7f9ebe6e |
| null | null | null | glm5.3-flash | 0 | 2216115 | 31 | 208720 | 16739 | 1990656 | 0 | 14179 | 349461 | 0 | 2026-11-27 | pi:reconstruct=01a21d33-30c9-75d3-bb4c-b341abac00e0 |
| null | null | null | glm5.3-flash | 0 | 571060 | 11 | 87959 | 13085 | 470016 | 0 | 11009 | 239408 | 0 | 2026-11-27 | pi:reconstruct=01a21d33-3160-75d3-bb4c-b34255f074ec |
| null | null | null | glm5.3-flash | 0 | 500953 | 12 | 74785 | 2232 | 423936 | 0 | 535 | 57633 | 0 | 2026-11-27 | pi:reconstruct=01a21d33-3161-75d3-bb4c-b3446e72e528 |
| null | null | null | glm5.3-flash | 0 | 946387 | 16 | 114249 | 11914 | 820224 | 0 | 9537 | 235561 | 0 | 2026-11-27 | pi:reconstruct=01a21d33-320a-75d3-bb4c-b3475c81405d |
| null | null | null | deepseek-v4-flash | 0 | 51179335 | 232 | 726406 | 141761 | 50311168 | 0 | 76981 | 807510 | 0 | 2026-11-27 | pi:reconstruct=01a21a66-0a6c-75d3-bb4c-b31582bd9115 |
| 722-relay-seam-inline | null | null | mimo-v2.6-flash | 0 | 11179566 | 87 | 354169 | 72629 | 10752768 | 0 | 47994 | 1198447 | 0 | 2026-11-27 | pi:reconstruct=01a21c7c-5b8e-75d3-bb4c-b31d2eaed0f0 |
| 722-relay-seam-inline | null | null | qwen3.6 | 0 | 18326329 | 222 | 948063 | 23386 | 17354880 | 0 | 0 | 588606 | 0 | 2026-11-27 | pi:reconstruct=01a21d21-fe3d-75d3-bb4c-b33a031da029 |
| null | null | null | deepseek-v4-flash | 0 | 96025833 | 315 | 1252443 | 168078 | 94605312 | 0 | 81316 | 2029992 | 0 | 2026-11-27 | pi:reconstruct=01a21d33-8f1e-75d3-bb4c-b349febe2c6c |
| 722-relay-seam-inline | null | null | glm5.3-flash | 0 | 1258264 | 19 | 147791 | 13769 | 1096704 | 0 | 10792 | 251152 | 0 | 2026-11-27 | pi:reconstruct=01a21d38-8a6f-75d3-bb4c-b34bb3e913f7 |
| 722-relay-seam-inline | null | null | glm5.3-flash | 0 | 572311 | 12 | 104155 | 7356 | 460800 | 0 | 4867 | 131652 | 0 | 2026-11-27 | pi:reconstruct=01a21d38-8bd8-75d3-bb4c-b34cc931e0a1 |
| 722-relay-seam-inline | null | null | glm5.3-flash | 0 | 1002330 | 18 | 100508 | 7870 | 893952 | 0 | 4712 | 149836 | 0 | 2026-11-27 | pi:reconstruct=01a21d38-8ec3-75d3-bb4c-b34fc3cf3aa4 |
| null | null | null | glm5.3-flash | 0 | 532468 | 9 | 85383 | 4717 | 442368 | 0 | 3588 | 106043 | 0 | 2026-11-27 | pi:reconstruct=01a21d38-8ec4-75d3-bb4c-b350cfa31701 |
| 722-relay-seam-inline | null | null | glm5.3-flash | 0 | 561812 | 11 | 86703 | 14309 | 460800 | 0 | 12355 | 233553 | 0 | 2026-11-27 | pi:reconstruct=01a21d38-9184-75d3-bb4c-b352b571ecab |
| 722-relay-seam-inline | null | null | glm5.3-flash | 0 | 240855 | 5 | 35157 | 12162 | 193536 | 0 | 9173 | 303445 | 0 | 2026-11-27 | pi:reconstruct=01a21d3f-c88f-75d3-bb4c-b354614e17a0 |
| null | null | null | deepseek-v4-flash | 0 | 70728516 | 280 | 965427 | 163649 | 69599440 | 0 | 78592 | 1034989 | 0 | 2026-11-27 | pi:reconstruct=01a21a66-5811-75d3-bb4c-b317ca6953f9 |
| null | null | null | mimo-v2.6-flash | 0 | 25549461 | 130 | 435131 | 163962 | 24950368 | 0 | 114403 | 1871091 | 0 | 2026-11-27 | pi:reconstruct=01a21c7e-f2bc-75d3-bb4c-b322f9164beb |
| null | null | null | deepseek-v4-flash | 0 | 42414186 | 221 | 1072656 | 81402 | 41260128 | 0 | 28974 | 1477888 | 0 | 2026-11-27 | pi:reconstruct=01a21d6d-a81f-75d3-bb4c-b356b2acc9a4 |
| null | null | null | glm5.3-flash | 0 | 856395 | 11 | 113074 | 6041 | 737280 | 0 | 4548 | 133725 | 0 | 2026-11-27 | pi:reconstruct=01a21d73-0eb9-75d3-bb4c-b35d33691a5b |
| null | null | null | glm5.3-flash | 0 | 2071813 | 26 | 216673 | 11940 | 1843200 | 0 | 7528 | 233724 | 0 | 2026-11-27 | pi:reconstruct=01a21d73-0ee6-75d3-bb4c-b35e7438acdb |
| null | null | null | glm5.3-flash | 0 | 1228816 | 15 | 119202 | 12910 | 1096704 | 0 | 8077 | 273157 | 0 | 2026-11-27 | pi:reconstruct=01a21d73-10ef-75d3-bb4c-b361e023b29a |
| null | null | null | glm5.3-flash | 0 | 489748 | 7 | 80051 | 4193 | 405504 | 0 | 3167 | 83220 | 0 | 2026-11-27 | pi:reconstruct=01a21d73-15fb-75d3-bb4c-b362f7ce65e6 |
| null | null | null | glm5.3-flash | 0 | 263753 | 6 | 46798 | 4987 | 211968 | 0 | 3286 | 91350 | 0 | 2026-11-27 | pi:reconstruct=01a21d79-7286-75d3-bb4c-b367dcab0417 |
| null | null | null | deepseek-v4-flash | 0 | 62963441 | 259 | 1083039 | 169298 | 61711104 | 0 | 75393 | 1015370 | 0 | 2026-11-27 | pi:reconstruct=01a21e33-fa81-75d3-bb4c-b388099388ac |
| 717-audit-single-repo-leaks | null | null | mimo-v2.6-flash | 0 | 21612886 | 104 | 310707 | 150307 | 21151872 | 0 | 118869 | 1711874 | 0 | 2026-11-27 | pi:reconstruct=01a21e9b-0c97-75d3-bb4c-b39ab8e0f8db |
| 717-audit-single-repo-leaks | null | null | deepseek-v4-flash | 0 | 32224097 | 209 | 1512966 | 101931 | 30609200 | 0 | 45813 | 1931669 | 0 | 2026-11-27 | pi:reconstruct=01a21ed8-964a-75d3-bb4c-b39c423b707a |
| 717-audit-single-repo-leaks | null | null | glm5.3-flash | 0 | 4340096 | 44 | 341656 | 26344 | 3972096 | 0 | 19944 | 784333 | 0 | 2026-11-27 | pi:reconstruct=01a21eda-c73f-75d3-bb4c-b39e0bcf1b96 |
| 717-audit-single-repo-leaks | null | null | glm5.3-flash | 0 | 781293 | 13 | 90928 | 8381 | 681984 | 0 | 5470 | 279860 | 0 | 2026-11-27 | pi:reconstruct=01a21eda-c745-75d3-bb4c-b3a178c9ecec |
| null | null | null | glm5.3-flash | 0 | 746193 | 14 | 95297 | 5776 | 645120 | 0 | 3298 | 163321 | 0 | 2026-11-27 | pi:reconstruct=01a21eda-c87e-75d3-bb4c-b3a37a45629e |
| 717-audit-single-repo-leaks | null | null | glm5.3-flash | 0 | 776707 | 15 | 87039 | 7684 | 681984 | 0 | 5523 | 264339 | 0 | 2026-11-27 | pi:reconstruct=01a21eda-c88e-75d3-bb4c-b3a4b3627cd8 |
| 694-pi-delta-migration | null | null | deepseek-v4-flash | 0 | 48230212 | 259 | 1379668 | 143744 | 46706800 | 0 | 60465 | 1009846 | 0 | 2026-11-27 | pi:reconstruct=01a21f0c-bf07-75d3-bb4c-b3aad617a1bc |
| 694-pi-delta-migration | null | null | mimo-v2.6-flash | 0 | 19912420 | 122 | 313611 | 128857 | 19469952 | 0 | 90784 | 1370775 | 0 | 2026-11-28 | pi:reconstruct=01a21f96-4ba3-75d3-bb4c-b3b08493750b |
| 694-pi-delta-migration | null | null | deepseek-v4-flash | 0 | 26227882 | 216 | 1194899 | 56423 | 24976560 | 0 | 16556 | 1451327 | 0 | 2026-11-28 | pi:reconstruct=01a22153-fe36-7372-b392-5d83c89024c0 |
| 694-pi-delta-migration | null | null | glm5.3-flash | 0 | 1865350 | 29 | 210469 | 23649 | 1631232 | 0 | 20511 | 616158 | 0 | 2026-11-28 | pi:reconstruct=01a2215a-61fb-7372-b392-5d9651a2d3d9 |
| 694-pi-delta-migration | null | null | glm5.3-flash | 0 | 1693595 | 36 | 181779 | 9608 | 1502208 | 0 | 5998 | 199757 | 0 | 2026-11-28 | pi:reconstruct=01a2215a-6417-7372-b392-5d9946d4eda6 |
| 694-pi-delta-migration | null | null | glm5.3-flash | 0 | 783065 | 23 | 132201 | 5744 | 645120 | 0 | 4233 | 223670 | 0 | 2026-11-28 | pi:reconstruct=01a2215a-6724-7372-b392-5d9b16098e27 |
| 694-pi-delta-migration | null | null | glm5.3-flash | 0 | 1293760 | 32 | 158933 | 10475 | 1124352 | 0 | 7482 | 240162 | 0 | 2026-11-28 | pi:reconstruct=01a2215a-6726-7372-b392-5d9d005b3fd4 |
| 694-pi-delta-migration | null | null | glm5.3-flash | 0 | 2630315 | 41 | 233196 | 19391 | 2377728 | 0 | 15159 | 506129 | 0 | 2026-11-28 | pi:reconstruct=01a2215c-5eb8-7372-b392-5d9e65f8eef6 |
| null | null | null | glm5.3-flash | 0 | 122997 | 3 | 26756 | 4081 | 92160 | 0 | 2637 | 79326 | 0 | 2026-11-28 | pi:reconstruct=01a22165-99df-7372-b392-5da2c3e2a53b |
| 694-pi-delta-migration | null | null | deepseek-v4-flash | 0 | 10497250 | 126 | 560141 | 30741 | 9906368 | 0 | 0 | 276071 | 0 | 2026-11-28 | pi:reconstruct=01a221e7-9f6e-7372-b392-5db3da633f5d |
| null | null | null | deepseek-v4-flash | 0 | 71728355 | 310 | 1083922 | 159713 | 70484720 | 0 | 57555 | 1102117 | 0 | 2026-11-27 | pi:reconstruct=01a21f0f-d469-75d3-bb4c-b3ace4800658 |
| null | null | null | mimo-v2.6-flash | 0 | 28355802 | 132 | 502850 | 184344 | 27668608 | 0 | 133136 | 1805242 | 0 | 2026-11-28 | pi:reconstruct=01a21f83-fa45-75d3-bb4c-b3ae786b6c2d |
| null | null | null | glm5.3-flash | 0 | 10061676 | 91 | 1483948 | 41968 | 8535760 | 0 | 16699 | 1120876 | 0 | 2026-11-28 | pi:reconstruct=01a22154-4f7a-7372-b392-5d86d4fa82f3 |
| null | null | null | glm5.3-flash | 0 | 3009654 | 47 | 249567 | 22935 | 2737152 | 0 | 19042 | 599189 | 0 | 2026-11-28 | pi:reconstruct=01a2215a-4c19-7372-b392-5d8dec39ac05 |
| null | null | null | glm5.3-flash | 0 | 583751 | 16 | 71863 | 5008 | 506880 | 0 | 3258 | 144221 | 0 | 2026-11-28 | pi:reconstruct=01a2215a-4c1b-7372-b392-5d8fb4862f87 |
| null | null | null | glm5.3-flash | 0 | 347166 | 7 | 53752 | 7718 | 285696 | 0 | 6107 | 186050 | 0 | 2026-11-28 | pi:reconstruct=01a2215a-4c1c-7372-b392-5d90271a0cfa |
| null | null | null | glm5.3-flash | 0 | 457947 | 16 | 93985 | 4538 | 359424 | 0 | 3088 | 169856 | 0 | 2026-11-28 | pi:reconstruct=01a2215a-4f79-7372-b392-5d931c0d08f2 |
| null | null | null | glm5.3-flash | 0 | 2241946 | 38 | 199506 | 14920 | 2027520 | 0 | 10175 | 491948 | 0 | 2026-11-28 | pi:reconstruct=01a2215a-4f7a-7372-b392-5d944b863fc7 |
| null | null | null | glm5.3-flash | 0 | 191874 | 4 | 33869 | 10549 | 147456 | 0 | 9238 | 225658 | 0 | 2026-11-28 | pi:reconstruct=01a22169-6961-7372-b392-5da514674cb1 |
| null | null | null | glm5.3-flash | 0 | 75105 | 2 | 18279 | 1530 | 55296 | 0 | 1001 | 28647 | 0 | 2026-11-28 | pi:reconstruct=01a22170-2c4b-7372-b392-5da7b604f99c |
| null | null | null | glm5.3-flash | 0 | 10140053 | 97 | 1037048 | 25085 | 9077920 | 0 | 11523 | 835247 | 0 | 2026-11-28 | pi:reconstruct=01a22193-69c5-7372-b392-5da881e4556e |
| null | null | null | glm5.3-flash | 0 | 44881519 | 299 | 1887243 | 133300 | 42860976 | 0 | 61023 | 2981794 | 0 | 2026-11-28 | pi:reconstruct=01a22218-ff1d-7372-b392-5db8ae93d93a |
| 753-review-on-slices | null | null | glm5.3-flash | 0 | 6135756 | 73 | 677833 | 20755 | 5437168 | 0 | 8933 | 598588 | 0 | 2026-11-30 | pi:reconstruct=01a22a02-149a-7755-ad77-4e08ec6fdf37 |
| 753-review-on-slices | null | null | glm5.3-flash | 0 | 6183035 | 63 | 500927 | 45628 | 5636480 | 0 | 26344 | 744304 | 0 | 2026-11-30 | pi:reconstruct=01a22a0f-9bb7-7755-ad77-4e0bc9ffbd6c |
| 753-review-on-slices | null | null | glm5.3-flash | 0 | 14427810 | 122 | 832581 | 63517 | 13531712 | 0 | 34926 | 1533521 | 0 | 2026-11-30 | pi:reconstruct=01a22a19-edc1-7755-ad77-4e0db1d249fe |
| 753-review-on-slices | null | null | glm5.3-flash | 0 | 53181003 | 392 | 1684687 | 71516 | 51424800 | 0 | 27678 | 2055308 | 0 | 2026-11-30 | pi:reconstruct=01a22a2f-3a81-7755-ad77-4e109599650b |
| null | null | null | qwen3.6 | 0 | 5836832 | 73 | 467350 | 18666 | 5350816 | 0 | 4271 | 479599 | 0 | 2026-11-30 | pi:reconstruct=01a22bf3-933e-7755-ad77-4e13a7c92eab |
| 753-review-on-slices | null | null | glm5.3-flash | 0 | 13120187 | 106 | 936225 | 35274 | 12148688 | 0 | 15885 | 744027 | 0 | 2026-11-30 | pi:reconstruct=01a22bf6-b838-7755-ad77-4e153d756ec2 |
| null | null | null | glm5.3-flash | 0 | 8906463 | 100 | 1122160 | 30495 | 7753808 | 0 | 12224 | 747938 | 0 | 2026-11-30 | pi:reconstruct=01a22c00-5213-7755-ad77-4e17858ba7c1 |
| 753-review-on-slices | null | null | glm5.3-flash | 0 | 2576658 | 32 | 504306 | 15504 | 2056848 | 0 | 6184 | 324226 | 0 | 2026-11-30 | pi:reconstruct=01a22c17-fca5-7755-ad77-4e18aa7f33a1 |
| null | null | null | deepseek-v4-flash | 0 | 27290877 | 229 | 541280 | 66461 | 26683136 | 0 | 0 | 530411 | 0 | 2026-11-28 | pi:reconstruct=01a222af-a5d0-7793-9188-51943da7fc66 |
| null | null | null | mimo-v2.6-flash | 0 | 19045282 | 100 | 468321 | 178497 | 18398464 | 0 | 149123 | 2411875 | 0 | 2026-11-28 | pi:reconstruct=01a22347-e014-7793-9188-519e42caedf4 |
| null | null | null | deepseek-v4-flash | 0 | 18742002 | 153 | 851493 | 49357 | 17841152 | 0 | 16753 | 693574 | 0 | 2026-11-28 | pi:reconstruct=01a22387-6117-7793-9188-51b497982414 |
| null | null | null | glm5.3-flash | 0 | 589671 | 16 | 68786 | 4789 | 516096 | 0 | 3004 | 96581 | 0 | 2026-11-28 | pi:reconstruct=01a22388-96a3-7793-9188-51b9682fecd6 |
| null | null | null | glm5.3-flash | 0 | 712354 | 18 | 121550 | 10196 | 580608 | 0 | 8532 | 161804 | 0 | 2026-11-28 | pi:reconstruct=01a22388-96a5-7793-9188-51ba46a79562 |
| null | null | null | glm5.3-flash | 0 | 1609301 | 33 | 163086 | 17735 | 1428480 | 0 | 13138 | 258343 | 0 | 2026-11-28 | pi:reconstruct=01a22388-9765-7793-9188-51bda947c7ee |
| null | null | null | glm5.3-flash | 0 | 446615 | 15 | 55415 | 4128 | 387072 | 0 | 3009 | 92208 | 0 | 2026-11-28 | pi:reconstruct=01a22388-9766-7793-9188-51bf6938022a |
| null | null | null | glm5.3-flash | 0 | 121229 | 3 | 25787 | 3282 | 92160 | 0 | 2346 | 67175 | 0 | 2026-11-28 | pi:reconstruct=01a2238f-475b-7793-9188-51cb3aaf3798 |
| null | null | null | glm5.3-flash | 0 | 112313 | 3 | 19348 | 805 | 92160 | 0 | 514 | 10700 | 0 | 2026-11-28 | pi:reconstruct=01a22391-058e-7793-9188-51ccdc058356 |
| null | null | null | deepseek-v4-flash | 0 | 36584965 | 224 | 536709 | 123360 | 35924896 | 0 | 60115 | 767409 | 0 | 2026-11-28 | pi:reconstruct=01a222b1-a277-7793-9188-519764b0b117 |
| null | null | null | mimo-v2.6-flash | 0 | 12490685 | 94 | 753147 | 96306 | 11641232 | 0 | 20392 | 2148160 | 0 | 2026-11-28 | pi:reconstruct=01a2232d-5ddc-7793-9188-519b948efc36 |
| null | null | null | glm5.3-flash | 0 | 4549307 | 56 | 840747 | 26192 | 3682368 | 0 | 11101 | 502632 | 0 | 2026-11-28 | pi:reconstruct=01a22382-c821-7793-9188-51a7b49c63d2 |
| null | null | null | glm5.3-flash | 0 | 1261198 | 19 | 149390 | 15104 | 1096704 | 0 | 13584 | 283018 | 0 | 2026-11-28 | pi:reconstruct=01a22384-d759-7793-9188-51a84eec0abf |
| null | null | null | glm5.3-flash | 0 | 116501 | 3 | 50585 | 1404 | 64512 | 0 | 925 | 38707 | 0 | 2026-11-28 | pi:reconstruct=01a22384-d7ef-7793-9188-51aa3b1a61b0 |
| null | null | null | glm5.3-flash | 0 | 635858 | 11 | 97036 | 4294 | 534528 | 0 | 3075 | 98929 | 0 | 2026-11-28 | pi:reconstruct=01a22384-d7f0-7793-9188-51ac303428c4 |
| null | null | null | glm5.3-flash | 0 | 769632 | 15 | 99854 | 6226 | 663552 | 0 | 4162 | 107321 | 0 | 2026-11-28 | pi:reconstruct=01a22384-d897-7793-9188-51afbd225175 |
| 634-claim-staleness-projection | null | null | deepseek-v4-flash | 0 | 48338443 | 277 | 649731 | 150120 | 47538592 | 0 | 63657 | 977035 | 0 | 2026-11-28 | pi:reconstruct=01a222b1-f937-7793-9188-5199e9437d5b |
| 634-claim-staleness-projection | null | null | mimo-v2.6-flash | 0 | 14520034 | 96 | 1015244 | 108310 | 13396480 | 0 | 35301 | 2235591 | 0 | 2026-11-28 | pi:reconstruct=01a2232d-c068-7793-9188-519ce36b6a30 |
| 634-claim-staleness-projection | null | null | glm5.3-flash | 0 | 25916968 | 182 | 1652201 | 102799 | 24161968 | 0 | 55703 | 2106136 | 0 | 2026-11-28 | pi:reconstruct=01a22387-15e6-7793-9188-51b043c413df |
| null | null | null | glm5.3-flash | 0 | 821347 | 19 | 114502 | 6429 | 700416 | 0 | 4881 | 120171 | 0 | 2026-11-28 | pi:reconstruct=01a22388-b33d-7793-9188-51c1e887e25a |
| 634-claim-staleness-projection | null | null | glm5.3-flash | 0 | 1091832 | 25 | 143395 | 8405 | 940032 | 0 | 4821 | 142393 | 0 | 2026-11-28 | pi:reconstruct=01a22388-b35d-7793-9188-51c262265991 |
| 634-claim-staleness-projection | null | null | glm5.3-flash | 0 | 2024734 | 37 | 216241 | 20589 | 1787904 | 0 | 17014 | 295218 | 0 | 2026-11-28 | pi:reconstruct=01a22388-b3dd-7793-9188-51c5b4baad41 |
| 634-claim-staleness-projection | null | null | glm5.3-flash | 0 | 2583613 | 60 | 255403 | 14994 | 2313216 | 0 | 9488 | 261306 | 0 | 2026-11-28 | pi:reconstruct=01a22388-b3de-7793-9188-51c6a3cffb58 |
| 634-claim-staleness-projection | null | null | glm5.3-flash | 0 | 1167523 | 26 | 144823 | 18156 | 1004544 | 0 | 15487 | 253292 | 0 | 2026-11-28 | pi:reconstruct=01a22388-b493-7793-9188-51c9fee9288e |
| 634-claim-staleness-projection | null | null | glm5.3-flash | 0 | 393430 | 8 | 66972 | 13114 | 313344 | 0 | 9554 | 226929 | 0 | 2026-11-28 | pi:reconstruct=01a22391-8b9b-7793-9188-51cefd697693 |
| null | null | null | glm5.3-flash | 0 | 153036 | 4 | 21022 | 2990 | 129024 | 0 | 2134 | 41754 | 0 | 2026-11-28 | pi:reconstruct=01a22395-7a3b-7793-9188-51d0582685ff |
| 744-definition-templates | null | null | glm5.3-flash | 0 | 41393797 | 287 | 1041790 | 57383 | 40294624 | 0 | 13996 | 1806869 | 0 | 2026-11-29 | pi:reconstruct=01a2270d-f208-7755-ad77-4dcd171ddb00 |
| 744-definition-templates | null | null | glm5.3-flash | 0 | 5627140 | 74 | 504328 | 18188 | 5104624 | 0 | 6709 | 840822 | 0 | 2026-11-29 | pi:reconstruct=01a22736-f363-7755-ad77-4dd71e2b2dbe |
| 744-definition-templates | null | null | qwen3.6 | 0 | 6150548 | 76 | 428669 | 18279 | 5703600 | 0 | 5106 | 844143 | 0 | 2026-11-29 | pi:reconstruct=01a22743-1d47-7755-ad77-4ddb3ecf6a1b |
| 744-definition-templates | null | null | qwen3.6 | 0 | 5262417 | 66 | 399049 | 18792 | 4844576 | 0 | 3360 | 283685 | 0 | 2026-11-29 | pi:reconstruct=01a2274d-9c51-7755-ad77-4ddc26cf044a |
| 744-definition-templates | null | null | glm5.3-flash | 0 | 2206345 | 35 | 277497 | 10864 | 1917984 | 0 | 3622 | 138663 | 0 | 2026-11-29 | pi:reconstruct=01a2274f-b625-7755-ad77-4de14b3d3e07 |
| 744-definition-templates | null | null | glm5.3-flash | 0 | 2569649 | 41 | 229741 | 9588 | 2330320 | 0 | 1922 | 138104 | 0 | 2026-11-29 | pi:reconstruct=01a22751-5a55-7755-ad77-4de2f8b0776e |
| 744-definition-templates | null | null | glm5.3-flash | 0 | 5284831 | 60 | 516688 | 30351 | 4737792 | 0 | 15650 | 404752 | 0 | 2026-11-29 | pi:reconstruct=01a22752-a067-7755-ad77-4de55a319f9d |
| 744-definition-templates | null | null | glm5.3-flash | 0 | 2043466 | 28 | 266944 | 16266 | 1760256 | 0 | 12214 | 182098 | 4436 | 2026-11-29 | pi:reconstruct=01a22753-7584-72e7-aea1-62765f797b78 |
| 744-definition-templates | null | null | glm5.3-flash | 0 | 775104 | 16 | 86865 | 6255 | 681984 | 0 | 2761 | 63249 | 9097 | 2026-11-29 | pi:reconstruct=01a22753-7588-72e7-aea1-6278b9cb5444 |
| 744-definition-templates | null | null | glm5.3-flash | 0 | 8210179 | 81 | 592368 | 41155 | 7576656 | 0 | 26350 | 575293 | 0 | 2026-11-29 | pi:reconstruct=01a2275a-4c6b-7755-ad77-4de67bde9ff7 |
| 744-definition-templates | null | null | glm5.3-flash | 0 | 18147695 | 132 | 1037026 | 65805 | 17044864 | 0 | 36947 | 838083 | 0 | 2026-11-29 | pi:reconstruct=01a22764-eebb-7755-ad77-4de8fcc87ce4 |
| null | null | null | glm5.3-flash | 0 | 245827 | 6 | 40444 | 2631 | 202752 | 0 | 1659 | 19974 | 1013 | 2026-11-29 | pi:reconstruct=01a22766-70df-72e7-aea1-627a5d4c0499 |
| 744-definition-templates | null | null | glm5.3-flash | 0 | 353948 | 9 | 57273 | 1763 | 294912 | 0 | 228 | 16699 | 3744 | 2026-11-29 | pi:reconstruct=01a22766-e788-72e7-aea1-627d1c48fb0c |
| null | null | null | glm5.3-flash | 0 | 87068 | 3 | 12994 | 346 | 73728 | 0 | 21 | 3698 | 30 | 2026-11-29 | pi:reconstruct=01a22767-6af0-72e7-aea1-627f04e23cd1 |
| 744-definition-templates | null | null | glm5.3-flash | 0 | 479663 | 11 | 89645 | 2946 | 387072 | 0 | 1073 | 28952 | 541 | 2026-11-29 | pi:reconstruct=01a22827-a3b6-72e7-aea1-628117be7d41 |
| 744-definition-templates | null | null | glm5.3-flash | 0 | 438553 | 11 | 68605 | 1308 | 368640 | 0 | 12 | 16590 | 2017 | 2026-11-29 | pi:reconstruct=01a22828-3a85-72e7-aea1-62824fab4007 |
| null | null | null | glm5.3-flash | 0 | 25287259 | 180 | 1204934 | 101445 | 23980880 | 0 | 56344 | 1338221 | 0 | 2026-11-29 | pi:reconstruct=01a2282b-496f-7755-ad77-4df2e7c80309 |
| null | null | null | glm5.3-flash | 0 | 222066 | 6 | 73163 | 1447 | 147456 | 0 | 201 | 9320 | 1797 | 2026-11-29 | pi:reconstruct=01a22834-dc68-72e7-aea1-62843635975b |
| 744-definition-templates | null | null | glm5.3-flash | 0 | 639885 | 14 | 81113 | 7860 | 550912 | 0 | 5190 | 48918 | 955 | 2026-11-29 | pi:reconstruct=01a22834-dc84-72e7-aea1-62870d409105 |
| 744-definition-templates | null | null | glm5.3-flash | 0 | 298977 | 7 | 33180 | 2693 | 263104 | 0 | 1218 | 13525 | 316 | 2026-11-29 | pi:reconstruct=01a22835-c329-72e7-aea1-628914d81a42 |
| null | null | null | deepseek-v4-flash | 0 | 47542612 | 299 | 999374 | 88614 | 46454624 | 0 | 0 | 900123 | 0 | 2026-11-29 | pi:reconstruct=01a2270e-3a87-7755-ad77-4dce27aac96d |
| 763-git-identity-guard-hardening | null | null | mimo-v2.6-flash | 0 | 33968711 | 156 | 511494 | 188481 | 33268736 | 0 | 135766 | 2726869 | 0 | 2026-11-29 | pi:reconstruct=01a22736-4b5b-7755-ad77-4dd2c1095fbe |
| 758-flow-loop-semantics | null | null | glm5.3-flash | 0 | 15037739 | 127 | 619580 | 26815 | 14391344 | 0 | 3999 | 984119 | 0 | 2026-11-29 | pi:reconstruct=01a22717-dd44-7755-ad77-4dd1f6f368df |
| 758-flow-loop-semantics | null | null | glm5.3-flash | 0 | 4565161 | 67 | 161355 | 16318 | 4387488 | 0 | 4418 | 258324 | 0 | 2026-11-29 | pi:reconstruct=01a22736-7eda-7755-ad77-4dd4716d2722 |
| 758-flow-loop-semantics | null | null | glm5.3-flash | 0 | 7786733 | 92 | 676319 | 27038 | 7083376 | 0 | 13742 | 1518720 | 0 | 2026-11-29 | pi:reconstruct=01a22738-172d-7755-ad77-4dd91eb50276 |
| 758-flow-loop-semantics | null | null | glm5.3-flash | 0 | 8073282 | 96 | 732206 | 28372 | 7312704 | 0 | 12609 | 420314 | 0 | 2026-11-29 | pi:reconstruct=01a2274e-bb36-7755-ad77-4ddea4824cfc |
| 758-flow-loop-semantics | null | null | mimo-v2.6-flash | 0 | 8079573 | 68 | 369548 | 76105 | 7633920 | 0 | 57334 | 1123806 | 0 | 2026-11-29 | pi:reconstruct=01a22824-d4ca-7755-ad77-4dea331111a7 |
| 770-extend-gate-receipt-producer | null | null | deepseek-v4-flash | 0 | 25026166 | 166 | 981014 | 79216 | 23965936 | 0 | 34693 | 668817 | 0 | 2026-11-29 | pi:reconstruct=01a228bc-f526-7755-ad77-4dfc6ce4c40e |
| 770-extend-gate-receipt-producer | null | null | mimo-v2.6-flash | 0 | 26900409 | 149 | 843317 | 186772 | 25870320 | 0 | 131031 | 2182610 | 0 | 2026-11-29 | pi:reconstruct=01a228cd-57db-7755-ad77-4e017c25e2d0 |
| null | null | null | glm5.3-flash | 0 | 11335442 | 119 | 818297 | 45849 | 10471296 | 0 | 25471 | 929456 | 0 | 2026-11-29 | pi:reconstruct=01a228c0-4372-7755-ad77-4dffde76c741 |
| 769-findings-corpus-repin | null | null | glm5.3-flash | 0 | 6538842 | 70 | 639994 | 32048 | 5866800 | 0 | 21293 | 486314 | 0 | 2026-11-29 | pi:reconstruct=01a22999-f7c3-7755-ad77-4e026c55849a |
| 769-findings-corpus-repin | null | null | glm5.3-flash | 0 | 1206093 | 21 | 126762 | 10275 | 1069056 | 0 | 7130 | 166012 | 7257 | 2026-11-29 | pi:reconstruct=01a2299e-6f31-72e7-aea1-628a0889e00a |
| 769-findings-corpus-repin | null | null | glm5.3-flash | 0 | 374392 | 9 | 49847 | 1985 | 322560 | 0 | 1101 | 45495 | 1388 | 2026-11-29 | pi:reconstruct=01a2299e-6f34-72e7-aea1-628d60bc166e |
| 769-findings-corpus-repin | null | null | glm5.3-flash | 0 | 266042 | 6 | 61465 | 1825 | 202752 | 0 | 614 | 38084 | 263 | 2026-11-29 | pi:reconstruct=01a2299e-6f3e-72e7-aea1-628fc25f6c4a |
| null | null | null | glm5.3-flash | 0 | 796371 | 15 | 132953 | 9082 | 654336 | 0 | 5859 | 154883 | 12606 | 2026-11-29 | pi:reconstruct=01a2299e-6f53-72e7-aea1-62905409c05e |
| null | null | null | deepseek-v4-flash | 0 | 1703937 | 24 | 257250 | 8031 | 1438656 | 0 | 2588 | 89440 | 0 | 2026-11-30 | pi:reconstruct=01a22d0a-cf88-7755-ad77-4e1f2e3ae4f7 |
| null | null | null | glm5.3-flash | 0 | 18813518 | 146 | 1435834 | 79028 | 17298656 | 0 | 37565 | 1443726 | 0 | 2026-11-30 | pi:reconstruct=01a22d12-dd15-7755-ad77-4e210652fa4f |
| null | null | null | glm5.3-flash | 0 | 6528908 | 65 | 756685 | 33375 | 5738848 | 0 | 21689 | 646883 | 0 | 2026-11-30 | pi:reconstruct=01a22d2f-00d4-7755-ad77-4e28eb4339cd |
| null | null | null | glm5.3-flash | 0 | 6288231 | 70 | 731012 | 26195 | 5531024 | 0 | 12874 | 513541 | 0 | 2026-11-30 | pi:reconstruct=01a22d38-a80c-7755-ad77-4e2df3da4c2a |
| null | null | null | glm5.3-flash | 0 | 5042527 | 62 | 694727 | 16088 | 4331712 | 0 | 3944 | 307354 | 0 | 2026-11-30 | pi:reconstruct=01a22d4c-4014-7755-ad77-4e34c8e3dc2a |
| null | null | null | glm5.3-flash | 0 | 8098077 | 84 | 974886 | 27095 | 7096096 | 0 | 10515 | 524686 | 0 | 2026-11-30 | pi:reconstruct=01a22d50-0c79-7755-ad77-4e3646ac24d2 |
| null | null | null | glm5.3-flash | 0 | 8496656 | 96 | 1095342 | 24882 | 7376432 | 0 | 11922 | 589975 | 0 | 2026-11-30 | pi:reconstruct=01a22d58-0bc6-7755-ad77-4e39fde41a6b |
| null | null | null | glm5.3-flash | 0 | 2374377 | 32 | 349850 | 13023 | 2011504 | 0 | 4756 | 242430 | 0 | 2026-11-30 | pi:reconstruct=01a22d7a-27f3-7755-ad77-4e3dbdc8a28e |
| null | null | null | glm5.3-flash | 0 | 7471345 | 95 | 1100006 | 28315 | 6343024 | 0 | 8334 | 702472 | 0 | 2026-11-30 | pi:reconstruct=01a22d7d-df1b-7755-ad77-4e41e126639f |
| null | null | null | glm5.3-flash | 0 | 17448647 | 144 | 1211903 | 58664 | 16178080 | 0 | 24107 | 1152156 | 0 | 2026-11-30 | pi:reconstruct=01a22d17-017e-7755-ad77-4e2238e67498 |
| 757-flow-bootstrap-from-issue | null | null | glm5.3-flash | 0 | 12671573 | 104 | 939650 | 56291 | 11675632 | 0 | 33895 | 1109875 | 0 | 2026-11-30 | pi:reconstruct=01a22d28-5ce6-7755-ad77-4e26ad732eab |
| 757-flow-bootstrap-from-issue | null | null | glm5.3-flash | 0 | 4902272 | 57 | 550057 | 20487 | 4331728 | 0 | 8832 | 465848 | 0 | 2026-11-30 | pi:reconstruct=01a22d38-48da-7755-ad77-4e2b67b5ca76 |
| 757-flow-bootstrap-from-issue | null | null | glm5.3-flash | 0 | 8971062 | 109 | 807964 | 25402 | 8137696 | 0 | 7794 | 660834 | 0 | 2026-11-30 | pi:reconstruct=01a22d3d-7070-7755-ad77-4e2e488d7383 |
| 757-flow-bootstrap-from-issue | null | null | glm5.3-flash | 0 | 5049669 | 61 | 553546 | 21275 | 4474848 | 0 | 6658 | 453162 | 0 | 2026-11-30 | pi:reconstruct=01a22d44-d4e8-7755-ad77-4e30b083154c |
| null | null | null | glm5.3-flash | 0 | 13759593 | 128 | 1097855 | 47162 | 12614576 | 0 | 23855 | 883551 | 0 | 2026-11-30 | pi:reconstruct=01a22d49-9afc-7755-ad77-4e33fcf863b9 |
| 757-flow-bootstrap-from-issue | null | null | glm5.3-flash | 0 | 4675905 | 51 | 666023 | 19738 | 3990144 | 0 | 8232 | 491461 | 0 | 2026-11-30 | pi:reconstruct=01a22d75-77da-7755-ad77-4e3bc14a5cfb |
| 757-flow-bootstrap-from-issue | null | null | glm5.3-flash | 0 | 3294014 | 44 | 505817 | 12693 | 2775504 | 0 | 3822 | 470241 | 0 | 2026-11-30 | pi:reconstruct=01a22d7d-b54a-7755-ad77-4e3ec11464f9 |
| 757-flow-bootstrap-from-issue | null | null | glm5.3-flash | 0 | 22695710 | 184 | 2430801 | 72669 | 20192240 | 0 | 41171 | 1897300 | 0 | 2026-11-30 | pi:reconstruct=01a22d82-b2ee-7755-ad77-4e4323c35b38 |
| 757-flow-bootstrap-from-issue | null | null | glm5.3-flash | 0 | 765798 | 16 | 280200 | 6366 | 479232 | 0 | 2415 | 152819 | 8732 | 2026-11-30 | pi:reconstruct=01a22d9e-a327-72e7-aea1-6292a162d6df |
| 757-flow-bootstrap-from-issue | null | null | glm5.3-flash | 0 | 451359 | 10 | 242376 | 6231 | 202752 | 0 | 4069 | 112861 | 6136 | 2026-11-30 | pi:reconstruct=01a22d9e-a392-72e7-aea1-629467311c79 |
| 757-flow-bootstrap-from-issue | null | null | glm5.3-flash | 0 | 1493464 | 22 | 312089 | 10943 | 1170432 | 0 | 7596 | 242742 | 1453 | 2026-11-30 | pi:reconstruct=01a22d9e-a393-72e7-aea1-6296915906d5 |
| 757-flow-bootstrap-from-issue | null | null | glm5.3-flash | 0 | 436381 | 9 | 145412 | 5273 | 285696 | 0 | 3706 | 113842 | 880 | 2026-11-30 | pi:reconstruct=01a22d9e-a39a-72e7-aea1-6298e9843c08 |
| 757-flow-bootstrap-from-issue | null | null | glm5.3-flash | 0 | 15280848 | 131 | 1201888 | 36896 | 14042064 | 0 | 14069 | 873165 | 0 | 2026-11-30 | pi:reconstruct=01a22de0-4422-7755-ad77-4e446cd454ed |
| 757-flow-bootstrap-from-issue | null | null | glm5.3-flash | 0 | 25757864 | 156 | 2155165 | 79243 | 23523456 | 0 | 45185 | 1668352 | 0 | 2026-11-30 | pi:reconstruct=01a22dfa-5329-7755-ad77-4e479654833b |
| 757-flow-bootstrap-from-issue | null | null | glm5.3-flash | 0 | 808816 | 17 | 150906 | 3574 | 654336 | 0 | 2272 | 68444 | 7340 | 2026-11-30 | pi:reconstruct=01a22dfd-5d42-72e7-aea1-629a7e8bca2f |
| null | null | null | glm5.3-flash | 0 | 193016 | 5 | 71421 | 1787 | 119808 | 0 | 949 | 22450 | 166 | 2026-11-30 | pi:reconstruct=01a22dfd-5d44-72e7-aea1-629cd8875702 |
| null | null | null | glm5.3-flash | 0 | 530050 | 12 | 113244 | 2086 | 414720 | 0 | 635 | 51536 | 15157 | 2026-11-30 | pi:reconstruct=01a22dfe-ce75-72e7-aea1-629ebd0b5d94 |
| 757-flow-bootstrap-from-issue | null | null | glm5.3-flash | 0 | 654486 | 15 | 143753 | 3853 | 506880 | 0 | 577 | 47359 | 38644 | 2026-11-30 | pi:reconstruct=01a22dfe-ce79-72e7-aea1-62a1703863f1 |
| 757-flow-bootstrap-from-issue | null | null | deepseek-v4-flash | 0 | 7975207 | 103 | 446835 | 57284 | 7471088 | 0 | 41600 | 682324 | 0 | 2026-12-01 | pi:reconstruct=01a2331a-aede-7755-ad77-4e489457e985 |
| null | null | null | deepseek-v4-flash | 0 | 27339807 | 167 | 786521 | 92566 | 26460720 | 0 | 51552 | 803791 | 0 | 2026-12-02 | pi:reconstruct=01a23764-1f33-7388-9d98-2f649b642dc8 |
| 783-journal-fragments-trailing-newline | null | null | mimo-v2.6-flash | 0 | 14140853 | 103 | 515082 | 121739 | 13504032 | 0 | 98330 | 1604635 | 0 | 2026-12-02 | pi:reconstruct=01a237aa-a3a8-7388-9d98-2f69a9861e6d |
| null | null | null | deepseek-v4-flash | 0 | 43189532 | 229 | 459708 | 109840 | 42619984 | 0 | 48761 | 899164 | 0 | 2026-12-02 | pi:reconstruct=01a237e2-0731-7388-9d98-2f6eae6f60b4 |
| null | null | null | mimo-v2.6-flash | 0 | 12288123 | 83 | 486071 | 120948 | 11681104 | 0 | 95682 | 1900367 | 0 | 2026-12-02 | pi:reconstruct=01a23827-e13a-7388-9d98-2f73b822e993 |
| 766-flow-loop-semantics | null | null | glm5.3-flash | 0 | 28631850 | 213 | 1618238 | 88828 | 26924784 | 0 | 40532 | 1459644 | 0 | 2026-12-02 | pi:reconstruct=01a23875-9149-7388-9d98-2f7e7fc92527 |
| 766-flow-loop-semantics | null | null | glm5.3-flash | 0 | 7376890 | 80 | 834036 | 42678 | 6500176 | 0 | 24203 | 716816 | 0 | 2026-12-02 | pi:reconstruct=01a2388c-b279-7388-9d98-2f81f701e8d8 |
| 766-flow-loop-semantics | null | null | glm5.3-flash | 0 | 13742052 | 127 | 774587 | 57913 | 12909552 | 0 | 32019 | 839018 | 0 | 2026-12-02 | pi:reconstruct=01a23895-e5e7-7388-9d98-2f83ede37af1 |
| 766-flow-loop-semantics | null | null | glm5.3-flash | 0 | 6711043 | 81 | 589991 | 27356 | 6093696 | 0 | 9600 | 419541 | 0 | 2026-12-02 | pi:reconstruct=01a238a0-e324-7388-9d98-2f85eac018f8 |
| 766-flow-loop-semantics | null | null | glm5.3-flash | 0 | 11660505 | 107 | 1044153 | 41280 | 10575072 | 0 | 23870 | 641242 | 0 | 2026-12-02 | pi:reconstruct=01a238a6-4c76-7388-9d98-2f87cbc86e3d |
| null | null | null | glm5.3-flash | 0 | 14696557 | 165 | 1301002 | 45075 | 13350480 | 0 | 15984 | 864415 | 0 | 2026-12-02 | pi:reconstruct=01a238ae-905a-7388-9d98-2f882a8527e9 |
| 766-flow-loop-semantics | null | null | glm5.3-flash | 0 | 4449716 | 57 | 565542 | 16126 | 3868048 | 0 | 5745 | 387387 | 0 | 2026-12-03 | pi:reconstruct=01a239ae-2e7e-7388-9d98-2f900f5e13fa |
| 766-flow-loop-semantics | null | null | glm5.3-flash | 0 | 15009495 | 115 | 1464003 | 78900 | 13466592 | 0 | 52570 | 1464711 | 0 | 2026-12-03 | pi:reconstruct=01a239ba-cb70-7388-9d98-2f93da68ca41 |
| null | null | null | glm5.3-flash | 0 | 419000 | 9 | 109777 | 5095 | 304128 | 0 | 2596 | 88027 | 1630 | 2026-12-03 | pi:reconstruct=01a239c2-cf61-7387-aab2-e3fdfe1cd91a |
| null | null | null | glm5.3-flash | 0 | 1450215 | 27 | 301981 | 5450 | 1142784 | 0 | 2697 | 120813 | 14721 | 2026-12-03 | pi:reconstruct=01a239c2-cf73-7387-aab2-e3ff1663eb8a |
| 766-flow-loop-semantics | null | null | glm5.3-flash | 0 | 580400 | 11 | 95671 | 5497 | 479232 | 0 | 3471 | 95942 | 1655 | 2026-12-03 | pi:reconstruct=01a239c2-cf74-7387-aab2-e4005cf6ba6b |
| null | null | null | glm5.3-flash | 0 | 2786250 | 37 | 388033 | 11273 | 2386944 | 0 | 7301 | 276583 | 10721 | 2026-12-03 | pi:reconstruct=01a239c2-cf75-7387-aab2-e4031c553fa2 |
| null | null | null | mimo-v2.6-flash | 0 | 3819890 | 40 | 309235 | 23807 | 3486848 | 0 | 17072 | 395136 | 0 | 2026-12-03 | pi:reconstruct=01a239ec-6a5c-7388-9d98-2f9540f64b0c |
| 790-docs-generate-slug-collision | null | null | deepseek-v4-flash | 0 | 34211453 | 206 | 420883 | 94010 | 33696560 | 0 | 40654 | 775095 | 0 | 2026-12-02 | pi:reconstruct=01a238fa-ee79-7388-9d98-2f8a4a6ad402 |
| null | null | null | mimo-v2.6-flash | 0 | 13837908 | 98 | 510480 | 116356 | 13211072 | 0 | 90045 | 1497407 | 0 | 2026-12-02 | pi:reconstruct=01a238fc-bcc9-7388-9d98-2f8ce0635cee |
| 794-runner-mapping-discovery | null | null | glm5.3-flash | 0 | 16959772 | 131 | 1320354 | 59194 | 15580224 | 0 | 23394 | 1119423 | 0 | 2026-12-03 | pi:reconstruct=01a23a13-84d3-747d-8e68-f31b037e99c4 |
| 794-runner-mapping-discovery | null | null | glm5.3-flash | 0 | 12767546 | 107 | 1179094 | 38356 | 11550096 | 0 | 21117 | 842398 | 0 | 2026-12-03 | pi:reconstruct=01a23a34-a608-747d-8e68-f320d10d35ca |
| 794-runner-mapping-discovery | null | null | glm5.3-flash | 0 | 7035999 | 81 | 626687 | 32560 | 6376752 | 0 | 13256 | 650810 | 0 | 2026-12-03 | pi:reconstruct=01a23a40-5a9c-747d-8e68-f32d569e79a2 |
| 794-runner-mapping-discovery | null | null | glm5.3-flash | 0 | 9080059 | 85 | 789174 | 30517 | 8260368 | 0 | 11684 | 650431 | 0 | 2026-12-03 | pi:reconstruct=01a23a47-e63d-747d-8e68-f3338872ead8 |
| null | null | null | glm5.3-flash | 0 | 8509936 | 88 | 1136167 | 46185 | 7327584 | 0 | 25681 | 880216 | 0 | 2026-12-03 | pi:reconstruct=01a23a4f-9686-747d-8e68-f335818733a2 |
| 794-runner-mapping-discovery | null | null | glm5.3-flash | 0 | 18242845 | 151 | 794969 | 56820 | 17391056 | 0 | 23122 | 1118928 | 0 | 2026-12-03 | pi:reconstruct=01a23bf2-4a12-747d-8e68-f348e187894e |
| 794-runner-mapping-discovery | null | null | glm5.3-flash | 0 | 1488156 | 28 | 189371 | 8545 | 1290240 | 0 | 3989 | 166630 | 9822 | 2026-12-03 | pi:reconstruct=01a23c16-4198-77ca-82ee-b698c7010540 |
| null | null | null | glm5.3-flash | 0 | 428182 | 10 | 66930 | 1828 | 359424 | 0 | 958 | 40938 | 2877 | 2026-12-03 | pi:reconstruct=01a23c16-4201-77ca-82ee-b69b6c55edf7 |
| null | null | null | glm5.3-flash | 0 | 904721 | 14 | 160127 | 7314 | 737280 | 0 | 4734 | 131587 | 2526 | 2026-12-03 | pi:reconstruct=01a23c16-4203-77ca-82ee-b69c7bf74448 |
| 794-runner-mapping-discovery | null | null | glm5.3-flash | 0 | 1858861 | 34 | 217146 | 10483 | 1631232 | 0 | 5227 | 203578 | 2674 | 2026-12-03 | pi:reconstruct=01a23c16-4204-77ca-82ee-b69e261ae599 |
| 794-runner-mapping-discovery | null | null | glm5.3-flash | 0 | 964714 | 20 | 193043 | 6743 | 764928 | 0 | 3888 | 140129 | 4016 | 2026-12-03 | pi:reconstruct=01a23c16-420f-77ca-82ee-b6a088ee307a |
| 794-runner-mapping-discovery | null | null | glm5.3-flash | 0 | 1373480 | 28 | 293912 | 10512 | 1069056 | 0 | 3042 | 247743 | 2679 | 2026-12-03 | pi:reconstruct=01a23c19-d85e-77ca-82ee-b6a3dd8da045 |
| null | null | null | glm5.3-flash | 0 | 229547 | 5 | 170377 | 3874 | 55296 | 0 | 2234 | 68422 | 248 | 2026-12-03 | pi:reconstruct=01a23c1d-ff94-77ca-82ee-b6a47edf706b |
| null | null | null | glm5.3-flash | 0 | 88006 | 3 | 12967 | 1311 | 73728 | 0 | 878 | 23325 | 229 | 2026-12-03 | pi:reconstruct=01a23c1f-5076-77ca-82ee-b6a70c37513d |
| 794-runner-mapping-discovery | null | null | deepseek-v4-flash | 0 | 12594317 | 107 | 360895 | 57166 | 12176256 | 0 | 30299 | 538563 | 0 | 2026-12-03 | pi:reconstruct=01a23c34-dc70-747d-8e68-f34d800ca437 |
| null | null | null | deepseek-v4-flash | 0 | 4861053 | 57 | 223097 | 27140 | 4610816 | 0 | 11553 | 255507 | 0 | 2026-12-03 | pi:reconstruct=01a23c55-922c-747d-8e68-f35341e60193 |
| 794-runner-mapping-discovery | null | null | deepseek-v4-flash | 0 | 13478487 | 98 | 412828 | 65819 | 12999840 | 0 | 42162 | 523065 | 0 | 2026-12-03 | pi:reconstruct=01a23c71-0201-747d-8e68-f35823f8be4b |
| 794-runner-mapping-discovery | null | null | deepseek-v4-flash | 0 | 12177351 | 101 | 401987 | 51764 | 11723600 | 0 | 22786 | 517263 | 0 | 2026-12-03 | pi:reconstruct=01a23c8f-363c-747d-8e68-f35dd8cb6d80 |
| null | null | null | deepseek-v4-flash | 0 | 18927169 | 123 | 603513 | 59240 | 18264416 | 0 | 27731 | 700439 | 0 | 2026-12-03 | pi:reconstruct=01a23cab-5f34-747d-8e68-f367874a23a0 |
| null | null | null | glm5.3-flash | 0 | 17332865 | 152 | 1636341 | 81340 | 15615184 | 0 | 43063 | 1539276 | 0 | 2026-12-03 | pi:reconstruct=01a23a13-bc25-747d-8e68-f31dfc3d147f |
| 747-model-provenance-unit-doc | null | null | glm5.3-flash | 0 | 17302968 | 150 | 1079220 | 58884 | 16164864 | 0 | 27707 | 1030027 | 0 | 2026-12-03 | pi:reconstruct=01a23a39-e130-747d-8e68-f3268de09c97 |
| 747-model-provenance-unit-doc | null | null | glm5.3-flash | 0 | 6197371 | 78 | 650823 | 26036 | 5520512 | 0 | 12604 | 448952 | 0 | 2026-12-03 | pi:reconstruct=01a23a59-5a22-747d-8e68-f33773cba391 |
| 747-model-provenance-unit-doc | null | null | glm5.3-flash | 0 | 5104310 | 63 | 516785 | 23125 | 4564400 | 0 | 10262 | 389293 | 0 | 2026-12-03 | pi:reconstruct=01a23a60-e7a8-747d-8e68-f339bb15b60e |
| 747-model-provenance-unit-doc | null | null | glm5.3-flash | 0 | 18981903 | 153 | 1283670 | 57977 | 17640256 | 0 | 26907 | 1110111 | 0 | 2026-12-03 | pi:reconstruct=01a23a65-6ce9-747d-8e68-f33afd653862 |
| null | null | null | glm5.3-flash | 0 | 6543271 | 72 | 655569 | 24214 | 5863488 | 0 | 8309 | 755247 | 0 | 2026-12-03 | pi:reconstruct=01a23a81-1861-747d-8e68-f340703eb6a2 |
| 747-model-provenance-unit-doc | null | null | glm5.3-flash | 0 | 2117921 | 31 | 365572 | 11005 | 1741344 | 0 | 3788 | 277896 | 0 | 2026-12-03 | pi:reconstruct=01a23aa3-3d5a-747d-8e68-f342d7156164 |
| 746-materialization-gap-sensor | null | null | glm5.3-flash | 0 | 11534940 | 101 | 847947 | 45761 | 10641232 | 0 | 12739 | 762602 | 0 | 2026-12-03 | pi:reconstruct=01a23a13-f1ec-747d-8e68-f31f7406432b |
| 746-materialization-gap-sensor | null | null | glm5.3-flash | 0 | 6645168 | 78 | 550215 | 20105 | 6074848 | 0 | 4392 | 371081 | 0 | 2026-12-03 | pi:reconstruct=01a23a35-1638-747d-8e68-f32294b497c9 |
| 746-materialization-gap-sensor | null | null | glm5.3-flash | 0 | 7006078 | 80 | 528337 | 26429 | 6451312 | 0 | 9626 | 491367 | 0 | 2026-12-03 | pi:reconstruct=01a23a38-b083-747d-8e68-f32541d51392 |
| 746-materialization-gap-sensor | null | null | glm5.3-flash | 0 | 4636152 | 65 | 440377 | 17295 | 4178480 | 0 | 4325 | 374452 | 0 | 2026-12-03 | pi:reconstruct=01a23a3d-84bd-747d-8e68-f328f1378bc8 |
| 746-materialization-gap-sensor | null | null | glm5.3-flash | 0 | 4454076 | 54 | 427296 | 17852 | 4008928 | 0 | 7307 | 298731 | 0 | 2026-12-03 | pi:reconstruct=01a23a40-36b0-747d-8e68-f32a8c0cf642 |
| 746-materialization-gap-sensor | null | null | glm5.3-flash | 0 | 4843773 | 62 | 379582 | 15327 | 4448864 | 0 | 4433 | 287598 | 0 | 2026-12-03 | pi:reconstruct=01a23a43-c41c-747d-8e68-f32ef9828c9d |
| null | null | null | glm5.3-flash | 0 | 11133032 | 101 | 838053 | 35491 | 10259488 | 0 | 15129 | 721241 | 0 | 2026-12-03 | pi:reconstruct=01a23a46-94b8-747d-8e68-f3310f22af3d |
| 746-materialization-gap-sensor | null | null | glm5.3-flash | 0 | 4672147 | 53 | 578851 | 24176 | 4069120 | 0 | 10243 | 427673 | 0 | 2026-12-03 | pi:reconstruct=01a23a66-a8ed-747d-8e68-f33d6de2f0b8 |
| 746-materialization-gap-sensor | null | null | glm5.3-flash | 0 | 19045846 | 156 | 1975087 | 67783 | 17002976 | 0 | 42791 | 1443024 | 0 | 2026-12-03 | pi:reconstruct=01a23a6b-aadd-747d-8e68-f33eb3b8c2de |
| 746-materialization-gap-sensor | null | null | glm5.3-flash | 0 | 1173889 | 18 | 169170 | 5807 | 998912 | 0 | 3183 | 181926 | 2355 | 2026-12-03 | pi:reconstruct=01a23a89-2430-77ca-82ee-b689982278d5 |
| null | null | null | glm5.3-flash | 0 | 2425743 | 25 | 474827 | 24772 | 1926144 | 0 | 20312 | 387400 | 3510 | 2026-12-03 | pi:reconstruct=01a23a89-2432-77ca-82ee-b68b181e8148 |
| 746-materialization-gap-sensor | null | null | glm5.3-flash | 0 | 464864 | 9 | 130886 | 2202 | 331776 | 0 | 1299 | 44889 | 1029 | 2026-12-03 | pi:reconstruct=01a23a89-2443-77ca-82ee-b68c3aabd235 |
| 746-materialization-gap-sensor | null | null | glm5.3-flash | 0 | 3027878 | 40 | 452688 | 22358 | 2552832 | 0 | 14118 | 394250 | 19452 | 2026-12-03 | pi:reconstruct=01a23a89-5cb2-77ca-82ee-b68e6e2ec6aa |
| 746-materialization-gap-sensor | null | null | glm5.3-flash | 0 | 34505992 | 198 | 2406950 | 134370 | 31964672 | 0 | 93196 | 2665029 | 0 | 2026-12-03 | pi:reconstruct=01a23aac-579b-747d-8e68-f344bd5afde7 |
| null | null | null | glm5.3-flash | 0 | 717929 | 14 | 25817 | 4368 | 687744 | 0 | 2128 | 100829 | 3420 | 2026-12-03 | pi:reconstruct=01a23ac5-dac3-77ca-82ee-b691ad34e343 |
| 746-materialization-gap-sensor | null | null | glm5.3-flash | 0 | 1564307 | 30 | 329560 | 9019 | 1225728 | 0 | 2887 | 143980 | 22272 | 2026-12-03 | pi:reconstruct=01a23ac5-dad5-77ca-82ee-b69229f9541e |
| 746-materialization-gap-sensor | null | null | glm5.3-flash | 0 | 1012949 | 17 | 210911 | 9462 | 792576 | 0 | 5020 | 151966 | 18406 | 2026-12-03 | pi:reconstruct=01a23ac5-dad6-77ca-82ee-b694b6774c5a |
| 746-materialization-gap-sensor | null | null | glm5.3-flash | 0 | 1382650 | 25 | 321215 | 10811 | 1050624 | 0 | 7093 | 184109 | 6847 | 2026-12-03 | pi:reconstruct=01a23af5-6b64-77ca-82ee-b696f93087bc |
| 746-materialization-gap-sensor | null | null | mimo-v2.6-flash | 0 | 4543026 | 49 | 360001 | 28849 | 4154176 | 0 | 20936 | 493212 | 0 | 2026-12-03 | pi:reconstruct=01a23c21-6ffc-747d-8e68-f34a14ff46e4 |
| null | null | null | deepseek-v4-flash | 0 | 5524400 | 68 | 348438 | 23466 | 5152496 | 0 | 11577 | 293377 | 0 | 2026-12-03 | pi:reconstruct=01a23c66-dfc7-747d-8e68-f357b6c61272 |
| null | null | null | glm5.3-flash | 0 | 47175 | 2 | 47025 | 150 | 0 | 0 | 78 | 11949 | 0 | 2026-12-03 | pi:reconstruct=01a23c8a-dbd8-747d-8e68-f35a5ac7ca15 |
| null | null | null | qwen3.6 | 0 | 678058 | 10 | 205827 | 2727 | 469504 | 0 | 0 | 93595 | 0 | 2026-12-03 | pi:reconstruct=01a23da9-0661-711b-baac-e66f30b35aab |
| null | null | null | glm5.3-flash | 0 | 32009745 | 204 | 1899089 | 96224 | 30014432 | 0 | 41929 | 1424158 | 0 | 2026-12-03 | pi:reconstruct=01a23dc9-2f73-711b-baac-e675c3f55879 |
| null | null | null | deepseek-v4-flash | 0 | 21252304 | 169 | 570921 | 45255 | 20636128 | 0 | 0 | 676169 | 0 | 2026-12-03 | pi:reconstruct=01a23e05-9f29-711b-baac-e67bef923af2 |
| null | null | null | deepseek-v4-flash | 0 | 86057881 | 410 | 700875 | 136462 | 85220544 | 0 | 0 | 1353992 | 0 | 2026-12-03 | pi:reconstruct=01a23e28-e1e9-711b-baac-e67d9fd9d70a |
| null | null | null | deepseek-v4-flash | 0 | 8721186 | 97 | 214396 | 20646 | 8486144 | 0 | 0 | 358383 | 98866 | 2026-12-03 | pi:reconstruct=01a23e3a-b897-75e8-9580-8b96a48bb279 |
| null | null | null | deepseek-v4-flash | 0 | 6091870 | 72 | 177870 | 19088 | 5894912 | 0 | 0 | 280118 | 614318 | 2026-12-03 | pi:reconstruct=01a23e3a-b89b-75e8-9580-8b9969e3985f |
| null | null | null | deepseek-v4-flash | 0 | 4032223 | 53 | 116093 | 15714 | 3900416 | 0 | 0 | 277658 | 490797 | 2026-12-03 | pi:reconstruct=01a23e3a-f17f-75e8-9580-8b9ad36edde8 |
| null | null | null | deepseek-v4-flash | 0 | 2203581 | 33 | 115820 | 13393 | 2074368 | 0 | 0 | 136168 | 201500 | 2026-12-03 | pi:reconstruct=01a23e3a-f181-75e8-9580-8b9c196c6cf4 |
| null | null | null | deepseek-v4-flash | 0 | 1689004 | 25 | 57386 | 3714 | 1627904 | 0 | 0 | 96107 | 25839 | 2026-12-03 | pi:reconstruct=01a23e3a-f182-75e8-9580-8b9f43d3b65c |
| null | null | null | deepseek-v4-flash | 0 | 2377289 | 34 | 117270 | 13363 | 2246656 | 0 | 0 | 155139 | 8024 | 2026-12-03 | pi:reconstruct=01a23e3a-f187-75e8-9580-8ba09d9361f8 |
| null | null | null | deepseek-v4-flash | 0 | 3573289 | 55 | 47425 | 15080 | 3510784 | 0 | 0 | 107708 | 46589 | 2026-12-04 | pi:reconstruct=01a23e8f-b225-75e8-9580-8ba2b9f9b55e |
| null | null | null | deepseek-v4-flash | 0 | 3992703 | 48 | 114492 | 19011 | 3859200 | 0 | 0 | 110813 | 22502 | 2026-12-04 | pi:reconstruct=01a23e8f-b226-75e8-9580-8ba478b00189 |
| null | null | null | deepseek-v4-flash | 0 | 7033209 | 87 | 127530 | 17999 | 6887680 | 0 | 0 | 155142 | 1003298 | 2026-12-04 | pi:reconstruct=01a23e8f-b228-75e8-9580-8ba6543642d5 |
| null | null | null | glm5.3-flash | 0 | 40466389 | 228 | 2621342 | 112247 | 37732800 | 0 | 65817 | 3118018 | 0 | 2026-12-04 | pi:reconstruct=01a23ef6-d3e9-711b-baac-e6819a5ea640 |
| null | null | null | glm5.3-flash | 0 | 26772232 | 162 | 1681219 | 65109 | 25025904 | 0 | 27558 | 1642325 | 0 | 2026-12-04 | pi:reconstruct=01a24193-edb8-711b-baac-e68bf54879bf |
| null | null | null | glm5.3-flash | 0 | 1079132 | 14 | 197821 | 16543 | 864768 | 0 | 11375 | 302854 | 55319 | 2026-12-04 | pi:reconstruct=01a24198-dc73-75e8-9580-8ba9c771018a |
| null | null | null | glm5.3-flash | 0 | 609519 | 11 | 168189 | 8178 | 433152 | 0 | 5876 | 240168 | 20450 | 2026-12-04 | pi:reconstruct=01a24198-dce5-75e8-9580-8bab195355d2 |
| null | null | null | glm5.3-flash | 0 | 1083496 | 18 | 349898 | 16030 | 717568 | 0 | 10191 | 334106 | 305898 | 2026-12-04 | pi:reconstruct=01a24198-dcfd-75e8-9580-8bac051cb3de |
| null | null | null | glm5.3-flash | 0 | 835861 | 14 | 216693 | 10912 | 608256 | 0 | 6973 | 279192 | 32454 | 2026-12-04 | pi:reconstruct=01a24198-dcfe-75e8-9580-8baf3fc06408 |
| null | null | null | glm5.3-flash | 0 | 1488592 | 25 | 334704 | 11616 | 1142272 | 0 | 7769 | 316974 | 9379 | 2026-12-04 | pi:reconstruct=01a24198-dd09-75e8-9580-8bb025be4130 |
| null | null | null | deepseek-v4-flash | 0 | 38080934 | 225 | 2136942 | 162616 | 35781376 | 0 | 99606 | 2934368 | 0 | 2026-12-04 | pi:reconstruct=01a241c8-0a39-7191-a24f-5e25e21d448c |
| null | null | null | glm5.3-flash | 0 | 27376990 | 166 | 3027015 | 125271 | 24224704 | 0 | 88834 | 2413124 | 0 | 2026-12-04 | pi:reconstruct=01a242c1-5cf9-7191-a24f-5e5b2e1bd771 |
| null | null | null | glm5.3-flash | 0 | 6390199 | 65 | 663698 | 67877 | 5658624 | 0 | 54576 | 884961 | 89265 | 2026-12-04 | pi:reconstruct=01a242c6-8678-7018-9ed0-367032a2c700 |
| null | null | null | glm5.3-flash | 0 | 826508 | 20 | 126708 | 8600 | 691200 | 0 | 5158 | 112180 | 86983 | 2026-12-04 | pi:reconstruct=01a242c6-8753-7018-9ed0-3673bc59c9ee |
| null | null | null | glm5.3-flash | 0 | 141506 | 4 | 140793 | 713 | 0 | 0 | 191 | 18231 | 790 | 2026-12-04 | pi:reconstruct=01a242c6-8763-7018-9ed0-36753414137a |
| null | null | null | glm5.3-flash | 0 | 1194318 | 22 | 166509 | 14049 | 1013760 | 0 | 9496 | 192832 | 111782 | 2026-12-04 | pi:reconstruct=01a242c7-2535-7018-9ed0-3677b2667709 |
| null | null | null | qwen4-35b-a3b | 0 | 21990843 | 159 | 910878 | 123149 | 20956816 | 0 | 93331 | 962927 | 0 | 2026-12-05 | pi:reconstruct=01a24460-f210-7191-a24f-5e9a26c06893 |
| 798-relay-leg-tier-model | null | null | glm5.3-flash | 0 | 17440788 | 127 | 1853268 | 63408 | 15524112 | 0 | 33050 | 1469695 | 0 | 2026-12-03 | pi:reconstruct=01a23cba-4df5-747d-8e68-f36c71806f53 |
| 798-relay-leg-tier-model | null | null | deepseek-v4-flash | 0 | 6819721 | 72 | 577941 | 24756 | 6217024 | 0 | 9545 | 278610 | 0 | 2026-12-03 | pi:reconstruct=01a23cd0-e814-747d-8e68-f37030326821 |
| 798-relay-leg-tier-model | null | null | deepseek-v4-flash | 0 | 3677903 | 49 | 232237 | 17714 | 3427952 | 0 | 5567 | 226038 | 0 | 2026-12-03 | pi:reconstruct=01a23cd4-66d9-747d-8e68-f373a1c1fb60 |
| 798-relay-leg-tier-model | null | null | deepseek-v4-flash | 0 | 15854863 | 125 | 503065 | 63766 | 15288032 | 0 | 28625 | 692072 | 0 | 2026-12-03 | pi:reconstruct=01a23cd6-1248-747d-8e68-f37567eaf71f |
| 798-relay-leg-tier-model | null | null | deepseek-v4-flash | 0 | 5139755 | 56 | 233977 | 26930 | 4878848 | 0 | 13147 | 290059 | 0 | 2026-12-03 | pi:reconstruct=01a23cdf-d19a-747d-8e68-f376114b70c9 |
| null | null | null | deepseek-v4-flash | 0 | 11466520 | 109 | 350051 | 34197 | 11082272 | 0 | 11606 | 617083 | 0 | 2026-12-03 | pi:reconstruct=01a23ce2-a548-747d-8e68-f379f81b7f32 |
| 798-relay-leg-tier-model | null | null | deepseek-v4-flash | 0 | 4609546 | 46 | 249705 | 22673 | 4337168 | 0 | 10370 | 325086 | 0 | 2026-12-03 | pi:reconstruct=01a23cfd-1251-747d-8e68-f37de0ed1b68 |
| 798-relay-leg-tier-model | null | null | deepseek-v4-flash | 0 | 14916278 | 113 | 413114 | 54156 | 14449008 | 0 | 27248 | 691766 | 0 | 2026-12-03 | pi:reconstruct=01a23d00-d4b0-747d-8e68-f37ff18104e9 |
| 798-relay-leg-tier-model | null | null | deepseek-v4-flash | 0 | 8602367 | 75 | 328817 | 42702 | 8230848 | 0 | 23460 | 396254 | 0 | 2026-12-03 | pi:reconstruct=01a23d20-b272-747d-8e68-f38413f98898 |
| 798-relay-leg-tier-model | null | null | deepseek-v4-flash | 0 | 11029331 | 98 | 350951 | 43260 | 10635120 | 0 | 15799 | 444991 | 0 | 2026-12-03 | pi:reconstruct=01a23d2d-9379-747d-8e68-f388f6810bc3 |
| 798-relay-leg-tier-model | null | null | deepseek-v4-flash | 0 | 20622059 | 142 | 759043 | 70520 | 19792496 | 0 | 35333 | 697614 | 0 | 2026-12-03 | pi:reconstruct=01a23d4e-3f0c-747d-8e68-f38d22de8b96 |
| 798-relay-leg-tier-model | null | null | deepseek-v4-flash | 0 | 3017626 | 31 | 144580 | 36054 | 2836992 | 0 | 28055 | 186609 | 24922 | 2026-12-03 | pi:reconstruct=01a23d4f-a3f7-77ca-82ee-b6a954ec30b9 |
| 798-relay-leg-tier-model | null | null | deepseek-v4-flash | 0 | 3421867 | 46 | 197190 | 26725 | 3197952 | 0 | 14128 | 162423 | 175539 | 2026-12-03 | pi:reconstruct=01a23d4f-a3f9-77ca-82ee-b6ab2676d932 |
| 798-relay-leg-tier-model | null | null | deepseek-v4-flash | 0 | 1826006 | 21 | 124164 | 21458 | 1680384 | 0 | 15016 | 115796 | 4069 | 2026-12-03 | pi:reconstruct=01a23d4f-a418-77ca-82ee-b6ac019e0584 |
| 798-relay-leg-tier-model | null | null | deepseek-v4-flash | 0 | 3340618 | 43 | 120684 | 28126 | 3191808 | 0 | 16327 | 159101 | 31768 | 2026-12-03 | pi:reconstruct=01a23d4f-a419-77ca-82ee-b6af6475c7c7 |
| 798-relay-leg-tier-model | null | null | deepseek-v4-flash | 0 | 892345 | 14 | 94186 | 24015 | 774144 | 0 | 17826 | 115538 | 609 | 2026-12-03 | pi:reconstruct=01a23d57-b94e-77ca-82ee-b6b0fff02c57 |
| null | null | null | glm5.3-flash | 0 | 26361286 | 191 | 2433979 | 72315 | 23854992 | 0 | 36652 | 1859381 | 0 | 2026-12-04 | pi:reconstruct=01a2423b-8eb6-7191-a24f-5e3c5a06056b |
| 816-doc-index-keyword-only | null | null | glm5.3-flash | 0 | 9077127 | 75 | 1212543 | 40152 | 7824432 | 0 | 26410 | 819483 | 0 | 2026-12-04 | pi:reconstruct=01a242b4-79d5-7191-a24f-5e4a123fc2fe |
| 816-doc-index-keyword-only | null | null | mimo-v2.6-flash | 0 | 12222351 | 82 | 383021 | 98274 | 11741056 | 0 | 76229 | 1131240 | 0 | 2026-12-04 | pi:reconstruct=01a24327-c9fd-7191-a24f-5e76877793bd |
| null | null | null | glm5.3-flash | 0 | 13843689 | 120 | 1475791 | 60186 | 12307712 | 0 | 26990 | 1055462 | 0 | 2026-12-04 | pi:reconstruct=01a24287-f9e3-7191-a24f-5e45894c2ac2 |
| null | null | null | deepseek-v4-flash | 0 | 9390757 | 94 | 213037 | 20088 | 9157632 | 0 | 1106 | 181556 | 0 | 2026-12-04 | pi:reconstruct=01a242b7-00ee-7191-a24f-5e4efe6442dd |
| null | null | null | deepseek-v4-flash | 0 | 199292628 | 680 | 941835 | 228041 | 198122752 | 0 | 1 | 1982301 | 0 | 2026-12-04 | pi:reconstruct=01a242bc-e17c-7191-a24f-5e568361f6fe |
| null | null | null | deepseek-v4-flash | 0 | 44421056 | 301 | 817112 | 47080 | 43556864 | 0 | 543 | 820552 | 0 | 2026-12-04 | pi:reconstruct=01a2432f-0979-7191-a24f-5e79a04bd860 |
| null | null | null | deepseek-v4-flash | 0 | 16775250 | 151 | 486113 | 36257 | 16252880 | 0 | 901 | 615045 | 0 | 2026-12-04 | pi:reconstruct=01a24349-ebaf-7191-a24f-5e81154eed86 |
| null | null | null | deepseek-v4-flash | 0 | 11097781 | 126 | 382328 | 25997 | 10689456 | 0 | 284 | 527084 | 0 | 2026-12-05 | pi:reconstruct=01a24398-18ef-7191-a24f-5e8a7a6bb167 |
| null | null | null | deepseek-v4-flash | 0 | 40318766 | 272 | 958899 | 75211 | 39284656 | 0 | 2081 | 905265 | 0 | 2026-12-05 | pi:reconstruct=01a243a9-424a-7191-a24f-5e8d62392c3b |
| null | null | null | deepseek-v4-flash | 0 | 3534019 | 38 | 204842 | 21401 | 3307776 | 0 | 0 | 111044 | 66798 | 2026-12-05 | pi:reconstruct=01a243aa-1583-7018-9ed0-36789558f751 |
| null | null | null | deepseek-v4-flash | 0 | 4161586 | 53 | 149821 | 15861 | 3995904 | 0 | 0 | 104916 | 766962 | 2026-12-05 | pi:reconstruct=01a243aa-1587-7018-9ed0-367b92c8f5fb |
| null | null | null | deepseek-v4-flash | 0 | 2556437 | 34 | 102661 | 13072 | 2440704 | 0 | 0 | 82429 | 308358 | 2026-12-05 | pi:reconstruct=01a243aa-1588-7018-9ed0-367c84d3ac47 |
| null | null | null | deepseek-v4-flash | 0 | 2014515 | 26 | 151190 | 6813 | 1856512 | 0 | 0 | 50406 | 14962 | 2026-12-05 | pi:reconstruct=01a243aa-160a-7018-9ed0-367edc41a8c3 |
| null | null | null | deepseek-v4-flash | 0 | 452735 | 8 | 51439 | 5008 | 396288 | 0 | 0 | 23100 | 256 | 2026-12-05 | pi:reconstruct=01a243b8-870b-7018-9ed0-3680f68854f1 |
| null | null | null | deepseek-v4-flash | 0 | 395114 | 9 | 12122 | 2832 | 380160 | 0 | 0 | 16875 | 439 | 2026-12-05 | pi:reconstruct=01a243b8-fc6d-7018-9ed0-3682d1effe4c |
| null | null | null | deepseek-v4-flash | 0 | 5203540 | 64 | 118727 | 14477 | 5070336 | 0 | 0 | 111147 | 43590 | 2026-12-05 | pi:reconstruct=01a243db-182a-7018-9ed0-36847ff8de7f |
| null | null | null | glm5.3-flash | 0 | 8098757 | 83 | 954842 | 36843 | 7107072 | 0 | 16678 | 701269 | 0 | 2026-12-04 | pi:reconstruct=01a24288-274b-7191-a24f-5e467fc611a6 |
| null | null | null | glm5.3-flash | 0 | 36455487 | 228 | 1861154 | 89261 | 34505072 | 0 | 51210 | 1725424 | 0 | 2026-12-04 | pi:reconstruct=01a242b6-9650-7191-a24f-5e4d64cab6cd |
| null | null | null | glm5.3-flash | 0 | 7053557 | 72 | 257314 | 31955 | 6764288 | 0 | 13231 | 576416 | 0 | 2026-12-04 | pi:reconstruct=01a242e4-021b-7191-a24f-5e67924c7b1d |
| null | null | null | glm5.3-flash | 0 | 7724045 | 86 | 696758 | 31063 | 6996224 | 0 | 13381 | 515320 | 0 | 2026-12-04 | pi:reconstruct=01a242ef-61d0-7191-a24f-5e6eaec710bb |
| null | null | null | glm5.3-flash | 0 | 12221430 | 103 | 953536 | 47158 | 11220736 | 0 | 25994 | 770835 | 0 | 2026-12-04 | pi:reconstruct=01a24332-2239-7191-a24f-5e7b1b82abce |
| null | null | null | mimo-v2.6-flash | 0 | 24886253 | 134 | 799807 | 133870 | 23952576 | 0 | 74065 | 2228404 | 0 | 2026-12-04 | pi:reconstruct=01a24343-dc5d-7191-a24f-5e7e5e435e4f |
| null | null | null | glm5.3-flash | 0 | 10597120 | 102 | 1513786 | 58886 | 9024448 | 0 | 25323 | 913417 | 0 | 2026-12-04 | pi:reconstruct=01a24288-67dd-7191-a24f-5e4877f8aa9f |
| null | null | null | glm5.3-flash | 0 | 11479244 | 86 | 1233384 | 69092 | 10176768 | 0 | 49222 | 1159263 | 0 | 2026-12-04 | pi:reconstruct=01a242be-568a-7191-a24f-5e586d647197 |
| null | null | null | glm5.3-flash | 0 | 9669360 | 85 | 870409 | 48055 | 8750896 | 0 | 26421 | 740248 | 0 | 2026-12-04 | pi:reconstruct=01a242d1-fbc7-7191-a24f-5e64fa237dcf |
| null | null | null | glm5.3-flash | 0 | 6296927 | 60 | 1022566 | 36121 | 5238240 | 0 | 18760 | 641634 | 0 | 2026-12-04 | pi:reconstruct=01a242f8-21ad-7191-a24f-5e7069917b2d |
| null | null | null | glm5.3-flash | 0 | 52651882 | 340 | 3314073 | 101201 | 49236608 | 0 | 50497 | 2442703 | 0 | 2026-12-04 | pi:reconstruct=01a24300-ec28-7191-a24f-5e72b1efec9a |
| null | null | null | qwen4-35b-a3b | 0 | 949188 | 19 | 35691 | 4793 | 908704 | 0 | 2263 | 53299 | 0 | 2026-12-05 | pi:reconstruct=01a24466-5124-7191-a24f-5e9f2187dc6c |
| null | null | null | qwen4-35b-a3b | 0 | 12115323 | 132 | 504661 | 43782 | 11566880 | 0 | 24678 | 488760 | 0 | 2026-12-05 | pi:reconstruct=01a2446b-11f1-7191-a24f-5ea555b6e260 |
| null | null | null | glm5.3-flash | 0 | 7146581 | 73 | 1245889 | 28596 | 5872096 | 0 | 11044 | 785893 | 0 | 2026-12-04 | pi:reconstruct=01a242ce-ff85-7191-a24f-5e624f8c02de |
| 822-fold-audit-pr-continuation | null | null | glm5.3-flash | 0 | 3389593 | 48 | 528461 | 19676 | 2841456 | 0 | 10696 | 614909 | 0 | 2026-12-04 | pi:reconstruct=01a242e7-58f9-7191-a24f-5e686f781c18 |
| null | null | null | glm5.3-flash | 0 | 36501081 | 214 | 2659536 | 88793 | 33752752 | 0 | 44488 | 1979689 | 0 | 2026-12-04 | pi:reconstruct=01a242ec-06f5-7191-a24f-5e6ce94f5a4f |
| null | null | null | glm5.3-flash | 0 | 21166674 | 201 | 2307696 | 68274 | 18790704 | 0 | 32721 | 1550840 | 0 | 2026-12-04 | pi:reconstruct=01a2433b-4c40-7191-a24f-5e7de815618d |
| 822-fold-audit-pr-continuation | null | null | glm5.3-flash | 0 | 1348972 | 23 | 383344 | 8956 | 956672 | 0 | 3672 | 160306 | 0 | 2026-12-05 | pi:reconstruct=01a243ca-ce73-7191-a24f-5e9200645a18 |
| null | null | null | deepseek-v4-flash | 0 | 56104188 | 304 | 549644 | 130128 | 55424416 | 0 | 46620 | 937585 | 0 | 2026-12-05 | pi:reconstruct=01a2465d-1ef7-7391-93fa-a48b48d0f65c |
| null | null | null | mimo-v2.6-flash | 0 | 15806933 | 93 | 344046 | 146343 | 15316544 | 0 | 0 | 4365779 | 0 | 2026-12-05 | pi:reconstruct=01a246fb-aa02-7391-93fa-a4966b2cdfa7 |
| null | null | null | deepseek-v4-flash | 0 | 31322667 | 185 | 903864 | 116339 | 30302464 | 0 | 58912 | 781985 | 0 | 2026-12-05 | pi:reconstruct=01a2465d-4f3b-7391-93fa-a48d9253eabd |
| null | null | null | mimo-v2.6-flash | 0 | 68689771 | 167 | 7183168 | 831499 | 60675104 | 0 | 332838 | 22972669 | 0 | 2026-12-05 | pi:reconstruct=01a246cb-afb2-7391-93fa-a491d3013dda |
| null | null | null | deepseek-v4-flash | 0 | 95883717 | 359 | 782943 | 227894 | 94872880 | 0 | 113725 | 1438647 | 0 | 2026-12-05 | pi:reconstruct=01a2465d-9141-7391-93fa-a48e793be89f |
| null | null | null | mimo-v2.6-flash | 0 | 125303132 | 291 | 26183304 | 2233428 | 96886400 | 0 | 923061 | 54268401 | 0 | 2026-12-05 | pi:reconstruct=01a246fb-057c-7391-93fa-a4943962fd7b |
| null | null | null | deepseek-v4-flash | 0 | 34688884 | 198 | 864966 | 114670 | 33709248 | 0 | 55080 | 733994 | 0 | 2026-12-05 | pi:reconstruct=01a246cd-0ee6-7391-93fa-a493e68fa60a |
| null | null | null | qwen4-35b-a3b | 0 | 4465781 | 55 | 561142 | 13007 | 3891632 | 0 | 390 | 290275 | 0 | 2026-12-05 | pi:reconstruct=01a2481e-a667-7391-93fa-a4a204b9d080 |
| null | null | null | mimo-v2.6-flash | 0 | 38086956 | 152 | 605815 | 262453 | 37218688 | 0 | 2895 | 6494436 | 0 | 2026-12-05 | pi:reconstruct=01a2483e-fc73-7391-93fa-a4a5779e0789 |
| null | null | null | deepseek-v4-flash | 0 | 23111871 | 148 | 603217 | 90478 | 22418176 | 0 | 51728 | 549961 | 0 | 2026-12-05 | pi:reconstruct=01a248a0-87bb-7391-93fa-a4b2e5c5f9a1 |
| null | null | null | deepseek-v4-flash | 0 | 12277071 | 109 | 497221 | 57354 | 11722496 | 0 | 30512 | 319148 | 0 | 2026-12-06 | pi:reconstruct=01a24bd6-01a6-7391-93fa-a4c7998c5406 |
| null | null | null | deepseek-v4-flash | 0 | 44322545 | 267 | 7108855 | 731066 | 36482624 | 0 | 363788 | 17900236 | 0 | 2026-12-06 | pi:reconstruct=01a24c0a-00b1-7391-93fa-a4c88d07c757 |
| null | null | null | glm5.3-flash | 0 | 3058374 | 39 | 519905 | 24805 | 2513664 | 0 | 11407 | 430946 | 0 | 2026-12-06 | pi:reconstruct=01a24d20-ee8f-7391-93fa-a4ca6742c4fa |
| 855-telemetry-analytics | null | null | glm5.3-flash | 0 | 17269298 | 155 | 1870624 | 43154 | 15355520 | 0 | 15498 | 767545 | 0 | 2026-12-06 | pi:reconstruct=01a24902-630e-7391-93fa-a4bfa7953ed9 |
| 855-telemetry-analytics | null | null | deepseek-v4-flash | 0 | 71181713 | 297 | 516163 | 177998 | 70487552 | 0 | 60468 | 1081162 | 0 | 2026-12-06 | pi:reconstruct=01a24d89-0459-7391-93fa-a4cf0286e098 |
| 855-telemetry-analytics | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 24254147 | 230 | 23324423 | 36028 | 893696 | 0 | 0 | 1274407 | 0 | 2026-12-12 | pi:reconstruct=01a26b1f-ea06-7515-a9d3-b9571a6b912f |
| 855-telemetry-analytics | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 159868010 | 922 | 159695139 | 172871 | 0 | 0 | 0 | 3082579 | 0 | 2026-12-12 | pi:reconstruct=01a26b61-ad2f-7515-a9d3-b9616f8b7706 |
| 855-telemetry-analytics | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 1641208 | 23 | 1626571 | 14637 | 0 | 0 | 0 | 258537 | 0 | 2026-12-12 | pi:reconstruct=01a26c3e-2e38-7515-a9d3-b998bff9f572 |
| 857-session-titles | null | null | deepseek-v4-flash | 0 | 51513084 | 249 | 880234 | 122002 | 50510848 | 0 | 60788 | 822331 | 0 | 2026-12-06 | pi:reconstruct=01a24dab-3ab3-7391-93fa-a4d9945278a5 |
| 857-session-titles | null | null | mimo-v2.6-flash | 0 | 36879261 | 172 | 595051 | 214786 | 36069424 | 0 | 9203 | 6624913 | 0 | 2026-12-07 | pi:reconstruct=01a24df4-1a52-7391-93fa-a4e0c920cca0 |
| null | null | null | deepseek-v4-flash | 0 | 282549487 | 705 | 1822718 | 281841 | 280444928 | 0 | 102449 | 2582669 | 0 | 2026-12-07 | pi:reconstruct=01a24dcf-fd16-7391-93fa-a4dd4815ff08 |
| null | null | null | mimo-v2.6-flash | 0 | 31633538 | 137 | 683411 | 185327 | 30764800 | 0 | 494 | 5792191 | 0 | 2026-12-07 | pi:reconstruct=01a24eb4-2885-7391-93fa-a4e987a72997 |
| null | null | null | glm5.3-flash | 0 | 35691054 | 261 | 2745692 | 65730 | 32879632 | 0 | 17676 | 1476508 | 0 | 2026-12-07 | pi:reconstruct=01a24ece-9a55-7391-93fa-a4f1f82549c2 |
| null | null | null | glm5.3-flash | 0 | 32475006 | 188 | 2211796 | 80810 | 30182400 | 0 | 42492 | 1723629 | 0 | 2026-12-07 | pi:reconstruct=01a250aa-36c1-7391-93fa-a4f7817385bc |
| null | null | null | deepseek-v4-flash | 0 | 51431884 | 324 | 980392 | 66564 | 50384928 | 0 | 1367 | 870131 | 0 | 2026-12-07 | pi:reconstruct=01a250cc-da3c-7391-93fa-a4f93cee264f |
| null | null | null | qwen4-35b-a3b | 0 | 666175 | 10 | 305270 | 1993 | 358912 | 0 | 167 | 67250 | 0 | 2026-12-07 | pi:reconstruct=01a25105-85a3-748b-9ba2-9898bd872d34 |
| null | null | null | glm5.3-flash | 0 | 28865541 | 192 | 1761510 | 92959 | 27011072 | 0 | 47975 | 1579241 | 0 | 2026-12-07 | pi:reconstruct=01a2511c-fab4-7391-93fa-a4fa0552b48e |
| null | null | null | glm5.3-flash | 0 | 15023322 | 126 | 1461320 | 61330 | 13500672 | 0 | 45791 | 1266285 | 0 | 2026-12-07 | pi:reconstruct=01a25132-5d3c-7391-93fa-a4ff0b7bdfa2 |
| null | null | null | deepseek-v4-flash | 0 | 31968670 | 187 | 287988 | 108202 | 31572480 | 0 | 55960 | 812386 | 0 | 2026-12-07 | pi:reconstruct=01a2517b-3fe7-7391-93fa-a505f3f4684b |
| null | null | null | deepseek-v4-flash | 0 | 16664279 | 124 | 288580 | 55699 | 16320000 | 0 | 32633 | 405629 | 0 | 2026-12-07 | pi:reconstruct=01a251cb-d850-7391-93fa-a51178614d52 |
| null | null | null | deepseek-v4-flash | 0 | 25303734 | 179 | 686933 | 83553 | 24533248 | 0 | 45702 | 651493 | 0 | 2026-12-07 | pi:reconstruct=01a251d5-a052-7391-93fa-a5192da02b2b |
| null | null | null | deepseek-v4-flash | 0 | 28606285 | 169 | 1068411 | 69058 | 27468816 | 0 | 33500 | 1053552 | 0 | 2026-12-07 | pi:reconstruct=01a252b6-f4c6-7391-93fa-a5320a348569 |
| null | null | null | deepseek-v4-flash | 0 | 23698851 | 160 | 525331 | 72304 | 23101216 | 0 | 38292 | 596582 | 0 | 2026-12-07 | pi:reconstruct=01a252c1-c418-7391-93fa-a534e1300fd9 |
| null | null | null | deepseek-v4-flash | 0 | 21573783 | 146 | 703163 | 70092 | 20800528 | 0 | 34851 | 541172 | 0 | 2026-12-08 | pi:reconstruct=01a252f5-fb1a-7391-93fa-a538e4198f07 |
| null | null | null | deepseek-v4-flash | 0 | 13638431 | 121 | 421219 | 46220 | 13170992 | 0 | 23207 | 402845 | 0 | 2026-12-08 | pi:reconstruct=01a2530a-c15e-7391-93fa-a53cbd75f9e6 |
| null | null | null | deepseek-v4-flash | 0 | 26372124 | 192 | 733593 | 93267 | 25545264 | 0 | 39817 | 732512 | 0 | 2026-12-08 | pi:reconstruct=01a25317-6aea-7391-93fa-a53e9cfe38a8 |
| null | null | null | deepseek-v4-flash | 0 | 18177416 | 158 | 675227 | 78269 | 17423920 | 0 | 43042 | 637229 | 0 | 2026-12-08 | pi:reconstruct=01a25390-0571-7391-93fa-a551de6d9741 |
| null | null | null | deepseek-v4-flash | 0 | 50232522 | 262 | 909128 | 132002 | 49191392 | 0 | 75848 | 916411 | 0 | 2026-12-08 | pi:reconstruct=01a253be-d004-7391-93fa-a558c2095f34 |
| null | null | null | deepseek-v4-flash | 0 | 6727730 | 68 | 302292 | 49758 | 6375680 | 0 | 38951 | 261934 | 116794 | 2026-12-08 | pi:reconstruct=01a253c0-07d5-72e4-af18-708b2b0448a8 |
| null | null | null | deepseek-v4-flash | 0 | 2857268 | 48 | 226225 | 29059 | 2601984 | 0 | 20887 | 156757 | 20706 | 2026-12-08 | pi:reconstruct=01a253c0-07de-72e4-af18-708dc21fc59d |
| null | null | null | deepseek-v4-flash | 0 | 8703055 | 96 | 297139 | 44956 | 8360960 | 0 | 25795 | 268604 | 944451 | 2026-12-08 | pi:reconstruct=01a253c0-2a4d-72e4-af18-708e7e9f3d33 |
| null | null | null | deepseek-v4-flash | 0 | 7241058 | 80 | 145914 | 38504 | 7056640 | 0 | 25273 | 231707 | 308524 | 2026-12-08 | pi:reconstruct=01a253c0-2a4f-72e4-af18-7090eeb9ff58 |
| null | null | null | deepseek-v4-flash | 0 | 21112229 | 138 | 545018 | 80875 | 20486336 | 0 | 47205 | 535460 | 0 | 2026-12-08 | pi:reconstruct=01a253ef-a7c0-7391-93fa-a56974b3be5a |
| null | null | null | deepseek-v4-flash | 0 | 34050091 | 206 | 749782 | 98101 | 33202208 | 0 | 54636 | 680004 | 0 | 2026-12-08 | pi:reconstruct=01a2540e-fd3c-7391-93fa-a571b5881cbc |
| null | null | null | deepseek-v4-flash | 0 | 11492895 | 92 | 174025 | 45910 | 11272960 | 0 | 31604 | 284460 | 24313 | 2026-12-08 | pi:reconstruct=01a25410-6188-72e4-af18-7093b1b8694e |
| null | null | null | deepseek-v4-flash | 0 | 5246916 | 55 | 215835 | 33961 | 4997120 | 0 | 26209 | 191843 | 16046 | 2026-12-08 | pi:reconstruct=01a25410-62f6-72e4-af18-709564cf9143 |
| null | null | null | deepseek-v4-flash | 0 | 9026733 | 85 | 262620 | 49617 | 8714496 | 0 | 29133 | 271543 | 424982 | 2026-12-08 | pi:reconstruct=01a25410-6430-72e4-af18-709749f02ac6 |
| null | null | null | deepseek-v4-flash | 0 | 3935458 | 50 | 106328 | 29578 | 3799552 | 0 | 20399 | 163460 | 54066 | 2026-12-08 | pi:reconstruct=01a25410-697c-72e4-af18-709806303d78 |
| null | null | null | deepseek-v4-flash | 0 | 1424116 | 23 | 55844 | 10960 | 1357312 | 0 | 3567 | 60029 | 8218 | 2026-12-08 | pi:reconstruct=01a25419-e8a6-72e4-af18-709c95ec7573 |
| null | null | null | deepseek-v4-flash | 0 | 569484 | 10 | 58972 | 13360 | 497152 | 0 | 8396 | 59034 | 566 | 2026-12-08 | pi:reconstruct=01a2541e-141a-72e4-af18-709eef349efa |
| null | null | null | deepseek-v4-flash | 0 | 729461 | 15 | 23533 | 6024 | 699904 | 0 | 2608 | 36470 | 1145 | 2026-12-08 | pi:reconstruct=01a2541f-f8c5-72e4-af18-70a0347db452 |
| null | null | null | deepseek-v4-flash | 0 | 41536423 | 210 | 613425 | 140774 | 40782224 | 0 | 71758 | 913017 | 0 | 2026-12-08 | pi:reconstruct=01a255eb-6f0b-7391-93fa-a583373aa45f |
| null | null | null | deepseek-v4-flash | 0 | 7804334 | 68 | 296027 | 53587 | 7454720 | 0 | 32681 | 294979 | 37324 | 2026-12-08 | pi:reconstruct=01a2562c-313c-72e4-af18-70a37c2bb951 |
| null | null | null | deepseek-v4-flash | 0 | 6503260 | 67 | 282682 | 40226 | 6180352 | 0 | 22445 | 231233 | 78627 | 2026-12-08 | pi:reconstruct=01a2562c-31e6-72e4-af18-70a5930f79da |
| null | null | null | deepseek-v4-flash | 0 | 18995671 | 117 | 378742 | 70753 | 18546176 | 0 | 41997 | 417294 | 697457 | 2026-12-08 | pi:reconstruct=01a25636-2f2d-72e4-af18-70a72a708974 |
| null | null | null | deepseek-v4-flash | 0 | 6170204 | 60 | 252673 | 55899 | 5861632 | 0 | 34146 | 276795 | 46952 | 2026-12-08 | pi:reconstruct=01a2564b-e116-72e4-af18-70a8ba61bf33 |
| null | null | null | qwen3.6 | 0 | 188729 | 5 | 51601 | 888 | 136240 | 0 | 0 | 12269 | 2340 | 2026-12-08 | pi:reconstruct=01a25664-6756-72e4-af18-70aa50ca984c |
| null | null | null | qwen4-35b-a3b | 0 | 23204299 | 233 | 473261 | 35726 | 22695312 | 0 | 0 | 735434 | 0 | 2026-12-08 | pi:reconstruct=01a25667-98b0-7391-93fa-a59e80a07c84 |
| null | null | null | deepseek-v4-flash | 0 | 89991820 | 313 | 905398 | 180694 | 88905728 | 0 | 83062 | 1340307 | 0 | 2026-12-07 | pi:reconstruct=01a2514c-72f4-7391-93fa-a500fa73843a |
| null | null | null | glm5.3-flash | 0 | 33752699 | 197 | 2145826 | 193833 | 31413040 | 0 | 127666 | 2223092 | 0 | 2026-12-07 | pi:reconstruct=01a251bf-3a96-7391-93fa-a50cf73f0747 |
| null | null | null | deepseek-v4-flash | 0 | 53673730 | 251 | 489392 | 164994 | 53019344 | 0 | 86907 | 1039534 | 0 | 2026-12-07 | pi:reconstruct=01a251d4-8b02-7391-93fa-a51505ce38b8 |
| 870-performance-patterns-skill | null | null | mimo-v2.6-flash | 0 | 60604769 | 277 | 875893 | 273676 | 59455200 | 0 | 11072 | 7360490 | 0 | 2026-12-07 | pi:reconstruct=01a25236-cc11-7391-93fa-a52615fbc537 |
| 871-advanced-typescript-patterns | null | null | deepseek-v4-flash | 0 | 48605030 | 228 | 500771 | 156227 | 47948032 | 0 | 75963 | 918952 | 0 | 2026-12-07 | pi:reconstruct=01a251d4-f78c-7391-93fa-a516e30c6504 |
| 871-advanced-typescript-patterns | null | null | mimo-v2.6-flash | 0 | 57428668 | 241 | 965272 | 280660 | 56182736 | 0 | 23030 | 7175214 | 0 | 2026-12-07 | pi:reconstruct=01a25244-facc-7391-93fa-a52ddfc0bc07 |
| 874-typebox-pin-drift | null | null | qwen4-35b-a3b | 0 | 23189191 | 175 | 1336452 | 69123 | 21783616 | 0 | 35985 | 1343226 | 0 | 2026-12-07 | pi:reconstruct=01a25216-5a80-7391-93fa-a5240986ba7a |
| null | null | null | mimo-v2.6-flash | 0 | 22068769 | 146 | 1045410 | 136271 | 20887088 | 0 | 0 | 4205791 | 0 | 2026-12-08 | pi:reconstruct=01a25307-ff1f-7391-93fa-a53a5eace680 |
| null | null | null | qwen4-35b-a3b | 0 | 1420639246 | 8969 | 4591309 | 1045521 | 1415002416 | 0 | 0 | 30854518 | 0 | 2026-12-08 | pi:reconstruct=01a253c4-c40f-7391-93fa-a55cdc2a539f |
| 874-typebox-pin-drift | null | null | qwen3.6 | 0 | 2695721 | 49 | 126147 | 7638 | 2561936 | 0 | 0 | 103388 | 0 | 2026-12-08 | pi:reconstruct=01a2565a-e899-7391-93fa-a59908320b26 |
| 861-runner-contract-two-step-resolution | null | null | deepseek-v4-flash | 0 | 31238935 | 208 | 386787 | 97716 | 30754432 | 0 | 42699 | 660104 | 0 | 2026-12-08 | pi:reconstruct=01a25688-776b-73b0-a965-b4d85a5bb3b7 |
| null | null | null | mimo-v2.6-flash | 0 | 32767864 | 165 | 387386 | 185582 | 32194896 | 0 | 0 | 4829221 | 0 | 2026-12-08 | pi:reconstruct=01a25712-0c82-73b0-a965-b4f87cb62a6d |
| null | null | null | deepseek-v4-flash | 0 | 81044783 | 305 | 971783 | 176408 | 79896592 | 0 | 76755 | 1192657 | 0 | 2026-12-08 | pi:reconstruct=01a25688-dfe7-73b0-a965-b4db813a1172 |
| null | null | null | mimo-v2.6-flash | 0 | 35486776 | 180 | 450894 | 180906 | 34854976 | 0 | 0 | 4831980 | 0 | 2026-12-08 | pi:reconstruct=01a2570b-1a61-73b0-a965-b4f579703c45 |
| 886-dimension-regression-refusal | null | null | deepseek-v4-flash | 0 | 27891570 | 175 | 467778 | 89648 | 27334144 | 0 | 37762 | 587673 | 0 | 2026-12-08 | pi:reconstruct=01a25689-06fd-73b0-a965-b4dd7b883f8e |
| 886-dimension-regression-refusal | null | null | mimo-v2.6-flash | 0 | 35477713 | 164 | 478568 | 202857 | 34796288 | 0 | 0 | 5655140 | 0 | 2026-12-08 | pi:reconstruct=01a256dd-b6e3-73b0-a965-b4edc6a5ca13 |
| 823-fused-inline-review | null | null | deepseek-v4-flash | 0 | 97811443 | 377 | 1019665 | 161378 | 96630400 | 0 | 63885 | 1202101 | 0 | 2026-12-08 | pi:reconstruct=01a25771-c0ac-73b0-a965-b50865e518bc |
| 823-fused-inline-review | null | null | glm5.3-flash | 0 | 34168561 | 239 | 3070839 | 72266 | 31025456 | 0 | 38988 | 1620088 | 0 | 2026-12-09 | pi:reconstruct=01a2581c-4815-73b0-a965-b519f68f589f |
| null | null | null | deepseek-v4-flash | 0 | 23902411 | 154 | 777976 | 99283 | 23025152 | 0 | 52339 | 596666 | 0 | 2026-12-09 | pi:reconstruct=01a25834-7c82-73b0-a965-b527b9202ba6 |
| null | null | null | mimo-v2.6-flash | 0 | 40446679 | 267 | 837045 | 195298 | 39414336 | 0 | 5790 | 5693963 | 0 | 2026-12-09 | pi:reconstruct=01a2585b-70d6-73b0-a965-b5313b95fce1 |
| null | null | null | deepseek-v4-flash | 0 | 34218486 | 205 | 652020 | 129026 | 33437440 | 0 | 60773 | 766182 | 0 | 2026-12-09 | pi:reconstruct=01a25834-e2c9-73b0-a965-b528797b26c9 |
| null | null | null | deepseek-v4-flash | 0 | 53425578 | 312 | 976238 | 306476 | 52142864 | 0 | 53958 | 6235648 | 0 | 2026-12-09 | pi:reconstruct=01a2589b-7e29-73b0-a965-b53c3f8d50e6 |
| null | null | null | deepseek-v4-flash | 0 | 29276444 | 189 | 632790 | 98022 | 28545632 | 0 | 41884 | 673290 | 0 | 2026-12-09 | pi:reconstruct=01a25835-24f6-73b0-a965-b52aad90fda8 |
| null | null | null | mimo-v2.6-flash | 0 | 42589381 | 200 | 752858 | 240971 | 41595552 | 0 | 16678 | 6472879 | 0 | 2026-12-09 | pi:reconstruct=01a25886-76fb-73b0-a965-b53826a01e28 |
| null | null | null | deepseek-v4-flash | 0 | 30171250 | 174 | 578514 | 159136 | 29433600 | 0 | 108906 | 846850 | 0 | 2026-12-09 | pi:reconstruct=01a25944-b2a4-73b0-a965-b55af19ff56b |
| 890-contributor-route | null | null | deepseek-v4-flash | 0 | 48769182 | 241 | 684699 | 119559 | 47964924 | 0 | 51573 | 1293899 | 0 | 2026-12-09 | pi:reconstruct=01a25983-374c-7686-9bcd-1817e0d29719 |
| 890-contributor-route | null | null | mimo-v2.6-flash | 0 | 58362363 | 263 | 26289409 | 224842 | 31848112 | 0 | 0 | 6669645 | 0 | 2026-12-09 | pi:reconstruct=01a25b34-87fb-7686-9bcd-1822daf1b40b |
| 890-contributor-route | null | null | qwen3.6 | 0 | 1464380 | 28 | 154937 | 5731 | 1303712 | 0 | 0 | 78386 | 15412 | 2026-12-09 | pi:reconstruct=01a25d1c-39f6-7549-8225-12bf58e2dccd |
| 882-corpus-delta-timeout-bound | null | null | deepseek-v4-flash | 0 | 31664612 | 183 | 581612 | 138776 | 30944224 | 0 | 73960 | 1064793 | 0 | 2026-12-09 | pi:reconstruct=01a25983-d911-7686-9bcd-1818d9ca829a |
| 882-corpus-delta-timeout-bound | null | null | mimo-v2.6-flash | 0 | 44110066 | 234 | 9404584 | 198362 | 34507120 | 0 | 0 | 5857361 | 0 | 2026-12-09 | pi:reconstruct=01a25b34-53d4-7686-9bcd-1820920c39c8 |
| 892-dimension-regression-wrapped-log | null | null | deepseek-v4-flash | 0 | 35393887 | 219 | 862605 | 110642 | 34420640 | 0 | 49061 | 999638 | 0 | 2026-12-09 | pi:reconstruct=01a25984-4431-7686-9bcd-181b1c07176e |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 135475840 | 570 | 108324114 | 224430 | 26927296 | 0 | 0 | 6517877 | 0 | 2026-12-09 | pi:reconstruct=01a25b3f-07d9-7686-9bcd-182928b9e338 |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 19807648 | 187 | 19769042 | 38606 | 0 | 0 | 0 | 758951 | 0 | 2026-12-10 | pi:reconstruct=01a25d74-2731-7423-9d87-6c335a27985a |
| null | null | null | deepseek-v4-flash | 0 | 33652703 | 208 | 677030 | 115449 | 32860224 | 0 | 44876 | 1004507 | 0 | 2026-12-09 | pi:reconstruct=01a25984-7f78-7686-9bcd-181d2dfe5356 |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 75038815 | 373 | 59198309 | 164970 | 15675536 | 0 | 0 | 4348019 | 0 | 2026-12-09 | pi:reconstruct=01a25b33-afdf-7686-9bcd-181fce27c1c6 |
| null | null | null | unlimited:qwen/qwen4-35b | 0 | 18035350 | 123 | 17324411 | 255467 | 455472 | 0 | 247 | 1853291 | 0 | 2026-12-09 | pi:reconstruct=01a25cbf-a40b-70ae-a665-c257039afa1f |
| null | null | null | deepseek-v4-flash | 0 | 19530586 | 150 | 581107 | 83991 | 18865488 | 0 | 48388 | 563486 | 0 | 2026-12-09 | pi:reconstruct=01a25d0f-d575-7432-b67d-ed8e2dcc1a3a |
| 873-nan-fleet-billing-recut | null | null | deepseek-v4-flash | 0 | 62108953 | 249 | 543544 | 170817 | 61394592 | 0 | 76563 | 1020282 | 0 | 2026-12-10 | pi:reconstruct=01a25ddf-40e5-7423-9d87-6c55d74748a5 |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 74070637 | 371 | 73967587 | 103050 | 0 | 0 | 0 | 16156041 | 0 | 2026-12-10 | pi:reconstruct=01a25e59-802c-7423-9d87-6c56f42f4869 |
| null | null | null | deepseek-v4-flash | 0 | 61885516 | 357 | 5743270 | 166758 | 55975488 | 0 | 60442 | 12163367 | 0 | 2026-12-10 | pi:reconstruct=01a25e59-df19-7423-9d87-6c59cc1b7640 |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 53074243 | 318 | 52692762 | 111097 | 270384 | 0 | 636 | 1314039 | 0 | 2026-12-10 | pi:reconstruct=01a2610d-347c-728f-a8eb-7099765e89df |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 34056839 | 229 | 32995977 | 388046 | 672816 | 0 | 671 | 3150496 | 0 | 2026-12-10 | pi:reconstruct=01a26179-7264-724b-bccc-0ab93a4ce9d0 |
| 875-pi-nan-provider-pin-drift | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 938107 | 17 | 520098 | 3001 | 415008 | 0 | 375 | 53519 | 0 | 2026-12-10 | pi:reconstruct=01a261cf-e305-724b-bccc-0acd72d35f3a |
| null | null | null | unlimited:qwen/qwen4-35b | 0 | 60120231 | 380 | 31964063 | 225640 | 27930528 | 0 | 44962 | 11785830 | 0 | 2026-12-10 | pi:reconstruct=01a25e72-1308-7423-9d87-6c61a4114fa5 |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 2603738 | 35 | 2023570 | 35208 | 544960 | 0 | 352 | 224282 | 0 | 2026-12-10 | pi:reconstruct=01a26211-07d3-724b-bccc-0af75563bdaa |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 52027121 | 350 | 51908015 | 119106 | 0 | 0 | 0 | 1534562 | 0 | 2026-12-10 | pi:reconstruct=01a26215-eab1-724b-bccc-0af842c1a594 |
| 910-corpus-sweep-lineage | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 43525431 | 319 | 43079508 | 137811 | 308112 | 0 | 942 | 2561171 | 0 | 2026-12-10 | pi:reconstruct=01a26177-7ffa-724b-bccc-0ab54ee12825 |
| 915-config-validation-fail-fast | null | null | deepseek-v4-flash | 0 | 66061905 | 325 | 556733 | 132356 | 65372816 | 0 | 61955 | 1035375 | 0 | 2026-12-10 | pi:reconstruct=01a26205-9a74-724b-bccc-0ae769448dda |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 60551609 | 413 | 59874426 | 339727 | 337456 | 0 | 524 | 2509023 | 0 | 2026-12-10 | pi:reconstruct=01a2624d-1fed-724b-bccc-0b0cd3d97aaf |
| 916-roadmap-check-malformed-rows | null | null | deepseek-v4-flash | 0 | 21388862 | 138 | 594568 | 103782 | 20690512 | 0 | 57980 | 596813 | 0 | 2026-12-10 | pi:reconstruct=01a26205-f254-724b-bccc-0ae95f26b02c |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 97656329 | 498 | 73656768 | 310537 | 23689024 | 0 | 1121 | 4343832 | 0 | 2026-12-10 | pi:reconstruct=01a26234-c122-724b-bccc-0b077cd6b6a1 |
| 917-unit-doc-strict-fence-parse | null | null | deepseek-v4-flash | 0 | 48625909 | 268 | 479810 | 129395 | 48016704 | 0 | 59348 | 892668 | 0 | 2026-12-10 | pi:reconstruct=01a26206-770b-724b-bccc-0aebf7c45553 |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 171745098 | 792 | 129345570 | 158248 | 42241280 | 0 | 0 | 3981174 | 0 | 2026-12-11 | pi:reconstruct=01a2635c-c89f-724b-bccc-0b1af81e85d4 |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 1315377 | 25 | 1185378 | 4239 | 125760 | 0 | 424 | 72968 | 0 | 2026-12-11 | pi:reconstruct=01a266aa-81e5-765e-80eb-5bc20417ec7e |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 29351289 | 258 | 28135289 | 46432 | 1169568 | 0 | 681 | 1018251 | 0 | 2026-12-11 | pi:reconstruct=01a26559-1755-724b-bccc-0b2efb32256b |
| 928-fixes-table-key-cell-placeholder | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 316678 | 7 | 315259 | 1419 | 0 | 0 | 0 | 23157 | 0 | 2026-12-11 | pi:reconstruct=01a2656a-df54-724b-bccc-0b3b1e4d8e4e |
| 928-fixes-table-key-cell-placeholder | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 6998033 | 90 | 6565268 | 21949 | 410816 | 0 | 196 | 415964 | 0 | 2026-12-11 | pi:reconstruct=01a2656f-9dc3-724b-bccc-0b3f41ad8c11 |
| 935-journal-write-time-redaction | null | null | deepseek-v4-flash | 0 | 49520411 | 238 | 765342 | 142653 | 48612416 | 0 | 70554 | 997478 | 0 | 2026-12-11 | pi:reconstruct=01a26640-907c-765e-80eb-5ba9491ee1bb |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 37594768 | 274 | 35892621 | 136435 | 1565712 | 0 | 983 | 1749105 | 0 | 2026-12-11 | pi:reconstruct=01a26698-cdd1-765e-80eb-5bbc05a3f1a0 |
| 905-pi-host-delta-skill | null | null | deepseek-v4-flash | 0 | 12379057 | 115 | 288332 | 48741 | 12041984 | 0 | 19978 | 321587 | 0 | 2026-12-12 | pi:reconstruct=01a26800-eb1c-7515-a9d3-b8e16d97376d |
| 905-pi-host-delta-skill | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 72181176 | 513 | 70564166 | 203122 | 1413888 | 0 | 0 | 2079940 | 0 | 2026-12-12 | pi:reconstruct=01a2683b-6f44-7515-a9d3-b8e3e0c763c7 |
| 905-pi-host-delta-skill | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 13935183 | 131 | 12831374 | 73409 | 1030400 | 0 | 0 | 753212 | 0 | 2026-12-12 | pi:reconstruct=01a26874-b862-7515-a9d3-b8f199b4a924 |
| null | null | null | deepseek-v4.1-flash-1017 | 0 | 0 | 1 | 0 | 0 | 0 | 0 | 0 | 271 | 0 | 2026-12-12 | pi:reconstruct=01a268ae-29d1-7515-a9d3-b8fe7122e5e2 |
| 905-pi-host-delta-skill | null | null | deepseek-v4-flash | 0 | 20891285 | 124 | 635847 | 82510 | 20172928 | 0 | 34073 | 520283 | 0 | 2026-12-12 | pi:reconstruct=01a268af-018b-7515-a9d3-b90097c11b48 |
| 905-pi-host-delta-skill | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 137314239 | 806 | 134909984 | 146335 | 2257920 | 0 | 0 | 2591604 | 0 | 2026-12-12 | pi:reconstruct=01a268d9-91b0-7515-a9d3-b91007233d81 |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 8859587 | 111 | 7331938 | 12641 | 1515008 | 0 | 0 | 329411 | 0 | 2026-12-12 | pi:reconstruct=01a26aff-4c71-7515-a9d3-b9491f153c81 |
| null | null | null | deepseek-v4-flash | 0 | 30410216 | 194 | 585327 | 121721 | 29703168 | 0 | 66987 | 698550 | 0 | 2026-12-12 | pi:reconstruct=01a268f4-e9c1-7515-a9d3-b934ec4c73fc |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 27491013 | 253 | 22042141 | 86952 | 5361920 | 0 | 16636 | 1402728 | 0 | 2026-12-12 | pi:reconstruct=01a26aa2-34cd-7515-a9d3-b93d0ef77745 |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 11037904 | 130 | 328051 | 19933 | 10689920 | 0 | 0 | 355607 | 0 | 2026-12-13 | pi:reconstruct=01a27040-189b-7774-97b1-2a1a691f7618 |
| null | null | null | deepseek-v4-flash | 0 | 135373759 | 371 | 23063665 | 314574 | 111995520 | 0 | 137400 | 2006035 | 0 | 2026-12-12 | pi:reconstruct=01a26b1e-59c4-7515-a9d3-b954f3927907 |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 134172073 | 967 | 132153330 | 574647 | 1444096 | 0 | 1461 | 4073189 | 0 | 2026-12-12 | pi:reconstruct=01a26b47-33e6-7515-a9d3-b95d24c10d9c |
| null | null | null | subscription:amazon/ergo-1.0 | 0 | 43193831 | 194 | 32144542 | 361801 | 10687488 | 0 | 7771 | 1938934 | 0 | 2026-12-12 | pi:reconstruct=01a26c4b-2e81-7515-a9d3-b99b8660c1eb |
| null | null | null | deepseek-v4-flash | 0 | 8152744 | 102 | 418072 | 29968 | 7704704 | 0 | 10898 | 253362 | 0 | 2026-12-13 | pi:reconstruct=01a26dc5-5070-706a-97c1-3be00bd6e56a |
| null | null | null | qwen4-35b-a3b | 0 | 4207477 | 56 | 126105 | 7900 | 4073472 | 0 | 568 | 131051 | 0 | 2026-12-13 | pi:reconstruct=01a2702d-8fc1-7774-97b1-2a125d2a8aeb |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 18582142 | 188 | 267910 | 101688 | 18212544 | 0 | 0 | 716375 | 0 | 2026-12-13 | pi:reconstruct=01a2712f-ca38-777e-8e21-262ff13a1964 |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 29084986 | 271 | 25234946 | 215864 | 3634176 | 0 | 0 | 1137551 | 0 | 2026-12-13 | pi:reconstruct=01a26d5f-131c-7515-a9d3-b9af9b65ad80 |
| null | null | null | deepseek-v4-flash | 0 | 21567460 | 189 | 419180 | 41848 | 21106432 | 0 | 3251 | 400097 | 0 | 2026-12-13 | pi:reconstruct=01a26da1-6c20-7515-a9d3-b9bb6565c842 |
| null | null | null | deepseek-v4-flash | 0 | 12022385 | 117 | 206446 | 34307 | 11781632 | 0 | 1625 | 253773 | 0 | 2026-12-13 | pi:reconstruct=01a26da9-2f82-7515-a9d3-b9bc552dc2d4 |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 1819130 | 27 | 943985 | 10377 | 864768 | 0 | 0 | 123369 | 0 | 2026-12-13 | pi:reconstruct=01a26dac-f843-7515-a9d3-b9c0f4badece |
| null | null | null | deepseek-v4-flash | 0 | 19195738 | 179 | 1998893 | 58925 | 17137920 | 0 | 24813 | 499175 | 0 | 2026-12-13 | pi:reconstruct=01a26dae-bce0-7515-a9d3-b9c5d7ff96f6 |
| null | null | null | qwen4-35b-a3b | 0 | 1832661 | 37 | 52175 | 4230 | 1776256 | 0 | 0 | 85724 | 0 | 2026-12-13 | pi:reconstruct=01a270dc-e585-7774-97b1-2a22378f3328 |
| null | null | null | deepseek-v4-flash | 0 | 16820045 | 122 | 329993 | 66628 | 16423424 | 0 | 40897 | 380571 | 0 | 2026-12-13 | pi:reconstruct=01a27177-6c44-777e-8e21-263d006add70 |
| null | null | null | deepseek-v4-flash | 0 | 2467163 | 35 | 187918 | 19277 | 2259968 | 0 | 11138 | 88988 | 10698 | 2026-12-13 | pi:reconstruct=01a27178-76d9-7335-9078-247a4e189427 |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 22634845 | 235 | 400604 | 235393 | 21998848 | 0 | 0 | 3350579 | 0 | 2026-12-13 | pi:reconstruct=01a2718a-52d3-777e-8e21-2641ea89c386 |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 5853496 | 62 | 224838 | 35314 | 5593344 | 0 | 0 | 465386 | 0 | 2026-12-14 | pi:reconstruct=01a271e4-e563-777e-8e21-265dc613baf7 |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 1301079 | 26 | 55691 | 3532 | 1241856 | 0 | 0 | 81447 | 22617 | 2026-12-14 | pi:reconstruct=01a271e7-119d-7335-9078-247ed55d6469 |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 844146 | 16 | 25878 | 7004 | 811264 | 0 | 0 | 92383 | 3039 | 2026-12-14 | pi:reconstruct=01a271e8-dd51-7335-9078-2480fbb61c79 |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 337583 | 8 | 15621 | 3754 | 318208 | 0 | 0 | 44451 | 317 | 2026-12-14 | pi:reconstruct=01a271eb-2e31-7335-9078-248261695a25 |
| null | null | null | deepseek-v4-flash | 0 | 13964646 | 109 | 509401 | 63885 | 13391360 | 0 | 40537 | 371214 | 0 | 2026-12-13 | pi:reconstruct=01a27189-e0e9-777e-8e21-263fbf49e9b5 |
| null | null | null | deepseek-v4-flash | 0 | 37591941 | 212 | 331921 | 108532 | 37151488 | 0 | 40044 | 628292 | 0 | 2026-12-13 | pi:reconstruct=01a27191-bd56-777e-8e21-264820e94b6a |
| 913-worktree-guard-scoping | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 59714862 | 377 | 264682 | 112004 | 59338176 | 0 | 0 | 1339309 | 0 | 2026-12-14 | pi:reconstruct=01a271f3-4dcf-777e-8e21-265ef62143a3 |
| 925-roadmap-upsert-notes-preservation | null | null | deepseek-v4-flash | 0 | 28115277 | 173 | 438211 | 102026 | 27575040 | 0 | 49579 | 560725 | 0 | 2026-12-13 | pi:reconstruct=01a2718a-6478-777e-8e21-2643f72f44bf |
| 925-roadmap-upsert-notes-preservation | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 20819668 | 203 | 251920 | 54660 | 20513088 | 0 | 0 | 647927 | 0 | 2026-12-14 | pi:reconstruct=01a271f3-a678-777e-8e21-2660ceeae233 |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 546698 | 12 | 43231 | 2091 | 501376 | 0 | 0 | 37219 | 0 | 2026-12-14 | pi:reconstruct=01a2723d-eff8-777e-8e21-266c49f4c080 |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 100734609 | 571 | 803011 | 114894 | 99816704 | 0 | 0 | 1927997 | 0 | 2026-12-13 | pi:reconstruct=01a2718a-c651-777e-8e21-26445fc67f65 |
| null | null | null | deepseek-v4-flash | 0 | 40598243 | 284 | 603998 | 64645 | 39929600 | 0 | 0 | 684763 | 0 | 2026-12-13 | pi:reconstruct=01a271ab-4c5e-777e-8e21-264a3ed72e06 |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 1517616 | 26 | 125017 | 12375 | 1380224 | 0 | 0 | 199541 | 0 | 2026-12-14 | pi:reconstruct=01a2723d-5617-777e-8e21-266a1503ec4b |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 16191361 | 164 | 528671 | 74402 | 15588288 | 0 | 11399 | 984870 | 0 | 2026-12-14 | pi:reconstruct=01a274f5-e01d-7534-979f-a2fb347a4ec8 |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 854821 | 13 | 83223 | 20238 | 751360 | 0 | 0 | 270697 | 2979 | 2026-12-14 | pi:reconstruct=01a27520-f158-738a-a64a-848c54a15c2c |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 1608222 | 31 | 26970 | 14788 | 1566464 | 0 | 0 | 268652 | 104115 | 2026-12-14 | pi:reconstruct=01a27525-58e5-738a-a64a-848e0ad9e15d |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 37892607 | 287 | 838174 | 78305 | 36976128 | 0 | 0 | 1255377 | 0 | 2026-12-14 | pi:reconstruct=01a2755b-0225-7534-979f-a325a103dafd |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 168810027 | 971 | 2330506 | 281441 | 166198080 | 0 | 2334 | 4975434 | 0 | 2026-12-14 | pi:reconstruct=01a2756c-e936-7534-979f-a3286442315f |
| null | null | null | glm5.3-flash | 0 | 22342340 | 165 | 2862984 | 116796 | 19362560 | 0 | 83137 | 2135524 | 0 | 2026-12-14 | pi:reconstruct=01a27679-07be-70f1-a30e-5fd8b58f38e4 |
| 919-ac-discriminated-at | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 60319579 | 336 | 274879 | 85596 | 59959104 | 0 | 0 | 1183889 | 0 | 2026-12-14 | pi:reconstruct=01a2720e-1f13-777e-8e21-26664c6b7ab1 |
| 919-ac-discriminated-at | null | null | deepseek-v4-flash | 0 | 27153827 | 210 | 344152 | 54091 | 26755584 | 0 | 0 | 513249 | 0 | 2026-12-14 | pi:reconstruct=01a27249-e284-777e-8e21-267565514a76 |
| 919-ac-discriminated-at | null | null | deepseek-v4-flash | 0 | 11615603 | 109 | 193837 | 22342 | 11399424 | 0 | 0 | 301014 | 0 | 2026-12-14 | pi:reconstruct=01a2727c-806a-777e-8e21-268809236dcf |
| 919-ac-discriminated-at | null | null | deepseek-v4-flash | 0 | 7494843 | 96 | 169015 | 25220 | 7300608 | 0 | 0 | 223942 | 0 | 2026-12-14 | pi:reconstruct=01a272a7-5bb0-777e-8e21-268bac97c894 |
| 919-ac-discriminated-at | null | null | deepseek-v4-flash | 0 | 21242683 | 188 | 301223 | 30868 | 20910592 | 0 | 0 | 374625 | 0 | 2026-12-14 | pi:reconstruct=01a272b2-90a4-777e-8e21-268cac527fd6 |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 53574344 | 327 | 1413336 | 93872 | 52067136 | 0 | 0 | 1272809 | 0 | 2026-12-14 | pi:reconstruct=01a27270-82e8-777e-8e21-2682b809677e |
| null | null | null | deepseek-v4-flash | 0 | 10859502 | 107 | 447252 | 27226 | 10385024 | 0 | 0 | 290359 | 0 | 2026-12-14 | pi:reconstruct=01a274ef-0562-76f8-a551-c5611febb070 |
| null | null | null | deepseek-v4-flash | 0 | 28662713 | 209 | 668346 | 81983 | 27912384 | 0 | 0 | 636411 | 0 | 2026-12-14 | pi:reconstruct=01a274ff-fc5d-7534-979f-a2fefd540751 |
| null | null | null | deepseek-v4-flash | 0 | 5745520 | 65 | 159817 | 18727 | 5566976 | 0 | 0 | 180277 | 0 | 2026-12-14 | pi:reconstruct=01a2751f-0b16-7534-979f-a311ebf6effd |
| null | null | null | deepseek-v4-flash | 0 | 9571628 | 100 | 169756 | 23568 | 9378304 | 0 | 0 | 220596 | 0 | 2026-12-14 | pi:reconstruct=01a27521-8745-7534-979f-a3175d38ae08 |
| null | null | null | deepseek-v4-flash | 0 | 35653474 | 264 | 388564 | 87438 | 35177472 | 0 | 39484 | 782533 | 0 | 2026-12-14 | pi:reconstruct=01a27565-3552-7534-979f-a3273abc96c7 |
| 947-telemetry-unit-attribution | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 16893694 | 153 | 282773 | 49641 | 16561280 | 0 | 0 | 566023 | 0 | 2026-12-14 | pi:reconstruct=01a27506-d774-7534-979f-a30383189e54 |
| null | null | null | deepseek-v4-flash | 0 | 9551925 | 92 | 244973 | 32072 | 9274880 | 0 | 0 | 299935 | 0 | 2026-12-14 | pi:reconstruct=01a2751e-eef9-7534-979f-a30ea9411ea3 |
| null | null | null | deepseek-v4-flash | 0 | 31334277 | 251 | 270023 | 42814 | 31021440 | 0 | 0 | 611895 | 0 | 2026-12-14 | pi:reconstruct=01a2752a-792e-7534-979f-a31baaec65d3 |
| 947-telemetry-unit-attribution | null | null | deepseek-v4-flash | 0 | 11262871 | 105 | 230640 | 21927 | 11010304 | 0 | 0 | 250566 | 0 | 2026-12-14 | pi:reconstruct=01a27588-5dca-7534-979f-a334d1c98b2c |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 150826146 | 619 | 2516260 | 125374 | 148184512 | 0 | 30317 | 4875393 | 0 | 2026-12-14 | pi:reconstruct=01a275ea-445f-7534-979f-a34b2db28148 |
| null | null | null | deepseek-v4-flash | 0 | 82315253 | 371 | 766801 | 96036 | 81452416 | 0 | 0 | 1032781 | 0 | 2026-12-14 | pi:reconstruct=01a2768b-edd8-70f1-a30e-5fde73db56e3 |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 10076183 | 130 | 287779 | 40436 | 9747968 | 0 | 0 | 585943 | 0 | 2026-12-15 | pi:reconstruct=01a2774a-4628-70f1-a30e-5ff500f98f99 |
| null | null | null | deepseek-v4-flash | 0 | 17646509 | 96 | 443864 | 51669 | 17150976 | 0 | 29034 | 381041 | 0 | 2026-12-14 | pi:reconstruct=01a275fd-27b3-7534-979f-a34e36ffc8f9 |
| 926-roadmap-row-removal | null | null | deepseek-v4-flash | 0 | 37338060 | 123 | 368533 | 98359 | 36871168 | 0 | 45724 | 598740 | 0 | 2026-12-14 | pi:reconstruct=01a2763a-fd11-70f1-a30e-5fbffc4f624e |
| 926-roadmap-row-removal | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 9015669 | 102 | 126367 | 23254 | 8866048 | 0 | 0 | 516362 | 0 | 2026-12-14 | pi:reconstruct=01a27672-c15f-70f1-a30e-5fd465270fe8 |
| 976-telemetry-corpus-fold | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 108639690 | 592 | 747076 | 188934 | 107703680 | 0 | 0 | 2540192 | 0 | 2026-12-14 | pi:reconstruct=01a2763b-6dd4-70f1-a30e-5fc1224aa712 |
| null | null | null | deepseek-v4-flash | 0 | 27489260 | 172 | 329983 | 44525 | 27114752 | 0 | 0 | 444398 | 0 | 2026-12-14 | pi:reconstruct=01a27682-90ed-70f1-a30e-5fdb08c8c0dc |
| 976-telemetry-corpus-fold | null | null | deepseek-v4-flash | 0 | 9283585 | 88 | 176552 | 18905 | 9088128 | 0 | 0 | 216954 | 0 | 2026-12-14 | pi:reconstruct=01a276f3-7ef9-70f1-a30e-5feacc43f9a6 |
| 976-telemetry-corpus-fold | null | null | deepseek-v4-flash | 0 | 13508819 | 121 | 233377 | 32178 | 13243264 | 0 | 0 | 297375 | 0 | 2026-12-14 | pi:reconstruct=01a276f7-d588-70f1-a30e-5fefbfea5dad |
| 976-telemetry-corpus-fold | null | null | deepseek-v4-flash | 0 | 11702802 | 115 | 235362 | 18864 | 11448576 | 0 | 0 | 319172 | 0 | 2026-12-15 | pi:reconstruct=01a2772d-257a-70f1-a30e-5ff0dec30159 |
| 976-telemetry-corpus-fold | null | null | deepseek-v4-flash | 0 | 5019860 | 48 | 206729 | 10315 | 4802816 | 0 | 0 | 155820 | 0 | 2026-12-15 | pi:reconstruct=01a27744-b492-70f1-a30e-5ff308439f11 |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 2139642 | 29 | 178199 | 17187 | 1944256 | 0 | 0 | 147332 | 0 | 2026-12-15 | pi:reconstruct=01a277c5-f50c-70f1-a30e-60116bd6bb32 |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 46344954 | 283 | 404206 | 110860 | 45829888 | 0 | 0 | 1507504 | 0 | 2026-12-15 | pi:reconstruct=01a277d6-8345-70f1-a30e-601a744be8b8 |
| null | null | null | deepseek-v4-flash | 0 | 9754168 | 119 | 201309 | 35547 | 9517312 | 0 | 0 | 265172 | 0 | 2026-12-15 | pi:reconstruct=01a277f9-f7c5-70f1-a30e-60364bf4891f |
| null | null | null | deepseek-v4-flash | 0 | 11001933 | 110 | 176740 | 30697 | 10794496 | 0 | 0 | 255550 | 0 | 2026-12-15 | pi:reconstruct=01a27800-93e9-70f1-a30e-603829bffe2f |
| null | null | null | deepseek-v4-flash | 0 | 105589342 | 496 | 509137 | 92557 | 104987648 | 0 | 0 | 1320361 | 0 | 2026-12-15 | pi:reconstruct=01a2780d-5fbb-70f1-a30e-603ddc17fe7d |
| null | null | null | deepseek-v4-flash | 0 | 6914231 | 82 | 146772 | 16995 | 6750464 | 0 | 0 | 268000 | 0 | 2026-12-15 | pi:reconstruct=01a2789a-24b6-70f1-a30e-603f0e67d2af |
| null | null | null | deepseek-v4-flash | 0 | 2263587 | 35 | 82267 | 9032 | 2172288 | 0 | 0 | 142343 | 0 | 2026-12-15 | pi:reconstruct=01a278aa-77b6-70f1-a30e-604053ffe96c |
| null | null | null | deepseek-v4-flash | 0 | 1562650 | 25 | 77441 | 6297 | 1478912 | 0 | 0 | 85148 | 0 | 2026-12-15 | pi:reconstruct=01a278ac-4186-70f1-a30e-60427d8a8a99 |
| null | null | null | deepseek-v4-flash | 0 | 42863638 | 149 | 839677 | 137369 | 41886592 | 0 | 64516 | 947544 | 0 | 2026-12-15 | pi:reconstruct=01a279a8-7106-70f1-a30e-604b6d2a720f |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 14866424 | 167 | 134442 | 20046 | 14711936 | 0 | 0 | 686805 | 0 | 2026-12-15 | pi:reconstruct=01a27a13-9c6c-70f1-a30e-605973c4cd25 |
| 974-review-loop-bounds-fold | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 12397986 | 113 | 487900 | 45446 | 11864640 | 0 | 0 | 523917 | 0 | 2026-12-15 | pi:reconstruct=01a279a8-b8e0-70f1-a30e-604e145777df |
| 974-review-loop-bounds-fold | null | null | deepseek-v4-flash | 0 | 21826396 | 150 | 507094 | 45702 | 21273600 | 0 | 0 | 439122 | 0 | 2026-12-15 | pi:reconstruct=01a27a14-ae2e-70f1-a30e-605d54b2f7b0 |
| 974-review-loop-bounds-fold | null | null | deepseek-v4-flash | 0 | 12587428 | 120 | 216611 | 23681 | 12347136 | 0 | 0 | 551553 | 0 | 2026-12-15 | pi:reconstruct=01a27a23-4dc7-70f1-a30e-606551bc5cea |
| 974-review-loop-bounds-fold | null | null | deepseek-v4-flash | 0 | 24171338 | 166 | 297373 | 41773 | 23832192 | 0 | 0 | 519230 | 0 | 2026-12-15 | pi:reconstruct=01a27a56-6f10-70f1-a30e-607d1ec2165a |
| 974-review-loop-bounds-fold | null | null | deepseek-v4-flash | 0 | 23157780 | 169 | 292813 | 41927 | 22823040 | 0 | 0 | 415661 | 0 | 2026-12-15 | pi:reconstruct=01a27a68-492c-70f1-a30e-608495f2f7ae |
| null | null | null | deepseek-v4-flash | 0 | 27690616 | 201 | 325285 | 40531 | 27324800 | 0 | 0 | 444226 | 0 | 2026-12-15 | pi:reconstruct=01a27a71-fecf-70f1-a30e-6087f2c9fe38 |
| 974-review-loop-bounds-fold | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 6558279 | 68 | 231837 | 25898 | 6300544 | 0 | 0 | 509867 | 0 | 2026-12-15 | pi:reconstruct=01a27aa4-c579-70f1-a30e-608fd85c9080 |
| 989-pin-drift-alerts | null | null | deepseek-v4-flash | 0 | 28198194 | 103 | 1001909 | 101885 | 27094400 | 0 | 51171 | 674740 | 0 | 2026-12-15 | pi:reconstruct=01a279a9-bf7e-70f1-a30e-6050da034241 |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 15158760 | 125 | 171415 | 35793 | 14951552 | 0 | 0 | 851929 | 0 | 2026-12-15 | pi:reconstruct=01a27a12-da92-70f1-a30e-60574377b732 |
| 1000-writer-lint-supersedes-chain | null | null | deepseek-v4-flash | 0 | 24929486 | 127 | 794964 | 92538 | 24041984 | 0 | 46895 | 729840 | 0 | 2026-12-15 | pi:reconstruct=01a27a44-287a-70f1-a30e-6077ac69df21 |
| null | null | null | deepseek-v4-flash | 0 | 62623517 | 235 | 903611 | 174946 | 61544960 | 0 | 78439 | 1008125 | 0 | 2026-12-15 | pi:reconstruct=01a27ad1-8248-70f1-a30e-609ace0bf34d |
| null | null | null | mimo-v2.6-flash | 0 | 123054695 | 307 | 1427624 | 820351 | 120806720 | 0 | 498521 | 9754637 | 0 | 2026-12-15 | pi:reconstruct=01a27b1f-0300-70f1-a30e-60a8808f4a24 |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 285449561 | 1205 | 2535045 | 374100 | 282540416 | 0 | 123982 | 4740593 | 0 | 2026-12-15 | pi:reconstruct=01a27b45-5f6c-70f1-a30e-60b8d6be8b43 |
| 1008-red-gate-publish-tests | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 11462658 | 125 | 437017 | 83433 | 10942208 | 0 | 0 | 707117 | 0 | 2026-12-15 | pi:reconstruct=01a27b9b-e7af-70f1-a30e-60ca886e6d2e |
| 1008-red-gate-publish-tests | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 3275393 | 51 | 94340 | 19069 | 3161984 | 0 | 0 | 313018 | 0 | 2026-12-15 | pi:reconstruct=01a27c16-299c-70f1-a30e-60e447dd193d |
| 1008-red-gate-publish-tests | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 13577719 | 130 | 211928 | 36639 | 13329152 | 0 | 0 | 640263 | 0 | 2026-12-15 | pi:reconstruct=01a27c17-15f2-70f1-a30e-60e64b3cc74d |
| 1008-red-gate-publish-tests | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 2589696 | 41 | 97268 | 16012 | 2476416 | 0 | 0 | 198389 | 0 | 2026-12-16 | pi:reconstruct=01a27c34-d023-70f1-a30e-60ef38b74807 |
| null | null | null | subscription:deepseek/deepseek-v4.1-flash | 0 | 42933 | 1 | 42876 | 57 | 0 | 0 | 0 | 4577 | 0 | 2026-12-16 | pi:reconstruct=01a27c50-bb6c-7053-bbfb-8a71770ca293 |
| 812-review-system-fold | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 40532127 | 253 | 1128018 | 137421 | 39266688 | 0 | 0 | 1386838 | 0 | 2026-12-16 | pi:reconstruct=01a27cc0-c06c-7053-bbfb-8a7911538181 |
| 812-review-system-fold | null | null | deepseek-v4-flash | 0 | 20432923 | 144 | 379928 | 34307 | 20018688 | 0 | 0 | 367788 | 0 | 2026-12-16 | pi:reconstruct=01a27cda-d6e9-7053-bbfb-8a863e64d107 |
| 812-review-system-fold | null | null | deepseek-v4-flash | 0 | 31602180 | 194 | 429540 | 42144 | 31130496 | 0 | 0 | 482787 | 0 | 2026-12-16 | pi:reconstruct=01a27ce2-bc7a-7053-bbfb-8a88ff972dd1 |
| 812-review-system-fold | null | null | deepseek-v4-flash | 0 | 16257054 | 137 | 244856 | 24102 | 15988096 | 0 | 0 | 279748 | 0 | 2026-12-16 | pi:reconstruct=01a27d31-4ce6-7053-bbfb-8a984d53d34f |
| 812-review-system-fold | null | null | deepseek-v4-flash | 0 | 47298565 | 268 | 750292 | 63025 | 46485248 | 0 | 0 | 731120 | 0 | 2026-12-16 | pi:reconstruct=01a27d36-9b2f-7053-bbfb-8a9cf581ba3f |
| 812-review-system-fold | null | null | deepseek-v4-flash | 0 | 15664520 | 136 | 320198 | 24514 | 15319808 | 0 | 0 | 325200 | 0 | 2026-12-16 | pi:reconstruct=01a27f43-473f-7053-bbfb-8ad4591e01b9 |
| 812-review-system-fold | null | null | deepseek-v4-flash | 0 | 23510671 | 158 | 415275 | 35556 | 23059840 | 0 | 0 | 389038 | 0 | 2026-12-16 | pi:reconstruct=01a27f4c-048a-7053-bbfb-8ad75711b204 |
| 812-review-system-fold | null | null | deepseek-v4-flash | 0 | 8839610 | 82 | 285191 | 22067 | 8532352 | 0 | 0 | 214502 | 0 | 2026-12-17 | pi:reconstruct=01a28241-e69c-7053-bbfb-8b95fa3f6b6d |
| 812-review-system-fold | null | null | deepseek-v4-flash | 0 | 36775353 | 212 | 485056 | 66809 | 36223488 | 0 | 0 | 593764 | 0 | 2026-12-17 | pi:reconstruct=01a28246-9079-7053-bbfb-8b999739004c |
| 812-review-system-fold | null | null | deepseek-v4-flash | 0 | 11544249 | 92 | 316009 | 34768 | 11193472 | 0 | 0 | 251981 | 0 | 2026-12-17 | pi:reconstruct=01a28252-133c-7053-bbfb-8ba073075113 |
| 812-review-system-fold | null | null | deepseek-v4-flash | 0 | 29677519 | 196 | 370732 | 50467 | 29256320 | 0 | 0 | 556257 | 0 | 2026-12-17 | pi:reconstruct=01a2825e-f2d2-7053-bbfb-8ba31c4443c7 |
| 812-review-system-fold | null | null | deepseek-v4-flash | 0 | 8298292 | 79 | 230129 | 18243 | 8049920 | 0 | 0 | 206653 | 0 | 2026-12-17 | pi:reconstruct=01a28269-1220-7053-bbfb-8ba518bcc3bb |
| null | null | null | deepseek-v4-flash | 0 | 30371677 | 217 | 336988 | 41473 | 29993216 | 0 | 0 | 527051 | 0 | 2026-12-17 | pi:reconstruct=01a2826c-860c-7053-bbfb-8ba739dfca67 |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 47510837 | 323 | 716610 | 63731 | 46730496 | 0 | 0 | 1101017 | 0 | 2026-12-17 | pi:reconstruct=01a28285-4dfb-7053-bbfb-8bad2825f23d |
| 865-batch-cohesion-lanes | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 18998068 | 152 | 284598 | 81854 | 18631616 | 0 | 0 | 960816 | 0 | 2026-12-16 | pi:reconstruct=01a27cc0-f0a4-7053-bbfb-8a7b6a1cce82 |
| 865-batch-cohesion-lanes | null | null | deepseek-v4-flash | 0 | 19278029 | 149 | 299185 | 35740 | 18943104 | 0 | 0 | 481176 | 0 | 2026-12-16 | pi:reconstruct=01a27cd0-83b6-7053-bbfb-8a8205974eb6 |
| 865-batch-cohesion-lanes | null | null | deepseek-v4-flash | 0 | 13390796 | 119 | 300681 | 28739 | 13061376 | 0 | 0 | 304701 | 0 | 2026-12-16 | pi:reconstruct=01a27cd5-45f7-7053-bbfb-8a8598bc6c6f |
| null | null | null | deepseek-v4-flash | 0 | 48959085 | 295 | 483139 | 70058 | 48405888 | 0 | 0 | 793852 | 0 | 2026-12-16 | pi:reconstruct=01a27d09-43b5-7053-bbfb-8a8fa23db384 |
| 865-batch-cohesion-lanes | null | null | deepseek-v4-flash | 0 | 6132347 | 64 | 164133 | 21846 | 5946368 | 0 | 0 | 168730 | 0 | 2026-12-16 | pi:reconstruct=01a27d3e-6574-7053-bbfb-8a9fbdba8af2 |
| 865-batch-cohesion-lanes | null | null | deepseek-v4-flash | 0 | 19622490 | 173 | 298955 | 50575 | 19272960 | 0 | 0 | 453480 | 0 | 2026-12-16 | pi:reconstruct=01a27d45-557d-7053-bbfb-8aa0e11e0f82 |
| 865-batch-cohesion-lanes | null | null | deepseek-v4-flash | 0 | 20812991 | 181 | 296549 | 45786 | 20470656 | 0 | 0 | 616599 | 0 | 2026-12-16 | pi:reconstruct=01a27d5b-670c-7053-bbfb-8aaf0cebde11 |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 23156453 | 148 | 824064 | 112357 | 22220032 | 0 | 0 | 1036712 | 0 | 2026-12-16 | pi:reconstruct=01a27cc1-1895-7053-bbfb-8a7cacd763d4 |
| null | null | null | deepseek-v4-flash | 0 | 7433557 | 81 | 237095 | 16302 | 7180160 | 0 | 0 | 190707 | 0 | 2026-12-16 | pi:reconstruct=01a27ccf-0fbf-7053-bbfb-8a80e89a1250 |
| null | null | null | deepseek-v4-flash | 0 | 5762463 | 58 | 237807 | 17328 | 5507328 | 0 | 0 | 163526 | 0 | 2026-12-16 | pi:reconstruct=01a27cf3-9d7e-7053-bbfb-8a8a46c57383 |
| null | null | null | deepseek-v4-flash | 0 | 21734419 | 159 | 294875 | 41912 | 21397632 | 0 | 0 | 405990 | 0 | 2026-12-16 | pi:reconstruct=01a27d00-06d7-7053-bbfb-8a8c5de00a02 |
| null | null | null | deepseek-v4-flash | 0 | 57692187 | 315 | 771247 | 69740 | 56851200 | 0 | 0 | 838406 | 0 | 2026-12-16 | pi:reconstruct=01a27d0b-4d28-7053-bbfb-8a9013d4af0e |
| null | null | null | deepseek-v4-flash | 0 | 37402050 | 209 | 527994 | 61256 | 36812800 | 0 | 0 | 577115 | 0 | 2026-12-16 | pi:reconstruct=01a28034-fd53-7053-bbfb-8b357a005d9e |
| null | null | null | deepseek-v4-flash | 0 | 19131039 | 162 | 327729 | 25454 | 18777856 | 0 | 0 | 322301 | 0 | 2026-12-16 | pi:reconstruct=01a28047-df84-7053-bbfb-8b3734ba8c05 |
| null | null | null | deepseek-v4-flash | 0 | 25436121 | 188 | 346117 | 42068 | 25047936 | 0 | 0 | 452136 | 0 | 2026-12-16 | pi:reconstruct=01a2807a-1cb4-7053-bbfb-8b3f00ef5891 |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 21434872 | 179 | 334603 | 68461 | 21031808 | 0 | 0 | 853788 | 0 | 2026-12-16 | pi:reconstruct=01a280b0-990f-7053-bbfb-8b5b37eb0ef5 |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 49222286 | 339 | 535735 | 166103 | 48520448 | 0 | 0 | 2186272 | 0 | 2026-12-16 | pi:reconstruct=01a28144-d9c6-7053-bbfb-8b7529b40197 |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 13389957 | 109 | 405457 | 360884 | 12623616 | 0 | 0 | 2725262 | 43378 | 2026-12-16 | pi:reconstruct=01a28149-9b57-77ac-917c-77da4c8f777e |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 3379869 | 61 | 164546 | 13531 | 3201792 | 0 | 0 | 256737 | 105163 | 2026-12-16 | pi:reconstruct=01a28149-9b5b-77ac-917c-77dcd1285a5f |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 98600 | 3 | 9966 | 10170 | 78464 | 0 | 0 | 161284 | 238 | 2026-12-17 | pi:reconstruct=01a2817e-deee-77ac-917c-77dfa211687a |
| null | null | null | deepseek-v4-flash | 0 | 42239808 | 248 | 523443 | 58253 | 41658112 | 0 | 0 | 737948 | 0 | 2026-12-17 | pi:reconstruct=01a281b9-ebc4-7053-bbfb-8b8fd8acd015 |
| null | null | null | deepseek-v4-flash | 0 | 45257408 | 299 | 626394 | 55398 | 44575616 | 0 | 0 | 732817 | 0 | 2026-12-17 | pi:reconstruct=01a281f7-c4bf-7053-bbfb-8b9258907b21 |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 89339119 | 476 | 860176 | 141023 | 88337920 | 0 | 0 | 3074709 | 0 | 2026-12-16 | pi:reconstruct=01a27f79-467b-7053-bbfb-8aea37628910 |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 13029475 | 114 | 309102 | 124021 | 12596352 | 0 | 0 | 1489924 | 0 | 2026-12-16 | pi:reconstruct=01a27fcc-cc0f-7053-bbfb-8b118c693e36 |
| null | null | null | deepseek-v4-flash | 0 | 23267312 | 169 | 395833 | 55351 | 22816128 | 0 | 0 | 478069 | 0 | 2026-12-16 | pi:reconstruct=01a27fe6-6f58-7053-bbfb-8b1696e1d2f3 |
| null | null | null | deepseek-v4-flash | 0 | 22865919 | 174 | 444441 | 43494 | 22377984 | 0 | 0 | 412239 | 0 | 2026-12-16 | pi:reconstruct=01a27ff4-490b-7053-bbfb-8b1ad88e9ffb |
| null | null | null | deepseek-v4-flash | 0 | 12285881 | 111 | 204471 | 22914 | 12058496 | 0 | 0 | 248364 | 0 | 2026-12-16 | pi:reconstruct=01a2800e-6f26-7053-bbfb-8b1c619b94e7 |
| null | null | null | deepseek-v4-flash | 0 | 33235907 | 227 | 358526 | 64453 | 32812928 | 0 | 0 | 556657 | 0 | 2026-12-16 | pi:reconstruct=01a28013-1389-7053-bbfb-8b1fbfed6b73 |
| null | null | null | deepseek-v4-flash | 0 | 28136456 | 226 | 348434 | 49014 | 27739008 | 0 | 0 | 571287 | 0 | 2026-12-16 | pi:reconstruct=01a2801e-34bd-7053-bbfb-8b28b43475b5 |
| null | null | null | deepseek-v4-flash | 0 | 58930812 | 372 | 622477 | 68335 | 58240000 | 0 | 0 | 882446 | 0 | 2026-12-16 | pi:reconstruct=01a28057-9c2d-7053-bbfb-8b39a715c4ac |
| null | null | null | deepseek-v4-flash | 0 | 46965230 | 313 | 406919 | 65511 | 46492800 | 0 | 0 | 770180 | 0 | 2026-12-16 | pi:reconstruct=01a280ca-12c6-7053-bbfb-8b6882f0b7a2 |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 9332614 | 109 | 313825 | 36901 | 8981888 | 0 | 0 | 529515 | 0 | 2026-12-16 | pi:reconstruct=01a2812d-d34b-7053-bbfb-8b73dbc8bc63 |
| null | null | null | deepseek-v4-flash | 0 | 55174076 | 154 | 641080 | 130564 | 54402432 | 0 | 67146 | 977380 | 0 | 2026-12-16 | pi:reconstruct=01a2801b-8714-7053-bbfb-8b227141ee55 |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 51304017 | 366 | 635954 | 113439 | 50554624 | 0 | 0 | 1884370 | 0 | 2026-12-16 | pi:reconstruct=01a28071-489e-7053-bbfb-8b3bb6a4a07c |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 446296 | 10 | 52577 | 1911 | 391808 | 0 | 0 | 32122 | 0 | 2026-12-17 | pi:reconstruct=01a281af-4fea-7053-bbfb-8b8779adfff9 |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 3131864 | 48 | 57159 | 10513 | 3064192 | 0 | 0 | 171385 | 0 | 2026-12-17 | pi:reconstruct=01a281b6-bc0f-7053-bbfb-8b8cf3781fcd |
| 1011-aot-runner-binary | null | null | glm5.3-flash | 0 | 2008969353 | 4956 | 12023495 | 435522 | 1996510336 | 0 | 16416 | 35972353 | 0 | 2026-12-17 | pi:reconstruct=01a282b9-b8b7-7315-880f-5dbae7f710d5 |
| 1011-aot-runner-binary | null | null | deepseek-v4-flash | 0 | 20623512 | 175 | 343537 | 47015 | 20232960 | 0 | 0 | 442375 | 0 | 2026-12-17 | pi:reconstruct=01a28504-c37c-7066-9703-1cd0a6b3b04d |
| 1011-aot-runner-binary | null | null | deepseek-v4-flash | 0 | 53689769 | 324 | 690760 | 65121 | 52933888 | 0 | 0 | 867287 | 0 | 2026-12-17 | pi:reconstruct=01a28520-9a8b-7066-9703-1cd555f4713b |
| 1011-aot-runner-binary | null | null | deepseek-v4-flash | 0 | 29736436 | 185 | 406512 | 52996 | 29276928 | 0 | 0 | 479761 | 0 | 2026-12-17 | pi:reconstruct=01a28571-6227-7066-9703-1ce45a781050 |
| 1011-aot-runner-binary | null | null | deepseek-v4-flash | 0 | 16134022 | 135 | 276788 | 38994 | 15818240 | 0 | 0 | 421514 | 0 | 2026-12-17 | pi:reconstruct=01a28591-caf6-7066-9703-1ce74a338da0 |
| 1011-aot-runner-binary | null | null | deepseek-v4-flash | 0 | 13818674 | 115 | 269839 | 35107 | 13513728 | 0 | 0 | 319438 | 0 | 2026-12-17 | pi:reconstruct=01a285a9-d3dc-756c-8884-cf4a6d168ed8 |
| 1011-aot-runner-binary | null | null | deepseek-v4-flash | 0 | 31406186 | 177 | 423387 | 42511 | 30940288 | 0 | 0 | 495923 | 0 | 2026-12-17 | pi:reconstruct=01a285b0-6397-756c-8884-cf4c53e47bc0 |
| 1011-aot-runner-binary | null | null | deepseek-v4-flash | 0 | 28298964 | 203 | 338522 | 43514 | 27916928 | 0 | 0 | 499694 | 0 | 2026-12-17 | pi:reconstruct=01a285b3-d1fe-756c-8884-cf4ee78f36c6 |
| 1011-aot-runner-binary | null | null | deepseek-v4-flash | 0 | 19434208 | 176 | 285112 | 36264 | 19112832 | 0 | 0 | 468027 | 0 | 2026-12-17 | pi:reconstruct=01a285bb-b64a-756c-8884-cf51ad1c36dc |
| null | null | null | deepseek-v4-flash | 0 | 68122608 | 408 | 496103 | 74761 | 67551744 | 0 | 0 | 988002 | 0 | 2026-12-17 | pi:reconstruct=01a285c0-42f7-756c-8884-cf53af01208a |
| 1011-aot-runner-binary | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 18383942 | 142 | 360124 | 86538 | 17937280 | 0 | 0 | 1805552 | 0 | 2026-12-17 | pi:reconstruct=01a285ef-e812-756c-8884-cf5ee4339d21 |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 340979 | 8 | 44525 | 1926 | 294528 | 0 | 0 | 100295 | 0 | 2026-12-17 | pi:reconstruct=01a285f6-10fd-756c-8884-cf63d92a9f6b |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 147704 | 3 | 20861 | 4475 | 122368 | 0 | 0 | 99144 | 0 | 2026-12-17 | pi:reconstruct=01a285ff-e388-756c-8884-cf69842a34bd |
| 1011-aot-runner-binary | null | null | deepseek-v4-flash | 0 | 49486813 | 311 | 424399 | 69774 | 48992640 | 0 | 0 | 839951 | 0 | 2026-12-17 | pi:reconstruct=01a2861c-00d4-756c-8884-cf70ad6472fc |
| 1011-aot-runner-binary | null | null | deepseek-v4-flash | 0 | 10676230 | 112 | 227175 | 25119 | 10423936 | 0 | 0 | 280066 | 0 | 2026-12-18 | pi:reconstruct=01a28688-c431-756c-8884-cf905017be9b |
| 1011-aot-runner-binary | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 28502105 | 218 | 323273 | 51600 | 28127232 | 0 | 0 | 861280 | 0 | 2026-12-18 | pi:reconstruct=01a286a4-4d5c-756c-8884-cf99058ac4c6 |
| 1011-aot-runner-binary | null | null | deepseek-v4-flash | 0 | 20840009 | 153 | 374941 | 42028 | 20423040 | 0 | 0 | 433968 | 0 | 2026-12-18 | pi:reconstruct=01a286c7-1729-756c-8884-cf9f85cd22d9 |
| 1011-aot-runner-binary | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 761647 | 17 | 48910 | 2593 | 710144 | 0 | 0 | 53297 | 0 | 2026-12-18 | pi:reconstruct=01a2873d-fbe0-756c-8884-cfa3acc2b2a5 |
| 1011-aot-runner-binary | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 161447 | 4 | 3785 | 606 | 157056 | 0 | 0 | 13295 | 0 | 2026-12-18 | pi:reconstruct=01a28754-a0be-756c-8884-cfa4798ebc54 |
| 1016-relay-closeout-ladder | null | null | deepseek-v4-flash | 0 | 33459021 | 108 | 824704 | 92365 | 32541952 | 0 | 34944 | 707114 | 0 | 2026-12-17 | pi:reconstruct=01a282b9-e85b-7315-880f-5dbd339d10fa |
| 1016-relay-closeout-ladder | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 26204119 | 206 | 755031 | 67328 | 25381760 | 0 | 0 | 1183548 | 0 | 2026-12-17 | pi:reconstruct=01a2840c-3ecc-7066-9703-1cb4785617cc |
| null | null | null | deepseek-v4-flash | 0 | 17463188 | 83 | 559917 | 67687 | 16835584 | 0 | 33844 | 543725 | 0 | 2026-12-17 | pi:reconstruct=01a282c4-081e-7315-880f-5dbff444d377 |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 64099865 | 349 | 913537 | 133016 | 63053312 | 0 | 0 | 2167765 | 0 | 2026-12-17 | pi:reconstruct=01a2840c-ff2e-7066-9703-1cb73fdb4360 |
| null | null | null | deepseek-v4-flash | 0 | 51181637 | 149 | 951228 | 139913 | 50090496 | 0 | 73061 | 973082 | 0 | 2026-12-17 | pi:reconstruct=01a284c6-6497-7066-9703-1cbf51b4e4a2 |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 20796423 | 158 | 496303 | 60632 | 20239488 | 0 | 0 | 809659 | 0 | 2026-12-17 | pi:reconstruct=01a28501-6064-7066-9703-1cca2967b1d7 |
| null | null | null | deepseek-v4-flash | 0 | 8742056 | 83 | 230819 | 14597 | 8496640 | 0 | 0 | 185664 | 0 | 2026-12-17 | pi:reconstruct=01a28536-832e-7066-9703-1cd801e0bd64 |
| 1036-root-gate-loaded-box-timeouts | null | null | deepseek-v4-flash | 0 | 28605078 | 100 | 735107 | 84499 | 27785472 | 0 | 44379 | 618108 | 0 | 2026-12-17 | pi:reconstruct=01a284c6-be43-7066-9703-1cc0b8801042 |
| 1036-root-gate-loaded-box-timeouts | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 15809659 | 170 | 185480 | 38387 | 15585792 | 0 | 0 | 1016268 | 0 | 2026-12-17 | pi:reconstruct=01a28502-ef4f-7066-9703-1cccf71855c4 |
| 1032-profile-demotion-routes | null | null | deepseek-v4-flash | 0 | 23394635 | 126 | 704418 | 97705 | 22592512 | 0 | 48951 | 989638 | 0 | 2026-12-17 | pi:reconstruct=01a285e6-df98-756c-8884-cf57acd139c4 |
| 1032-profile-demotion-routes | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 31459323 | 253 | 544038 | 100821 | 30814464 | 0 | 0 | 1523432 | 0 | 2026-12-17 | pi:reconstruct=01a28617-c407-756c-8884-cf6c7f5f6e7c |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 36860574 | 247 | 421538 | 83196 | 36355840 | 0 | 0 | 1895749 | 0 | 2026-12-17 | pi:reconstruct=01a285ef-d513-756c-8884-cf5de610c12c |
| 972-review-composition-economy-fold | null | null | deepseek-v4-flash | 0 | 20028633 | 157 | 345272 | 45217 | 19638144 | 0 | 0 | 510160 | 0 | 2026-12-17 | pi:reconstruct=01a2862c-4620-756c-8884-cf74399ca85c |
| 972-review-composition-economy-fold | null | null | deepseek-v4-flash | 0 | 16118580 | 136 | 280664 | 22748 | 15815168 | 0 | 0 | 326610 | 0 | 2026-12-17 | pi:reconstruct=01a28647-5812-756c-8884-cf7fbc8fb064 |
| 972-review-composition-economy-fold | null | null | deepseek-v4-flash | 0 | 17132097 | 148 | 257142 | 29387 | 16845568 | 0 | 0 | 381313 | 0 | 2026-12-17 | pi:reconstruct=01a2864c-4379-756c-8884-cf80006fa80c |
| 972-review-composition-economy-fold | null | null | deepseek-v4-flash | 0 | 9211750 | 92 | 217623 | 22735 | 8971392 | 0 | 0 | 269811 | 0 | 2026-12-17 | pi:reconstruct=01a28653-181f-756c-8884-cf85af1d88f4 |
| 972-review-composition-economy-fold | null | null | deepseek-v4-flash | 0 | 25805631 | 192 | 299716 | 33915 | 25472000 | 0 | 0 | 528067 | 0 | 2026-12-17 | pi:reconstruct=01a28656-ff10-756c-8884-cf87c2b5df48 |
| null | null | null | deepseek-v4-flash | 0 | 25930065 | 179 | 360005 | 47628 | 25522432 | 0 | 0 | 469688 | 0 | 2026-12-17 | pi:reconstruct=01a28667-8123-756c-8884-cf882d210759 |
| 972-review-composition-economy-fold | null | null | deepseek-v4-flash | 0 | 16008008 | 120 | 152380 | 25868 | 15829760 | 0 | 0 | 250645 | 0 | 2026-12-17 | pi:reconstruct=01a28670-1fa1-756c-8884-cf8bbc319d2b |
| 972-review-composition-economy-fold | null | null | deepseek-v4-flash | 0 | 31282167 | 200 | 392452 | 43123 | 30846592 | 0 | 0 | 487507 | 0 | 2026-12-18 | pi:reconstruct=01a28680-7461-756c-8884-cf8dc3d3a0f4 |
| 972-review-composition-economy-fold | null | null | deepseek-v4-flash | 0 | 19096511 | 136 | 364646 | 32217 | 18699648 | 0 | 0 | 388377 | 0 | 2026-12-18 | pi:reconstruct=01a286a9-baef-756c-8884-cf9b8797e2c1 |
| 972-review-composition-economy-fold | null | null | deepseek-v4-flash | 0 | 18063121 | 148 | 315797 | 31484 | 17715840 | 0 | 0 | 400191 | 0 | 2026-12-18 | pi:reconstruct=01a286be-7b7e-756c-8884-cf9c2fb16cff |
| 972-review-composition-economy-fold | null | null | deepseek-v4-flash | 0 | 34574952 | 248 | 378656 | 46408 | 34149888 | 0 | 0 | 610021 | 0 | 2026-12-18 | pi:reconstruct=01a286d3-7b81-756c-8884-cfa1e92cd61c |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 46402788 | 262 | 745039 | 138261 | 45519488 | 0 | 0 | 3288105 | 0 | 2026-12-18 | pi:reconstruct=01a28760-d57f-756c-8884-cfabf75bbf08 |
| null | null | null | deepseek-v4-flash | 0 | 13728582 | 136 | 274019 | 30179 | 13424384 | 0 | 0 | 328477 | 0 | 2026-12-18 | pi:reconstruct=01a28789-c26c-756c-8884-cfb840895c39 |
| null | null | null | deepseek-v4-flash | 0 | 22040891 | 167 | 326836 | 32647 | 21681408 | 0 | 0 | 425223 | 0 | 2026-12-18 | pi:reconstruct=01a2878e-dc2d-756c-8884-cfba47e65968 |
| null | null | null | deepseek-v4-flash | 0 | 32336357 | 200 | 471471 | 50614 | 31814272 | 0 | 0 | 642404 | 0 | 2026-12-18 | pi:reconstruct=01a28796-de95-756c-8884-cfbda86dc86d |
| null | null | null | deepseek-v4-flash | 0 | 47048621 | 288 | 510695 | 93510 | 46444416 | 0 | 0 | 1391202 | 0 | 2026-12-18 | pi:reconstruct=01a287c0-e453-756c-8884-cfcaf997a9b8 |
| null | null | null | deepseek-v4-flash | 0 | 23296168 | 186 | 320508 | 33964 | 22941696 | 0 | 0 | 529163 | 0 | 2026-12-18 | pi:reconstruct=01a287f8-279a-756c-8884-cfe7a712508e |
| null | null | null | deepseek-v4-flash | 0 | 70155214 | 298 | 694987 | 125059 | 69335168 | 0 | 0 | 1311289 | 0 | 2026-12-18 | pi:reconstruct=01a2885a-e50d-756c-8884-cfef1e466577 |
| null | null | null | deepseek-v4-flash | 0 | 16444482 | 129 | 258576 | 39602 | 16146304 | 0 | 0 | 819257 | 0 | 2026-12-18 | pi:reconstruct=01a288a6-b9fa-756c-8884-cff38f5e0c28 |
| null | null | null | deepseek-v4-flash | 0 | 27609351 | 196 | 354216 | 66911 | 27188224 | 0 | 0 | 806866 | 0 | 2026-12-18 | pi:reconstruct=01a288c0-934a-756c-8884-cff488c42397 |
| null | null | null | deepseek-v4-flash | 0 | 16024240 | 122 | 563567 | 52801 | 15407872 | 0 | 0 | 411215 | 0 | 2026-12-18 | pi:reconstruct=01a288e2-75c0-756c-8884-cff6369b3fd5 |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 1234339 | 25 | 114452 | 5391 | 1114496 | 0 | 0 | 177250 | 0 | 2026-12-18 | pi:reconstruct=01a2897e-5e29-756c-8884-d0030ee148f4 |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 9432642 | 90 | 470614 | 37484 | 8924544 | 0 | 0 | 997177 | 0 | 2026-12-18 | pi:reconstruct=01a289b2-134f-756c-8884-d00e649b5e55 |
| null | null | null | deepseek-v4-flash | 0 | 58977234 | 260 | 1003837 | 93845 | 57879552 | 0 | 0 | 856187 | 0 | 2026-12-18 | pi:reconstruct=01a289be-0810-756c-8884-d01149e151e8 |
| null | null | null | deepseek-v4-flash | 0 | 43399380 | 227 | 575868 | 65752 | 42757760 | 0 | 0 | 688866 | 0 | 2026-12-18 | pi:reconstruct=01a289f0-2cf1-756c-8884-d01f530a1169 |
| null | null | null | deepseek-v4-flash | 0 | 46557215 | 260 | 552278 | 79945 | 45924992 | 0 | 0 | 684334 | 0 | 2026-12-18 | pi:reconstruct=01a28a3d-acf1-756c-8884-d0356cdd3173 |
| null | null | null | deepseek-v4-flash | 0 | 71191716 | 296 | 692804 | 131936 | 70366976 | 0 | 0 | 932974 | 0 | 2026-12-18 | pi:reconstruct=01a28a55-f6d3-756c-8884-d03a77bac5cf |
| null | null | null | deepseek-v4-flash | 0 | 16231318 | 109 | 350360 | 53758 | 15827200 | 0 | 0 | 333977 | 0 | 2026-12-18 | pi:reconstruct=01a28a88-f48b-756c-8884-d043bf4cf7cf |
| null | null | null | deepseek-v4-flash | 0 | 11455158 | 87 | 307423 | 54615 | 11093120 | 0 | 0 | 269400 | 0 | 2026-12-18 | pi:reconstruct=01a28aa7-9725-756c-8884-d04e47cdb5b6 |
| null | null | null | deepseek-v4-flash | 0 | 41620280 | 198 | 645407 | 103833 | 40871040 | 0 | 0 | 618229 | 0 | 2026-12-18 | pi:reconstruct=01a28ad4-268b-756c-8884-d0541d6887a7 |
| null | null | null | deepseek-v4-flash | 0 | 44897491 | 239 | 554338 | 77553 | 44265600 | 0 | 0 | 631655 | 0 | 2026-12-18 | pi:reconstruct=01a28b0e-daea-756c-8884-d0677494b620 |
| null | null | null | deepseek-v4-flash | 0 | 23235399 | 150 | 413089 | 70054 | 22752256 | 0 | 0 | 430551 | 0 | 2026-12-18 | pi:reconstruct=01a28b47-fb33-756c-8884-d068d47143d5 |
| null | null | null | deepseek-v4-flash | 0 | 87438876 | 355 | 956469 | 115943 | 86366464 | 0 | 0 | 1116496 | 0 | 2026-12-18 | pi:reconstruct=01a28b6a-a211-756c-8884-d06f02dbebe6 |
| null | null | null | deepseek-v4-flash | 0 | 9400290 | 81 | 298941 | 35749 | 9065600 | 0 | 0 | 229747 | 0 | 2026-12-18 | pi:reconstruct=01a28b88-9e05-756c-8884-d0764736e899 |
| null | null | null | deepseek-v4-flash | 0 | 25096258 | 133 | 706566 | 68924 | 24320768 | 0 | 0 | 390290 | 0 | 2026-12-18 | pi:reconstruct=01a28b93-6754-756c-8884-d07adfa8774b |
| null | null | null | deepseek-v4-flash | 0 | 16879100 | 114 | 359439 | 58861 | 16460800 | 0 | 0 | 321085 | 0 | 2026-12-19 | pi:reconstruct=01a28bb1-6582-756c-8884-d07cb131e068 |
| null | null | null | deepseek-v4-flash | 0 | 44010115 | 207 | 781893 | 104382 | 43123840 | 0 | 0 | 653361 | 0 | 2026-12-19 | pi:reconstruct=01a28bc3-5b3d-756c-8884-d07e114c1650 |
| null | null | null | deepseek-v4-flash | 0 | 68309291 | 242 | 837863 | 108356 | 67363072 | 0 | 0 | 866996 | 0 | 2026-12-19 | pi:reconstruct=01a28be0-a9e9-756c-8884-d080fb00e3a9 |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 10623298 | 92 | 458150 | 23964 | 10141184 | 0 | 0 | 392673 | 0 | 2026-12-19 | pi:reconstruct=01a28bed-da1d-756c-8884-d08286a8d22a |
| null | null | null | deepseek-v4-flash | 0 | 65220500 | 308 | 582188 | 74600 | 64563712 | 0 | 0 | 857294 | 0 | 2026-12-19 | pi:reconstruct=01a28bfe-27ad-756c-8884-d0856cbfcae9 |
| null | null | null | deepseek-v4-flash | 0 | 64822846 | 264 | 637451 | 65075 | 64120320 | 0 | 0 | 1483746 | 0 | 2026-12-19 | pi:reconstruct=01a28c3e-ae8f-756c-8884-d093956ec222 |
| null | null | null | deepseek-v4-flash | 0 | 69344595 | 278 | 660575 | 81140 | 68602880 | 0 | 0 | 800028 | 0 | 2026-12-19 | pi:reconstruct=01a28c79-47d5-756c-8884-d0949aa07e5b |
| null | null | null | deepseek-v4-flash | 0 | 27472035 | 179 | 409728 | 41635 | 27020672 | 0 | 0 | 419096 | 0 | 2026-12-19 | pi:reconstruct=01a28cd0-867e-756c-8884-d0a5639c05e9 |
| null | null | null | deepseek-v4-flash | 0 | 62273546 | 353 | 548551 | 85699 | 61639296 | 0 | 0 | 890688 | 0 | 2026-12-19 | pi:reconstruct=01a28d0e-0ac3-756c-8884-d0a96fb24723 |
| null | null | null | deepseek-v4-flash | 0 | 29956591 | 196 | 521096 | 53735 | 29381760 | 0 | 0 | 513914 | 0 | 2026-12-19 | pi:reconstruct=01a28d2a-a0c6-756c-8884-d0aad9ee2211 |
| null | null | null | deepseek-v4-flash | 0 | 10598323 | 109 | 299499 | 31944 | 10266880 | 0 | 0 | 248996 | 0 | 2026-12-19 | pi:reconstruct=01a28ef3-a125-756c-8884-d0ad48155fb5 |
| null | null | null | deepseek-v4-flash | 0 | 30394939 | 229 | 400027 | 47904 | 29947008 | 0 | 0 | 541385 | 0 | 2026-12-19 | pi:reconstruct=01a28f04-a77d-756c-8884-d0afc249b17c |
| null | null | null | deepseek-v4-flash | 0 | 11214985 | 112 | 227519 | 33610 | 10953856 | 0 | 0 | 305139 | 0 | 2026-12-19 | pi:reconstruct=01a28f1f-0e14-756c-8884-d0b1ccb7d863 |
| null | null | null | deepseek-v4-flash | 0 | 11802940 | 104 | 270313 | 43731 | 11488896 | 0 | 0 | 273128 | 0 | 2026-12-19 | pi:reconstruct=01a28f36-da24-756c-8884-d0b30fd4110a |
| null | null | null | deepseek-v4-flash | 0 | 8942355 | 94 | 179733 | 25598 | 8737024 | 0 | 0 | 200003 | 0 | 2026-12-19 | pi:reconstruct=01a28f47-8a93-756c-8884-d0b56187bc5f |
| null | null | null | deepseek-v4-flash | 0 | 9848906 | 97 | 189997 | 27421 | 9631488 | 0 | 0 | 257357 | 0 | 2026-12-19 | pi:reconstruct=01a28f54-4636-756c-8884-d0b78135259c |
| null | null | null | deepseek-v4-flash | 0 | 8650964 | 84 | 235056 | 26532 | 8389376 | 0 | 0 | 234226 | 0 | 2026-12-19 | pi:reconstruct=01a28f60-4623-756c-8884-d0b8eb8419e8 |
| null | null | null | deepseek-v4-flash | 0 | 8635766 | 79 | 210996 | 28482 | 8396288 | 0 | 0 | 275184 | 0 | 2026-12-19 | pi:reconstruct=01a28f71-a6f6-756c-8884-d0ba10be1587 |
| null | null | null | deepseek-v4-flash | 0 | 15415090 | 132 | 288152 | 38938 | 15088000 | 0 | 0 | 334574 | 0 | 2026-12-19 | pi:reconstruct=01a28f84-e2e6-756c-8884-d0bd27605c58 |
| null | null | null | deepseek-v4-flash | 0 | 36087168 | 231 | 415483 | 73221 | 35598464 | 0 | 0 | 644041 | 0 | 2026-12-19 | pi:reconstruct=01a28f99-9b60-756c-8884-d0bfbcec874a |
| null | null | null | deepseek-v4-flash | 0 | 36602736 | 229 | 403848 | 62312 | 36136576 | 0 | 0 | 655277 | 0 | 2026-12-19 | pi:reconstruct=01a28fba-b65e-756c-8884-d0c1fb5f844f |
| null | null | null | deepseek-v4-flash | 0 | 28731696 | 175 | 436254 | 59666 | 28235776 | 0 | 0 | 468103 | 0 | 2026-12-19 | pi:reconstruct=01a28fcd-6b43-756c-8884-d0c2d2d14189 |
| null | null | null | deepseek-v4-flash | 0 | 30049597 | 181 | 433543 | 57526 | 29558528 | 0 | 0 | 489247 | 0 | 2026-12-19 | pi:reconstruct=01a28ff6-9f69-756c-8884-d0c54775e2c2 |
| null | null | null | deepseek-v4-flash | 0 | 74386010 | 309 | 723563 | 87791 | 73574656 | 0 | 0 | 835294 | 0 | 2026-12-19 | pi:reconstruct=01a29003-a672-756c-8884-d0c64a639368 |
| null | null | null | deepseek-v4-flash | 0 | 16337537 | 121 | 315878 | 47131 | 15974528 | 0 | 0 | 315192 | 0 | 2026-12-19 | pi:reconstruct=01a29032-6eee-756c-8884-d0c826550ec6 |
| null | null | null | deepseek-v4-flash | 0 | 23570454 | 151 | 335599 | 37287 | 23197568 | 0 | 0 | 372925 | 0 | 2026-12-19 | pi:reconstruct=01a29038-fdc1-756c-8884-d0cada51c5a6 |
| null | null | null | deepseek-v4-flash | 0 | 14682334 | 146 | 273120 | 36222 | 14372992 | 0 | 0 | 337264 | 0 | 2026-12-19 | pi:reconstruct=01a29041-5223-756c-8884-d0cc98d33f5c |
| null | null | null | deepseek-v4-flash | 0 | 23338111 | 158 | 343432 | 45047 | 22949632 | 0 | 0 | 392842 | 0 | 2026-12-19 | pi:reconstruct=01a29048-5134-756c-8884-d0cf687c339d |
| null | null | null | deepseek-v4-flash | 0 | 25688526 | 181 | 357967 | 46463 | 25284096 | 0 | 0 | 453751 | 0 | 2026-12-19 | pi:reconstruct=01a29051-1cc0-756c-8884-d0d0fbfa065f |
| null | null | null | deepseek-v4-flash | 0 | 16421544 | 134 | 267605 | 38611 | 16115328 | 0 | 0 | 339382 | 0 | 2026-12-19 | pi:reconstruct=01a29058-685c-756c-8884-d0d30def5aab |
| null | null | null | deepseek-v4-flash | 0 | 43570792 | 286 | 501423 | 77625 | 42991744 | 0 | 0 | 690652 | 0 | 2026-12-19 | pi:reconstruct=01a2905f-cb5c-756c-8884-d0d4cce438e0 |
| null | null | null | deepseek-v4-flash | 0 | 19067913 | 145 | 369983 | 35914 | 18662016 | 0 | 0 | 328276 | 0 | 2026-12-19 | pi:reconstruct=01a2906d-0942-756c-8884-d0d75f4a597e |
| null | null | null | deepseek-v4-flash | 0 | 21548270 | 154 | 576898 | 54508 | 20916864 | 0 | 0 | 452987 | 0 | 2026-12-19 | pi:reconstruct=01a29075-17bd-756c-8884-d0d86d67b73f |
| null | null | null | deepseek-v4-flash | 0 | 23112248 | 146 | 635052 | 64652 | 22412544 | 0 | 6452 | 449140 | 0 | 2026-12-19 | pi:reconstruct=01a290a4-b731-756c-8884-d0daa8aa3830 |
| null | null | null | deepseek-v4-flash | 0 | 75585298 | 295 | 833437 | 99701 | 74652160 | 0 | 0 | 879423 | 0 | 2026-12-19 | pi:reconstruct=01a290ac-f710-756c-8884-d0e19727c5c6 |
| null | null | null | deepseek-v4-flash | 0 | 24956036 | 199 | 341478 | 42910 | 24571648 | 0 | 0 | 443060 | 0 | 2026-12-20 | pi:reconstruct=01a290c9-f81d-756c-8884-d0e21f510a27 |
| null | null | null | deepseek-v4-flash | 0 | 21676050 | 161 | 395939 | 35055 | 21245056 | 0 | 0 | 375492 | 0 | 2026-12-20 | pi:reconstruct=01a290d7-afc7-756c-8884-d0e50c74bb62 |
| null | null | null | deepseek-v4-flash | 0 | 24775992 | 169 | 542894 | 52362 | 24180736 | 0 | 0 | 413286 | 0 | 2026-12-20 | pi:reconstruct=01a290e1-9f3e-756c-8884-d0e76555ef04 |
| null | null | null | deepseek-v4-flash | 0 | 11455667 | 108 | 268601 | 29178 | 11157888 | 0 | 0 | 277564 | 0 | 2026-12-20 | pi:reconstruct=01a293d9-943e-756c-8884-d0e8937bb683 |
| null | null | null | deepseek-v4-flash | 0 | 14962618 | 119 | 318301 | 34269 | 14610048 | 0 | 0 | 491801 | 0 | 2026-12-20 | pi:reconstruct=01a293df-8b35-756c-8884-d0ebc3dd1479 |
| null | null | null | deepseek-v4-flash | 0 | 9840325 | 95 | 197521 | 23732 | 9619072 | 0 | 0 | 582440 | 0 | 2026-12-20 | pi:reconstruct=01a293e6-d298-756c-8884-d0edab4e276a |
| null | null | null | deepseek-v4-flash | 0 | 21761238 | 146 | 376317 | 37465 | 21347456 | 0 | 0 | 367830 | 0 | 2026-12-20 | pi:reconstruct=01a293eb-2565-756c-8884-d0ee8eb6ef01 |
| null | null | null | deepseek-v4-flash | 0 | 24468603 | 176 | 361670 | 41525 | 24065408 | 0 | 0 | 971993 | 0 | 2026-12-20 | pi:reconstruct=01a293f4-4d26-756c-8884-d0f10d1dc525 |
| null | null | null | deepseek-v4-flash | 0 | 19102300 | 144 | 380660 | 40680 | 18680960 | 0 | 0 | 366573 | 0 | 2026-12-20 | pi:reconstruct=01a293fc-9ef7-756c-8884-d0f249dfe6fb |
| null | null | null | deepseek-v4-flash | 0 | 11162726 | 86 | 282747 | 24427 | 10855552 | 0 | 0 | 257214 | 0 | 2026-12-20 | pi:reconstruct=01a29408-d367-756c-8884-d0f5e2d664c7 |
| null | null | null | deepseek-v4-flash | 0 | 16259223 | 118 | 297889 | 38006 | 15923328 | 0 | 0 | 521045 | 0 | 2026-12-20 | pi:reconstruct=01a2940e-6792-756c-8884-d0f68d8020a9 |
| null | null | null | deepseek-v4-flash | 0 | 15961392 | 135 | 264018 | 39262 | 15658112 | 0 | 0 | 581808 | 0 | 2026-12-20 | pi:reconstruct=01a29418-e717-756c-8884-d0fa51c55618 |
| null | null | null | deepseek-v4-flash | 0 | 38523349 | 171 | 625730 | 53139 | 37844480 | 0 | 0 | 511245 | 0 | 2026-12-20 | pi:reconstruct=01a2941f-d40a-756c-8884-d0fd18171468 |
| null | null | null | deepseek-v4-flash | 0 | 15015490 | 118 | 259533 | 35061 | 14720896 | 0 | 0 | 280396 | 0 | 2026-12-20 | pi:reconstruct=01a2942c-5889-756c-8884-d0ffc02e184d |
| null | null | null | deepseek-v4-flash | 0 | 54260902 | 281 | 574006 | 69232 | 53617664 | 0 | 0 | 714269 | 0 | 2026-12-20 | pi:reconstruct=01a29434-07b8-756c-8884-d105c1b6309e |
| null | null | null | deepseek-v4-flash | 0 | 44281321 | 287 | 455782 | 62595 | 43762944 | 0 | 0 | 678589 | 0 | 2026-12-20 | pi:reconstruct=01a29446-a8ec-756c-8884-d108d32c691a |
| null | null | null | deepseek-v4-flash | 0 | 19896682 | 170 | 364306 | 43608 | 19488768 | 0 | 0 | 399073 | 0 | 2026-12-20 | pi:reconstruct=01a29457-bf1e-756c-8884-d113f056d55d |
| null | null | null | deepseek-v4-flash | 0 | 15875700 | 139 | 276037 | 47151 | 15552512 | 0 | 0 | 347699 | 0 | 2026-12-20 | pi:reconstruct=01a29462-785a-756c-8884-d1160e4f535b |
| null | null | null | deepseek-v4-flash | 0 | 98775688 | 464 | 747570 | 115286 | 97912832 | 0 | 0 | 1372626 | 0 | 2026-12-20 | pi:reconstruct=01a2946b-8207-756c-8884-d1198264ca31 |
| null | null | null | deepseek-v4-flash | 0 | 23104089 | 175 | 361677 | 41356 | 22701056 | 0 | 0 | 434903 | 0 | 2026-12-20 | pi:reconstruct=01a29489-a9d1-756c-8884-d1261454e743 |
| null | null | null | deepseek-v4-flash | 0 | 16541961 | 127 | 316864 | 33097 | 16192000 | 0 | 0 | 450679 | 0 | 2026-12-20 | pi:reconstruct=01a2949f-7d5b-756c-8884-d1285d577dd5 |
| null | null | null | deepseek-v4-flash | 0 | 43410634 | 235 | 497681 | 75961 | 42836992 | 0 | 0 | 698849 | 0 | 2026-12-20 | pi:reconstruct=01a294aa-33de-756c-8884-d12b628ca163 |
| null | null | null | deepseek-v4-flash | 0 | 47860564 | 285 | 490495 | 80213 | 47289856 | 0 | 0 | 833671 | 0 | 2026-12-20 | pi:reconstruct=01a294c5-42de-756c-8884-d12c63616ce3 |
| null | null | null | deepseek-v4-flash | 0 | 47696277 | 260 | 761300 | 81473 | 46853504 | 0 | 0 | 721243 | 0 | 2026-12-20 | pi:reconstruct=01a294d8-a2aa-756c-8884-d12fe5358623 |
| null | null | null | deepseek-v4-flash | 0 | 27840021 | 156 | 700307 | 59394 | 27080320 | 0 | 0 | 474076 | 0 | 2026-12-20 | pi:reconstruct=01a29538-0e64-756c-8884-d137c1b8da7a |
| null | null | null | deepseek-v4-flash | 0 | 152878189 | 528 | 955745 | 130188 | 151792256 | 0 | 0 | 1563837 | 0 | 2026-12-20 | pi:reconstruct=01a29570-2d08-756c-8884-d138ce8584b9 |
| null | null | null | deepseek-v4-flash | 0 | 24121878 | 153 | 344852 | 38146 | 23738880 | 0 | 0 | 385751 | 0 | 2026-12-20 | pi:reconstruct=01a295b3-2dae-756c-8884-d13b632b979c |
| null | null | null | deepseek-v4-flash | 0 | 18979518 | 127 | 333299 | 34379 | 18611840 | 0 | 0 | 309958 | 0 | 2026-12-20 | pi:reconstruct=01a295bc-e108-756c-8884-d13d924f3689 |
| null | null | null | deepseek-v4-flash | 0 | 33753736 | 211 | 445260 | 68924 | 33239552 | 0 | 0 | 529340 | 0 | 2026-12-20 | pi:reconstruct=01a295cc-a09e-756c-8884-d1415e755aa7 |
| null | null | null | deepseek-v4-flash | 0 | 56055572 | 320 | 540066 | 68850 | 55446656 | 0 | 0 | 767079 | 0 | 2026-12-21 | pi:reconstruct=01a29602-7bdc-756c-8884-d147e67752df |
| null | null | null | deepseek-v4-flash | 0 | 17388898 | 139 | 393833 | 31097 | 16963968 | 0 | 0 | 328180 | 0 | 2026-12-21 | pi:reconstruct=01a2964a-358a-756c-8884-d14a70aa3adf |
| null | null | null | deepseek-v4-flash | 0 | 67608289 | 368 | 639324 | 80901 | 66888064 | 0 | 0 | 883062 | 0 | 2026-12-21 | pi:reconstruct=01a29655-88db-77ac-be38-d55f0caaa050 |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 12663107 | 136 | 325852 | 43495 | 12293760 | 0 | 0 | 576383 | 0 | 2026-12-21 | pi:reconstruct=01a296fe-992a-77ac-be38-d56267f60e76 |
| 748-progressive-loading-second-pass | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 54679391 | 315 | 951729 | 136238 | 53591424 | 0 | 0 | 3870055 | 0 | 2026-12-18 | pi:reconstruct=01a28775-4273-756c-8884-cfb3e3579c43 |
| 748-progressive-loading-second-pass | null | null | deepseek-v4-flash | 0 | 8165570 | 83 | 241225 | 15481 | 7908864 | 0 | 0 | 289284 | 0 | 2026-12-18 | pi:reconstruct=01a287a4-740c-756c-8884-cfc1d0a66a76 |
| null | null | null | deepseek-v4-flash | 0 | 8711727 | 89 | 229343 | 14928 | 8467456 | 0 | 0 | 704026 | 0 | 2026-12-18 | pi:reconstruct=01a287b9-972f-756c-8884-cfc7182a4005 |
| 748-progressive-loading-second-pass | null | null | deepseek-v4-flash | 0 | 5458212 | 63 | 150566 | 14078 | 5293568 | 0 | 0 | 237656 | 0 | 2026-12-18 | pi:reconstruct=01a287c2-3e63-756c-8884-cfcd603b1289 |
| 748-progressive-loading-second-pass | null | null | deepseek-v4-flash | 0 | 8976083 | 86 | 185094 | 17357 | 8773632 | 0 | 0 | 308756 | 0 | 2026-12-18 | pi:reconstruct=01a287c5-bfc6-756c-8884-cfd14131db93 |
| 748-progressive-loading-second-pass | null | null | deepseek-v4-flash | 0 | 7777937 | 82 | 152209 | 14720 | 7611008 | 0 | 0 | 655759 | 0 | 2026-12-18 | pi:reconstruct=01a287cd-7fa3-756c-8884-cfd2e2b95559 |
| 748-progressive-loading-second-pass | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 15130480 | 135 | 183763 | 21277 | 14925440 | 0 | 0 | 1184912 | 0 | 2026-12-18 | pi:reconstruct=01a287d1-695a-756c-8884-cfd72d445ec4 |
| 748-progressive-loading-second-pass | null | null | deepseek-v4-flash | 0 | 5493045 | 63 | 136653 | 12904 | 5343488 | 0 | 0 | 253668 | 0 | 2026-12-18 | pi:reconstruct=01a287d5-2017-756c-8884-cfd94cdb3064 |
| null | null | null | deepseek-v4-flash | 0 | 10957951 | 118 | 164665 | 19142 | 10774144 | 0 | 0 | 714078 | 0 | 2026-12-18 | pi:reconstruct=01a287d8-8f71-756c-8884-cfdadba41e44 |
| 748-progressive-loading-second-pass | null | null | deepseek-v4-flash | 0 | 5835945 | 69 | 165678 | 16507 | 5653760 | 0 | 0 | 504023 | 0 | 2026-12-18 | pi:reconstruct=01a287de-8635-756c-8884-cfdc157854c0 |
| 748-progressive-loading-second-pass | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 25385425 | 193 | 395851 | 31750 | 24957824 | 0 | 0 | 1663614 | 0 | 2026-12-18 | pi:reconstruct=01a287e1-ae94-756c-8884-cfde14470863 |
| 748-progressive-loading-second-pass | null | null | deepseek-v4-flash | 0 | 4392677 | 55 | 113169 | 11092 | 4268416 | 0 | 0 | 222352 | 0 | 2026-12-18 | pi:reconstruct=01a287e5-ba5e-756c-8884-cfe152c5127e |
| 748-progressive-loading-second-pass | null | null | deepseek-v4-flash | 0 | 6829101 | 80 | 129565 | 14480 | 6685056 | 0 | 0 | 586455 | 0 | 2026-12-18 | pi:reconstruct=01a287f4-0653-756c-8884-cfe21213f0c3 |
| 748-progressive-loading-second-pass | null | null | deepseek-v4-flash | 0 | 25051656 | 213 | 255453 | 38699 | 24757504 | 0 | 0 | 975726 | 0 | 2026-12-18 | pi:reconstruct=01a287f6-7f7e-756c-8884-cfe4cb3ecb7d |
| 748-progressive-loading-second-pass | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 7184302 | 85 | 219343 | 20831 | 6944128 | 0 | 0 | 702788 | 0 | 2026-12-18 | pi:reconstruct=01a2881f-b888-756c-8884-cfebab11288d |
| 748-progressive-loading-second-pass | null | null | deepseek-v4-flash | 0 | 34084253 | 239 | 570620 | 44577 | 33469056 | 0 | 0 | 614346 | 0 | 2026-12-18 | pi:reconstruct=01a28894-ef74-756c-8884-cff09b06ec29 |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 37128826 | 277 | 413457 | 94697 | 36620672 | 0 | 0 | 2844328 | 0 | 2026-12-18 | pi:reconstruct=01a2891c-b10c-756c-8884-cffdbfdf5891 |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 128699299 | 566 | 970775 | 316940 | 127411584 | 0 | 0 | 5899034 | 0 | 2026-12-18 | pi:reconstruct=01a28775-6946-756c-8884-cfb51e16675e |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 48159415 | 318 | 664590 | 107433 | 47387392 | 0 | 0 | 2731028 | 0 | 2026-12-18 | pi:reconstruct=01a2891b-e819-756c-8884-cffaf27e690f |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 475241 | 10 | 37542 | 6467 | 431232 | 0 | 0 | 218555 | 3006 | 2026-12-18 | pi:reconstruct=01a2892d-5de3-7539-aeaf-635617b612ed |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 1314732 | 23 | 66848 | 7692 | 1240192 | 0 | 0 | 262494 | 300656 | 2026-12-18 | pi:reconstruct=01a2892d-5de7-7539-aeaf-6358a1fc1c69 |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 662684 | 11 | 75999 | 4029 | 582656 | 0 | 0 | 205616 | 4573 | 2026-12-18 | pi:reconstruct=01a2892d-5de9-7539-aeaf-635af85150cd |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 1269967 | 19 | 84186 | 10741 | 1175040 | 0 | 0 | 293329 | 6842 | 2026-12-18 | pi:reconstruct=01a2892d-5df3-7539-aeaf-635c8dd49db6 |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 10479276 | 111 | 230809 | 32531 | 10215936 | 0 | 0 | 823276 | 0 | 2026-12-18 | pi:reconstruct=01a2894e-9de1-756c-8884-d000eec0d25e |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 8669337 | 79 | 326332 | 112989 | 8230016 | 0 | 0 | 2429119 | 0 | 2026-12-18 | pi:reconstruct=01a289a9-eb64-756c-8884-d00a4609523f |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 2367419 | 32 | 55878 | 23541 | 2288000 | 0 | 0 | 863545 | 34848 | 2026-12-18 | pi:reconstruct=01a289ad-76d5-7539-aeaf-636306d772d8 |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 1504034 | 25 | 74455 | 6859 | 1422720 | 0 | 0 | 516641 | 5175 | 2026-12-18 | pi:reconstruct=01a289ad-7754-7539-aeaf-636481b557f1 |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 1873604 | 24 | 157563 | 18505 | 1697536 | 0 | 0 | 660959 | 31240 | 2026-12-18 | pi:reconstruct=01a289ad-7756-7539-aeaf-6367a13d3da4 |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 2006086 | 28 | 128677 | 20129 | 1857280 | 0 | 0 | 777365 | 6767 | 2026-12-18 | pi:reconstruct=01a289ad-7771-7539-aeaf-6369f13db569 |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 7524986 | 80 | 88765 | 33981 | 7402240 | 0 | 0 | 826467 | 70315 | 2026-12-18 | pi:reconstruct=01a289bb-5f18-7539-aeaf-636b06abd453 |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 802935 | 14 | 98733 | 29258 | 674944 | 0 | 0 | 346942 | 1370 | 2026-12-18 | pi:reconstruct=01a289c9-b3af-7539-aeaf-636c9ca35429 |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 95025819 | 528 | 1121960 | 168179 | 93735680 | 0 | 0 | 3471294 | 0 | 2026-12-18 | pi:reconstruct=01a289f1-256f-756c-8884-d020d69008df |
| null | null | null | unlimited:qwen/qwen4-35b-pi | 0 | 3101785 | 37 | 190941 | 40060 | 2870784 | 0 | 0 | 397275 | 0 | 2026-12-18 | pi:reconstruct=01a28b78-0c64-756c-8884-d07243a424e5 |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 2215855 | 45 | 57944 | 6103 | 2151808 | 0 | 0 | 149502 | 0 | 2026-12-18 | pi:reconstruct=01a28a37-d638-756c-8884-d033be8be926 |
| 1052-init-workspace-fresh-default | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 28679084 | 210 | 530476 | 80128 | 28068480 | 0 | 0 | 1532285 | 0 | 2026-12-18 | pi:reconstruct=01a28a46-a534-756c-8884-d036da1b0293 |
| 1052-init-workspace-fresh-default | null | null | deepseek-v4-flash | 0 | 12524467 | 106 | 298192 | 20963 | 12205312 | 0 | 0 | 222978 | 0 | 2026-12-18 | pi:reconstruct=01a28a92-eda3-756c-8884-d045e0060790 |
| 1052-init-workspace-fresh-default | null | null | deepseek-v4-flash | 0 | 15043393 | 123 | 273917 | 26820 | 14742656 | 0 | 0 | 360462 | 0 | 2026-12-18 | pi:reconstruct=01a28a96-a880-756c-8884-d04678e90049 |
| 1052-init-workspace-fresh-default | null | null | deepseek-v4-flash | 0 | 10984583 | 109 | 250776 | 20975 | 10712832 | 0 | 0 | 210816 | 0 | 2026-12-18 | pi:reconstruct=01a28a99-c368-756c-8884-d0484ace5f8b |
| null | null | null | deepseek-v4-flash | 0 | 20127147 | 157 | 317421 | 40894 | 19768832 | 0 | 0 | 371181 | 0 | 2026-12-18 | pi:reconstruct=01a28aa0-2ba1-756c-8884-d04a3f0f3f7e |
| 1052-init-workspace-fresh-default | null | null | deepseek-v4-flash | 0 | 5354828 | 60 | 182837 | 17303 | 5154688 | 0 | 0 | 169568 | 0 | 2026-12-18 | pi:reconstruct=01a28aa6-81df-756c-8884-d04cbbac7370 |
| 1052-init-workspace-fresh-default | null | null | deepseek-v4-flash | 0 | 15955320 | 161 | 169839 | 27401 | 15758080 | 0 | 0 | 429776 | 0 | 2026-12-18 | pi:reconstruct=01a28aa8-a123-756c-8884-d050e0e59462 |
| 1052-init-workspace-fresh-default | null | null | deepseek-v4-flash | 0 | 21897435 | 185 | 289045 | 30918 | 21577472 | 0 | 0 | 423285 | 0 | 2026-12-18 | pi:reconstruct=01a28aab-c64a-756c-8884-d0524bd482ab |
| 1052-init-workspace-fresh-default | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 7377110 | 81 | 237513 | 34061 | 7105536 | 0 | 0 | 573794 | 0 | 2026-12-18 | pi:reconstruct=01a28aed-140e-756c-8884-d05c78b30830 |
| 1052-init-workspace-fresh-default | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 11969343 | 141 | 160376 | 46663 | 11762304 | 0 | 0 | 707488 | 0 | 2026-12-18 | pi:reconstruct=01a28b0a-33c6-756c-8884-d06595f5fe51 |
| null | null | null | deepseek-v4-flash | 0 | 18595383 | 96 | 670808 | 76127 | 17848448 | 0 | 38801 | 509885 | 0 | 2026-12-19 | pi:reconstruct=01a28c03-1134-756c-8884-d0877b67e43f |
| 1057-test-impact-fixture-selection | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 1713022 | 29 | 124164 | 6138 | 1582720 | 0 | 0 | 195682 | 0 | 2026-12-19 | pi:reconstruct=01a28c2c-3286-756c-8884-d091b79dbc5e |
| null | null | null | deepseek-v4-flash | 0 | 10223995 | 67 | 361835 | 61200 | 9800960 | 0 | 30132 | 304217 | 0 | 2026-12-19 | pi:reconstruct=01a28c03-8668-756c-8884-d0887a8137a8 |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 1763303 | 29 | 72078 | 6745 | 1684480 | 0 | 0 | 109348 | 0 | 2026-12-19 | pi:reconstruct=01a28c2b-e7a7-756c-8884-d08eb5daa275 |
| null | null | null | deepseek-v4-flash | 0 | 74234524 | 269 | 728993 | 149371 | 73356160 | 0 | 75203 | 1111208 | 0 | 2026-12-21 | pi:reconstruct=01a2976e-4e18-77ac-be38-d56d2408accb |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 85592096 | 387 | 1019044 | 120828 | 84452224 | 0 | 0 | 2952282 | 0 | 2026-12-21 | pi:reconstruct=01a2988a-9409-77ac-be38-d5719673514c |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 47079890 | 310 | 470974 | 159636 | 46449280 | 0 | 0 | 4064290 | 0 | 2026-12-21 | pi:reconstruct=01a2995e-9cc9-77ac-be38-d582ac965b7b |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 14886626 | 153 | 231670 | 31596 | 14623360 | 0 | 0 | 850612 | 0 | 2026-12-21 | pi:reconstruct=01a299d9-8a22-77ac-be38-d597c71d87bf |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 4295659 | 52 | 248821 | 38006 | 4008832 | 0 | 0 | 574832 | 0 | 2026-12-21 | pi:reconstruct=01a29a3c-4a85-77ac-be38-d5a09d139681 |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 8791600 | 87 | 234395 | 53781 | 8503424 | 0 | 0 | 908925 | 0 | 2026-12-21 | pi:reconstruct=01a29a4d-766a-77ac-be38-d5a6b3702624 |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 2430861 | 33 | 90591 | 15278 | 2324992 | 0 | 0 | 410850 | 21421 | 2026-12-21 | pi:reconstruct=01a29a52-1d2f-7294-a741-0345df4ea7b1 |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 8708523 | 95 | 235490 | 570569 | 7902464 | 0 | 0 | 3111449 | 0 | 2026-12-21 | pi:reconstruct=01a29a72-9c8e-77ac-be38-d5b3d6f6dc06 |
| null | null | null | deepseek-v4-flash | 0 | 17521265 | 82 | 548464 | 51073 | 16921728 | 0 | 28005 | 459569 | 0 | 2026-12-21 | pi:reconstruct=01a2976f-3a69-77ac-be38-d56feaf6f640 |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 304776702 | 1014 | 986033 | 256461 | 303534208 | 0 | 0 | 6649011 | 0 | 2026-12-21 | pi:reconstruct=01a2988a-fcb9-77ac-be38-d57382422ba7 |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 2002075 | 34 | 127929 | 23138 | 1851008 | 0 | 0 | 554319 | 0 | 2026-12-21 | pi:reconstruct=01a2995e-640c-77ac-be38-d5811ed074e4 |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 10533757 | 113 | 241831 | 57814 | 10234112 | 0 | 0 | 1995000 | 0 | 2026-12-21 | pi:reconstruct=01a29967-751a-77ac-be38-d5846bf22481 |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 1415399 | 22 | 150387 | 44660 | 1220352 | 0 | 0 | 818843 | 0 | 2026-12-21 | pi:reconstruct=01a29982-6ca6-77ac-be38-d58a3e5e9e65 |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 6767884 | 90 | 180032 | 77388 | 6510464 | 0 | 0 | 1910176 | 0 | 2026-12-21 | pi:reconstruct=01a2998d-cf51-77ac-be38-d58c057226b0 |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 6362713 | 68 | 233852 | 238301 | 5890560 | 0 | 0 | 3259970 | 0 | 2026-12-21 | pi:reconstruct=01a299b8-87f8-77ac-be38-d592b6f1b501 |
| 1102-pin-drift-fold | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 48399991 | 307 | 599646 | 66841 | 47733504 | 0 | 0 | 2691533 | 0 | 2026-12-21 | pi:reconstruct=01a29947-db1d-77ac-be38-d57d6e3cf99d |
| null | null | null | deepseek-v4-flash | 0 | 40462556 | 274 | 445440 | 53852 | 39963264 | 0 | 0 | 1011093 | 0 | 2026-12-21 | pi:reconstruct=01a29973-65c4-77ac-be38-d5864b4be923 |
| 1102-pin-drift-fold | null | null | deepseek-v4-flash | 0 | 10928554 | 109 | 273452 | 22654 | 10632448 | 0 | 0 | 366174 | 0 | 2026-12-21 | pi:reconstruct=01a299a1-df6b-77ac-be38-d58e187e44e8 |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 41306194 | 266 | 660618 | 125768 | 40519808 | 0 | 0 | 2548061 | 0 | 2026-12-21 | pi:reconstruct=01a299ae-412d-77ac-be38-d59182c1db47 |
| 1102-pin-drift-fold | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 2799435 | 38 | 141274 | 19569 | 2638592 | 0 | 0 | 360382 | 50219 | 2026-12-21 | pi:reconstruct=01a299c3-3995-7294-a741-03423d425085 |
| 1107-receipt-staleness-attribution | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 36463663 | 253 | 338636 | 52707 | 36072320 | 0 | 0 | 1317423 | 0 | 2026-12-21 | pi:reconstruct=01a29a52-ea6e-77ac-be38-d5abe51f1798 |
| 1107-receipt-staleness-attribution | null | null | deepseek-v4-flash | 0 | 48640039 | 266 | 464385 | 67622 | 48108032 | 0 | 0 | 816941 | 0 | 2026-12-21 | pi:reconstruct=01a29a5f-c431-77ac-be38-d5aeb35ff31c |
| 1107-receipt-staleness-attribution | null | null | deepseek-v4-flash | 0 | 9567060 | 83 | 306034 | 20834 | 9240192 | 0 | 0 | 287671 | 0 | 2026-12-21 | pi:reconstruct=01a29a92-ceeb-77ac-be38-d5b9c3575f88 |
| 1107-receipt-staleness-attribution | null | null | deepseek-v4-flash | 0 | 11480996 | 108 | 208396 | 19864 | 11252736 | 0 | 0 | 301320 | 0 | 2026-12-21 | pi:reconstruct=01a29a94-663d-77ac-be38-d5bb414bc94b |
| 1107-receipt-staleness-attribution | null | null | deepseek-v4-flash | 0 | 34826012 | 235 | 1458642 | 293962 | 33073408 | 0 | 2776 | 1253167 | 0 | 2026-12-21 | pi:reconstruct=01a29aa3-326b-77ac-be38-d5bc5e510254 |
| 1030-telemetry-durable-sample-capture | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 30733882 | 212 | 437316 | 85622 | 30210944 | 0 | 0 | 1371752 | 0 | 2026-12-21 | pi:reconstruct=01a29b0a-3452-77ac-be38-d5cf3ca10231 |
| 1030-telemetry-durable-sample-capture | null | null | deepseek-v4-flash | 0 | 57882152 | 303 | 577334 | 74098 | 57230720 | 0 | 0 | 879587 | 0 | 2026-12-22 | pi:reconstruct=01a29b24-3f5a-77ac-be38-d5d282a7a7ca |
| 1030-telemetry-durable-sample-capture | null | null | deepseek-v4-flash | 0 | 17020081 | 135 | 331761 | 37056 | 16651264 | 0 | 0 | 381458 | 0 | 2026-12-22 | pi:reconstruct=01a29b36-f8b0-77ac-be38-d5db12d1a178 |
| 1030-telemetry-durable-sample-capture | null | null | deepseek-v4-flash | 0 | 25339350 | 194 | 495356 | 56282 | 24787712 | 0 | 1208 | 646169 | 0 | 2026-12-22 | pi:reconstruct=01a29b5c-13a4-77ac-be38-d5dfca1e79ce |
| 1030-telemetry-durable-sample-capture | null | null | deepseek-v4-flash | 0 | 36876104 | 254 | 397067 | 58045 | 36420992 | 0 | 0 | 788022 | 0 | 2026-12-22 | pi:reconstruct=01a29bd1-1008-77ac-be38-d5eac6484a99 |
| 1002-prose-contracts-machine-gates | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 42084994 | 276 | 480799 | 92899 | 41511296 | 0 | 0 | 1565905 | 0 | 2026-12-22 | pi:reconstruct=01a29b1b-8433-77ac-be38-d5d07089a19c |
| 1002-prose-contracts-machine-gates | null | null | deepseek-v4-flash | 0 | 33188131 | 234 | 397689 | 42538 | 32747904 | 0 | 0 | 655794 | 0 | 2026-12-22 | pi:reconstruct=01a29b33-d5f7-77ac-be38-d5d892a37e06 |
| 1002-prose-contracts-machine-gates | null | null | deepseek-v4-flash | 0 | 32979679 | 219 | 367471 | 45040 | 32567168 | 0 | 0 | 722348 | 0 | 2026-12-22 | pi:reconstruct=01a29b5b-921e-77ac-be38-d5ddfb05abf1 |
| 1002-prose-contracts-machine-gates | null | null | deepseek-v4-flash | 0 | 28007120 | 213 | 376033 | 41711 | 27589376 | 0 | 0 | 637837 | 0 | 2026-12-22 | pi:reconstruct=01a29b78-d93d-77ac-be38-d5e018bb39ca |
| 1002-prose-contracts-machine-gates | null | null | deepseek-v4-flash | 0 | 5237696 | 57 | 171294 | 14370 | 5052032 | 0 | 0 | 192511 | 0 | 2026-12-22 | pi:reconstruct=01a29b9b-608e-77ac-be38-d5e3b8f08c83 |
| null | null | null | deepseek-v4-flash | 0 | 34631992 | 290 | 728723 | 81189 | 33822080 | 0 | 14620 | 959747 | 0 | 2026-12-22 | pi:reconstruct=01a29b9d-de91-77ac-be38-d5e5a4ffee32 |
| 1002-prose-contracts-machine-gates | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 4259722 | 51 | 119895 | 19123 | 4120704 | 0 | 0 | 315806 | 0 | 2026-12-22 | pi:reconstruct=01a29bee-193a-77ac-be38-d5f0eb7fd44d |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 717923 | 11 | 125384 | 2843 | 589696 | 0 | 0 | 101252 | 6287 | 2026-12-22 | pi:reconstruct=01a29cf8-419a-7057-90da-4ec80400c8b0 |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 2627138 | 38 | 34412 | 20822 | 2571904 | 0 | 0 | 359612 | 2398604 | 2026-12-22 | pi:reconstruct=01a29cf8-419c-7057-90da-4eca0ecf4f93 |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 2408171 | 32 | 129178 | 25041 | 2253952 | 0 | 0 | 373300 | 8637 | 2026-12-22 | pi:reconstruct=01a29cf8-419d-7057-90da-4ecca7ac57da |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 12657677 | 95 | 256369 | 47644 | 12353664 | 0 | 0 | 819135 | 42444 | 2026-12-22 | pi:reconstruct=01a29cf8-41a6-7057-90da-4ecf9af2f1ba |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 229406 | 5 | 24895 | 7263 | 197248 | 0 | 0 | 100076 | 443 | 2026-12-22 | pi:reconstruct=01a29d10-b293-7057-90da-4ed1ac69750c |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 0 | 1 | 0 | 0 | 0 | 0 | 0 | 16305 | 0 | 2026-12-22 | pi:reconstruct=01a2a023-aaf7-75ce-9242-67abde727182 |
| 1050-materialization-gap-rungs | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 1499564 | 26 | 98925 | 15551 | 1385088 | 0 | 0 | 155594 | 6017 | 2026-12-23 | pi:reconstruct=01a2a217-7f5e-73b7-b4b1-fd508a4f846a |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 0 | 1 | 0 | 0 | 0 | 0 | 0 | 43232 | 0 | 2026-12-23 | pi:reconstruct=01a2a158-b9f1-74f0-a135-dd2baa3a7365 |
| 444-decision-substrate | null | null | deepseek-v4-flash | 0 | 773574 | 11 | 169522 | 3860 | 600192 | 0 | 0 | 55456 | 7068 | 2026-12-23 | pi:reconstruct=01a2a30c-9d44-73b7-b4b1-fd5293567530 |
| 444-decision-substrate | null | null | deepseek-v4-flash | 0 | 1065618 | 16 | 130789 | 4397 | 930432 | 0 | 0 | 67512 | 9313 | 2026-12-23 | pi:reconstruct=01a2a30c-9d46-73b7-b4b1-fd55fb7fba4a |
| 444-decision-substrate | null | null | deepseek-v4-flash | 0 | 753483 | 12 | 104140 | 2943 | 646400 | 0 | 0 | 48981 | 1896 | 2026-12-23 | pi:reconstruct=01a2a30c-bb53-73b7-b4b1-fd57365cd6db |
| 444-decision-substrate | null | null | deepseek-v4-flash | 0 | 2415640 | 29 | 104230 | 10482 | 2300928 | 0 | 0 | 155600 | 1183218 | 2026-12-23 | pi:reconstruct=01a2a30c-bc2e-73b7-b4b1-fd5935f74000 |
| 444-decision-substrate | null | null | deepseek-v4-flash | 0 | 2868367 | 37 | 139267 | 5772 | 2723328 | 0 | 0 | 125466 | 26587 | 2026-12-23 | pi:reconstruct=01a2a326-b064-73b7-b4b1-fd5abefc6a6e |
| 1023-product-proj-purge | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 4025225 | 52 | 76971 | 14174 | 3934080 | 0 | 0 | 328589 | 1734657 | 2026-12-26 | pi:reconstruct=01a2afba-f786-7524-be1b-9f9cb022786d |
| 1023-product-proj-purge | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 3469457 | 43 | 134866 | 18111 | 3316480 | 0 | 0 | 435584 | 1451171 | 2026-12-26 | pi:reconstruct=01a2afba-f7e0-7524-be1b-9f9fe9159600 |
| 1023-product-proj-purge | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 1146748 | 19 | 49204 | 7880 | 1089664 | 0 | 0 | 182462 | 41172 | 2026-12-26 | pi:reconstruct=01a2afbb-015c-7524-be1b-9fa03ef38f52 |
| 1023-product-proj-purge | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 1041971 | 18 | 45163 | 6984 | 989824 | 0 | 0 | 155692 | 23347 | 2026-12-26 | pi:reconstruct=01a2afbb-0217-7524-be1b-9fa275a69003 |
| 1023-product-proj-purge | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 3080822 | 46 | 64994 | 33812 | 2982016 | 0 | 0 | 1026923 | 25610 | 2026-12-26 | pi:reconstruct=01a2afcd-87bb-7524-be1b-9fa484750340 |
| 1037-guard-relay-packet-writes | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 1822654 | 27 | 116132 | 26138 | 1680384 | 0 | 0 | 533178 | 6205 | 2026-12-26 | pi:reconstruct=01a2b32f-7e8d-7524-be1b-9fdbe58a2fc5 |
| 1037-guard-relay-packet-writes | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 399909 | 9 | 10814 | 743 | 388352 | 0 | 0 | 36350 | 56654 | 2026-12-26 | pi:reconstruct=01a2b338-1345-7524-be1b-9fdc29dc6db4 |
| 1037-guard-relay-packet-writes | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 967794 | 15 | 61332 | 17374 | 889088 | 0 | 0 | 201410 | 8442 | 2026-12-26 | pi:reconstruct=01a2b339-26d1-7524-be1b-9fdfddf35af2 |
| 1037-guard-relay-packet-writes | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 326981 | 7 | 22417 | 3892 | 300672 | 0 | 0 | 37346 | 1377 | 2026-12-26 | pi:reconstruct=01a2b33c-65b4-7524-be1b-9fe150acd0c8 |
| 1129-telemetry-session-row-pingpong | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 1451828 | 29 | 91340 | 10216 | 1350272 | 0 | 0 | 169881 | 245453 | 2026-12-26 | pi:reconstruct=01a2b38a-6e35-7524-be1b-9fee81204dd4 |
| 1129-telemetry-session-row-pingpong | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 1064857 | 21 | 45061 | 5012 | 1014784 | 0 | 0 | 79579 | 151443 | 2026-12-26 | pi:reconstruct=01a2b38c-430d-7524-be1b-9ff076b52143 |
| 1125-crate-suite-bun-progress-feedback | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 19470467 | 186 | 447794 | 28369 | 18994304 | 0 | 0 | 848658 | 0 | 2026-12-27 | pi:reconstruct=01a2b5e7-358a-7418-9480-a40ce7777c49 |
| 1125-crate-suite-bun-progress-feedback | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 4497854 | 60 | 177803 | 17203 | 4302848 | 0 | 0 | 366812 | 0 | 2026-12-27 | pi:reconstruct=01a2b60f-f97d-7418-9480-a41a87e857d5 |
| 1125-crate-suite-bun-progress-feedback | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 50377566 | 368 | 386188 | 48210 | 49943168 | 0 | 0 | 1175140 | 0 | 2026-12-27 | pi:reconstruct=01a2b616-6705-7418-9480-a41c3551f1fe |
| 1132-retention-eligibility-predicate | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 3300785 | 46 | 180784 | 12673 | 3107328 | 0 | 0 | 339560 | 0 | 2026-12-27 | pi:reconstruct=01a2b5e7-7e83-7418-9480-a40e68cb63a7 |
| 1132-retention-eligibility-predicate | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 3551655 | 54 | 128704 | 12391 | 3410560 | 0 | 0 | 371291 | 0 | 2026-12-27 | pi:reconstruct=01a2b5eb-89ce-7418-9480-a41162f3f05f |
| 1132-retention-eligibility-predicate | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 7709170 | 96 | 654599 | 24427 | 7030144 | 0 | 0 | 503571 | 0 | 2026-12-27 | pi:reconstruct=01a2b5ee-0463-7418-9480-a412038212a9 |
| 1132-retention-eligibility-predicate | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 12970230 | 152 | 197489 | 36613 | 12736128 | 0 | 0 | 640525 | 0 | 2026-12-27 | pi:reconstruct=01a2b646-3f3a-7418-9480-a41fe9b039b6 |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 7037777 | 102 | 156215 | 16538 | 6865024 | 0 | 0 | 371566 | 0 | 2026-12-27 | pi:reconstruct=01a2b650-8c87-7418-9480-a42088a837cb |
| 1132-retention-eligibility-predicate | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 1278916 | 25 | 74140 | 4520 | 1200256 | 0 | 0 | 162713 | 0 | 2026-12-27 | pi:reconstruct=01a2b66b-e585-7418-9480-a422e8fba1cc |
| 1132-retention-eligibility-predicate | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 5555033 | 74 | 177613 | 19980 | 5357440 | 0 | 0 | 446910 | 0 | 2026-12-27 | pi:reconstruct=01a2b66c-8e34-7418-9480-a42405653d62 |
| 1040-test-diet-coverage-floor | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 65295020 | 356 | 563673 | 111827 | 64619520 | 0 | 0 | 2802738 | 0 | 2026-12-27 | pi:reconstruct=01a2b91d-4490-7418-9480-a42fc67eb8ef |
| 1040-test-diet-coverage-floor | null | null | deepseek-v4-flash | 0 | 32691053 | 210 | 478359 | 85206 | 32127488 | 0 | 0 | 728048 | 0 | 2026-12-27 | pi:reconstruct=01a2b942-2111-7418-9480-a4444bf81095 |
| 1040-test-diet-coverage-floor | null | null | deepseek-v4-flash | 0 | 13460665 | 119 | 270502 | 25363 | 13164800 | 0 | 0 | 351664 | 0 | 2026-12-27 | pi:reconstruct=01a2b95b-3e13-7418-9480-a45785a8c75f |
| 1040-test-diet-coverage-floor | null | null | deepseek-v4-flash | 0 | 11750645 | 117 | 222933 | 28704 | 11499008 | 0 | 0 | 352165 | 0 | 2026-12-27 | pi:reconstruct=01a2b977-e7ab-7418-9480-a46677c13018 |
| 1040-test-diet-coverage-floor | null | null | deepseek-v4-flash | 0 | 12521216 | 108 | 291409 | 26927 | 12202880 | 0 | 0 | 347124 | 0 | 2026-12-27 | pi:reconstruct=01a2b992-fd04-7418-9480-a46f4861e95b |
| 1040-test-diet-coverage-floor | null | null | deepseek-v4-flash | 0 | 12704351 | 115 | 253255 | 32536 | 12418560 | 0 | 0 | 290365 | 0 | 2026-12-27 | pi:reconstruct=01a2b9a9-e0ae-7418-9480-a477f013b709 |
| 1040-test-diet-coverage-floor | null | null | deepseek-v4-flash | 0 | 65256135 | 355 | 971551 | 95016 | 64189568 | 0 | 8202 | 1127878 | 0 | 2026-12-27 | pi:reconstruct=01a2b9b4-ba08-7418-9480-a47c07b9da4f |
| 1040-test-diet-coverage-floor | null | null | deepseek-v4-flash | 0 | 18756797 | 158 | 290749 | 39296 | 18426752 | 0 | 0 | 553696 | 0 | 2026-12-28 | pi:reconstruct=01a2ba12-c57b-70ef-acee-902f7c3d9b60 |
| 1040-test-diet-coverage-floor | null | null | deepseek-v4-flash | 0 | 9149886 | 95 | 173842 | 17708 | 8958336 | 0 | 0 | 405735 | 0 | 2026-12-28 | pi:reconstruct=01a2ba28-f17b-70ef-acee-903d59737dfa |
| 1040-test-diet-coverage-floor | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 16941363 | 158 | 198524 | 29367 | 16713472 | 0 | 0 | 448063 | 0 | 2026-12-28 | pi:reconstruct=01a2ba31-7398-70ef-acee-903f17f7a5bc |
| 1040-test-diet-coverage-floor | null | null | deepseek-v4-flash | 0 | 19694001 | 152 | 270546 | 34783 | 19388672 | 0 | 0 | 682782 | 0 | 2026-12-28 | pi:reconstruct=01a2ba33-e578-70ef-acee-90404be926e4 |
| 1040-test-diet-coverage-floor | null | null | deepseek-v4-flash | 0 | 17148212 | 138 | 301905 | 28643 | 16817664 | 0 | 0 | 536792 | 0 | 2026-12-28 | pi:reconstruct=01a2ba42-91bd-70ef-acee-90468642302b |
| 1040-test-diet-coverage-floor | null | null | deepseek-v4-flash | 0 | 11001369 | 109 | 200857 | 24064 | 10776448 | 0 | 0 | 421511 | 0 | 2026-12-28 | pi:reconstruct=01a2ba4a-bf34-70ef-acee-9048c96bd101 |
| 1040-test-diet-coverage-floor | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 5847595 | 71 | 257958 | 33669 | 5555968 | 0 | 0 | 619272 | 0 | 2026-12-28 | pi:reconstruct=01a2ba5a-aa9b-70ef-acee-904bf9588d2a |
| 1040-test-diet-coverage-floor | null | null | deepseek-v4-flash | 0 | 22457434 | 159 | 358436 | 44598 | 22054400 | 0 | 0 | 764159 | 0 | 2026-12-28 | pi:reconstruct=01a2baa8-d021-70ef-acee-90534bd522e3 |
| 1040-test-diet-coverage-floor | null | null | deepseek-v4-flash | 0 | 20334767 | 156 | 292190 | 46033 | 19996544 | 0 | 0 | 643876 | 0 | 2026-12-28 | pi:reconstruct=01a2babe-fb17-70ef-acee-905b954e677c |
| 1040-test-diet-coverage-floor | null | null | deepseek-v4-flash | 0 | 22464758 | 157 | 562894 | 63656 | 21838208 | 0 | 8288 | 766083 | 0 | 2026-12-28 | pi:reconstruct=01a2bad1-2b99-70ef-acee-9063690fd093 |
| 1040-test-diet-coverage-floor | null | null | deepseek-v4-flash | 0 | 16703707 | 124 | 276069 | 41974 | 16385664 | 0 | 0 | 453776 | 0 | 2026-12-28 | pi:reconstruct=01a2baeb-bbde-70ef-acee-90737a133a9f |
| 1040-test-diet-coverage-floor | null | null | deepseek-v4-flash | 0 | 17179888 | 130 | 295204 | 45388 | 16839296 | 0 | 0 | 616801 | 0 | 2026-12-28 | pi:reconstruct=01a2bafa-8ffb-70ef-acee-907844dccc0c |
| 1040-test-diet-coverage-floor | null | null | deepseek-v4-flash | 0 | 9642049 | 91 | 359112 | 33785 | 9249152 | 0 | 534 | 365013 | 0 | 2026-12-28 | pi:reconstruct=01a2bb0b-ff44-70ef-acee-907ce6c03f5d |
| 1040-test-diet-coverage-floor | null | null | deepseek-v4-flash | 0 | 50438629 | 263 | 538386 | 98003 | 49802240 | 0 | 0 | 1610462 | 0 | 2026-12-28 | pi:reconstruct=01a2bb28-057c-70ef-acee-909310f1ac94 |
| null | null | null | deepseek-v4-flash | 0 | 72343420 | 328 | 620467 | 98121 | 71624832 | 0 | 0 | 1426536 | 0 | 2026-12-28 | pi:reconstruct=01a2bb58-2b74-70ef-acee-909b5817aafe |
| 1040-test-diet-coverage-floor | null | null | deepseek-v4-flash | 0 | 156307526 | 603 | 948538 | 124428 | 155234560 | 0 | 0 | 2888641 | 0 | 2026-12-28 | pi:reconstruct=01a2bbb9-20af-70ef-acee-90a4a9624167 |
| 1040-test-diet-coverage-floor | null | null | deepseek-v4-flash | 0 | 6051836 | 62 | 224139 | 10609 | 5817088 | 0 | 0 | 229968 | 29502 | 2026-12-28 | pi:reconstruct=01a2bccb-8ec1-75ac-9e35-5cfc6d82c5da |
| 1040-test-diet-coverage-floor | null | null | deepseek-v4-flash | 0 | 5892931 | 55 | 252890 | 8681 | 5631360 | 0 | 0 | 237138 | 1268404 | 2026-12-28 | pi:reconstruct=01a2bccb-b1f3-75ac-9e35-5cfe8d8fc553 |
| 1040-test-diet-coverage-floor | null | null | deepseek-v4-flash | 0 | 48283 | 2 | 70 | 85 | 48128 | 0 | 0 | 3598 | 175 | 2026-12-28 | pi:reconstruct=01a2bcdf-4f53-75ac-9e35-5d01257d9402 |
| null | null | null | subscription:deepseek/deepseek-v4.1-flash-1214 | 0 | 505833586 | 1047 | 1690960 | 646434 | 503496192 | 0 | 0 | 16525562 | 0 | 2026-12-28 | pi:reconstruct=01a2bdfa-39d6-70ef-acee-90c8d1a003ef |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 73676831 | 400 | 811832 | 160359 | 72704640 | 0 | 0 | 3749760 | 0 | 2026-12-29 | pi:reconstruct=01a2c022-2c7b-70ef-acee-912795f81039 |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 38369299 | 278 | 434369 | 66322 | 37868608 | 0 | 0 | 921648 | 0 | 2026-12-29 | pi:reconstruct=01a2c34d-be04-70ef-acee-917baa98cacc |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 27245822 | 194 | 490843 | 72611 | 26682368 | 0 | 0 | 2363562 | 0 | 2026-12-27 | pi:reconstruct=01a2b91d-9551-7418-9480-a4308b350813 |
| 1124-qdiv0-preset-package | null | null | deepseek-v4-flash | 0 | 16677380 | 136 | 300900 | 30752 | 16345728 | 0 | 0 | 412952 | 0 | 2026-12-27 | pi:reconstruct=01a2b95a-5b32-7418-9480-a455a8a655f4 |
| 1124-qdiv0-preset-package | null | null | deepseek-v4-flash | 0 | 16363428 | 123 | 315980 | 31192 | 16016256 | 0 | 0 | 392946 | 0 | 2026-12-27 | pi:reconstruct=01a2b963-2ef1-7418-9480-a45d7e161839 |
| 1124-qdiv0-preset-package | null | null | deepseek-v4-flash | 0 | 49801455 | 224 | 571461 | 91946 | 49138048 | 0 | 0 | 810810 | 0 | 2026-12-27 | pi:reconstruct=01a2b96b-7168-7418-9480-a461147186cf |
| 1124-qdiv0-preset-package | null | null | deepseek-v4-flash | 0 | 31067780 | 213 | 309939 | 39761 | 30718080 | 0 | 0 | 573702 | 0 | 2026-12-27 | pi:reconstruct=01a2b978-a4d5-7418-9480-a468594f50e6 |
| 1124-qdiv0-preset-package | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 10191875 | 111 | 204248 | 31019 | 9956608 | 0 | 0 | 560349 | 0 | 2026-12-27 | pi:reconstruct=01a2b982-fb19-7418-9480-a46a2609c75d |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 27613155 | 253 | 488551 | 50300 | 27074304 | 0 | 0 | 1218569 | 0 | 2026-12-27 | pi:reconstruct=01a2b98b-811a-7418-9480-a46d5f8511c3 |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 102913855 | 558 | 1132199 | 89496 | 101692160 | 0 | 0 | 2840592 | 0 | 2026-12-27 | pi:reconstruct=01a2b91d-c25e-7418-9480-a433e5992e6d |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 1983867 | 38 | 85738 | 11281 | 1886848 | 0 | 0 | 177534 | 23509 | 2026-12-27 | pi:reconstruct=01a2b979-6490-7524-be1b-a012b009ba64 |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 12329060 | 115 | 257574 | 112190 | 11959296 | 0 | 0 | 1448181 | 57516 | 2026-12-27 | pi:reconstruct=01a2b979-905e-7524-be1b-a014bfc2c2fe |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 15090078 | 113 | 368654 | 74640 | 14646784 | 0 | 0 | 1200497 | 0 | 2026-12-28 | pi:reconstruct=01a2bad2-f42f-70ef-acee-90648342223f |
| null | null | null | deepseek-v4-flash | 0 | 41440206 | 298 | 407172 | 64074 | 40968960 | 0 | 0 | 1563864 | 0 | 2026-12-28 | pi:reconstruct=01a2bae8-1dfc-70ef-acee-9071ce242377 |
| null | null | null | deepseek-v4-flash | 0 | 34487324 | 215 | 773197 | 86991 | 33627136 | 0 | 24269 | 1192895 | 0 | 2026-12-28 | pi:reconstruct=01a2bb2f-bfc8-70ef-acee-90945fd378b2 |
| null | null | null | deepseek-v4-flash | 0 | 29651361 | 200 | 405398 | 62731 | 29183232 | 0 | 0 | 1059204 | 0 | 2026-12-28 | pi:reconstruct=01a2bcc1-bf59-70ef-acee-90aa3e96246b |
| null | null | null | deepseek-v4-flash | 0 | 190552787 | 642 | 1443084 | 133831 | 188975872 | 0 | 786 | 3203403 | 0 | 2026-12-28 | pi:reconstruct=01a2bce9-6a3b-70ef-acee-90b969372157 |
| null | null | null | deepseek-v4-flash | 0 | 22234809 | 179 | 333393 | 31976 | 21869440 | 0 | 0 | 609234 | 0 | 2026-12-28 | pi:reconstruct=01a2bdfa-d1fa-70ef-acee-90ca44382b1a |
| null | null | null | deepseek-v4-flash | 0 | 38487819 | 271 | 420755 | 50040 | 38017024 | 0 | 0 | 1078003 | 0 | 2026-12-28 | pi:reconstruct=01a2be28-c045-70ef-acee-90db7c97314b |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 6336052 | 84 | 281117 | 36503 | 6018432 | 0 | 0 | 646076 | 0 | 2026-12-28 | pi:reconstruct=01a2be6c-026c-70ef-acee-90e9375235ff |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 378701 | 8 | 15534 | 1823 | 361344 | 0 | 0 | 33996 | 0 | 2026-12-28 | pi:reconstruct=01a2bea4-40d4-70ef-acee-90f1e8e37bdd |
| 1149-canary-platform-binaries | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 30892673 | 203 | 404919 | 84042 | 30403712 | 0 | 0 | 2334693 | 0 | 2026-12-28 | pi:reconstruct=01a2be25-864a-70ef-acee-90d51ff73384 |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 549371 | 11 | 46266 | 2369 | 500736 | 0 | 0 | 249975 | 0 | 2026-12-28 | pi:reconstruct=01a2be27-2e3e-70ef-acee-90d999280ce6 |
| 1149-canary-platform-binaries | null | null | deepseek-v4-flash | 0 | 34132645 | 203 | 418279 | 50238 | 33664128 | 0 | 0 | 892618 | 0 | 2026-12-28 | pi:reconstruct=01a2be59-acaa-70ef-acee-90e3be845aab |
| 1149-canary-platform-binaries | null | null | deepseek-v4-flash | 0 | 85511038 | 393 | 649690 | 120996 | 84740352 | 0 | 0 | 1501111 | 0 | 2026-12-28 | pi:reconstruct=01a2be70-c343-70ef-acee-90ed2b3916d8 |
| 1149-canary-platform-binaries | null | null | deepseek-v4-flash | 0 | 9891320 | 96 | 250723 | 22421 | 9618176 | 0 | 0 | 337653 | 0 | 2026-12-28 | pi:reconstruct=01a2beba-6232-70ef-acee-90fa9f47bf27 |
| 1149-canary-platform-binaries | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 52655839 | 341 | 631468 | 84403 | 51939968 | 0 | 0 | 2064781 | 0 | 2026-12-28 | pi:reconstruct=01a2bed6-eebd-70ef-acee-910622b6c884 |
| 1149-canary-platform-binaries | null | null | subscription:deepseek/deepseek-v4.1-flash-1214 | 0 | 259229 | 5 | 82662 | 4279 | 172288 | 0 | 0 | 90508 | 45688 | 2026-12-28 | pi:reconstruct=01a2bede-9d17-75ac-9e35-5d0984ea4784 |
| 1149-canary-platform-binaries | null | null | subscription:deepseek/deepseek-v4.1-flash-1214 | 0 | 1292930 | 13 | 140062 | 16996 | 1135872 | 0 | 0 | 294378 | 83533 | 2026-12-28 | pi:reconstruct=01a2bede-9d21-75ac-9e35-5d0b08913c1d |
| 1149-canary-platform-binaries | null | null | subscription:deepseek/deepseek-v4.1-flash-1214 | 0 | 771492 | 11 | 85364 | 11312 | 674816 | 0 | 0 | 246327 | 66799 | 2026-12-28 | pi:reconstruct=01a2bede-9d2b-75ac-9e35-5d0c52ee9536 |
| 1149-canary-platform-binaries | null | null | subscription:deepseek/deepseek-v4.1-flash-1214 | 0 | 352950 | 6 | 41034 | 3948 | 307968 | 0 | 0 | 86177 | 2686 | 2026-12-28 | pi:reconstruct=01a2bee0-b5c6-75ac-9e35-5d0e50ce56ca |
| 1149-canary-platform-binaries | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 7922153 | 128 | 190239 | 14922 | 7716992 | 0 | 0 | 595495 | 0 | 2026-12-29 | pi:reconstruct=01a2bfd9-a16d-70ef-acee-911b333a1945 |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 523330 | 14 | 58740 | 2616 | 461974 | 0 | 0 | 784504 | 0 | 2026-12-29 | pi:reconstruct=01a2c23c-c8b2-70ef-acee-9132644bc15e |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 788830 | 16 | 18769 | 6413 | 763648 | 0 | 0 | 155188 | 0 | 2026-12-29 | pi:reconstruct=01a2c25b-0df8-70ef-acee-914376900d6c |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 24499199 | 170 | 405273 | 100966 | 23992960 | 0 | 0 | 2575209 | 0 | 2026-12-28 | pi:reconstruct=01a2be25-b99f-70ef-acee-90d7a2776071 |
| null | null | null | deepseek-v4-flash | 0 | 39946073 | 284 | 403570 | 59623 | 39482880 | 0 | 0 | 1153600 | 0 | 2026-12-28 | pi:reconstruct=01a2be55-d05a-70ef-acee-90e1f48560c4 |
| null | null | null | deepseek-v4-flash | 0 | 37335734 | 224 | 454723 | 51827 | 36829184 | 0 | 0 | 888498 | 0 | 2026-12-28 | pi:reconstruct=01a2be6d-5730-70ef-acee-90eab4ae94c5 |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 5617104 | 68 | 171146 | 29382 | 5416576 | 0 | 0 | 577244 | 0 | 2026-12-28 | pi:reconstruct=01a2bec9-c00a-70ef-acee-90fed2bafe6b |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 18466688 | 195 | 213071 | 50353 | 18203264 | 0 | 0 | 1262511 | 0 | 2026-12-28 | pi:reconstruct=01a2bed9-4f41-70ef-acee-9109d5c6cbd7 |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 1336657 | 26 | 64707 | 6798 | 1265152 | 0 | 0 | 340098 | 0 | 2026-12-29 | pi:reconstruct=01a2bfd6-803f-70ef-acee-91199b77f57c |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 2682125 | 48 | 170265 | 4852 | 2507008 | 0 | 0 | 201746 | 0 | 2026-12-29 | pi:reconstruct=01a2bfdd-b0ab-70ef-acee-911c0c01be5b |
| 1150-pin-drift-fold | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 17244465 | 119 | 353259 | 110086 | 16781120 | 0 | 0 | 1473339 | 0 | 2026-12-29 | pi:reconstruct=01a2c25b-58c7-70ef-acee-91449ac99a04 |
| 1150-pin-drift-fold | null | null | deepseek-v4-flash | 0 | 21469738 | 177 | 345311 | 36299 | 21088128 | 0 | 0 | 714494 | 0 | 2026-12-29 | pi:reconstruct=01a2c276-4088-70ef-acee-9149b0c48a8f |
| 1150-pin-drift-fold | null | null | deepseek-v4-flash | 0 | 5138038 | 60 | 199333 | 16977 | 4921728 | 0 | 0 | 229793 | 0 | 2026-12-29 | pi:reconstruct=01a2c284-cf6e-70ef-acee-91537dd2f976 |
| 1150-pin-drift-fold | null | null | deepseek-v4-flash | 0 | 17918409 | 156 | 302670 | 28347 | 17587392 | 0 | 0 | 508651 | 0 | 2026-12-29 | pi:reconstruct=01a2c288-a27f-70ef-acee-9154b435d3ec |
| null | null | null | deepseek-v4-flash | 0 | 28047838 | 229 | 459096 | 36998 | 27551744 | 0 | 0 | 886277 | 0 | 2026-12-29 | pi:reconstruct=01a2c2cd-c857-70ef-acee-916be5ad0ec7 |
| 1003-readme-reposition | null | null | deepseek-v4-flash | 0 | 61975021 | 168 | 1598658 | 157291 | 60219072 | 0 | 81127 | 1240904 | 0 | 2026-12-29 | pi:reconstruct=01a2c39f-693a-70ef-acee-918256f24953 |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 37283073 | 270 | 558679 | 92138 | 36632256 | 0 | 0 | 1069396 | 0 | 2026-12-29 | pi:reconstruct=01a2c426-5cfb-70ef-acee-91914aa1e948 |
| null | null | null | deepseek-v4-flash | 0 | 41836155 | 126 | 1562402 | 146713 | 40127040 | 0 | 78721 | 1210803 | 0 | 2026-12-29 | pi:reconstruct=01a2c39f-a9f8-70ef-acee-91841f5765d4 |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 112110922 | 585 | 1173829 | 438085 | 110499008 | 0 | 0 | 6743733 | 0 | 2026-12-29 | pi:reconstruct=01a2c427-4380-70ef-acee-9192104a9a13 |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 10153179 | 99 | 267118 | 30829 | 9855232 | 0 | 0 | 372394 | 0 | 2026-12-30 | pi:reconstruct=01a2c542-02af-70ef-acee-9199e5842471 |
| 1161-ceremony-carriers-fold | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 33369241 | 231 | 312346 | 70015 | 32986880 | 0 | 0 | 1069969 | 0 | 2026-12-30 | pi:reconstruct=01a2c54f-2730-70ef-acee-919f9407caf6 |
| 1161-ceremony-carriers-fold | null | null | deepseek-v4-flash | 0 | 16723728 | 124 | 528698 | 29078 | 16165952 | 0 | 0 | 638502 | 0 | 2026-12-30 | pi:reconstruct=01a2c561-09d9-70ef-acee-91a85e7095c4 |
| 1161-ceremony-carriers-fold | null | null | deepseek-v4-flash | 0 | 16823653 | 133 | 303775 | 35334 | 16484544 | 0 | 0 | 484857 | 0 | 2026-12-30 | pi:reconstruct=01a2c5a0-2dc5-70ef-acee-91ab67a4ae81 |
| 1161-ceremony-carriers-fold | null | null | deepseek-v4-flash | 0 | 8435046 | 87 | 213292 | 22074 | 8199680 | 0 | 0 | 540093 | 0 | 2026-12-30 | pi:reconstruct=01a2c5aa-1f5c-70ef-acee-91ad31bafff4 |
| 1161-ceremony-carriers-fold | null | null | deepseek-v4-flash | 0 | 29365624 | 200 | 575989 | 49347 | 28740288 | 0 | 0 | 1297577 | 0 | 2026-12-30 | pi:reconstruct=01a2c5d0-8c3a-70ef-acee-91ae5df8338e |
| 1161-ceremony-carriers-fold | null | null | deepseek-v4-flash | 0 | 32670996 | 201 | 563311 | 48997 | 32058688 | 0 | 0 | 909773 | 0 | 2026-12-30 | pi:reconstruct=01a2c5ef-5b18-70ef-acee-91b0eb4270f5 |
| 1161-ceremony-carriers-fold | null | null | deepseek-v4-flash | 0 | 16894596 | 150 | 266149 | 27231 | 16601216 | 0 | 0 | 587297 | 0 | 2026-12-30 | pi:reconstruct=01a2c613-32b3-70ef-acee-91b3f2027e7d |
| 1161-ceremony-carriers-fold | null | null | deepseek-v4-flash | 0 | 17057794 | 150 | 264931 | 36831 | 16756032 | 0 | 0 | 569345 | 0 | 2026-12-30 | pi:reconstruct=01a2c61e-17d2-70ef-acee-91b4b7ed7ecb |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 337852055 | 1202 | 997125 | 179346 | 336675584 | 0 | 0 | 2845701 | 0 | 2026-12-30 | pi:reconstruct=01a2c641-5a4a-70ef-acee-91b7259d59ec |
| 1161-ceremony-carriers-fold | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 12139765 | 119 | 150006 | 26239 | 11963520 | 0 | 0 | 327981 | 568137 | 2026-12-30 | pi:reconstruct=01a2c676-adf6-75ac-9e35-5d25a130de15 |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 687868 | 15 | 50992 | 2060 | 634816 | 0 | 0 | 32323 | 567504 | 2026-12-30 | pi:reconstruct=01a2c684-c0d9-75ac-9e35-5d2700254493 |
| 1161-ceremony-carriers-fold | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 537460 | 12 | 51313 | 1923 | 484224 | 0 | 0 | 31503 | 1784 | 2026-12-30 | pi:reconstruct=01a2c68e-2fc5-75ac-9e35-5d28a9c823f4 |
| 1161-ceremony-carriers-fold | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 832297 | 16 | 61875 | 6646 | 763776 | 0 | 0 | 67394 | 2167 | 2026-12-30 | pi:reconstruct=01a2c68e-725f-75ac-9e35-5d2b6d244d73 |
| 1161-ceremony-carriers-fold | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 193220 | 5 | 2921 | 795 | 189504 | 0 | 0 | 10972 | 154 | 2026-12-30 | pi:reconstruct=01a2c68e-918c-75ac-9e35-5d2c91583aa9 |
| 1161-ceremony-carriers-fold | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 95395 | 3 | 1715 | 496 | 93184 | 0 | 0 | 9343 | 124 | 2026-12-30 | pi:reconstruct=01a2c68e-b4d4-75ac-9e35-5d2e03068c9a |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 96172 | 3 | 965 | 743 | 94464 | 0 | 0 | 6314 | 434 | 2026-12-30 | pi:reconstruct=01a2c68e-fe6a-75ac-9e35-5d30343f1a46 |
| 1161-ceremony-carriers-fold | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 655437 | 13 | 13723 | 2162 | 639552 | 0 | 0 | 33047 | 630 | 2026-12-30 | pi:reconstruct=01a2c691-0e27-75ac-9e35-5d337cb2664e |
| 1161-ceremony-carriers-fold | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 685671 | 14 | 12121 | 1870 | 671680 | 0 | 0 | 29900 | 439 | 2026-12-30 | pi:reconstruct=01a2c691-98e0-75ac-9e35-5d3483f539e9 |
| null | null | null | subscription:deepseek/deepseek-v4.1-flash-1214 | 0 | 5426732 | 34 | 447975 | 30021 | 4948736 | 0 | 0 | 376888 | 0 | 2026-12-30 | pi:reconstruct=01a2c542-52fa-70ef-acee-919a42d650b3 |
| null | null | null | deepseek-v4-flash | 0 | 58592383 | 180 | 929023 | 98432 | 57564928 | 0 | 55200 | 988112 | 0 | 2026-12-30 | pi:reconstruct=01a2c54f-f2b0-70ef-acee-91a3faf689eb |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 119893722 | 551 | 1356628 | 169350 | 118367744 | 0 | 0 | 1953936 | 0 | 2026-12-30 | pi:reconstruct=01a2c729-9481-70ef-acee-91b9bdad1ade |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 406609 | 7 | 97151 | 11666 | 297792 | 0 | 0 | 120534 | 0 | 2026-12-30 | pi:reconstruct=01a2c54f-952a-70ef-acee-91a103fb4e75 |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 26053245 | 180 | 539728 | 63021 | 25450496 | 0 | 0 | 1042843 | 0 | 2026-12-30 | pi:reconstruct=01a2c552-607d-70ef-acee-91a442099a81 |
| null | null | null | deepseek-v4-flash | 0 | 21823147 | 190 | 283105 | 35082 | 21504960 | 0 | 0 | 410942 | 0 | 2026-12-30 | pi:reconstruct=01a2c729-cb3f-70ef-acee-91bb6678c713 |
| null | null | null | deepseek-v4-flash | 0 | 19635956 | 148 | 368597 | 44511 | 19222848 | 0 | 0 | 503792 | 0 | 2026-12-30 | pi:reconstruct=01a2c73a-c7b9-70ef-acee-91bc4ecfbf98 |
| null | null | null | deepseek-v4-flash | 0 | 24866944 | 177 | 339258 | 46726 | 24480960 | 0 | 0 | 625373 | 0 | 2026-12-30 | pi:reconstruct=01a2c744-d208-70ef-acee-91be0a0ca9f3 |
| null | null | null | deepseek-v4-flash | 0 | 28100196 | 220 | 325094 | 38910 | 27736192 | 0 | 0 | 628660 | 0 | 2026-12-30 | pi:reconstruct=01a2c750-1174-70ef-acee-91c18d42db0f |
| null | null | null | deepseek-v4-flash | 0 | 13905767 | 122 | 225943 | 26960 | 13652864 | 0 | 0 | 387678 | 0 | 2026-12-30 | pi:reconstruct=01a2c767-a890-70ef-acee-91c58bcce4bf |
| null | null | null | deepseek-v4-flash | 0 | 28522155 | 218 | 334581 | 44918 | 28142656 | 0 | 0 | 675360 | 0 | 2026-12-30 | pi:reconstruct=01a2c772-f31f-70ef-acee-91c93c4702f5 |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 56527284 | 328 | 731532 | 113320 | 55682432 | 0 | 0 | 1422567 | 0 | 2026-12-30 | pi:reconstruct=01a2c7b8-cd44-70ef-acee-91cf32ec74ad |
| null | null | null | deepseek-v4-flash | 0 | 2120053 | 23 | 198498 | 6675 | 1914880 | 0 | 0 | 77166 | 2698 | 2026-12-30 | pi:reconstruct=01a2c7cf-38b1-75ac-9e35-5d37aa36efe5 |
| null | null | null | deepseek-v4-flash | 0 | 770970 | 11 | 132876 | 2190 | 635904 | 0 | 0 | 28647 | 873 | 2026-12-30 | pi:reconstruct=01a2c7d0-9b05-75ac-9e35-5d397e2bc2fe |
| null | null | null | deepseek-v4-flash | 0 | 2366795 | 26 | 209197 | 28958 | 2128640 | 0 | 20189 | 198677 | 32351 | 2026-12-30 | pi:reconstruct=01a2c7d1-47b3-75ac-9e35-5d3b011e99a7 |
| null | null | null | deepseek-v4-flash | 0 | 781406 | 12 | 80300 | 2482 | 698624 | 0 | 0 | 32547 | 898 | 2026-12-30 | pi:reconstruct=01a2c7d4-d8b1-75ac-9e35-5d3c4c44ab30 |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 40549458 | 223 | 294899 | 35743 | 40218816 | 0 | 0 | 2016062 | 0 | 2026-12-30 | pi:reconstruct=01a2c84f-e4fd-70ef-acee-91e3492f0c67 |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 36669248 | 252 | 410679 | 65417 | 36193152 | 0 | 0 | 1512865 | 0 | 2026-12-30 | pi:reconstruct=01a2c871-b7df-70ef-acee-91e8e35317ba |
| null | null | null | deepseek-v4-flash | 0 | 36505507 | 231 | 432130 | 45409 | 36027968 | 0 | 0 | 602483 | 0 | 2026-12-30 | pi:reconstruct=01a2c88c-f16b-70ef-acee-91f220fc9e2e |
| null | null | null | deepseek-v4-flash | 0 | 10251443 | 104 | 193413 | 23278 | 10034752 | 0 | 0 | 257729 | 0 | 2026-12-30 | pi:reconstruct=01a2c899-2c99-70ef-acee-91f6f28f01a9 |
| null | null | null | deepseek-v4-flash | 0 | 12348032 | 114 | 279221 | 32587 | 12036224 | 0 | 0 | 310533 | 0 | 2026-12-30 | pi:reconstruct=01a2c89f-55bc-70ef-acee-91f97245a329 |
| null | null | null | deepseek-v4-flash | 0 | 14354020 | 125 | 265137 | 36147 | 14052736 | 0 | 0 | 336233 | 0 | 2026-12-30 | pi:reconstruct=01a2c8b8-7561-70ef-acee-91ff20903bda |
| null | null | null | deepseek-v4-flash | 0 | 31137703 | 196 | 383995 | 42924 | 30710784 | 0 | 0 | 492579 | 0 | 2026-12-30 | pi:reconstruct=01a2c8c1-0d78-70ef-acee-9201b87ea454 |
| null | null | null | deepseek-v4-flash | 0 | 34242479 | 217 | 413700 | 43307 | 33785472 | 0 | 0 | 567459 | 0 | 2026-12-30 | pi:reconstruct=01a2c8cb-4db8-70ef-acee-920276ab547f |
| null | null | null | deepseek-v4-flash | 0 | 22971557 | 162 | 398318 | 40311 | 22532928 | 0 | 0 | 582624 | 0 | 2026-12-30 | pi:reconstruct=01a2c911-3473-70ef-acee-920ecf833afa |
| null | null | null | deepseek-v4-flash | 0 | 34738393 | 202 | 451828 | 44453 | 34242112 | 0 | 0 | 521114 | 0 | 2026-12-30 | pi:reconstruct=01a2c93a-12d2-70ef-acee-92120363e6f2 |
| null | null | null | deepseek-v4-flash | 0 | 29504867 | 192 | 355565 | 44726 | 29104576 | 0 | 0 | 501009 | 0 | 2026-12-30 | pi:reconstruct=01a2c943-baf8-70ef-acee-921671f88cb2 |
| null | null | null | deepseek-v4-flash | 0 | 3248867 | 41 | 157886 | 10469 | 3080512 | 0 | 0 | 113731 | 0 | 2026-12-30 | pi:reconstruct=01a2c952-7d89-70ef-acee-921e0165bbc2 |
| null | null | null | deepseek-v4-flash | 0 | 62848774 | 324 | 508473 | 63501 | 62276800 | 0 | 0 | 840034 | 0 | 2026-12-30 | pi:reconstruct=01a2c954-6fd4-70ef-acee-922153882ad1 |
| null | null | null | deepseek-v4-flash | 0 | 31027075 | 201 | 635966 | 54789 | 30336320 | 0 | 5401 | 811672 | 0 | 2026-12-31 | pi:reconstruct=01a2c992-dec6-70ef-acee-9222d7867fca |
| null | null | null | deepseek-v4-flash | 0 | 10492600 | 110 | 222717 | 27003 | 10242880 | 0 | 0 | 464131 | 0 | 2026-12-31 | pi:reconstruct=01a2ca1b-b54d-70ef-acee-923280e71a50 |
| null | null | null | deepseek-v4-flash | 0 | 34543037 | 209 | 415222 | 55367 | 34072448 | 0 | 0 | 1022024 | 0 | 2026-12-31 | pi:reconstruct=01a2ca41-064e-70ef-acee-923923d0f846 |
| null | null | null | deepseek-v4-flash | 0 | 12067178 | 118 | 246290 | 27544 | 11793344 | 0 | 0 | 560986 | 0 | 2026-12-31 | pi:reconstruct=01a2ca63-eaa4-70ef-acee-923c20e31b66 |
| null | null | null | deepseek-v4-flash | 0 | 95735111 | 428 | 1494941 | 89258 | 94150912 | 0 | 0 | 1804152 | 0 | 2026-12-31 | pi:reconstruct=01a2ca8b-1b3f-70ef-acee-923e3c1d32a9 |
| 1180-docs-site-content-gaps | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 112370689 | 499 | 762570 | 97335 | 111510784 | 0 | 0 | 1724508 | 0 | 2026-12-30 | pi:reconstruct=01a2c896-fea9-70ef-acee-91f5ef755854 |
| 1180-docs-site-content-gaps | null | null | deepseek-v4-flash | 0 | 21408418 | 164 | 353843 | 32431 | 21022144 | 0 | 0 | 427985 | 0 | 2026-12-30 | pi:reconstruct=01a2c8cc-9dc9-70ef-acee-9204f3f6b3e0 |
| 1180-docs-site-content-gaps | null | null | deepseek-v4-flash | 0 | 13908085 | 95 | 396821 | 26976 | 13484288 | 0 | 0 | 377264 | 0 | 2026-12-30 | pi:reconstruct=01a2c8d2-dada-70ef-acee-9206e213d697 |
| null | null | null | deepseek-v4-flash | 0 | 39282371 | 242 | 472779 | 65848 | 38743744 | 0 | 0 | 677153 | 0 | 2026-12-30 | pi:reconstruct=01a2c8d9-3283-70ef-acee-92086cb4e012 |
| 1180-docs-site-content-gaps | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 28700139 | 188 | 828318 | 75533 | 27796288 | 0 | 0 | 1310111 | 0 | 2026-12-30 | pi:reconstruct=01a2c919-5f81-70ef-acee-921143c4ef3c |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 32253455 | 223 | 537514 | 79013 | 31636928 | 0 | 0 | 1145440 | 0 | 2026-12-30 | pi:reconstruct=01a2c950-11a8-70ef-acee-92195159e26d |
| 1180-docs-site-content-gaps | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 81455953 | 494 | 445981 | 154804 | 80855168 | 0 | 0 | 2418607 | 0 | 2026-12-30 | pi:reconstruct=01a2c950-33fa-70ef-acee-921b7c309f1c |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 820395 | 14 | 38230 | 2453 | 779712 | 0 | 0 | 62618 | 0 | 2026-12-30 | pi:reconstruct=01a2c950-514c-70ef-acee-921df56365fa |
| 1180-docs-site-content-gaps | null | null | deepseek-v4-flash | 0 | 42445400 | 245 | 500091 | 55069 | 41890240 | 0 | 0 | 790841 | 0 | 2027-01-01 | pi:reconstruct=01a2d317-85e2-70ef-acee-9280a8a2e4d3 |
| null | null | null | deepseek-v4-flash | 0 | 79090902 | 403 | 888331 | 123659 | 78078912 | 0 | 0 | 1376293 | 0 | 2027-01-01 | pi:reconstruct=01a2d345-6a16-70ef-acee-9285bb772a4a |
| 1180-docs-site-content-gaps | null | null | deepseek-v4-flash | 0 | 2388943 | 38 | 182701 | 6434 | 2199808 | 0 | 0 | 80674 | 7422 | 2027-01-01 | pi:reconstruct=01a2d35e-c80a-75ac-9e35-5d480a383988 |
| 1180-docs-site-content-gaps | null | null | deepseek-v4-flash | 0 | 11083985 | 101 | 244337 | 12640 | 10827008 | 0 | 0 | 224087 | 15457 | 2027-01-01 | pi:reconstruct=01a2d35e-c81a-75ac-9e35-5d4aa50af4e6 |
| 1180-docs-site-content-gaps | null | null | deepseek-v4-flash | 0 | 3349234 | 45 | 152648 | 7466 | 3189120 | 0 | 0 | 93244 | 4286 | 2027-01-01 | pi:reconstruct=01a2d35e-e32b-75ac-9e35-5d4ddad428da |
| 1180-docs-site-content-gaps | null | null | deepseek-v4-flash | 0 | 14317772 | 141 | 226871 | 23189 | 14067712 | 0 | 0 | 276187 | 12649 | 2027-01-01 | pi:reconstruct=01a2d35e-f778-75ac-9e35-5d4eae0402dd |
| 1180-docs-site-content-gaps | null | null | deepseek-v4-flash | 0 | 12925127 | 116 | 278260 | 18387 | 12628480 | 0 | 0 | 295625 | 12044 | 2027-01-01 | pi:reconstruct=01a2d3ae-475c-75ac-9e35-5d5014976a79 |
| 1180-docs-site-content-gaps | null | null | deepseek-v4-flash | 0 | 9659955 | 101 | 227026 | 20961 | 9411968 | 0 | 0 | 303935 | 17829 | 2027-01-01 | pi:reconstruct=01a2d3ae-475e-75ac-9e35-5d53b0cc0386 |
| 1180-docs-site-content-gaps | null | null | deepseek-v4-flash | 0 | 2043040 | 33 | 85721 | 6087 | 1951232 | 0 | 0 | 72294 | 5246 | 2027-01-01 | pi:reconstruct=01a2d3ae-606f-75ac-9e35-5d55d78f070d |
| 1180-docs-site-content-gaps | null | null | deepseek-v4-flash | 0 | 5826221 | 69 | 256089 | 11604 | 5558528 | 0 | 0 | 133144 | 5505 | 2027-01-01 | pi:reconstruct=01a2d3ae-6094-75ac-9e35-5d579bf1da90 |
| 1180-docs-site-content-gaps | null | null | deepseek-v4-flash | 0 | 937491 | 16 | 22524 | 3351 | 911616 | 0 | 0 | 57100 | 11959 | 2027-01-02 | pi:reconstruct=01a2d3c1-5008-75ac-9e35-5d591ea97617 |
| 1180-docs-site-content-gaps | null | null | deepseek-v4-flash | 0 | 2433650 | 34 | 74379 | 10343 | 2348928 | 0 | 0 | 123085 | 12497 | 2027-01-02 | pi:reconstruct=01a2d3c1-500e-75ac-9e35-5d5bb329082c |
| 1180-docs-site-content-gaps | null | null | deepseek-v4-flash | 0 | 1380973 | 20 | 71755 | 4898 | 1304320 | 0 | 0 | 48130 | 4656 | 2027-01-02 | pi:reconstruct=01a2d3c1-6b47-75ac-9e35-5d5c055511e4 |
| 1180-docs-site-content-gaps | null | null | deepseek-v4-flash | 0 | 3523282 | 40 | 128033 | 8113 | 3387136 | 0 | 0 | 109135 | 5601 | 2027-01-02 | pi:reconstruct=01a2d3c1-6b9e-75ac-9e35-5d5f58232988 |
| 1180-docs-site-content-gaps | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 5778085 | 83 | 187927 | 17678 | 5572480 | 0 | 0 | 219314 | 0 | 2027-01-02 | pi:reconstruct=01a2d3eb-0827-70ef-acee-92a1eebad787 |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 155419472 | 635 | 1254826 | 229926 | 153934720 | 0 | 0 | 2533785 | 0 | 2026-12-31 | pi:reconstruct=01a2ce23-cf81-70ef-acee-924fc8f87950 |
| 1187-unit-doc-setsection-fail-open | null | null | deepseek-v4-flash | 0 | 13899976 | 128 | 231593 | 29663 | 13638720 | 0 | 0 | 287031 | 0 | 2027-01-01 | pi:reconstruct=01a2ceb4-77b2-70ef-acee-925495c60c15 |
| 1187-unit-doc-setsection-fail-open | null | null | deepseek-v4-flash | 0 | 14633050 | 121 | 261061 | 22933 | 14349056 | 0 | 0 | 282024 | 0 | 2027-01-01 | pi:reconstruct=01a2ceba-7cf4-70ef-acee-925614ed731b |
| 1187-unit-doc-setsection-fail-open | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 23536071 | 206 | 332419 | 59780 | 23143872 | 0 | 0 | 786748 | 0 | 2027-01-01 | pi:reconstruct=01a2cebf-a65b-70ef-acee-9259169998ac |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 74388293 | 348 | 1816802 | 285667 | 72285824 | 0 | 0 | 2568487 | 0 | 2027-01-01 | pi:reconstruct=01a2cf26-7edb-70ef-acee-926b99929b07 |
| 1188-gate-receipt-zero-check-degraded | null | null | deepseek-v4-flash | 0 | 12644637 | 122 | 237077 | 23432 | 12384128 | 0 | 0 | 358543 | 0 | 2027-01-01 | pi:reconstruct=01a2d2be-d8c7-70ef-acee-92742592ab3e |
| 1188-gate-receipt-zero-check-degraded | null | null | deepseek-v4-flash | 0 | 10392602 | 100 | 233586 | 24296 | 10134720 | 0 | 0 | 316342 | 0 | 2027-01-01 | pi:reconstruct=01a2d2c4-f806-70ef-acee-9276bd7bb53d |
| 1188-gate-receipt-zero-check-degraded | null | null | deepseek-v4-flash | 0 | 16228967 | 147 | 265734 | 34657 | 15928576 | 0 | 0 | 463772 | 0 | 2027-01-01 | pi:reconstruct=01a2d2e8-6b7b-70ef-acee-927c603b8383 |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 214553327 | 804 | 2788366 | 146209 | 211618752 | 0 | 0 | 2188585 | 0 | 2027-01-01 | pi:reconstruct=01a2d31c-c3bf-70ef-acee-92828278f950 |
| null | null | null | deepseek-v4-flash | 0 | 19796695 | 165 | 316040 | 38735 | 19441920 | 0 | 0 | 421824 | 0 | 2027-01-02 | pi:reconstruct=01a2d44e-4dfd-70ef-acee-92a6242408e1 |
| null | null | null | deepseek-v4-flash | 0 | 17868142 | 139 | 342777 | 30197 | 17495168 | 0 | 0 | 481433 | 0 | 2027-01-02 | pi:reconstruct=01a2d463-0902-70ef-acee-92ae696de848 |
| 1040-test-diet-coverage-floor | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 26407665 | 181 | 990011 | 155254 | 25262400 | 0 | 7544 | 2089320 | 0 | 2026-12-29 | pi:reconstruct=01a2c347-cf0b-70ef-acee-91797a89b7e0 |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 7032124 | 66 | 138028 | 278544 | 6615552 | 0 | 0 | 2495020 | 0 | 2026-12-30 | pi:reconstruct=01a2c787-7419-70ef-acee-91ca7c12ba81 |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 703882 | 15 | 103277 | 3613 | 596992 | 0 | 0 | 40212 | 0 | 2026-12-31 | pi:reconstruct=01a2cd31-c585-70ef-acee-9247c3aa8cde |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 16892374 | 162 | 476129 | 36469 | 16379776 | 0 | 0 | 581167 | 0 | 2027-01-01 | pi:reconstruct=01a2d39a-5f6f-70ef-acee-92898466e8b5 |
| null | null | null | glm5.4 | 0 | 68078312 | 222 | 1049556 | 244180 | 66784576 | 0 | 110336 | 3775888 | 0 | 2027-01-02 | pi:reconstruct=01a2d3f7-ded3-70ef-acee-92a3abd32e19 |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 9586257 | 117 | 366030 | 80387 | 9139840 | 0 | 0 | 990761 | 0 | 2027-01-02 | pi:reconstruct=01a2d40f-2518-70ef-acee-92a51201a92f |
| null | null | null | unlimited:qwen/qwen4-35b-pi | 0 | 653463 | 13 | 67461 | 5010 | 580992 | 0 | 0 | 51959 | 0 | 2027-01-02 | pi:reconstruct=01a2d457-cdaa-70ef-acee-92ac9768df5d |
| null | null | null | glm5.4 | 0 | 3814769 | 36 | 289792 | 48369 | 3476608 | 0 | 27982 | 669342 | 0 | 2027-01-02 | pi:reconstruct=01a2d476-3aba-70ef-acee-92b7cbc8afe8 |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 3811311 | 57 | 78221 | 249186 | 3483904 | 0 | 0 | 2815080 | 0 | 2027-01-02 | pi:reconstruct=01a2d753-322d-70ef-acee-92c8a1a24b92 |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 1475075 | 28 | 51295 | 11364 | 1412416 | 0 | 0 | 301658 | 0 | 2027-01-02 | pi:reconstruct=01a2d753-660a-70ef-acee-92ca12341be1 |
| null | null | null | glm5.3-flash | 0 | 1826533 | 23 | 282329 | 11212 | 1532992 | 0 | 8304 | 210502 | 1634 | 2026-11-29 | pi:reconstruct=01a2267d-c467-72e7-aea1-626f122fdb0c |
| null | null | null | glm5.3-flash | 0 | 985154 | 17 | 158664 | 6394 | 820096 | 0 | 3771 | 96655 | 736 | 2026-11-29 | pi:reconstruct=01a2267d-d077-72e7-aea1-6271f74d2b81 |
| null | null | null | glm5.3-flash | 0 | 232755 | 6 | 38884 | 1167 | 192704 | 0 | 433 | 9728 | 159 | 2026-11-29 | pi:reconstruct=01a2267d-db97-72e7-aea1-62722fa00fa8 |
| null | null | null | glm5.3-flash | 0 | 1389868 | 27 | 145216 | 4012 | 1240640 | 0 | 884 | 119546 | 768602 | 2026-11-29 | pi:reconstruct=01a2267d-fcde-72e7-aea1-627541dae781 |
| null | null | null | qwen3.6 | 0 | 294668 | 7 | 104819 | 1209 | 188640 | 0 | 0 | 20259 | 1498 | 2026-12-03 | pi:reconstruct=01a23a13-c27a-77ca-82ee-b6872a7dba99 |
| null | null | null | qwen4-35b-a3b | 0 | 91618 | 3 | 44878 | 148 | 46592 | 0 | 0 | 5608 | 57 | 2026-12-07 | pi:reconstruct=01a251a8-6ebf-72e4-af18-70763a44e1e2 |
| null | null | null | qwen4-35b-a3b | 0 | 93176 | 3 | 2616 | 448 | 90112 | 0 | 0 | 5538 | 44 | 2026-12-07 | pi:reconstruct=01a251ad-1e5e-72e4-af18-70796f6d3662 |
| null | null | null | qwen4-35b-a3b | 0 | 93297 | 3 | 2231 | 442 | 90624 | 0 | 0 | 7730 | 21 | 2026-12-07 | pi:reconstruct=01a251ad-daeb-72e4-af18-707b1304a526 |
| null | null | null | qwen4-35b-a3b | 0 | 97793 | 3 | 5811 | 1614 | 90368 | 0 | 0 | 12409 | 57 | 2026-12-07 | pi:reconstruct=01a251bc-3ea7-72e4-af18-707c5fbc66fa |
| null | null | null | glm5.3-flash | 0 | 1643668 | 25 | 302071 | 14493 | 1327104 | 0 | 9017 | 176902 | 60332 | 2026-12-07 | pi:reconstruct=01a252cd-0a27-72e4-af18-707eed40dc07 |
| null | null | null | glm5.3-flash | 0 | 489178 | 10 | 172076 | 12974 | 304128 | 0 | 10672 | 199612 | 28791 | 2026-12-07 | pi:reconstruct=01a252cd-130c-72e4-af18-7080cef0e417 |
| null | null | null | glm5.3-flash | 0 | 1630188 | 25 | 262695 | 12741 | 1354752 | 0 | 10037 | 175568 | 35748 | 2026-12-07 | pi:reconstruct=01a252cd-130f-72e4-af18-7083c3be0a06 |
| null | null | null | glm5.3-flash | 0 | 854340 | 14 | 229990 | 6878 | 617472 | 0 | 4194 | 126913 | 21564 | 2026-12-07 | pi:reconstruct=01a252cd-1433-72e4-af18-7085082d3169 |
| null | null | null | glm5.3-flash | 0 | 586521 | 14 | 128452 | 6485 | 451584 | 0 | 4668 | 87984 | 25880 | 2026-12-07 | pi:reconstruct=01a252cd-155c-72e4-af18-7087b1da9151 |
| null | null | null | glm5.3-flash | 0 | 319815 | 7 | 146890 | 7037 | 165888 | 0 | 4514 | 86298 | 6337 | 2026-12-07 | pi:reconstruct=01a252d3-4392-72e4-af18-7089fdb887f4 |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 4345927 | 47 | 221425 | 57686 | 4066816 | 0 | 0 | 503826 | 293194 | 2026-12-15 | pi:reconstruct=01a27a58-973b-7080-ab47-c94873ab5598 |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 51066985 | 288 | 691478 | 59155 | 50316352 | 0 | 0 | 1363533 | 449608 | 2026-12-15 | pi:reconstruct=01a27a58-98aa-7080-ab47-c94a37e7d05f |
| null | null | null | qwen4-35b-a3b | 0 | 791534 | 11 | 145413 | 17129 | 628992 | 0 | 8727 | 156887 | 12486 | 2026-12-15 | pi:reconstruct=01a27a59-7cfd-7080-ab47-c94da63cb72b |
| null | null | null | qwen4-35b-a3b | 0 | 3406454 | 31 | 219190 | 42048 | 3145216 | 0 | 27213 | 419640 | 276927 | 2026-12-15 | pi:reconstruct=01a27a59-7d01-7080-ab47-c94e9d5368a9 |
| null | null | null | gpt-6.3-astra | 0 | 0 | 1 | 0 | 0 | 0 | 0 | 0 | 2038 | 0 | 2026-12-15 | pi:reconstruct=01a27a5b-2e5a-7080-ab47-c951e9b0fc94 |
| null | null | null | gpt-6.3-astra | 0 | 0 | 1 | 0 | 0 | 0 | 0 | 0 | 934 | 0 | 2026-12-15 | pi:reconstruct=01a27a5b-2e6f-7080-ab47-c9531bf61bde |
| null | null | null | subscription:openai/gpt-6-astra | 0 | 1460449 | 19 | 112543 | 9034 | 1338872 | 0 | 0 | 317871 | 303382 | 2026-12-15 | pi:reconstruct=01a27a5b-814c-7080-ab47-c954019f0ec6 |
| null | null | null | subscription:openai/gpt-6-astra | 0 | 670842 | 11 | 50415 | 2601 | 617826 | 0 | 0 | 139880 | 403192 | 2026-12-15 | pi:reconstruct=01a27a5b-9d32-7080-ab47-c956cdf42e75 |
| 974-review-loop-bounds-fold | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 22847190 | 196 | 173875 | 42403 | 22630912 | 0 | 0 | 789833 | 255948 | 2026-12-15 | pi:reconstruct=01a27a74-5928-7080-ab47-c959675be636 |
| 1001-csv-export-command | null | null | deepseek-v4-flash | 0 | 10340632 | 56 | 495678 | 97242 | 9747712 | 0 | 78612 | 446449 | 224241 | 2026-12-15 | pi:reconstruct=01a27a77-b2fb-7080-ab47-c95a8d0e5dcb |
| null | null | null | deepseek-v4-flash | 0 | 1247539 | 16 | 179445 | 17214 | 1050880 | 0 | 7437 | 74528 | 57332 | 2026-12-15 | pi:reconstruct=01a27a77-b306-7080-ab47-c95c21142eaa |
| null | null | null | claude-opus-5-5 | 0 | 2927517 | 23 | 2912791 | 14726 | 0 | 0 | 11450 | 207953 | 201625 | 2026-12-15 | pi:reconstruct=01a27a77-b309-7080-ab47-c95e463ed803 |
| 1001-csv-export-command | null | null | deepseek-v4-flash | 0 | 5215640 | 40 | 295738 | 45662 | 4874240 | 0 | 28076 | 200997 | 105573 | 2026-12-15 | pi:reconstruct=01a27abb-d8e7-7080-ab47-c96102a46f31 |
| null | null | null | claude-haiku-5-5 | 0 | 2770068 | 22 | 2714438 | 55630 | 0 | 0 | 34379 | 409597 | 19415 | 2026-12-15 | pi:reconstruct=01a27abb-d924-7080-ab47-c9628d7edf5a |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 11225471 | 151 | 131407 | 23472 | 11070592 | 0 | 0 | 2063990 | 15654 | 2026-12-18 | pi:reconstruct=01a289d6-7d50-7539-aeaf-636f638c6d07 |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 1198829 | 22 | 52490 | 8547 | 1137792 | 0 | 0 | 482610 | 2467 | 2026-12-18 | pi:reconstruct=01a289d6-7d6e-7539-aeaf-6371a3866a76 |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 3683066 | 53 | 176839 | 13107 | 3493120 | 0 | 0 | 1219559 | 6029 | 2026-12-18 | pi:reconstruct=01a289d6-7d8a-7539-aeaf-63738927836f |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 2280036 | 40 | 65278 | 12902 | 2201856 | 0 | 0 | 829147 | 7336 | 2026-12-18 | pi:reconstruct=01a289d6-7d8b-7539-aeaf-637570226fab |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 5800445 | 69 | 176551 | 15830 | 5608064 | 0 | 0 | 1472263 | 12906 | 2026-12-18 | pi:reconstruct=01a289d6-7d9b-7539-aeaf-6376d5781c99 |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 4173182 | 59 | 178091 | 13779 | 3981312 | 0 | 0 | 1348718 | 4732 | 2026-12-18 | pi:reconstruct=01a289d6-7d9c-7539-aeaf-637826f03da2 |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 3598620 | 51 | 99410 | 15306 | 3483904 | 0 | 0 | 1160536 | 4633 | 2026-12-18 | pi:reconstruct=01a289d6-7d9d-7539-aeaf-637a14612719 |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 1885951 | 33 | 103284 | 10123 | 1772544 | 0 | 0 | 706659 | 4617 | 2026-12-18 | pi:reconstruct=01a289d6-7da1-7539-aeaf-637cde1ef9c6 |
| null | null | null | subscription:z.ai/glm-5.4 | 0 | 3358185 | 24 | 192584 | 11937 | 3153664 | 0 | 0 | 338513 | 85488 | 2026-12-29 | pi:reconstruct=01a2c2b6-5ee1-75ac-9e35-5d1748d5e6da |
| null | null | null | subscription:z.ai/glm-5.4 | 0 | 12031955 | 89 | 133526 | 43005 | 11855424 | 0 | 0 | 892237 | 153667 | 2026-12-29 | pi:reconstruct=01a2c2b6-5ee5-75ac-9e35-5d196ad79596 |
| null | null | null | subscription:z.ai/glm-5.4 | 0 | 1736545 | 22 | 89867 | 21206 | 1625472 | 0 | 0 | 373580 | 66889 | 2026-12-29 | pi:reconstruct=01a2c2b6-5f3f-75ac-9e35-5d1ae411db5e |
| null | null | null | subscription:z.ai/glm-5.4 | 0 | 3720107 | 32 | 139902 | 7661 | 3572544 | 0 | 0 | 365973 | 30320 | 2026-12-29 | pi:reconstruct=01a2c2b6-5f40-75ac-9e35-5d1c9825a66b |
| null | null | null | glm5.4 | 0 | 92027 | 5 | 47340 | 2767 | 41920 | 0 | 1835 | 41656 | 360 | 2027-01-02 | pi:reconstruct=01a2d495-5193-75ac-9e35-5d61e39b8d73 |
| null | null | null | glm5.4 | 0 | 4465 | 3 | 2890 | 1575 | 0 | 0 | 1526 | 21199 | 54 | 2027-01-02 | pi:reconstruct=01a2d496-2566-75ac-9e35-5d6396f98413 |
| null | null | null | glm5.4 | 0 | 183855 | 8 | 70831 | 16192 | 96832 | 0 | 14332 | 211286 | 956 | 2027-01-02 | pi:reconstruct=01a2d496-f669-75ac-9e35-5d650345d2c5 |
| null | null | null | glm5.4 | 0 | 323376 | 10 | 137654 | 25786 | 159936 | 0 | 21264 | 323248 | 1377 | 2027-01-02 | pi:reconstruct=01a2d496-f68d-75ac-9e35-5d663829352e |
| null | null | null | glm5.4 | 0 | 121485 | 7 | 76897 | 8556 | 36032 | 0 | 6602 | 105794 | 804 | 2027-01-02 | pi:reconstruct=01a2d496-f6b7-75ac-9e35-5d69c2524109 |
| null | null | null | glm5.4 | 0 | 195293 | 8 | 88115 | 10410 | 96768 | 0 | 9073 | 145335 | 1117 | 2027-01-02 | pi:reconstruct=01a2d496-f71d-75ac-9e35-5d6bc36132d8 |
| null | null | null | glm5.4 | 0 | 206058 | 10 | 93400 | 13010 | 99648 | 0 | 10798 | 172748 | 280 | 2027-01-02 | pi:reconstruct=01a2d49d-2aad-75ac-9e35-5d6c3a53ecc5 |
| null | null | null | glm5.4 | 0 | 690628 | 17 | 111200 | 21412 | 558016 | 0 | 17586 | 299048 | 3719 | 2027-01-02 | pi:reconstruct=01a2d49d-2ac8-75ac-9e35-5d6ec475f676 |
| null | null | null | glm5.4 | 0 | 506681 | 16 | 95485 | 19388 | 391808 | 0 | 16558 | 270896 | 4267 | 2027-01-02 | pi:reconstruct=01a2d49d-2b0d-75ac-9e35-5d716b2c3cea |
| null | null | null | glm5.4 | 0 | 438585 | 13 | 121074 | 16327 | 301184 | 0 | 13850 | 220270 | 3577 | 2027-01-02 | pi:reconstruct=01a2d49d-2b2c-75ac-9e35-5d73d0e967b3 |
| null | null | null | glm5.4 | 0 | 263554 | 13 | 122907 | 13991 | 126656 | 0 | 12113 | 194829 | 3765 | 2027-01-02 | pi:reconstruct=01a2d49d-2b52-75ac-9e35-5d7535893fa4 |
| null | null | null | glm5.4 | 0 | 115081 | 7 | 35000 | 5777 | 74304 | 0 | 4523 | 77900 | 4215 | 2027-01-02 | pi:reconstruct=01a2d49d-2b5e-75ac-9e35-5d776e57399d |
| null | null | null | glm5.4 | 0 | 407842 | 12 | 99125 | 12973 | 295744 | 0 | 10837 | 178891 | 3360 | 2027-01-02 | pi:reconstruct=01a2d49d-2b68-75ac-9e35-5d79be1671b0 |
| null | null | null | glm5.4 | 0 | 353901 | 13 | 68599 | 8758 | 276544 | 0 | 7103 | 131201 | 9348 | 2027-01-02 | pi:reconstruct=01a2d49d-2b71-75ac-9e35-5d7adf57ebc7 |
| null | null | null | glm5.4 | 0 | 13960 | 7 | 12914 | 86 | 960 | 0 | 11 | 8706 | 588 | 2027-01-02 | pi:reconstruct=01a2d4a2-20f6-75ac-9e35-5d7d8db9ecfe |
| null | null | null | glm5.4 | 0 | 68200 | 8 | 53909 | 275 | 14016 | 0 | 112 | 11100 | 4546 | 2027-01-02 | pi:reconstruct=01a2d4a2-20f8-75ac-9e35-5d7e9de264f7 |
| null | null | null | glm5.4 | 0 | 53411 | 8 | 38311 | 188 | 14912 | 0 | 44 | 10341 | 4009 | 2027-01-02 | pi:reconstruct=01a2d4a2-2100-75ac-9e35-5d80d3fb249f |
| null | null | null | glm5.4 | 0 | 66790 | 8 | 52597 | 177 | 14016 | 0 | 13 | 9610 | 114 | 2027-01-02 | pi:reconstruct=01a2d4a2-2105-75ac-9e35-5d820fffb080 |
| null | null | null | glm5.4 | 0 | 130691 | 6 | 52710 | 8285 | 69696 | 0 | 7894 | 114843 | 4740 | 2027-01-02 | pi:reconstruct=01a2d4a2-2126-75ac-9e35-5d85ed7fd2c8 |
| null | null | null | glm5.4 | 0 | 75615 | 5 | 56659 | 4236 | 14720 | 0 | 3902 | 65027 | 3797 | 2027-01-02 | pi:reconstruct=01a2d4a2-2127-75ac-9e35-5d86cf416bcc |
| null | null | null | glm5.4 | 0 | 118622 | 6 | 56221 | 8769 | 53632 | 0 | 8442 | 122075 | 4903 | 2027-01-02 | pi:reconstruct=01a2d4a2-2128-75ac-9e35-5d884d755a35 |
| null | null | null | glm5.4 | 0 | 66491 | 7 | 52150 | 197 | 14144 | 0 | 34 | 8955 | 102 | 2027-01-02 | pi:reconstruct=01a2d4a2-23f9-75ac-9e35-5d8ad2bdad4b |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 3809 | 4 | 1703 | 186 | 1920 | 0 | 0 | 3584 | 138 | 2027-01-02 | pi:reconstruct=01a2d701-1056-75ac-9e35-5d8d6f84dc0e |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 22067877 | 209 | 319574 | 33359 | 21714944 | 0 | 0 | 1066591 | 13307 | 2027-01-02 | pi:reconstruct=01a2d701-40a7-75ac-9e35-5d8f1da7643f |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 3661570 | 62 | 77406 | 43428 | 3540736 | 0 | 0 | 783411 | 2351 | 2027-01-02 | pi:reconstruct=01a2d701-40d3-75ac-9e35-5d9020f83703 |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 198553302 | 689 | 1079588 | 71474 | 197402240 | 0 | 0 | 3137455 | 43650 | 2027-01-02 | pi:reconstruct=01a2d715-40d1-75ac-9e35-5d924064a6ac |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 575554 | 15 | 55921 | 14033 | 505600 | 0 | 0 | 548721 | 4552 | 2027-01-02 | pi:reconstruct=01a2d715-40d4-75ac-9e35-5d94ee144201 |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 552680 | 13 | 67959 | 13809 | 470912 | 0 | 0 | 475128 | 3296 | 2027-01-02 | pi:reconstruct=01a2d715-4112-75ac-9e35-5d96ad0c14ea |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 1416654 | 36 | 113699 | 8875 | 1294080 | 0 | 0 | 643766 | 13699 | 2027-01-02 | pi:reconstruct=01a2d715-4166-75ac-9e35-5d998d6d920b |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 528907377 | 1207 | 1825602 | 93359 | 526988416 | 0 | 0 | 4935927 | 377312 | 2027-01-02 | pi:reconstruct=01a2d715-427a-75ac-9e35-5d9a8968e58e |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 37859763 | 285 | 471627 | 67624 | 37320512 | 0 | 0 | 2067820 | 30652 | 2027-01-02 | pi:reconstruct=01a2d715-433c-75ac-9e35-5d9ccc87567c |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 1685493 | 42 | 55474 | 23747 | 1606272 | 0 | 0 | 843639 | 3582 | 2027-01-02 | pi:reconstruct=01a2d768-2f83-75ac-9e35-5da4d0c84c08 |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 229542628 | 921 | 495667 | 142641 | 228904320 | 0 | 0 | 3282258 | 168887 | 2027-01-02 | pi:reconstruct=01a2d768-2f97-75ac-9e35-5da6d5ad0960 |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 26740793 | 241 | 179395 | 46262 | 26515136 | 0 | 0 | 1438139 | 65368 | 2027-01-02 | pi:reconstruct=01a2d768-2f98-75ac-9e35-5da9412eaef3 |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 103149236 | 576 | 313192 | 129036 | 102707008 | 0 | 0 | 2739289 | 128523 | 2027-01-02 | pi:reconstruct=01a2d768-2fb7-75ac-9e35-5dab2680b5c0 |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 43958774 | 295 | 267402 | 64428 | 43626944 | 0 | 0 | 1808832 | 20266 | 2027-01-02 | pi:reconstruct=01a2d768-2fb8-75ac-9e35-5dac33b2b7b8 |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 1330915 | 25 | 66091 | 40248 | 1224576 | 0 | 0 | 877255 | 6223 | 2027-01-02 | pi:reconstruct=01a2d768-3013-75ac-9e35-5dae0d7e582d |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 3868279 | 50 | 202052 | 48883 | 3617344 | 0 | 0 | 556189 | 14723 | 2027-01-02 | pi:reconstruct=01a2d79f-b934-75ac-9e35-5db22b3e916e |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 77834492 | 378 | 346312 | 40308 | 77447872 | 0 | 0 | 860338 | 73080 | 2027-01-02 | pi:reconstruct=01a2d79f-b937-75ac-9e35-5db5a7850c56 |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 3749885 | 85 | 63519 | 19998 | 3666368 | 0 | 0 | 402045 | 19311 | 2027-01-02 | pi:reconstruct=01a2d79f-b938-75ac-9e35-5db75a33a01a |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 1364948 | 34 | 53567 | 16213 | 1295168 | 0 | 0 | 280185 | 14579 | 2027-01-02 | pi:reconstruct=01a2d79f-b975-75ac-9e35-5db860acfc7f |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 75946236 | 402 | 338178 | 76282 | 75531776 | 0 | 0 | 1124587 | 49430 | 2027-01-02 | pi:reconstruct=01a2d79f-b9f4-75ac-9e35-5dbb750e87f2 |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 142904 | 8 | 27145 | 4271 | 111488 | 0 | 0 | 41978 | 17369 | 2027-01-02 | pi:reconstruct=01a2d7b2-5104-75ac-9e35-5dbd98f1806a |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 380887 | 15 | 38784 | 5655 | 336448 | 0 | 0 | 59463 | 2184 | 2027-01-02 | pi:reconstruct=01a2d7b2-525d-75ac-9e35-5dbe1208f99d |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 506062 | 17 | 38155 | 18563 | 449344 | 0 | 0 | 163231 | 5780 | 2027-01-02 | pi:reconstruct=01a2d7b3-75d1-75ac-9e35-5dc1132eb8b2 |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 4395745 | 67 | 99628 | 12725 | 4283392 | 0 | 0 | 156485 | 8606 | 2027-01-02 | pi:reconstruct=01a2d7b3-75d4-75ac-9e35-5dc376ff6e59 |
| null | null | null | qwen3.6 | 0 | 23311202 | 227 | 5934980 | 48590 | 17327632 | 0 | 14377 | 1940813 | 0 | 2026-11-16 | pi:reconstruct=01a1e1c8-500d-7202-8356-0abb79397c28 |
| null | null | null | qwen3.6 | 0 | 2537061 | 41 | 649378 | 13859 | 1873824 | 0 | 0 | 228371 | 0 | 2026-11-16 | pi:reconstruct=01a1e1ce-a076-7202-8356-0ac09997c31e |
| null | null | null | qwen3.6 | 0 | 12013482 | 99 | 1114952 | 14002 | 10884528 | 0 | 0 | 584269 | 0 | 2026-11-18 | pi:reconstruct=01a1f049-2b07-72af-8329-d624181825d9 |
| null | null | null | qwen3.6 | 0 | 539127 | 9 | 206869 | 1090 | 331168 | 0 | 243 | 76865 | 0 | 2026-11-18 | pi:reconstruct=01a1f064-8556-72af-8329-d62c970085ef |
| null | null | null | glm5.3-flash | 0 | 1872579 | 31 | 253295 | 19860 | 1599424 | 0 | 12807 | 0 | 0 | 2026-08-27 | pi:reconstruct=01a042ba-f10b-7a39-91c2-f9248d5bb10c |
| null | null | null | glm5.3-flash | 0 | 1400349 | 29 | 208053 | 20456 | 1171840 | 0 | 14207 | 0 | 0 | 2026-08-27 | pi:reconstruct=01a042ba-f2f7-77b4-96d6-3f8b893d18e0 |
| null | null | null | glm5.3-flash | 0 | 2426896 | 49 | 245661 | 32371 | 2148864 | 0 | 22333 | 0 | 0 | 2026-08-27 | pi:reconstruct=01a042bd-299b-7301-a11f-08112ecab184 |
| null | null | null | glm5.3-flash | 0 | 1694473 | 37 | 240831 | 22410 | 1431232 | 0 | 14248 | 0 | 0 | 2026-08-27 | pi:reconstruct=01a042c5-4e3b-7afe-a0d2-78343223dafa |
| null | null | null | glm5.3-flash | 0 | 2434023 | 46 | 356559 | 30104 | 2047360 | 0 | 19665 | 0 | 0 | 2026-08-27 | pi:reconstruct=01a042cd-bd79-7c61-9081-ad1bbb9a604a |
| null | null | null | glm5.3-flash | 0 | 314654 | 6 | 156085 | 9769 | 148800 | 0 | 7646 | 0 | 0 | 2026-08-30 | pi:reconstruct=01a05392-f992-75ba-846c-872c2996d6ef |
| 28-evidence-grounded-spec-plan-review | null | null | qwen3.8-flash | 0 | 6773909 | 62 | 502167 | 68094 | 6203648 | 0 | 54720 | 0 | 0 | 2026-08-30 | pi:reconstruct=01a05413-8731-77ff-a53a-11da17ddfa2c |
| null | null | null | qwen3.6 | 0 | 35765041 | 272 | 3418162 | 107519 | 32239360 | 0 | 39251 | 2599940 | 0 | 2026-11-10 | pi:reconstruct=01a1c302-6027-7208-b751-7c9cf821daf7 |
| 494-telemetry-by-turn | null | null | qwen3.6 | 0 | 17599881 | 103 | 1951386 | 62639 | 15585856 | 0 | 11606 | 1505305 | 0 | 2026-11-10 | pi:reconstruct=01a1c641-10db-7011-91d5-a601824068ff |
| null | null | null | qwen3.6 | 0 | 1449254 | 23 | 344961 | 3893 | 1100400 | 0 | 0 | 114790 | 0 | 2026-11-10 | pi:reconstruct=01a1c66f-2225-7011-91d5-a6081696aca9 |
| null | null | null | qwen3.6 | 0 | 811986 | 21 | 195741 | 2117 | 614128 | 0 | 173 | 53072 | 0 | 2026-11-10 | pi:reconstruct=01a1c680-541a-7011-91d5-a60dda764304 |
| null | null | null | glm5.3-flash | 0 | 12845569 | 113 | 662239 | 66354 | 12116976 | 0 | 30740 | 1576396 | 0 | 2026-11-10 | pi:reconstruct=01a1c707-04d6-7011-91d5-a60e5101af84 |
| null | null | null | qwen3.6 | 0 | 9982199 | 89 | 2221607 | 28448 | 7732144 | 0 | 4976 | 1119083 | 0 | 2026-11-10 | pi:reconstruct=01a1c70d-faea-7011-91d5-a6107da86fe6 |
| null | null | null | mimo-v2.6-flash | 0 | 21256271 | 112 | 425781 | 189338 | 20641152 | 0 | 147715 | 2475072 | 0 | 2026-11-10 | pi:reconstruct=01a1c74f-3179-7011-91d5-a615d4f99bc7 |
| null | null | null | qwen3.6 | 0 | 252445 | 7 | 46192 | 845 | 205408 | 0 | 321 | 15586 | 0 | 2026-11-10 | pi:reconstruct=01a1c7af-d5c8-7011-91d5-a61cb566fed3 |
| null | null | null | qwen3.6 | 0 | 5642151 | 54 | 616413 | 22586 | 5003152 | 0 | 5779 | 359775 | 0 | 2026-11-10 | pi:reconstruct=01a1c7b3-b40d-7011-91d5-a61f4c17c881 |
| null | null | null | qwen3.6 | 0 | 4609557 | 37 | 784731 | 10106 | 3814720 | 0 | 2740 | 242995 | 0 | 2026-11-10 | pi:reconstruct=01a1c7b8-781d-7011-91d5-a621c6c6bb0d |
| null | null | null | glm5.3-flash | 0 | 3269416 | 39 | 635872 | 30264 | 2603280 | 0 | 14362 | 845061 | 0 | 2026-11-11 | pi:reconstruct=01a1ca30-ac6c-7011-91d5-a63b8c3f4e91 |
| null | null | null | qwen3.6 | 0 | 4668954 | 53 | 653401 | 8001 | 4007552 | 0 | 1370 | 243114 | 0 | 2026-11-11 | pi:reconstruct=01a1cad7-249f-7011-91d5-a6491eb74fb2 |
| null | null | null | qwen3.6 | 0 | 1553235 | 40 | 173493 | 4766 | 1374976 | 0 | 0 | 164351 | 0 | 2026-11-11 | pi:reconstruct=01a1cb31-425b-7011-91d5-a64c5cab6712 |
| null | null | null | qwen3.6 | 0 | 1712536 | 34 | 319097 | 5887 | 1387552 | 0 | 1277 | 188775 | 0 | 2026-11-11 | pi:reconstruct=01a1cb4b-f792-7011-91d5-a64f01ea560f |
| null | null | null | glm5.3-flash | 0 | 3345350 | 38 | 515734 | 26000 | 2803616 | 0 | 10779 | 731415 | 0 | 2026-11-11 | pi:reconstruct=01a1cb8e-65f5-7011-91d5-a657a1ae048a |
| null | null | null | qwen3.6 | 0 | 6398553 | 70 | 1046272 | 32633 | 5319648 | 0 | 10460 | 706678 | 0 | 2026-11-11 | pi:reconstruct=01a1cbc2-9473-7011-91d5-a6641761ab0c |
| null | null | null | qwen3.6 | 0 | 6255759 | 86 | 718745 | 16150 | 5520864 | 0 | 0 | 370396 | 0 | 2026-11-11 | pi:reconstruct=01a1cbd2-cf3e-7011-91d5-a666d564e737 |
| null | null | null | glm5.3-flash | 0 | 18549384 | 104 | 1686642 | 101302 | 16761440 | 0 | 36259 | 2496531 | 0 | 2026-11-12 | pi:reconstruct=01a1cd31-f741-7011-91d5-a693786e7fc8 |
| null | null | null | qwen3.6 | 0 | 2830088 | 48 | 523634 | 13430 | 2293024 | 0 | 3873 | 457023 | 0 | 2026-11-12 | pi:reconstruct=01a1cd66-baa7-71f4-ad50-21e127ff2e87 |
| null | null | null | deepseek-v4-flash | 0 | 46564700 | 228 | 735280 | 167452 | 45661968 | 0 | 86520 | 1734059 | 0 | 2026-11-12 | pi:reconstruct=01a1d037-fdc6-71f4-ad50-21f5648e5df2 |
| null | null | null | qwen3.6 | 0 | 67511 | 3 | 67264 | 247 | 0 | 0 | 0 | 19230 | 0 | 2026-11-12 | pi:reconstruct=01a1d098-f3db-71f4-ad50-21f774bca840 |
| 521-fix-config | null | null | mimo-v2.6-flash | 0 | 44322839 | 145 | 1115455 | 409912 | 42797472 | 0 | 366457 | 6343390 | 0 | 2026-11-12 | pi:reconstruct=01a1d099-08dc-71f4-ad50-21f9de73bb9a |
| null | null | null | qwen3.6 | 0 | 2988970 | 45 | 645676 | 6254 | 2337040 | 0 | 0 | 226171 | 0 | 2026-11-12 | pi:reconstruct=01a1d0da-5084-71f4-ad50-21fdf2ab9762 |
| null | null | null | deepseek-v4-flash | 0 | 14880733 | 145 | 694738 | 41707 | 14144288 | 0 | 17255 | 1010011 | 0 | 2026-11-13 | pi:reconstruct=01a1d268-9efe-709b-a8c1-d0ee5c061d43 |
| 531-engram-native-skip-remote-surfaces | null | null | qwen3.6 | 0 | 11689471 | 134 | 1268303 | 52944 | 10368224 | 0 | 23129 | 1935553 | 0 | 2026-11-13 | pi:reconstruct=01a1d28d-df31-76e5-b50d-705f8fb6ba2c |
| 531-engram-native-skip-remote-surfaces | null | null | deepseek-v4-flash | 0 | 42155644 | 231 | 430235 | 132833 | 41592576 | 0 | 53974 | 1913800 | 0 | 2026-11-13 | pi:reconstruct=01a1d442-862b-76e5-b50d-70635d8eaf1d |
| null | null | null | glm5.3-flash | 0 | 16517538 | 110 | 901384 | 45962 | 15570192 | 0 | 19568 | 1591873 | 0 | 2026-11-13 | pi:reconstruct=01a1d4a1-f46e-76e5-b50d-706df67a0ad4 |
| null | null | null | glm5.3-flash | 0 | 10101107 | 111 | 745703 | 73084 | 9282320 | 0 | 38159 | 1343857 | 0 | 2026-11-13 | pi:reconstruct=01a1d6c9-a66f-723e-a6f9-e0fefd09fa75 |
| null | null | null | glm5.3-flash | 0 | 3813666 | 57 | 442319 | 28115 | 3343232 | 0 | 15065 | 609412 | 0 | 2026-11-13 | pi:reconstruct=01a1d708-c3fb-723e-a6f9-e105fca60b8f |
| null | null | null | qwen3.6 | 0 | 1440655 | 33 | 230912 | 4543 | 1205200 | 0 | 534 | 194829 | 0 | 2026-11-14 | pi:reconstruct=01a1d775-ee09-723e-a6f9-e114bc022ac6 |
| null | null | null | qwen3.6 | 0 | 2160209 | 39 | 284935 | 11930 | 1863344 | 0 | 596 | 272845 | 0 | 2026-11-14 | pi:reconstruct=01a1d95e-c139-723e-a6f9-e123a14326eb |
| null | null | null | qwen3.6 | 0 | 20579813 | 133 | 3419880 | 52381 | 17107552 | 0 | 18259 | 1545130 | 0 | 2026-11-14 | pi:reconstruct=01a1d960-ee6e-723e-a6f9-e125bb5ccaec |
| null | null | null | qwen3.6 | 0 | 1309746 | 35 | 172233 | 3577 | 1133936 | 0 | 0 | 199151 | 0 | 2026-11-14 | pi:reconstruct=01a1d9c0-dcb8-723e-a6f9-e13b2fb468d9 |
| null | null | null | qwen3.6 | 0 | 2353444 | 32 | 466003 | 19905 | 1867536 | 0 | 37 | 374691 | 0 | 2026-11-14 | pi:reconstruct=01a1d9c3-40d1-723e-a6f9-e13d5172a650 |
| null | null | null | qwen3.6 | 0 | 82015729 | 521 | 3223214 | 91907 | 78700608 | 0 | 27114 | 3415296 | 0 | 2026-11-14 | pi:reconstruct=01a1d9c3-9f69-723e-a6f9-e13f175adc8e |
| null | null | null | qwen3.6 | 0 | 12079571 | 128 | 1716805 | 35774 | 10326992 | 0 | 7575 | 1113527 | 0 | 2026-11-14 | pi:reconstruct=01a1d9e6-6ffa-723e-a6f9-e140e36fadee |
| null | null | null | glm5.3-flash | 0 | 3561411 | 55 | 407324 | 15335 | 3138752 | 0 | 6231 | 566564 | 0 | 2026-11-14 | pi:reconstruct=01a1d9f5-2762-723e-a6f9-e147a0700c17 |
| null | null | null | qwen3.6 | 0 | 1025830 | 25 | 232288 | 3350 | 790192 | 0 | 0 | 151229 | 0 | 2026-11-14 | pi:reconstruct=01a1d9ff-72cb-723e-a6f9-e149e9f89ca1 |
| 546-review-guards-flexibility-portability | null | null | qwen3.6 | 0 | 1585094 | 32 | 279046 | 4432 | 1301616 | 0 | 0 | 264162 | 0 | 2026-11-14 | pi:reconstruct=01a1da1f-b81c-723e-a6f9-e14aff94d622 |
| null | null | null | qwen3.6 | 0 | 15580193 | 116 | 2407504 | 64305 | 13108384 | 0 | 15184 | 1349304 | 0 | 2026-11-14 | pi:reconstruct=01a1db37-ce45-7202-8356-0a560039c41d |
| null | null | null | qwen3.6 | 0 | 4236870 | 40 | 782591 | 12647 | 3441632 | 0 | 3015 | 375057 | 0 | 2026-11-14 | pi:reconstruct=01a1dc3f-1e69-7202-8356-0a6064aa2cf0 |
| null | null | null | qwen3.6 | 0 | 6603790 | 94 | 1275758 | 31440 | 5296592 | 0 | 12954 | 657292 | 0 | 2026-11-14 | pi:reconstruct=01a1dc4c-0fa8-7202-8356-0a62b6f12e3e |
| null | null | null | qwen3.6 | 0 | 2080771 | 35 | 434760 | 13227 | 1632784 | 0 | 1847 | 290166 | 0 | 2026-11-14 | pi:reconstruct=01a1dc69-0fd2-7202-8356-0a71d2f31e07 |
| null | null | null | glm5.3-flash | 0 | 5310586 | 55 | 477980 | 30798 | 4801808 | 0 | 9299 | 810156 | 0 | 2026-11-15 | pi:reconstruct=01a1df07-546c-7202-8356-0a7ad8d66b9b |
| null | null | null | qwen3.6 | 0 | 7257545 | 121 | 669996 | 14493 | 6573056 | 0 | 0 | 499032 | 0 | 2026-11-15 | pi:reconstruct=01a1df8a-8ebd-7202-8356-0a8ade3e9440 |
| null | null | null | glm5.3-flash | 0 | 3990909 | 54 | 379192 | 34741 | 3576976 | 0 | 20823 | 962899 | 0 | 2026-11-15 | pi:reconstruct=01a1dff8-dead-7202-8356-0a95d10566de |
| null | null | null | qwen3.6 | 0 | 721098 | 15 | 167679 | 4267 | 549152 | 0 | 123 | 131578 | 0 | 2026-11-15 | pi:reconstruct=01a1e004-d44f-7202-8356-0a9b7f144df2 |
| null | null | null | glm5.3-flash | 0 | 2798754 | 35 | 393121 | 24161 | 2381472 | 0 | 9745 | 527437 | 0 | 2026-11-15 | pi:reconstruct=01a1e10c-892a-7202-8356-0aa6db196142 |
| null | null | null | qwen3.6 | 0 | 5820601 | 64 | 816454 | 19859 | 4984288 | 0 | 3780 | 595405 | 0 | 2026-11-15 | pi:reconstruct=01a1e120-ea39-7202-8356-0aa85d19176d |
| null | null | null | glm5.3-flash | 0 | 7766434 | 71 | 741646 | 51444 | 6973344 | 0 | 25690 | 1111252 | 0 | 2026-11-15 | pi:reconstruct=01a1e150-7ced-7202-8356-0aaf3f26c02f |
| null | null | null | qwen3.6 | 0 | 7352467 | 78 | 1128530 | 32353 | 6191584 | 0 | 12966 | 608451 | 0 | 2026-11-15 | pi:reconstruct=01a1e161-6159-7202-8356-0ab0f3b6de6f |
| null | null | null | glm5.3-flash | 0 | 5795243 | 62 | 712472 | 47011 | 5035760 | 0 | 26250 | 1156479 | 0 | 2026-11-15 | pi:reconstruct=01a1e1a5-2d36-7202-8356-0ab2dbfe4a60 |
| null | null | null | qwen3.6 | 0 | 7930852 | 92 | 945133 | 35383 | 6950336 | 0 | 12414 | 534888 | 0 | 2026-11-15 | pi:reconstruct=01a1e1a7-1606-7202-8356-0ab550eda8c3 |
| 568-doctor-unreachable-gutter | null | null | glm5.3-flash | 0 | 3020976 | 50 | 216845 | 12579 | 2791552 | 0 | 4395 | 405097 | 0 | 2026-11-16 | pi:reconstruct=01a1e1a9-2760-7202-8356-0ab6cb5baf83 |
| null | null | null | qwen3.6 | 0 | 140079 | 4 | 72632 | 375 | 67072 | 0 | 0 | 15421 | 0 | 2026-11-16 | pi:reconstruct=01a1e422-6648-7202-8356-0ae2a8aa679c |
| null | null | null | glm5.3-flash | 0 | 8142827 | 85 | 1081393 | 51226 | 7010208 | 0 | 19069 | 1470200 | 0 | 2026-11-16 | pi:reconstruct=01a1e51a-6437-7202-8356-0b0734c5a971 |
| null | null | null | qwen3.6 | 0 | 176986 | 5 | 109471 | 443 | 67072 | 0 | 0 | 31338 | 0 | 2026-11-16 | pi:reconstruct=01a1e5ce-11c5-7202-8356-0b23a6a17cc0 |
| null | null | null | qwen3.6 | 0 | 5288053 | 61 | 672355 | 14978 | 4600720 | 0 | 2341 | 670439 | 0 | 2026-11-16 | pi:reconstruct=01a1e5d2-41a7-7202-8356-0b2506fe8e3e |
| null | null | null | glm5.3-flash | 0 | 4268226 | 71 | 466958 | 44820 | 3756448 | 0 | 34676 | 883247 | 0 | 2026-11-16 | pi:reconstruct=01a1e5db-d842-7202-8356-0b270ccbe873 |
| null | null | null | qwen3.6 | 0 | 31804853 | 262 | 1875864 | 99613 | 29829376 | 0 | 53282 | 2071595 | 0 | 2026-11-16 | pi:reconstruct=01a1e615-54d8-7202-8356-0b3091e2b307 |
| null | null | null | glm5.3-flash | 0 | 4850887 | 62 | 471759 | 43272 | 4335856 | 0 | 15819 | 1081099 | 0 | 2026-11-16 | pi:reconstruct=01a1e664-e0df-7202-8356-0b3573a03ebb |
| null | null | null | qwen3.6 | 0 | 8579486 | 77 | 1899712 | 35454 | 6644320 | 0 | 11544 | 854821 | 0 | 2026-11-16 | pi:reconstruct=01a1e687-66b1-7202-8356-0b3e8ee4eed1 |
| null | null | null | glm5.3-flash | 0 | 7376003 | 65 | 692643 | 28992 | 6654368 | 0 | 15888 | 866177 | 0 | 2026-11-17 | pi:reconstruct=01a1e738-2216-7202-8356-0b603c290e72 |
| null | null | null | qwen3.6 | 0 | 305629 | 8 | 126713 | 756 | 178160 | 0 | 0 | 25534 | 0 | 2026-11-17 | pi:reconstruct=01a1e745-c5b1-7202-8356-0b6959c7d6b3 |
| null | null | null | qwen3.6 | 0 | 10452006 | 130 | 656512 | 41126 | 9754368 | 0 | 20357 | 963332 | 0 | 2026-11-17 | pi:reconstruct=01a1e746-b3c0-7202-8356-0b6bfc116863 |
| null | null | null | glm5.3-flash | 0 | 6743190 | 92 | 682677 | 56897 | 6003616 | 0 | 29794 | 2046498 | 0 | 2026-11-17 | pi:reconstruct=01a1e8a3-38ff-7202-8356-0b75e1d2611a |
| null | null | null | glm5.3-flash | 0 | 3272271 | 40 | 576738 | 30413 | 2665120 | 0 | 16767 | 865905 | 0 | 2026-11-17 | pi:reconstruct=01a1e9a6-534a-7202-8356-0b936d325e5b |
| null | null | null | qwen3.6 | 0 | 113192 | 3 | 24074 | 1086 | 88032 | 0 | 0 | 12942 | 0 | 2026-11-17 | pi:reconstruct=01a1e9ae-ed29-7202-8356-0b97eabc61f7 |
| null | null | null | glm5.3-flash | 0 | 12618586 | 107 | 950901 | 75717 | 11591968 | 0 | 49048 | 1650529 | 0 | 2026-11-17 | pi:reconstruct=01a1e9bd-41c8-7202-8356-0b9f0fc61438 |
| null | null | null | qwen3.6 | 0 | 8940412 | 88 | 1350853 | 20903 | 7568656 | 0 | 7097 | 573294 | 0 | 2026-11-17 | pi:reconstruct=01a1e9e3-827e-7202-8356-0ba0dda117f1 |
| null | null | null | qwen3.6 | 0 | 2533035 | 42 | 535504 | 12619 | 1984912 | 0 | 5955 | 214188 | 0 | 2026-11-17 | pi:reconstruct=01a1ea20-dcbb-7202-8356-0ba76cc42f33 |
| null | null | null | glm5.3-flash | 0 | 15247646 | 134 | 900138 | 58292 | 14289216 | 0 | 29658 | 2012606 | 0 | 2026-11-17 | pi:reconstruct=01a1ea2b-6921-7202-8356-0badb815b2c4 |
| null | null | null | qwen3.6 | 0 | 1015435 | 13 | 356527 | 4956 | 653952 | 0 | 2035 | 80255 | 0 | 2026-11-17 | pi:reconstruct=01a1eafa-d8a1-7202-8356-0bbc2543490b |
| null | null | null | qwen3.6 | 0 | 2960480 | 55 | 427983 | 15201 | 2517296 | 0 | 6998 | 301457 | 0 | 2026-11-17 | pi:reconstruct=01a1eafb-abe1-7202-8356-0bbe7ee884d4 |
| null | null | null | qwen3.6 | 0 | 19069361 | 141 | 1946771 | 42286 | 17080304 | 0 | 11549 | 1602630 | 0 | 2026-11-17 | pi:reconstruct=01a1eb10-f7f5-7202-8356-0bc0735cf456 |
| null | null | null | qwen3.6 | 0 | 5722699 | 70 | 1195086 | 19117 | 4508496 | 0 | 8053 | 400405 | 0 | 2026-11-17 | pi:reconstruct=01a1eb9f-87cb-7549-b641-bf12c35f1c78 |
| null | null | null | qwen3.6 | 0 | 11692166 | 89 | 1604936 | 36910 | 10050320 | 0 | 6189 | 734782 | 0 | 2026-11-17 | pi:reconstruct=01a1ebad-b638-7549-b641-bf186aee226b |
| null | null | null | qwen3.6 | 0 | 0 | 1 | 0 | 0 | 0 | 0 | 0 | 113 | 0 | 2026-11-17 | pi:reconstruct=01a1ebc9-25a4-7171-862f-727408b03d68 |
| null | null | null | glm5.3-flash | 0 | 9608754 | 76 | 964112 | 86306 | 8558336 | 0 | 54363 | 1610380 | 0 | 2026-11-18 | pi:reconstruct=01a1eedd-ae39-7549-b641-bf40ace2b691 |
| null | null | null | qwen3.6 | 0 | 9905370 | 98 | 1136505 | 39025 | 8729840 | 0 | 9478 | 729633 | 0 | 2026-11-18 | pi:reconstruct=01a1eef8-2cf9-7549-b641-bf43f74e0c04 |
| null | null | null | qwen3.6 | 0 | 254340 | 6 | 131856 | 916 | 121568 | 0 | 0 | 60383 | 0 | 2026-11-18 | pi:reconstruct=01a1efff-5e9b-72af-8329-d6136890c0c6 |
| null | null | null | qwen3.6 | 0 | 183838 | 5 | 61264 | 1006 | 121568 | 0 | 0 | 14956 | 0 | 2026-11-18 | pi:reconstruct=01a1f046-47c5-72af-8329-d62000e30643 |
| null | null | null | qwen3.6 | 0 | 8290197 | 126 | 651687 | 15358 | 7623152 | 0 | 0 | 542506 | 0 | 2026-11-18 | pi:reconstruct=01a1f048-4c29-72af-8329-d6232719b2fd |
| null | null | null | qwen3.6 | 0 | 109234 | 3 | 1955 | 383 | 106896 | 0 | 0 | 8428 | 0 | 2026-11-18 | pi:reconstruct=01a1f055-b6a7-72af-8329-d62a58992a84 |
| null | null | null | glm5.3-flash | 0 | 12455452 | 103 | 979869 | 151823 | 11323760 | 0 | 89428 | 2192767 | 0 | 2026-11-18 | pi:reconstruct=01a1f08d-2500-7286-a21a-2b53d880ed66 |
| null | null | null | glm5.3-flash | 0 | 5613141 | 59 | 863913 | 96172 | 4653056 | 0 | 71038 | 2431311 | 0 | 2026-11-19 | pi:reconstruct=01a1f13f-85be-7286-a21a-2b715c3ebb31 |
| null | null | null | qwen3.6 | 0 | 5677570 | 66 | 957467 | 16679 | 4703424 | 0 | 3107 | 391147 | 0 | 2026-11-19 | pi:reconstruct=01a1f321-e26b-7286-a21a-2b7659faab42 |
| null | null | null | qwen3.6 | 0 | 1884999 | 43 | 216040 | 4735 | 1664224 | 0 | 1077 | 206579 | 0 | 2026-11-19 | pi:reconstruct=01a1f327-4c0c-7286-a21a-2b78212271ec |
| null | null | null | glm5.3-flash | 0 | 9723235 | 78 | 1325766 | 77437 | 8320032 | 0 | 38046 | 1909807 | 0 | 2026-11-19 | pi:reconstruct=01a1f331-29b4-7286-a21a-2b7a515fbe51 |
| null | null | null | qwen3.6 | 0 | 5105502 | 53 | 770731 | 17011 | 4317760 | 0 | 4622 | 484131 | 0 | 2026-11-19 | pi:reconstruct=01a1f3a9-60d0-7286-a21a-2b84d975062c |
| null | null | null | qwen3.6 | 0 | 8966007 | 122 | 2677498 | 23565 | 6264944 | 0 | 2437 | 792687 | 0 | 2026-11-19 | pi:reconstruct=01a1f3f8-254b-7286-a21a-2b8c4c44198e |
| null | null | null | glm5.3-flash | 0 | 15443921 | 117 | 1311211 | 123638 | 14009072 | 0 | 79900 | 2937191 | 0 | 2026-11-19 | pi:reconstruct=01a1f40c-4b74-7286-a21a-2b9363d8ac92 |
| null | null | null | qwen3.6 | 0 | 4051890 | 47 | 886992 | 31378 | 3133520 | 0 | 15522 | 427497 | 0 | 2026-11-19 | pi:reconstruct=01a1f5a2-1591-7286-a21a-2ba849584597 |
| null | null | null | qwen3.6 | 0 | 109640 | 3 | 37942 | 434 | 71264 | 0 | 0 | 7252 | 0 | 2026-11-20 | pi:reconstruct=01a1f6a2-980e-7286-a21a-2bcf8ab29169 |
| null | null | null | qwen3.6 | 0 | 148650 | 4 | 43348 | 502 | 104800 | 0 | 0 | 13381 | 0 | 2026-11-21 | pi:reconstruct=01a1fbae-c815-74c8-a90a-030c199f5247 |
| 600-config-default-materialization | null | null | glm5.3-flash | 0 | 156173 | 8 | 40300 | 4257 | 111616 | 0 | 3521 | 264842 | 0 | 2026-11-21 | pi:reconstruct=01a1fbb0-4301-74c8-a90a-0311bfa20c80 |
| null | null | null | glm5.3-flash | 0 | 16325145 | 164 | 1125813 | 65508 | 15133824 | 0 | 29931 | 2046260 | 0 | 2026-11-21 | pi:reconstruct=01a1fd42-69aa-7521-b641-36ba8a90dff5 |
| null | null | null | qwen3.6 | 0 | 4363617 | 42 | 827625 | 25192 | 3510800 | 0 | 3910 | 429928 | 0 | 2026-11-21 | pi:reconstruct=01a1feef-d813-7521-b641-36d1e11e09f8 |
| null | null | null | qwen3.6 | 0 | 112008 | 3 | 42656 | 184 | 69168 | 0 | 0 | 16595 | 0 | 2026-11-21 | pi:reconstruct=01a1fef1-471a-7521-b641-36d3a153771e |
| null | null | null | qwen3.6 | 0 | 7114319 | 59 | 1452079 | 17712 | 5644528 | 0 | 3706 | 435709 | 0 | 2026-11-21 | pi:reconstruct=01a1ff1b-dc49-738d-aa16-93ddaa88f0e5 |
| null | null | null | glm5.3-flash | 0 | 12265813 | 103 | 888608 | 108373 | 11268832 | 0 | 73361 | 1723988 | 0 | 2026-11-21 | pi:reconstruct=01a1ff94-5036-738d-aa16-93e146a4ca57 |
| null | null | null | glm5.3-flash | 0 | 13577100 | 118 | 973541 | 57623 | 12545936 | 0 | 29198 | 1198567 | 0 | 2026-11-21 | pi:reconstruct=01a1ffd2-caa9-738d-aa16-93f0eb246b76 |
| null | null | null | glm5.3-flash | 0 | 6796000 | 99 | 320081 | 42175 | 6433744 | 0 | 22095 | 989491 | 0 | 2026-11-22 | pi:reconstruct=01a202d6-10d4-738d-aa16-94390c9f4351 |
| null | null | null | glm5.3-flash | 0 | 12947423 | 89 | 1056253 | 120498 | 11770672 | 0 | 84703 | 2153001 | 0 | 2026-11-22 | pi:reconstruct=01a202fc-5d46-738d-aa16-9444492200b5 |
| null | null | null | qwen3.6 | 0 | 151520 | 4 | 23346 | 318 | 127856 | 0 | 0 | 5371 | 0 | 2026-11-22 | pi:reconstruct=01a204cf-b51d-738d-aa16-94719042052d |
| 690-telemetry-attr | null | null | qwen3.6 | 0 | 14197768 | 78 | 1607721 | 28719 | 12561328 | 0 | 6528 | 663042 | 0 | 2026-11-22 | pi:reconstruct=01a20529-9758-738d-aa16-947fa49cc436 |
| 632-model-aware-phase-batching | null | null | glm5.3-flash | 0 | 6702169 | 86 | 691737 | 33408 | 5977024 | 0 | 12773 | 692707 | 0 | 2026-11-22 | pi:reconstruct=01a2055d-abfa-70fb-82a0-a067b1bd57fc |
| null | null | null | glm5.3-flash | 0 | 1808216 | 32 | 207500 | 13324 | 1587392 | 0 | 6676 | 220691 | 0 | 2026-11-22 | pi:reconstruct=01a20565-5a50-70fb-82a0-a0716c25f494 |
| null | null | null | glm5.3-flash | 0 | 4251936 | 47 | 650386 | 22126 | 3579424 | 0 | 10761 | 465495 | 0 | 2026-11-22 | pi:reconstruct=01a20568-e910-70fb-82a0-a0722587c6ef |
| null | null | null | glm5.3-flash | 0 | 6088474 | 72 | 375278 | 38236 | 5674960 | 0 | 19123 | 584587 | 0 | 2026-11-22 | pi:reconstruct=01a2058e-49a7-70fb-82a0-a07916bb1d41 |
| null | null | null | qwen3.6 | 0 | 1719112 | 24 | 263918 | 6858 | 1448336 | 0 | 2427 | 95515 | 0 | 2026-11-23 | pi:reconstruct=01a205bb-79ca-70fb-82a0-a086a467526a |
| null | null | null | qwen3.6 | 0 | 2995276 | 70 | 709846 | 9174 | 2276256 | 0 | 0 | 267705 | 0 | 2026-11-23 | pi:reconstruct=01a205c3-f952-7634-b761-209e46e1049c |
| null | null | null | qwen3.6 | 0 | 9775380 | 104 | 1090317 | 34871 | 8650192 | 0 | 19886 | 435959 | 0 | 2026-11-23 | pi:reconstruct=01a205c5-c89c-7634-b761-20a1f475542c |
| null | null | null | glm5.3-flash | 0 | 9547035 | 96 | 738934 | 63909 | 8744192 | 0 | 31417 | 1367246 | 0 | 2026-11-23 | pi:reconstruct=01a20845-f9b7-7493-9282-ac4322857473 |
| null | null | null | glm5.3-flash | 0 | 1866299 | 33 | 213283 | 13864 | 1639152 | 0 | 6264 | 265259 | 0 | 2026-11-23 | pi:reconstruct=01a208bb-3c8d-7493-9282-ac4d3269c28d |
| null | null | null | qwen3.6 | 0 | 8929302 | 80 | 2622510 | 27176 | 6279616 | 0 | 7499 | 798158 | 0 | 2026-11-23 | pi:reconstruct=01a208e2-74e3-7493-9282-ac540a5bb98d |
| null | null | null | qwen3.6 | 0 | 142816 | 4 | 25121 | 319 | 117376 | 0 | 0 | 7297 | 0 | 2026-11-23 | pi:reconstruct=01a208e3-b2ff-7493-9282-ac57df10ddef |
| null | null | null | glm5.3-flash | 0 | 9831948 | 112 | 1001993 | 56851 | 8773104 | 0 | 21144 | 1099905 | 0 | 2026-11-23 | pi:reconstruct=01a20a50-bf21-7493-9282-ac6782cc54a3 |
| null | null | null | qwen3.6 | 0 | 923514 | 21 | 255909 | 3173 | 664432 | 0 | 376 | 112871 | 0 | 2026-11-24 | pi:reconstruct=01a20ce2-3ccd-7493-9282-acb8109c1423 |
| null | null | null | qwen3.6 | 0 | 6446942 | 67 | 1120523 | 19347 | 5307072 | 0 | 7226 | 520812 | 0 | 2026-11-24 | pi:reconstruct=01a20e54-f25f-7011-a8cb-06a3f3103c21 |
| null | null | null | qwen3.6 | 0 | 0 | 3 | 0 | 0 | 0 | 0 | 0 | 513 | 0 | 2026-11-24 | pi:reconstruct=01a20e6f-e873-7011-a8cb-06ac5fa9c190 |
| null | null | null | qwen3.6 | 0 | 3018652 | 60 | 575226 | 9970 | 2433456 | 0 | 2441 | 352201 | 0 | 2026-11-24 | pi:reconstruct=01a20e77-a69d-7011-a8cb-06b2998eebca |
| null | null | null | qwen3.6 | 0 | 31325090 | 254 | 6470912 | 194738 | 24659440 | 0 | 80984 | 3522898 | 0 | 2026-11-24 | pi:reconstruct=01a20fd4-42b3-7011-a8cb-06bdf4da8f5d |
| null | null | null | qwen3.6 | 0 | 998925 | 21 | 227691 | 4098 | 767136 | 0 | 0 | 97908 | 0 | 2026-11-24 | pi:reconstruct=01a20fdc-7cfe-7011-a8cb-06bfb0b07497 |
| null | null | null | glm5.3-flash | 0 | 9530736 | 104 | 938471 | 45673 | 8546592 | 0 | 23714 | 1011187 | 0 | 2026-11-25 | pi:reconstruct=01a21062-96fd-7011-a8cb-06e2f461226c |
| null | null | null | qwen3.6 | 0 | 1643059 | 32 | 257406 | 6789 | 1378864 | 0 | 812 | 156572 | 0 | 2026-11-25 | pi:reconstruct=01a21265-b765-7011-a8cb-06f1ec716d5b |
| null | null | null | glm5.3-flash | 0 | 23870060 | 193 | 1602188 | 65792 | 22202080 | 0 | 35441 | 1655549 | 0 | 2026-11-25 | pi:reconstruct=01a21278-5263-7011-a8cb-0702f5233a95 |
| null | null | null | qwen3.6 | 0 | 9530971 | 80 | 1389232 | 36507 | 8105232 | 0 | 11513 | 687216 | 0 | 2026-11-26 | pi:reconstruct=01a21863-51f0-708b-a681-cdaa4f05509f |
| null | null | null | qwen3.6 | 0 | 641713 | 14 | 169622 | 2587 | 469504 | 0 | 193 | 61550 | 0 | 2026-11-26 | pi:reconstruct=01a2188d-af40-708b-a681-cdb67837b669 |
| null | null | null | qwen3.6 | 0 | 28924133 | 192 | 2721611 | 67498 | 26135024 | 0 | 29798 | 1801908 | 0 | 2026-11-26 | pi:reconstruct=01a21985-ea1e-708b-a681-cdf6be6ad7e9 |
| null | null | null | qwen3.6 | 0 | 12664506 | 131 | 1191353 | 16417 | 11456736 | 0 | 0 | 637838 | 0 | 2026-11-26 | pi:reconstruct=01a21a4a-3bb9-708b-a681-ce10fc92fd42 |
| null | null | null | deepseek-v4-flash | 0 | 45895500 | 245 | 489192 | 122836 | 45283472 | 0 | 60055 | 787186 | 0 | 2026-11-27 | pi:reconstruct=01a21a54-9123-708b-a681-ce1727c27970 |
| null | null | null | qwen3.6 | 0 | 13096460 | 161 | 1097419 | 42001 | 11957040 | 0 | 13565 | 896578 | 0 | 2026-11-27 | pi:reconstruct=01a21a69-575e-75d3-bb4c-b3180e2904dd |
| 734-log-session-subcommand-shape | null | null | mimo-v2.6-flash | 0 | 10312818 | 70 | 758363 | 117527 | 9436928 | 0 | 89731 | 1329848 | 0 | 2026-11-27 | pi:reconstruct=01a21c7c-dd1c-75d3-bb4c-b31f7be53a44 |
| null | null | null | glm5.3-flash | 0 | 5382079 | 73 | 624553 | 29366 | 4728160 | 0 | 16388 | 676656 | 0 | 2026-11-27 | pi:reconstruct=01a21d1c-4091-75d3-bb4c-b335d7ed4622 |
| null | null | null | glm5.3-flash | 0 | 11353285 | 133 | 980564 | 45953 | 10326768 | 0 | 27577 | 1342811 | 0 | 2026-11-27 | pi:reconstruct=01a21d2f-cc9d-75d3-bb4c-b33cf61c8cf7 |
| 722-relay-seam-inline | null | null | qwen3.6 | 0 | 2877849 | 48 | 391200 | 16041 | 2470608 | 0 | 6167 | 334367 | 0 | 2026-11-27 | pi:reconstruct=01a21d75-1a5b-75d3-bb4c-b364d08595ff |
| null | null | null | deepseek-v4-flash | 0 | 18927912 | 156 | 816878 | 57098 | 18053936 | 0 | 15583 | 885609 | 0 | 2026-11-27 | pi:reconstruct=01a21d87-e3ab-75d3-bb4c-b3689a785486 |
| null | null | null | glm5.3-flash | 0 | 2230246 | 33 | 233426 | 15380 | 1981440 | 0 | 11863 | 351961 | 0 | 2026-11-27 | pi:reconstruct=01a21d8a-3f05-75d3-bb4c-b36b0540d6b9 |
| null | null | null | glm5.3-flash | 0 | 687914 | 13 | 93283 | 4807 | 589824 | 0 | 3348 | 116556 | 0 | 2026-11-27 | pi:reconstruct=01a21d8a-54ba-75d3-bb4c-b36d753adf42 |
| null | null | null | glm5.3-flash | 0 | 1415758 | 25 | 150331 | 12051 | 1253376 | 0 | 7479 | 246441 | 0 | 2026-11-27 | pi:reconstruct=01a21d8a-7ac0-75d3-bb4c-b36f727ae87f |
| null | null | null | glm5.3-flash | 0 | 637067 | 11 | 80511 | 3596 | 552960 | 0 | 2298 | 77325 | 0 | 2026-11-27 | pi:reconstruct=01a21d8a-9d1b-75d3-bb4c-b3710e8d1251 |
| null | null | null | glm5.3-flash | 0 | 272258 | 5 | 53506 | 6784 | 211968 | 0 | 5287 | 147136 | 0 | 2026-11-27 | pi:reconstruct=01a21d93-0c84-75d3-bb4c-b3735a045f49 |
| null | null | null | glm5.3-flash | 0 | 111210 | 3 | 26755 | 1511 | 82944 | 0 | 936 | 30629 | 0 | 2026-11-27 | pi:reconstruct=01a21d96-bc2b-75d3-bb4c-b3758d062493 |
| null | null | null | qwen3.6 | 0 | 196877 | 5 | 58222 | 319 | 138336 | 0 | 0 | 16808 | 0 | 2026-11-27 | pi:reconstruct=01a21deb-e2f6-75d3-bb4c-b37cbdc27433 |
| null | null | null | glm5.3-flash | 0 | 1111419 | 21 | 168680 | 5107 | 937632 | 0 | 1450 | 87191 | 0 | 2026-11-27 | pi:reconstruct=01a21ded-580d-75d3-bb4c-b37e77fc518d |
| null | null | null | glm5.3-flash | 0 | 3227709 | 47 | 318470 | 33847 | 2875392 | 0 | 24326 | 848245 | 0 | 2026-11-27 | pi:reconstruct=01a21e14-2862-75d3-bb4c-b38564b6a185 |
| 740-config-json5-stem | null | null | deepseek-v4-flash | 0 | 69014104 | 295 | 1034290 | 155334 | 67824480 | 0 | 66851 | 1023337 | 0 | 2026-11-27 | pi:reconstruct=01a21e30-4857-75d3-bb4c-b3871c6f4c93 |
| 717-audit-single-repo-leaks | null | null | glm5.3-flash | 0 | 11854798 | 112 | 1760396 | 69490 | 10024912 | 0 | 34243 | 3840072 | 0 | 2026-11-27 | pi:reconstruct=01a21e50-ceec-75d3-bb4c-b38a42648e28 |
| null | null | null | glm5.3-flash | 0 | 17882837 | 138 | 1666719 | 72982 | 16143136 | 0 | 36263 | 4447921 | 0 | 2026-11-27 | pi:reconstruct=01a21e58-b90b-75d3-bb4c-b38ccef443c0 |
| null | null | null | glm5.3-flash | 0 | 2723161 | 29 | 254824 | 16881 | 2451456 | 0 | 6642 | 1223301 | 0 | 2026-11-27 | pi:reconstruct=01a21e59-b36c-75d3-bb4c-b38f927a51b0 |
| null | null | null | glm5.3-flash | 0 | 2287331 | 26 | 220620 | 11543 | 2055168 | 0 | 4367 | 762154 | 0 | 2026-11-27 | pi:reconstruct=01a21e59-b504-75d3-bb4c-b3902178bb16 |
| null | null | null | deepseek-v4-flash | 0 | 4501280 | 57 | 365295 | 21969 | 4114016 | 0 | 10856 | 180880 | 0 | 2026-11-27 | pi:reconstruct=01a21e5c-95b5-75d3-bb4c-b393b32bf9cb |
| 740-config-json5-stem | null | null | mimo-v2.6-flash | 0 | 49381852 | 193 | 750325 | 291479 | 48340048 | 0 | 225403 | 3225592 | 0 | 2026-11-27 | pi:reconstruct=01a21e8d-e439-75d3-bb4c-b396c3ad6563 |
| null | null | null | glm5.3-flash | 0 | 6790490 | 72 | 938004 | 46118 | 5806368 | 0 | 24244 | 985304 | 0 | 2026-11-28 | pi:reconstruct=01a2215c-f437-7372-b392-5da007eb8dc3 |
| null | null | null | qwen3.6 | 0 | 7638133 | 61 | 1089369 | 23916 | 6524848 | 0 | 4324 | 521878 | 0 | 2026-11-28 | pi:reconstruct=01a221f4-3350-7372-b392-5db7e39483cf |
| null | null | null | glm5.3-flash | 0 | 16790741 | 188 | 1599103 | 95190 | 15096448 | 0 | 54598 | 2530492 | 0 | 2026-11-28 | pi:reconstruct=01a22238-a554-7793-9188-516e3b1aefe8 |
| null | null | null | glm5.3-flash | 0 | 2838464 | 47 | 444361 | 21095 | 2373008 | 0 | 8963 | 315291 | 0 | 2026-11-28 | pi:reconstruct=01a22289-2b40-7793-9188-517a7d57f5d3 |
| null | null | null | glm5.3-flash | 0 | 4938350 | 67 | 425950 | 27760 | 4484640 | 0 | 11670 | 542579 | 0 | 2026-11-28 | pi:reconstruct=01a2228b-5454-7793-9188-517c5bc305df |
| null | null | null | qwen3.6 | 0 | 118415 | 3 | 11171 | 348 | 106896 | 0 | 0 | 4413 | 0 | 2026-11-28 | pi:reconstruct=01a222a9-0523-7793-9188-5189bd6a00ba |
| null | null | null | qwen3.6 | 0 | 11049320 | 90 | 1183810 | 35270 | 9830240 | 0 | 9006 | 820209 | 0 | 2026-11-28 | pi:reconstruct=01a222aa-ac5f-7793-9188-518dd9581737 |
| null | null | null | qwen3.6 | 0 | 859037 | 18 | 65575 | 3270 | 790192 | 0 | 0 | 48493 | 0 | 2026-11-28 | pi:reconstruct=01a222ae-633e-7793-9188-5193ff5fccb2 |
| null | null | null | qwen3.6 | 0 | 2757201 | 39 | 531106 | 6431 | 2219664 | 0 | 0 | 154588 | 0 | 2026-11-28 | pi:reconstruct=01a222b4-e352-7255-a891-f502fc1ea49c |
| null | null | null | qwen3.6 | 0 | 9285550 | 110 | 728235 | 18211 | 8539104 | 0 | 0 | 396829 | 0 | 2026-11-28 | pi:reconstruct=01a222b7-acd5-7180-ad18-8fa7cae3f5f1 |
| 753-review-on-slices | null | null | qwen3.6 | 0 | 4804335 | 56 | 379577 | 8486 | 4416272 | 0 | 0 | 204591 | 0 | 2026-11-28 | pi:reconstruct=01a222bd-bbca-71d8-8e4c-c45f606f9724 |
| null | null | null | qwen3.6 | 0 | 9278423 | 108 | 673092 | 15923 | 8589408 | 0 | 0 | 321573 | 0 | 2026-11-28 | pi:reconstruct=01a222c0-3a13-7522-a972-4e9231c34a4f |
| null | null | null | qwen3.6 | 0 | 2353136 | 39 | 229153 | 7023 | 2116960 | 0 | 0 | 108719 | 0 | 2026-11-28 | pi:reconstruct=01a222c6-02e2-70c5-bc8b-4aa6de89e3fe |
| 634-claim-staleness-projection | null | null | qwen3.6 | 0 | 2912698 | 37 | 222123 | 5599 | 2684976 | 0 | 0 | 116812 | 0 | 2026-11-28 | pi:reconstruct=01a222c8-9588-7214-b9e9-183f5829ea3f |
| null | null | null | qwen3.6 | 0 | 2377988 | 35 | 298537 | 4411 | 2075040 | 0 | 0 | 91131 | 0 | 2026-11-28 | pi:reconstruct=01a222ca-3e31-72c1-afe8-5fb3fbb26318 |
| null | null | null | qwen3.6 | 0 | 2684315 | 40 | 356982 | 4965 | 2322368 | 0 | 0 | 98215 | 0 | 2026-11-28 | pi:reconstruct=01a222cb-c39e-7157-a049-08726762b5f9 |
| null | null | null | qwen3.6 | 0 | 2859414 | 48 | 422028 | 10666 | 2426720 | 0 | 4091 | 351118 | 0 | 2026-11-28 | pi:reconstruct=01a22397-8999-7793-9188-51d33b556dbf |
| null | null | null | glm5.3-flash | 0 | 8932601 | 99 | 1343567 | 43034 | 7546000 | 0 | 26276 | 1284087 | 0 | 2026-11-28 | pi:reconstruct=01a22463-8794-72c5-ae90-1faf0b4affe3 |
| null | null | null | qwen3.6 | 0 | 124895 | 3 | 44960 | 287 | 79648 | 0 | 0 | 4808 | 0 | 2026-11-28 | pi:reconstruct=01a2246c-c541-72c5-ae90-1fb16bc8af9f |
| null | null | null | qwen3.6 | 0 | 2982317 | 45 | 410368 | 15533 | 2556416 | 0 | 4672 | 268010 | 0 | 2026-11-28 | pi:reconstruct=01a2247d-bdb2-7691-99a6-824e46505e2f |
| null | null | null | qwen3.6 | 0 | 3078338 | 34 | 533530 | 8648 | 2536160 | 0 | 2868 | 146544 | 0 | 2026-11-28 | pi:reconstruct=01a22483-bad0-7109-a4d3-d7f45db532f8 |
| null | null | null | qwen3.6 | 0 | 707492 | 10 | 188215 | 5757 | 513520 | 0 | 2130 | 75507 | 0 | 2026-11-28 | pi:reconstruct=01a2248c-95f4-7109-a4d3-d7f82b40215d |
| null | null | null | qwen3.6 | 0 | 4216821 | 48 | 648973 | 10936 | 3556912 | 0 | 0 | 186771 | 0 | 2026-11-28 | pi:reconstruct=01a22495-09a0-7755-ad77-4db08cd4fa2c |
| 770-extend-gate-receipt-producer | null | null | qwen3.6 | 0 | 15994433 | 147 | 1347091 | 44510 | 14602832 | 0 | 12764 | 919211 | 0 | 2026-11-29 | pi:reconstruct=01a224cd-739d-7755-ad77-4db30835bcce |
| 743-charter-objective-slots | null | null | deepseek-v4-flash | 0 | 50055473 | 265 | 548258 | 109215 | 49398000 | 0 | 43423 | 933541 | 0 | 2026-11-29 | pi:reconstruct=01a224cf-b09e-7755-ad77-4db5e4484351 |
| null | null | null | qwen3.6 | 0 | 309043 | 7 | 95444 | 1903 | 211696 | 0 | 516 | 27588 | 0 | 2026-11-29 | pi:reconstruct=01a224ed-6200-7755-ad77-4db7fde6c2a4 |
| null | null | null | qwen3.6 | 0 | 43304 | 1 | 902 | 482 | 41920 | 0 | 0 | 3788 | 0 | 2026-11-29 | pi:reconstruct=01a224f3-2a5e-7755-ad77-4db8434c9635 |
| 743-charter-objective-slots | null | null | mimo-v2.6-flash | 0 | 22008281 | 113 | 356796 | 151117 | 21500368 | 0 | 114937 | 2162911 | 0 | 2026-11-29 | pi:reconstruct=01a224fb-87b7-7755-ad77-4dba2511ffab |
| null | null | null | glm5.3-flash | 0 | 30393952 | 227 | 2192601 | 35991 | 28165360 | 0 | 7394 | 1651303 | 0 | 2026-11-29 | pi:reconstruct=01a2267a-54e3-7755-ad77-4dbd5208eaaa |
| 743-charter-objective-slots | null | null | mimo-v2.6-flash | 0 | 8510511 | 67 | 413355 | 62388 | 8034768 | 0 | 47745 | 802446 | 0 | 2026-11-29 | pi:reconstruct=01a226ef-5e21-7755-ad77-4dbe2f0636be |
| null | null | null | qwen3.6 | 0 | 3350662 | 55 | 160509 | 9081 | 3181072 | 0 | 0 | 121935 | 0 | 2026-11-29 | pi:reconstruct=01a22708-250e-7755-ad77-4dc9d2c8c8e4 |
| null | null | null | qwen3.6 | 0 | 5297992 | 63 | 605320 | 8112 | 4684560 | 0 | 0 | 430177 | 0 | 2026-11-29 | pi:reconstruct=01a2270c-ef82-7755-ad77-4dcad604ed86 |
| 744-definition-templates | null | null | qwen3.6 | 0 | 3088132 | 38 | 577386 | 10906 | 2499840 | 0 | 4411 | 332262 | 0 | 2026-11-29 | pi:reconstruct=01a228b7-5d0c-7755-ad77-4df9db4c76d2 |
| 753-review-on-slices | null | null | qwen3.6 | 0 | 260784 | 6 | 73627 | 613 | 186544 | 0 | 0 | 11140 | 0 | 2026-11-30 | pi:reconstruct=01a229d8-d229-7755-ad77-4e05d42bc31f |
| null | null | null | glm5.3-flash | 0 | 11750541 | 135 | 1021835 | 36322 | 10692384 | 0 | 19184 | 923052 | 0 | 2026-11-30 | pi:reconstruct=01a22a21-725a-7755-ad77-4e0ecaac65a2 |
| null | null | null | glm5.3-flash | 0 | 30481536 | 237 | 2362526 | 78002 | 28041008 | 0 | 42461 | 1636992 | 0 | 2026-11-30 | pi:reconstruct=01a22d1c-fb86-7755-ad77-4e2558c8d609 |
| null | null | null | qwen3.6 | 0 | 1790009 | 29 | 466811 | 9006 | 1314192 | 0 | 3438 | 216631 | 0 | 2026-12-01 | pi:reconstruct=01a2337d-96a2-728b-8a9c-a69994c8adaa |
| 784-publish-cut-robustness | null | null | deepseek-v4-flash | 0 | 30632461 | 189 | 926669 | 81456 | 29624336 | 0 | 33922 | 1118422 | 0 | 2026-12-02 | pi:reconstruct=01a23755-6556-7388-9d98-2f5e39e616eb |
| null | null | null | glm5.3-flash | 0 | 891326 | 19 | 76555 | 7667 | 807104 | 0 | 3059 | 144226 | 0 | 2026-12-02 | pi:reconstruct=01a23757-8d65-7388-9d98-2f61c3dcf64b |
| 783-journal-fragments-trailing-newline | null | null | qwen3.6 | 0 | 1110796 | 18 | 192116 | 2728 | 915952 | 0 | 0 | 91175 | 0 | 2026-12-02 | pi:reconstruct=01a23762-88bb-7388-9d98-2f63045a0a32 |
| null | null | null | glm5.3-flash | 0 | 3810050 | 46 | 648454 | 35260 | 3126336 | 0 | 14355 | 707005 | 0 | 2026-12-02 | pi:reconstruct=01a23764-c15d-7388-9d98-2f668517c9d9 |
| null | null | null | mimo-v2.6-flash | 0 | 56992682 | 213 | 926417 | 274633 | 55791632 | 0 | 149935 | 4638150 | 0 | 2026-12-02 | pi:reconstruct=01a237ab-0b3d-7388-9d98-2f6a497003c4 |
| null | null | null | qwen3.6 | 0 | 3765487 | 50 | 484740 | 6795 | 3273952 | 0 | 0 | 299116 | 0 | 2026-12-02 | pi:reconstruct=01a237d8-4f38-7388-9d98-2f6da352f416 |
| null | null | null | glm5.3-flash | 0 | 918525 | 19 | 151619 | 9242 | 757664 | 0 | 5591 | 195801 | 0 | 2026-12-02 | pi:reconstruct=01a23829-0ccd-7388-9d98-2f772ef69e30 |
| 766-flow-loop-semantics | null | null | glm5.3-flash | 0 | 20065368 | 167 | 1043373 | 41371 | 18980624 | 0 | 15912 | 814016 | 0 | 2026-12-02 | pi:reconstruct=01a23859-c0bf-7388-9d98-2f7c91be7ee1 |
| null | null | null | qwen3.6 | 0 | 14156253 | 153 | 656381 | 22592 | 13477280 | 0 | 4544 | 588327 | 0 | 2026-12-03 | pi:reconstruct=01a239fa-7b40-737a-bb55-3979dbb2a486 |
| null | null | null | glm5.3-flash | 0 | 6042817 | 71 | 662805 | 23884 | 5356128 | 0 | 10614 | 464819 | 0 | 2026-12-03 | pi:reconstruct=01a239fd-67d3-737a-bb55-397a5a3bb09f |
| null | null | null | qwen3.6 | 0 | 3822080 | 65 | 280653 | 7571 | 3533856 | 0 | 0 | 140509 | 0 | 2026-12-03 | pi:reconstruct=01a23a0d-2284-737a-bb55-397c53092675 |
| null | null | null | glm5.3-flash | 0 | 7495959 | 84 | 1074450 | 40533 | 6380976 | 0 | 21974 | 962463 | 0 | 2026-12-03 | pi:reconstruct=01a23bec-d592-747d-8e68-f3477023f952 |
| null | null | null | glm5.3-flash | 0 | 11161513 | 122 | 1435302 | 40323 | 9685888 | 0 | 16472 | 979865 | 0 | 2026-12-03 | pi:reconstruct=01a23c5e-52d4-747d-8e68-f3559dc8b79b |
| null | null | null | deepseek-v4-flash | 0 | 4780687 | 53 | 306851 | 22764 | 4451072 | 0 | 12075 | 224097 | 0 | 2026-12-03 | pi:reconstruct=01a23c91-036b-747d-8e68-f35f77244b6d |
| null | null | null | glm5.3-flash | 0 | 6867909 | 84 | 558037 | 31760 | 6278112 | 0 | 17574 | 859324 | 0 | 2026-12-03 | pi:reconstruct=01a23ca1-0859-747d-8e68-f362a7b84d3e |
| 798-relay-leg-tier-model | null | null | qwen3.6 | 0 | 12570243 | 126 | 804157 | 34774 | 11731312 | 0 | 9579 | 960504 | 0 | 2026-12-03 | pi:reconstruct=01a23d50-11a2-747d-8e68-f38eb07d00d1 |
| null | null | null | qwen3.6 | 0 | 130005 | 3 | 27069 | 232 | 102704 | 0 | 0 | 5579 | 0 | 2026-12-03 | pi:reconstruct=01a23d58-f677-747d-8e68-f391fcb51d75 |
| null | null | null | glm5.3-flash | 0 | 3042590 | 42 | 440381 | 29681 | 2572528 | 0 | 13772 | 485128 | 0 | 2026-12-03 | pi:reconstruct=01a23d6d-1d04-747d-8e68-f3938e69f9d0 |
| null | null | null | qwen3.6 | 0 | 2059427 | 32 | 468226 | 8641 | 1582560 | 0 | 2911 | 243560 | 0 | 2026-12-03 | pi:reconstruct=01a23d92-371e-747d-8e68-f394a2380577 |
| null | null | null | qwen3.6 | 0 | 4911223 | 40 | 474356 | 11395 | 4425472 | 0 | 2993 | 253634 | 0 | 2026-12-03 | pi:reconstruct=01a23da9-28fa-711b-baac-e670cd4df714 |
| null | null | null | mimo-v2.6-flash | 0 | 33318024 | 140 | 551526 | 195698 | 32570800 | 0 | 144135 | 2117076 | 0 | 2026-12-03 | pi:reconstruct=01a23dc8-b267-711b-baac-e673d02f5088 |
| null | null | null | glm5.3-flash | 0 | 5190596 | 46 | 1073693 | 39335 | 4077568 | 0 | 19582 | 753585 | 0 | 2026-12-03 | pi:reconstruct=01a23e36-fe71-711b-baac-e67e4948dbea |
| null | null | null | qwen4-35b-a3b | 0 | 2252179 | 32 | 253304 | 9755 | 1989120 | 0 | 3532 | 108169 | 0 | 2026-12-04 | pi:reconstruct=01a241eb-8901-7191-a24f-5e2dd6567782 |
| null | null | null | glm5.3-flash | 0 | 4723326 | 53 | 680436 | 40586 | 4002304 | 0 | 15906 | 713808 | 0 | 2026-12-04 | pi:reconstruct=01a241fe-3155-7191-a24f-5e3030da8360 |
| 816-doc-index-keyword-only | null | null | glm5.3-flash | 0 | 9497088 | 95 | 1581915 | 53413 | 7861760 | 0 | 27984 | 1023278 | 0 | 2026-12-04 | pi:reconstruct=01a241ff-a740-7191-a24f-5e3361c879a4 |
| null | null | null | qwen4-35b-a3b | 0 | 2344947 | 25 | 161399 | 25212 | 2158336 | 0 | 15295 | 153017 | 0 | 2026-12-04 | pi:reconstruct=01a24254-fb4d-7191-a24f-5e3f789dce2b |
| null | null | null | qwen4-35b-a3b | 0 | 26707040 | 339 | 1669037 | 43075 | 24994928 | 0 | 3780 | 1124719 | 0 | 2026-12-04 | pi:reconstruct=01a24266-ad54-7191-a24f-5e43224001a5 |
| null | null | null | qwen4-35b-a3b | 0 | 3055934 | 47 | 188272 | 17886 | 2849776 | 0 | 7893 | 207382 | 0 | 2026-12-04 | pi:reconstruct=01a242b8-9c59-7191-a24f-5e50fc33f7a2 |
| null | null | null | qwen4-35b-a3b | 0 | 1379452 | 20 | 191234 | 8682 | 1179536 | 0 | 4601 | 157055 | 0 | 2026-12-04 | pi:reconstruct=01a242c2-03b2-7191-a24f-5e5ce6928b62 |
| null | null | null | glm5.3-flash | 0 | 16048638 | 111 | 2397863 | 78359 | 13572416 | 0 | 30053 | 1504506 | 0 | 2026-12-04 | pi:reconstruct=01a242e7-eb3a-7191-a24f-5e6b10fae39f |
| null | null | null | glm5.3-flash | 0 | 11816904 | 112 | 2032451 | 57541 | 9726912 | 0 | 21599 | 1032820 | 0 | 2026-12-04 | pi:reconstruct=01a2430c-4b08-7191-a24f-5e743bff263e |
| null | null | null | qwen4-35b-a3b | 0 | 4412550 | 34 | 416525 | 64617 | 3931408 | 0 | 43591 | 358892 | 0 | 2026-12-04 | pi:reconstruct=01a2435d-3e61-7191-a24f-5e870aa4e5cd |
| null | null | null | qwen4-35b-a3b | 0 | 5639316 | 76 | 403626 | 6826 | 5228864 | 0 | 0 | 231952 | 0 | 2026-12-04 | pi:reconstruct=01a2436c-a5f0-7191-a24f-5e8986c3faa2 |
| null | null | null | qwen4-35b-a3b | 0 | 323746 | 6 | 62582 | 556 | 260608 | 0 | 0 | 12893 | 0 | 2026-12-05 | pi:reconstruct=01a24466-b0ce-7191-a24f-5ea0ba77ae4c |
| null | null | null | qwen4-35b-a3b | 0 | 268575 | 5 | 52395 | 516 | 215664 | 0 | 0 | 23670 | 0 | 2026-12-05 | pi:reconstruct=01a2446a-4102-7191-a24f-5ea2789a1960 |
| null | null | null | glm5.3-flash | 0 | 9567123 | 95 | 959303 | 38796 | 8569024 | 0 | 19147 | 528583 | 0 | 2026-12-05 | pi:reconstruct=01a2487a-1a33-7391-93fa-a4ac3113ceb2 |
| null | null | null | qwen4-35b-a3b | 0 | 4778335 | 63 | 315959 | 43928 | 4418448 | 0 | 24505 | 396220 | 0 | 2026-12-05 | pi:reconstruct=01a24893-1d36-7391-93fa-a4af5341e709 |
| null | null | null | qwen4-35b-a3b | 0 | 6371323 | 62 | 446406 | 48949 | 5875968 | 0 | 36183 | 584361 | 0 | 2026-12-05 | pi:reconstruct=01a2489e-2e43-7391-93fa-a4b09bd82391 |
| null | null | null | qwen4-35b-a3b | 0 | 1664019 | 22 | 47213 | 11174 | 1605632 | 0 | 4535 | 78861 | 0 | 2026-12-05 | pi:reconstruct=01a248a2-f237-7391-93fa-a4b47b0b85f6 |
| null | null | null | qwen4-35b-a3b | 0 | 2994858 | 41 | 765709 | 6829 | 2222320 | 0 | 0 | 148640 | 0 | 2026-12-06 | pi:reconstruct=01a24901-abb1-7391-93fa-a4bc629e75be |
| null | null | null | glm5.3-flash | 0 | 13338597 | 128 | 788181 | 58688 | 12491728 | 0 | 31896 | 1480118 | 0 | 2026-12-06 | pi:reconstruct=01a24d91-8f67-7391-93fa-a4d3c01e31a9 |
| 857-session-titles | null | null | qwen4-35b-a3b | 0 | 10356995 | 95 | 840921 | 18586 | 9497488 | 0 | 2470 | 654819 | 0 | 2026-12-06 | pi:reconstruct=01a24d94-7ede-7391-93fa-a4d53dabee48 |
| null | null | null | qwen4-35b-a3b | 0 | 2549853 | 23 | 507558 | 11367 | 2030928 | 0 | 5295 | 329474 | 0 | 2026-12-06 | pi:reconstruct=01a24da8-fb6c-7391-93fa-a4d7e37a649d |
| null | null | null | qwen4-35b-a3b | 0 | 2475239 | 29 | 272113 | 17110 | 2186016 | 0 | 9917 | 343207 | 0 | 2026-12-06 | pi:reconstruct=01a24dc4-63ed-7391-93fa-a4da6281b9f7 |
| null | null | null | qwen4-35b-a3b | 0 | 1909639 | 26 | 159458 | 7845 | 1742336 | 0 | 4200 | 93860 | 0 | 2026-12-07 | pi:reconstruct=01a24e64-016a-7391-93fa-a4e4e0610f51 |
| null | null | null | glm5.3-flash | 0 | 79640112 | 275 | 3139063 | 315065 | 76185984 | 0 | 204341 | 4722713 | 0 | 2026-12-07 | pi:reconstruct=01a2514d-896b-7391-93fa-a502106caa8b |
| null | null | null | qwen4-35b-a3b | 0 | 819096 | 15 | 167986 | 9830 | 641280 | 0 | 943 | 134435 | 0 | 2026-12-07 | pi:reconstruct=01a25190-0a3a-7391-93fa-a5063a789607 |
| null | null | null | qwen4-35b-a3b | 0 | 9781560 | 94 | 1042291 | 35189 | 8704080 | 0 | 0 | 633475 | 0 | 2026-12-07 | pi:reconstruct=01a251a7-617b-7391-93fa-a508f981cc92 |
| null | null | null | deepseek-v4-flash | 0 | 32113640 | 214 | 1331608 | 66384 | 30715648 | 0 | 22251 | 970596 | 0 | 2026-12-07 | pi:reconstruct=01a252cb-67cd-7391-93fa-a536cad40ff8 |
| null | null | null | qwen4-35b-a3b | 0 | 176310 | 4 | 44488 | 494 | 131328 | 0 | 0 | 9280 | 0 | 2026-12-08 | pi:reconstruct=01a2537b-6b93-7391-93fa-a5449cd3b26c |
| null | null | null | qwen4-35b-a3b | 0 | 1934810 | 26 | 211819 | 11583 | 1711408 | 0 | 3636 | 198217 | 0 | 2026-12-08 | pi:reconstruct=01a2562e-24af-7391-93fa-a58ec862cd71 |
| null | null | null | qwen4-35b-a3b | 0 | 8876556 | 63 | 209613 | 33087 | 8633856 | 0 | 0 | 446374 | 0 | 2026-12-08 | pi:reconstruct=01a25637-fafd-7391-93fa-a5902426d57f |
| null | null | null | qwen4-35b-a3b | 0 | 8204786 | 96 | 313141 | 19469 | 7872176 | 0 | 0 | 305345 | 0 | 2026-12-08 | pi:reconstruct=01a25678-036e-7391-93fa-a5a0c726de7b |
| null | null | null | qwen4-35b-a3b | 0 | 23276333 | 235 | 607532 | 29377 | 22639424 | 0 | 0 | 805045 | 0 | 2026-12-08 | pi:reconstruct=01a2569e-686a-73b0-a965-b4e9bd99b160 |
| null | null | null | qwen4-35b-a3b | 0 | 103176555 | 694 | 508477 | 152702 | 102515376 | 0 | 4135 | 2798455 | 0 | 2026-12-08 | pi:reconstruct=01a256ae-79dd-73b0-a965-b4ebbb250bea |
| null | null | null | qwen4-35b-a3b | 0 | 19387250 | 128 | 1652071 | 98347 | 17636832 | 0 | 61588 | 1200622 | 0 | 2026-12-08 | pi:reconstruct=01a25755-db8b-73b0-a965-b506169c3873 |
| null | null | null | qwen4-35b-a3b | 0 | 31387479 | 266 | 508842 | 46013 | 30832624 | 0 | 0 | 963541 | 0 | 2026-12-09 | pi:reconstruct=01a2584c-e252-73b0-a965-b52f27f35790 |
| null | null | null | qwen4-35b-a3b | 0 | 7418769 | 76 | 413145 | 26056 | 6979568 | 0 | 11555 | 358632 | 0 | 2026-12-09 | pi:reconstruct=01a25979-2dc3-73b0-a965-b55e90c9ae13 |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 6360924 | 79 | 6319281 | 41643 | 0 | 0 | 0 | 415363 | 0 | 2026-12-09 | pi:reconstruct=01a25c51-a50a-70ae-a665-c23d09e33b9f |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 6339539 | 50 | 4289301 | 44366 | 2005872 | 0 | 0 | 455958 | 0 | 2026-12-09 | pi:reconstruct=01a25c94-8a94-70ae-a665-c24b24b91252 |
| null | null | null | deepseek-v4-flash | 0 | 1845877 | 23 | 305826 | 13219 | 1526832 | 0 | 5118 | 143738 | 0 | 2026-12-09 | pi:reconstruct=01a25caa-2e44-70ae-a665-c253f65f3ab5 |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 677709 | 14 | 430878 | 1599 | 245232 | 0 | 0 | 36710 | 0 | 2026-12-09 | pi:reconstruct=01a25cad-990a-70ae-a665-c254ee57cc0f |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 1751796 | 27 | 1295980 | 9368 | 446448 | 0 | 564 | 175075 | 0 | 2026-12-09 | pi:reconstruct=01a25cd2-61a7-70ae-a665-c2633a121dd7 |
| null | null | null | qwen3.6 | 0 | 690798 | 10 | 289809 | 2749 | 398240 | 0 | 999 | 73482 | 0 | 2026-12-09 | pi:reconstruct=01a25d21-71a0-7432-b67d-ed9d8e3ebee5 |
| null | null | null | qwen3.6 | 0 | 3637340 | 40 | 786721 | 12635 | 2837984 | 0 | 4602 | 213319 | 0 | 2026-12-10 | pi:reconstruct=01a26142-83a6-728f-a8eb-70b087bfd41a |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 19208589 | 145 | 10660798 | 82047 | 8465744 | 0 | 6571 | 1234596 | 0 | 2026-12-10 | pi:reconstruct=01a26181-8c2a-724b-bccc-0ac434b603fb |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 5531285 | 63 | 5399483 | 18618 | 113184 | 0 | 123 | 255899 | 0 | 2026-12-10 | pi:reconstruct=01a261b9-2e64-724b-bccc-0acbb150f76d |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 4887452 | 66 | 3987252 | 17784 | 882416 | 0 | 1305 | 317902 | 0 | 2026-12-10 | pi:reconstruct=01a261ec-f565-724b-bccc-0add392f7d08 |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 27157768 | 185 | 26194396 | 131260 | 832112 | 0 | 792 | 1092382 | 0 | 2026-12-11 | pi:reconstruct=01a2627a-135b-724b-bccc-0b18c9cb8d51 |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 123542824 | 525 | 85126224 | 301736 | 38114864 | 0 | 34564 | 3871420 | 0 | 2026-12-11 | pi:reconstruct=01a2656b-bb06-724b-bccc-0b3d20c56f88 |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 20099515 | 233 | 15667691 | 40544 | 4391280 | 0 | 5561 | 833394 | 0 | 2026-12-11 | pi:reconstruct=01a2657d-2efb-724b-bccc-0b4488847820 |
| null | null | null | qwen4-35b-a3b | 0 | 2873591 | 43 | 289393 | 14646 | 2569552 | 0 | 2285 | 217893 | 0 | 2026-12-11 | pi:reconstruct=01a265f8-fb7c-724b-bccc-0b56c90a5c89 |
| null | null | null | qwen4-35b-a3b | 0 | 966823 | 13 | 99547 | 20172 | 847104 | 0 | 10927 | 163115 | 0 | 2026-12-11 | pi:reconstruct=01a2671b-8469-765e-80eb-5bdb46af059a |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 65476796 | 470 | 58394495 | 163389 | 6918912 | 0 | 0 | 2944493 | 0 | 2026-12-11 | pi:reconstruct=01a26784-8949-72a1-b645-b72239a398c5 |
| null | null | null | qwen4-35b-a3b | 0 | 440957 | 10 | 139968 | 1725 | 299264 | 0 | 0 | 36647 | 0 | 2026-12-12 | pi:reconstruct=01a267c0-1875-76e8-aeec-3f7b8fa69f5a |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 74337426 | 581 | 72459193 | 186585 | 1691648 | 0 | 0 | 2781598 | 0 | 2026-12-12 | pi:reconstruct=01a268dd-e935-7515-a9d3-b9150cd74903 |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 27025427 | 224 | 26986609 | 38818 | 0 | 0 | 0 | 868190 | 0 | 2026-12-12 | pi:reconstruct=01a26b06-c029-7515-a9d3-b94b416da4fa |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 68972821 | 381 | 1322670 | 75495 | 67574656 | 0 | 0 | 1391025 | 0 | 2026-12-13 | pi:reconstruct=01a2702d-2f4f-7774-97b1-2a10f7c9fb40 |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 116488 | 3 | 38960 | 88 | 77440 | 0 | 0 | 7184 | 0 | 2026-12-13 | pi:reconstruct=01a270ca-e76b-7774-97b1-2a1c232569fb |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 116492 | 3 | 2097 | 91 | 114304 | 0 | 0 | 5551 | 0 | 2026-12-13 | pi:reconstruct=01a270ce-946b-7774-97b1-2a1ee82b179d |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 116304 | 3 | 2051 | 77 | 114176 | 0 | 0 | 6252 | 0 | 2026-12-13 | pi:reconstruct=01a270d1-110a-7774-97b1-2a211e100514 |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 38721 | 2 | 1805 | 52 | 36864 | 0 | 0 | 2537 | 0 | 2026-12-13 | pi:reconstruct=01a270df-4b02-7774-97b1-2a2541dee402 |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 38737 | 2 | 1813 | 60 | 36864 | 0 | 0 | 1732 | 0 | 2026-12-13 | pi:reconstruct=01a270ea-a2cd-7208-af01-81a803873b73 |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 38785 | 2 | 38673 | 112 | 0 | 0 | 0 | 4566 | 0 | 2026-12-13 | pi:reconstruct=01a270f5-0387-75b1-a18d-341860f60ee0 |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 72726080 | 395 | 1093042 | 77518 | 71555520 | 0 | 0 | 1524930 | 0 | 2026-12-13 | pi:reconstruct=01a27130-a514-777e-8e21-26317208df31 |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 122011 | 3 | 31820 | 207 | 89984 | 0 | 0 | 9314 | 0 | 2026-12-14 | pi:reconstruct=01a2726a-5061-777e-8e21-2681cc97bd9d |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 124462 | 3 | 33700 | 522 | 90240 | 0 | 0 | 15234 | 0 | 2026-12-14 | pi:reconstruct=01a27626-fb62-7534-979f-a351a528adac |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 49370353 | 344 | 756532 | 433661 | 48180160 | 0 | 50793 | 2731994 | 0 | 2026-12-14 | pi:reconstruct=01a276df-39a0-70f1-a30e-5fe8383aa9a2 |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 4728419 | 56 | 244727 | 50732 | 4432960 | 0 | 0 | 420173 | 0 | 2026-12-15 | pi:reconstruct=01a27781-80d8-70f1-a30e-5ffb90e76542 |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 295562499 | 1048 | 2151224 | 681547 | 292729728 | 0 | 417645 | 6825662 | 0 | 2026-12-15 | pi:reconstruct=01a277f7-54b1-70f1-a30e-6032ad47bd9f |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 553890 | 11 | 96673 | 2433 | 454784 | 0 | 0 | 37790 | 0 | 2026-12-15 | pi:reconstruct=01a279a6-da76-70f1-a30e-60476975fa53 |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 1084640 | 19 | 84243 | 14285 | 986112 | 0 | 0 | 227335 | 0 | 2026-12-15 | pi:reconstruct=01a27a36-ac3f-70f1-a30e-60740517352c |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 25018460 | 179 | 519703 | 106693 | 24392064 | 0 | 0 | 1268180 | 0 | 2026-12-15 | pi:reconstruct=01a27a4c-d564-70f1-a30e-607b852c9dd1 |
| null | null | null | qwen4-35b-a3b | 0 | 2021120 | 29 | 163374 | 4690 | 1853056 | 0 | 0 | 94300 | 0 | 2026-12-15 | pi:reconstruct=01a27a9d-183e-70f1-a30e-608ce1bacb1e |
| null | null | null | deepseek-v4-flash | 0 | 28397341 | 107 | 651882 | 80179 | 27665280 | 0 | 42472 | 482921 | 0 | 2026-12-15 | pi:reconstruct=01a27b1d-d4e3-70f1-a30e-60a586d0b6f2 |
| null | null | null | qwen4-35b-a3b | 0 | 11041552 | 92 | 281115 | 14325 | 10746112 | 0 | 0 | 313057 | 0 | 2026-12-15 | pi:reconstruct=01a27b27-b6e2-70f1-a30e-60abab4f610e |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 6198235 | 72 | 275887 | 43180 | 5879168 | 0 | 12500 | 362052 | 0 | 2026-12-15 | pi:reconstruct=01a27b2f-5bc3-70f1-a30e-60ad3be2779a |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 562988 | 9 | 96819 | 2169 | 464000 | 0 | 0 | 50295 | 0 | 2026-12-15 | pi:reconstruct=01a27b6b-081c-70f1-a30e-60c2a558f840 |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 338047 | 7 | 53104 | 1167 | 283776 | 0 | 0 | 23528 | 0 | 2026-12-15 | pi:reconstruct=01a27baa-a32c-70f1-a30e-60d178a5c456 |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 20048333 | 184 | 163743 | 32686 | 19851904 | 0 | 0 | 567837 | 0 | 2026-12-16 | pi:reconstruct=01a27c8c-5b12-7053-bbfb-8a7415b99f40 |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 7831468 | 98 | 170899 | 33689 | 7626880 | 0 | 0 | 623404 | 0 | 2026-12-16 | pi:reconstruct=01a27cb7-d42f-7053-bbfb-8a76dcd23889 |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 21502338 | 211 | 254191 | 62995 | 21185152 | 0 | 0 | 1037201 | 0 | 2026-12-16 | pi:reconstruct=01a27cc3-bad9-7053-bbfb-8a7efe352e1c |
| null | null | null | qwen4-35b-a3b | 0 | 14061447 | 110 | 645658 | 27373 | 13388416 | 0 | 0 | 615268 | 0 | 2026-12-16 | pi:reconstruct=01a27f52-8f2a-7053-bbfb-8ad840aeb1c2 |
| null | null | null | unlimited:qwen/qwen-3.8-27b | 0 | 352057 | 8 | 85428 | 645 | 265984 | 0 | 0 | 56341 | 0 | 2026-12-16 | pi:reconstruct=01a27f5f-2fc3-7053-bbfb-8ae4ed6f11a3 |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 812811 | 17 | 95689 | 2882 | 714240 | 0 | 0 | 133212 | 0 | 2026-12-16 | pi:reconstruct=01a27f83-6f6b-7053-bbfb-8aef85533800 |
| null | null | null | qwen4-35b-a3b | 0 | 2292904 | 37 | 108526 | 7354 | 2177024 | 0 | 0 | 124400 | 0 | 2026-12-16 | pi:reconstruct=01a27fab-9a77-7053-bbfb-8aff9558ffe9 |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 9573712 | 120 | 118538 | 22342 | 9432832 | 0 | 0 | 531828 | 0 | 2026-12-16 | pi:reconstruct=01a27fd9-b3e1-7053-bbfb-8b1480fc6a2d |
| null | null | null | qwen4-35b-a3b | 0 | 27080514 | 188 | 1071649 | 17313 | 25991552 | 0 | 0 | 575417 | 0 | 2026-12-16 | pi:reconstruct=01a28018-f60c-7053-bbfb-8b206c2ae0d9 |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 126163 | 3 | 42002 | 2369 | 81792 | 0 | 0 | 30626 | 0 | 2026-12-16 | pi:reconstruct=01a28072-be13-7053-bbfb-8b3d71e7929c |
| null | null | null | subscription:openai/gpt-6-astra | 0 | 5960955 | 53 | 976336 | 27591 | 4957028 | 0 | 0 | 1115496 | 0 | 2026-12-16 | pi:reconstruct=01a2807a-5644-7053-bbfb-8b4066d4eeb9 |
| null | null | null | subscription:openai/gpt-6-astra | 0 | 2878958 | 27 | 315790 | 7482 | 2555686 | 0 | 0 | 308532 | 0 | 2026-12-16 | pi:reconstruct=01a28083-6e5a-7053-bbfb-8b421730b65b |
| null | null | null | subscription:openai/gpt-6-astra | 0 | 2414056 | 24 | 306883 | 8308 | 2098865 | 0 | 0 | 308067 | 0 | 2026-12-16 | pi:reconstruct=01a28083-9654-7053-bbfb-8b45b3f0890d |
| null | null | null | subscription:openai/gpt-6-astra | 0 | 901630 | 14 | 131223 | 2436 | 767971 | 0 | 0 | 228967 | 0 | 2026-12-16 | pi:reconstruct=01a28083-bd10-7053-bbfb-8b470e73431d |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 40650 | 1 | 40491 | 159 | 0 | 0 | 0 | 6829 | 0 | 2026-12-17 | pi:reconstruct=01a282b1-7745-7315-880f-5db3d78ece83 |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 1320686 | 25 | 55621 | 8105 | 1256960 | 0 | 0 | 132521 | 0 | 2026-12-17 | pi:reconstruct=01a284fb-787e-7066-9703-1cc9f774d697 |
| 1011-aot-runner-binary | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 22677620 | 193 | 432768 | 82292 | 22162560 | 0 | 0 | 1253778 | 0 | 2026-12-17 | pi:reconstruct=01a28552-efbb-7066-9703-1cde1b63bbd1 |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 2772476 | 45 | 78434 | 16794 | 2677248 | 0 | 0 | 622281 | 0 | 2026-12-17 | pi:reconstruct=01a285fb-32f7-756c-8884-cf664db8931f |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 786533 | 16 | 101858 | 4483 | 680192 | 0 | 0 | 70043 | 0 | 2026-12-17 | pi:reconstruct=01a2863b-deae-756c-8884-cf78c7e9a616 |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 4777448 | 77 | 148958 | 12042 | 4616448 | 0 | 0 | 343119 | 0 | 2026-12-18 | pi:reconstruct=01a28759-25b3-756c-8884-cfa679f7a1ee |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 958457 | 19 | 73708 | 4749 | 880000 | 0 | 0 | 103515 | 0 | 2026-12-18 | pi:reconstruct=01a2875d-0723-756c-8884-cfa9d77936b4 |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 29151358 | 279 | 361913 | 51525 | 28737920 | 0 | 0 | 2401055 | 0 | 2026-12-18 | pi:reconstruct=01a28767-3671-756c-8884-cfae4bd9bbdc |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 5961898 | 89 | 143797 | 13429 | 5804672 | 0 | 0 | 1239461 | 0 | 2026-12-18 | pi:reconstruct=01a2879d-aeb4-756c-8884-cfbea972914b |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 2022123 | 37 | 59648 | 6635 | 1955840 | 0 | 0 | 252280 | 0 | 2026-12-18 | pi:reconstruct=01a2899d-af79-756c-8884-d008391e9319 |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 5986948 | 87 | 150601 | 15803 | 5820544 | 0 | 0 | 1087134 | 0 | 2026-12-18 | pi:reconstruct=01a289b0-db97-756c-8884-d00c690dd403 |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 25748190 | 200 | 178196 | 44362 | 25525632 | 0 | 0 | 1638779 | 0 | 2026-12-18 | pi:reconstruct=01a289cb-cb82-756c-8884-d012c15079cd |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 1007556 | 23 | 52764 | 3496 | 951296 | 0 | 0 | 279306 | 0 | 2026-12-18 | pi:reconstruct=01a289d5-afaf-756c-8884-d014ade557cc |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 3544949 | 55 | 50063 | 14310 | 3480576 | 0 | 0 | 1281895 | 0 | 2026-12-18 | pi:reconstruct=01a289d8-3171-756c-8884-d0164fbaf89c |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 5265670 | 74 | 57299 | 17331 | 5191040 | 0 | 0 | 1458337 | 0 | 2026-12-18 | pi:reconstruct=01a289d8-337a-756c-8884-d019ccda0bea |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 3846017 | 67 | 41478 | 11515 | 3793024 | 0 | 0 | 1405028 | 0 | 2026-12-18 | pi:reconstruct=01a289d8-89a8-756c-8884-d01a2367490d |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 5080141 | 77 | 105961 | 22756 | 4951424 | 0 | 0 | 541808 | 0 | 2026-12-18 | pi:reconstruct=01a289f2-7e0b-756c-8884-d0233d81b50a |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 3761351 | 55 | 144074 | 17277 | 3600000 | 0 | 0 | 344197 | 0 | 2026-12-18 | pi:reconstruct=01a28a2d-ca58-756c-8884-d02fb46bf07f |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 832406 | 18 | 95637 | 4481 | 732288 | 0 | 0 | 86820 | 0 | 2026-12-18 | pi:reconstruct=01a28aeb-2af2-756c-8884-d0580078ddab |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 6343025 | 70 | 303371 | 138470 | 5901184 | 0 | 0 | 1583461 | 0 | 2026-12-18 | pi:reconstruct=01a28b5e-52a9-756c-8884-d06d6258dd00 |
| 991-delivery-conditions-exit-contract | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 26254977 | 250 | 300000 | 35361 | 25919616 | 0 | 0 | 821362 | 0 | 2026-12-19 | pi:reconstruct=01a28cb3-2355-756c-8884-d09e286ecd85 |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 461210 | 9 | 121817 | 10177 | 329216 | 0 | 0 | 155252 | 0 | 2026-12-19 | pi:reconstruct=01a290a9-fc44-756c-8884-d0dc9a833882 |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 96094286 | 437 | 677284 | 200362 | 95216640 | 0 | 0 | 3350422 | 0 | 2026-12-20 | pi:reconstruct=01a29417-88da-756c-8884-d0f890f23c5a |
| 646-docs-skills-reconciliation | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 31229561 | 209 | 421314 | 181943 | 30626304 | 0 | 0 | 2546555 | 0 | 2026-12-20 | pi:reconstruct=01a2942e-713d-756c-8884-d100426f646b |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 6488977 | 81 | 172256 | 73649 | 6243072 | 0 | 0 | 1140001 | 0 | 2026-12-20 | pi:reconstruct=01a2942e-7ed9-756c-8884-d1025f9ce956 |
| null | null | null | deepseek-v4-flash | 0 | 20012643 | 97 | 656692 | 48303 | 19307648 | 0 | 22808 | 391826 | 0 | 2026-12-20 | pi:reconstruct=01a29458-4d20-756c-8884-d11521ec6968 |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 350489 | 8 | 11573 | 996 | 337920 | 0 | 0 | 34133 | 0 | 2026-12-20 | pi:reconstruct=01a29474-1a94-756c-8884-d1205a86c050 |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 13175523 | 96 | 655523 | 64420 | 12455580 | 0 | 0 | 1149568 | 0 | 2026-12-20 | pi:reconstruct=01a2952f-e180-756c-8884-d133b6f593c4 |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 2355735 | 42 | 114818 | 11797 | 2229120 | 0 | 0 | 254994 | 0 | 2026-12-21 | pi:reconstruct=01a29724-a010-77ac-be38-d56419ceadc4 |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 1017736 | 21 | 47661 | 5339 | 964736 | 0 | 0 | 82094 | 0 | 2026-12-21 | pi:reconstruct=01a29763-dd85-77ac-be38-d568de01ec85 |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 10751311 | 161 | 121537 | 19086 | 10610688 | 0 | 0 | 503444 | 0 | 2026-12-21 | pi:reconstruct=01a29767-5693-77ac-be38-d56b03d31939 |
| null | null | null | unlimited:qwen/qwen4-35b-pi | 0 | 786699 | 15 | 78051 | 8360 | 700288 | 0 | 0 | 123649 | 0 | 2026-12-21 | pi:reconstruct=01a2993e-321c-77ac-be38-d57a29a7fd02 |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 2139502 | 28 | 83253 | 14905 | 2041344 | 0 | 0 | 180427 | 0 | 2026-12-21 | pi:reconstruct=01a299f0-e4b9-77ac-be38-d5997ff08730 |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 746983 | 16 | 56009 | 3614 | 687360 | 0 | 0 | 112166 | 0 | 2026-12-21 | pi:reconstruct=01a29a44-bfbc-77ac-be38-d5a27ba3a201 |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 545265 | 12 | 18408 | 3209 | 523648 | 0 | 0 | 92279 | 0 | 2026-12-21 | pi:reconstruct=01a29a50-f4a4-77ac-be38-d5a8591e32c0 |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 8820069 | 98 | 214072 | 67885 | 8538112 | 0 | 0 | 893198 | 0 | 2026-12-21 | pi:reconstruct=01a29adb-0e8b-77ac-be38-d5ca975b7ac3 |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 327209 | 6 | 29819 | 430 | 296960 | 0 | 0 | 21996 | 0 | 2026-12-22 | pi:reconstruct=01a29c39-ae36-77ac-be38-d5fa833c2d86 |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 102364915 | 360 | 1685119 | 685044 | 99994752 | 0 | 360853 | 6413487 | 0 | 2026-12-27 | pi:reconstruct=01a2b5de-4e82-7418-9480-a40652a862ac |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 24827165 | 192 | 346220 | 146097 | 24334848 | 0 | 0 | 2132733 | 0 | 2026-12-27 | pi:reconstruct=01a2b864-3e34-7418-9480-a426fb6bc96c |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 1481786 | 29 | 59028 | 3878 | 1418880 | 0 | 0 | 54804 | 0 | 2026-12-28 | pi:reconstruct=01a2bac6-cb80-70ef-acee-905e9b18afe3 |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 658010 | 14 | 81796 | 4182 | 572032 | 0 | 0 | 124182 | 0 | 2026-12-28 | pi:reconstruct=01a2be07-0efc-70ef-acee-90cfd136504c |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 1133587 | 22 | 62409 | 3658 | 1067520 | 0 | 0 | 180538 | 0 | 2026-12-28 | pi:reconstruct=01a2bea9-bef0-70ef-acee-90f26bdbcb42 |
| 1152-site-runner-invocation-fixes | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 14970872 | 182 | 535084 | 37580 | 14398208 | 0 | 0 | 1010980 | 0 | 2026-12-28 | pi:reconstruct=01a2beac-a7a8-70ef-acee-90f552b0b344 |
| 1152-site-runner-invocation-fixes | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 189480277 | 744 | 1475054 | 325479 | 187679744 | 0 | 0 | 6275909 | 0 | 2026-12-28 | pi:reconstruct=01a2beb2-0439-70ef-acee-90f61d8b7199 |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 707249 | 13 | 81768 | 2377 | 623104 | 0 | 0 | 63721 | 0 | 2026-12-29 | pi:reconstruct=01a2c24b-f192-70ef-acee-913c6b999ce5 |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 31193689 | 241 | 986588 | 53245 | 30153856 | 0 | 0 | 2183283 | 0 | 2026-12-29 | pi:reconstruct=01a2c256-2e44-70ef-acee-913fb2e1cd1e |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 574245 | 11 | 52570 | 2123 | 519552 | 0 | 0 | 36193 | 0 | 2026-12-29 | pi:reconstruct=01a2c2aa-48d4-70ef-acee-915b4ea25fe6 |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 33365404 | 180 | 852641 | 98427 | 32414336 | 0 | 0 | 2313836 | 0 | 2026-12-29 | pi:reconstruct=01a2c2ab-57c4-70ef-acee-915cf503b2df |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 42199131 | 249 | 497321 | 110578 | 41591232 | 0 | 0 | 2695511 | 0 | 2026-12-29 | pi:reconstruct=01a2c2b6-2545-70ef-acee-915e48d7ba50 |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 10451658 | 74 | 328711 | 66691 | 10056256 | 0 | 0 | 1454853 | 0 | 2026-12-29 | pi:reconstruct=01a2c2c8-38a3-70ef-acee-9168f538cd76 |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 1033562 | 22 | 55783 | 3571 | 974208 | 0 | 0 | 65603 | 0 | 2026-12-29 | pi:reconstruct=01a2c30d-6860-70ef-acee-916f3b839421 |
| 646-docs-skills-reconciliation | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 22386455 | 240 | 255867 | 32028 | 22098560 | 0 | 0 | 487019 | 0 | 2026-12-29 | pi:reconstruct=01a2c31b-ba73-70ef-acee-91729360d9b6 |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 1574014 | 30 | 64863 | 9439 | 1499712 | 0 | 0 | 134166 | 0 | 2026-12-29 | pi:reconstruct=01a2c344-92db-70ef-acee-9176e1d4d1c7 |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 769599 | 17 | 90364 | 1987 | 677248 | 0 | 0 | 31832 | 0 | 2026-12-29 | pi:reconstruct=01a2c39d-d40a-70ef-acee-91806e7b1667 |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 2534416 | 33 | 305985 | 19791 | 2208640 | 0 | 10370 | 341286 | 0 | 2026-12-29 | pi:reconstruct=01a2c3a2-917d-70ef-acee-918954ec92a3 |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 1907748 | 32 | 32969 | 6939 | 1867840 | 0 | 0 | 104227 | 0 | 2026-12-29 | pi:reconstruct=01a2c3a7-3fc5-70ef-acee-918cf2c323ce |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 61805288 | 367 | 1156134 | 182530 | 60466624 | 0 | 0 | 2742670 | 0 | 2026-12-30 | pi:reconstruct=01a2c53f-a46a-70ef-acee-9194a50541d7 |
| null | null | null | unlimited:qwen/qwen4-35b-pi | 0 | 838618 | 15 | 130651 | 28031 | 679936 | 0 | 0 | 275569 | 0 | 2026-12-30 | pi:reconstruct=01a2c548-bd97-70ef-acee-919cbcac38b2 |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 66581681 | 377 | 530403 | 237582 | 65813696 | 0 | 0 | 2580879 | 0 | 2026-12-30 | pi:reconstruct=01a2c555-7fe1-70ef-acee-91a6eba96355 |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 7921700 | 116 | 261542 | 36478 | 7623680 | 0 | 0 | 496380 | 0 | 2026-12-30 | pi:reconstruct=01a2c768-eb8e-70ef-acee-91c6b47afb66 |
| 646-docs-skills-reconciliation | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 96198215 | 508 | 578443 | 274044 | 95345728 | 0 | 0 | 3616663 | 0 | 2026-12-30 | pi:reconstruct=01a2c7cc-9ab7-70ef-acee-91d38fe3ee0e |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 3136020 | 49 | 237094 | 10222 | 2888704 | 0 | 0 | 143658 | 0 | 2026-12-30 | pi:reconstruct=01a2c7f7-dc5a-70ef-acee-91d756a474d6 |
| null | null | null | unlimited:z.ai/glm-5.3-flash | 0 | 1892667 | 33 | 177871 | 5100 | 1709696 | 0 | 0 | 110856 | 0 | 2026-12-30 | pi:reconstruct=01a2c874-02c4-70ef-acee-91ed9e917ab6 |
