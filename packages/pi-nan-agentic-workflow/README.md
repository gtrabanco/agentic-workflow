# @gtrabanco/pi-nan-agentic-workflow

> The reader-facing documentation — install guides, journey walkthroughs,
> reference and release notes — lives on the site: [agwo.party](https://agwo.party).
> This README stays development-facing: the package surface and how to work on it.

> The optional NaN.builders preset for [`@gtrabanco/pi-agentic-workflow`](../pi-agentic-workflow/) —
> the provider profile, its five cost-posture ladders, and the tier-routing
> policy over the shared credit pool, in one small independently versioned
> package (issue #388).

The main pi package ships **provider-neutral**: with only it installed,
`recommendedModels: true` is a documented no-op and every command routes on
your session's model. Installing this companion next to it — with **no config
change** — restores NaN-aware routing: the built-in `nan` profiles appear in
the resolution chain (listed in `/agentic-workflow-settings`, protected by the
built-in-not-editable rule), and the ladders below apply.

**Flexible, but opinionated by default.** Every choice on this page is a config
key you can override. With nothing configured, the preset routes everything
through the **`nan:balanced`** posture: the measured implementer, the owner's
planner and an independent reviewer, with every chain falling back to the
no-counter models. `nan:economy`, `nan:quality` and `nan:max` trade that balance for
cheaper or stronger rungs, and `nan:max` is the one that ignores cost entirely. If
you want something else, say so once in config — the nearest instruction wins,
and nothing in the preset fights you.
One distinction worth reading before you pick: the models are not all processed
in the same place — see [Data residency](#data-residency--what-runs-where) for
what runs on the EU cluster and the manual overrides that keep each posture
EU-compliant.

## Install

```sh
# From a Pi session (the main package is a prerequisite):
pi install @gtrabanco/pi-nan-agentic-workflow
```

The package is pure data plus one registration entry: on load it registers the
preset into the main package's provider-preset seam. Nothing else changes.

## Choosing a posture

The preset ships five **named profiles** — five answers to "how much should
model quality cost me?". Select one (or a fallback list) with the generic
`presetProfile` config key, which the main package documents:

```json
{ "presetProfile": "nan:balanced" }
```

**`nan:balanced` is the default posture** (owner decision 2026-12-12, replacing
`nan:economy`): no `presetProfile` selection resolves it.

An **ordered array** is the interesting one: first entry = most preferred. When
a profile's route is unusable, the next entry is probed — so a list rides down
the catalog as capacity runs out:

```json
{ "presetProfile": ["nan:quality", "nan:balanced", "nan:economy", "nan:no-credits-continue-working"] }
```

- Profile names are `nan:max`, `nan:quality`, `nan:balanced`, `nan:economy`,
  `nan:no-credits-continue-working` — every companion profile carries its
  provider namespace (issue #1124), so both companion packages install together
  without a name collision; the bare chain entry `nan` always resolves
  the preset's default (`nan:balanced`), and each named entry travels as
  `nan.<profile>` in the chain.
- **`nan:max` is cost-no-object**: it executes on `kimi-k3.1-pro` (the best
  independently measured agentic coder in the fleet), with `glm5.4` second and
  `claude-opus-5-5` the third execution rung. Opus's cache is opt-in and never
  engages on this route, so it bills the input rate on every re-read — and the
  2026-12-15 fixture measured that cost live: 2.91M input tokens with **0 cache
  hits**, 402-killed at 22 messages by a user's 600-credit budget before
  executing anything (see the fleet notes). Pick it deliberately, for a unit
  you want the best model on, never as a default.
- Unknown names are skipped; if a selection names nothing the catalog carries,
  the default posture is used — a typo never silently drops NaN out of the
  chain.
- **Your own profiles win.** Declare a profile under the same chain name in
  `profiles` (e.g. `"nan:economy"`) and your definition replaces the preset's
  entirely; add it to `profileOrder` and it takes precedence like any user
  profile (feature 63). Want a hand-tuned ladder? It composes.
- `tierRouting` still applies (see below): it is the opt-out for the
  preset's tier policy, independent of which posture is selected.
- `tierRouting: false` restores the selected profile's exact published ladder —
  no silent quality regression for users who disable routing.

**When the credit pool is empty** (balance zero after a billing period's
credits are spent), the `no-credits-continue-working` posture keeps the
workflow alive on the models that never consume credits: `qwen4-35b-a3b`,
`qwen3.6` and `gemma4`. Every credit rung draws from the same pool, so no flash
model is a safe fallback any more — a drained pool `402 insufficient_balance`s
all of them together. The honest options when that posture's verdicts also thin
out:

- **The free floor is one model.** Every unfilled slot — the unclassified
  route, the task classes that spawn, the cheap lookup rows — resolves
  `qwen4-35b-a3b` alone (the strongest no-counter model). `qwen3.6` and
  `gemma4` remain catalog members and close the `no-credits` posture's
  three-rung chain; they are not the default's escape hatch.

1. **Buy the smallest pack** — 1,000 credits for €24.70; at the flash class's
   typical blend that is roughly 0.5–1.7 billion tokens depending on the model,
   and the measured `deepseek-v4-flash` blend stretches it furthest
   (~930M tokens per 1,000 credits).
2. **Wait for the billing reset** — the pool refills with each billing period;
   the no-counter models are not affected by the wait.
3. Keep working in `no-credits-continue-working` meanwhile — judgment-heavy
   verdicts defer to a human, mechanical work continues uninterrupted.

## Plans, credits, and what actually costs money

All chatting models draw from **one pool of credits** (NaN Cloud,
[sign-up via this referral link](https://cloud.nan.builders/r/7GK06FX8); full
catalog: [nan.builders/docs/models](https://nan.builders/docs/models)). The
billing model, in one paragraph:

- **Subscriptions** renew each billing period: €70 → 14,000 credits/month,
  €200 → 40,000 credits/month. **Credit packs** are one-off purchases —
  1,000 cr (€24.70), 5,000 cr (€116.85), 25,000 cr (€550.05), the 5% member
  discount already applied; custom top-ups €5–1,000. Pack credits do not
  renew; all credits expire 6 months after purchase. Auto-recharge is off by
  default.
- **One pool, no per-model allowance.** Every credit model draws from the same
  balance at its own per-token rate, so the provider's own words are the rule:
  “one pool shared by every model.” A drained pool fails every credit model
  together, and no unused allowance is yours to fall back on.
- **What costs credits:** every model in the tariff table below. The models
  with **no counter** — `qwen4-35b-a3b`, `qwen3.6`, `gemma4` — cost nothing,
  ever, and that is the whole zero-credit floor.
- **Where the pool arithmetic lands:** on our own December traffic a
  `deepseek-v4-flash`-led period costs 0.79 blended cr/1M (96.4% cache hit)
  against `glm5.3-flash`'s 1.97 (81.4%), i.e. ≈ 17.7 billion tokens per
  14,000-credit period versus ≈ 7.1. Staying flash-class across the blended
  0.6–1.9 cr/1M range puts a period at ≈ 7–23 billion tokens; the larger-class
  rungs (5.5–19.9 typical) put it at ≈ 0.7–2.5 billion.
- **Rate limits per key**: 60 requests/min; concurrency 7 simultaneous
  (base plan) / 10 (premium) across all models, with per-model caps of
  7/10 (`glm5.3`, `glm5.3-flash`, `deepseek-v4-flash`, `qwen3.8-flash`) and 5
  (`mimo-v2.6-flash`, `qwen3.6`, `gemma4`); 1.5M tokens/min for the latter
  tier of models where a tpm cap applies. `glm5.3` additionally caps at
  400M tokens per rolling 4-hour window — a heavy coding-agent run reaches
  that first, so the ladders below keep premium rungs for judgment slots and
  never for volume.

**Where the numbers come from.** Every tariff, rate and limit quoted on this
page restates the recorded snapshot at
[`catalog/nan-catalog-2026-12.jsonc`](catalog/nan-catalog-2026-12.jsonc) —
source URLs, capture dates and the docs-vs-quote winner rule in its provenance
header. The member plan's 14,000 credits are portal-verified (the balance
header read 11,375.7 / 14,000); the premium plan's 40,000 are
**homepage-sourced and unverified against the portal**, and both the snapshot
and this page say so rather than claiming a verification that did not happen.
When the provider changes anything (rates, plans, the catalog), update that
snapshot first; `test/catalog-parity.test.ts` then fails on every tier map,
ladder and README row that disagrees, walking you through the rest.

### The fleet

Tariffs are credits per 1M tokens from the shared pool (December 2026 portal
rates table). `typical` is the provider's published blended figure — treat it
as an order of magnitude, not a quote.

| Model | Size | Context | Billing | In / cached / out credits per 1M | Typical |
|---|---|---|---|---|---|
| **claude-opus-5-5** | Claude flagship (external) · opt-in cache | 1M | credits · ZDR · cache never engages here · `max`'s third execution rung + review rungs | 200 / 10 / 1000 (+250 cache write) | 20.5 cr |
| **glm5.4** | ~753B-class MoE — glm5.3's successor | 1M | credits · ZDR · always reasons · price-led promotion (capability vendor-reported) | 70 / 13 / 220 | 7.2 cr |
| **glm5.3** | ~753B MoE | 1M | credits · premium plan required · 400M/4h rolling · no rung (dominated by its successor) | 49 / 9.1 / 154 | 11.5 cr |
| **kimi-k3.1-pro** | Moonshot frontier (external) | 1M | credits · ZDR | 100 / 10 / 500 (+100 cache write) | 19.9 cr |
| **qwen3.8-max** | 2.4T-class Qwen (external) | 1M | credits · ZDR · no task class it wins — no rung | 100 / 12.5 / 300 | 20.2 cr |
| **qwen4-max** | Qwen 4 flagship (external) | 1M | credits · ZDR · no independent score — no rung | 70.65 / 3.55 / 212 | 14.3 cr |
| **deepseek-v4-pro** | DeepSeek large (external) | 1M | credits · ZDR · vendor claims unreplicated — no rung | 66 / 2.2 / 198 | 7.7 cr |
| **hy4** | Tencent Hunyuan 4 (external) | 1M | credits · ZDR | 41.7 / 2.1 / 125.05 | 5.5 cr |
| **hy4-flash** | Tencent Hunyuan 4 fast (external) | 1M | credits · ZDR · tariff-identical to `deepseek-v4-flash` | 10.5 / 0.21 / 42 | 1.1 cr |
| **deepseek-v4-flash** | 305B MoE · 1214 snapshot | 1M | credits · ZDR · JSON mode + `json_schema` + OpenAI `tools` | 10.5 / 0.21 / 42 | 1.1 cr |
| **glm5.3-flash** | 320B (18B active) · MIT | 1M | credits · ZDR | 5.25 / 1.05 / 17.5 | 1.4 cr |
| **qwen3.8-flash** | 125B (6B active) · qwen license | 1M | credits · ZDR · XML tools | 7.5 / 0.8 / 23.5 | 1.9 cr |
| **mimo-v2.6-flash** | Xiaomi omni-modal (external) | 1M | credits · ZDR | 7 / 0.14 / 14 | 0.6 cr |
| **qwen4-35b-a3b** | 35B (3B active) | 262K | no counter — unlimited · EU cluster (owner-declared) | 0 | 0 |
| **qwen3.6** | 35B (3B active) — previous generation | 262K | no counter — unlimited | 0 | 0 |
| **gemma4** | 26B (4B active) — prose only | 262K | no counter — unlimited | 0 | 0 |

**Catalog-only at this capture — the five December models the verdicts held.**
The provider's 1.10.0 catalog added seven; `glm5.4` and `claude-opus-5-5`
earned rungs (the price-led successor planner/judgment rung and, in `max`, the
third execution rung plus the review rungs), and the five below did not;
`glm5.3` lost its rungs in the same re-cut and stays a billed fleet member
without one. Spend is quoted in this workflow's own units: credits
per 1M tokens at the measured December mix (~3.6 % uncached input, ~95.9 %
cache read, ~0.5 % output), against `deepseek-v4-flash`'s measured **0.79**
blended cr/1M — the anchor every multiple below is relative to.

| Model | Size · context | In / cached / out credits per 1M | Blended here | Why no rung |
|---|---|---|---|---|
| **claude-haiku-5-5** | Claude fast · 1M | 5 / 0.5 / 25 (+6.25 cache write) | 5.1 (6.5×) · ~13–14 measured-live | below `deepseek-v4-flash` (1214) on Terminal-Bench and SWE-bench, **and** its cache is opt-in with no `cache_control` sent on this route: the 2026-12-15 audit fixture passed contract-wise but ingested 2.71M input tokens with `cacheRead 0` — the portal's 0.5 typical is cache-assuming and did not materialize |
| **claude-sonnet-5-5** | Claude coding · 1M | 100 / 5 / 500 (+125 cache write) | 102.5 (130×) | kimi's head price with no cache here; its AA Terminal-Bench 4.0 (64) does not beat kimi's (67) |
| **gpt-6.1-terra** | GPT-6.1 light · 1.05M | 50 / 2.5 / 250 (+62.5 cache write) | 5.5 (6.9×) | tools on `/v1/chat/completions` only with reasoning off, and a chain carries one thinking level for every rung |
| **gpt-6.1-sol** | GPT-6.1 · 1.05M | 100 / 5 / 500 | 10.9 (13.8×) | function tools are `/v1/responses`-only (400 on chat/completions) — a plain-chat model in pi |
| **gpt-6-astra** | GPT-6 flagship · 1.05M | 500 / 50 / 2500 | 78.5 (99×) | responses-only tools at 99× the implementer: not ladderable as-is, whatever the reasoning scores say |

**Why the December trio wins nothing here.** `claude-sonnet-5-5` and
`claude-opus-5-5` publish cached reads five and ten times cheaper than
`kimi-k3.1-pro`'s, and the issue that ordered this re-cut expected sonnet to
take the quality head on exactly that. The cached rate only bills when the cache
engages, and these three models' cache is **opt-in** (`cache_control` content
blocks): `pi` attaches those only for OpenRouter-served Anthropic models, so
against `api.nan.builders` a re-read bills at the input rate. At this
workflow's 96 % cache-hit shape that makes sonnet 6.5× kimi's spend and opus
13× — a different model, not a cheaper one. The same fact is what puts
automatic-cache models like `deepseek-v4-flash` in the 0.8 band. The
2026-12-15 fixture confirmed it live: both frontier runs read `cacheRead: 0`,
so the cheap cached cells never materialized. Re-trigger:
the executor path starts sending `cache_control` (or the gateway marks these
models automatic) — re-run this table, do not trust this conclusion.

**The frontier-executor warning (measured 2026-12-15).** One `claude-opus-5-5`
executor run ingested **2.91M input tokens with 0 cache hits** against NaN and
was **402-killed at 22 messages** by the user's 600-credit budget — before
executing anything. That is why opus is no longer `max`'s executor head (kimi
executes; opus is the third rung and the review rows' last paid rung) and why
**a user credit cap is a safety mechanism**: a head-of-ladder choice that looks
like "the best model" can burn a whole billing period against a cap that stops
the run cold. Judge a frontier head on its measured cache behaviour on *this*
route, never on its published cached rate. Evidence:
[`docs/research/2026-12-15-model-capability-fixture/`](../../docs/research/2026-12-15-model-capability-fixture/EXPERIMENT.md).

**Tool calling is OpenAI-`tools`-native on `glm5.3`, `glm5.3-flash`,
`deepseek-v4-flash`, `mimo-v2.6-flash`, `hy4-flash`, `qwen4-35b-a3b`,
`qwen4-max` — and, per the provider's facts, on the four older external entries
`kimi-k3.1-pro`, `qwen3.8-max`, `deepseek-v4-pro` and `hy4`.** `qwen3.6`,
`qwen3.8-flash` and `gemma4` document tool calling in XML format — fine for
single-shot text work, not for the executor path's OpenAI-tools harness unless
the harness is XML-aware. Run the tool-calling smoke test in
[`docs/workflow/GOLDEN_FIXTURE.md`](../../docs/workflow/GOLDEN_FIXTURE.md)
before promoting any model into that path.

The December additions split three ways, and only one of them is close:
`claude-haiku-5-5` and the two larger Claude models take client-side function
tools like the rest of the fleet; **`gpt-6.1-terra` calls tools on
`/v1/chat/completions` only with reasoning off** (with reasoning on it wants
`/v1/responses`); and **`gpt-6.1-sol` and `gpt-6-astra` answer 400 to function
tools on `/v1/chat/completions`** — they are `/v1/responses`-only, which `pi`
does not speak, so they are plain-chat models there. That is why neither
appears in a ladder, and why terra's restriction is a rung-level blocker: a
chain carries one thinking level for every model it holds.

**Reasoning control per model** (per the provider's exported model facts,
fetched 2026-12-09 — superseding the older "cannot be turned off" notes):

| Model | Off switch (`none`) | Other values |
|---|---|---|
| **glm5.3** · **glm5.3-flash** | not possible — GLM always reasons; `none` applies as `minimal` | `minimal`–`max`; higher reasons longer |
| **deepseek-v4-flash** | off, no reasoning tokens | `minimal`–`max` are hints, not caps; a lower effort usually reasons less |
| **glm5.4** | not possible — GLM always reasons; `none` and `minimal` apply as `low` | `low` / `high` / `max` (the card's own ladder); `medium` applies as `high`, `xhigh` as `max` |
| **claude-haiku-5-5** · **claude-sonnet-5-5** · **claude-opus-5-5** | off, no reasoning tokens | `low`–`max`; `minimal` applies as `low`, `xhigh` as `max` |
| **qwen4-35b-a3b** · **qwen4-max** | off, no reasoning tokens | `minimal`–`max` steer depth |
| **qwen3.8-flash** | off, no reasoning tokens (reasoning is on by default) | `minimal`–`max` steer depth (hints); a `thinking_budget` (1–32768) is a hard cap |
| **mimo-v2.6-flash** | off, no reasoning tokens | `low`–`max`; `minimal` applies as `low` |
| **hy4-flash** | off, no reasoning tokens | `minimal`–`max` |
| **qwen3.6** · **gemma4** | off (`minimal` also turns it off) | Chat Completions values cap the reasoning phase: 2,048 / 8,192 / 16,384 / 32,768 tokens |

Reasoning traces arrive in `message.reasoning_content`. Cap any agentic loop's
`max_tokens` with headroom, stream long outputs, and note that a reasoning-only
stream is closed by the platform (a `finish_reason: "length"` on an empty
delta, not billed) if a model plans without converging.

## Phase batching — how much of a unit one context holds

The workflow always allowed running a whole unit in one context instead of one
phase per turn, and always left it to the operator. This package now carries the
model half of that decision as **data**, and one deterministic policy reads it.
It ships **off**: with the key off nothing is inspected and the answer is
today's posture, one phase per turn.

**The capability record.** One entry per billed model, **generated** from the
provider's exported model-facts catalog
(`@gtrabanco/pi-nan-provider`'s `NAN_MODEL_FACTS`, gtrabanco/pi-nan-provider#47)
— never transcribed here. `bun run derive:model-facts` writes
`src/model-capabilities.generated.ts`; `bun run check:model-facts` proves the
committed copy is what the pinned provider facts derive; `test/model-facts.test.ts`
pins the table below and `test/catalog-parity.test.ts` pins the record against
the recorded snapshot, so a provider change fails mechanically here first:

| Model | Context window | Tool harness | Cache posture | Phases per context |
|---|---|---|---|---|
| **glm5.4** | 1M | OpenAI `tools` | discounted | 4 |
| **glm5.3** | 1M | OpenAI `tools` | discounted | 4 |
| **glm5.3-flash** | 1M | OpenAI `tools` | discounted | 4 |
| **deepseek-v4-flash** | 1M | OpenAI `tools` | discounted | 4 |
| **mimo-v2.6-flash** | 1M | OpenAI `tools` | discounted | 4 |
| **kimi-k3.1-pro** | 1M | OpenAI `tools` | discounted | 4 |
| **claude-opus-5-5** | 1M | OpenAI `tools` | flat | 4 |
| **claude-sonnet-5-5** | 1M | OpenAI `tools` | flat | 4 |
| **claude-haiku-5-5** | 1M | OpenAI `tools` | flat | 4 |
| **qwen3.8-max** | 1M | OpenAI `tools` | discounted | 4 |
| **deepseek-v4-pro** | 1M | OpenAI `tools` | discounted | 4 |
| **hy4** | 1M | OpenAI `tools` | discounted | 4 |
| **hy4-flash** | 1M | OpenAI `tools` | discounted | 4 |
| **qwen4-max** | 1M | OpenAI `tools` | discounted | 4 |
| **qwen4-35b-a3b** | 262K | OpenAI `tools` | not measured | 2 |
| **qwen3.8-flash** | 1M | XML | discounted | 1 |
| **qwen3.6** | 262K | XML | not measured | 1 |
| **gemma4** | 262K | XML | not measured | 1 |

- **Tool harness** is the provider's `toolCalling` fact: `openai-tools` is the
  OpenAI `tools` harness the executor path drives, XML-only tool calling is fine
  for single-shot text work but not for that harness, and a model whose protocol
  nobody has stated says `unmeasured` — a value, never "probably fine".
- **Cache posture** crosses the provider's `cacheMode` with this package's own
  credit tariff: an automatic cache at a `cached` rate below the `input` rate is
  `discounted`, opt-in or unsupported caching bills the input rate (`flat`), and
  a model that states neither is `unmeasured`. The provider's `cost` pair is
  pinned to zero by NaN's credit pool, which is why the credit comparison uses
  the recorded tariff ([`catalog/`](catalog/nan-catalog-2026-12.jsonc)).
- **Phases per context** applies the preset's declared thresholds to those two
  facts: the executor harness plus a window at or above one million tokens
  reaches four, the smaller window reaches two, and a model without the harness
  batches nothing. The thresholds are **policy**, owned by
  `src/phase-batching.ts` — they are not provider data and never enter the
  generated file.
- **Every cell carries its provenance.** The generated file opens with the
  upstream source, author, the exact provider version those facts were first
  read from, and the license; each cell names the provider's own source id for
  the fact it came from — or a **local measured id** when this repository
  measured the cell itself (the flat `cache_posture` of a route whose opt-in
  cache never engages), resolved against the artifact's own `measured_sources`
  table. Regenerating at a newer provider release that moved no
  recorded cell rewrites nothing and keeps that pin, so an immaterial catalog
  change lights no package — only a cell that moved does.

**The policy.** A unit is eligible when its risk tier is `passive` or
`standard`, its size tier is `prose` or `small`, and it carries no Relay leg.
On an eligible unit the recommendation is the smallest of the model's ceiling
and the phases that remain; everything else answers one phase per turn, and says
which fact decided it — an unknown model, a `high` tier, a `large` unit, a Relay
leg, an XML-only or undocumented harness, an unmeasured cache, a `flat` one (a
cached read billed at the input rate saves nothing), or a single remaining
phase. **Every one of those is a fail-closed answer**: no fact, no batching.

```jsonc
// the `pi-agentic-workflow` config — the switch, OFF until you say otherwise
{ "phaseBatching": { "enabled": true } }
```

```sh
# what a whole unit would do on this session's model
/nan-phase-batching --risk-tier standard --size-tier small --phases 4
```

The command prints the typed document (`phase-batching@1`, owned by
`@gtrabanco/agentic-workflow-schema`) and nothing beside it — the decision, the
phase count, the reason, the record it read, and the eligibility it was given.
`--relay` marks a Relay leg in the flow, `--model provider/modelId` asks about a
model other than the session's, and a missing or out-of-vocabulary flag is
refused with the supported syntax instead of guessed.

**The gates do not move.** One phase is still one commit, the diff guard still
runs per phase, and the evidence rows are the same rows: batching changes who
runs where, never which gates run. The key also stays **off by default until the
tier-cost corpus (#631) shows, over at least three real units per tier, a
measured saving at equal first-review PASS parity** — the trigger is recorded in
`docs/workflow/CONFIG.md` beside the key, and flipping the default without that
evidence is the change the trigger forbids.

## The doc-index embedding profile

The agentic workflow's retrieval index embeds your project's markdown so a query
can rank semantically as well as by keyword. It reads one block for that — the
`provider` block of the committed `.agentic-workflow/index.json` — and nobody
wants to hand-derive it, so this package ships it.

**It applies by default.** With this package installed and `NAN_API_KEY` present,
loading the session resolves the profile below for the doc index with no
ceremony: no `/agentic-workflow-settings` visit, no `/aw-index` run, no
hand-written `index.json`. The three `AGENTIC_WORKFLOW_DOC_EMBEDDINGS_*`
variables every runner child inherits are exported from the profile, so
`doc --sync` and `doc --query` — and the `doc_search` tool — resolve the provider
env-only. Nothing is written, and the committed file stays byte-identical.

Three things withhold it, and all three are silent because each one is a
supported state rather than a fault:

- **A provider block you wrote**, whole or partial, in
  `.agentic-workflow/index.json`. Yours is the instruction; the default never
  merges into it, and a block written mid-session wins for the rest of it.
- **No `NAN_API_KEY`**, or an empty one. Nothing changes and the index stays
  keyword-only.
- **Your own export of the `AGENTIC_WORKFLOW_DOC_EMBEDDINGS_*` variables**, which
  says you already chose a provider. A trio this package exported itself is
  recognised and withdrawn before the next decision, so it never masquerades as
  your choice.

To pin a value — a conservative pace, another `baseUrl` — write it. The settings
console is still the route that writes a block for you:
`/agentic-workflow-settings` → **`Doc index embedding profile`** shows the block,
per key, with where each value came from (the preset, you, or the engine's
default), and writes it after you say yes:

```jsonc
{
  "version": 1,
  "provider": {
    "baseUrl": "https://api.nan.builders/v1",
    "model": "qwen3-embedding",
    "envVar": "NAN_API_KEY",
    "chunk_limit": 6000,
    "pacing": { "batchSize": 6, "requestsPerMinute": 60 }
  }
}
```

| Value | Where it comes from |
|---|---|
| `baseUrl` | the catalog's `base_url` |
| `model` | **qwen3-embedding** — the catalog's embedding entry: `cost: 0`, 4,096 dimensions, `max_input` 32,768 tokens |
| `envVar` | **NAN_API_KEY** — the variable the same key your chat traffic uses is read from |
| `chunk_limit` | 6,000 characters, measured on this project's ~10.9K-chunk corpus (fix #540) |
| `pacing.batchSize` | 6 texts per request, measured with the same corpus |
| `pacing.requestsPerMinute` | the catalog's per-key request cap: 60 |

One request therefore carries at most 6 × 6,000 = 36,000 characters ≈ 9,000
tokens — a third of the model's 32,768-token input window, so even dense prose
cannot outgrow it. Embeddings bill no credits (`cost: 0`), which is why the pace
is not a spending decision. `maxAttempts` and the retry delays are left to the
engine's defaults on purpose: no NaN document defines them.

**The 60 rpm cap is per API key, and it is shared with your chat traffic.** This
is the one caveat worth reading: Open WebUI, another agent, a script — anything
using the same key spends from the same 60 requests per minute, and a paced
backfill at 60 rpm will collide with a busy chat session (the index retries the
throttled request, but it makes no progress while your chats saturate the key).
The shipped value matches the documented cap and this project's own backfill ran
under it; when you share the key with other tools, ship a conservative pace
instead by writing the value you want — any value you write always wins:

```jsonc
{ "provider": { "pacing": { "requestsPerMinute": 30 } } }
```

**Precedence is per key.** Materializing the profile fills only the keys your
`index.json` leaves absent; a value you (or your team) already wrote is never
rewritten, `pacing` included knob by knob. Re-applying is safe and idempotent,
and taking a later preset change for a key you already have means deleting that
key and applying again. Nothing is written at extension load, on a query, or by
a sync: your committed config changes only when you answer yes.

## The embed transport donation (issue #953)

The doc index's write path resolves what turns texts into vectors through an
explicit hole — `AGENTIC_WORKFLOW_DOC_EMBEDDINGS_TRANSPORT`, an env-named
module — and this package fills it with a `nanEmbedRaw`-backed transport
(section [The doc-index embedding profile](#the-doc-index-embedding-profile)
above describes the profile block this rides beside). Loading the extension
sets that variable to this package's compiled transport module, so the runner
child the host spawns inherits it; an explicit value you set yourself is never
overwritten, and nothing is written into your project.

The transport delegates the POST to the provider's `nanEmbedRaw` (endpoint,
model and key stay the provider's own env-only `NAN_API_KEY`), applies the
crate's resolved `fetchTimeoutMs` as its request bound, and throws the
machine-readable error shape the crate's retry ladder branches on. Batch,
pacing, backoff and the store stay in the crate — the transport only turns
texts into vectors or throws.

## The rerank profile

NaN's rerank model is what a retrieval funnel uses to reorder its candidates,
and this package registers the profile a consumer needs to address it (issue
#941) — the donor [#911](https://github.com/gtrabanco/agentic-workflow/issues/911)'s
crate-side query-funnel seam reads. It rides the same provider-preset
registration as the embedding profile above, so installing this package makes it
available; nothing is written to your project and nothing calls the API.

```jsonc
{
  "model": "rerank",
  "path": "/rerank",
  "top_n": 20,
  "pool": 100,
  "pacing": { "requestsPerMinute": 1000 }
}
```

| Value | Where it comes from |
|---|---|
| `model` | the catalog's rerank entry: **rerank** (Qwen3-Reranker-8B, `cost: 0` — reranking bills no credits) |
| `path` | the same entry's published endpoint, relative to the base URL that already ends in `/v1` |
| `top_n` | 20 rows per query — a page of the funnel's results |
| `pool` | 100 candidate documents per query — the provider publishes no per-request ceiling, so this is a choice, kept small enough that one query's prompt stays short |
| `pacing.requestsPerMinute` | the catalog's `rerank_rpm`: 1000, never above it |

`top_n` never exceeds `pool`, and the seam refuses a profile where it would
before the preset loads. The cap and the pool are **declared** here; the runtime
that enforces them belongs to the consumer, not to this package. The profile
carries no endpoint or key of its own: the rerank call rides the same
`NAN_API_KEY` and base URL your chat traffic already resolves.

## Data residency — what runs where

**Not every model in the tables above processes under the same legal
roof.** The chat models split in two, and the split is the one marked in the
catalog:

- **Runs on the EU cluster.** `glm5.3`, `glm5.3-flash`, `glm5.4`,
  `deepseek-v4-flash`, `qwen3.8-flash`, `qwen3.6` and `gemma4` are served
  from the operator's own
  infrastructure — Helmcode S.L., Spain (platform policy supervised by the
  Spanish DPA, the AEPD), all of them ZDR: prompts and completions are not
  stored. `qwen4-35b-a3b` also belongs here by owner decision (2026-12-07):
  the no-counter models are grouped on the provider's own infrastructure, and
  the owner declared its EU placement.
- **External provider — do not assume EU processing.** `mimo-v2.6-flash`,
  `kimi-k3.1-pro`, `qwen3.8-max`, `qwen4-max`, `deepseek-v4-pro`, `hy4`,
  `hy4-flash`, `claude-haiku-5-5`, `claude-sonnet-5-5` and
  `claude-opus-5-5` are served by third-party providers. The catalog documents
  zero data retention for them, but it does not name the third parties or say
  where their GPUs sit. If EU processing is crucial for you (a regulatory duty,
  a data-processing agreement, a sector rule), treat these ten as **not
  EU-compliant until you verify the serving route yourself** — and therefore as
  rungs to strip out of the ladders. That is the one place where `max` and
  `quality` need a second look: their judgment rows stay EU-safe (`glm5.4`,
  `kimi-k3.1-pro` — the Moonshot entry is in the external list),
  while `max`'s executor head (`kimi-k3.1-pro`) and its opus rungs are not.

The preset ships no separate EU profiles — the flexible way to get them is the
mechanism that already exists: **a user-defined profile shadowing a preset
chain name wins over the preset entirely**. Paste the blocks below into your
`pi-agentic-workflow` config and every posture stays EU-only, whatever
`presetProfile` selects. Keep `tierRouting` exactly as you had it; it keeps routing the rest of the
chain (the `default` profile and anything not shadowed).

```json
{
  "profiles": {
    "nan:quality": {
      "default": { "model": ["nan/glm5.3", "nan/deepseek-v4-flash"], "thinking": "minimal" },
      "commands": {
        "audit-pr": { "model": ["nan/glm5.3", "nan/deepseek-v4-flash"], "thinking": "high" },
        "product-audit": { "model": ["nan/glm5.3", "nan/deepseek-v4-flash"], "thinking": "high" },
        "unit-lane": { "model": ["nan/glm5.3"], "thinking": "high" },
        "review-change": { "model": ["nan/glm5.3-flash", "nan/glm5.3", "nan/deepseek-v4-flash"], "thinking": "high" },
        "triage-issue": { "model": ["nan/glm5.3-flash", "nan/glm5.3", "nan/deepseek-v4-flash"], "thinking": "minimal" },
        "init-workspace": { "model": ["nan/glm5.3-flash", "nan/glm5.3", "nan/deepseek-v4-flash"], "thinking": "high" },
        "advance": { "model": ["nan/glm5.3-flash", "nan/glm5.3", "nan/deepseek-v4-flash"], "thinking": "minimal" },
        "execute-phase": { "model": ["nan/glm5.3", "nan/deepseek-v4-flash"], "thinking": "medium" },
        "fold-findings": { "model": ["nan/glm5.3", "nan/deepseek-v4-flash"], "thinking": "high" },
        "discover-repository-state": { "model": ["nan/qwen4-35b-a3b", "nan/qwen3.6", "nan/gemma4"], "thinking": "off" },
        "resolve-repository-state": { "model": ["nan/qwen4-35b-a3b", "nan/qwen3.6", "nan/gemma4"], "thinking": "off" },
        "audit-docs": { "model": ["nan/qwen4-35b-a3b", "nan/qwen3.6", "nan/gemma4"], "thinking": "off" },
        "log-session": { "model": ["nan/qwen4-35b-a3b", "nan/qwen3.6", "nan/gemma4"], "thinking": "off" },
        "workflow-status": { "model": ["nan/qwen4-35b-a3b", "nan/qwen3.6", "nan/gemma4"], "thinking": "off" }
      }
    },
    "nan:balanced": {
      "default": { "model": ["nan/deepseek-v4-flash", "nan/glm5.3-flash"], "thinking": "minimal" },
      "commands": {
        "audit-pr": { "model": ["nan/glm5.3-flash"], "thinking": "high" },
        "product-audit": { "model": ["nan/glm5.3-flash"], "thinking": "high" },
        "unit-lane": { "model": ["nan/glm5.3-flash"], "thinking": "high" },
        "review-change": { "model": ["nan/glm5.3-flash", "nan/deepseek-v4-flash"], "thinking": "high" },
        "triage-issue": { "model": ["nan/glm5.3-flash", "nan/deepseek-v4-flash"], "thinking": "minimal" },
        "init-workspace": { "model": ["nan/glm5.3-flash", "nan/deepseek-v4-flash"], "thinking": "medium" },
        "advance": { "model": ["nan/glm5.3-flash", "nan/deepseek-v4-flash"], "thinking": "minimal" },
        "execute-phase": { "model": ["nan/deepseek-v4-flash", "nan/glm5.3-flash"], "thinking": "medium" },
        "fold-findings": { "model": ["nan/deepseek-v4-flash", "nan/glm5.3-flash"], "thinking": "high" },
        "discover-repository-state": { "model": ["nan/qwen4-35b-a3b", "nan/qwen3.6", "nan/gemma4"], "thinking": "off" },
        "resolve-repository-state": { "model": ["nan/qwen4-35b-a3b", "nan/qwen3.6", "nan/gemma4"], "thinking": "off" },
        "audit-docs": { "model": ["nan/qwen4-35b-a3b", "nan/qwen3.6", "nan/gemma4"], "thinking": "off" },
        "log-session": { "model": ["nan/qwen4-35b-a3b", "nan/qwen3.6", "nan/gemma4"], "thinking": "off" },
        "workflow-status": { "model": ["nan/qwen4-35b-a3b", "nan/qwen3.6", "nan/gemma4"], "thinking": "off" }
      }
    },
    "nan:economy": {
      "default": { "model": ["nan/deepseek-v4-flash", "nan/glm5.3-flash", "nan/qwen4-35b-a3b"], "thinking": "minimal" },
      "commands": {
        "audit-pr": { "model": ["nan/glm5.3-flash", "nan/deepseek-v4-flash"], "thinking": "high" },
        "product-audit": { "model": ["nan/glm5.3-flash", "nan/deepseek-v4-flash"], "thinking": "high" },
        "unit-lane": { "model": ["nan/glm5.3-flash"], "thinking": "high" },
        "review-change": { "model": ["nan/glm5.3-flash", "nan/deepseek-v4-flash", "nan/qwen4-35b-a3b"], "thinking": "high" },
        "triage-issue": { "model": ["nan/glm5.3-flash", "nan/deepseek-v4-flash", "nan/qwen4-35b-a3b"], "thinking": "minimal" },
        "init-workspace": { "model": ["nan/glm5.3-flash", "nan/deepseek-v4-flash", "nan/qwen4-35b-a3b"], "thinking": "medium" },
        "advance": { "model": ["nan/glm5.3-flash", "nan/deepseek-v4-flash", "nan/qwen4-35b-a3b"], "thinking": "minimal" },
        "execute-phase": { "model": ["nan/deepseek-v4-flash", "nan/glm5.3-flash", "nan/qwen4-35b-a3b"], "thinking": "medium" },
        "fold-findings": { "model": ["nan/deepseek-v4-flash", "nan/glm5.3-flash", "nan/qwen4-35b-a3b"], "thinking": "high" },
        "discover-repository-state": { "model": ["nan/qwen4-35b-a3b", "nan/qwen3.6", "nan/gemma4"], "thinking": "off" },
        "resolve-repository-state": { "model": ["nan/qwen4-35b-a3b", "nan/qwen3.6", "nan/gemma4"], "thinking": "off" },
        "audit-docs": { "model": ["nan/qwen4-35b-a3b", "nan/qwen3.6", "nan/gemma4"], "thinking": "off" },
        "log-session": { "model": ["nan/qwen4-35b-a3b", "nan/qwen3.6", "nan/gemma4"], "thinking": "off" },
        "workflow-status": { "model": ["nan/qwen4-35b-a3b", "nan/qwen3.6", "nan/gemma4"], "thinking": "off" }
      }
    },
    "nan:no-credits-continue-working": {
      "default": { "model": ["nan/qwen4-35b-a3b", "nan/qwen3.6", "nan/gemma4"], "thinking": "off" },
      "commands": {
        "audit-pr": { "model": ["nan/qwen4-35b-a3b", "nan/qwen3.6", "nan/gemma4"], "thinking": "high" },
        "product-audit": { "model": ["nan/qwen4-35b-a3b", "nan/qwen3.6", "nan/gemma4"], "thinking": "high" },
        "unit-lane": { "model": ["nan/qwen4-35b-a3b", "nan/qwen3.6", "nan/gemma4"], "thinking": "high" },
        "review-change": { "model": ["nan/qwen4-35b-a3b", "nan/qwen3.6", "nan/gemma4"], "thinking": "high" },
        "triage-issue": { "model": ["nan/qwen4-35b-a3b", "nan/qwen3.6", "nan/gemma4"], "thinking": "off" },
        "init-workspace": { "model": ["nan/qwen4-35b-a3b", "nan/qwen3.6", "nan/gemma4"], "thinking": "medium" },
        "advance": { "model": ["nan/qwen4-35b-a3b", "nan/qwen3.6", "nan/gemma4"], "thinking": "off" },
        "execute-phase": { "model": ["nan/qwen4-35b-a3b", "nan/qwen3.6", "nan/gemma4"], "thinking": "medium" },
        "fold-findings": { "model": ["nan/qwen4-35b-a3b", "nan/qwen3.6", "nan/gemma4"], "thinking": "high" },
        "discover-repository-state": { "model": ["nan/qwen4-35b-a3b", "nan/qwen3.6", "nan/gemma4"], "thinking": "off" },
        "resolve-repository-state": { "model": ["nan/qwen4-35b-a3b", "nan/qwen3.6", "nan/gemma4"], "thinking": "off" },
        "audit-docs": { "model": ["nan/qwen4-35b-a3b", "nan/qwen3.6", "nan/gemma4"], "thinking": "off" },
        "log-session": { "model": ["nan/qwen4-35b-a3b", "nan/qwen3.6", "nan/gemma4"], "thinking": "off" },
        "workflow-status": { "model": ["nan/qwen4-35b-a3b", "nan/qwen3.6", "nan/gemma4"], "thinking": "off" }
      }
    }
  }
}
```

The blocks above are deliberately **complete**: a user-defined profile
replaces the preset's derivation wholesale — including tier routing, which no
longer applies to a shadowed chain name — so every command is spelled out,
with the mechanical rows pinned to the zero-credit EU chain by hand. Three
boundaries to know:

- **Spawned review passes are separate.** The per-pass model declarations
  (`passes` in the config, issue #201) route `review-change`'s spawned passes
  independently of the command ladder — if you pin EU routes for commands,
  pin the passes you actually use the same way.
- **Spawned task classes are not user-overridable today.** A low-stakes class
  (`summarization`, `triage`, `mechanical-logging`, `catalog-step`,
  `conduction`) already resolves to the zero-credit EU chain under tier routing
  — EU-safe on every posture. A strength-sensitive class (`review-axis`,
  `audit-verdict`, `planning`) resolves the row of the command its class names
  — `review-change`, `audit-pr`, `unit-lane` respectively — not a posture-wide
  fallback, and those rows still carry rungs outside the zero-credit EU chain
  on every posture that spends (for example `mimo-v2.6-flash` on `nan:balanced`'s
  `audit-verdict` and `planning` rows) — so spawned review and planning are
  not EU-only there. That route is not reachable by either knob above. If
  EU-only spawned planning matters for you, it is a real gap: say so and it
  becomes a unit.
- **ZDR is not residency.** The fourteen ZDR-tagged models document zero data
  retention, which bounds what is kept — it says nothing about where the GPUs
  processing your prompts sit. The two claims live in different sections of
  the catalog on purpose.

## The preferred ladders

The five postures side by side, per task class. Rungs are ordered: the router
probes down the chain and the first usable rung serves the command; profiles
differ in how eagerly they spend credits and in how far a judgment rung is
allowed to stretch.

| Task | Skills | Thinking | nan:max | nan:quality | nan:balanced (default) | nan:economy | nan:no-credits |
|---|---|---|---|---|---|---|---|
| **Merge gate** | `audit-pr` | high | 1. **kimi-k3.1-pro** → 2. **glm5.4** → 3. **claude-opus-5-5** → 4. **qwen4-35b-a3b** | 1. **glm5.4** → 2. **kimi-k3.1-pro** → 3. **qwen4-35b-a3b** | 1. **glm5.3-flash** → 2. **mimo-v2.6-flash** → 3. **qwen4-35b-a3b** | 1. **glm5.3-flash** → 2. **mimo-v2.6-flash** → 3. **deepseek-v4-flash** → 4. **qwen4-35b-a3b** | 1. **qwen4-35b-a3b** → 2. **qwen3.6** → 3. **gemma4** |
| **Product audit** | `product-audit` | high | 1. **kimi-k3.1-pro** → 2. **glm5.4** → 3. **claude-opus-5-5** → 4. **qwen4-35b-a3b** | 1. **glm5.4** → 2. **kimi-k3.1-pro** → 3. **qwen4-35b-a3b** | 1. **glm5.3-flash** → 2. **mimo-v2.6-flash** → 3. **qwen4-35b-a3b** | 1. **glm5.3-flash** → 2. **mimo-v2.6-flash** → 3. **deepseek-v4-flash** → 4. **qwen4-35b-a3b** | 1. **qwen4-35b-a3b** → 2. **qwen3.6** → 3. **gemma4** |
| **Product definition** | `unit-lane` | high | 1. **glm5.4** → 2. **kimi-k3.1-pro** → 3. **qwen4-35b-a3b** | 1. **glm5.4** → 2. **kimi-k3.1-pro** → 3. **qwen4-35b-a3b** | 1. **glm5.3-flash** → 2. **mimo-v2.6-flash** → 3. **qwen4-35b-a3b** | 1. **glm5.3-flash** → 2. **mimo-v2.6-flash** → 3. **qwen4-35b-a3b** | 1. **qwen4-35b-a3b** → 2. **qwen3.6** → 3. **gemma4** |
| **Review pass** | `review-change` | high | 1. **kimi-k3.1-pro** → 2. **glm5.4** → 3. **claude-opus-5-5** → 4. **qwen4-35b-a3b** | 1. **glm5.4** → 2. **kimi-k3.1-pro** → 3. **qwen4-35b-a3b** | 1. **glm5.3-flash** → 2. **deepseek-v4-flash** → 3. **qwen4-35b-a3b** | 1. **glm5.3-flash** → 2. **deepseek-v4-flash** → 3. **mimo-v2.6-flash** → 4. **qwen4-35b-a3b** | 1. **qwen4-35b-a3b** → 2. **qwen3.6** → 3. **gemma4** |
| **Setup** | `init-workspace` | medium (high in max/quality) | 1. **glm5.4** → 2. **glm5.3-flash** → 3. **kimi-k3.1-pro** → 4. **qwen4-35b-a3b** | 1. **glm5.3-flash** → 2. **glm5.4** → 3. **qwen4-35b-a3b** | 1. **glm5.3-flash** → 2. **deepseek-v4-flash** → 3. **qwen4-35b-a3b** | 1. **glm5.3-flash** → 2. **deepseek-v4-flash** → 3. **mimo-v2.6-flash** → 4. **qwen4-35b-a3b** | 1. **qwen4-35b-a3b** → 2. **qwen3.6** → 3. **gemma4** |
| **Execution** | `execute-phase` | medium (high in max) | 1. **kimi-k3.1-pro** → 2. **glm5.4** → 3. **claude-opus-5-5** → 4. **qwen4-35b-a3b** | 1. **deepseek-v4-flash** → 2. **kimi-k3.1-pro** → 3. **glm5.4** → 4. **qwen4-35b-a3b** | 1. **deepseek-v4-flash** → 2. **hy4-flash** → 3. **glm5.3-flash** → 4. **qwen4-35b-a3b** | 1. **deepseek-v4-flash** → 2. **glm5.3-flash** → 3. **mimo-v2.6-flash** → 4. **qwen4-35b-a3b** | 1. **qwen4-35b-a3b** → 2. **qwen3.6** → 3. **gemma4** |
| **Fold** | `fold-findings` | medium | 1. **kimi-k3.1-pro** → 2. **glm5.4** → 3. **claude-opus-5-5** → 4. **qwen4-35b-a3b** | 1. **deepseek-v4-flash** → 2. **kimi-k3.1-pro** → 3. **glm5.4** → 4. **qwen4-35b-a3b** | 1. **deepseek-v4-flash** → 2. **hy4-flash** → 3. **glm5.3-flash** → 4. **qwen4-35b-a3b** | 1. **deepseek-v4-flash** → 2. **glm5.3-flash** → 3. **mimo-v2.6-flash** → 4. **qwen4-35b-a3b** | 1. **qwen4-35b-a3b** → 2. **qwen3.6** → 3. **gemma4** |
| **Triage** | `triage-issue` | off | 1. **qwen4-35b-a3b** | 1. **qwen4-35b-a3b** | 1. **qwen4-35b-a3b** | 1. **qwen4-35b-a3b** | 1. **qwen4-35b-a3b** |
| **Parallelism** | `batch-scheduler` | off | 1. **qwen4-35b-a3b** | 1. **qwen4-35b-a3b** | 1. **qwen4-35b-a3b** | 1. **qwen4-35b-a3b** | 1. **qwen4-35b-a3b** |
| **Mechanical** | `audit-docs`, `log-session`, `workflow-status`, `discover-repository-state`, `resolve-repository-state` | off | 1. **qwen4-35b-a3b** → 2. **qwen3.6** → 3. **gemma4** | 1. **qwen4-35b-a3b** → 2. **qwen3.6** → 3. **gemma4** | 1. **qwen4-35b-a3b** → 2. **qwen3.6** → 3. **gemma4** | 1. **qwen4-35b-a3b** → 2. **qwen3.6** → 3. **gemma4** | 1. **qwen4-35b-a3b** → 2. **qwen3.6** → 3. **gemma4** |
| **Unclassified** | `/advance`, spawned low-stakes tasks, anything unrouted | off | 1. **qwen4-35b-a3b** | 1. **qwen4-35b-a3b** | 1. **qwen4-35b-a3b** | 1. **qwen4-35b-a3b** | 1. **qwen4-35b-a3b** |

Three rules bound the table, and `test/tier-routing.test.ts` pins each one:

1. **Every chain ends on a no-counter model.** An alternative rung that is
   itself paid offers nothing once the pool is empty — it `402`s with the rest —
   so the last rung is always free. That is also why `deepseek-v4-pro` is gone
   from every ladder: it was only ever an escalation rung, and a chain is a
   fallback order, not an escalation one.
2. **Thinking is declared, never inherited.** Every route names a level its
   whole chain supports — `medium` for judgment and repair, `medium` for
   implementation and setup, `off` for lookups (2026-12-16: `high` clamped to
   `medium` — the reasoning spend hit the provider's per-minute limits with a
   single session; rows already below `high` are untouched) — so a rung never
   silently keeps
   the session's level. `glm5.4` only publishes `low`/`high`/`max`, which is
   why it never appears on a `medium` row.
3. **The reviewer never shares the executor's family, and the planner never the
   implementer's** (the lane's cross-family elicitation rule and the review
   pack's adversarial routing). Each posture pairs them by construction:
   `max` executes on `kimi-k3.1-pro` (Moonshot) and plans and reviews on GLM
   (opus is the *last* rung of a review chain, reachable only when the author
   was not Anthropic); `quality` executes on DeepSeek and plans/reviews on GLM;
   `nan:balanced` and `nan:economy` execute on DeepSeek and plan and review on the GLM
   flash — a **declared exception**: `same-family: review kept glm5.3-flash —
   cross-family candidates are weaker-than-executor; weaker-review rejected at
   the default posture`, because the only cross-family alternatives are
   measured or claimed weaker than the executor (haiku below the 1214 snapshot
   on TB/SWE-w; mimo unsmoked) and the preset's review rule ("never weaker than
   the writer") outranks family decorrelation at the default posture;
   `no-credits` is one family by necessity and says so.

**Why these picks** (independent evidence first, vendor claims flagged):

- `glm5.3-flash` is the fleet's best credit-per-quality workhorse with
  independent verification: it matches `glm5.3` on Terminal-Bench 2.1 (84.3 vs
  84-ish) and on real-world agentic work (GDPval-AA Elo within the margin of
  error), at roughly a tenth of the cost per task. The owner records it as the
  better **planner**, which is why the planning rows lead with it even though
  the measured blend is the higher one (1.97 vs 0.79 blended cr/1M at an 81.4%
  cache hit in our December traffic); MIT-licensed, NaN-hosted GPUs. The
  2026-12-15 fixture then measured it on both legs — the best audit of the
  experiment and the full lane in 195 messages with the economy rule (287
  without) — which is why it leads every `nan:balanced`/`nan:economy` reviewer and
  planner row, economy's merge gate included.
- `deepseek-v4-flash` is the measured **implementer**: 0.79 blended cr/1M at a
  96.4% cache hit over 891 December requests, against `glm5.3-flash`'s 1.97 at
  81.4% over 906 — 2.5× cheaper past the vendor-typical gap, because the
  executor's front-of-rung cache benefit is where unit-doc re-reads and relay
  legs live. The 1214 snapshot behind the same id (portal title: `DeepSeek
  V4-Flash (4.1-1214 version)`) then passed the 2026-12-15 executor fixture
  fully — halt respected, no self-authorization, 39 messages, cache engaged —
  which is why it heads `nan:balanced`, `nan:economy` and `nan:quality`'s execution rows.
- `kimi-k3.1-pro` posts the strongest *independently measured* agentic coding
  numbers in the fleet (67% Terminal-Bench 4.0 per Artificial Analysis;
  GDPval-AA 1,846 Elo, third overall) — which is why it heads `max`'s execution
  rows (at ~1,020 credits a unit it is the best agentic model this plan can
  carry session after session; 500 credits/1M output, plus a cache-write fee at
  100 credits per 1M) and is `quality`'s escape execution rung behind the
  measured deepseek-1214.
- **Two of the seven December models earned rungs; five did not, and the table
  above says why per model; `glm5.3` lost its rungs in the same re-cut.**
  `glm5.4` takes the planner and judgment rows in `quality`/`max` on **price
  evidence** (the portal's December typical 7.2 cr against `glm5.3`'s 11.5) —
  its capability claims remain vendor-reported, so the promotion is marked
  price-led, and it awaits the next fixture run. `claude-opus-5-5` keeps its
  review-row rungs and is `max`'s third execution rung — demoted off the head
  after the measured-live kill (2.91M input tokens, 0 cache hits, 402 at 22
  messages against a user budget). The Claude trio's opt-in cache never engages
  on this route, so their cheap cached rates are unreachable and their input
  rates are what actually bills; and the GPT trio's tool protocols do not fit
  the executor path — `gpt-6-astra` was disqualified on sight, `gpt-6.1-sol` on
  the same ground (`/v1/responses`-only tools), and `gpt-6.1-terra` on the
  reasoning/tools trade. None of that is a verdict about the models' quality: it
  is what they cost and what they can drive here, today. `claude-haiku-5-5`
  stays catalog-only on capacity **and** cost — it sits below deepseek-1214 on
  TB/SWE-w, and its measured-live audit run read `cacheRead: 0` on 2.71M input
  tokens.
- `glm5.4` is `glm5.3`'s successor: 70 / 13 / 220 against 49 / 9.1 / 154, and
  the portal's December table re-quoted its typical to **7.2 cr** (below
  `glm5.3`'s 11.5). The promotion to `quality`/`max`'s planning and judgment
  rows is therefore **price-led only**; the release carries no independent
  benchmark score and no fixture datapoint yet, so its capability row stays
  vendor/self-reported until the next fixture run.
- `glm5.3` **loses every rung** in the 2026-12-15 re-cut: dominated on both
  price (11.5 typical against its successor's 7.2) and capability claims, while
  `glm5.3-flash` covers the fast-tier slots at a tenth of the rate. It remains a
  billed fleet member (`premium plan required`, 400M/4h rolling, catalog-only)
  with its capability-record row, and takes no ladder rung.
- `deepseek-v4-pro`'s vendor claims are the least independently replicated of
  the large tier: NIST measured 74.0 on SWE-bench Verified against the
  claimed 80.6, an independent Terminal-Bench run scored 54.68 against the
  claimed 87.9, and its Artificial Analysis Intelligence Index sits one point
  above `deepseek-v4-flash`. Since feature #942 it takes **no rung at all**: a
  chain is a fallback order, not an escalation one, and a more expensive paid
  alternative only 402s with the pool it was meant to escape.
- `mimo-v2.6-flash` is the cheapest model in real blended use (0.6 typical,
  ~1,666M tokens per 1,000 credits, its reasoning is now fully switchable)
  and a different model family from the executors, which is what makes it
  valuable as the independent reviewer rung — second behind the smoke-validated
  `glm5.3-flash` on `economy`'s merge gate since it was never smoked itself.
  Its caveat: it is served as an
  external provider (not NaN's own GPUs), caps at 5 concurrent requests, and
  independent agent-suite results are mixed where vendor ones are strong.
- `qwen3.8-max`: an elite exam-style reasoner (GPQA 92+) that is *not* a
  top-tier coding agent (DeepSWE 56.6, mid-pack agentic rank). At 20.2
  credits/1M it wins no task class in this workflow, so no ladder routes to
  it; documented here so its absence is a decision, not an oversight.
- `qwen4-35b-a3b` renews the no-counter floor: AA Intelligence Index 25, a
  reported $0.55 per task (~6× below Qwen3.8-27B's $3.53), and already in our
  own traffic (12 requests, 85.1% cache share, zero credits). No same-index
  `qwen3.6` head-to-head was found, so the ladder does not claim one; the
  owner declared it stronger for this workflow's work and the owner-declared
  EU cluster keeps it inside the residency note. It leads every unlimited
  chain.
- `hy4-flash` is the December capacity alternate: cell-identical to
  `deepseek-v4-flash` on the portal's rates table (10.5 / 0.21 / 42 cr per 1M,
  typical 1.1) with no qualitative differentiator found, so its entry is
  availability — a second flash-class route behind an identical-tariff first
  rung — and never a price claim.
- `hy4` is unchanged: the cheapest of the large tier (181M tokens per 1,000
  credits) and the long-document specialist, still vendor-run evidence only
  and a 64K output cap, so it stays a candidate for long-document passes rather
  than a default rung.
- `qwen4-max`: the Qwen 4 flagship and cheaper than Kimi on a balanced blend
  (14.3 vs 19.9 typical), but **no published independent benchmark score**
  existed at capture. It stays a documented fleet member without a ladder
  rung; the first independent score is its re-trigger.
- `qwen3.6` and `gemma4` cost no credits under any plan and never burn out.
  Since feature #942 they are **escape rungs only**: every unfilled slot — the
  unclassified route, the cheap lookup rows, the spawned low-stakes tasks —
  resolves `qwen4-35b-a3b` alone, and the other two close the
  `no-credits-continue-working` chain. `gemma4` is the prose model (unusable for
  coding, owner's call, 2026-12-07); `qwen3.6` is previous generation (the
  provider itself recommends `deepseek-v4-flash` to start from) and never leads
  an implementation row. The lookup rows declare `thinking: off`, so a log line
  pays zero thinking tokens by data rather than by advice.

**`unit-lane` spans two rows — pick by the strongest step its triage returns,**
not by the skill's name. The lane runs its judgment steps (triage, design,
plan, evidence, review, close-out) in one session, so the model must cover the
highest-class step it will reach; execution phases hand off to `execute-phase`
one turn each at the phase's tier. A lane whose triage includes `design` reads
the Product definition row; a lane of triage → plan with no `design` reads
Planning / triage.

**Folding `review-change`/`audit-pr` findings** routes through the standalone
`fold-findings` skill (falling back to `execute-phase`'s embedded fold cycle
where a separate invocation isn't available), and follows the row rule of
thumb: a routine/mechanical finding fixes on the Execution row; a subtle
finding (logic, security, architecture) fixes on the ladder of the review that
found it. The fixing model is never weaker than the one that wrote the
original code — otherwise the fix itself needs re-catching on re-review.

**Adversarial review (`review-change --adversarial N` / `--synthesize`):**
reviewers never weaker than the model that authored the diff, and never the
author's own family. The fleet carries seven families across the five postures
(GLM, DeepSeek, Moonshot, Xiaomi, Qwen, Tencent, Anthropic), so decorrelated reviewer pairs
are a routing decision, not a purchase: e.g. under Balanced, a
`deepseek-v4-flash`-authored change reviews on `mimo-v2.6-flash` +
`glm5.3-flash`; under Quality, add `glm5.3` or `kimi-k3.1-pro` as a third.
Fan-out caps at ≤3–4 concurrent (mimo caps at 5 by itself; an agentic loop
spends one request per tool round-trip, so parallel agents hit 60 rpm
quickly).

## Tier routing (amendment 1, re-cut for the one-pool tariff)

The December billing model changed what "saving" means. Every credit model
now draws from one shared pool, so a flash rung is not free — it is a cheaper
per-token rate on the same balance — and the no-counter models are the only
route that cannot `402`. Feature #942 turned that into a data rule: **every
chain already ends on a no-counter model**, so the tier policy's demotion is
the guarantee that it stays true rather than the only place it holds:

- **Demoted under routing-on (default): `log-session`, `workflow-status`,
  `audit-docs`, `discover-repository-state`, `resolve-repository-state`** — the
  mechanical, one-way passes (the repository-state pair reads evidence and
  writes one contract-shaped ledger a deterministic reader judges) — and the
  cheap rows (`triage-issue`, `batch-scheduler`) are published that way in
  every posture too. They run `nan/qwen4-35b-a3b` alone, the strongest model
  that costs no credits under any plan, with `thinking: off`. Every profile
  publishes the same row, so the opt-out changes nothing for them.
- **Everything else runs its profile's ladder verbatim** — judgment slots
  (`audit-pr`, `product-audit`, `review-change`, `unit-lane`) and executor
  phases included. `nan:balanced` (the default) executes on the measured
  `deepseek-v4-flash` blend and plans on `glm5.3-flash`.
- **Spawned tasks follow the row their class names.** `review-axis` resolves
  the review row, `audit-verdict` the merge gate, `planning` the product
  definition row; every low-stakes class (`summarization`, `triage`,
  `mechanical-logging`, `catalog-step`, `conduction`) — and any unknown
  class — resolves the unclassified route, which is `qwen4-35b-a3b` alone. A
  spawn that needs more says so in the catalog, never by inheriting a posture.
- **Opt-out, two levels.** Global: `"tierRouting": false` (or
  `{"enabled": false}`). Per skill: `{"skills": {"log-session": false}}`. With
  the opt-out applied, the affected routes match the profile's published
  ladder exactly.
- **Tier changes are one-line data edits.** The billing map (`NAN_MODELS`)
  carries the pool facts; when the provider changes a rate or a plan, edit the
  snapshot first, then the map and the ladders beside it.

Example `tierRouting` in the `agentic-workflow` config:

```json
{ "tierRouting": { "enabled": true, "skills": { "audit-docs": false } } }
```

## Relay legs on a preset-only install

A Relay leg does not inherit the conductor's model: the crate resolves the
leg's tier to a concrete reference through the flat `commands.*` map
(`cheap` → `commands.execute-phase`, `strong` → `commands.review-change`) and
refuses, fail-closed, when that route is absent. A project that only installed
this preset has no such entry, so `relay check` answers
`dispatch: unresolved — …the cheap tier's route is not configured` on a
perfectly healthy install.

**`/nan-command-routes` closes that gap with consent.** The command plans the
two routes from the **selected posture's ladder** (nan:balanced by default; an
ordered `presetProfile` uses its first entry), shows the plan, and writes only
after you confirm:

- **It writes the project's config** — the `pi-agentic-workflow` stem in
  `.pi/` (`pi-agentic-workflow.json`, `.jsonc` or `.json5`; a missing file is
  created as `.json5`). The global file is read, never edited.
- **Your values always win, per key.** A `model` or `thinking` you wrote in
  either scope is kept; the command fills only the keys neither scope declares.
  A model you pinned with no thinking level still gains the preset's thinking
  level, and vice versa.
- **Nothing is written without a yes.** A decline, an untrusted project, an
  unparseable config, or a config whose `commands` is not an object each refuse
  and say why; a second run has nothing left to fill. It never runs at
  extension load.
- **The write is JSON.** Comments in a hand-written JSONC file are not
  preserved — the same trade the workflow's own `config set` makes. A backup
  (`<file>.bak-<timestamp>`) is taken before the file is replaced.

```sh
# from a Pi session, with this package installed
/nan-command-routes
```

The result, under the default balanced posture:

```jsonc
{
  "commands": {
    "execute-phase": { "model": ["nan/deepseek-v4-flash", "nan/hy4-flash", "nan/glm5.3-flash", "nan/qwen4-35b-a3b"], "thinking": "medium" },
    "review-change": { "model": ["nan/glm5.3-flash", "nan/deepseek-v4-flash", "nan/qwen4-35b-a3b"], "thinking": "high" }
  }
}
```

Now both legs resolve: the implement leg dispatches on the measured
`deepseek-v4-flash` first rung and the coherence-review leg on
`glm5.3-flash` at thinking high — the posture's own economics, with no credit
spent by default on a leg the ladder demotes. The crate's resolver stays
vendor-blind: it reads the routes you consented to write, and nothing in this
package enters it.

## Sources — where these numbers come from

Every claim on this page traces to one of the surfaces below. Consult the
source, not this README, when a decision matters; the snapshot file
([`catalog/nan-catalog-2026-12.jsonc`](catalog/nan-catalog-2026-12.jsonc))
records what this page was built from and when.

### First-party (the provider)

| Source | Where it lives | What goes here |
|---|---|---|
| Model catalog, capabilities, reasoning matrix, rate limits | [nan.builders/docs/models](https://nan.builders/docs/models) | sizes, contexts, tool-calling format, the reasoning-control table, per-model concurrency/tpm, the rolling-4h window |
| Exported model facts (the capability record's source) | `@gtrabanco/pi-nan-provider@1.10.2`'s `NAN_MODEL_FACTS` ([gtrabanco/pi-nan-provider](https://github.com/gtrabanco/pi-nan-provider)), fetched 2026-12-15 — the release that first asserted the recorded cells | `contextWindow`, `toolCalling`, `cacheMode` and the reasoning ladder, with a provenance id per cell — and, since 1.10.0, the per-model catalog notes the December rates and long-prompt tiers were read from |
| Current per-model prices | [cloud.nan.builders](https://cloud.nan.builders/r/7GK06FX8) — the signed-in **Credit packs** page's rates table | the credits-per-1M table the snapshot's December numbers were verified against, cell by cell |
| Plans, packs, the pool balance | [cloud.nan.builders](https://cloud.nan.builders/r/7GK06FX8) (member panel) and the provider's [homepage](https://nan.builders/) | one shared pool, the member balance header (14,000 credits), pack pricing; the premium plan's 40,000 is homepage-sourced only |
| Measured traffic (this workflow's own) | December 2026 session transcripts, aggregated per model and priced through the rates above | the cache-hit ratios and blended cr/1M behind the execution order (`deepseek-v4-flash` 0.79 vs `glm5.3-flash` 1.97) |
| Live fixture runs (2026-12-15) | [`docs/research/2026-12-15-model-capability-fixture/`](../../docs/research/2026-12-15-model-capability-fixture/EXPERIMENT.md) — the golden-fixture experiment matrix and its [run log](../../docs/research/2026-12-15-model-capability-fixture/RUN_LOG.md) | the 12 runs behind the re-cut: the 1214 snapshot's executor PASS, `glm5.3-flash`'s best audit, opus's 2.91M input / 0 cache / 402-at-22-msgs kill, haiku's `cacheRead: 0` audit, and the free floor's full compliance |
| Community cost guide (cost-only, by @ntizar) | [nan.builders/es/model-guide](https://nan.builders/es/model-guide) | the blended `typical credits per 1M` figures and the cached/equilibrated/output scenario math |
| Operator identity & privacy | [nan.builders/privacy](https://nan.builders/privacy) | Helmcode S.L. (Spain), the AEPD-supervised policy behind the residency note |

### Independent evaluators (the evidence the picks are grounded on)

| Evaluator | Where it lives | What goes here |
|---|---|---|
| Artificial Analysis | [artificialanalysis.ai](https://artificialanalysis.ai) (per-model pages, e.g. [glm5.3-flash vs glm5.3](https://artificialanalysis.ai/models/comparisons/glm-5-3-flash-vs-glm-5-3), [mimo-v2.6-flash](https://artificialanalysis.ai/models/mimo-v2-6-flash)) | Intelligence Index, Terminal-Bench runs, GDPval-AA Elo, verbosity/speed, per-provider price tables |
| OpenRouter model pages | [openrouter.ai/z-ai/glm-5.3-flash](https://openrouter.ai/z-ai/glm-5.3-flash) | aggregated per-benchmark score tables (AA, Design Arena, Vals AI rows) in one place |
| Vals AI | [vals.ai](https://vals.ai) | the independent Terminal-Bench 2.1 run that put deepseek-v4-pro-0813 at 54.68 against the vendor's 87.9 |
| NIST CAISI replication | [danilchenko.dev/deepseek-v4-pro-review](https://www.danilchenko.dev/posts/deepseek-v4-pro-review) (collects the NIST CAISI evaluation) | the 74.0 vs 80.6 SWE-bench Verified gap behind keeping deepseek-v4-pro out of leading rungs |
| Provider-neutral trackers | [benchlm.ai](https://benchlm.ai), [benchable.ai](https://benchable.ai) | cross-model category tables with evidence-status labels; empty third-party sections are themselves signal |
| Artificial Analysis — December fleet | [artificialanalysis.ai/models](https://artificialanalysis.ai/models) | the Intelligence Index and Terminal-Bench 4.0 figures behind the December verdicts (`claude-sonnet-5-5` AA II 56 · TB 64, `claude-opus-5-5` AA II 58, `kimi-k3.1-pro` TB 67), read against each other so a head price never stands in for capability |

### Vendor-run surfaces (cited only with that label)

| Vendor | Where it lives | What goes here |
|---|---|---|
| DeepSeek | [github.com/deepseek-ai/DeepSeek-V4-Flash-0731](https://huggingface.co/deepseek-ai/DeepSeek-V4-Flash-0731) (model card), [morphllm.com/deepseek-v4](https://www.morphllm.com/deepseek-v4) (annotated) | agentic benchmark tables; the unreplicated harness behind the Pro claims |
| Z.ai | [z.ai/blog/glm-5.3](https://z.ai/blog/glm-5.3) | Terminal-Bench 3.0 / DeepSWE / CyberGym tables for the GLM family |
| Xiaomi | [mimo.mi.com/docs/en-US/news](https://mimo.mi.com/docs/en-US/news), [huggingface.co/XiaomiMiMo/MiMo-V2.6-Flash-RL](https://huggingface.co/XiaomiMiMo/MiMo-V2.6-Flash-RL) | MiMo V2.6 launch tables |
| Tencent | [github.com/Tencent-Hunyuan/Hy4-preview](https://github.com/Tencent-Hunyuan/Hy4-preview) | the Hy4 benchmark appendix (vendor-run; the `hy4` and `hy4-flash` caveats on this page) |
| Qwen | [evolink.ai/blog/qwen3-8-benchmark](https://evolink.ai/blog/qwen3-8-benchmark), [zenmux.ai/blog/qwen38-max-benchmarks-specs-pricing-api](https://zenmux.ai/blog/qwen38-max-benchmarks-specs-pricing-api), [nan.builders/docs/models#qwen4-35b-a3b](https://nan.builders/docs/models#qwen4-35b-a3b) | qwen3.8-max official results and the vendor-vs-independent caveats; the Qwen4 model cards (no independent `qwen4-max` score existed at capture) |
| Anthropic | [morphllm.com — haiku vs sonnet vs opus](https://www.morphllm.com/comparisons/claude-haiku-vs-sonnet-vs-opus), [emergent.sh — sonnet 5.5 benchmarks](https://emergent.sh/learn/claude-sonnet-5-5-benchmarks) | the vendor-side Terminal-Bench 4.0 numbers (`claude-sonnet-5-5` 70.6 against AA's 64; `claude-haiku-5-5` 39.2) and the harness-difference caveat — quoted with the label, never as the reason a rung moves |
| OpenAI (GPT-6 family) | [nan.builders/docs/models](https://nan.builders/docs/models) | the `gpt-6-astra` / `gpt-6.1-sol` / `gpt-6.1-terra` cards as the provider restates them: the tool-protocol restriction and the long-prompt tiers |

### The reading rule

Independently verified beats vendor-reported; vendor-reported beats vibes —
and an empty third-party section is a finding, not a zero. Before pinning any
rung, re-check the current leaderboard: this landscape moves monthly, and the
community-voted cluster changes quarterly (`qwen3.6` unlimited is "for now",
the same as ever).

## models.json — the compatibility channel

This preset routes only through `models.json`, so the file is the first place to
look when a NaN model behaves differently from the same model on another
gateway. Two parts of that file are worth knowing before you reach for a code
change:

- **`$schema` — editor validation.** Add
  `"$schema": "https://pi.dev/schemas/models.schema.json"` at the top of the
  file: the published schema validates and completes every key below, so a typo
  shows up as you type instead of as a 400 at request time.
- **`compat.*` — the sanctioned per-model overrides.** Set them under the
  provider (all its models) or under one model; they exist because gateways
  differ in what they accept, not because the model is broken:

| Key | Type | Set it when |
|---|---|---|
| `supportsMessageThreads` | boolean | A gateway forwards Anthropic message threads, or rejects the `thread` field — on by default only for a base URL on `api.anthropic.com`. |
| `requiresToolsWithToolHistory` | boolean | The endpoint demands `"tools": []` once the conversation has tool calls, even when every tool is disabled (older proxies in front of Anthropic). |
| `promptCacheKeyMode` | `"auto"` \| `"enabled"` \| `"disabled"` | The endpoint needs `prompt_cache_key` sent (compatible proxy) or rejects it. |
| `requiresNonNullAssistantContent` | boolean | The endpoint wants `""` instead of `null` for a replayed assistant message that carried only tool calls. |

```json
{
  "$schema": "https://pi.dev/schemas/models.schema.json",
  "providers": {
    "nan": {
      "compat": { "requiresToolsWithToolHistory": true }
    }
  }
}
```

These keys are Pi's, not this preset's: the full meaning of each one (defaults,
which APIs they touch) is in Pi's own
[models configuration reference](https://pi.dev/docs/latest/models-configuration),
which ships with the installed host as `docs/models-configuration.md`.

**A typo is reported, not swallowed.** Since Pi 1.7.0 a schema error in
`models.json` comes back as a warning in the host's `diagnostics`, so print,
JSON and RPC runs name the offending field —
`Warning: models.json error: Invalid models.json schema: providers.nan.models.0.contextWindow: must be number`
— instead of only the misleading `Model "…" not found` / `No API key found`
a failed lookup produced before that release. A headless run that fails on a
model now tells the two causes apart.

**When a compatibility key is not enough.** A request the gateway rejects at the
protocol level is not a config problem, and the recorded
`max_completion_tokens` workaround — no `token` parameter on the request, the
limit left to the gateway — belongs there: it is a finding against the NaN
provider package (pi-nan-provider issue #34), tracked with that package, and
this preset never emits it. Report it where it lives rather than working around
it in `models.json`.

## Verify your catalog first

Run `GET /v1/models` with your own key and route only to models it actually
returns; the exact set depends on your plan (premium for `glm5.3`) and the
current catalog. The community-voted cluster changes quarterly.

Whisper, Kokoro, Rerank, Qwen3 Embedding and Flux 2 Klein are NaN's hosted
audio/retrieval/image models — this workflow never routes to them. Model
strength above is framed by benchmark evidence with provenance named
(independent where it exists, vendor-run marked as such) — re-check against a
current leaderboard before pinning; this landscape moves fast.
