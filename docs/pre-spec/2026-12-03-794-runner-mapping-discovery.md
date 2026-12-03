```text
pre-spec@1
id: 2026-12-03-794-runner-mapping-discovery
request: the tracked issue #794 — "ISSUE: pi runner mapping's discovery recipe fails sandboxed-searchably — searchTools('<subcommand>', {namespace:'agentic-workflow'}) returns [] for most subcommands and sessions improvise onto the dev working copy"
shape: fix
elicitor: glm
implementer: glm
same-family: single-operator session — one family had to run both roles because no second family is reachable in this environment; the checklist is filled almost entirely from the issue's own verified repro matrix, so the ask surface is small
questions: none — the issue names the reproducer (a verified live matrix of five failing and three succeeding `searchTools` queries), the expected behaviour, both root causes with file:line, the approach decision already made by the owner (C1 + C2 chosen, C3 rejected, C4 out of scope), the surfaces, four acceptance criteria, the blast radius, a rollback strategy and an explicit deference list; the residual gap (the depth of live-canary verification the plan owes AC3/AC4) is scope-owned and rides the plan step's cost table, not a pre-spec question
```

| field | value | provenance | receipt |
|---|---|---|---|
| reproducer | in any pi session with the package installed, from codemode: `await searchTools('batch-scheduler', { namespace: 'agentic-workflow' })` returns `[]` — silently, for `batch-scheduler`, `memory`, `log`, `single-repo-leaks`, `delivery-conditions`; the diagnosed session then improvises through the filesystem and executes the authoring repo's dev working copy | request | — |
| expected-behaviour | a pi session that reaches the mapping can resolve `runner <subcommand>` for any subcommand the skills or the CLI registry cite; ACs 1–4 in the issue's own wording: (1) the description names every subcommand the published registry carries with a parity test that refuses an absent name; (2) `runner-mapping@1`'s `discovery` row routes by-name codemode invocation as the primary path and describes the search fallback honestly, with the injection test re-pin and RUNNER.md kept single owner; (3) the repro table red→green on a live canary; (4) the diagnosed session's flow re-runs on the new canary without executing the working copy | request | — |
| blast-radius | packages/pi-agentic-workflow — the generic runner tool's description (`workflow-tools.ts:706-737`) and its injection pin (`runner-mapping-injection.test.mjs:109`, which pins the current `discovery` wording — the pin that carried the defect through the #696 gate, so it re-pins the new wording in the same unit); skills/runner-contract — the `runner-mapping@1` block at RUNNER.md:128, whose `discovery` row the bundle injects into every staged `SKILL.md` citing the symbolic form; both of #696's delivery paths (bundle injection + bash seam) verified working and outside the change's surgical path | repository | packages/pi-agentic-workflow/src/extension/workflow-tools.ts:706 |
| lane-collision | surface free — the batch-plan@4 envelope at source revision 579961e7 places #794 on `packages/pi-agentic-workflow` and `skills/runner-contract`, `occupied_by: null` on both, serialized only after #785 which holds no worktree (the binding lane rows are quoted verbatim under Lanes-collision sensor receipt below); #748/#785 occupy the `docs` lane, untouched by this unit | repository | docs/pre-spec/2026-12-03-794-runner-mapping-discovery.md:21 |
| reversibility | reversible — single-PR change to one description string, one owned block and its pinned tests; revert reverts both layers atomically | request | — |

Note outside the table — the two supplementary repository facts the bank's field set cannot carry: the `discovery` row the fix rewrites sits at `skills/runner-contract/references/RUNNER.md:131` inside `runner-mapping@1`, and the wording pin is `packages/pi-agentic-workflow/test/runner-mapping-injection.test.mjs:109`.

## Lane-collision sensor receipt

The `repository` receipt above binds this verbatim slice of the `runner batch-scheduler --json-only` envelope run 2026-12-03 (source revision `579961e7bcf7744590e11fe29caf82e3a8b6eb2a`):

```json
{"surface":"packages/pi-agentic-workflow","occupied_by":null,"issues":[{"number":794,"issue":"pi runner mapping's discovery recipe fails sandboxed-searchably","reason":{"kind":"surface-conflict","detail":"shares the packages/pi-agentic-workflow lane; serializes after #785"}}]}
{"surface":"skills/runner-contract","occupied_by":null,"issues":[{"number":794,"reason":{"kind":"satisfied-inputs","detail":"no open blockers; surface free"}}]}
```

#785 itself shows `occupied_by: null` on that surface with no worktree of its own, so the serialization is advisory order, not a live collision.
