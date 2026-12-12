---
"@gtrabanco/pi-nan-agentic-workflow": patch
---

feat(942): the 2026-12.2 catalog re-capture, and the seven December models held

`catalog/nan-catalog-2026-12.jsonc` is re-captured in place against
`@gtrabanco/pi-nan-provider@1.10.0`: 21 chat models instead of 14, the seven
December entries (`glm5.4`, `claude-haiku-5-5`, `claude-sonnet-5-5`,
`claude-opus-5-5`, `gpt-6.1-sol`, `gpt-6.1-terra`, `gpt-6-astra`) with their
ceilings, modalities, capabilities, credit trios, the provider's own tool
protocol and cache mode, and each one's route/hold verdict and reason. The
provenance header names the 1.10.0 facts pin, the 2026-12-12 capture, the
December sources, and the split between provider facts and verdict cells.

**No rung moves.** All seven stay catalog-only, priced at this workflow's
measured traffic mix (3.6 % uncached input / 95.9 % cache-read / 0.5 % output)
against `deepseek-v4-flash`'s measured 0.79 blended cr/1M:

- `glm5.4` blends 16.1 — dearer than `glm5.3` on every line, 12× on the cached
  cell that dominates here — and carries no independent score at capture.
- The Claude trio's cache is opt-in (`cache_control` blocks), which the executor
  path never sends on this route, so their published cached rates are
  unreachable: `claude-haiku-5-5` 5.1, `claude-sonnet-5-5` 102.5,
  `claude-opus-5-5` 205. Capability does not close a 6.5–13× spend gap the
  quality head has no use for.
- `gpt-6.1-terra` calls tools on `/v1/chat/completions` only with reasoning off,
  which a single-thinking-level chain cannot promise; `gpt-6.1-sol` and
  `gpt-6-astra` are `/v1/responses`-only for function tools (400 on
  chat/completions), so they are plain-chat models in pi.

`src/preset.ts`, the four postures, `freeChain()` and the generated capability
record are untouched: the record re-derives `immaterial` at the 1.10.0 pin, and
the tree's dependency pin stays `1.9.2` until the provider bump lands on its own
unit. The parity suite now walks the catalog and the routed fleet as two
populations and refuses a row that states neither a rung nor a verdict.
