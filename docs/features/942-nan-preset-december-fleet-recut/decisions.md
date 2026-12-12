# decisions — feature/942-nan-preset-december-fleet-recut

Owner-facing record of the calls this unit makes, each with the evidence that
produced it and its scope (`unit-only` stays here; `cross-unit` is promoted to
its permanent owner doc — none of these is a repository law, so no promotion).
Dated 2026-12-12.

## D1 — The verdict carrier: the snapshot states the route/hold call, in two cells

**Decision.** A chat row the preset does not route carries `"routing":
"catalog-only"` and a one-line `"routing_reason"` in
`catalog/nan-catalog-2026-12.jsonc`. A row that *is* routed is expressed by its
presence in `NAN_MODELS` and carries no routing cell. The provenance header
declares the split (provider facts vs this repository's verdict) and the parity
suite enforces it.

**Why.** S4 asks for one verdict per candidate "with the reason"; a reason that
lives only in the README or this unit drifts free of the data it judges, and the
next capture makes the row indistinguishable from an oversight. In the snapshot,
the suite can refuse an unlabelled row, the README can quote it, and a future
editor meets the verdict before touching the fleet.

**Scope.** `unit-only` — the two cells are this file's contract; the suite's
refusal is its enforcement (O2).

## D2 — All seven stay catalog-only, and the Claude trio's reason is the cache, not the price list

**Decision.** No rung moves. Each candidate's verdict, priced at this workflow's
measured mix (~3.6 % uncached input / ~95.9 % cache-read / ~0.5 % output; the
measured anchor is `deepseek-v4-flash` at 0.79 blended cr/1M):

| Candidate | Trio (in / cached / out) | Cache posture here | Blended cr/1M | × the anchor | Verdict reason |
|---|---|---|---|---|---|
| `claude-haiku-5-5` | 5 / 0.5 / 25 | `opt-in` → **flat** | 5.13 | 6.5× | the 0.5 cached rate is unreachable on this route, so the "subagent/bulk" case prices 6.5× the flash leader it would replace |
| `claude-sonnet-5-5` | 100 / 5 / 500 | `opt-in` → **flat** | 102.5 | 130× | same head price as `kimi-k3.1-pro` (15.69 blended) but 6.5× its spend without a cache; its AA Terminal-Bench 4.0 (64) does not beat kimi's (67), so the quality head has nothing to buy |
| `claude-opus-5-5` | 200 / 10 / 1000 | `opt-in` → **flat** | 205 | 260× | AA II #1 and the long-horizon edge are real, but 13× kimi's spend on the same route; "cost-no-object" is the posture's word, not a licence for a 260× rung |
| `glm5.4` | 70 / 13 / 220 | `automatic` | 16.09 | 20.4× | strictly dominated by `glm5.3` (3.54) on every line — 12× on the cached cell that dominates here — and the release carries no independent score at this capture |
| `gpt-6.1-terra` | 50 / 2.5 / 250 | `automatic` | 5.45 | 6.9× | function tools on `/v1/chat/completions` only **with reasoning off**, and a chain carries one thinking level for all its rungs — a `high` row would 400 on its first tool call |
| `gpt-6.1-sol` | 100 / 5 / 500 | `automatic` | 10.89 | 13.8× | function tools on `/v1/responses` only; chat/completions with tools answers 400, so it is a plain-chat model in pi |
| `gpt-6-astra` | 500 / 50 / 2500 | `automatic` | 78.45 | 99× | responses-only, exactly as the issue predicted: not ladderable at all |

**Why.** S9 orders the criteria and S2 requires the call *before* a rung moves.
The decisive cell for the trio the issue expected to promote is
`cacheMode: "opt-in"`: `pi`'s `openai-completions` path attaches `cache_control`
only when `compat.cacheControlFormat === "anthropic"` — a value it derives for
`openrouter` + `anthropic/*` models — and the NaN provider declares none
(PE-005). The trio's published cached rates are therefore unreachable in this
workflow, and the "strictly better cached-read" reasoning the issue applies to
`claude-sonnet-5-5` does not survive that fact. The verdict is a *hold*, not a
rejection: the re-trigger is recorded in the unit's `## Future cost`.

**Divergence recorded (PE-013).** The issue's table calls `gpt-6.1-sol`'s tools
"OK on chat/completions"; the provider's own facts say `responses-only`, and its
note is explicit ("on /v1/chat/completions a request with function tools answers
400"). The record wins over the prose, the row lands catalog-only either way, and
the divergence is stated here instead of silently following the table.

**Scope.** `unit-only` — the ladders are this package's data.

## D3 — The two new tool protocols stay unmapped, and that is a refusal by design

**Decision.** `TOOL_HARNESS_BY_PROTOCOL` in `scripts/derive-model-facts.mjs` is
not extended for `responses-only` or `openai-tools-reasoning-only`. No routed
model carries either protocol, so the matrix stays total over the fleet, and
routing one makes `check:model-facts` throw `unsupported toolCalling` by name —
reproduced on a scratch copy (PE-004).

**Why.** The alternative — mapping `responses-only` onto `xml` or `unmeasured` —
would publish a wrong fact in a generated record: neither token says "the
executor harness cannot drive this model". Extending the published
`PHASE_BATCHING_TOOL_HARNESSES` vocabulary (and its decline reason) is a schema
package change with its own consumers, and this unit has none. The refusal is the
honest state, and the extension is named as future work with its re-trigger.

**Scope.** `unit-only`; the extension, when it is needed, is its own unit.

## D4 — The pin bump stays #905's; the 1.10.0 facts are read as a recorded source

**Decision.** `packages/pi-nan-agentic-workflow/package.json` and `bun.lock` stay
at `@gtrabanco/pi-nan-provider@1.9.2`. The 1.10.0 facts, rates and notes are read
from the published tarball inside `mktemp -d` scratch, and the snapshot names the
pin it was captured against.

**Why.** S8 puts the dependency move in #905 (whose PR #939 is still open). This
unit's own acceptance does not need the tree to install 1.10.0: the record is
`immaterial` at that pin (PE-011), and the snapshot is a recorded source, never a
runtime dependency. Landing the bump here would stack two units on one dependency
and make the diff claim a move #905 owns.

**Scope.** `unit-only`.

## D5 — The record's re-derive is a receipt, not a rewrite

**Decision.** `src/model-capabilities.generated.ts` is not rewritten. The 1.10.0
derive is `immaterial`: the 14 routed cells are unchanged, so the file keeps
pin `1.8.3` — "the release that first asserted these facts" — and the materiality
rule keeps an immaterial catalog release from lighting four packages.

**Why.** S6 asks for the re-derive at the settled pin, not for a version string
to move. Rewriting the pin without a cell change would churn a generated file and
falsify its own provenance sentence. The receipt lives in the unit's log.

**Scope.** `unit-only`.

## D6 — The parity suite splits the catalog from the routed fleet

**Decision.** `test/catalog-parity.test.mjs` now says, in its own words, that the
catalog is 21 chat models and the routed fleet is 14; the tier-agreement walk
iterates the routed models; the record cases iterate the routed models; and a new
case owns the verdict+reason rule. Nothing else in the suite's coverage shrinks:
every routed model still has to agree with the snapshot on tier, harness, cache
posture and context, and every credit model still has to be quoted in the README.

**Why.** The old count and the per-chat-model record walk encoded the assumption
that catalog == routed. That assumption is the thing this unit retires, and a
suite that keeps it would force seven fabricated ladder entries to stay green —
exactly the failure D1 exists to prevent. The obligation set grows (O2, O3) while
the routed invariants stay (O7, O10).

**Scope.** `unit-only`.

## D7 — The issue is closed as delivered, with the verdicts it asked for

**Decision.** The unit's outcome is "seven candidates evaluated, none promoted,
the catalog re-captured", and the PR closes #942 on that outcome.

**Why.** The issue's own scope allows each verdict to be "stays catalog-only";
it asks for the decision and its evidence, not for a promotion. A rung moved to
satisfy the title would be the failure the criteria exist to prevent.

**Scope.** `unit-only`.

## D8 — The corrected cells are corrections, not a new tariff

**Decision.** `glm5.3` cached goes 1.05 → **9.10** and `gpt-6.1-terra` gains
`cache_write: 62.50`, both from the owner's 2026-12-12 portal capture. Every
other row re-checks identical, and the snapshot headers the change as a
correction with its own date.

**Why.** The portal is the capture source and it now reads 9.10; the earlier
number was a transcription of the same table. The correction rescales this
workflow's own arithmetic: `glm5.3` blends **11.3** cr/1M (not 3.5) and its gap
to `glm5.4` collapses from 4.5× to the **1.43×** the cells actually encode.

**Scope.** `unit-only`.

## D9 — Thinking is data, chosen so no rung clamps

**Decision.** Every route declares `off`, `medium` or `high`; `inherit` is gone
from the data and `ladder()` makes the level a required argument. The levels
were picked per row class — `high` for judgment/repair, `medium` for
implementation and setup, `off` for lookups — and each chain's models all
accept its level, so nothing silently clamps.

**Why.** `clampThinkingLevel` rounds **up**: a `medium` row that falls back to
`glm5.4` (low/high/max only) would silently run `high`. Leaving the level to the
session (`inherit`) makes the same row cost differently per operator, which is
the opposite of a measured posture.

**Scope.** `unit-only`. The no-clamp property is hand-verified evidence
(PE-017), not a gate — the record does not carry the ladders yet.

## D10 — A fallback must be unlimited, so the paid escalation rung retires

**Decision.** Every chain ends on a no-counter model, and `deepseek-v4-pro`
takes no rung at all.

**Why.** A chain is a fallback order, not an escalation one (PE-018): the only
reason to reach a later rung is that the earlier ones are unavailable, and
under the one-pool model a drained pool fails every paid model together. A
dearer paid rung therefore adds nothing the cheaper ones do not already fail
with; the free tail is the only alternative that keeps working.

**Scope.** `unit-only`.

## D11 — The two postures, split by the family rules

**Decision.** `max` executes on `claude-opus-5-5` and reviews on
Moonshot/GLM with opus only as the last rung of a review chain; `quality`
executes on `kimi-k3.1-pro` and plans/reviews on GLM (`glm5.4` →
`glm5.3`); `balanced`/`economy` execute on `deepseek-v4-flash` with GLM
planning (economy's merge gate keeps `mimo-v2.6-flash`). `triage-issue`,
`batch-scheduler`, the mechanical rows and the unclassified route are
`qwen4-35b-a3b` alone; a spawned strength-sensitive class resolves its command
row.

**Why.** The family rules are codified (PE-019), and the four measured points
are: `max` ≈ 13,260 credits a unit against `quality`'s ≈ 1,030; opus is
AA-II #1 with a real long-horizon edge and a flat cache on this route; kimi
holds the best independent terminal benchmark in the fleet; and `glm5.4` is the
successor planner at exactly +43 % of `glm5.3`.

**Scope.** `unit-only`.

## D12 — The fleet record and the rungs are different sets

**Decision.** `NAN_MODELS` is the **recorded fleet** (18 billed members,
including `claude-haiku-5-5` and `claude-sonnet-5-5`, which take no rung), so
the capability record can answer for any model a user profile routes. Which
model a ladder names is the routing decision, and the snapshot's `routing`
cells state it for every member no ladder names.

**Why.** #939's batch 2 landed first and recorded the fleet while explicitly
deferring the rungs to this unit; the merge keeps both halves instead of
deleting a recorded member to make a rule read cleanly. The rule itself became
stronger: **every** unrouted member (10 today) states its verdict, so "in the
catalog but not in a ladder" is never an oversight.

**Scope.** `unit-only`, and it supersedes this unit's earlier O2/O7/O8/O9 rows
(recorded as `n/a` with this row as the evidence).

## D13 — `/advance` rides the unclassified route; the dead `advance` row retires

**Decision.** No ladder carries an `advance` command row and `ROUTED_COMMANDS`
no longer names `"advance"`: the native `/advance` conductor command resolves
the unclassified route — `qwen4-35b-a3b` alone, `thinking: off`, the row the
README's tier table already prints under "Unclassified".

**Why.** `/advance` is a native conductor command
(`packages/pi-agentic-workflow/src/extension/conductor-command.ts`, feature
62), not a skill verb: it dispatches chosen verbs and never dispatches itself,
so a preset route keyed `advance` was reachable by no dispatch path — dead
configuration that still carried paid GLM planner chains. Keeping it would
have contradicted D9 (its `thinking: "inherit"` cell is a contract violation
under the required-level rule) and D10 (the paid escalation rung is retired
from every ladder). `test/tier-routing` pins the retirement
(`!ROUTED_COMMANDS.includes("advance")`); the changeset and the README's
Unclassified row state the new truth. The external verify caught that no
ledger row owned the move; this row is that owner, and the correction batch's
log line records E14's enumeration being completed with the fifth category.

**Scope.** `unit-only`.
