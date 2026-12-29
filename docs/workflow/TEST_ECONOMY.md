# Test economy — wall, volume and the runtime matrix (issue #1008)

This page records the measured state of the test estate after the red-gate
repair and the test-economy fold. It owns the measured decisions the unit
landed: the portability subset, the concurrency allowlist, the worker cap, the
coverage baseline and the wall report. The policy values stay with their
declared owners (`scripts/test-concurrency-allowlist.json`, `scripts/coverage-baseline.json`,
`scripts/local-gate.mjs`, `scripts/run-root-suite.mjs`).

## Distributed as product

The same rules ship to target projects through the product surfaces, not only
this repository's own gate:

- `template/docs/workflow/TEST_ECONOMY.md` — the scaffold contract with the
  `test-economy@1` declaration block (gate wall, selective route map, runtime
  portability subset, concurrency audit, coverage baseline/clamp, type-check
  step, in-process CLI seam).
- `template/AGENTS.md` — the documentation-map row and testing-philosophy
  citation that point every copied guide at the page.
- `skills/unit-lane/references/TESTS.md` — the test-step test-economy contract.
- `skills/execute-phase/references/TEST_IMPACT.md` — the fail-closed selective
  gate semantics over `bunx -y @gtrabanco/agentic-workflow@$(awk -F'"' '/"version"/{print $4; exit}' "${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}/npm/node_modules/@gtrabanco/pi-agentic-workflow/package.json") test-impact` and `bunx -y @gtrabanco/agentic-workflow@$(awk -F'"' '/"version"/{print $4; exit}' "${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}/npm/node_modules/@gtrabanco/pi-agentic-workflow/package.json") test-route`.
- `skills/init-workspace/references/BOOTSTRAP_WRITE.md` / `UPGRADE.md` — seeding
  `docs/workflow/TEST_ECONOMY.md` and filling its declaration block from the
  charter answers; unresolved slots remain explicit residuals.

`tests/test-economy-product.test.ts` pins the distribution so the rules
cannot be dogfooded here while missing from the shipped scaffold and skills.

## The repair that unlocked the measurement

Main's red gate was repaired at its owners before any measurement:

- `docs-generate` treats the annex-shaped folder id (`905b-…`) like
  `roadmap-settle` does — no own roadmap row, no NN collision — so the committed
  projection is a fixed point again (`bunx -y @gtrabanco/agentic-workflow@$(awk -F'"' '/"version"/{print $4; exit}' "${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}/npm/node_modules/@gtrabanco/pi-agentic-workflow/package.json") docs-generate --check` exit 0).
- Roadmap feature row 974 is settled to its merged PR `#1005` through
  `ceremony roadmap row-upsert` (`--expect` CAS).
- The projection manifest digest for `runner-invocation-not-shipped` is rebound
  to the bytes `RUNNER.md` carries (issue #723's rule).
- The 5.0.3 train's missing package changelog sections and the four unit-doc
  template stamps are restored so every package's `bun run test` gate is green.
- The branch carries `.changeset/1008-red-gate-publish-tests.md` declaring the
  touched packages, as the content version-parity gate requires.

## Coverage baseline (R2) — recorded clamp

Re-registered by recorded decision (unit 1040 D17) on 2026-12-27 from a live
lcov run per package (`bun test --coverage --coverage-reporter=lcov
--timeout=<package budget> <package test files>`, run from the package
directory); `scripts/coverage-baseline.json` is the machine baseline, and the
clamp measures the line coverage `coverageRows` attributes to real `src/`
(generated `dist/` excluded from the denominator, a cross-package record
attributed to the package that owns its source):

| Package | Lines % | Covered / total | Floor / ideal | Measured wall |
|---|---:|---:|---:|---:|
| `packages/agentic-workflow` | 69.33 | 26890 / 39064 | 80 / 90 | 769.73s |
| `packages/agentic-workflow-schema` | 92.84 | 7968 / 8667 | 80 / 90 | 11.93s |
| `packages/pi-agentic-workflow` | 89.70 | 4538 / 5057 | 80 / 90 | 31.72s |
| `packages/pi-core` | 93.84 | 2749 / 3487 | 80 / 90 | 1.26s |
| `packages/pi-nan-agentic-workflow` | 97.17 | 721 / 742 | 80 / 90 | 5.39s |

Re-recorded at leg 7 (P7, D18): a built `dist/` record now folds back onto
its `src/` module, so a package whose suite executes its build is measured
like any other — `pi-agentic-workflow` and `pi-nan-agentic-workflow` both
entered the table with that fix. The `lines` cell for pi reads the merged
gate measurement; the D17 per-package own-run value (`pi` 74.94%, `pi-core`
78.84%) stays the history.

The clamp (unit 1040, `coverage-diet@1` inside `test-budget`): a surface under
the 80% line floor without a ground-bearing exemption refuses `GATE REJECTION
— coverage-under-floor`; 90% is the ideal a surface aims at; an exemption whose
citation does not resolve refuses `GATE REJECTION — exemption-ungrounded`. The
pre-2026-12-27 snapshot (2026-12-15, bun's text reporter's `% Funcs` / `% Lines`
columns, captured before any clamp) is history, never read. The crate's
all-in-one coverage command is diagnostic only (the 9 shared-state failures
under one process are the isolation the per-file gate provides); the gate's own
per-file run is the correctness surface.

## In-process CLI seam + lazy bin (R3/B1/B2)

`packages/agentic-workflow/bin/agentic-workflow.ts` exports
`run(argv, io)` returning the exit code and writing through the supplied
`io.stdout`/`io.stderr` sinks; the bin's program entry is a thin wrapper that
binds `process.argv`/`process.exitCode`. The runner command table
(`src/runner/runner-commands.mjs`) loads each subcommand module lazily on
dispatch, keeping the closed table, order, help and enumeration contracts
unchanged. The in-process seam is pinned by `test/cli.seam.test.ts`.

The capture is **async-context scoped** (issue #1029, commit 7eb737dec; owner: `packages/agentic-workflow/README.md` § The in-process seam's isolation rule): a
write issued inside the run's own window is routed to the caller's sink; a
foreign write — the host's own stdout traffic (the node test-runner
reporter frames of the fallback runtime included) — passes to the real stdout untouched and is **never
captured** into the machine receipt, exactly as a spawned child never sees
it. The F36 case in `test/workflow-status-sensor.test.mjs` pins both
directions red-first; spawn-based consumers (the pi tools) never shared the
window and need nothing from the guard. The runtime-matrix contract in §
Runtime-matrix dedup runs the seam consumers on bun and the guide's manual
node fallback runtime (the `node --test` per-file fallback, the declared
fallback) — the matrix this guard protects — never the deleted
declared subset (restoring one is a decision of its own unit).

Measured cold start of `bunx -y @gtrabanco/agentic-workflow@$(awk -F'"' '/"version"/{print $4; exit}' "${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}/npm/node_modules/@gtrabanco/pi-agentic-workflow/package.json") runner resolve --json` (three runs, same host):
137–147 ms after the change; the issue's pre-fold measurement was ~237 ms on
this checkout with the eager graph. The heavy `phase-lint` suite standalone
measured 27 s under the lazy bin (issue baseline in the gate's old 4-worker run:
103.9 s; the load-dependent gate number is reported by the gate's wall tail).

## Selective gate (R4/C)

`scripts/local-gate.mjs` wires `test-impact --base <rev>` together with
`scripts/test-route-map.json`: an `empty` verdict skips the test-bearing steps
(the tree-state readers still run — #940); a `targeted` verdict runs the union
of the impact suites and the route-map suites; an unmatched executable path, a
missing/refusing runner, an unreadable map, a route with a missing suite or a
targeted answer naming no suite falls closed to the full gate. The gate prints
which test steps it skipped and why. The pure selection planner
(`computeSelection`) and the fixed-block `parseImpactSuites` parser are pinned
by `tests/local-gate.test.ts`.

## Runtime-matrix dedup (R6/E)

The full corpus runs once on the preferred runtime (`crate-suite-bun`:
`bun run test`). The node fallback steps (`crate-suite-node`,
`schema-node-compat`, `pi-node-compat`) and the declared
`scripts/portability-subset.json` they ran were deleted by unit 1011 (the
runner is bun-only, IR6): the identical corpus runs once under bun and no
second-runtime pass exists. Adding a runtime leg back is a deliberate decision
of its own unit.

## Concurrency and worker pool (R5/D1/D3)

- `scripts/run-root-suite.mjs` passes bun's `--concurrent` only to suites listed
  in `scripts/test-concurrency-allowlist.json`, each carrying its shared-state
  audit; an unlisted suite stays sequential.
- `scripts/local-gate.mjs` raises the default worker cap from 4 to
  `DEFAULT_JOBS_CAP = 6` (one per CPU up to six) under the existing per-suite
  wall-clock killer, memory cap and test timeout. `--jobs auto` still caps from
  the load average.
- Suite-process grouping (running a package's files in one process) was left
  out deliberately: feature 598's per-file isolation is the contract the
  package suites rely on for fixture git identity and temp roots, and the
  selectivity above already removes the duplicated runtime pass.

### Timeout solo retry (issue #1036)

A suite that crosses a declared wall-clock bound (`SUITE TIMEOUT`) or a
per-test bound (`test timed out after …`) under pool load is not counted as a
red on its first attempt: `scripts/run-root-suite.mjs` drains the worker pool
and re-runs that suite alone once with the same declared bounds. A green solo
run is reported `PASS <file> (N.Ns) — solo retry passed after …` and leaves the
gate's exit status unchanged; a deterministic timeout still fails with its
named verdict after the one retry, while assertion failures, bail kills and
`SUITE MEMORY CAP` kills fail immediately without retrying. The retry never
widens a bound — `scripts/test-timeout-allowlist.json` stays the only owner of
declared bounds, with the shared 120 s suite wall and 10 s per-test default —
so a standalone-green suite no longer blocks a push on a loaded host and a
real regression still does. The wall advisory stays report-only.

## Typecheck (R8)

A `typecheck` gate step runs `bun check` in the four TS packages
(`agentic-workflow`, `agentic-workflow-schema`, `pi-agentic-workflow`, `pi-nan-agentic-workflow`);
it depends on `workspace-install` and `schema-build`, is test-bearing, and is
skipped on an empty-impact push like the suites.

## Wall and volume (R9)

`WALL_BUDGET_SECONDS` stays the declared 180 s (§S7). The gate reports its
measured wall and the slowest suites on stderr at completion. Measured full gate
on this head (`bun scripts/local-gate.mjs`, default pool): **PASS — 23 step(s) in
339 s** (the issue's baseline was 840 s; 501 s / 60% below it); the serialized
`--jobs 2` run was also green at 529 s, and both printed the wall line on stderr.
The declared 180 s wall stays a stated budget with its overage reported, not
a quietly loosened number. Test-LOC trend from `bunx -y @gtrabanco/agentic-workflow@$(awk -F'"' '/"version"/{print $4; exit}' "${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}/npm/node_modules/@gtrabanco/pi-agentic-workflow/package.json") test-budget --trend` at this head:

| Surface | production | test | ratio |
|---|---:|---:|---:|
| `packages/agentic-workflow` | 74,102 | 72,278 | 97.54% |
| `packages/agentic-workflow-schema` | 15,923 | 23,458 | 147.32% |
| `packages/pi-agentic-workflow` | 18,600 | 26,168 | 140.69% |
| `packages/pi-nan-agentic-workflow` | 1,610 | 2,724 | 169.19% |
| `scripts` | — | 53,137 | — |

The crate's ratio is flat against the pre-change baseline (97.54%), not worse;
duplicate deletion of the parity suites (R7/F) and the monolith data-table
compression (R7/G) are audited in the unit's decisions with the owner split
per suite; no assertion was weakened or deleted to move a number.

### Safety re-verification and the wall pay-off (this session)

A later sweep re-verified the deletion surface and moved the wall instead:

- **No safe suite deletion found.** The three same-named crate/schema pairs
  (`content-guard`, `doc-retention`, `machine-region-retirement`) and
  `resolve-passes` vs schema's `passes-vocabulary` hold **distinct owners** —
  the schema side pins vocabulary publication, the crate side pins resolution
  behavior — so consolidating them deletes a protection, not a copy. Same for
  pi-nan's `phase-batching` (model-fleet behavior) vs schema's (envelope
  contract). The blanket obligation-tag sweep over the ~244 untagged suites
  raises test LOC against the same budget this page clamps; it moves to a
  deliberate unit, not a silent pass.
- **The wall paid the way the suites were written.** `workflow-status-sensor`
  (47 s → 42 s, 24 spawned CLI runs → in-process seam; its frozen-`PROJECT`
  import-time cwd bug fixed in the sensor itself), `phase-lint` (26 s → 2.3 s,
  ~150 spawns → seam, parity spawns kept), `doc.structure`'s two corpus-wide
  cases now share one corpus read/parse. Same assertions; the spawns that
  remain — bare `--help`, runtime-parity sweeps — are the boundary a seam call
  cannot observe.

## Test utility classes (the deletion ladder)

Volume cuts only on utility, never on coverage. Before any suite is deleted,
compressed or skipped, its cases are classified into these classes; a class
names the verification that actually owns the subject, and only that owner's
copy is kept:

| Class | What it looks like | Utility | Action |
|---|---|---|---|
| **Behavior** | a fixture input produces an observable output (exit code, envelope, artifact bytes), failure paths included | the protection | keep — never a deletion candidate |
| **Owner-duplicate** | a suite case re-verifies a subject whose owner is a dedicated gate step or drift check (e.g. a "live tree" case running the same command a gate step runs) | none — the gate step owns it, and the copy races it under the pool | delete the in-suite copy; the ground cites the gate step that retains it |
| **Mirror** | an assertion restates source text — an import line exists, a literal is spelled, a README count matches | near-none — a rename breaks it, a real regression passes it | keep only where the surface is a declared normative surface (then it belongs to the drift gate, not the suite); otherwise convert to behavior or delete |
| **Golden over own bytes** | a snapshot pins output whose generator the same suite just exercised, with no independent re-derivation | low — it validates yesterday against today | replace with a derived comparison (`--check`/drift) or an expectation stated by the contract, never a stored blob |
| **Trivial-constructor** | asserts an object literal round-trips through its own constructor | none | delete |

The ladder's rule for target projects: **a suite tests behavior on fixtures;
the gate owns the live tree; a drift check owns declared surfaces.** One
subject, one owner, one verification — every other copy is wall and flake, not
protection. A deletion under this ladder cites the class and the retaining
owner in the deletion authority's ground; a case whose class cannot be named
is a behavior case, and it stays.

First applied case (this repo): `docs-generate.test.ts`'s "live tree" case —
the gate step `docs-generated-projection` runs the identical
`docs-generate --check`; the in-suite copy raced it under the worker pool and
flaked the suite red with zero assertion failures. Owner-duplicate, deleted;
its protection lives in the gate step.

### Why the package globs do not run `--bail` or `--only-failures` (this session)

The per-package bun legs (`bun test test/*.test.mjs`) run with
`--parallel=4` — measured: schema 11.7 s → 5.0 s, pi 25.9 s → 8.7 s, with the
per-file module-registry isolation intact (the default under `--parallel`;
`--no-isolate` is the opt-out and stays unset). Two flags were measured and
rejected:

- `--bail` (exit after the first failure) inside a glob hides the remaining
  failures in the same package without shortening the gate — the dispatch
  already stops the *step* at the first red, and a live incident (the merged
  pi-nan recut arriving with eight ladders stale while `dist/` was old) needed
  the full red list to diagnose. An abort that discards seven findings to save
  one suite's tail is a worse failure report, not a faster gate.
- `--only-failures` is an output filter, not a speed change. The root-suite
  runner already emits only the failing suite's output under FAIL lines;
  adding the flag inside the child would only hide the pass tally the
  human reads.

The crate's bun leg keeps `run-root-suite.mjs` (not a bare `bun test`): it
carries the per-file process isolation, the suite wall-clock killer, the RSS
watchdog and the bail-forwarding contract the gate judges (#598/#493); a bare
glob loses those bounds and re-runs the heaviest suites unfenced.
