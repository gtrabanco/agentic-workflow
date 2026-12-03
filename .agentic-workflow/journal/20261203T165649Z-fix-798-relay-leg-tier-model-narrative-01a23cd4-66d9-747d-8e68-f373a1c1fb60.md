## 2026-12-03T16:56:49Z — fix/798-relay-leg-tier-model — narrative

**Summary:** P2 — relay leg tier resolution went green: `resolveTierReference` exported from `src/passes/resolve.mjs`, the frozen suite 12/12 (red at 260425b23, green at 15eaa62f8), no frozen file edited. The tier names the command route that carries its model (`cheap` → `commands.execute-phase`, `strong` → `commands.review-change`); a chain resolves to its first entry; absent thinking → `inherit` (dispatch omits the flag).

**Decisions:** `commandRoute` extracted from `selectedCommandModel` so both resolutions share the same route-validation logic and cannot drift — `resolvePasses` suite stays 21/0, proving no behaviour change. path-guard --base set to phase-start not unit-base; mis-measured first run recorded as E21→E22 rather than dropped (the guard was right, my base was wrong). relay tiers grammar has a second consumer (`scripts/relay-packet.mjs`) — both move red-first with P3.

**Next:** P3 — wire `relay tiers`: `parseRelayArgs` gains `--global/--project`, `tiersOf` prints resolved model reference per leg with `source:` line, the refusal keeps `RELAY REFUSAL —` exit 2, and the usage text names the `pi-agentic-workflow` stem. Dispatched as Relay leg 3 (session 01a23cd6-1248-747d-8e68-f37567eaf71f).

**Status:** P2 closed. 2 commits, 2 files changed. Working tree clean. Leg 3 dispatched.
