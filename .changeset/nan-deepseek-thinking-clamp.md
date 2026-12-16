---
"@gtrabanco/pi-nan-agentic-workflow": patch
---

fix(nan-preset): clamp the DeepSeek routes to medium thinking

Every preset route whose chain spends `deepseek-v4-flash` declared
`thinking: "high"` and the reasoning spend hit the provider's per-minute
limits with a single session. The clamp sets `medium` on those rows:
`fold-findings` (quality · balanced · economy), `review-change` (balanced ·
economy) and `audit-pr`/`product-audit` (economy, whose chain includes
DeepSeek). Rows already at `medium`/`off` are untouched and postures without
DeepSeek in the chain (`max`) keep their `high`. The `tier-routing` suite's
thinking-scheme pin follows the new scheme (judgment at `medium` unless the
chain has no DeepSeek or the posture is `max`) and the README's rule block
and Thinking column record the clamp with its re-trigger condition.
