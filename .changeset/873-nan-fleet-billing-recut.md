---
"@gtrabanco/pi-nan-agentic-workflow": minor
---

fix(873): the NaN preset's December fleet and one-pool billing re-cut

The provider replaced per-model free allowances with one shared credit pool and
added three chat models. The preset now carries all 14 (`qwen4-35b-a3b` free,
`qwen4-max` and `hy4-flash` credit), states the one-pool arithmetic instead of
the retired allowances narrative (member 14,000 credits, portal-verified;
premium 40,000, homepage-sourced and marked unverified), and re-cuts the four
postures on measured traffic and role fit:

- `no-credits-continue-working` is the pure no-counter chain on every row
  (`qwen4-35b-a3b → qwen3.6 → gemma4`), because every credit rung 402s with the
  pool.
- `economy` execution rows lead with the measured `deepseek-v4-flash` blend and
  its planning rows with `glm5.3-flash`.
- `balanced` execution gains `hy4-flash` as a capacity alternate at an identical
  tariff; `qwen4-max` waits for an independent score and takes no rung.
- The capability record regenerates at `@gtrabanco/pi-nan-provider@1.8.3`, the
  release that exports the December facts.

A new `/nan-command-routes` command materializes `commands.execute-phase` and
`commands.review-change` from the selected posture, after an explicit
confirmation and only for the keys neither config scope declares — so a
preset-only install's Relay legs resolve to a concrete tier reference instead of
failing closed on a healthy project. Nothing outside this package changes.
