# decisions — fix/873-nan-fleet-billing-recut

Each row declares its scope (`unit-only` / `cross-unit`). A `cross-unit`
decision lands in exactly one permanent owner doc and this file cites it; a
`unit-only` decision stays here.

- **D1** — 2026-12-10, scope `unit-only` (S7's absent-facts question): the
  provider pin moves `1.7.2 → 1.8.3`, the first **published** release whose
  exported `NAN_MODEL_FACTS` carries the three December models and a
  `2026-12-09` fetch (PE-001, PE-002). That is S7's "the provider release lands
  first (preferred)" branch, so no absent-facts special case enters the
  generator: the capability record is regenerated at the new pin and every
  routed model keeps a row. A missing row would have been a `unexported`
  refusal, not a silent shrink (PE-010).
- **D2** — 2026-12-10, scope `unit-only` (the tariff): the snapshot and the
  README state the one-shared-pool model, no per-model allowance. The member
  plan is 14,000 credits per period — portal-verified by the owner's balance
  header (PE-003); the premium plan's 40,000 is homepage-sourced and is recorded
  as **unverified against the portal** (PE-004), in the snapshot cell and in the
  README sentence, never asserted as portal-verified. Pack prices are the
  portal's verified unchanged ones.
- **D3** — 2026-12-10, scope `unit-only` (the ladders): the four postures are
  re-cut exactly where the evidence moved. `no-credits-continue-working` is a
  pure unlimited chain on every row (`qwen4-35b-a3b → qwen3.6 → gemma4`), because
  every flash rung draws from the same pool and 402s with it (S5). `economy`
  execution rows become `deepseek-v4-flash`-first and its planning rows keep
  `glm5.3-flash` first, on the measured blend and the owner's role observation
  (PE-005, S6). `quality` keeps its ladders. `balanced` execution gains
  `hy4-flash` as the capacity alternate right behind `deepseek-v4-flash` — its
  tariff is cell-identical, so the entry is availability, never price (PE-006).
  `qwen4-max` gains **no** rung while no independent score exists (S11). `hy4`
  is untouched.
- **D4** — 2026-12-10, scope `unit-only` (S11's per-command unlimited split):
  **one** unlimited chain, not per-command chains. Round 4 says both
  "log-session prose → gemma4-first" and "gemma4… last in every chain"; the
  second is the binding principle ("per-task-class fit"), and one chain keeps
  the demote path a single derived policy (`freeChain()`) instead of a second
  per-skill table. The mechanical rows publish that chain and the demote path
  reads it, so routing-on and routing-off agree on every mechanical row.
- **D5** — 2026-12-10, scope `unit-only` (S8's surface): the materialization is
  a preset-owned command (`/nan-command-routes`) that writes the two routes into
  the **project** `pi-agentic-workflow` config. It fills a key only when neither
  scope declares it (per key, model and thinking separately), backs the file up
  before writing, refuses an unparseable or untrusted config, writes nothing
  without an explicit confirmation, and never runs at extension load. It reuses
  the main package's `configFilePaths` (PE-008) and the schema package's JSONC
  codec (PE-009) rather than a second path rule or parser. The crate and the
  main pi package are untouched (S9).
- **D6** — 2026-12-10, scope `unit-only` (S3's file choice): a new
  `catalog/nan-catalog-2026-12.jsonc` with the old file deleted in the same
  change, rather than a dated header on the November file. The snapshot's name
  states its capture month; historical unit docs keep citing the path as of
  their own capture (they are records) and no live consumer keeps the old name.
- **D7** — 2026-12-10, scope `unit-only` (the snapshot's shape): each chat model
  states `billing: "unlimited" | "credits"` and the credit models carry one
  `rates` block (input / cached / output), replacing the
  `free_quota` + `credits_when_exceeded` split. The parity suite derives the
  tier from `billing`, so the snapshot stays the arbiter and the preset's tier
  map cannot drift from it.

```text
path-protection-records@1
kind | paths | phase | date | authority | justification
justification | packages/pi-nan-agentic-workflow/test/tier-routing.test.mjs | P3 | 2026-12-10 | execute-phase | S2–S7: the tier map, the free chain and the four ladders are the data this suite judges; its expectations are re-cut with the evidence, never narrowed to pass
justification | packages/pi-nan-agentic-workflow/test/catalog-parity.test.mjs | P3 | 2026-12-10 | execute-phase | S3: the parity walk reads the December snapshot's new shape (billing + one rate block) and the one-pool README prose
justification | packages/pi-nan-agentic-workflow/test/model-facts.test.mjs | P4 | 2026-12-10 | execute-phase | S7: the derived record moves to the provider release that exports the December fleet, so its pin, harness set and README-table cases follow it
justification | packages/pi-nan-agentic-workflow/test/registration.test.mjs | P3 | 2026-12-10 | execute-phase | S4: the zero-credit chain's first rung is qwen4-35b-a3b, which the seam-resolution case asserts
justification | packages/pi-nan-agentic-workflow/test/command-routes.test.mjs | P5 | 2026-12-10 | execute-phase | S8: the new materialization surface's plan/apply, per-key precedence, refusal, idempotence and relay-resolution cases
justification | packages/pi-nan-agentic-workflow/test/phase-batching.test.mjs | P4 | 2026-12-10 | execute-phase | S7: the capability record gains the three December rows, so the policy's per-model cases cover them
```
