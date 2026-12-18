# Pre-spec — 1029 runner in-process seam stdout capture (id: 2026-12-18-1029-runner-in-process-seam-stdout-capture)

```text
pre-spec@1
id: 2026-12-18-1029-runner-in-process-seam-stdout-capture
request: "BUG: the runner's in-process seam captures the host's stdout traffic — node --test reporter frames land in the machine receipt. Fixed with an AsyncLocalStorage guard (commit 7eb737dec, rides #1025's PR unshielded); smallest continuation: Verify 7eb737dec's guard lands with #1025, then (a) add a seam regression case pinning "a foreign write inside the window is never captured" to the sensor suite, (b) re-run #1008's R6 portability subset with the guard in place. No schema change; risk standard; single surface (`bin/agentic-workflow.mjs` + 2 consumer suites)."
shape: fix
elicitor: glm
implementer: glm
same-family: one model family on this box — the lane runs elicitation and implementation in the same session by constraint, recorded as the degradation the artifact grammar declares
questions: none — the issue carries the reproducer, the expected behaviour, the blast radius and the reconciliation target verbatim; the relay-legs-or-inline execution question was answered by the owner in chat (recorded as the unit doc's D1), which is an execution-route decision the design/plan steps own, not a pre-spec gap
```

## Checklist — elicitation-checklist@1 rows, applicable families (fix + any)

| field | value | provenance | receipt |
|---|---|---|---|
| reproducer | the seam's stdout swap captures foreign fd-1 traffic inside its install window: under `node --test`, reporter frames (`test:complete` events) landing in a sensor case's window make `parseEnvelope(json)` throw `Unexpected token` — full-suite `node --test` only, deterministic at base 91eb6210d, reproduced by a seam-shaped harness with a foreign write in the window | request | issue #1029 `## Summary` + `## Evidence` (verbatim quote in the unit doc's S-quotes) |
| expected-behaviour | a write issued outside the seam run's async context lands on the real stdout and never enters the captured receipt — a spawned child never sees the host's reporter traffic, so the in-process seam must not either; the guard itself already landed (7eb737dec, carrier #1025 merge d155b9ee6, verified `git merge-base --is-ancestor` on 2026-12-18) and this unit shields it as the seam contract's own named rule with a regression pin | request | issue #1029 `## Why file it` + `## Summary` (verbatim quote in the unit doc's S-quotes); guard source at `packages/agentic-workflow/bin/agentic-workflow.mjs:760-808` read 2026-12-18 |
| blast-radius | the seam's two consumer suites (`packages/agentic-workflow/test/workflow-status-sensor.test.mjs`, `packages/agentic-workflow/test/phase-lint.test.mjs`) and the seam contract suite (`test/cli.seam.test.mjs`); the manual `node --test` per-file fallback the guide documents; no product byte changes — the implementation landed in 7eb737dec | repository | `rg -ln "loadSeam"` over `packages/agentic-workflow/test/` → sensor + phase-lint; `AGENTS.md` § runtime convention (bun-first, `node --test` guaranteed fallback, lines 377-378) |
| lane-collision | none — the only open PR (#1047, `feat/1046-aot-runner-ci`) touches `.github/workflows`, `scripts/compile-surface.mjs`, `skills/runner-contract/references/RUNNER.md` and tests under `tests/`; worktree `feat-1045-runner-crate-typescript` has journal commits only; no open branch touches the seam suites or the bin | repository | `rg -n "in-process seam" docs/fix/1032-profile-demotion-routes/SPEC.md` (0 hits — no open fix claims the seam) + `rg -n "seam" /home/agent/projects/agentic-workflow/.worktrees/feat-1045-runner-crate-typescript/docs -l` over open-worktree unit docs (0 hits) + `.github` PR census run 2026-12-18 in the unit doc's sources.md |
| reversibility | the change reverts as its own diff (one test case + one docs sentence + release-intent surfaces); the guard it pins is already merged and untouched | request | issue #1029 `## Smallest continuation` ("No schema change; single surface"); #1025's content ships inside published canary 5.1.0-canary.20261217.2 |

## Reconciliations the issue itself flagged (recorded, not asked)

- **#1011 (AOT binary)**: the issue worries the rewrite "may supersede the seam's writer entirely". It does not: the compile surface compiles this same bin entry (`scripts/compile-surface.mjs:98` — `entry = "bin/agentic-workflow.mjs"`) and the suites still consume its `run()`; the writer is load-bearing. What #1011 did supersede is **(b)**'s object: `scripts/portability-subset.json` and the gate's node legs were deleted (commit 9a77c5c34; `docs/workflow/TEST_ECONOMY.md` §Runtime-matrix dedup already records the deletion). The R6 re-run therefore reconciles to the surviving matrix — the corpus once on bun plus the guide's manual `node --test` fallback — and the regression pin is what protects that fallback path.
- The issue's `risk standard` verdict is superseded by the classifier's own: `ceremony tier classify --paths` on the two seam suites returns **high** (the sensor suite's fixture teardown carries the `rmSync` capability → `destructive` signal — `packages/agentic-workflow/src/runner/capabilities.mjs:129`). The verdict is the classifier's, never the issue's; the recorded tier decides the ceremony.

## Calibration

- One question maximum here: none earned — every FIX/ANY row was answered by the request, the tree or the forge state above.
- Cross-family: same-family declared (this box runs one family; the degradation is the artifact's own shape, not a hidden assumption).
