---
"@gtrabanco/pi-nan-agentic-workflow": minor
---

fix(deps): NaN provider 1.9.2 → 1.10.0 and the December-12 fleet re-cut (issue #905)

The dependency half of the Pi host delta 1.8.0 → 1.10.0, landed on the unit's own
PR: the preset's `@gtrabanco/pi-nan-provider` `devDependencies` pin moves to the
registry's latest (`1.10.0`), the workspace lock rides the same commit, and the
generated capability record is re-derived at the new pin instead of being
carried over.

**The pin alone moved nothing.** With the 14-model fleet unchanged,
`bun run check:model-facts` answered `immaterial` at `1.10.0` — the provider's
1.9.3–1.10.0 releases moved no recorded cell for a model this preset routes, so
the pin advanced and the record kept `1.8.3` as the release that first asserted
its facts. The re-cut below is what re-derives it.

## The fleet verdicts (In scope 7) — four routed, three held

pi-nan-provider 1.9.3–1.10.0 add seven chat models with their own per-token
credit rates. Each gets one route/hold verdict against this preset's routed
ladder and the explicit rates; the **route** side enters `NAN_MODELS`, the
recorded tariff snapshot, the capability record and the README tables, the
**hold** side stays catalog-only.

- **`glm5.4` — routed.** OpenAI `tools`, automatic cache, 1,048,576-token
  window, 70 / 13 / 220 credits per 1M. GLM 5.3's successor and a legitimate
  coding-row candidate; its cached read is 12.4× `glm5.3`'s (13 vs 1.05) at this
  workflow's ~96% cache-hit traffic, which is exactly the trade-off the ladder
  re-cut must weigh.
- **`claude-haiku-5-5` — routed.** 5 / 0.5 / 25 (6.25 cache write), 1M window:
  the cheapest paid input in the fleet at a flash-class output rate.
- **`claude-sonnet-5-5` — routed.** 100 / 5 / 500 (125 cache write), 1M window:
  the Anthropic agent/coding tier.
- **`claude-opus-5-5` — routed.** 200 / 10 / 1000 (250 cache write), 1M window:
  the fleet's most capable and most expensive reasoner.
- **`gpt-6.1-sol` — held.** Tools answer only on `/v1/responses`, which pi does
  not speak (`/v1/chat/completions` returns 400 to client function tools), so no
  workflow row can drive it — and the generator has no harness value for
  `responses-only`.
- **`gpt-6.1-terra` — held.** Function tools on `/v1/chat/completions` require
  `reasoning_effort: none`; the preset sets a thinking level per row, and its
  `openai-tools-reasoning-only` protocol would have to be guessed into the
  harness ladder.
- **`gpt-6-astra` — held.** Same `/v1/responses`-only restriction as
  `gpt-6.1-sol`, at the highest rate in the catalog.

**No ladder byte moves.** The owner's recorded decision split this work: binary
route/hold verdicts here, the benchmark-driven ladder redesign in issue #942.
The four routed models are therefore documented fleet members **without a
rung** — the shape `qwen3.8-max` and `qwen4-max` already have — and every
existing route stays byte-identical.

## What the record says now — a material re-cut, stated

Four new rows change the record's row set, so the generator answers `material`
and the artifact's provenance pin moves `1.8.3` → `1.10.0` (the release that
first asserted the new rows):

- `glm5.4` — `context_window` 1048576, harness `native`, `cache_posture`
  `discounted` (automatic cache, 13 < 70).
- the Anthropic trio — `native` harness, `cache_posture` `flat`: their caching
  is `opt-in` (`cache_control` blocks), and the executor path sends no cache
  key, so a prefix re-read bills the input rate. The snapshot records the
  provider's `cache_mode` beside the rate pair exactly so this reading is pinned
  rather than inferred from a discount the executor never earns.

Cache posture is a batching fact too: `flat` declines phase batching with its
own reason, so the Anthropic trio records the phases its window could hold while
the policy still declines to batch them today.

Nothing else in the package changes: no route, no ladder, no threshold, no
peer floor in either Pi package.
