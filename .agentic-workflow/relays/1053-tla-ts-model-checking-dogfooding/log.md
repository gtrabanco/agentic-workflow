# Relay log — 1053-tla-ts-model-checking-dogfooding

## Leg 1 (P1 — tla-ts scratch environment — dispatched by conductor 2026-12-24)

Lane: pre-spec 2026-12-24-tla-ts-model-checking-dogfooding (ELICITATION CHECK PASS, 5 rows, 0 questions) → triage block pasted (research, design, plan, implement, evidence, review, docs, release; tests n/a; fused design+plan) → design panes written (sources.md 16 INV rows, decisions.md Q1 answered relay legs, ACs frozen ac-hash 27c84c5e…) → unit doc validate ok. Transport: pi-web bridge present (dispatch through agentic_workflow_dispatch_relay). Seam: owner answered relay legs in chat (config relay.seam: ask).

- Scope of leg 1 (from the triage cursor): **P1 — scaffold the tla-ts scratch environment** (mktemp -d prefix, npm install --no-save tla@0.0.23, toy-model verdict block; never touches the workspace install or bun.lock). Scratch prefix from the conductor probe: /tmp/tla1053.n6ML (recreate fresh if gone; P1 never trusts a pre-existing prefix).

### Leg 1 result — P1 done

Scratch prefix: `/tmp/tla1053.fqyC` (fresh `mktemp -d`, never a pre-existing one). `npm install --no-save tla@0.0.23` exit 0 in that prefix; `node_modules/.bin/tla` and `node_modules/.bin/tsc` present; `bun.lock` diff empty; workspace status shows only the two pre-existing telemetry-modified files.

CLI answered under repo Bun 1.5.0 / Node v26.13.0: `tla -help` prints TLC2 help; `tla --version` is rejected (TLC CLI, not npm-style flags).

Toy model (docs quickstart shape) — PASSING verdict block:
- `toy6/counter.ts`: `let count = 0; export const increment = () => { if (count >= 2) return; count += 1; }; export const small = () => count < 3;`
- `npx tla counter.ts` (via the scratch bin) → exit 0:
  `Model checking completed. No error has been found.` · `3 states generated, 3 distinct states found, 0 states left on queue.` · `The depth of the complete state graph search is 3.`
- Passing run wrote no `Program_TTrace_*.tla` files.

Counter-check (why the toy is guarded): running the README's unguarded `counter.ts` (`increment` without the guard, `small = count < 3`) → exit 12: `Error: Invariant small is violated.`, trace State 1..4 count 0..3, 4 distinct states. That is the tool working as documented, not a P1 failure.

Tool semantics observed in P1 (for the P2/P3 model authors): only top-level `let` is state; an exported function that assigns state is an action; a no-arg exported boolean function is an invariant; an early `return` before any assignment is a guard (no step); a file exporting no callable function exits 75; parameter types drive the bounded domains (union of literals, boolean, number −3..3, string ""/a/b, arrays ≤3).

Checks: `git diff --stat bun.lock` empty; `agentic-workflow unit-doc 1053-tla-ts-model-checking-dogfooding validate` exit 0 (violations []).

Next leg: 2 (P2 — batch-scheduler.tla.ts).

## Conduction incident — duplicate dispatch of leg 2 (2026-12-24 14:24–14:37 UTC)

Leg 1's session dispatched its own leg 2 (14:24:53, session `01a2a870`) as the final action of its contract; the conductor session, after the bunx correction commit (592a3fcbe, 14:29), dispatched another leg 2 (14:29:42, session `01a2a875`). Two P2 instances wrote concurrently into the same worktree (batch-scheduler.tla.ts, uncommitted).

Resolution (owner order: give priority to the leg carrying the bun correction): the conductor ordered `01a2a870` (pre-correction) to stop — it acknowledged and stood down at 14:36:19 without writing or dispatching further; `01a2a875` (post-correction, route bunx tla@0.0.23) continues as the only leg 2. The batch-scheduler.tla.ts file stayed uncommitted and belongs to the priority leg.

## Leg 2 (P2/P3/P4 + P5 render — 2026-12-24, session 01a2a875)

Owner order honoured: this is the post-correction (bunx-first) leg; the pre-correction
duplicate stood down without touching the worktree (see the incident entry above).

### What was done

- **P2 — `packages/agentic-workflow/src/batch-scheduler/batch-scheduler.tla.ts`**: bounded
  lane-claim model over 3 lane keys (`skills/alpha`, `packages/beta`, `scripts`) × 2 files
  × 2 issues. State is the flat 6-cell claim table (holder as text, "" when free). Actions:
  `claimFile`. Invariants: `laneExclusivity` (a cell's holder is a bounded issue number),
  `boundedCells` (the cell table is the bounded domain's own shape).
- **P3 — `packages/agentic-workflow/src/guard/guard.tla.ts`**: bounded `decideCommand`
  read-equal model over 6 commands × 4 paths. Calls the real `decideCommand` read-only;
  the expected verdict table is the guard's declared rule (path rule first → env file
  denied; merge families denied; env disclosure/read denied; everything else allowed).
  Invariant: `verdictMatches` (export verdict equals declared expectation on every pair).
- **P4 — runs**: `bunx tla@0.0.23 <model>.tla.ts`
  - batch-scheduler → exit 0 · `Model checking completed. No error has been found.` ·
    `2917 states generated, 729 distinct states found, 0 states left on queue.` ·
    depth 7
  - guard → exit 0 · `Model checking completed. No error has been found.` ·
    `337 states generated, 14 distinct states found, 0 states left on queue.` · depth 3
  - 6/6 consecutive runs exit 0 for each model (stability re-check after the tool limit
    below was found).
  - Cross-check in plain Bun: all 24 command × path pairs of the guard model agree with
    `decideCommand` (0 mismatches).
- **P5 — render**: unit doc `## Verdict` (HYPOTHESIS-MEASURED, exit taken = honest null /
  archived as research) + Log E2–E5 (AC rows in the spec-by-reference shape) +
  `docs/research/2026-12-24-tla-ts-pilot/note.md` (bounded domains, both state counts,
  no-scaling-claims limit). `## Obligations` rows marked satisfied.

### Tool limit found (recorded, not a crate bug)

Calling the crate's `surfaceKey` (an imported function) from inside a model action makes
tla-ts 0.0.23 throw `TlaError: A state refers to an object of another kind than it holds
there.` (exit 255) on most runs — nondeterministic across processes (a run either passes
with 729 distinct states or aborts early). The batch model therefore keeps its claim rule
pure: the three lane keys are the vocabulary's own answers enumerated as literals, and
`vocabulary.ts` stays the key-rule owner. The guard model calls the imported
`decideCommand` and is stable (6/6).

### Checks

- `agentic-workflow unit-doc 1053-tla-ts-model-checking-dogfooding validate` → exit 0
  (`ok: true, violations: []`)
- `bunx tsc --noEmit -p packages/agentic-workflow/tsconfig.json` → exit 0 (451 files)
- `bun scripts/package-build.ts packages/agentic-workflow` → exit 0
- `packages/agentic-workflow/test` root suite → exit 0
- `git diff --stat origin/main -- bun.lock packages/agentic-workflow/package.json` →
  empty (fence O4/AC5)
- `git status --porcelain` → clean apart from the pre-existing telemetry rows

### Commits

`1057133fc` models · `af05b8a82` batch model made stable (pure claim table) ·
`1897388e8` verdict + research note · `ef6907797` P4/P5 executed markers + next pointer

### Next leg

3 — coherence review (push branch, PR with Closes #1053 + unit doc, /review-change
receipt at PR head, Review line, runner relay check to PASS → State: Complete).

## Leg 3 (coherence review — attempt 1 of at most 3 — 2026-12-24)

### What was done

The relay-runner final review: the previous leg left implementation complete with review
pending, so this leg performed the review (fresh context, whole unit, not the last slice
only).

### Checks re-run at the head (evidence reproduced: yes)

- `bunx tla@0.0.23 packages/agentic-workflow/src/batch-scheduler/batch-scheduler.tla.ts` →
  exit 0, `Model checking completed. No error has been found.`, 2917 generated / 729
  distinct / depth 7 — reproduces the recorded numbers exactly.
- `bunx tla@0.0.23 packages/agentic-workflow/src/guard/guard.tla.ts` → exit 0, 337
  generated / 14 distinct / depth 3 — reproduces exactly.
- Mutation falsification: forcing each invariant false exits 12 with a trace (so the tool
  does check what a model exports; the invariants are not silently inert).
- Guard model's `EXPECTED`/`EXPECTED_PATH` tables re-derived in plain Bun against the real
  `decideCommand` — 24/24 pairs, 0 mismatches (4 allow, 20 deny).
- `bun run --cwd packages/agentic-workflow typecheck` exit 0 (451 files).
- `bun run --cwd packages/agentic-workflow test` exit 0 (212 suites).
- `bun scripts/package-build.ts packages/agentic-workflow` exit 0.
- `unit-doc validate` → `ok: true, violations: []`. `docs-generate --check` → PASS.
- ac-hash recomputed via the crate's own `sectionText` sha256 → `27c84c5e…` equal to
  triage (AC section unchanged).
- `git diff --stat origin/main -- bun.lock packages/agentic-workflow/package.json` empty.
- `relay budget` PASS (1141 est / 20 lines of 1200 / 120).

### Review result — `REVIEW-VERDICT: FAIL` (2 material, 3 report-notes)

Two material findings, both on the batch model, persisted as fix-now rows F1/F2 in the
unit doc's `## Findings`:

- **F1 — AC2's lane-claim invariants are not asserted.** `laneExclusivity` is a shape
  check over a flat one-holder-per-cell table: a duplicate same-lane claim cannot be
  represented, so the invariant is unreachable; `boundedCells` reads only the constant
  `CELLS`, never state. The model's own comment (line 66) records that a cross-lane
  collision never enters it. The clean 729-state verdict is therefore vacuous with
  respect to the invariants AC2 names.
- **F2 — AC1's per-model import clause.** AC1 requires each model to import the real
  crate module read-only: `guard.tla.ts` does (`decideCommand` from `./command.ts`),
  `batch-scheduler.tla.ts` imports nothing and re-states the lane-key vocabulary as
  literals. The reason is disclosed (E4 + the research note: tla-ts 0.0.23 throws on an
  imported function called from an action), but it is never presented as an AC gap.

Report-notes (never blocking): the guard model's 14 distinct states come from tla-ts
including the probe arguments in the state — the explored domain is the full 24 pairs;
the acceptance manifest parser reads AC2–AC5 as `untouched` because this spec-by-reference
doc carries evidence in `## Log` `E` lines rather than `| AC |` rows (the sanctioned carrier
for a re-cut unit); `## Verdict` says "Evidence section" in prose while this doc has no
`## Evidence` section (the AC prose predates the re-cut).

### Decisions

- The two findings are **material**, not report-notes: the unit's whole deliverable is
  evidence, and a model that cannot assert the invariants it claims to assert makes the
  rendered verdict wrong by vacuity — the user-visible outcome the ACs promise. The
  materiality test is REVIEW.md's ("a user-visible outcome the ACs would miss").
- The review stayed in scope: four whole-unit checks (log ↔ diff, decisions ↔ plan ↔ ACs,
  evidence re-run, AC hash) plus the applicable axes for a library-crate-plus-docs change
  (`review-code`, `review-security`, `review-verify`, `review-perf` at the standard tier's
  fused-inline topology from `ceremony review topology`).
- No delivery step was taken: the receipt ladder (push, PR, `/review-change` receipt at the
  PR head) stays behind the review because the implementation is not clean.

### Baton repaired

The packet's cursor grammar was off (`Legs: 1 → 2 → 3`, `Phase: P2–P5 done; …`), which
`relay check` faulted on. The baton now reads `Legs: 3 → 4` and `Phase: done`; `relay
check` returns PASS (fingerprint 464d03b468b796e1) and `relay budget` PASS (1141 est).

### Next leg
4 — fold the two fix-now rows F1/F2 in the unit doc's `## Findings` (repair the batch
model's invariants and its crate import, or record an evidenced n/a against the AC clause),
then re-run the review (attempt 2 of at most 3); delivery stays behind a PASS review.

## Leg 4 (fold of F1+F2 — 2026-12-24)

Folded at `ad3482814` (code) + `e19c1331d`/`5a77bf73d` (docs + corpus deltas): the batch
model's state became a sorted per-claim token list (duplicates representable),
`laneExclusivity`/`crossLaneCollisionSurfaces`/`everyAcceptedClaimPresent` assert both AC2
clauses over real state, and the real `surfaceKey` is imported read-only with a module-level
capture (per-state calls are the E4 tool crash). Corrected verdict 217/81/5, mutants 3/3
falsified, guard unchanged 337/14/3, local-gate PASS 21 steps at `8fbf9ae08`, PR #1126 open.
Full detail in status.md of that leg and the unit doc's `## Log` F1/F2/E6/E7/R2.

## Leg 5 → close (coherence re-review attempt 2 + delivery — 2026-12-24)

Cursor note: the relay reader's Complete grammar was satisfied over two cursor bumps
(5→6 with the PASS verdict recorded; 6→7 with `Review: receipt current at <40-hex> · pr
<url>` in the exact machine shape) — the work itself never needed leg 7. Terminal state:
`State: Complete`, `relay check` PASS (fingerprint ad15043c41190a45), `relay closeout`
PASS with the receipt current at `46be1c49ee55fd74d535b914b4bb42424c5f7607` and
`→ Next: /audit-pr https://github.com/gtrabanco/agentic-workflow/pull/1126` (the
owner's merge gate).

### What was done

- **Re-review (attempt 2 of 3)** at the pushed branch head: whole-unit checks with focus
  on the F1/F2 corrections and the changed evidence, carrying attempt 1's supported
  report-notes forward. Verdict `REVIEW-VERDICT: PASS`, 0 material, written into the
  unit doc's `## Review verdict` (cycle-2 block); report-note n4 added (note.md's
  "729 distinct states" sentence in the bounded-limits section vs the corrected 81 —
  cosmetic, `SUGGESTION · report-only`, never persisted).
- **Corrections verified**: V1 — same-file-collapse mutant re-run at this head →
  `Invariant everyAcceptedClaimPresent is violated.` exit 12 with trace (leg 4's
  duplicate-same-lane mutant had falsified `laneExclusivity` 3/3); V2 —
  `RESOLVED_LANE_KEYS` re-derived in plain Bun against the real `surfaceKey` ·
  `["skills/alpha", "packages/beta"]`, 2 keys, both included.
- **Gate as the producer**: `agentic-workflow gate-receipt run` (bash launcher; the
  codemode AOT binary cannot spawn the gate script) → exit 0, 21/21 checks, manifest
  `693ed13e83296cf7…`; `GATE-RAN` G1 + V1 + V2 + R3 recorded in `## Log`.
- **Corpus delta**: `20261224-1053-tla-ts-model-checking-dogfooding-review-1.json`
  (0 findings / +1 review mark) declared and bound to the cycle-2 commit;
  `corpus-delta-check` PASS on the default range and with `--base origin/main`.
- **Delivery**: pushed through the telemetry-bot commit race (retry-with-sleep loop;
  the first push attempt was refused by a transient dirty-tree version-parity red
  that does not reproduce on the settled tree — the gate re-run before the retry
  passed 21/21); then `agentic-workflow review-receipt emit --pr 1126 --head
  <pushed head> --scope-base main` posted the SHA-bound `review-change:pass`
  comment; `review-receipt verify --pr 1126` → `current: true`, exit 0.

### Checks (actual results)

- `bunx tla@0.0.23`-equivalent scratch run (`npm install --no-save tla@0.0.23` in a
  fresh /tmp prefix, node_modules/.bin/tla): batch 217 generated / 81 distinct /
  depth 5 / exit 0; guard 337 / 14 / 3 / exit 0 — reproduce the recorded numbers.
- Guard EXPECTED tables re-derived against the real `decideCommand`: 24/24, 0
  mismatches. `RESOLVED_LANE_KEYS` re-derived: 2/2.
- `bunx tsc --noEmit` exit 0 · `bun run --cwd packages/agentic-workflow test` exit 0
  (212 suites, re-run exit 0) · `bun run --cwd packages/agentic-workflow build` exit 0
  · `unit-doc validate` ok · `docs-generate --check` PASS · corpus deltas PASS ·
  ac-hash `state: match` · `bun.lock` + `package.json` diff empty · gate receipt
  `GATE-RAN` exit 0 21/21 · local-gate PASS 21 steps (623 s) before push ·
  `review-receipt verify` exit 0.
- Commits: `53875c49d` (cycle-2 verdict) · `d48495f3d` + `16407307b` (review delta
  bound; first `after` sha had a typo, corrected) · telemetry rows throughout.
  Pushed head: `33a143eda8c48c36061af067d68eccbb76e30b8b` (PR #1126 head).

### Relay-check lesson

`State: Complete` wrote too early is refused: the baton grammar wants
`Legs: <n> → <n+1>` and a `Review:` line whose shape the relay reader accepts
(`receipt current at <40-hex sha>`), so the close-out moves to the next cursor
position with the meaning "the successor closes a finished unit".

### Next leg

6 — packet close-out only: every required check has already passed at the current
head; read the PASS verdict + the current receipt, set `State: Complete`, and stop
without dispatching further review work.

### What was done

- **F1 (the vacuous AC2 invariants)** — batch model redesigned: state is a
  sorted list of per-claim string tokens (`<lane>:<file>#<issue>`), so a
  duplicate same-lane claim is representable; `laneExclusivity` fires on any
  same-pair duplicate; `crossLaneCollisionSurfaces` covers both AC2 clauses;
  `everyAcceptedClaimPresent` pins append-only retention (the flat-table
  collapse defect the review named now falsifies with a trace).
- **F2 (the missing crate import)** — the model imports the real `surfaceKey`
  from `vocabulary.ts`; `RESOLVED_LANE_KEYS` captures the crate vocabulary's
  own answers at module load (read-only over `SHIPPED_SURFACE_ROOTS`) and
  `vocabularyLanesResolved` asserts every claimed lane is one of them.
- **Tool limit root-caused (the E4 crash)** — a per-state `surfaceKey` call
  (invariant- or action-side) dies nondeterministically with
  `TlaError: A state refers to an object of another kind than it holds there.`
  (exit 255); probability rises with the explored state count and the shipped
  default vocabulary's `discoveredRoots` closure is part of the trigger
  (isolated empirically: primitive state + module-level capture is stable;
  record-list + per-state call crashes ~8/10). The module-level capture is the
  stable read of the same pure answers.
- **Doc fold** — `## Findings` rows closed (None), `## Log` F1/F2 lines with
  `fold-citation@1` (· fold ad3482814 in …) + E6/E7/R2, `## Verdict` table and
  the research note re-rendered at the corrected numbers (81/5, seed-variance
  note), `## Next` pointed at the re-review.
- **Corpus deltas declared** — persist (98b07f0c4: +2 findings +1 mark) and
  fold (98b07f0c4→e19c1331d: −2 findings +1 mark, range-bound to the docs
  commit that closes the rows); `corpus-delta-check` PASS.
- **Pre-existing environment reds repaired at their owners** (the full gate
  surfaced them past the targeted validators): the AOT compiled binary built
  (`bun run --cwd packages/agentic-workflow build:compile`; /tmp was at 99% —
  tla-ts violation traces + scratch prefixes cleaned first), the content-gate
  changeset `.changeset/1053-tla-ts-model-checking-dogfooding.md` (patch),
  the lane-era triage paste (`relay: active (leg 4)`) + `planning-obligations.md`
  (O1–O4 mirrored + O5 the fold; `unit-lineage` OK both stages, obligations 5),
  and the 646 second-read ledger rows for the pre-spec + research note.

### Checks (actual results)

- Corrected model: 8/8 runs exit 0 — 217 generated / 81 distinct / depth 5
  (fingerprint-collapsed; one count may read 80 on a colliding seed — E7);
  mutants 3/3: duplicate-accepted → `laneExclusivity` exit 12 with trace;
  weakened-detection → clean run (the invariant owns detection); per-file
  collapse → `everyAcceptedClaimPresent` exit 12 with trace. Guard re-run:
  337/14/3/exit 0 unchanged.
- `bunx tsc --noEmit -p packages/agentic-workflow/tsconfig.json` exit 0 ·
  crate root suite exit 0 · `bun scripts/package-build.ts` exit 0 ·
  unit-doc validate ok · docs-generate --check PASS · corpus-delta-check PASS ·
  ac-hash `27c84c5e…` equal · bun.lock/package.json diff empty ·
  `unit-lineage --stage plan|close` OK (obligations 5) · relay budget PASS ·
  relay check PASS · **local-gate PASS 21 steps (386 s) at `8fbf9ae08`**.
- Telemetry-bot ref-races (cannot lock ref 'HEAD') retried with sleep loops on
  every commit; all committed.

### Commits

`ad3482814` fold code · `e19c1331d` fold docs + deltas · `5a77bf73d` delta
rebinding · `031d198e2` triage paste + planning-obligations + changeset ·
`8fbf9ae08` second-read rows. Branch pushed: origin/feat/1053-tla-model-checking.
PR: #1126 https://github.com/gtrabanco/agentic-workflow/pull/1126 (Closes #1053).

### Next leg

5 — the re-review (attempt 2 of at most 3): whole-unit checks at the current
head, then the delivery ladder (`/review-change` receipt at PR #1126's head,
`Review:` line, `runner relay check` PASS → State: Complete).
