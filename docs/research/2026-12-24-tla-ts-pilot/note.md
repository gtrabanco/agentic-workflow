# TLA-ts pilot — bounded model-checking of two crate stateful surfaces

Unit: [1053 — tla-ts model-checking dogfooding](../../features/1053-tla-ts-model-checking-dogfooding/SPEC.md)
Date: 2026-12-24
Verifier: `bunx tla@0.0.23 <model>.tla.ts` (tla-ts 0.0.23, Bun 1.5.0, Node v26.13.0)

> Re-run 2026-12-25 on `tla@0.0.25` (unmodified models): both verdict blocks reproduce
> exactly and the 0.0.23 per-state tool limit is fixed there — see
> [Re-run on tla-ts 0.0.25](#re-run-on-tla-ts-0025-2026-12-25).

## What was checked

Two bounded `.tla.ts` models sit beside the crate code the models read; both are
unit evidence, never a gate — no entry in the gate inventory, no dependency in any
`package.json`, `bun.lock` byte-identical.

| model | path | what it models |
|---|---|---|
| batch-scheduler | `packages/agentic-workflow/src/batch-scheduler/batch-scheduler.tla.ts` | the lane claim rule: one lane per touched surface — issues sharing a surface serialize in that lane (state = per-claim records; invariants assert AC2's lane-claim clauses; imports the crate's `surfaceKey` read-only) |
| guard | `packages/agentic-workflow/src/guard/guard.tla.ts` | `decideCommand`'s verdict on the bounded command × path domain: environment reads and env-disclosure commands refused, merge commands refused outside the allowlist, everything else allowed |

## Bounded domains and measured state counts

| model | bounded domain | distinct states | depth | exit |
|---|---|---|---:|---:|
| batch-scheduler | 2 lane keys (`skills/alpha`, `packages/beta`) × 2 files × 2 issues — 8 claims over 4 (lane, file) pairs | **81** | 5 | 0 |
| guard | 6 commands × 4 paths | **14** | 3 | 0 |

Verdicts (verbatim, the verdict block of each run):

```text
batch-scheduler.tla.ts
Model checking completed. No error has been found.
217 states generated, 81 distinct states found, 0 states left on queue.
The depth of the complete state graph search is 5.

guard.tla.ts
Model checking completed. No error has been found.
337 states generated, 14 distinct states found, 0 states left on queue.
The depth of the complete state graph search is 3.
```

Both models model-checked clean: **honest null** — the pre-declared exit
"if it adds nothing over the existing suites → archived as research, documented as
such" (issue #1053 S4). No real violation emerged; the evidence is archived here.
The batch row is the folded model's verdict (unit `## Log` F1/E6): the state is a
sorted list of per-claim records, so a duplicate same-lane claim is representable
and `laneExclusivity` / `crossLaneCollisionSurfaces` assert AC2's clauses over real
state; the pre-fold table's 729/7 block named a vacuous run and is superseded.
One count may read 80 on a fingerprint-colliding seed (unit `## Log` E7); the
invariant assertions are seed-independent.

## Bounded limits — no scaling claims (issue #1053 S5)

- The `number` domain TLA-ts enumerates is −3..3 and arrays are ≤3 long; the models
  above fix their own unions of literals instead, and those literals bound the
  search, not a production volume.
- 729 distinct states and 14 distinct states are the reachable sets over the named
  domains only. They verify the claim logic in those bounds; they say nothing about
  the planner's or the guard's throughput, memory, or behaviour outside the bounds.
- A passing run says only that the exported invariants held in every state it
  reached; a rule the models did not export is not tested.
- TLC fingerprints the explored states through a random seed per run, so one
  fingerprint collision merges two states — the batch count read 81 on 8/8
  consecutive runs and may read 80 on a colliding seed; the invariant assertions
  are seed-independent.
- The batch-scheduler model (folded at unit commit `ad3482814`) imports the
  crate's `surfaceKey` and captures the vocabulary's answers at module load;
  per-state calls of imported functions stayed a tool limit on 0.0.23 — fixed in
  0.0.25, see [Re-run on tla-ts 0.0.25](#re-run-on-tla-ts-0025-2026-12-25) below.

## What the runs found about the tool

- `bunx tla@0.0.23 <file>.tla.ts` exits 0 with `Model checking completed. No error
  has been found.` on a passing run, 12 on an invariant violation, 75 when a model
  exports no callable function.
- Calling an imported crate function (`surfaceKey`) from inside a model **or from
  an invariant over the state** made tla-ts 0.0.23 throw `TlaError: A state refers
  to an object of another kind than it holds there.` (exit 255) nondeterministically
  — the crash's probability rises with the explored state count, and the shipped
  default vocabulary's `discoveredRoots` closure is part of the trigger (root-caused
  in the unit's fold, Log F2). The batch model therefore captures the crate's
  answers once at module load (a plain string array), which is the same pure result
  the per-state call computes, and 8/8 consecutive runs exit 0. Recorded as a tool
  limit, not a crate defect.

## Re-run on tla-ts 0.0.25 (2026-12-25)

Both models re-run unmodified with `bunx tla@0.0.25 <model>.tla.ts` (Bun 1.5.0,
Node v26.13.0, same machine as the pilot runs): both verdict blocks reproduce
the 0.0.23 numbers exactly — batch 217 generated / 81 distinct / depth 5 /
exit 0; guard 337 / 14 / 3 / exit 0. The honest-null verdict stands on the
newer verifier unchanged.

- **Fingerprint variance, now quantified by the tool**: 0.0.25 prints the
  collision probability on the count-affecting run — `calculated (optimistic):
  val = 2.5E-16` (guard) and `6.0E-16` (batch) — confirming E7's 81/80 reading
  as a fingerprint collision at negligible probability. The invariant
  assertions stay seed-independent.
- **The 0.0.23 per-state import-call crash is fixed in 0.0.25.** A probe
  variant of the batch model (uncommitted, run in place, then deleted) calling
  the imported `surfaceKey` inside the `vocabularyLanesResolved` invariant on
  every state — the exact E4/F2 trigger that made 0.0.23 exit 255
  nondeterministically — ran 4/4 consecutive runs exit 0 with the same state
  counts (217 / 81 / depth 5). The module-level capture workaround recorded in
  the model header is no longer required on 0.0.25; the committed model keeps
  it because it is version-agnostic and equivalent for a pure read.
- Probe gotcha (run mechanics, not a tool defect): the model must run inside
  the crate tree — a copy in `/tmp` fails `ERR_MODULE_NOT_FOUND` because the
  relative ESM imports pull `config/api.ts` and the schema package.

Consequence for the unit view: the "no scaling claims" limit now rests only on
the bounded-domain design choice (S5), not on a tool crash. With per-state
calls of real crate code working on 0.0.25, the #1054 phase-3 re-trigger
("mature tool ⇒ re-examine") has its first condition met objectively.

## Scope

This note records the pilot's evidence. The CI isolation, `tests/formal/`, job
filters, PR annotations and README rows are execution sibling #1070's own scope.
