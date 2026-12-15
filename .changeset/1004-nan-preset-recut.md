---
"@gtrabanco/pi-nan-agentic-workflow": minor
"@gtrabanco/agentic-workflow": patch
---

feat(1004): the NaN preset's fixture-validated recut

The 2026-12-15 model-capability golden-fixture experiment
(`docs/research/2026-12-15-model-capability-fixture/`) and the portal's
December re-quote moved the ladders:

- `quality`: `deepseek-v4-flash` (the 1214 snapshot behind the same id) heads
  execution, `kimi-k3.1-pro` is the escape rung, and `glm5.4` takes the
  planning/judgment rows on **price evidence** — its portal typical re-quoted to
  7.2 cr against `glm5.3`'s 11.5, and its capability claims are marked
  vendor/self-reported until the next fixture run.
- `max`: `claude-opus-5-5` is demoted off the executor head (`kimi-k3.1-pro →
  glm5.4 → claude-opus-5-5 → qwen4-35b-a3b`); the live run ingested 2.91M
  input tokens with 0 cache hits and was 402-killed at 22 messages against a
  user credit cap. Its review-row rungs are unchanged.
- `glm5.3` loses every rung and states its `catalog-only` verdict; `glm5.3-flash`
  keeps the fast-tier slots.
- `economy`'s merge gate leads the smoke-validated `glm5.3-flash` with
  `mimo-v2.6-flash` second; `balanced` keeps its ladders and declares the
  same-family exception in its profile comment.
- `discover-repository-state` and `resolve-repository-state` are mechanical
  ledger passes: the unlimited `qwen4-35b-a3b → qwen3.6 → gemma4` chain with
  `thinking: off` in every posture, and they join `ROUTING_DEMOTE_COMMANDS`.
- `claude-haiku-5-5` stays catalog-only on capacity **and** cost evidence (the
  measured audit run read `cacheRead: 0` on 2.71M input tokens — the portal's
  0.5 typical is cache-assuming).
- The capability record's `claude-opus-5-5.cache_posture` provenance moves from
  the provider's `docs-99` to the generator's local `measured-live` source,
  resolved in the artifact's `measured_sources` table.

No model id changed (`NAN_MODELS` stays the 18 recorded members) and
`no-credits-continue-working` keeps its pure unlimited chain.

The crate's `patch` is one type twin: `src/journal/fragment.d.mts` gains the
three declarations `fragment.mjs` already exported (`compareNewestFirst`,
`sharedChain`, `isSharedAnchor`, added by fix #1001), which turns the pre-existing
`runner.exports.test.mjs` EXP-4 red at the base commit green.
