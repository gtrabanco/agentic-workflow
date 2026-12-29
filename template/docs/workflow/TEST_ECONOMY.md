# Test economy — wall, volume and the runtime matrix

> **This is a template.** Copy it to `docs/workflow/TEST_ECONOMY.md` and fill
> the declaration block from your project's real gate, runtimes and commands.
> Delete nothing silently: an undeclared value is a gap to surface, never a
> quiet default.

This page is the project's answer to "how does the test estate stay fast and
trustworthy without weakening an assertion?". It owns the project-declared
values for the rules the workflow applies to every unit's tests. The workflow's
test-integrity rules (no weakened, deleted or skipped assertion; obligation tags;
the justification line; deletion authority; the per-unit test-LOC ladder) are
owned by the workflow's `unit-lane` tests reference and are not restated here.

## Declaration block

Fill every slot; write `none` explicitly where a slot does not apply. The
workflow reads this block as the project's declared contract.

```text
test-economy@1
slot | value
gate command | <the one verification gate command every unit runs>
wall budget seconds | <the declared gate wall in seconds, or none>
preferred runtime | <the runtime that runs the full test corpus>
fallback runtime | <the secondary runtime, or none>
portability subset | <path to the declared fallback subset list, or none>
selective route map | <path to the committed path-to-suite route map, or none>
concurrency allowlist | <path to the audited concurrent-suite list, or none>
coverage baseline | <path to the recorded per-surface coverage baseline, or none>
coverage floor | <the per-surface line floor, or none — the diet clamp's floor is spelled out below>
typecheck command | <the type-check command, or none>
```

## Gate wall and fail-closed execution

- The gate is **fail-closed**: an unmatched path, a refused impact query, an
  unreadable route map, a route naming a missing suite or a targeted answer
  naming no suite runs the **full gate**, never a smaller set. Fewer tests than
  the full suite is reachable only through a matched, committed route that names
  existing suites.
- A selective gate may skip test-bearing steps only when the impact verdict is
  **empty**; tree-state readers (live projections, lineage, carrier lints) always
  run, because they read the checkout the change publishes.
- A **targeted** verdict runs the selected suites and nothing else; the
  selection is printed, never inferred silently.
- The gate reports its measured wall and slowest suites on **stderr** at
  completion, against the declared wall budget. The budget is a declaration, not
  a kill switch: no step is cut short to fit it, and re-declaring the number
  requires a measured decision recorded in the unit or project docs.
- The **type-check** step runs as its own declared gate step (prefer a fast
  dedicated checker when the project's toolchain has one); a green suite is not
  a substitute for type-checking.

## Selective gate

- Derive the affected suites with the runner's impact command:
  `bunx -y @gtrabanco/agentic-workflow@$(awk -F'"' '/"version"/{print $4; exit}' "${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}/npm/node_modules/@gtrabanco/pi-agentic-workflow/package.json") test-impact --base <rev>`.
- Resolve the minimal route for a changed path with the runner's planner:
  `bunx -y @gtrabanco/agentic-workflow@$(awk -F'"' '/"version"/{print $4; exit}' "${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}/npm/node_modules/@gtrabanco/pi-agentic-workflow/package.json") test-route --check <path>` and the committed route map the declaration
  names.
- Union the impact set and the route-map suites for a targeted run; any
  unmatched/refused/unreadable answer falls back to the full gate.
- The route map is a normative surface: extend it deliberately when a new file
  pattern lands; a stale route is a coverage defect, never a silent saving.

## Runtime matrix

- The **preferred runtime** runs the **full corpus**.
- The **fallback runtime** runs only the explicit, declared **portability subset**
  named in the declaration block; the subset keeps the portability-meaningful
  suites (CLI boundary, drain, envelope parity, resolution) without paying for a
  second full pass.
- Adding or removing a suite in the subset is a deliberate decision recorded
  where the project records decisions; it is never a silent coverage change.
- A fallback step keeps its own build/type-check/final checks beside the subset
  run; only the redundant full-corpus pass is deduplicated.

## Concurrency and the worker pool

- Execute test cases concurrently only on **audited** suites — a suite enters the
  concurrency allowlist only with a recorded shared-state audit (no shared temp
  root, no module-level mutable state, no sequential dependency between cases).
  Unlisted suites stay sequential.
- The gate's worker pool is bounded from CPU/load, under the existing per-suite
  wall-clock killer, memory cap and per-test timeout watchdogs.
- Do not trade per-file isolation for speed unless a recorded decision says the
  isolation contract can move; per-suite reporting and the fixture identity stay
  intact.

## Coverage baseline and clamp

- Capture a per-surface **coverage baseline** before any optimization or test
  reduction, recording the exact command and the measured function/line numbers.
- The **clamp** is non-decreasing: a package or surface whose coverage falls
  below the recorded baseline is a finding until the unit's evidence states why
  the coverage moved and the baseline is re-recorded by decision.
- Coverage is a guardrail beside the obligation tags, never a replacement for
  them: an assertion is not deleted to move a line-coverage or test-LOC number.

## Coverage floor (`coverage-diet@1`)

The second diet clamp is a **coverage floor**, and like the ratio ladder it is
fail-closed: a surface under the floor with no grounded exemption never passes.
The rules page for tests (owner: the workflow's `unit-lane` tests reference)
restates this contract's fixed grammar block; this page declares the floor a
project fills in.

- **80% line floor / 90% ideal** — per surface, measured over real `src/`
  only: generated `dist/` is excluded from the denominator. The floor is a
  floor, never a target to prune toward; the ideal is what a surface aims at,
  not a gate.
- **One receipt carries both clamps** — the ratio verdict (the per-unit test
  ladder) and the coverage verdict (each surface's lines %, floor, ideal and
  exemption state) compose into a single receipt; pruning tests cannot break
  the floor and adding code cannot break the ratio ceiling.
- **Ground-bearing exemptions** — a surface under the floor lodges an
  exemption in `packages/<pkg>/coverage-exemptions.json` naming the surface,
  the cited lines or class, one ground from the closed
  `COVERAGE_EXEMPTION_GROUNDS` vocabulary (owner:
  `packages/agentic-workflow-schema/src/vocabularies.ts`) and the evidence that
  justifies it. A citation that does not resolve against the tree refuses —
  no coverage-coupon pass.
- **Migrating under the floor** — a tree that was green before the clamp lands
  can go red, and that is the law's fail-closed posture, not a bug: add the
  missing tests or lodge a grounded exemption (a `recorded-decision` ground
  citing the recorded decision). The fix is never to lower the floor, delete
  the step or silence the step.

The floor's two refusals are fixed traces — the gate prints the type line and
returns the route:

```text
coverage-diet@1
kind | shape | what it orders
floor | 80% lines per surface | a surface's measured line coverage over real `src/` (generated `dist/` excluded from the denominator) at or above 80%, with 90% the ideal; an under-floor surface with no grounded exemption refuses fail-closed and never exits 0
exemption | ground-bearing | an exemption names the surface, the cited lines or class, and one ground from `COVERAGE_EXEMPTION_GROUNDS` (owner: `packages/agentic-workflow-schema/src/vocabularies.ts`) with the evidence that justifies it; a citation that does not resolve against the tree refuses — no coverage-coupon pass
compose | two clamps on one receipt | one receipt carries the ratio verdict (the existing ladder) and the coverage verdict; pruning tests cannot break the floor and adding code cannot break the ratio ceiling

GATE REJECTION — coverage-under-floor
Reason: <a surface is under the 80% line floor with no grounded exemption>
Return route: <add the missing tests, or lodge a grounded exemption in packages/<pkg>/coverage-exemptions.json>

GATE REJECTION — exemption-ungrounded
Reason: <the exemption cites no ground, or its citation does not resolve against the tree>
Return route: <fix the citation or delete the exemption>
```

## In-process CLI seam and lazy loading

- A project with a CLI entry point can export an in-process dispatch seam —
  `run(argv, io)` returning the exit code and writing through capturable output
  sinks — while the executable remains a thin wrapper binding the process argv
  and exit code.
- Suites call the seam in-process and keep the **exact same CLI-boundary
  assertions** (exit code + stdout/stderr block); they never weaken a boundary
  assertion to gain speed.
- Load each subcommand's module lazily when it is dispatched, keeping the closed
  command table, order, help and enumeration parity contracts unchanged.
- The seam's stdout capture is scoped to its own async context: a foreign write
  inside the seam's window is **never captured** — the shipped rule's guard is
  this contract's pin — and the captured bytes stay identical to a spawned run's, because
  a spawned child never sees the host's stdout traffic either. Pin the rule by
  regression (a timer-scheduled foreign write inside the window, then strict
  parse/stdout assertions in both directions).
- Any file- or socket-mutating path introduced by the change runs in scratch
  first; side effects on the live tree are disclosed and cleaned.

## Measured record

Record the measured outcome here and update it in the same change that moves it:

| Surface | Coverage (funcs / lines) | Test:source ratio | Measured wall |
|---|---:|---:|---:|
| `<surface>` | `<% / %>` | `<ratio>` | `<seconds>` |

The coverage columns are measured against the declared floor and ideal; an
under-floor surface either closes its gap or carries a grounded exemption.

The per-unit test-LOC ladder trend is measured by `bunx -y @gtrabanco/agentic-workflow@$(awk -F'"' '/"version"/{print $4; exit}' "${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}/npm/node_modules/@gtrabanco/pi-agentic-workflow/package.json") test-budget --trend`;
the baseline above is the clamp, never a target to prune toward.

## Test utility classes (the deletion ladder)

Volume cuts only on utility, never on coverage. Before any suite is deleted,
compressed or skipped, classify its cases; only the verification that owns the
subject is kept:

| Class | What it looks like | Action |
|---|---|---|
| **Behavior** | a fixture input produces an observable output, failure paths included | keep — never a deletion candidate |
| **Owner-duplicate** | re-verifies a subject whose owner is a dedicated gate step or drift check | delete the copy; cite the retaining owner |
| **Mirror** | restates source text (an import line, a literal, a README count) | keep only for declared normative surfaces; otherwise convert to behavior or delete |
| **Golden over own bytes** | pins output the same suite just produced, without independent re-derivation | replace with `--check`/drift comparison or a contract-stated expectation |
| **Trivial-constructor** | an object literal round-trips through its own constructor | delete |

The ladder's rule: **a suite tests behavior on fixtures; the gate owns the
live tree; a drift check owns declared surfaces.** One subject, one owner, one
verification. A deletion cites the class and the retaining owner; a case whose
class cannot be named is a behavior case, and it stays.
