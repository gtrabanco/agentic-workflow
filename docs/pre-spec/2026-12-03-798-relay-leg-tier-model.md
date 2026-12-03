# pre-spec 798 — relay legs run on the conductor's model: no tier→model resolution at dispatch

```text
pre-spec@1
id: 2026-12-03-798-relay-leg-tier-model
request: "--from-issue #798 (unit-lane), dispatching forge issue 798: `relay legs run on the conductor's model — no tier→model resolution at dispatch`"
shape: fix
elicitor: glm5.3-flash
implementer: glm5.3-flash
same-family: solo-owner authoring session on one host runtime — the lane wrote the checklist and every later step on this same host family, recorded here rather than silently accepted
questions: none — the issue names the reproducer, the expected fail-closed chain with its source, the surfaces, and four concrete acceptance criteria; the one open implementation fact (where the tier→model resolution lives) is a design-tier decision the design step owns from the tree, never a pre-spec ask
```

## Checklist

| field | value | provenance | receipt |
|---|---|---|---|
| reproducer | In a pi-web session, bootstrap a relay packet for a code unit, approve and dispatch leg 1 without stating a model by hand; the leg session runs the parent session's model, not the leg tier's model — every leg (including the coherence-review leg) inherits | request | issue body, "Reproduction steps" 1–3 |
| expected-behaviour | `runner relay tiers <unit>` resolves each leg's concrete model reference through the same fail-closed chain the passes use (cheap ⇒ the `execute-phase` command route; strong ⇒ the review route), naming its source and refusing closed on malformed routes; the review-authority rule holds (coherence review ≥ author's tier, never weaker); the conductor passes `model`/`thinkingLevel` with the dispatch unless the operator instructed otherwise; dispatch consent stays human-owned (no `auto`, no bridging or bypassing pi-web's consent gate) | request | issue body, "Acceptance criteria" 1–4 |
| blast-radius | enumerated from the tree: `packages/agentic-workflow/src/runner/unit-route.mjs` (the `relayTiers` label-only output and the `relay:` addendum the router prints), `packages/agentic-workflow/src/passes/resolve.mjs` (the resolution chain's one owner — the resolution must flow through it, not re-derive it), `skills/unit-lane/references/RELAY.md` §Model routing (the contract owner the lane reads); `packages/pi-agentic-workflow/src/routing/dispatch.ts` is *not* touched — its per-command chain does not fire in a leg session (a leg starts from a handover prompt, not a slash command) | repository | `packages/agentic-workflow/src/runner/unit-route.mjs:602`, `packages/agentic-workflow/src/passes/resolve.mjs`, `skills/unit-lane/references/RELAY.md` §Model routing (issue root causes 1–6) |
| non-goals | no `auto`-like behavior, no change bridging or bypassing pi-web's `dispatch_relay` consent gate, no pi-web upstream change (its inherit-by-default is the correct design), no re-wording of the review-authority rule itself (its owner is `ORCHESTRATE.md`) | request | issue body, "Acceptance criteria" 4 + issue root causes 4–5 |
| observation | the fix's observation is a command: `runner relay tiers <unit>` prints the resolved concrete model reference per leg tier, and refuses closed on a malformed route — a validator the acceptance criteria can carry | repository | `skills/unit-lane/references/RELAY.md:252` (§Model routing), `:258` (the tiers command), `:325` (§Checks row) |
| superseded | one paragraph is superseded and deleted in the same change: `RELAY.md` §Model routing's "Pass the tier's model with the dispatch (`model`, `thinkingLevel`) only when the operator instructed it; otherwise omit both and inherit" | repository | `skills/unit-lane/references/RELAY.md` §Model routing (issue root cause 1) |
| lane-collision | the batch scheduler ran (exit 0): #798's own worktree (`fix/798-relay-leg-tier-model`) is the one on the touched paths; the only in-flight unit sharing a lane is #785 (docs/.github), which serializes *before* #798 on `packages/agentic-workflow`; `packages/pi-agentic-workflow` and `skills/runner-contract` are occupied by #797/#794 — not touched by this unit | repository | `rg -n 798 docs/ROADMAP.md` + `git worktree list` (recorded in the unit doc's scheduler receipt) |
| reversibility | yes — the issue's rollback strategy reverts the resolution wiring and the §Model routing wording change in one commit; leg dispatch remains functional (inheriting) exactly as today | request | issue body, "Rollback strategy" |

## The scheduler verdict

Batch planner run (2026-12-03, exit 0, `batch-plan@4`): unit 798's surfaces (`packages/agentic-workflow`, `skills/audit-docs`, `execute-phase`, `fold-findings`, `init-workspace`, `log-session`, `unit-lane`) gained one claim apiece from the issue body's own Surfaces section; the only in-flight serialization the plan orders is **after #785** on `packages/agentic-workflow`; `skills/runner-contract` + `packages/pi-agentic-workflow` lanes carry live `#797`/`feat/794` work — neither is touched by this unit. The `observability` row is now `repository`-provenance above. No concurrent unit occupies `skills/unit-lane/references/RELAY.md`.
