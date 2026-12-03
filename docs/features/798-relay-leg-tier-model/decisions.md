# decisions.md — unit 798-relay-leg-tier-model

## Stage 3 — ask

```text
open-questions@1
id | date | type | question | blocks | search-receipt | options | route
none — no questions: every plan claim was settled by provenance (sources.md CLAIM-001…CLAIM-012); the four decisions below were resolved at tier 0 from the repository, not asked
```

## Decisions

```text
D1 | 2026-12-03 | decision | — | repository (`packages/agentic-workflow/src/passes/resolve.mjs:8-16` — "the ONE owner of the fail-closed resolution chain") | sources.md | the tier→model resolution is a new exported function of `src/passes/resolve.mjs`, so the chain keeps one owner; `relay/Packet.mjs::tiersOf` consumes it and prints the result | a second resolver inside `relay/` (would fork the chain's rules into two homes, against IR11's one-owner-per-rule) | unit-only
D2 | 2026-12-03 | decision | — | repository (charter `AGENTS.md:189` API posture: "fail-closed at every machine boundary … the CLI never invents an acceptance token") | sources.md CLAIM-009 | a leg tier whose route resolves to no concrete model REFUSES (`RELAY REFUSAL —`, exit 2, naming the JSON path); inheritance is never the resolver's outcome — the operator's explicit instruction is the only override | an inherit-only fallback for the unconfigured case (that is the exact defect #798 reports) | unit-only
D3 | 2026-12-03 | decision | — | repository (`packages/agentic-workflow/src/passes/resolve.mjs:66-69`; pi-web `dispatch_relay`'s `model` takes one reference) | sources.md CLAIM-004 | a chain-valued tier route resolves to its first entry, recorded with the route as its source | splitting the chain across legs (the chain is a fallback order, not a sequence of legs) | unit-only
D4 | 2026-12-03 | decision | — | repository (`packages/agentic-workflow/src/runner/unit-route.mjs:679` — the active addendum prints leg state only) | sources.md CLAIM-010 | `runner/unit-route.mjs` and the router addendum are untouched; the conductor learns the resolved reference from `runner relay tiers <unit>` and RELAY.md §Model routing orders the dispatch | threading resolved models through the addendum (a second consumer of the resolution before it is needed) | unit-only
D5 | 2026-12-03 | decision | — | repository (`packages/agentic-workflow/bin/agentic-workflow.mjs:846-885` — the resolve-passes input convention; `pi-agentic-workflow` stem: `packages/pi-agentic-workflow/src/config/load.ts:47-59`) | sources.md CLAIM-007, CLAIM-008 | `relay tiers` takes `--global/--project` exactly like `resolve-passes` (absent flag = no config read from that scope) and its usage text names the `pi-agentic-workflow` stem so a conductor can pass the same two files the pi host resolves | inventing a default discovery inside Packet.mjs (it is host-free by contract, CLAIM-006) | unit-only
D6 | 2026-12-03 | decision | — | human-owner (ask 254e3e30, the Relay seam question at §Bootstrap step 3) | the relay log's bootstrap entry + the baton | the owner chose **relay legs**: execution phases run as pi-web Relay legs, one phase per leg; `State: Active`, leg 1 = P1 | inline per-phase hand-off (discarded: the owner's explicit seam answer) | unit-only
D7 | 2026-12-04 | decision | — | repository (`packages/agentic-workflow/src/path-policy.mjs:466-472` freeze-state rule; `bin/path-guard.mjs` fails closed when no declaration is present) | the plan step's Log (E14: the P1 checkpoint refused `malformed-declaration` before any path was judged) | the unit declares its protected set with `path-protection-plan@1` in the unit doc: `freeze-after: P1`, both authored suites declared `created`; the freeze point is what makes the red-first order enforceable — from P2 on the resolver is repaired, never its assertion (IR3) | leaving the declaration out and passing `--force`/a record row (that would make every later phase's checkpoint a rubber stamp); freezing after P3 (it would let P2 edit the suite that judges it) | unit-only
D8 | 2026-12-04 | decision | — | repository (D5's `--global/--project` convention; `src/passes/resolve.mjs`'s `PassesError` + the crate's `RELAY REFUSAL —`/exit 2 contract; `skills/unit-lane/references/RELAY.md` §Model routing needs one reference per leg) | the P3 red run: the CLI refused `--global` as an unknown flag while printing a bare tier label | the block prints one line per leg — `tier <t> · model <ref> · thinking <level|inherit> · source commands.<route>` — plus `catalog:` for where the tier came from; the entry point reads the two config texts and `Packet.mjs` stays host-free (it receives texts, never discovers files); `PassesError` is translated to `RelayUsageError` at the `tiersOf` boundary prefixed with the leg name, so a refusal keeps `RELAY REFUSAL —` exit 2 with the JSON path | printing only the routed model (the conductor could not tell `inherit` from a level, and would set a `thinkingLevel` the dispatch must omit); a compact `execute: cheap → <model>` (no stable field per value, so the conductor re-parses prose); letting `PassesError` escape (a stack trace and exit 1 instead of the typed refusal the CLI contract states) | unit-only
```

```text
path-protection-records@1
kind | paths | phase | date | authority | justification
justification | packages/agentic-workflow/test/relay-packet.test.mjs | P3 | 2026-12-04 | execute-phase | the `relay tiers` CLI suite: the post-freeze create the plan declared (`## Path protection`), landing red before the wiring it judges — the freeze's own rule, recorded beside the change it authorizes
justification | scripts/relay-packet.test.mjs | P3 | 2026-12-04 | execute-phase | the workspace shim's suite is the second consumer of the tiers block: its three cases pin the superseded label-only lines (`execute: cheap`, `source: <catalog>`). The resolved grammar replaces them; the edit carries 0 deleted cases, 3 strengthened (tier + model + thinking + route source) and 1 added refusal case
approval | scripts/relay-packet.test.mjs | P3 | 2026-12-04 | human-owner | owner approval (ask 732ce34b, 2026-12-04), on "may P3 modify the frozen scripts/relay-packet.test.mjs": **"Approve the root-suite edit — carry on with P3"**
```

## Reviewer brief

| Asked | Resolution |
|---|---|
| none — no questions: every plan claim was settled by provenance or research | — |
