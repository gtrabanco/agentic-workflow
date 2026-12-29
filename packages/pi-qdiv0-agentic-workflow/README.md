# @gtrabanco/pi-qdiv0-agentic-workflow

> The reader-facing documentation — install guides, journey walkthroughs,
> reference and release notes — lives on the site: [agwo.party](https://agwo.party).
> This README stays development-facing: the package surface and how to work on it.

> The optional QDivZero preset for [`@gtrabanco/pi-agentic-workflow`](../pi-agentic-workflow/) —
> the provider profile, its two cost-posture ladders, and the tier-routing
> policy over the shared AI-Credits pool, in one small independently versioned
> package (issue #1124).

The main pi package ships **provider-neutral**: with only it installed,
`recommendedModels: true` is a documented no-op and every command routes on
your session's model. Installing this companion next to it — with **no config
change** — restores QDivZero-aware routing: the built-in `qdiv0` profiles appear
in the resolution chain, and the ladders below apply.

**Flexible, but opinionated by default.** Every choice on this page is a config
key you can override. With nothing configured, the preset routes everything
through the **`qdiv0:balanced`** posture: the measured DeepSeek flash executor,
the free GLM head as planner and reviewer, with every chain falling back to the
no-counter models. `qdiv0:unlimited` is the zero-credit posture — pure
no-counter chains on every row, for when the AI-Credits pool is empty.

## Install

```sh
# From a Pi session (the main package is a prerequisite):
pi install @gtrabanco/pi-qdiv0-agentic-workflow
# plus the provider that serves the qdiv0 models:
pi install pi-qdiv0-unlimited
```

The package is pure data plus one registration entry: on load it registers the
preset into the main package's provider-preset seam, and donates the Clef 2
decision profile into the #444 decision substrate (shadow-first, nothing
activates without your `QDIV0_API_KEY`).

## Choosing a posture

The preset ships two **named profiles** — two answers to "how much should model
quality cost me?". Select one (or a fallback list) with the generic
`presetProfile` config key, which the main package documents:

```json
{ "presetProfile": "qdiv0:balanced" }
```

**`qdiv0:balanced` is the default posture** (no `presetProfile` selection
resolves it).

An **ordered array** is the interesting one: first entry = most preferred. When
a profile's route is unusable, the next entry is probed — so a list rides down
the catalog as credits run out:

```json
{ "presetProfile": ["qdiv0:balanced", "qdiv0:unlimited"] }
```

- Profile names are `qdiv0:balanced` and `qdiv0:unlimited` — every companion
  profile carries its provider namespace (issue #1124), so append a companion
  without a profile-name collision. The bare chain entry `qdiv0` always resolves
  the preset's default (`qdiv0:balanced`), and each named entry travels as
  `qdiv0.<profile>` in the chain.
- **`qdiv0:balanced` — the owner-directed cut**: the execution rows head the
  measured DeepSeek flash class (`subscription:deepseek/deepseek-v4.1-flash`,
  which bills 0 today and will bill ~27.6 / 110.4 cr per Mtok when the
  promotion lapses — the ladder prices the tariff, not the accident); the
  judgment rows (planner, merge gate, review) head the free GLM head
  (`unlimited:z.ai/glm-5.3-flash`, 0 cr, 1M ctx, cross-family to the executor);
  the cheap lookup rows and the unclassified route head `unlimited:qwen/qwen4-35b-pi`;
  every chain ends on a no-counter model.
- **`qdiv0:unlimited` — the zero-credit chain**: pure no-counter chains on every
  row — `unlimited:qwen/qwen4-35b-pi`, `unlimited:qwen/qwen3.6-35b`,
  `unlimited:qwen/qwen-3.8-27b`. Nothing here can 402.
- Unknown names are skipped; if a selection names nothing the catalog carries,
  the default posture is used — a typo never silently drops QDivZero out of the
  chain.
- **Your own profiles win.** Declare a profile under the same chain name in
  `profiles` (e.g. `"qdiv0:balanced"`) and your definition replaces the
  preset's entirely.
- `tierRouting` still applies (see below): it is the opt-out for the preset's
  tier policy, independent of which posture is selected.

**When the AI-Credits pool is empty** (balance zero after a billing period's
credits are spent), the `qdiv0:unlimited` posture keeps the workflow alive on
the models that never consume credits. The plan bills one shared pool: every
credit rung 402s together once it is drained.

## Plans, credits, and what actually costs money

QDivZero bills **one pool of AI Credits** (`GET /v1/billing/subscriptions/credits`
reports it; the Pro pool is 20,000 cr since the 2026-12-17 refresh). The
billing model, in one paragraph:

- **No-counter models** (`unlimited:*`) cost 0 credits forever: `unlimited:z.ai/glm-5.3-flash`,
  `unlimited:qwen/qwen4-35b-pi`, `unlimited:qwen/qwen4-35b`, `unlimited:qwen/qwen3.6-35b`,
  `unlimited:qwen/qwen-3.8-27b`, `unlimited:fusion`. They are the whole zero-credit
  floor.
- **Credit models** (`subscription:*`) draw from that single pool at their own
  per-Mtok rate. The **sustainable class** (≤ ~50 cr/Mtok input): the DeepSeek
  flash rows, `subscription:openai/gpt-6-luna` at 46/230. The **pool-killers**
  (≥ 220 cr/Mtok input): `subscription:thinkingmachines/inkling-2-small` (276),
  `subscription:z.ai/glm-5.3` (901.6), `subscription:z.ai/glm-5.3-flash` (901.6 —
  the paid row of the model the free unlimited id serves), `subscription:moonshotai/kimi-k3.1-pro`
  (1288), `subscription:z.ai/glm-5.4` (1288), `subscription:openai/gpt-6-astra`
  (3680). **No premium model enters any shipped rung** (issue #1124
  non-negotiable).
- **Where the pool arithmetic lands:** a feature-class unit assumes 30M tokens
  per unit at the input rate (the conservative bound — re-reads billed at the
  input rate). `qdiv0:balanced`'s execution head bills 0 today and ~27.6 cr/Mtok
  when re-priced: **~828 cr per unit**, ≤ the 2,000-cr ceiling, so a 20,000-cr
  Pro pool buys ≥ 10 feature-class units. A pool-killer at 220+ cr/Mtok blows
  the pool in one unit — that is why none enters a rung.

**Where the numbers come from.** Every tariff, rate and limit quoted on this
page restates the recorded snapshot at
[`catalog/qdiv0-catalog-2026-12.jsonc`](catalog/qdiv0-catalog-2026-12.jsonc) —
source URLs (the `pi-qdiv0-unlimited@1.11.4` provider catalog plus the portal
credits endpoint, read 2026-12-09/17/22), the dates and the re-probe condition in
its provenance header. When the provider changes anything, update that snapshot
first; `test/catalog-parity.test.ts` then fails on every tier map, ladder and
README row that disagrees.

### The fleet

Tariffs are AI Credits per 1M tokens from the shared pool. `billing` says whether
a model consumes credits.

| Model | Context | Billing | Note |
|---|---|---|---|
| **unlimited:z.ai/glm-5.3-flash** | 1M | no counter — unlimited | strongest free model; full thinking ladder; leads every judgment row |
| **unlimited:qwen/qwen4-35b-pi** | 262K | no counter — unlimited | pi LoRA adapter; rejects `minimal`/`max`; cheap + execution head |
| **unlimited:qwen/qwen4-35b** | 262K | no counter — unlimited | base Qwen4 small MoE |
| **unlimited:qwen/qwen3.6-35b** | 256K | no counter — unlimited | previous generation |
| **unlimited:qwen/qwen-3.8-27b** | 262K | no counter — unlimited | |
| **unlimited:fusion** | 262K | no counter — unlimited | no reasoning — not a ladder rung |
| **subscription:deepseek/deepseek-v4.1-flash** | 1M | credits — 27.6 / 110.4 (0/0 since 2026-12-22) | the measured executor; heads balanced execution |
| **subscription:deepseek/deepseek-v4.1-flash-1017** | 1M | credits — 27.6 / 110.4 | the paid flash fallback |
| **subscription:deepseek/deepseek-v4.1-flash-1214** | 1M | credits — 55.2 / 220.8 (0/0 until 2026-01-31) | temporary promotional row |
| **subscription:deepseek/deepseek-v4-flash-0731** | 1M | credits — 41.4 / 82.8 | older flash row; tail capacity rung |
| **subscription:openai/gpt-6-luna** | 1M | credits — 46 / 230 | top of the sustainable class |
| **subscription:thinkingmachines/inkling-2-small** | 1M | credits — 276 / 920 | pool-killer — no rung |
| **subscription:z.ai/glm-5.3** | 327K | credits — 901.6 / 2833.6 | pool-killer — the same model is free under the unlimited id |
| **subscription:z.ai/glm-5.3-flash** | 1M | credits — 901.6 / 2833.6 | pool-killer — the paid row of the free unlimited model |
| **subscription:moonshotai/kimi-k3.1-pro** | 1.1M | credits — 1288 / 3864 | pool-killer — no rung |
| **subscription:openai/gpt-6-astra** | 1M | credits — 3680 / 11040 | pool-killer — no rung |
| **subscription:z.ai/glm-5.4** | 1M | credits — 1288 / 4048 | pool-killer — not answering (503/402 on 2026-12-17) |

**Catalog-only at this capture — the pool-killers the verdicts held.** They stay
recorded fleet members (the capability record answers for them) but take no
ladder rung: the measured price makes every one a pool-killer by the ≥ 220
cr/Mtok input ban.

### Decision model — Clef 2 (never a chat rung)

The package donates the Clef 2 decision-provider entry to the #444 decision
substrate — `{ base_url: "https://api.qdiv0.com/v1", model: "public:clef-2",
auth_env_var: "QDIV0_API_KEY" }`. The auth field is an env-var **NAME**, never
key material; the consumer switches default to `shadow`, never `on`; nothing
activates without your credential. `public:clef-2` is the System One decision
model — it answers typed questions over POST /v1/systemone, never
chat/completions, and is never a chat rung.

The donation reaches `signal run` over the env channel (unit 1138): the
extension applies it right after its registration and exports the declared
trio `AGENTIC_WORKFLOW_SIGNAL_BASE_URL`, `AGENTIC_WORKFLOW_SIGNAL_MODEL` and
`AGENTIC_WORKFLOW_SIGNAL_API_KEY` into the process when `QDIV0_API_KEY` is set
— the runner inherits them and resolves the donation when no
`decisions.provider` block is configured. An operator-configured
`decisions.provider` always wins; an absent credential withholds (nothing is
written). The detail line says what resolved once per process.

## Ladders

`qdiv0:balanced` and `qdiv0:unlimited` publish a per-command ladder. Rung 1 per
task class (the full chains live in `src/preset.ts`):

| Task | Skills | Thinking | qdiv0:balanced (default) | qdiv0:unlimited |
|---|---|---|---|---|
| **Merge gate** | `audit-pr`, `product-audit` | high | **unlimited:z.ai/glm-5.3-flash** | **unlimited:z.ai/glm-5.3-flash** |
| **Product definition** | `unit-lane` | high | **unlimited:z.ai/glm-5.3-flash** | **unlimited:z.ai/glm-5.3-flash** |
| **Review pass** | `review-change` | high | **unlimited:z.ai/glm-5.3-flash** | **unlimited:z.ai/glm-5.3-flash** |
| **Setup** | `init-workspace` | high | **unlimited:z.ai/glm-5.3-flash** | **unlimited:z.ai/glm-5.3-flash** |
| **Execution** | `execute-phase`, `fold-findings` | medium | **subscription:deepseek/deepseek-v4.1-flash** | **unlimited:qwen/qwen4-35b-pi** |
| **Triage** | `triage-issue` | off | **unlimited:qwen/qwen4-35b-pi** | **unlimited:qwen/qwen4-35b-pi** |
| **Parallelism** | `batch-scheduler` | off | **unlimited:qwen/qwen4-35b-pi** | **unlimited:qwen/qwen4-35b-pi** |
| **Mechanical** | `audit-docs`, `log-session`, `workflow-status`, `discover-repository-state`, `resolve-repository-state` | off | **unlimited:qwen/qwen4-35b-pi** | **unlimited:qwen/qwen4-35b-pi** |

**Tier routing (on by default).** On the mechanical one-way passes — the rows
whose output review re-checks or whose stakes are nil — tier routing demotes
the route to the zero-credit chain, so those passes keep working with the pool
drained. The policy is data (`ROUTING_DEMOTE_COMMANDS`); turn it off per skill
or globally through the `tierRouting` config key. `tierRouting: false` restores
the selected profile's exact published ladder.

**The three ladder rules (feature #942, adapted to qdiv0):**

1. **Every chain ends on a no-counter model.** An alternative rung that is
   itself paid offers nothing once the pool is empty — it 402s with the rest.
2. **Thinking is declared, never inherited.** Every route names a level every
   model in its chain accepts. QDivZero's Qwen rows reject `minimal`/`max`
   (HTTP 400, measured) — so the shipped rows only name `off`/`medium`/`high`.
3. **The reviewer never shares the executor's family, and the planner never
   the implementer's** — the GLM planner/reviewer against the DeepSeek executor.

## Command surface

The preset ships the same `phase-batching` policy the companion family carries:
recommend how many `execute-phase` steps one context can hold, from the model's
measured capability record. The record is data generated from the provider's
exported facts (`scripts/derive-model-facts.ts` →
`src/model-capabilities.generated.ts`), never a hand transcription; the policy
ships **off** and fails closed to one phase per turn on every fact it cannot
read.

## Sources — where these numbers come from

- `pi-qdiv0-unlimited@1.11.4` — the provider catalog
  (`scripts/models.generated.ts`, `scripts/manual-overrides.ts`), every cell's
  own measured note and date.
- `GET https://api.qdiv0.com/v1/billing/subscriptions/credits` — read
  2026-12-09 / 2026-12-17 / 2026-12-22 (pool sizes, rates, the deepseek 0/0
  promotion).
- `docs/workflow/TIER_COST.md` — the feature-class unit token basis (13–78M
  tokens per unit; the AC4 arithmetic uses the conservative 30M).

The re-probe condition: the deepseek 0/0 promotion and the `-1214` temporary
row's 2026-01-31 expiry are dated tariff facts; when either lapses, an owner
re-read of the credits endpoint re-cuts the snapshot.
