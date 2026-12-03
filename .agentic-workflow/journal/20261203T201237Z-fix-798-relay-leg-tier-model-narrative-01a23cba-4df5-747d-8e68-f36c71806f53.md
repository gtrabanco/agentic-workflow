## 2026-12-03T20:12:37Z — fix/798-relay-leg-tier-model — narrative
- **Commits:** 30 (`c1a277c5…d09f7ded`)
- **Files:** 27 files
- **Summary:** Delivered unit 798 — relay-leg-tier-model — the fix for relay legs inheriting the conductor's model instead of resolving their tier to a concrete model reference. The unit ran as relay legs across a chain of fresh sessions (leg 1 = red suite, leg 2 = resolver implementation, leg 3 = relay-tiers wiring, leg 4 = RELAY.md §Model routing retirement, leg 5 = verification, leg 6 = fold/commit, leg 7 = gate re-run, leg 8 = review attempt 2 approved after integration, leg 9 = delivery with origin/main integrated). PR #801 is open.

The change adds tier→model resolution to `src/passes/resolve.mjs` and wires it into `relay/Packet.mjs::tiersOf`, so `runner relay tiers <unit>` prints the resolved concrete model reference per leg tier (cheap → `commands.execute-phase` route, strong → `commands.review-change` route), naming its source and refusing closed on malformed routes. RELAY.md §Model routing is retired: the conductor now orders resolved model/thinkingLevel passing instead of inherit-by-default. The review-authority rule is cited but never re-worded. No `auto` or dispatch bypass is added.

Files: 27 changed (packages/agentic-workflow: resolve.mjs + Packet.mjs + 2 test suites + bin/agentic-workflow.mjs + README; scripts: relay-packet.mjs + findings-corpus.test.mjs; skills/unit-lane: RELAY.md; docs/features/798-relay-leg-tier-model: full unit doc + pre-spec). PR #801 open, review decision pending.
- **Decisions:** D1 (plan): the tier→model resolution is a new export in `src/passes/resolve.mjs` — one owner of the chain, never forked.
D2 (plan): a leg tier whose route resolves to no concrete model REFUSES (`PassesError`, exit 2), not inherits — the charter's API posture is the rule.
D3 (plan): a chain-valued route resolves to its first entry; the chain is a fallback order, not a sequence of legs.
D4 (plan): the router addendum (`unit-route.mjs`) is untouched — the conductor learns from `relay tiers` output, not from the addendum.
D5 (plan): `relay tiers` takes `--global/--project` like `resolve-passes`, using the `pi-agentic-workflow` stem and absent-flag convention.
D6 (seam): the owner chose relay legs over inline — execution phases run as pi-web relay legs with dispatch consent.
- **Next:** PR #801 (https://github.com/gtrabanco/agentic-workflow/pull/801) is open and review-decision is empty — the branch is current on origin/main (D5dae4607) with 29 commits. Next: owner review/merge. The unit's acceptance criteria are all met: AC1 (tiers resolves through the fail-closed chain with source), AC2 (review-authority holds, ORCHESTRATE.md cited), AC3 (RELAY.md §Model routing retired and replaced), AC4 (no auto, no consent bypass — verify with `rg -c dispatch_relay packages/agentic-workflow/src` which returned 4 prose strings, zero dispatch code).
