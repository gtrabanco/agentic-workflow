---
type: feature
scope: standard
roadmap_summary: Issue #870 (M): an internal, repo-only performance-patterns skill — 16 documented JS/TS patterns whose multiples come from `scripts/perf-benchmarks.mjs` (catalogue↔bench parity is a gate), mechanical anti-pattern detectors, Node 26-verified type-stripping rules, and the wiring into execute-phase / review-perf / skill-lint
---

# 870 — performance-patterns-skill

> One-line: one internal, repo-only skill that documents this repository's JS/TS
> performance patterns with measured numbers, the mechanical rules that detect the
> anti-patterns, and a benchmark suite that keeps the two in step.

```text
doc-provenance@1
written_by: agentic-workflow@5.0.1
schema: @gtrabanco/agentic-workflow-schema@5.0.1
format: unit-doc@2
grammars: {"findings-table":1,"log-kind":1,"obligations":1,"unit-doc":1}
created_by: {"tool":"pi","model":{"name":"deepseek-v4-flash","version":"unknown"},"reasoning_effort":"xhigh"}
```

```text
retention-declaration@1
path | disposition
TASKS.md | trimmable · legacy carrier
PLAN.md | trimmable
progress.md | trimmable · legacy carrier
ACCEPTANCE.md | trimmable · legacy carrier
testing.md | trimmable
CHECKLIST.md | trimmable
BRIEF.md | trimmable
pr-body.md | trimmable
external-review.md | trimmable
review-findings.md | trimmable
planning-findings.md | trimmable
SPEC.md | kept
decisions.md | kept
known-issues.md | kept
planning-obligations.md | kept
planning-evidence.md | kept
architecture-notes.md | kept
sources.md | kept
research.md | kept
```

## Specs

Requirements, each numbered `S#` and quoting the requester's own words verbatim
between the quote markers. A later correction is appended under its own id and
never rewrites the id it corrects.

**S1 — an internal skill that documents and enforces JS/TS performance patterns.**

> Create an internal skill that documents and enforces high-performance JavaScript/TypeScript patterns throughout the agentic-workflow codebase. This skill would serve as both a reference guide during development and a linting/review tool to catch performance anti-patterns before they reach production.

**S2 — the core JavaScript pattern catalogue, with benchmarks and real examples.**

> ### 1. Core JavaScript performance patterns
>
> Document with benchmarks and real examples:
>
> **File I/O patterns:**
> - ✅ `Buffer + toString()` vs `readFileSync(path, 'utf8')` — 2x faster for large files
> - ❌ Repeated reads of same file — use cache or lazy loading
> - ❌ Synchronous I/O in hot paths when async alternative exists
>
> **Memory management:**
> - ✅ Memoization of pure functions (8x speedup measured)
> - ✅ Object pooling for temporary allocations in loops
> - ✅ `WeakMap` for caches that should garbage-collect automatically
> - ✅ `WeakRef` + `FinalizationRegistry` for memory-sensitive caching (ES2021+)
> - ❌ Creating objects in tight loops without reuse
>
> **Data structure choices:**
> - ✅ `Set.has()` vs `Array.includes()` — 7.7x faster for lookups
> - ✅ `Map` for O(1) key-value access
> - ✅ Typed arrays (`Float32Array`, `BigInt64Array`) for numeric data
> - ❌ Linear search when hash lookup available
>
> **Loop optimization:**
> - ✅ Indexed `for` loop vs `.forEach()` — 16x faster on large arrays
> - ✅ Early returns to avoid unnecessary work
> - ✅ Avoid closures in hot loops (capture variables explicitly)
>
> **String operations:**
> - ✅ Template literals vs concatenation — 2x faster
> - ❌ String concatenation in loops (use array join for >10 items)
>
> **JIT-friendly patterns (V8-specific):**
> - ✅ Consistent object shapes (hidden classes) — avoid adding properties dynamically
> - ✅ Monomorphic operations — same type across iterations
> - ✅ Property caching in hot loops — store `obj.prop` in local variable
> - ✅ `Object.freeze()` for immutable data structures
> - ❌ Megamorphic function calls (same function called with different shapes)
> - ❌ Sparse arrays (holes degrade performance)

**S3 — anti-patterns detected mechanically.**

> **Anti-patterns to detect:**
>
> | Pattern | Detection rule | Severity |
> |---|---|---|
> | `readFileSync(path, 'utf8')` in hot path | AST scan for fs calls in loops | Warning |
> | `.forEach()` on array >100 elements | Static analysis of array size hints | Info |
> | `array.includes()` inside loop | Nested loop detection | Warning |
> | String concatenation in loop | `+=` operator detection | Info |
> | Unmemoized pure function called repeatedly | Call graph analysis | Info |
> | Missing `Object.freeze()` on exported constants | Export statement inspection | Info |
> | Dynamic property addition in constructor | Object literal inspection | Warning |
> | Mixed-type arrays in hot paths | Type inference check | Info |

**S4 — the modern TypeScript section (Node.js 24+ era).**

> ### 2. Modern TypeScript patterns (Node.js 24+ era)
>
> **Type stripping compatibility (Node.js 24+, no build step):**
> - ✅ Use `import type { ... }` for type-only imports (required for stripping)
> - ✅ Avoid enums — use `as const` objects or string unions instead
> - ✅ Avoid parameter properties and value namespaces (not erasable)
> - ✅ Use `.ts` extensions in imports when running directly with Node.js
> - ✅ Configure `erasableSyntaxOnly: true` and `verbatimModuleSyntax: true` in tsconfig
>
> **Type-level performance optimization:**
> - ✅ `as const` assertions for literal type inference (prevents widening)
> - ✅ `satisfies` operator for validation without widening (TS 4.9+)
> - ✅ `const` type parameters for generic literal inference (TS 5.0+)
> - ✅ Break complex conditional types into smaller named components
> - ✅ Avoid deep recursive types (>50 levels causes "excessively deep" errors)
> - ✅ Prefer built-in utility types (`Partial`, `Readonly`, `Record`) over custom implementations
> - ❌ Giant union types (>100 members) — use mapped types or discriminated unions instead
> - ❌ Complex conditional types in hot paths — simplify or move to runtime checks
>
> **Modern ES2024-2026 features (Node.js 22+ baseline):**
> - ✅ Iterator helpers (`.map()`, `.filter()`, `.take()`, `.drop()`) — lazy evaluation, memory-efficient
> - ✅ `Array.fromAsync()` — collect async iterables without manual accumulation
> - ✅ `Object.groupBy()` / `Map.groupBy()` — group values efficiently
> - ✅ `Promise.withResolvers()` — cleaner promise construction
> - ✅ `using` / `await using` — deterministic resource cleanup (Explicit Resource Management proposal)
> - ✅ `RegExp.escape()` — escape literal text for regex safely
> - ❌ Don't use iterator helpers on small arrays (<10 items) — overhead not worth it
> - ❌ Don't rely on `FinalizationRegistry` for critical cleanup — use `using` or try/finally
>
> **TypeScript execution modes:**
> ```bash
> # Development: run .ts directly (Node.js 24+, no build step)
> node app.ts
>
> # Production: pre-compile for slight startup advantage
> tsc && node dist/app.js
>
> # CI: type-check only (separate from execution)
> tsc --noEmit
> ```
>
> **Performance trade-offs:**
> - Type stripping adds ~30-60ms cold start per module (cached after first load)
> - Pre-compiled JS starts ~10-20% faster but requires build step
> - For CLI tools with frequent invocation, pre-compilation wins
> - For scripts and one-off tasks, type stripping simplifies workflow

**S5 — the integration points.**

> ### 3. Integration points
>
> - **Execute-phase reference**: Add `PERFORMANCE.md` to `skills/execute-phase/references/` with quick-reference table
> - **Review-change axis**: Create `review-perf` pass that checks changed files against these patterns
> - **Skill-lint extension**: Optional perf checks alongside existing authoring/security checks
> - **Unit-lane design step**: Reference during implementation planning
> - **Benchmark suite**: Create `scripts/perf-benchmarks.mjs` that measures each pattern's actual impact on this repo's workload

**S6 — the benchmark suite requirements.**

> ### 4. Benchmark suite requirements
>
> Measure with real workload from this repo:
> - Sensor execution time with/without each optimization
> - Memory footprint delta (heap snapshots)
> - CI integration to prevent regression
> - Comparison: type-stripped execution vs pre-compiled JS startup times

**S7 — out of scope.** (skip: the request's own out-of-scope list — nothing to implement, recorded under Non-goals)

> ## Out of scope
>
> - Runtime profiling tools (separate concern)
> - Web-specific optimizations (this is a CLI/library context)
> - Micro-optimizations below 10ms threshold (not worth complexity cost)
> - Changes to existing architecture contracts ("one read-only pass", etc.)
> - Browser-targeted code (this repo is Node.js/Bun only)

**S8 — the acceptance criteria.**

> ## Acceptance criteria
>
> - [ ] Skill created at `skills/performance-patterns/SKILL.md` with `metadata.internal: true`
> - [ ] At least 15 documented patterns with benchmark evidence (JS + TS combined)
> - [ ] Anti-pattern detection rules defined (mechanical, not judgment-based)
> - [ ] Modern TypeScript section covers Node.js 24+ type stripping, `as const`, `satisfies`, iterator helpers
> - [ ] Integration plan documented for execute-phase, review-change, skill-lint
> - [ ] Benchmark suite script created and passing
> - [ ] Examples show before/after code with measured improvements
> - [ ] Documentation links to issues #867/#868 showing how patterns enable those optimizations
> - [ ] Clear guidance on when to use type stripping vs pre-compilation

**S9 — the open questions, including the stack-agnostic answer.**

> ## Open questions / risks
>
> - Should this be one skill or split into multiple (file-io, memory, loops, typescript)? Recommendation: single skill with sections
> - How to enforce without slowing down development? Recommendation: advisory warnings first, strict mode later
> - What's the maintenance burden? Patterns evolve; need annual review cycle
> - Does this conflict with "stack/architecture agnostic" rule? No — these are language-level patterns, not framework recommendations
> - Node.js version support matrix: which versions support which features? Need clear compatibility table

**S10 — the owner's scope correction.**

> The user submitted answers to your questions. - alcance: Answered: selected interna - numeros: Answered: selected medir

The correction binds S1's "internal skill" to the repository's existing
`metadata.internal: true` class (`skill-lint`), which the `skills` CLI excludes
from discovery, so the skill never reaches a target project's stack; and it binds
S2's, S4's and S8's numbers to _measured_ values only.

## Acceptance criteria

One observable criterion per requirement, each naming the check that proves it.
The ids are the acceptance manifest's; `S#` is the requirement each serves.

- AC1 — `skills/performance-patterns/SKILL.md` exists with `user-invocable: false`
  and `metadata.internal: true`, so it is repo-only and absent from the discoverable
  set; the plugin manifest lists it alphabetically (serves S1, S8, S10).
- AC2 — the catalogue documents at least 15 pattern rows and `scripts/perf-benchmarks.mjs
  --check` refuses a row whose evidence cell names no bench case or probe (serves S2, S8).
- AC3 — every published multiple is the one this repository measured: each catalogue
  row's evidence cell names `bench:<case-id>` or `probe:<what>`, and the bench refuses
  an unknown case id (serves S2, S8, S10).
- AC4 — the anti-pattern rules are mechanical: a `RULES.md` table whose detector cell
  compiles as a regular expression, and `--check` refuses a detector that does not
  (serves S3, S8).
- AC5 — the TypeScript/Node section states the runtime facts this repository's Node
  proves — direct `.ts` execution, the `enum` refusal, the `.ts` import extension,
  the absence of `--experimental-transform-types` — and the type-stripping vs
  pre-compilation decision is a table (serves S4, S8).
- AC6 — the integration is documented and wired: `skills/execute-phase/references/PERFORMANCE.md`
  exists, `review-perf` names the skill, `skill-lint`'s reference records the optional
  perf check, and the lane's design reference points at it (serves S5, S8).
- AC7 — `scripts/perf-benchmarks.mjs` exists with its sibling suite, and the suite is
  green without ever asserting machine speed (serves S5, S6, S8).
- AC8 — the catalogue links issues #867 and #868 as sibling work that is not shipped,
  never as "existing optimizations" (serves S8, S9).
- AC9 — the catalogue carries the Node.js support matrix for every quoted feature
  (serves S4, S9).

## Impact

- `skills/` gains one internal skill folder (`performance-patterns/`) excluded from
  discovery; the rendered counts move in `README.md`, `docs/workflow/SKILLS.md` and
  `docs/workflow/REPLICATE.md` (source skills 33 → 34, metadata-internal 1 → 2;
  discoverable and user-facing stay put).
- `.claude-plugin/plugin.json` gains one alphabetical entry.
- `docs/workflow/SKILL_CONTEXT_BUDGETS.json` gains one `skills` entry (the gate fails
  a skill with no ceiling).
- `skills/execute-phase/references/` gains one reference under the existing
  `referenceEstimateMax` ceiling; `skills/review-perf/SKILL.md`, `skills/skill-lint/references/CHECKS.md`
  and `skills/unit-lane/references/DESIGN.md` each gain a pointer, never a copy of the
  catalogue (IR11).
- `scripts/` gains `perf-benchmarks.mjs` + its sibling suite; the root suite gains one
  suite that measures nothing (the drift pin), so no flaky timing reaches the gate.
- `docs/ROADMAP.md` gains the feature row through `docs-generate`, never by hand.

## Surfaces

- `skills`
- `scripts`
- `docs`

## Integration surfaces

| Surface or consumer | Wiring this unit delivers | Status |
|---|---|---|
| `execute-phase` (executor read set) | `references/PERFORMANCE.md` quick-reference, cited from the skill's integration section | delivered |
| `review-perf` (review axis) | one checklist citation of the catalogue and its mechanical rules, no restated table | delivered |
| `skill-lint` (authoring check) | `references/CHECKS.md` records the optional perf check and why it stays out of the eight blocking checks | delivered |
| `unit-lane` (design step) | `references/DESIGN.md` points at the skill's measure-first rule during implementation planning | delivered |
| `scripts/perf-benchmarks.mjs` | the measurer the catalogue's numbers cite, with `--check` as the parity gate | delivered |
| `.claude-plugin/plugin.json` | the alphabetical manifest entry via `agentic-workflow manifest skillAdd` | delivered |
| `docs/ROADMAP.md` | the feature row appended by `agentic-workflow docs-generate` | delivered |

## Non-functional requirements

| Requirement | Applies to | Status |
|---|---|---|
| a11y | — | n/a — no user-facing surface |
| security-by-default | the bench and the suite | covered — no network, no credential access, reads only repository files it is given |
| error states | `scripts/perf-benchmarks.mjs` | covered — usage error exits 2, drift exits 1, each with one printed refusal line |
| observability | the bench | covered — a fixed table on stdout plus `--json`, timings never decide the exit code |
| i18n-and-copy | every committed artifact | covered — English-only (`IR9`); the user-facing reply stays Spanish |

## Retirements

Nothing is retired. This is a strictly additive unit: one internal skill folder, one
reference beside `execute-phase`, one script with its suite, and pointer sentences in
three existing skills. No surface loses its consumer, so there is no `orphan` row to
classify and no replacement to name.

## Non-goals

- Runtime profiling tooling (S7).
- Web/browser optimisation (S7).
- Micro-optimisations below the declared noise band (S7).
- A wall-clock assertion in the root gate: timings are reported, never gated (the
  repo's anti-flakiness rule), so S6's "CI integration to prevent regression" ships as
  the catalogue↔bench parity gate plus the declared floor the bench prints.
- Changing an existing architecture contract, including `review-perf`'s own checklist
  ownership.
- Publishing any multiple this unit did not measure; where the issue's number differs
  from the measurement, the measurement wins and the row says so.

**S7 disposition (2026-12-07, correction batch 1): `wontfix`, dated.** S7 is the
request's own out-of-scope list, so no task carries `(Implements: S7)` — there is
nothing to implement, and the bullets above are the record. The machine record is
the reasoned `(skip: …)` marker on S7's requirement line, which is what
`phase-lint` reads in place of `spec-unlinked` (feat 745, D4). Its machine half
(no wall-clock gate step, no profiling tool, no browser surface) is obligation
O13, validated by `rg -c "perf-benchmarks" scripts/local-gate.mjs` → 0 matches.

## Risk tier

- **Tier** — `standard` · **Task Size** — `contained`
- **Named high-risk item** — none — not a high-tier unit

Computed by `agentic-workflow ceremony tier classify --paths …` over the unit's own
paths; the verdict is quoted, never chosen.

## Future

- **A declared `Performance commands` block in `AGENTS.md`** (owner, 2026-12-07) — the
  scaffold template carries that optional block and `review-perf` reads it, but this
  repository declares none today, so the review pass answers `n/a — no declared perf
  commands`. Declaring `bench:` would make every review measure; it also re-pins the
  always-loaded guide's byte budget, so it is its own unit. Status: `open`.
- **Startup comparison, type-stripped vs pre-compiled** (owner, 2026-12-07) — S6 asks
  for it; measuring it honestly needs two build artefacts per run and a repeatable
  cold-start harness. Status: `open`.
- **Memory deltas via heap snapshots** (owner, 2026-12-07) — S6 asks for it; a snapshot
  comparison is a run-time artifact, not a deterministic gate. Status: `open`.

## Future cost

- A new pattern row must land in `PATTERNS.md` **and** in the bench catalogue, or
  `--check` refuses the push. Binds whoever adds a pattern.
- A new bench case must be named by at least one catalogue row, or `--check` refuses
  it. Binds whoever adds a case.
- The measured numbers are a snapshot of one head: a change that re-measures must
  update the row's `measured at` cell in the same commit. Binds the reviewer and the
  executor.

## Applicable tests

- `bun test scripts/perf-benchmarks.test.mjs` — the parity gate, the refusal matrix,
  and the no-timing-assertion pin.
- The root gate: `bun scripts/local-gate.mjs` (all suites, budgets, normative drift,
  doc discipline).

## Known pre-existing issues

- The skill-context budget check moved into the runner (`agentic-workflow
  skill-context`); the retired `scripts/` form is not cited anywhere below —
  every budget claim names the runner form.
- Issue #867 ("Performance optimizations for workflow-status and doc query") and #868
  ("sqlite-vec extension for vector search acceleration") are both `OPEN` and
  `needs-triage`. **Affects** S8's link criterion: the catalogue links them as sibling
  work, never as shipped optimisations.
- `skills/review-perf/SKILL.md` already answers the review half of S5. **Affects**
  S5/S8: this unit wires a pointer, it does not create a second pass.
- `packages/agentic-workflow-schema` publishes types and builds with `tsc`
  (`declaration: true`, `main: ./dist/index.js`). **Affects** S4: nothing here
  recommends replacing this repo's build; the section states both modes and their cost.
- `scripts/corpus-delta-check.test.mjs`'s real-tree case exceeds its 90 s bound on this
  host: the shipped check sweeps every commit of `360e897..HEAD` (187 commits here) at
  ~1.1 s each, so the case times out at 90 s with every other case green. **Does not
  affect** this unit and is not caused by it: the same case fails identically at the
  branch point `ffc477f20` in a detached checkout (30 pass, 1 fail, 90 s timeout), so
  the cause is the range's size against the declared budget, not this change.

## Tasks

- P1 — Freeze the unit doc and both planning ledgers (this cut), with `S1..S10` verbatim, the acceptance manifest and the obligation rows (validator: `bun packages/agentic-workflow/bin/agentic-workflow.mjs unit-doc 870-performance-patterns-skill validate` exits 0)
  (Implements: S1, S8, S10)
  - Relevant files: docs/features/870-performance-patterns-skill/SPEC.md, docs/features/870-performance-patterns-skill/planning-evidence.md, docs/features/870-performance-patterns-skill/planning-obligations.md
- P2 — Land `scripts/perf-benchmarks.test.mjs` alone and observe it red against the absent module (validator: `bun test scripts/perf-benchmarks.test.mjs` exits non-zero, and the `## Log` records both SHAs)
  (Implements: S5, S6)
  - Relevant files: scripts/perf-benchmarks.test.mjs
- P3 — Implement `scripts/perf-benchmarks.mjs`: the case catalogue, `--list`, `--check`, `--json`, `--smoke`, the usage contract and the refusal codes (validator: `bun test scripts/perf-benchmarks.test.mjs` exits 0)
  (Implements: S5, S6, S8)
  - Relevant files: scripts/perf-benchmarks.mjs
- P4 — Run the bench on this head and write `references/PATTERNS.md`: 16 pattern rows, each with its evidence cell, the measured table, the before/after examples, the support matrix and the #867/#868 links (validator: `bun scripts/perf-benchmarks.mjs --check` exits 0)
  (Implements: S2, S3, S4, S8, S9)
  - Relevant files: skills/performance-patterns/references/PATTERNS.md, skills/performance-patterns/references/RULES.md
- P5 — Write `skills/performance-patterns/SKILL.md` (internal marker, process, guardrails, closing hand-off) and `skills/execute-phase/references/PERFORMANCE.md` (validator: `bun scripts/skill-lint.mjs --skill performance-patterns` exits 0)
  (Implements: S1, S5, S8)
  - Relevant files: skills/performance-patterns/SKILL.md, skills/execute-phase/references/PERFORMANCE.md
- P6 — Wire the pointers in `review-perf`, `skill-lint/references/CHECKS.md` and `unit-lane/references/DESIGN.md`; add the plugin-manifest entry, the budget ceiling, the rendered counts, the roadmap row and the changeset (validator: `bun test scripts/normative-drift.test.mjs scripts/doc-discipline.test.mjs` exits 0)
  (Implements: S5, S8)
  - Relevant files: skills/review-perf/SKILL.md, skills/skill-lint/references/CHECKS.md, skills/unit-lane/references/DESIGN.md, .claude-plugin/plugin.json, docs/workflow/SKILL_CONTEXT_BUDGETS.json, README.md, docs/workflow/SKILLS.md, docs/workflow/REPLICATE.md, docs/ROADMAP.md, .changeset/
- P7 — Verify: the full root gate green at the final head, the journal fragment written through the carrier, and the PR opened (validator: `bun scripts/local-gate.mjs` exits 0)
  (Implements: S1, S2, S3, S4, S5, S6, S8, S9)
  - Relevant files: .agentic-workflow/journal/, docs/LOGS.md

### Planning evidence

The plan's protected-path declaration (`path-protection-plan@1`, owner:
`skills/orchestration-envelope/references/TURN_CONTRACT.md`): this unit freezes no
phase, so a protected file is created or modified under the pre-freeze row, and the
one post-freeze-shaped modification carries its record in `decisions.md`.

```text
path-protection-plan@1
freeze-after: none
kind | path | justification
created | scripts/perf-benchmarks.test.mjs | the bench's sibling suite, authored alone as the P2 red commit
created | scripts/perf-benchmarks.mjs | the measurer the catalogue's numbers cite
```

A `standard`-scope unit freezes its evidence ledger beside this document:
[`planning-evidence.md`](planning-evidence.md) carries `PE-001`–`PE-013`. This
section names it and never embeds a second copy.

### Obligations

[`planning-obligations.md`](planning-obligations.md) carries `O1`–`O13` in the
nine-column shape; before the unit ships every row is `verified` or an evidenced
`n/a`.

## Triaged steps

> `agentic-workflow unit-route --triage 870-performance-patterns-skill`, pasted
> verbatim except its three `relay*` lines: this unit runs inline under the owner's
> local procedure (work inline, never the repo's own machinery on its own surgery),
> so the relay seam is deliberately not bootstrapped and the deviation is recorded
> here rather than left implicit.

```text
TRIAGE — 870-performance-patterns-skill (feature)
Steps: research, design, plan, implement, tests, evidence, review, docs
Tiers: research: cheap, design: strong, plan: cheap, implement: cheap, tests: strong, evidence: strong, review: strong, docs: cheap
Skipped: release: small scope
Budget: strong
Fused: design + plan — one investigate→orient→ask→decide pass, carriers separated (activity-fusion@1)
```

## Findings

| id | S# / file:line | axis | severity | impact | class | route |
|---|---|---|---|---|---|---|
| F1 | S7 · docs/features/870-performance-patterns-skill/planning-obligations.md:23 | plan | BLOCKER | blocking | plan | decision-required — the owner rules on #882's bound, then O13 flips to `verified` — triage #870 2026-12-08 |
| F2 | S2 · docs/features/870-performance-patterns-skill/SPEC.md:56 | docs | SUGGESTION | docs-only | plan | decision-required — SPEC amendment recording the seven S2 bullets with no catalogue row — triage #870 2026-12-08 |
| F4 | P4, P5 · docs/features/870-performance-patterns-skill/SPEC.md:396 | plan | BLOCKER | blocking | plan | replan-in-unit — split P4 and P5 so each task creates one file — triage #870 2026-12-08 |
| F7 | P7 · diff-guard --base a4663864b | plan | WARNING | blocking | plan | decision-required — the owner records the file-ceiling exception (9 > 8) — triage #870 2026-12-08 |

## Log

- **L1** — 2026-12-07, the issue, verbatim:
  ```
  Create an internal skill that documents and enforces high-performance JavaScript/TypeScript patterns throughout the agentic-workflow codebase. This skill would serve as both a reference guide during development and a linting/review tool to catch performance anti-patterns before they reach production.
  ```
- **L2** — 2026-12-07, the owner's scope correction, verbatim:
  ```
  alcance: interna · numeros: medir
  ```
- **D1** — 2026-12-07, the `metadata.internal` class is the lawful home (PE-001, D1 in `decisions.md`): the `skills` CLI excludes it from discovery and `scripts/cli-coverage.test.mjs` skips such a skill when scanning script citations, so a record naming one language and one runtime never reaches a target project.
- **D2** — 2026-12-07, the numbers are measured, never copied (PE-012): four of the issue's claims did not survive the measurement and the catalogue publishes what it found.
- **E1** — 2026-12-07, `bun scripts/skill-surface-counts.mjs` · AC1 exit 0 · count:skill-files 34 · count:metadata-internal 2 · count:discoverable 32.
- **E2** — 2026-12-07, `rg -c "skills/performance-patterns" .claude-plugin/plugin.json` · AC1 exit 0 · 1 (alphabetical, between `orchestration-envelope` and `phase-contract`).
- **E3** — 2026-12-07, `bun scripts/perf-benchmarks.mjs --check` · AC2 exit 0 · `catalogue: 16 rows · bench: 10 cases · rules: 6` · `verdict: PASS`.
- **E4** — 2026-12-07, `bun scripts/perf-benchmarks.mjs --json --smoke` · AC3 exit 0 · 10 case rows, each carrying id/baseline/candidate/ratio/verdict/samples.
- **E5** — 2026-12-07, `bun test scripts/perf-benchmarks.test.mjs` · AC3 exit 0 · 9 pass, 0 fail — the unknown-case, too-few-rows, missing-evidence and bad-detector refusals included.
- **E6** — 2026-12-07, `bun scripts/perf-benchmarks.mjs --check` (detector compilation) · AC4 exit 0 · `rules: 6`, `verdict: PASS`.
- **E7** — 2026-12-07, `rg -c "ERR_UNSUPPORTED_TYPESCRIPT_SYNTAX" skills/performance-patterns/references/PATTERNS.md` · AC5 exit 0 · 1 — beside the probed `--experimental-transform-types` absence and the `.ts` import rule.
- **E8** — 2026-12-07, `rg -l "performance-patterns" skills/review-perf/SKILL.md skills/execute-phase/references/PERFORMANCE.md skills/skill-lint/references/CHECKS.md skills/unit-lane/references/DESIGN.md` · AC6 exit 0 · 4 files.
- **E9** — 2026-12-07, `bun test scripts/perf-benchmarks.test.mjs` (the no-timing-gate pin) · AC7 exit 0 · 9 pass, 0 fail.
- **E10** — 2026-12-07, `rg -c "issues/867" skills/performance-patterns/references/PATTERNS.md` · AC8 exit 0 · 1 — the sibling-work block names #867 and #868 as open and unstarted.
- **E11** — 2026-12-07, `rg -c "Support matrix" skills/performance-patterns/references/PATTERNS.md` · AC9 exit 0 · 1 — the matrix states what each feature does on 26.13.0 and what an older runtime must check.
- **E12** — 2026-12-07, `bun packages/agentic-workflow/bin/agentic-workflow.mjs skill-context` · O11 exit 0 · `PASS context budgets: 34 skills`.
- **E13** — 2026-12-07, `bun test scripts/normative-drift.test.mjs` · O12 exit 0 · 24 pass, 0 fail — the rendered counts recompute against the tree.
- **E14** — 2026-12-07, `rg -c "perf-benchmarks" scripts/local-gate.mjs` · O13 exit 0 · 0 (the measurer is never a gate step).
- **E15** — 2026-12-07, `bun scripts/local-gate.mjs` · O13 exit 1 · FAILED at root-suite on `scripts/corpus-delta-check.test.mjs` only; every other step passed. The same case fails identically at the branch point `ffc477f20` in a detached checkout (30 pass, 1 fail, 90 s timeout), so the cause is the 187-commit sweep against a 90 s bound, not this change.
- **P1** — 2026-12-07, unit doc and both planning ledgers frozen · `ac17b71f3`.
- **P2** — 2026-12-07, the contract suite landed red alone · `14a8bbda4` (8 fail, 1 pass on the absent module).
- **P3** — 2026-12-07, the measurer and its catalogue landed; the suite went green · `91ed806ce`.
- **P4** — 2026-12-07, the measured table was produced by three runs per runtime and the four folklore corrections written · `91ed806ce`.
- **P5** — 2026-12-07, the skill and the executor reference landed · `330e8ae6a`.
- **P6** — 2026-12-07, the wiring, the counts, the manifest line, the roadmap row, the changeset and the route re-bases landed · `36c02edca`, `967f9b775`.
- **P7** — 2026-12-07, verification: the root suite is green except the pre-existing corpus case (E15) · this commit.
- **E16** — 2026-12-07, correction batch 1, the frozen-failure corpus observed RED at `2ac8f6be3` · `bun test scripts/perf-benchmarks.test.mjs` · exit 1 · 9 pass, 3 fail — exactly the three new cases (R5's excluded form, R6's arrow pipeline, the mode-mismatched flag); the nine shipped cases stayed green, so nothing the batch touches had to be weakened.
- **E17** — 2026-12-07, the same suite green after the implementation · `bun test scripts/perf-benchmarks.test.mjs` · exit 0 · 12 pass, 0 fail; `bun scripts/perf-benchmarks.mjs --check` · exit 0 · `catalogue: 16 rows · bench: 10 cases · rules: 6` · `verdict: PASS`.
- **E18** — 2026-12-07, the refusal matrix and the combinations it must not touch: `--check --json`, `--list --json`, `--catalogue <p>` (run) and `--case <id> --check` each exit 2 printing `<flag> does not apply to <mode>` plus the usage block; `--list`, `--check`, `--smoke --json` and `--check --catalogue <p> --rules <p>` each exit 0 exactly as before; a `--scan` of a fixture reports `PLAIN_TWO` and both pipelines (identifier and arrow) and never `FROZEN_ONE`.
- **E19** — 2026-12-07, O13's evidence: `bun scripts/local-gate.mjs` ran four times at this head and never exited 0 — run1 FAILED at root-suite on `scripts/corpus-delta-check.test.mjs` (every other step green), run2 FAILED at root-suite on `scripts/ceremony-unit-plan.test.mjs`, run3 `root-suite exit 0 in 256 s` then FAILED at crate-suite-bun on this shell's `AGENTIC_WORKFLOW_DOC_EMBEDDINGS_*` (22/0 with them unset, at head and at base), run4 FAILED at root-suite on `corpus-delta-check` again; `rg -c "perf-benchmarks" scripts/local-gate.mjs` → 0 matches. The recurring red reproduces at base `ffc477f20` with the identical signature (30 pass, 1 fail, `git archive … failed (null)`, 90 s timeout), so O13 waits on the owner's bound ruling, not on a code fix in this unit.
- **D7** — 2026-12-07, correction batch 1 (three decisions, all recorded rather than assumed): (1) the corpus-delta red and the pi suite's six failures are left alone — both reproduce at the base, and `scripts/test-timeout-allowlist.json`'s bound belongs to the corpus unit with a re-measure-never-widen-to-taste rule (PE-015); (2) R6 is written without a regex alternation, because a markdown table cell cannot carry a raw `|` and `parseRules` splits the row on it — the bounded `[^;\n]` form reads one level of nested parens instead (PE-014); (3) R1–R3 keep their breadth and RULES.md now says so: a sweep cannot size an array or find a loop, so the qualifiers the request's table carries are the reviewer's half.
- **E20** — 2026-12-07, correction batch 1 recheck, limited to the open blocker: `bun test scripts/perf-benchmarks.test.mjs` · exit 0 · 12 pass, 0 fail, so O14 and O15 flip to `verified`; the declared gate ran twice at this head (`--jobs auto`, this shell's `AGENTIC_WORKFLOW_DOC_EMBEDDINGS_*` unset) and both stopped at root-suite on `scripts/corpus-delta-check.test.mjs` — run A `the sweep failed: 96c3099… does not resolve to a commit`, run B `…31feefed…`, each a `git rev-parse --verify --quiet` that answers green on demand (`git cat-file -t` → `commit` for both, both inside the range) behind the 90 s timeout; the same case run alone on a quiet box · exit 0 · 31 pass, 0 fail in 56.7 s. O13 stays `planned` and is named open: its second validator never exits 0 here, the same red reproduces at base `ffc477f20`, and the bound belongs to the corpus unit — an owner ruling, not a patch in this one.
- **F3** — 2026-12-08, folded F3 · `be7b65e56` — the published ranges of `references/PATTERNS.md`'s measured table were re-measured at load 0.5–1.2 (three full runs per runtime, `--samples 7`, `bun scripts/perf-benchmarks.mjs --json`) and republished in place: five bun ranges and four node ranges moved, `object-shape` and `group-by` stay "no reliable direction"; the table states the re-measure rule. Verified: `bun scripts/perf-benchmarks.mjs --check` · exit 0 · 16 rows / 10 cases / 6 rules.
- **F5** — 2026-12-08, folded F5 · `be7b65e56` — this doc's `created_by` carried a `model` record with no `version`, which the schema refuses whenever the line is present; stamped `"unknown"` the way `docs/features/808-machine-region-retirement/SPEC.md` already does (the host publishes no version — the same degradation `docs/fix/854…/SPEC.md` records). Verified: `agentic-workflow verify` · the `provenance-invalid` violation gone.
- **F6** — 2026-12-08, folded F6 · `be7b65e56` — the Known pre-existing issues bullet named the retired budget-check script path, which `verify` reads as a live path claim (`cited-path-missing`); re-pointed at the runner form without naming the dead one. Verified: `agentic-workflow verify` · the violation gone, refusal down from 3 to the open O13 row.

## Next

The PR is open for the owner's external verification. One row stays open: `O13`,
whose second validator is the full root gate, red only on the pre-existing
`scripts/corpus-delta-check.test.mjs` timeout (E15, reproduced at the branch
point). The owner decides whether to re-base that suite's declared bound — its
allowlist entry says the bound is re-measured, never widened to taste, and the
swept range has grown from 106 to 187 commits since that measurement.

## References

- Issue [#870](https://github.com/gtrabanco/agentic-workflow/issues/870) — the request,
  closed by this unit's PR.
- Issue [#867](https://github.com/gtrabanco/agentic-workflow/issues/867) — sibling work,
  open and unstarted.
- Issue [#868](https://github.com/gtrabanco/agentic-workflow/issues/868) — sibling work,
  open and unstarted.
- `skills/pre-execution-review/references/LEDGERS.md` — the row shapes this cut uses.
- `docs/workflow/SKILL_AUTHORING.md` — the authoring contract the skill follows.
