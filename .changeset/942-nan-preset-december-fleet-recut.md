---
"@gtrabanco/pi-nan-agentic-workflow": minor
"@gtrabanco/pi-agentic-workflow": patch
---

feat(942): five postures, explicit thinking, the unlimited tail and the 1.10.1 pin

The pi package's intent is the dependency-pin move this PR carries: its exact
`@gtrabanco/agentic-workflow` pin rides the crate's own 5.0.2 fix in the same
merge (the workspace resolves the sibling from the folder, so the pin names the
version this merge ships).

The preset ships five cost postures and **`balanced` is the new default**
(owner decision 2026-12-12, replacing `economy`). A new **`max`** posture is the
cost-no-object one: `claude-opus-5-5` executes, and its review chains stay in
other families — opus is only ever their *last* rung, so an opus-authored diff is
never reviewed on Anthropic. Measured against this workflow's own token counts,
one average unit costs ~13,260 credits under `max` (one member period) against
`quality`'s ~1,030, which is why the contract is named instead of implied.

- **`quality`**: `kimi-k3.1-pro` executes (the best independently measured
  terminal model in the fleet), GLM plans and reviews, and `glm5.4` — the
  successor planner at exactly +43 % of `glm5.3` — takes the judgment rungs.
- **`balanced` / `economy`**: the measured `deepseek-v4-flash` implementer, GLM
  planning, and an independent reviewer — economy's merge gate keeps
  `mimo-v2.6-flash`, while `product-audit` and `unit-lane` lead the planner.
- **Cheap rows and the unclassified route** (`triage-issue`, `batch-scheduler`,
  the three mechanical rows, `/advance` and any spawned low-stakes task) run
  `qwen4-35b-a3b` alone with `thinking: off`. A spawned strength-sensitive class
  (`review-axis`, `audit-verdict`, `planning`) resolves its command row.

Three data rules now bind every ladder, each pinned by `test/tier-routing`:

1. **Every chain ends on a no-counter model.** An alternative that is itself
   paid 402s with the pool it was meant to escape, so `deepseek-v4-pro` takes no
   rung at all.
2. **Thinking is declared, never inherited** — `high` for judgment and repair,
   `medium` for implementation and setup, `off` for lookups — and every chain's
   models accept its level, so no rung silently clamps.
3. **The reviewer never shares the executor's family, and the planner never the
   implementer's.**

The snapshot records the portal's corrected cells (`glm5.3` cached **9.10**
instead of 1.05, `gpt-6.1-terra`'s 62.50 cache-write) and states a verdict for
**every** chat model no ladder names. `NAN_MODELS` becomes the recorded fleet
(18 billed members, `claude-haiku-5-5` and `claude-sonnet-5-5` included without a
rung) so the capability record answers for any model a user profile routes. The
provider pin moves `1.9.2 → 1.10.1` and the generated record follows it.
