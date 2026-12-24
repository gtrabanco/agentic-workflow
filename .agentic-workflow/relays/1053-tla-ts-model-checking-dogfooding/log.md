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

## Incidencia de conducción — despacho duplicado de leg 2 (2026-12-24 14:24–14:37 UTC)

La sesión de la leg 1 despachó su propia leg 2 (14:24:53, sesión `01a2a870`) como acción final de su contrato; la sesión conductora, tras el commit de corrección bunx (592a3fcbe, 14:29), despachó otra leg 2 (14:29:42, sesión `01a2a875`). Dos instancias P2 escribieron concurrently el mismo worktree (batch-scheduler.tla.ts, sin commit).

Resolución (orden del owner: dar prioridad a la leg con la corrección bun): el conductor ordenó parar a `01a2a870` (pre-corrección) — reconoció y hizo standing-down a las 14:36:19 sin escribir ni despachar más; `01a2a875` (post-corrección, ruta bunx tla@0.0.23) continúa como la única leg 2. El fichero batch-scheduler.tla.ts quedó sin commitear y es de la prioritaria.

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
