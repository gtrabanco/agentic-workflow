```text
pre-spec@1
id | 2026-12-17-1011-aot-runner-binary
request | "Ship @gtrabanco/agentic-workflow (the deterministic runner crate) as an ahead-of-time compiled, multi-platform single executable built with bun compile --trim, eliminating the node runtime leg for the runner" (issue #1011, owner, verbatim from the issue's Goal)
shape | feature
elicitor | glm
implementer | glm
same-family | single-model session (GLM 5.3 Flash): the operator has one family, so the degradation is declared rather than conjured
questions | none — the request names the actor, the observation, the non-goals, the acceptance criteria and the surfaces; the four design-tier questions it lists (distribution model, `runner resolve` fallback, hook-installers, trim declare-vs-prove) stay DESIGN.md's batched ask per the layer boundary
```

| field | value | provenance | receipt |
|---|---|---|---|
| user-scenario | Consumers of the workflow (repositories and agents that install it) run the runner without bun or node installed; the release ships 8-target binaries with SHA-256 sidecars | request | forge-read issue #1011 §Business value |
| non-goals | Schema package node compatibility as a library stays; notarization, Windows metadata flags, cold-start benchmarks deferred | request | forge-read issue #1011 §Out of scope |
| observation | `bun compile --trim` smoke commands (`config list`, `--help`, `journal write`), `bun check --aot --explain=trim` trim receipt, `bun scripts/local-gate.mjs` green | request | forge-read issue #1011 §Acceptance criteria |
| lane-collision | No open unit occupies the runner crate: row 1011 is the only `idea` row naming it; 1020 (daemon on the AOT binary) depends on this unit and is itself `idea` | repository | docs/ROADMAP.md:45, docs/ROADMAP.md:29 |
| reversibility | Reversible by reverting its own diff — a code/build/gate change on a branch, no data migration, no published-artifact rewrite mid-flight | repository | repository rule — `skills/triage-issue/references/ISSUE_PROCESS.md` (one-shot eligibility) |
| version-target | Bun ≥1.4 is the pinned engine floor; AOT spike evidence pinned at bun 1.5.0 (2026-12-16) — exact bun version for the release matrix is a DEP/design-tier fact re-confirmed at implementation | repository | packages/agentic-workflow/package.json:160; forge-read issue #1011 §Goal |

No question this layer must ask: every design-tier item the request lists is routed to the design step (DESIGN.md), where it enters the batched ask with researched options.
