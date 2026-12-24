# TLA-ts pilot — bounded model-checking of two crate stateful surfaces

Unit: [1053 — tla-ts model-checking dogfooding](../../features/1053-tla-ts-model-checking-dogfooding/SPEC.md)
Date: 2026-12-24
Verifier: `bunx tla@0.0.23 <model>.tla.ts` (tla-ts 0.0.23, Bun 1.5.0, Node v26.13.0)

## What was checked

Two bounded `.tla.ts` models sit beside the crate code the models read; both are
unit evidence, never a gate — no entry in the gate inventory, no dependency in any
`package.json`, `bun.lock` byte-identical.

| model | path | what it models |
|---|---|---|
| batch-scheduler | `packages/agentic-workflow/src/batch-scheduler/batch-scheduler.tla.ts` | the lane claim rule: one lane per touched surface — issues sharing a surface serialize in that lane |
| guard | `packages/agentic-workflow/src/guard/guard.tla.ts` | `decideCommand`'s verdict on the bounded command × path domain: environment reads and env-disclosure commands refused, merge commands refused outside the allowlist, everything else allowed |

## Bounded domains and measured state counts

| model | bounded domain | distinct states | depth | exit |
|---|---|---|---:|---:|
| batch-scheduler | 3 lane keys (`skills/alpha`, `packages/beta`, `scripts`) × 2 files × 2 issues | **729** | 7 | 0 |
| guard | 6 commands × 4 paths | **14** | 3 | 0 |

Verdicts (verbatim, the verdict block of each run):

```text
batch-scheduler.tla.ts
Model checking completed. No error has been found.
2917 states generated, 729 distinct states found, 0 states left on queue.
The depth of the complete state graph search is 7.

guard.tla.ts
Model checking completed. No error has been found.
337 states generated, 14 distinct states found, 0 states left on queue.
The depth of the complete state graph search is 3.
```

Both models model-checked clean: **honest null** — the pre-declared exit
"if it adds nothing over the existing suites → archived as research, documented as
such" (issue #1053 S4). No real violation emerged; the evidence is archived here.

## Bounded limits — no scaling claims (issue #1053 S5)

- The `number` domain TLA-ts enumerates is −3..3 and arrays are ≤3 long; the models
  above fix their own unions of literals instead, and those literals bound the
  search, not a production volume.
- 729 distinct states and 14 distinct states are the reachable sets over the named
  domains only. They verify the claim logic in those bounds; they say nothing about
  the planner's or the guard's throughput, memory, or behaviour outside the bounds.
- A passing run says only that the exported invariants held in every state it
  reached; a rule the models did not export is not tested.

## What the runs found about the tool

- `bunx tla@0.0.23 <file>.tla.ts` exits 0 with `Model checking completed. No error
  has been found.` on a passing run, 12 on an invariant violation, 75 when a model
  exports no callable function.
- Calling an imported crate function (`surfaceKey`) from inside a model action made
  tla-ts 0.0.23 throw `TlaError: A state refers to an object of another kind than it
  holds there.` (exit 255) on most runs — nondeterministic across processes. The
  batch model therefore keeps its claim rule pure: the three lane keys are the
  vocabulary's own answers enumerated as literals, and the vocabulary stays the
  owner of the key rule. Recorded as a tool limit, not a crate defect.

## Scope

This note records the pilot's evidence. The CI isolation, `tests/formal/`, job
filters, PR annotations and README rows are execution sibling #1070's own scope.
