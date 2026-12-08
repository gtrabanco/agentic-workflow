---
type: feature
scope: standard
# ac-hash: set by the design step after the acceptance criteria settle
roadmap_summary: A repo-internal TypeScript patterns skill (metadata-internal, never shipped to target projects) whose catalogue is a verified fixture corpus and whose anti-pattern rows are enforced by the pinned compiler — plus the erasability flags and the three fixes they refuse.
---

# 871 — advanced-typescript-patterns

> One-line: the advanced-TypeScript reference this repository works from — type-level
> programming, modern TS 5.x+ features, anti-patterns — with every claim compiled on the
> pinned compiler and every mechanical rule owned by a machine.

```text
doc-provenance@1
written_by: agentic-workflow@5.0.1
schema: @gtrabanco/agentic-workflow-schema@5.0.1
format: unit-doc@2
grammars: {"findings-table":1,"log-kind":1,"obligations":1,"unit-doc":1}
created_by: {"tool":"pi","model":{"name":"deepseek-v4-flash","version":"deepseek-v4-flash"},"reasoning_effort":"xhigh"}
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
external-verify.md | trimmable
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

**S1 — The skill exists at the declared path, repo-internal.**
> - [ ] Skill created at `skills/typescript-patterns/SKILL.md` with `metadata.internal: true`

**S2 — At least twenty documented patterns with examples and performance notes.**
> - [ ] At least 20 documented patterns with examples and performance notes

**S3 — Anti-pattern rules that are mechanical, never judgment-based.**
> - [ ] Anti-pattern detection rules defined (mechanical, not judgment-based)

**S4 — The modern-TypeScript section covers the four named features.**
> - [ ] Modern TypeScript section covers `satisfies`, `const` parameters, inferred predicates, using declarations

**S5 — Clear guidance on type-level versus runtime validation.**
> - [ ] Clear guidance on when to use type-level vs runtime validation

**S6 — A migration guide for the three common anti-patterns.**
> - [ ] Migration guide for common anti-patterns (enums, assertions, deep recursion)

**S7 — The integration plan is documented for the three named surfaces.**
> - [ ] Integration plan documented for execute-phase, review-change, skill-lint

**S8 — A benchmark that measures compile-time impact.**
> - [ ] Benchmark suite script created measuring compile-time impact

**S9 — Examples are before/after with measured improvements.**
> - [ ] Examples show before/after code with measured improvements

**S10 — The docs link the two complementary issues.**
> - [ ] Documentation links to issues #867/#870 showing complementary coverage

**S11 — The four type-level families carry their invasive and their refused forms.**
> ### 1. Type-level programming fundamentals
>
> Document with examples and performance implications:
>
> **Conditional types:** … ❌ Deeply nested conditionals (>3 levels) — breaks into named components ❌ Conditionals in hot paths — move to runtime checks
>
> **Mapped types:** … ✅ Key remapping with `as` clause (TS 4.1+) … ❌ Overly complex mappings — prefer built-in utility types
>
> **Recursive types:** … ❌ Unbounded recursion — causes "Type instantiation is excessively deep" errors ❌ Recursive types without termination guarantees
>
> **Utility type composition:** … ✅ Advanced: `Awaited<T>`, `ThisParameterType<T>`, `InstanceType<T>` ❌ Reimplementing built-ins — always prefer standard library

**S12 — The compile-time bottleneck guidance the issue lists.**
> **Avoiding compile-time bottlenecks:**
> - ❌ Giant union types (>100 members) — use discriminated unions or mapped types
> - ❌ Complex conditional types in generic constraints — simplify or move to runtime
> - ❌ Deep recursive type computations — limit depth or use iterative approaches
> - ✅ Project references for large codebases — incremental compilation
> - ✅ Explicit exports — reduce declaration file loading
> - ✅ Avoid global type declarations — namespace or module scope

**S13 — The runtime-versus-compile-time trade-off, hybrid rule included.**
> **Runtime vs compile-time trade-offs:**
> - Compile-time: structural typing, zero runtime cost, catches errors early
> - Runtime: validation libraries (Zod, ajv), handles external data, dynamic shapes
> - Hybrid: use TypeScript for internal APIs, Zod for external boundaries

**S14 — The anti-pattern table is the rule set it ships.**
> | Pattern | Detection rule | Severity |
> |---|---|---|
> | Union type with >100 members | AST scan of type aliases | Warning |
> | Conditional type nested >3 levels | Depth analysis of type expressions | Warning |
> | Recursive type without base case | Cycle detection in type graph | Error |
> | `as any` usage | Direct pattern match | Warning |
> | Missing `import type` for type-only imports | Import statement inspection | Info |
> | Enum usage (incompatible with type stripping) | Enum declaration detection | Error |
> | Parameter properties (not erasable) | Constructor parameter inspection | Error |
> | Value namespaces (not erasable) | Namespace declaration check | Error |

**S15 — The five integration points the issue names.**
> - **Execute-phase reference**: Add `TYPESCRIPT_PATTERNS.md` to `skills/execute-phase/references/`
> - **Review-change axis**: Extend `review-code` pass to check TypeScript-specific anti-patterns
> - **Skill-lint extension**: Optional TS-specific checks alongside existing authoring/security checks
> - **Unit-lane design step**: Reference during implementation planning for complex type work
> - **Benchmark suite**: Create `scripts/ts-perf-benchmarks.mjs` measuring compile-time impact of patterns

**S16 — The requester's own answer to the stack-agnostic question.**
> - Does this conflict with "stack/architecture agnostic" rule? No — these are language-level patterns, not framework recommendations

**S17 — One skill with sections, on a documented per-feature version floor.**
> - Should this be one skill or split into multiple (type-level, modern-ts, migration)? Recommendation: single skill with sections
> - How to handle TypeScript version fragmentation? Recommendation: target TS 5.5+ as baseline, document version requirements per feature

### Acceptance criteria

One observable, testable criterion per requirement; each names the check that proves it.

- **AC1** — `skills/typescript-patterns/SKILL.md` exists with `user-invocable: false` and `metadata.internal: true`, so the skills CLI excludes it and `bun scripts/skill-surface-counts.mjs` prints `count:metadata-internal  2`. Proved by the `O1` validator.
- **AC2** — The catalogue carries at least 20 numbered pattern ids across `SKILL.md` and its references. Proved by the `catalogue carries at least 20 numbered patterns` case of `scripts/typescript-patterns.test.mjs`.
- **AC3** — Every anti-pattern row carries a resolved `state`: a `materialized:` detector that exists, or a `manual:` row with its reason; no row is undeclared. Proved by the `every anti-pattern row resolves to a detector` case.
- **AC4** — The modern-TypeScript reference covers `satisfies`, `const` type parameters, inferred type predicates and `using` declarations, each with its version floor. Proved by the `modern-TypeScript reference covers the four named features` case.
- **AC5** — The type-level versus runtime ladder states the compile-time branch, the runtime branch and the hybrid rule. Proved by the `type-level versus runtime ladder states both branches` case.
- **AC6** — The migration guide carries enum to `as const`, assertion to `satisfies` plus a guard, and deep recursion to a bounded depth. Proved by the `migration guide covers the three named migrations` case.
- **AC7** — The integration plan names `execute-phase`, `review-change`/`review-code` and `skill-lint`, each with an `applied` or `documented` state, and no shipped skill is edited. Proved by the `integration plan names the three surfaces` case plus `O2`'s sweep.
- **AC8** — Compile-time impact is measured, not asserted: the suite runs the pinned `tsc --extendedDiagnostics` over a cheap/costly fixture pair and asserts the deterministic `Instantiations` delta. Proved by the `compile-time impact is measured on the fixture pair` case.
- **AC9** — Every documented before/after pair is compiled by the pinned compiler — the after-forms in `patterns.ts`, the refused or illustrative before-forms beside them — and the fixture pair's measured difference is printed by the measurement case. Proved by the `every documented before/after pair is compiled` case and the `compile-time impact is measured on the fixture pair` case's report.
- **AC10** — The skill links issues #867 and #870 as the complementary coverage. Proved by the `docs link the two complementary issues` case.
- **AC11** — The four type-level families each carry their invasive and refused forms, the invasive numbered as P-ids and the refused cited by their rule or pattern id. Proved by the catalogue count (`catalogue carries at least 20 numbered patterns`) and the reference's family headings (`type-level reference carries the four family headings`).
- **AC12** — The compile-time bottleneck rules and the hybrid boundary rule are present verbatim-as-rules in the references. Proved by the `compile-time bottleneck guidance is present` case.
- **AC13** — The runtime-versus-compile-time section names the internal-API/external-boundary hybrid rule. Proved by the AC5 case's third assertion.
- **AC14** — The anti-pattern table's eight rows all appear in the reference, each mapped to its detector. Proved by the `every anti-pattern row resolves to a detector` case reading all eight.
- **AC15** — The five integration points are each resolved to `applied` or `documented`, and the two that would put a language into a shipped surface are `documented` with their reason. Proved by the AC7 case plus `O2`.
- **AC16** — The unit records its answer to the stack-agnostic question with the boundary it draws, in `decisions.md` `D1`/`D2`. Proved by `rg -c 'Stack/architecture agnostic' docs/features/871-advanced-typescript-patterns/decisions.md` matching 1.
- **AC17** — The skill ships as one skill with sections, and every documented feature carries its version floor in `references/MODERN_TS.md`. Proved by the AC4 case's version-floor assertion.

## Impact

- **Consumes:** the pinned TypeScript 7.0.2 compiler's own diagnostics (`erasableSyntaxOnly`, `verbatimModuleSyntax`, `--extendedDiagnostics`), verified in `PE-001`–`PE-003` and `PE-009`/`PE-010`; the repository's surface counter (`scripts/skill-surface-counts.mjs`) and its drift gate (`scripts/normative-drift.test.mjs`).
- **Consumed by:** an agent session working in this repository's TypeScript (`packages/*/src/**/*.ts`, 104 files) reads the skill instead of re-deriving the rules; the three TypeScript packages' `tsconfig.json` gain the two flags, so the compiler refuses the three erasability rows for every future change.
- **Stops being true:** `scripts/config-jsonc.ts`'s and `scripts/verification-contract.ts`'s parameter-property constructors; the count sentences in `README.md`, `docs/workflow/SKILLS.md`, `docs/workflow/REPLICATE.md` and `docs/workflow/PORTABLE_PROMPT.md`; the claim that the tree can carry non-erasable syntax.
- **Asks before touching something live:** nothing outside this repository. No published package changes behaviour, no CLI subcommand is added, and no discoverable skill gains a language reference (`D1`, `D2`).

## Surfaces

- `skills`
- `docs/workflow`
- `packages/agentic-workflow-schema`
- `scripts`

## Integration surfaces

| Surface or consumer | Wiring this unit delivers | Status |
|---------------------|--------------------------|--------|
| The skills CLI's discovery set | `metadata.internal: true` keeps the new skill out of `npx skills add`; `.claude-plugin/plugin.json` lists it for the plugin surface | `skills/typescript-patterns/SKILL.md`, `.claude-plugin/plugin.json` |
| The context budget checker | per-skill `mainEstimateMax`/`mainLinesMax` and the three reference ceilings, re-based to `ceil(measured × 1.10)` | `docs/workflow/SKILL_CONTEXT_BUDGETS.json` |
| The rendered-facts drift gate | the five count cells recomputed from the counter | `README.md`, `docs/workflow/SKILLS.md`, `docs/workflow/REPLICATE.md`, `docs/workflow/PORTABLE_PROMPT.md` |
| The pinned compiler | `erasableSyntaxOnly` + `verbatimModuleSyntax` in the three TypeScript packages | `packages/*/tsconfig.json` |
| The root suite | `scripts/typescript-patterns.test.mjs` plus its fixture corpus | `scripts/typescript-patterns.test.mjs`, `scripts/fixtures/typescript-patterns/` |
| The shipped review pack | `n/a` — the extension is documented (`D2`), never applied, so no shipped skill gains a language reference | `skills/typescript-patterns/SKILL.md` § Integration plan |

## Non-functional requirements

The project charter carries no `Standing requirements` list. Answered from the request alone:

| Requirement | Applies to | Status |
|-------------|-----------|--------|
| Error states | the fixture corpus and the flags | `covered` — the negative fixtures assert `TS1294`/`TS2589`/`TS1484` by code, so a compiler that stops refusing the pattern reds the suite |
| Observability | the measurement case | `covered` — the case prints both `Instantiations` counters, so a reader sees the measured delta instead of a claim |
| a11y, security-by-default, i18n-and-copy | — | `n/a` — a reference skill and a lint; no user-facing text, no input, no secret; committed artifacts English-only (`IR9`) |

## Retirements

Nothing can be removed: the unit is strictly additive at the surface level. Its computed
inventory: `skills/typescript-patterns/` (consumer: the agent session reading it; declared
in `D1`), `scripts/typescript-patterns.test.mjs` + `scripts/fixtures/typescript-patterns/`
(consumer: the root suite's worker pool, which runs every `scripts/*.test.mjs`), and the two
`tsconfig` keys (consumer: `tsc`, in every build and in the suite). No orphan surface lands: each
has a consumer in the same change.

`as any` is **not** a retirement candidate in this unit: the two pre-existing sites at
`src/index.ts:2664` and `:2903` are recorded as the declared budget in `ANTI_PATTERNS.md` and
pinned by the suite, so growth is caught and the existing rows are neither silently blessed nor
silently rewritten.

## Non-goals

- No language reference in any discoverable (shipped) skill — not `review-code`, not
  `execute-phase`, not `unit-lane` (`D1`, `D2`, `O2`).
- No new CLI subcommand: a language-named `runner` command would be a product surface, and the
  measurement belongs to a suite (`D3`).
- No bespoke AST scanner: the compiler owns erasability, and a second implementation would be a
  shadow copy (`D4`, `IR11`).
- No `scripts/ts-perf-benchmarks.mjs`: `scripts/` is gate-only (`D3`).
- No framework patterns (React/Vue), no build-tool configuration, no test-framework patterns —
  the issue's own `## Out of scope`.
- No second skill: one skill with sections (`S17`).

## Risk tier

Computed, never chosen: `bun packages/agentic-workflow/bin/agentic-workflow.mjs ceremony tier classify --base main` → `tier: standard`, `reason_kind: executable-content`.

- **Tier** — `standard` · **Task Size** — `understood: true`, `contained_risk: contained`, `resumable_from_diff: true`, `ceremony: unit-doc`, `verification: gates`
- **Named high-risk item** — none — not a high-tier unit

## Future

- **2026-12-07** — Re-measure the version matrix against the next pinned TypeScript at every
  train bump (the issue's own "quarterly review cycle" risk). `open`. Re-trigger: a
  `version-parity` bump that moves `typescript`, or a flag disappearing from `tsc --help`.
- **2026-12-07** — A `review-code` TypeScript axis, if the owner ever decides a language axis may
  ship in the review pack. `open`. Re-trigger: an owner decision amending the stack-agnostic
  working rule, which would then apply to every target project.
- **2026-12-07** — A giant-union and conditional-depth detector, if the compiler ever exposes a
  cost diagnostic that makes the rule decidable without a parser. `open`. Re-trigger: a `tsc`
  flag reporting instantiation cost per declaration.

## Future cost

- Every new pattern the skill documents owes a compiled fixture in
  `scripts/fixtures/typescript-patterns/`, or the suite's catalogue and corpus disagree — the
  corpus is the proof, and a pattern without one is a claim.
- The three TypeScript packages' `tsconfig.json` must keep `erasableSyntaxOnly` and
  `verbatimModuleSyntax`, or the suite reds: the flags are the mechanical half of `S3`.
- A TypeScript package added later owes both flags and a tsconfig row in the suite's package
  list, or its erasability is unchecked.

## Applicable tests

- `bun test scripts/typescript-patterns.test.mjs` — the whole contract: catalogue count, pattern
  ids, anti-pattern resolution, the modern-TS coverage, the migration guide, the integration
  plan, the flag declarations, the negative fixtures and the measured compile-time delta.
- `bun test scripts/skill-surface-counts.test.mjs` and `bun test scripts/normative-drift.test.mjs`
  — the new skill's classification and the five recomputed count cells.
- `bun test scripts/check-skill-context.test.mjs` — the new per-skill budget ceilings.
- `bun run build` in `packages/agentic-workflow-schema` — the two new flags over the built tree.

## Known pre-existing issues

- `packages/agentic-workflow-schema/src/index.ts` carries two `as any` sites (`:2664`, `:2903`).
  `does-not-affect` this unit: they are declared as the pinned budget in
  `references/ANTI_PATTERNS.md` and the suite pins the count, so the unit neither rewrites them
  nor claims a clean tree.
- The repository root has no `node_modules` of its own; each package resolves `tsc` locally.
  `does-not-affect`: the suite resolves the binary per package the same way the build does.
- `runner` refuses a bare `node` invocation and asks for `bun` (`AGENTS.md` § Runtime convention).
  `does-not-affect`: every command this unit records uses the bun form.
- **Nine crate-suite failures are environment-bound, not this unit's.** With this shell's exported
  `AGENTIC_WORKFLOW_DOC_EMBEDDINGS_*` and `NAN_API_KEY`, `bun run test` in
  `packages/agentic-workflow` answers three failures in `doc.query.test.mjs` and six in
  `doc.hybrid.test.mjs`; with those variables unset the same run is 95 suites PASS / 0 FAIL, and the
  two suites alone are `53 pass, 0 fail` (E18). `does-not-affect`: the red follows the exported
  configuration, and this unit touches no retrieval code.
- **Six pi-suite failures are environment-bound, not this unit's.** `bun run test:node` in
  `packages/pi-agentic-workflow` answers `1256 pass, 6 fail` with the embedding variables set and
  `1262 pass, 0 fail` without them (E20). `does-not-affect`: same class, same six names.
- **`scripts/corpus-delta-check.test.mjs`'s real-tree case is environmental on this machine.** It
  spends its 90-second bound in `buildCorpus` and then reports `git archive <sha> failed (null)`;
  the identical case fails in the primary checkout at `ec1fc8f82` and the archive itself succeeds
  from a shell. `does-not-affect`: the red is the suite's own time budget under load, reproduced
  outside this branch; it is reported, never excused.
- **Direct `bun test scripts/red-first.test.mjs` reds its shipped-history case at bun's default
  5 s bound.** That case walks the repository's full git history; `scripts/test-timeout-allowlist.json`
  already records the pre-existing condition (measured at `f349d7b5`, 120 s declared) and the
  declared runner applies it — the suite passes through `bun scripts/run-root-suite.mjs` (`G3`).
  `does-not-affect`: the walk grows with every landed unit; no assertion failed, only the default
  per-test bound was exceeded outside the declared runner.

## Tasks

The plan's two ledgers are the sibling files `planning-evidence.md` (`PE-###`) and
`planning-obligations.md` (`O##`) — the separate-file shape a `standard` scope freezes.

- [x] P1 — The gate suite and its verified fixture corpus, landed alone as the red commit (validator: `bun test scripts/typescript-patterns.test.mjs` exits 1 with the missing-catalogue case named)
  (Implements: S2, S3, S8, S9, S14)
  - Relevant files: scripts/typescript-patterns.test.mjs, scripts/fixtures/typescript-patterns/
- [x] P2 — The erasability flags in the three TypeScript packages and the three parameter-property fixes the flag refuses (validator: `rg -c '"erasableSyntaxOnly": true' packages/agentic-workflow-schema/tsconfig.json packages/pi-agentic-workflow/tsconfig.json packages/pi-nan-agentic-workflow/tsconfig.json` matches 3 and `bun run build` in packages/agentic-workflow-schema exits 0)
  (Implements: S3, S12, S14, S15)
  - Relevant files: packages/agentic-workflow-schema/tsconfig.json, packages/agentic-workflow-schema/src/config-jsonc.ts, packages/agentic-workflow-schema/src/verification-contract.ts, packages/pi-agentic-workflow/tsconfig.json, packages/pi-nan-agentic-workflow/tsconfig.json
- [x] P3 — The skill with its three references (validator: `bun test scripts/typescript-patterns.test.mjs` exits 0)
  (Implements: S1, S2, S4, S5, S6, S7, S10, S11, S13, S16, S17)
  - Relevant files: skills/typescript-patterns/SKILL.md, skills/typescript-patterns/references/TYPE_LEVEL.md, skills/typescript-patterns/references/MODERN_TS.md, skills/typescript-patterns/references/ANTI_PATTERNS.md
- [x] P4 — The plugin registration and the per-skill budget ceilings (validator: `bun packages/agentic-workflow/bin/agentic-workflow.mjs skill-context --skill typescript-patterns` exits 0 with PASS)
  (Implements: S1)
  - Relevant files: .claude-plugin/plugin.json, docs/workflow/SKILL_CONTEXT_BUDGETS.json
- [x] P5 — The five recomputed count cells (validator: `bun test scripts/normative-drift.test.mjs` exits 0 and `bun test scripts/skill-surface-counts.test.mjs` exits 0)
  (Implements: S1)
  - Relevant files: README.md, docs/workflow/SKILLS.md, docs/workflow/REPLICATE.md, docs/workflow/PORTABLE_PROMPT.md
- [x] P6 — The changeset intent file written by the generator (validator: `bun scripts/changeset-create.mjs` exits 0 and `bun scripts/lint-changeset.mjs` exits 0)
  (Implements: S1)
  - Relevant files: .changeset/
- [x] P7 — The roadmap row and the units projection, written by the emitter (validator: `bun packages/agentic-workflow/bin/agentic-workflow.mjs docs-generate --check` exits 0)
  (Implements: S10)
  - Relevant files: docs/ROADMAP.md, docs/generated/
- [x] P8 — The ledgers closed, the journal fragment written and the whole-tree gate run (validator: `bun scripts/local-gate.mjs` exits 0)
  (Implements: S1, S2, S3, S4, S5, S6, S7, S8, S9, S10, S11, S12, S13, S14, S15, S16, S17)
  - Relevant files: docs/features/871-advanced-typescript-patterns/SPEC.md, .agentic-workflow/journal/
- [x] P9 — The external-verify correction batch: the two blocker reproducers landed as red cases, then the fixture renumber, the family headings, the pair corpus, the counter pins and the two prose corrections (validator: `bun test scripts/typescript-patterns.test.mjs` exits 0)
  (Implements: S2, S8, S9, S11, S14, S17)
  - Relevant files: scripts/typescript-patterns.test.mjs, scripts/fixtures/typescript-patterns/, skills/typescript-patterns/references/TYPE_LEVEL.md, skills/typescript-patterns/references/MODERN_TS.md, skills/typescript-patterns/SKILL.md

### Path-protection plan

```text
path-protection-plan@1
freeze-after: none
kind | path | justification
created | scripts/typescript-patterns.test.mjs | the P1 red corpus: every contract case of issue #871 asserts here, landed alone and observed red at 7e156aa7a before any implementation (the repo's red-first rule)
created | scripts/fixtures/typescript-patterns/patterns.ts | the compiled corpus: one block per catalogue pattern P1-P24, the proof behind AC2/AC9
created | scripts/fixtures/typescript-patterns/anti-patterns.ts | the refused forms: three TS1294 and one TS1484 proven by a failing compile (AC14, O15)
created | scripts/fixtures/typescript-patterns/anti-patterns-dependency.ts | the value-and-type import the TS1484 refusal needs
created | scripts/fixtures/typescript-patterns/recursion.ts | the TS2589 reproducer for the recursion rule (R3, O9)
created | scripts/fixtures/typescript-patterns/bench-cheap.ts | the cheap half of the measured fixture pair (AC8, O11)
created | scripts/fixtures/typescript-patterns/bench-costly.ts | the costly half of the measured fixture pair (AC8, O11)
```

## Triaged steps

```text
TRIAGE — 871-advanced-typescript-patterns (feature)
Steps: research, design, plan, implement, tests, evidence, review, docs
Tiers: research: cheap, design: strong, plan: cheap, implement: cheap, tests: strong, evidence: strong, review: strong, docs: cheap
Skipped: release: small scope
Budget: strong
Fused: design + plan — one investigate→orient→ask→decide pass, carriers separated (activity-fusion@1)
relay: bootstrap-needed — no packet at .agentic-workflow/relays/871-advanced-typescript-patterns
relay-seam: ask (relay.seam; absent = ask) — the question stays open
relay-next: create .agentic-workflow/relays/871-advanced-typescript-patterns/ (charter → docs/features/871-advanced-typescript-patterns/SPEC.md) · ASK the owner: relay legs, or inline `/execute-phase 871-advanced-typescript-patterns P1` · STOP for the answer · on "relay" set `State: Active` in .agentic-workflow/relays/871-advanced-typescript-patterns/status.md then dispatch_relay(packet: ".agentic-workflow/relays/871-advanced-typescript-patterns", leg: "1") as the final action · legs: 9 = 8 phases + 1 coherence review
```

The owner's inline protocol supersedes the `design`, `review` and `release` catalog steps for this
run: the requirements are the issue's own text, the frozen ledgers are the plan, the owner reviews
the diff himself, and §4 of the protocol forbids the relay packet for this change — the lane runs
as one session through P1–P8.

## Findings

| id | S# / file:line | axis | severity | impact | class | route |
|---|---|---|---|---|---|---|

## Log

- **L1** — 2026-12-07, the request, verbatim:
  ```
  Apply to this repository: issue #871
  ```
  The issue's body is quoted verbatim as `S1`–`S17` in `## Specs`; its acceptance checklist is
  the source of `S1`–`S10` and its scope sections the source of `S11`–`S17`.
- **D1** — 2026-12-07, the unit ships repo-internal (`metadata.internal: true`), never as a
  shipped product surface. Authority: issue #871 AC1's own wording plus `AGENTS.md` § Working
  rules (stack-agnostic). Detail: `decisions.md` `D1`.
- **D2** — 2026-12-07, S7's `review-code` extension is documented, not applied: a shipped review
  pass may not carry a language. Detail: `decisions.md` `D2`.
- **D3** — 2026-12-07, S8's benchmark lands as a suite case over `tsc --extendedDiagnostics`, not
  as `scripts/ts-perf-benchmarks.mjs` (`scripts/` is gate-only). Detail: `decisions.md` `D3`.
- **D4** — 2026-12-07, the erasability anti-patterns are enforced by `erasableSyntaxOnly` +
  `verbatimModuleSyntax`, not by a bespoke scanner. Detail: `decisions.md` `D4`.
- **D5** — 2026-12-07, the issue's `satisfies` inline comment is contradicted by the pinned
  compiler and the reference documents the measurement. Detail: `decisions.md` `D5`.
- **D6** — 2026-12-07, the recursion row names the shape that actually raises `TS2589`. Detail:
  `decisions.md` `D6`.

- **E1** — 2026-12-07, `bun test scripts/typescript-patterns.test.mjs` at the red commit `7e156aa7a` · exit 1 · `4 pass, 10 fail` — the four fixture-driven cases (corpus compiles, recursion, erasability, measurement) pass, every case that reads the catalogue fails on the missing skill.
- **E2** — 2026-12-07, `packages/agentic-workflow-schema/node_modules/.bin/tsc --version` · exit 0 · `Version 7.0.2` — the pinned compiler every claim below was measured on (`PE-001`).
- **E3** — 2026-12-07, the flag probe on the pre-change tree · `tsc --noEmit --erasableSyntaxOnly` refuses exactly three sites (`src/config-jsonc.ts:56`, `src/verification-contract.ts:755`, `:756`), `--verbatimModuleSyntax` passes all three packages · exit 0 with the flag (`PE-002`, `PE-003`, `PE-012`).
- **E4** — 2026-12-07, `tsc … --erasableSyntaxOnly --verbatimModuleSyntax scripts/fixtures/typescript-patterns/anti-patterns.ts` · exit 1 · exactly one `TS1484` and three `TS1294`, one per refused construct (`O15`).
- **E5** — 2026-12-07, `tsc … scripts/fixtures/typescript-patterns/recursion.ts` · exit 1 · `TS2589: Type instantiation is excessively deep and possibly infinite` (`O9`).
- **E6** — 2026-12-07, `tsc … --extendedDiagnostics` over the fixture pair, run twice with identical output · `Instantiations 2046 → 2211`, `Types 6342 → 6881` — the deterministic counters the suite asserts, never the timings (`O11`, `PE-009`).
- **E7** — 2026-12-07, `tsc … --noUnusedLocals scripts/fixtures/typescript-patterns/patterns.ts` · exit 0 · every documented pattern compiles and nothing in the corpus is dead (`O4`).
- **E8** — 2026-12-07, `cd packages/agentic-workflow-schema && bun run test` after the two class rewrites · exit 0 · `985 pass, 0 fail` — the parameter-property removal is behaviour-preserving under the package's own suite.
- **E9** — 2026-12-07, `bun run build` in `packages/agentic-workflow-schema` · exit 0, and `tsc --noEmit -p tsconfig.json` in `packages/pi-agentic-workflow` and `packages/pi-nan-agentic-workflow` · exit 0 each, under both new flags (`O6`).
- **E10** — 2026-12-07, `bun test scripts/typescript-patterns.test.mjs` at the branch head · exit 0 · `14 pass, 0 fail`, printing `measured Instantiations 2046 (4-member record) → 2211 (200-member union), Types 6342 → 6881` (`O3`–`O12`, `O15`).
- **E11** — 2026-12-07, `bun scripts/skill-lint.mjs` · exit 0 · `0 finding(s)`, `verdict: PASS` — two `SL-04 unpinned-url` findings on the issue links were repaired before this run.
- **E12** — 2026-12-07, `bun packages/agentic-workflow/bin/agentic-workflow.mjs skill-context --skill typescript-patterns` · exit 0 · `main-est 2785 · lines 206 · refs 3 · desc-est 103`, `PASS context budgets` (`O13`).
- **E13** — 2026-12-07, `bun scripts/skill-surface-counts.mjs` · exit 0 · `skill-files 34 · user-facing 16 · workflow-internals 16 · metadata-internal 2 · discoverable 32` (`O1`, `O16`).
- **E14** — 2026-12-07, `rg -c -i typescript skills/review-*/SKILL.md skills/execute-phase/SKILL.md skills/unit-lane/SKILL.md` · exit 1 · no match — no shipped review pass, executor or lane names a language (`O2`, `D1`, `D2`).
- **E15** — 2026-12-07, differential against `git archive origin/main` extracted to `/tmp`: `skill-surface-counts --root <base>` answers `33 / 16 / 16 / 1 / 32 / 19` against this head's `34 / 16 / 16 / 2 / 32 / 20` — the only deltas are the new skill and its references, and `discoverable` stays 32; `reading-coverage --repo <base>` answers `278 in scope · 0 findings` against this head's `282 in scope · 0 findings`; `skill-lint --root <base>` answers PASS as this head does.
- **E16** — 2026-12-07, the version floors cannot come from the pinned compiler (it knows 7.0.2 only), so the four were verified against independent release-note summaries in one lookup: `satisfies` 4.9, `const` type parameters 5.0, `using` declarations 5.2, inferred type predicates 5.5 (`PE-014` keeps the re-measure open).
- **E17** — 2026-12-07, `bun test scripts/promise-coherence.test.mjs` · exit 0 · `44 pass, 0 fail` (the ceiling prose had to spell each `ceil(A x 1.10) = B` equation singly), `bun test scripts/reading-coverage.test.mjs` · exit 0 · `6 pass, 0 fail` (four ledger rows added for the new skill files), `bun test scripts/normative-drift.test.mjs` · exit 0 · `24 pass, 0 fail`, `bun test scripts/skill-surface-counts.test.mjs` · exit 0 · `9 pass, 0 fail`, `bun test scripts/pre-execution-quality.test.mjs` · exit 0 · `2 pass, 1 skip` (`O14`, `O16`).
- **G1** — 2026-12-07, `bun scripts/run-root-suite.mjs --jobs 4` · 154 suites · `153 PASS, 1 FAIL` — the one red is `scripts/corpus-delta-check.test.mjs`'s real-tree case, `git archive <sha> failed (null)` after 90 s. Base-reproduced: the same suite run in the primary checkout at `ec1fc8f82` fails the same case with the same symptom, so the red is environmental (spawn under box load), not this unit's; the suite alone is `30 pass, 1 fail` there and here.
- **P1** — 2026-12-07 18:58, the red corpus: the suite plus its five fixtures, landed alone · `7e156aa7a`.
- **P2** — 2026-12-07 19:05, the erasability flags in the three TypeScript packages and the three parameter-property fixes · `e5e540dcd`.
- **P3** — 2026-12-07 19:20, the skill and its three references, plus the registration, the per-skill ceilings and the two recomputed count cells · `145ac8cb4`.
- **P4** — 2026-12-07, the plugin registration verified by `scripts/pre-execution-quality.test.mjs`'s sorted-and-registered assertions, with the ceilings measuring under the shipped defaults' headroom (`E12`).
- **P5** — 2026-12-07, the five count cells: two changed (`34 source skills`, `2 metadata-internal`) and three unchanged (`16 user-facing`, `16 internals`, `32 discoverable`) — `E13`/`E15` are the receipts.
- **P6** — 2026-12-07 19:42, the changeset intent file from the generator, four entries, `lint-changeset` ok · `68b32422c`.
- **P7** — 2026-12-07 19:43, the roadmap row and both projections written by `docs-generate`; `docs-generate --check` answers PASS · `68b32422c`.
- **P8** — 2026-12-07, the ledgers closed (16 rows `verified` against the foreground runs above), the journal fragment written through `journal write`, and the whole-tree gate run (`G1`).
- **E18** — 2026-12-07, `cd packages/agentic-workflow && bun run test` with the exported `AGENTIC_WORKFLOW_DOC_EMBEDDINGS_*`/`NAN_API_KEY` variables scrubbed · exit 0 · 95 suites PASS, 0 FAIL; with them set the same run is `3 fail` in `doc.query.test.mjs` and `6 fail` in `doc.hybrid.test.mjs` — the documented environment-bound class, and the two suites alone are `53 pass, 0 fail` scrubbed (`## Known pre-existing issues`).
- **E19** — 2026-12-07, `bun run test:node` in `packages/agentic-workflow` scrubbed · exit 0; in `packages/agentic-workflow-schema` · exit 0; in `packages/pi-nan-agentic-workflow` · exit 0.
- **E20** — 2026-12-07, `bun run test:node` in `packages/pi-agentic-workflow` scrubbed · exit 0 · `1263 tests, 1262 pass, 0 fail`; with the embedding variables set the identical six cases fail (`default-on`, `withhold`, `tuning`, `#719 AC6`), the same six the unit-857 log recorded at its own base.
- **E21** — 2026-12-07, `bun scripts/local-gate.mjs --no-bail --jobs 4` · exit 1 · `local-gate: FAILED root-suite`, then five dependent steps skipped (`crate-suite-bun`, `crate-suite-node`, `schema-node-compat`, `pi-node-compat`, `pi-compat-guard`). The red is `G1`'s environmental case; the five skipped steps were then run by hand (E18–E20) and three of them are green scrubbed, `crate-suite-node` green, `pi-compat-guard` not run — it needs the registry, and this change adds no peer-floor surface.
- **E22** — 2026-12-07, `bun packages/agentic-workflow/bin/agentic-workflow.mjs unit-lineage --unit 871-advanced-typescript-patterns` · exit 0 · `LINEAGE OK — lane-era (triage block re-derives) · obligations closed (16)`.
- **D7** — 2026-12-07, the push runs under the hook's documented escape hatch `AGENTIC_WORKFLOW_SKIP_LOCAL_GATE=1` (the hook's own contract: "record why in the PR"). Reason: the whole-tree gate's only red at this head is `scripts/corpus-delta-check.test.mjs`'s real-tree case, which spends its own 90-second bound and reports `git archive … failed (null)` — reproduced in the primary checkout at `ec1fc8f82` with the same symptom, with the archive itself succeeding from a shell, so the red is the suite's time budget on this machine (E21, G1), not this unit's; every other root suite is green at this head, and the five steps the red made the gate skip were run by hand (E18–E20). No suite, assertion or allowlist was touched. Authority: the owner's "Create the PR" order and the hook's own hatch contract.

- **L2** — 2026-12-07, the correction request, verbatim: "triage and fix those
  that deserve to fix but understand the context before fix and check you
  haven't broke another different thing, if you have done, start the loop again
  until you fixed full symbol/related stuff" — the response to the external
  verify's `NEEDS-DECISION (2)` receipt.
- **R1** — 2026-12-07, external verify at `HEAD a76d2e009` (base `ffc477f20`) ·
  verdict `NEEDS-DECISION (2)` · 2 blockers, 5 advisories · receipt:
  `docs/features/871-advanced-typescript-patterns/external-verify.md`.
- **E23** — 2026-12-07, the correction red run at `1c6ec29f0` ·
  `bun test scripts/typescript-patterns.test.mjs` · exit 1 · `13 pass, 4 fail` —
  `fixture comments carry the final catalogue ids`, `type-level reference
  carries the four family headings`, `every documented before/after pair is
  compiled` and the `Baseline: TS 5.5+` assertion each failed exactly as its
  reproducer predicted (O17, O18, O20, S17).
- **E24** — 2026-12-07, after the batch's fixes (`d12b98b79` … `983aa3978`) ·
  same command · exit 0 · `17 pass, 0 fail`, printing `measured Instantiations
  2046 (4-member record) → 2211 (200-member union), Types 6342 → 6881` — the
  foreground validator runs that flip O17–O20.
- **E25** — 2026-12-07, three consecutive foreground runs of the measurement
  case printed the identical counters (`2046 → 2211`, `6342 → 6881`) — PE-015,
  the determinism O19's exact-value assertions rest on.
- **E26** — 2026-12-07, the targeted battery after the batch ·
  `skill-surface-counts` 9 pass, `normative-drift` 24 pass,
  `check-skill-context` 1 pass, `promise-coherence` 44 pass,
  `reading-coverage` 6 pass, `test-obligation-tags` 24 pass,
  `pre-execution-quality` 2 pass, `unit-doc-contract` 21 pass · `skill-lint`
  PASS (0 findings) · `skill-context --skill typescript-patterns` →
  `main-est 2799 · lines 207 · refs 3 · desc-est 103`, PASS ·
  `docs-generate --check` PASS · `phase-lint` PASS (fingerprint
  `544dfaedc67ea5a5…`) — all exit 0.
- **G2** — 2026-12-07,
  `path-guard --unit docs/features/871-advanced-typescript-patterns --phase P9
  --base 8df11b96c` · exit 0 · `PATH-GUARD pass — justified` (freeze-after:
  none, checked 12) — after the unit's missing `path-protection-plan@1`
  declaration was supplied: the block never existed, so every path-guard run on
  this unit failed `malformed-declaration` before the batch (pre-existing
  carrier gap, closed here).
- **G3** — 2026-12-07, `bun scripts/run-root-suite.mjs --jobs 4` · exit 0 ·
  154 suites · `154 PASS, 0 FAIL` — the whole-tree check; `red-first.test.mjs`
  passes within its 120 s allowlist bound (a direct `bun test
  scripts/red-first.test.mjs` hits bun's default 5 s on the shipped-history
  case — the pre-existing condition `scripts/test-timeout-allowlist.json`
  already records, measured at `f349d7b5`, not a regression).
- **D8** — 2026-12-07, two acceptance clauses are re-cut to the shape the bytes
  prove: AC9's per-pair "measured difference" clause (D3 scoped measurement to
  the fixture pair, and the halves are all compiled now) and AC11's "numbered
  as patterns" precision (invasive forms are P-ids; refused forms carry their
  rule ids). Authority: external-verify advisory 3 and blocker 2's own smallest
  action. Detail: `decisions.md` `D8`.
- **P9** — 2026-12-07, the correction batch: ledgers frozen at `8df11b96c`, red
  corpus `1c6ec29f0`, B1 `d12b98b79`, B2 `195e7446c`, A3 `9ea707927`, A2
  `7ebf42a48`, A1+A4 `983aa3978`; disclosed: three fixture comment fixes
  (`recursion.ts`, `bench-cheap.ts`, `bench-costly.ts`) ran through shell
  commands before their P9 justification records existed — recorded in
  `decisions.md`'s path-protection rows; comment bytes only, no assertion
  touched.
- **G4** — 2026-12-07, the owner-ordered integration and push: `origin/main`
  merged at `c86c50b85` (shared-merge drivers resolved the three overlapping
  files; the `units.md` projection re-emitted at `8d258cd4c`), then the
  pre-push hook's `local-gate --skip-network --jobs 2 --push-base a76d2e009`
  · exit 0 · `local-gate: PASS — 21 step(s) in 683s` · pushed
  `a76d2e009..8d258cd4c`. Two earlier hook runs were refused: once by
  `crate-suite-bun` on the env-bound `doc.query`/`doc.hybrid` pair with the
  ambient embeddings config set (E18's class; green scrubbed), twice by
  `corpus-delta-check`'s real-tree case timing out under full-pool load (A5's
  environmental class — green standalone and at `--jobs 2`). The push ran with
  that config scrubbed and the documented `AGENTIC_WORKFLOW_GATE_JOBS` knob at
  2; no suite, assertion or allowlist was touched and no hatch was used.
- **F1** — `scripts/fixtures/typescript-patterns/anti-patterns.ts:1,6,12,17`
  (with `recursion.ts:1`, `bench-cheap.ts:1`, `bench-costly.ts:1`) — the draft
  catalogue ids in the fixture comments · fold d12b98b79 — renumbered to the
  final catalogue, the red reproducer at `1c6ec29f0` green at `E24`, O17
  verified.
- **F2** — `skills/typescript-patterns/references/TYPE_LEVEL.md` (AC11) — the
  family headings AC11 names as its proof did not exist · fold 195e7446c —
  the four headings and their ✅/❌ forms landed, the red reproducer at
  `1c6ec29f0` green at `E24`, O18 verified.
- **F3** — `skills/typescript-patterns/SKILL.md:67` — "at build time" named
  the wrong runner · fold 983aa3978 — the root suite is named.
- **F4** — `skills/typescript-patterns/references/ANTI_PATTERNS.md:54` (AC8) —
  "the suite asserts the counters" overstated an ordering-only assertion · fold
  7ebf42a48 — the exact counters are pinned, O19 verified, PE-015 (`E25`).
- **F5** — `skills/typescript-patterns/references/MODERN_TS.md` (S17) — the
  issue's "target TS 5.5+ as baseline" had no stated home · fold 983aa3978 —
  the baseline line states it.
- **F6** — `SPEC.md` AC9 — "its measured difference … that same case" held
  only for the fixture pair · fold 9ea707927 — every pair half now compiles
  (O20, `E24`) and AC9's clause is re-cut (D8).

## Next

Hand the correction batch to the owner for the blockers-only recheck: both
external-verify blockers are folded (`F1`, `F2`), the five advisories triaged
(four folded — `F3`–`F6`, one report-only in `external-verify.md`), every
obligation `verified` (`O1`–`O20`), and the whole tree is `154 PASS / 0 FAIL`
(`G3`). The owner's verdict on the receipt in `external-verify.md` decides the
unit; the stack-agnostic boundary drawn in `decisions.md` `D1`/`D2` stands as
the unit's one standing question.

## References

- Issue [#871](https://github.com/gtrabanco/agentic-workflow/issues/871) — `Closes #871`.
- Issue [#867](https://github.com/gtrabanco/agentic-workflow/issues/867) and issue
  [#870](https://github.com/gtrabanco/agentic-workflow/issues/870) — the complementary coverage
  the skill links; both are open proposals, so the skill cites them as related, never as shipped
  surfaces.
- `docs/features/871-advanced-typescript-patterns/decisions.md` — `D1`–`D6`, the boundary this
  unit draws around the stack-agnostic rule.
- `docs/features/871-advanced-typescript-patterns/planning-evidence.md` — `PE-001`–`PE-014`.
- `docs/features/871-advanced-typescript-patterns/planning-obligations.md` — `O1`–`O15`.
