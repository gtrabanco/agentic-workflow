---
"@gtrabanco/agentic-workflow": minor
"unit-lane": minor
"self-documenting-cli": minor
---

fix(798): a relay leg's tier resolves to a concrete model reference at dispatch

Relay legs silently inherited the conductor's model: nothing resolved a leg's
tier (`cheap` / `strong`) to a model at dispatch time, so the tier economics the
relay seam exists to deliver (#260/#294 — mechanical `implement` phases on the
cheap tier, strong models for review) were unreachable unless the operator named
a model by hand.

- **`runner relay tiers <unit>`** resolves each leg's tier through the same
  fail-closed chain the passes use (`src/passes/resolve.mjs`) and prints the
  concrete reference with the source it came from — `tier cheap · model
  <ref> · thinking <level|inherit> · source commands.execute-phase` for the
  implement leg, the review route for the coherence-review leg. It gains the
  `--global/--project` config flags `resolve-passes` already takes.
- **Fail-closed, never inherited** — `resolveTierReference` is a new export of
  the chain's one owner: an absent, `inherit`-valued, malformed or unresolvable
  route is a typed refusal naming the JSON path, surfaced by the CLI as
  `RELAY REFUSAL —` with exit 2. Inheritance is no longer the resolver's
  outcome; only the operator's explicit instruction overrides a resolved
  reference.
- **The leg contract** (`unit-lane/references/RELAY.md` §Model routing) orders
  the conductor to pass the resolved `model`/`thinkingLevel` with the dispatch
  and retires the inherit-by-default stanza. pi-web's `dispatch_relay` consent
  gate is untouched: no `auto`-like behavior is added and no bridge is created.
- **The reference every description agrees with** — the crate's `relay` row,
  the help registry's flag list and `self-documenting-cli`'s Relay path now
  describe the resolved block instead of the retired tier label.
