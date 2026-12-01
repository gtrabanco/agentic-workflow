# Pre-spec — flow-bootstrap-from-issue

```text
pre-spec@1
id: 2026-11-30-757-flow-bootstrap-from-issue
request: "unit-lane --from-issue #757" — the carrier for the /flow bootstrap from a tracked issue: consume unit-route's plan-from-issue route and demote /unit-lane to the internal conductor in pi docs; the requester's words consumed verbatim from the issue (#757)
shape: feature
elicitor: glm5.3-flash (nan)
implementer: glm5.3-flash (nan)
same-family: one-operator authoring session — the lane conduction and this pre-spec ran on the same model; execution tiers may route otherwise at the execute-phase hand-off, never silently here
questions: none — the issue names the actor (the owner typing /flow or /draft), the observable behaviour (the router's plan-from-issue hand-off printed as next:, three enumerated refusal outcomes), the observation commands (agentic-workflow flow 752 and the sibling suites) and the non-goals (Out of scope, four rows); the issue's own open-question table answers the future-row rows it raises; design-tier scoping questions stay the design step's batched ask, which reads this file
```

| field | value | provenance | receipt |
|---|---|---|---|
| user-scenario | The owner types `/flow <issue-number>` or `/draft <issue-number>` with no unit folder yet: the driver consults the router (`computeRoute`), prints the router's own `plan-from-issue` lane invocation as its `next:` and stops — the folder survives nothing invented, the router's answer is the whole bootstrap | request | #757 §Goal + §In scope (first bullet) |
| non-goals | Four rows cut in the issue: no command rename (the two doors keep their names), no /draft semantics change (`--stop-after plan`, `--yes` dropped), no loop/seven-step semantics (#758's decided record), no adapter sources beyond the two the router already resolves | request | #757 §Out of scope |
| observation | `agentic-workflow flow 752` (a roadmap-referenced issue with no folder) prints the router's `plan-from-issue` hand-off (`/unit-lane --from-issue 752`) as `next:` and stops; the identical answer for a fix-index issue names `--fix`; an untracked issue number still refuses `unknown unit` exit 1; with the folder created afterwards `/flow <NN-slug>` resumes (existing AC2 pinned by the same suite) | request | #757 §Acceptance criteria, five rows; suites `packages/agentic-workflow/test/flow.test.mjs` + `packages/pi-agentic-workflow/test/flow-command.test.mjs` |
| lane-collision | No open row targets the bootstrap seam — row 758 (the loop-semantics decision) is done · [#767](https://github.com/gtrabanco/agentic-workflow/pull/767). In-flight neighbours: row 91 (`distributable-ceremony-runner`, the general runner-crate carrier) and row 752 (`pi-delta-verification`, the pi package sensors); neither owns `src/runner/flow.mjs`'s resolve path | repository | docs/ROADMAP.md:123, :221, :226 — statuses read 2026-11-30; `git worktree list` shows no other worktree on this seam |
| reversibility | Yes — the change is runner-crate code + pi-package docs + suites; reversible by reverting its own diff | repository | docs/ROADMAP.md:225 — the unit row this branch carries; no irreversible surface named in request #757 |

Plan-relevant repository fact found while filling this checklist (a correction the plan step carries into the tasks): the SPEC's P2 cites `packages/agentic-workflow/src/draft.mjs`, which does not exist — `/draft` is the same program (`src/runner/flow.mjs`) stopped after the plan (`packages/agentic-workflow/src/runner/flow.mjs:6,152`), so the bootstrap edit lands in `flow.mjs` and the exit-path grammar covers both entries.
