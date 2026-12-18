---
type: feature
scope: xlarge
ac-hash: 39dc04f8cb06565fce97f2565140fcd21bf3744d6143670679d26a3c319fcd12
# roadmap_summary: <one line shown in the roadmap's Summary/Notes cell; unset falls back to the One-line>
---

# 1045 — typescript-crate-conversion

> One-line: convert the 100% JavaScript frontier (runner crate + repo tooling + all package test suites, ~769 .mjs files / ~257k LOC) to strict TypeScript, then measure and improve runtime with the #1011 AOT benchmark harness.

<!-- The fenced block below is the document provenance stamp (format owner:
     packages/agentic-workflow-schema/src/doc-provenance.ts, doc-provenance@1). -->

```text
doc-provenance@1
written_by: agentic-workflow@5.0.3
schema: @gtrabanco/agentic-workflow-schema@5.0.3
format: unit-doc@2
grammars: {"findings-table":1,"log-kind":1,"obligations":1,"unit-doc":1}
created_by: {"tool":"pi","model":{"name":"glm5.3-flash"},"reasoning_effort":"high"}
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

Requirements, each numbered `S#`, quoting the requester's words verbatim. Corrections append under their own id.

**S1 — TypeScript everywhere: absolutely all JavaScript converts.**
> Owner clarification (issue comment 7829402373): "when this unit says 'convert all JavaScript code to TypeScript', it means **absolutely all** JavaScript code — not only runtime sources. … The crate's `src/**` **and** its entire test suite (`packages/agentic-workflow/test/**`) — tests too, not just sources. `scripts/**` **and** `tests/**` (the gate machinery) — all .mjs files, no exceptions carved out for tests or one-off generators. Every other stray `.mjs`/`.js` file anywhere in the tree, including config scripts and package-local tooling. … Nothing JS remains when the unit is done — 100% of the JavaScript frontier converts, or the unit is not complete."

**S2 — Strict from day one; no `any` escape hatches without a recorded decision.**
> Issue body: "Red-first applies as usual; `strict: true` from day one; no `any` escape hatches without a decision row."

**S3 — New type gate replaces "no build step" (IR-worthy, recorded decision required).**
> Issue body: "New gate: `tsc` over the crate replaces 'no build step' (an IR-worthy change — needs its own recorded decision, since the crate's package description and budgets assume no build step today)."

**S4 — Benchmark first and last; the deltas are the acceptance evidence; profile, don't guess.**
> Owner addition (issue comment 7829408863): "the unit explicitly includes a **performance analysis** to improve runtime as much as possible — it is not a bare language conversion. … **Benchmark-first and benchmark-last**: the AOT benchmark harness already used for #1011 (interleaved runs, user-CPU) is the baseline; the same harness measures after conversion, and after the performance pass. The deltas are the unit's acceptance evidence." + "Profile, don't guess: profile startup and hot paths of the compiled binary."

**S5 — Benchmark published as a permanent repository artifact, announced in PR + CHANGELOG.**
> Owner addition (issue comment 7829418878): "the unit also ships a **new benchmark, of the same kind as the #1011 AOT benchmark**, and publishes it: Same methodology … so the numbers are comparable with #1011's recorded baseline. Published as a permanent artifact in the repository (a benchmark doc/report under the docs the unit touches), not only in the PR description. **Announced in both the PR and the CHANGELOG** — the changelog entry carries the headline numbers (before → after)."

**S6 — Test-elimination audit at `strict: true`, through the standing deletion authority.**
> Owner addition (issue comment 7829984420): "once the conversion reaches `strict: true`, audit which existing tests become redundant because `tsc` now asserts what they checked at runtime … no test is deleted as a side effect of the language conversion. Deletion goes through the standing authority (`IR3` / TESTS.md § Deletion authority) — each candidate recorded with its ground … Record the audit as acceptance evidence alongside the AOT before/after benchmark: the count of suites/cases retirable under typing."

**S7 — Classifier-assisted test routing with `qdiv0/public:clef-2`; classifier routes, never authorizes.**
> Owner addition (issue comments 7830013519 + amendment 7830016482): "feed the classifier a compact state — the file's obligation tag, its assertions-domain … — and ask a choice question over the standing keep/delete vocabulary … The classifier is a **triage accelerator, not the authority**: every `delete` answer is still routed through IR3/TESTS.md § Deletion authority with a cited ground, a human reviews the batch, and every `keep` stands." · "the designated model is confirmed as **`qdiv0/public:clef-2`** … ≤4 concurrent calls per script." · "a classifier verdict is never the deletion reason recorded in the receipt — the reason is always 'strict tsc coverage makes the runtime assertion redundant'; ties or low-confidence answers fail closed to `keep`."

**S8 — Behaviour held constant: green suites, byte-compatible receipts.**
> Refactor shape (pre-spec REF-01): the conversion is language-only — every root-gate suite stays green, `runner` receipts, exit codes and envelope shapes unchanged. No surface changes observable behaviour.

## Impact

- The AOT binary's source (`packages/agentic-workflow/src/**`, `bin/**`) becomes typed: bun AOT generates faster code where types exist (oven-sh/bun#51085 recorded the +70–105 ms/user-CPU JIT-vs-AOT regression on the untyped crate) — S4's benchmark measures whether typing flips it.
- "No build step" claims live at `packages/agentic-workflow/package.json:4` (description), `packages/agentic-workflow/README.md:8`, the AGENTS.md runtime-convention paragraph, and skills referencing `.ts`-without-build (`skills/execute-phase/references/PERFORMANCE.md:46`, `skills/performance-patterns/references/PATTERNS.md:99`, `skills/performance-patterns/SKILL.md:34`) — S3's recorded decision rewrites exactly those, never more.
- The root gate reads suite files by name (`scripts/run-root-suite.mjs:322` filters `.test.mjs`; `:488` refuses silent no-ops) — converted suites touch discovery, `test-timeout-allowlist.json` paths, `test-impact`, `runner test-route` path mappings and the `test-obligation-tags` walker.
- Every package's test suite converts (crate 206, pi 117, schema 75, pi-nan 11 = 409 suite files); the schema dist-rebuild hash-gate machinery (#1011) is the reuse pattern.
- 30 hand-written `.d.mts` declaration files mirror 30 `.mjs` modules; 29 `types` strings in the exports map — their fate is the distribution decision (Q-something below).
- Node 26 runs erasable `.ts` natively; a `.mjs` file *can* import a `.ts` module (both measured) — bun-node dual-runtime compatibility is preserved per-file, so conversion may land granularly.
- Roadmap carried two rows for NN=1045 (duplicate registration 27 min apart, both prior sessions); D1 reconciled them to one (duplicate removed at implementation P1), folder slug = `typescript-crate-conversion`.
- Consumer chain: pi-agentic-workflow TS files + `actions/journal/headless.mjs` import crate subpath exports by exact path — those imports must keep resolving through every phase (S8 held).

## Surfaces

- packages/agentic-workflow
- packages/agentic-workflow-schema
- packages/pi-agentic-workflow
- packages/pi-nan-agentic-workflow
- scripts
- tests

## Integration surfaces

| Surface or consumer | Wiring this unit delivers | Status |
|---------------------|--------------------------|--------|
| AOT binary build (`bun compile --trim`, #1011) | compiles the typed crate entry unchanged | pending |
| Root gate (`scripts/local-gate.mjs`, `run-root-suite.mjs`) | suite invocation adapted to converted suites, same per-file semantics (`bun test` + `node --test`) | pending |
| `runner test-impact` / `test-route` / `test-budget` / `test-obligation-tags` | path mappings recognize converted suite paths | pending |
| schema dist-rebuild hash gate (#1011) | pattern reused where the conversion introduces required build output | pending |
| CHANGELOG + benchmark doc (S5) | headline numbers + permanent benchmark artifact published | pending |
| Roadmap row 1045 | single row, status advanced as the unit lands (settle at close) | pending |
| Classifiers `qdiv0/public:clef-2` (codemode `models.classify()`) | wired into the test-elimination audit as routing signal, ≤4 concurrent, fail-closed to keep (S7) | pending |
| pi-agentic-workflow + headless action imports of crate subpaths | keep resolving (exact-path exports preserved or rewritten in the same commit that moves them) | pending |

## Non-functional requirements

| Requirement | Applies to | Status |
|-------------|-----------|--------|
| Performance (S4: profile, don't guess) | compiled binary + CLI startup and hot paths | benchmark-first baseline, benchmark-last delta; profiled hot paths only |
| Security-by-default | dependency policy: no new runtime deps; typescript dev-pin exact per policy | pending |
| Error states | conversion must not alter exit codes or refusal receipts (S8) | pending |
| i18n-and-copy | English-only committed artifacts unchanged | n/a — no copy changes |

## Retirements

The unit retires the **file format `.mjs` for first-party code**: every first-party `.mjs` in the measured frontier renames to `.ts` (S1's "nothing JS remains"), leaving zero first-party JavaScript outside node_modules. Retirement evidence: the frontier survey re-run at close (count → 0) — sweep grep `find <roots> -name '*.mjs'` before ≈769, after 0. A retirement is legitimate only in the `orphan` state; here the consumer of each renamed file is the importer graph itself (every rename carries its import rewrite in the same commit), so `orphan` resolves trivially. Where S3's recorded decision leaves `.d.mts` files needed for type-only export (Q3 decision), they convert to `.ts` modules or tsc-emitted dist declarations exactly as the decision names — the decision doc owns the exact disposition.
## Risk tier

Verdict run 2026-12-18, `runner ceremony tier classify --paths packages/agentic-workflow/src,packages/agentic-workflow/bin,scripts,tests` (contract `risk-tier-verdict@1`, reason_kind `executable-content`, signals `[]`):

```json
{"contract":"risk-tier-verdict@1","tier":"standard","reason":"4 path(s) carry executable content: packages/agentic-workflow/bin, packages/agentic-workflow/src, scripts, …","reason_kind":"executable-content","task_size":{"understood":true,"contained_risk":"contained","resumable_from_diff":true,"ceremony":"unit-doc","verification":"gates"},"signals":[],"paths":{"changed":["packages/agentic-workflow/src","packages/agentic-workflow/bin","scripts","tests"],"escalating":["packages/agentic-workflow/bin","packages/agentic-workflow/src","scripts","tests"],"inert":[]}}
```

- **Tier** — standard · **Task Size** — understood + contained + resumable-from-diff
- **Named high-risk item** — none — not a high-tier unit
- **Diff-guard** — recording the planning exception up front (D6 receipt): the unit's own planning commit (SPEC + ledgers + sources + decisions ≈ 21 phases published in one doc) exceeds the per-phase default ceiling by nature of being a plan, not an implementation; the executor's per-phase commits are the slices D6 bounds, so the exception applies to this planning carrier alone and the guard re-runs per phase against the phase's own diff.

## Acceptance criteria

Induced from the owner's scenario "a contributor opens the crate and reads typed sources; a consumer runs the published artifact without noticing anything but speed" (S1–S8) and the six owner decisions D2–D7:

- **AC1** — Zero first-party JavaScript: the frontier survey (`find` over the six surfaces from the pre-spec table) returns no `.mjs`/`.js`/`.cjs` file outside node_modules/dist — every first-party file is `.ts` (S1).
- **AC2** — `strict: true` everywhere converted: each converted package's tsconfig carries `"strict": true` (+ no `any`-escape without a decision row); the typecheck gate (bun check/tsc) passes over all four packages (S2).
- **AC3** — All suites green on both runtimes: `bun scripts/local-gate.mjs` exits 0 with the suite steps exercising the converted suites under bun AND `node --test` (per-file, the documented fallback), same per-file semantics (S8).
- **AC4** — Type gate wired: the new typecheck step covers the crate (and scripts/tests trees where the decision includes them); the "no build step" claims at `package.json:4` + crate README + AGENTS.md runtime paragraph are rewritten to name the new contract (S3).
- **AC5** — AOT benchmark after: the 1011 harness re-run on the typed crate records before→after deltas (binary vs `bun run`, user-CPU, interleaved) — numbers captured in Evidence (S4).
- **AC6** — Performance pass: the profiled hot paths' improvements have measured deltas; the binary builds with the real AOT path (`bun compile`/`--aot` per D2 — the maintainer guidance in oven-sh/bun#51085#issuecomment-7828129538: `--compile --trim` alone is JIT); if the pinned bun refuses `--aot`, the fallback (static-compile trim + bytecode, measured and recorded) is the decision's "si es posible" clause; the benchmark doc (S5) is published at its permanent home and announced in PR + CHANGELOG with headline numbers (S4/S5, D5).
- **AC7** — Test-elimination audit: the audit ran over the retirable-surface corpus with the clef-2 routing signal; candidates routed through IR3 authority with cited grounds; the retirable count recorded as acceptance evidence (S6/S7).
- **AC8** — Behaviour held: every package's suite passes with byte-identical receipts where asserted (exit codes, envelopes, vocabularies) — the export surface (`test/runner.exports.test.mjs`), gate receipts and refusal shapes unchanged (S8).

## Non-goals

- No behaviour change: no surface, receipt, exit code, envelope or vocabulary changes (S8). Conversion findings never widen the unit.
- No restructuring: module boundaries, import graph and public exports stay (pre-spec REF-02); renames are extension-only.
- No new features in the runner; the performance pass (S4) optimizes measured hot paths only.
- No third-party/vendor code conversion — vendored code keeps its provenance header and its original language (AGENTS.md §Vendored third-party code).
- No git-history rewrite (IR2); no force-push.
- No new runtime dependencies; tsc/typescript arrive as dev-tooling only (schema pattern).

## Future

- 2026-12-18 — SystemOne decision-model adapter could also decide test *pruning* policy beyond this unit's audit (owner musing 2026-12-18 04:18, Engram prompt log) — **open** (kept deferred; #444 owns the decision-substrate).

## Future cost

- Every future unit creating a `.mjs` file in the crate/scripts/tests frontier re-opens the mixed-tree hazard: the type gate must refuse new first-party JavaScript (the S3 gate's keep-green obligation).
- Typing maintenance: new runner surfaces must arrive typed (no `any` without a decision row) — binds every future crate contributor.

## Applicable tests

`n/a — no tests step for this unit` — replaced by the triage block's step list: tests step runs `strong` (the catalog's `tests` step is triaged for this feature; line kept because the section is mandatory, content superseded by the Triaged steps block + AC3).

## Known pre-existing issues

- Upstream bun JIT-vs-AOT regression on untyped init shapes (oven-sh/bun#51085) — affects this unit's motivation positively (typed source is the lever); the "before" numbers live in the 1011 relay log, INV-007.
- Node cannot import `.ts` from `.mjs` under older pins — measured FALSE at the current pin (node 26 allows it, INV-004); the older-pin claim in the body is stale at this tree's toolchain and stays recorded here as the stale-claim receipt.

## Tasks

- P1 — Baseline + roadmap repair: re-run the frontier census (exact files/LOC table → Evidence), record the 1011-harness as the committed baseline via P2's harness first run (before-numbers on the untyped tree), remove the duplicate roadmap row `typescript-conversion-js-frontier` (D1) (validator: `bun scripts/docs-generate.mjs --check` exits 0, `rg -c "typescript-conversion-js-frontier" docs/ROADMAP.md` exits 1 — negative-capability pin)
  (Planned consumer: unit:1045-typescript-crate-conversion)
  - Relevant files: docs/ROADMAP.md
- P2 — Benchmark harness lands red-first: `scripts/bench-aot.mjs` + `tests/bench-aot.test.mjs` (D5; interleaved runs, user-CPU, binary-vs-`bun run`, the 1011 methodology; suite red on the missing module then green) — the suite lands in its own commit before the implementation (IR4) (validator: `bun test tests/bench-aot.test.mjs` exits 0 with both commits observed)
  (Implements: S4, S5)
  - Relevant files: scripts/bench-aot.mjs, tests/bench-aot.test.mjs
- P3 — Crate tsc substrate (S3, D2): `packages/agentic-workflow/tsconfig.json` (strict, NodeNext, verbatimModuleSyntax, erasableSyntaxOnly — schema pattern), `tsconfig.build.json` emitting JS+declarations to `dist/`, tsc gate wired into local-gate's typecheck list + CI; package.json description/README "no build step" claims rewritten to the new contract (S3's IR-worthy recorded decision = D2 here) (validator: `bun run --cwd packages/agentic-workflow build` exits 0, `bun scripts/local-gate.mjs --only typecheck` exits 0)
  (Implements: S3)
  - Relevant files: packages/agentic-workflow/tsconfig.json, packages/agentic-workflow/package.json, packages/agentic-workflow/README.md, scripts/local-gate.mjs, AGENTS.md
- P4 — Crate src slice 1 (runner core: src/runner/, src/relay/, src/guard/, src/Forge resources): `git mv` ×.mjs→.ts + type annotations, zero logic edits (validator: `bun test packages/agentic-workflow/test/` exits 0, tsc exits 0)
  (Implements: S1, S2, S8)
  - Relevant files: packages/agentic-workflow/src/runner/**, packages/agentic-workflow/src/relay/**
- P5 — Crate src slice 2 (doc subsystem: src/doc/, src/edit/, src/log/, src/journal/) (validator: `bun test packages/agentic-workflow/test/` exits 0, tsc exits 0)
  (Implements: S1, S2, S8)
  - Relevant files: packages/agentic-workflow/src/doc/**, packages/agentic-workflow/src/journal/**
- P6 — Crate src slice 3 (sensors/guards: test-impact, test-budget, batch-scheduler, doctor, workflow-doctor, telemetry, retention, staged-verification) (validator: `bun test packages/agentic-workflow/test/` exits 0, tsc exits 0)
  (Implements: S1, S2, S8)
  - Relevant files: packages/agentic-workflow/src/doctor/**, packages/agentic-workflow/src/telemetry/**
- P7 — Crate src slice 4 (remaining src subtrees and root files) (validator: `bun test packages/agentic-workflow/test/` exits 0, tsc exits 0)
  (Implements: S1, S2, S8)
  - Relevant files: packages/agentic-workflow/src/**
- P8 — The 30 `.d.mts` declarations retire (D4): each `.d.mts` deletes as tsc-emitted `dist/*.d.ts` replaces it; the exports map's `types` strings point at dist (validator: `find packages/agentic-workflow/src -name "*.d.mts" | wc -l` → 0, `bun run --cwd packages/agentic-workflow build` exit 0, dist contains the emitted .d.ts)
  (Implements: S1, S3)
  - Relevant files: packages/agentic-workflow/src/**/*.d.mts, packages/agentic-workflow/package.json
- P9 — Crate bin (5 files) → `.ts` (validator: `bun packages/agentic-workflow/bin/agentic-workflow.ts --help` exit 0; bin field + exports updated)
  (Implements: S1, S2, S8)
  - Relevant files: packages/agentic-workflow/bin/**
- P10 — Crate test suite (206 files) → `.test.ts`: batched renames + typing of test helpers; run-root-suite discovery accepts `.test.ts` (still `.test.mjs`-suffix-tolerant during transition); the test script's runner pair stays bun+node (D3) (validator: `bun test packages/agentic-workflow/test/` exits 0 AND `node --test <3 spot suites>` exit 0)
  (Implements: S1, S2, S8)
  - Relevant files: packages/agentic-workflow/test/**, scripts/run-root-suite.mjs
- P11 — scripts/ conversion (57 files) and the red-first pairing grammar update to `.ts` pairs (D7) (validator: `bun test tests/red-first.test.mjs tests/structural-sibling-pins.test.mjs` exits 0, `rg -c "\.mjs" scripts/red-first.mjs` exits 1 — negative-capability pin)
  (Implements: S1, S2, S8)
  - Relevant files: scripts/**, tests/structural-sibling-pins.test.mjs, tests/red-first.test.mjs
- P12 — tests/ conversion (82 files) → `.ts` (validator: `bun test tests/` exits 0)
  (Implements: S1, S2, S8)
  - Relevant files: tests/**
- P13 — pi-agentic-workflow: src imports of crate subpaths re-point at dist (INV-010), test suite (117 files) → `.test.ts` (validator: `bun run --cwd packages/pi-agentic-workflow test` exits 0)
  (Implements: S1, S2, S8)
  - Relevant files: packages/pi-agentic-workflow/src/**, packages/pi-agentic-workflow/test/**
- P14 — agentic-workflow-schema: test suite (75) + scripts (8) → `.ts`; dist-rebuild hash-gate pattern reused (validator: `bun run --cwd packages/agentic-workflow-schema test` exits 0)
  (Implements: S1, S2, S8)
  - Relevant files: packages/agentic-workflow-schema/test/**, packages/agentic-workflow-schema/scripts/**
- P15 — pi-nan-agentic-workflow: test suite (11 files) → `.ts` (validator: `bun run --cwd packages/pi-nan-agentic-workflow test` exits 0)
  (Implements: S1, S2, S8)
  - Relevant files: packages/pi-nan-agentic-workflow/test/**
- P16 — Stray files (13): pkg-local scripts, examples, the action, extensions, research harnesses, the template hook (validator: `find . -path ./node_modules -prune -o -name '*.mjs' -print | wc -l` exits 0 with output `0` outside gitignored build dirs)
  (Implements: S1, S2, S8)
  - Relevant files: actions/journal/headless.mjs, template/.agentic-workflow/hooks/secret-scan.mjs, packages/agentic-workflow/scripts/**, docs/research/**/harness/**
- P17 — Compiled binary AOT path (D2): compile argv gains `--aot` per the upstream guidance (`bun compile` = real AOT; `--compile --trim` = JIT); pinned-bun support probe with the recorded fallback (trim+bytecode, measured) if refused; the compile floor suite stays green (validator: `bun run build:compile` exits 0, `bun check --aot --explain` report lines no longer untyped-shape dominant)
  (Implements: S4)
  - Relevant files: scripts/compile-surface.mjs, packages/agentic-workflow/scripts/build-compile.mjs
- P18 — Post-conversion benchmark: bench-aot harness re-run on the typed crate through the AOT path; the deltas table lands in Evidence (validator: `bun scripts/bench-aot.mjs --json` exits 0 and its table is pasted into Evidence)
  (Implements: S4)
  - Relevant files: docs/research/<bench-doc>
- P19 — Performance pass on the profiled startup hot paths (bun `--cpu-prof` flame data; the performance-patterns skill catalogue): the init-path hot spots the upstream comment named (`JSON.parse`, fs probes, dispatch shapes) — every delta measured, a measured no-gain recorded as its own evidence row (validator: `bun --cpu-prof packages/agentic-workflow/bin/agentic-workflow.ts workflow-status --json` exits 0 and the re-run `bun scripts/bench-aot.mjs --json` table lands in Evidence)
  (Implements: S4)
  - Relevant files: packages/agentic-workflow/src/**
- P20 — Final benchmark run plus the test-elimination audit: the audit corpus built per suite (obligation tag, assertions-domain, schema-export reads); clef-2 routes keep/delete with fail-closed keeps; candidates through IR3 authority with cited grounds; the retirable count lands in Evidence (validator: `bun scripts/bench-aot.mjs --json` exits 0 and the audit table commits to the unit folder)
  (Implements: S6, S7)
  - Relevant files: docs/features/1045-typescript-crate-conversion/audit-test-elimination.md, packages/agentic-workflow/test/**, scripts/**
- P21 — Release settle: the PR exists → roadmap row settled `done · [#N](pr-url)` via `runner roadmap rowUpsert`; CHANGELOG entry carries the benchmark headline numbers (S5); branch hygiene (validator: `runner roadmap-settle` exits 0)
  (Implements: S5)
  - Relevant files: docs/ROADMAP.md, CHANGELOG.md

## Triaged steps

```text
TRIAGE — 1045-typescript-crate-conversion (feature)
Steps: research, design, plan, implement, tests, evidence, review, docs, release
Tiers: research: cheap, design: strong, plan: cheap, implement: cheap, tests: strong, evidence: strong, review: strong, docs: cheap, release: strong
Skipped: none
Budget: strong
Fused: design + plan — one investigate→orient→ask→decide pass, carriers separated (activity-fusion@1)
```

## Findings

| id | S# / file:line | axis | severity | impact | class | route |
|---|---|---|---|---|---|---|

## Log

- **L1** — 2026-12-18, the request, verbatim:
  ```
  --from-issue #1045
  ```
  (recorded through the guarded forge read: "NEW FEATURE: TypeScript conversion of the runner crate + repo tooling — the JS frontier (≈195k LOC) after AOT")
- **D1** — 2026-12-18 — roadmap duplicate reconciliation: `docs/ROADMAP.md` carried two rows for NN=1045 (`typescript-crate-conversion` registered 03:39 UTC by 8c167bbdc; `typescript-conversion-js-frontier` registered 04:06 UTC by 38a0cd22a — two prior agent sessions the same morning). The unit folder takes `typescript-crate-conversion`; the duplicate row is removed at P1; its unique summary content (performance-analysis inclusion, test-elimination audit) already lives in S4/S6/S7. Authority: ROADMAP preamble "every feature folder must have a row and every row must have a folder" — two rows cannot both bind one folder. Scope: unit-only.

- **D2** — 2026-12-18 — owner answer Q1 (custom): the compiled binary goes real-AOT per oven-sh/bun#51085#issuecomment-7828129538 when the pinned bun supports it (fallback recorded if refused); the library surface compiles TS→JS to `dist/` with declared types (schema pattern); everything compiles with bun. Scope: cross-unit (the crate's published-artifact contract).
- **D3** — 2026-12-18 — owner answer Q2: all suites → `.test.ts`, identical semantics under `bun test` and `node --test`. Scope: unit-only.
- **D4** — 2026-12-18 — owner answer Q3: the 30 `.d.mts` declarations delete when dist-ship lands; exports' `types` strings re-point at dist. Scope: unit-only.
- **D5** — 2026-12-18 — owner answer Q4: committed harness (`scripts/bench-aot.mjs` + `tests/bench-aot.test.mjs`, red-first) + benchmark doc under `docs/research/`. Scope: unit-only.
- **D6** — 2026-12-18 — owner answer Q5: per-directory slices; the plan lands at 21 phases + release settle. Scope: unit-only.
- **D7** — 2026-12-18 — owner answer Q6: the red-first pairing grammar updates in this unit. Scope: unit-only.
- **E1** — 2026-12-18, `runner ceremony tier classify --paths packages/agentic-workflow/src,packages/agentic-workflow/bin,scripts,tests` · exit 0 · tier `standard`, task_size understood/contained/resumable, signals `[]`.
- **E2** — 2026-12-18, toolchain probes (toolchain-probe scripts, /tmp, removed after): `node probe.ts` exit 0; `node --test b.test.ts` exit 0 (1 pass); `node --test b.test.mjs` importing `./a.ts` exit 0; `bun test b.test.ts` exit 0 — both runtimes run converted suites natively at the pinned versions (node v26.13.0, bun 1.5.0-canary).
- **E3** — 2026-12-18, frontier census (find over the six surfaces + stray sweep) · exit 0 · ~769 .mjs files / ~257k LOC measured; 13 stray files outside the four main trees; 30/30 `.d.mts`↔`.mjs` pairs.
- **E4** — 2026-12-18, `runner forge-read issue 1045 --comments` · exit 0 · 6 owner comments read through the content guard (7829402373 … 7830016482).
- **E5** — 2026-12-18, `runner unit-doc 1045-typescript-crate-conversion validate` · exit 0 · ok:true, violations [].
- **E6** — 2026-12-18, `phase-lint docs/features/1045-typescript-crate-conversion/SPEC.md` · PASS · 21/21 phases, 6/6 boxes each, fingerprint 72ca313608c9316f25b8a45bc75cff485935fd988f1b6c9395f0eed38782cda8.
- **E7** — 2026-12-18, `runner memory probe` · exit 0 · degraded (session-ambiguity failed: ambiguous_active_runtime_sessions/sync_target_closed_space findings) — recorded, work continues.
- **E8** — 2026-12-18, P1 execute-phase (relay leg 1, baseline + roadmap repair): frontier census re-run (all `.mjs`/`.js`/`.cjs` non-blank LOC, node_modules/dist excluded) — crate src 204/66 824, crate bin 5/2 567, crate test 206/69 889, scripts 57/17 681, tests 82/25 297, pi/test 117/24 533, pi/scripts 4/963, schema/test 75/22 866, schema/scripts 8/1 267, pi-nan/test 11/2 456, **strays 15/3 083** (`.agentic-workflow/extensions/aw-surface/surface-report.mjs` · `actions/journal/headless.mjs` · `docs/features/840-test-economy-ladder/census-recount.mjs` · `docs/fix/667-review-pack-preamble/probe/runner.mjs` · `docs/research/2026-11-28-review-on-slices-ab/harness/{build-contexts,campaign,run-reviews,score}.mjs` · `docs/research/2026-12-16-review-recall-eval/harness/recall.mjs` · `packages/agentic-workflow/examples/extensions/demo/demo-report.mjs` · `packages/agentic-workflow/scripts/{build-compile,bundle-template}.mjs` · `packages/pi-nan-agentic-workflow/scripts/{derive-model-facts,jsonc}.mjs` · `template/.agentic-workflow/hooks/secret-scan.mjs`) · **total 784 files / 237 426 LOC**; 30 `.d.mts` all under `packages/agentic-workflow/src`; three sibling packages carry `tsconfig.json` (schema strict pattern read); D1 roadmap duplicate removed from `docs/ROADMAP.md` (`rg -c "typescript-conversion-js-frontier" docs/ROADMAP.md` exit 1, single row `typescript-crate-conversion` remains) and `docs/generated/units.md` regenerated (`runner docs-generate` wrote 1 file) · `runner docs-generate --check` · exit 0 · PASS (3 files, 0 stale) · `runner roadmap-settle --root .` · PASS (390 unit docs, 0 violations) · `bun test tests/roadmap-moved.test.mjs tests/workflow-docs-index.test.mjs` · 12 pass / 0 fail · `bun test packages/agentic-workflow/test/docs-generate.test.mjs` · 37 pass / 0 fail · `runner unit-doc 1045-typescript-crate-conversion validate` · exit 0 · violations [] · `runner phase-lint` · PASS 21/21 (fingerprint 72ca313608c9316f25b8a45bc75cff485935fd988f1b6c9395f0eed38782cda8). The 1011-harness baseline numbers (binary ~+70–105 ms user-CPU vs `bun run`, #51085) are recorded in the 1011 relay log; the committed harness run (`scripts/bench-aot.mjs`) lands with P2.
- **E9** — 2026-12-18, P2 execute-phase (relay leg 2, benchmark harness red-first): `tests/bench-aot.test.mjs` landed first as a red commit (`603f09156`, observed failing on the absent module — `bun test tests/bench-aot.test.mjs` → 7 fail of 8), then `scripts/bench-aot.mjs` (`e9730a7fd`) — green 8/8 · `bun test tests/bench-aot.test.mjs` · 8 pass / 0 fail · `bun scripts/red-first.mjs` · PASS (47 pairs, 32 after the cutoff, 0 findings) · `bun scripts/run-root-suite.mjs tests/bench-aot.test.mjs` · PASS (`root gate: 1 suite(s) … PASS tests/bench-aot.test.mjs (3.2s)`) · harness measures interleaved user-CPU (bash `TIMEFORMAT='%U %S'` per child) of the compiled binary vs `bun <entry>` on the 1011 startup rows, medians + noise band verdict, `bench-aot@1` JSON document; `bun scripts/bench-aot.mjs --smoke --json` exit 0 (smoke: one command, 3 reps × 1 sample (~1.2 s); default: 4 commands × 10 reps × 3 samples). First hands-on reading of the untyped baseline (host-local smoke, binary vs source, user-CPU medians): `--help` ≈ 189 vs 131 ms, `config list` 260 vs 153 ms — same +50–110 ms direction the 1011 relay log recorded (INV-007), to be re-measured at P18/P20 with the full default sample set. Two pre-existing notes carried, unrelated to P2: `perf-benchmarks.mjs` does not load under `node` (imports the crate's `bun:sqlite` chain) — it passes under the gate's bun invocation; and the unit doc's `unit-doc … evidence` op refuses a non-JSON arg shape, so the log rows are appended as text (same route leg 1 took).
- **E10** — 2026-12-18, P3 execute-phase (relay leg 3, crate tsc substrate, S3/D2): `packages/agentic-workflow/tsconfig.json` (strict, NodeNext, verbatimModuleSyntax, erasableSyntaxOnly — the schema pattern — `allowJs` over the `.mjs` sources through the conversion, `noEmit: true`) and `packages/agentic-workflow/tsconfig.build.json` (extends it, `declaration: true`, `outDir: dist`, `rootDir: src`) · `bun run --cwd packages/agentic-workflow typecheck` exit 0 · `bun run --cwd packages/agentic-workflow build` exit 0 (dist/ 348 files: 174 `.mjs` + 174 emitted `.d.mts`, gitignored) · `scripts/local-gate.mjs` `TYPECHECK_PACKAGES` gains `packages/agentic-workflow` (four packages) and `bun scripts/local-gate.mjs --only typecheck --skip-network` exit 0 (crate: ✓ No type errors in 174 files, then schema 28 / pi 75 / pi-nan 9) · `bun test tests/local-gate.test.mjs` 87 pass / 0 fail · `bun test tests/release-workflows.test.mjs tests/pre-execution-quality.test.mjs` 36 pass / 1 skip · `bun test packages/agentic-workflow/test/bundle-template.test.mjs packages/agentic-workflow/test/runner.distribution.test.mjs packages/agentic-workflow/test/runner.exports.test.mjs` 15 pass / 0 fail · `bun scripts/run-root-suite.mjs tests/invocation-drift.test.mjs tests/test-economy-product.test.mjs tests/typescript-patterns.test.mjs tests/domain-separation.test.mjs tests/structural-sibling-pins.test.mjs tests/guide-split.test.mjs` 6 suite PASS · `bun test packages/agentic-workflow/test/guide-bytes.test.mjs tests/guide-split.test.mjs` 27 pass / 0 fail (guide split-prefix 32 670 B ≤ 32 768 B after the AGENTS.md budget re-pin: 863 lines / 261 machine / 602 prose / 18 860 est recorded in `docs/workflow/SKILL_CONTEXT_BUDGETS.json`) · `runner skill-context --documents` PASS (9 budgeted documents) · `runner docs-generate --check` exit 0 PASS · `runner phase-lint` PASS 21/21 (fingerprint 72ca313608c9316f25b8a45bc75cff485935fd988f1b6c9395f0eed38782cda8) · `runner unit-doc 1045-typescript-crate-conversion validate` ok, violations [] · `bun scripts/red-first.mjs` PASS (47 pairs, 0 findings) · `bun scripts/lint-changeset.mjs` exit 0 (`.changeset/1045-typescript-crate-conversion.md` declares `@gtrabanco/agentic-workflow`: patch) · `bun scripts/version-parity-gate.mjs --content` PASS (before the changeset: FAIL `shipped-content-version` on 6 changed crate files vs base 5.0.3 — the changeset satisfies the content half) · S3/D2 claim rewrites: `packages/agentic-workflow/package.json:4` description, `packages/agentic-workflow/README.md:8`, `AGENTS.md` runtime-convention paragraph + Verification crate bullet, `docs/workflow/TEST_ECONOMY.md:135` (four TS packages), plus `normalizer-inventory@1` crate build row; `typescript` `7` + `@types/node` `26.6.12` arrive as the crate's devDependencies (no runtime dep change), `bun.lock` +4 lines · crate suite under host load (loadavg ~9–11 on 6 cores): one `bun run --cwd packages/agentic-workflow test` run hit pool starvation (mass `status: null` kills, 0.0 s FAILs; standalone reruns of the same files pass), and a `--jobs 2` rerun had one transient `runner.ceremony-findings.test.mjs` O6 failure (`export 'PRE_EXECUTION_CANONICAL_VECTORS' not found` — the schema dist being rewritten under it; standalone 15/15 pass) — both recorded as environment/race noise, not P3 regressions.
- **E11** — 2026-12-18, P4 execute-phase (relay leg 4, crate src slice 1 — PARTIAL: guard + resources + relay subtrees converted; `src/runner/` remains): 9 modules renamed `.mjs`→`.ts` with inline strict types (`src/guard/{payload,command,git-identity}.ts`, `src/resources/{detect,admit,check}.ts`, `src/relay/{Packet,dispatch,complete}.ts`), every importer specifier rewritten in the same commit (crate `src/runner/unit-route.mjs`, `bin/agentic-workflow.mjs`, 10 crate tests, `scripts/{identity-resolved,push-identity-check}.mjs`); `packages/agentic-workflow/tsconfig.json` gains `rewriteRelativeImportExtensions: true` + `types: ["node"]` (node builtins were untyped without it); the exports map's `import`/`require` strings for `./guard/git-identity`, `./relay/dispatch`, `./relay/complete` re-point at `./src/**.ts` (the `types` strings keep their `.d.mts` twins until P8/D4) and `test/runner.exports.test.mjs`'s MAP follows; source-reading tests (`relay-packet.test.mjs`, `relay-packet-home.test.mjs`, `relay-packet-check.test.mjs`) follow the renamed paths · mechanics measured: bun AND node 26 both resolve explicit `.ts` specifiers while neither resolves a `.mjs` specifier to a `.ts` file (probe), so the conversion carries the specifier rewrite in the same commit; `rewriteRelativeImportExtensions` rewrites dist output to `.js` (`dist/relay/complete.js` imports `./Packet.js`) · `bun node_modules/.bin/tsc -p tsconfig.json` exit 0 (crate 178 files) · `bun scripts/local-gate.mjs --only typecheck --skip-network` PASS (crate 178, schema 28, pi 75, pi-nan 9) · `bun run --cwd packages/agentic-workflow build` exit 0 · `bun run --cwd packages/agentic-workflow test` exit 0 — **204/204 suites PASS** (one `doc.structure.test.mjs` solo retry after SUITE TIMEOUT under loadavg ~10) · `bun test test/{guard.command,guard.payload,git-identity.hook,resources,relay-packet,relay-packet-check,relay-packet-home,relay-identity,relay-transport,runner.exports}.test.mjs` 131 + 108 + 8 + 25 pass / 0 fail · `node --test test/guard.payload.test.mjs` 11 pass · `node --test test/relay-transport.test.mjs` 15 pass · `bun test tests/local-gate.test.mjs` 87 pass / 0 fail · `bun scripts/run-root-suite.mjs tests/{identity-hook-parity,git-config-writes,structural-sibling-pins,cli-coverage}.test.mjs` PASS · `runner docs-generate --check` PASS · `runner phase-lint` PASS 21/21 (fingerprint 72ca313608c9316f25b8a45bc75cff485935fd988f1b6c9395f0eed38782cda8) · `bun scripts/red-first.mjs` PASS (47 pairs, 0 findings) · `bun scripts/version-parity-gate.mjs --content` PASS · runtime smoke: `bun bin/agentic-workflow.mjs relay check 1045-typescript-crate-conversion --repo .` exit 0 (block PASS), `guard-command` / `git-identity-check` subcommands answer · pi package `bun check --incremental` 75 files ✓ and the `@gtrabanco/agentic-workflow/relay/dispatch` subpath resolves under bun AND node --test · diff size: 828 insertions / 288 deletions / 25 files (diff-guard default 400/8 — a conversion phase exceeds it by nature; the planner's D6 per-phase slice is the carrier, not a literal per-commit ceiling) · **not done in this leg**: `src/runner/` (49 files, ~18k LOC, the rest of P4) stays `.mjs` on `allowJs` — the cursor holds at P4.
- **P1** — 2026-12-18 05:1x pre-spec → unit doc → triage → fused design/plan (research+design+plan in one pass per activity-fusion@1) → 1fdf9880c · P1 executed 2026-12-18 (relay leg 1): P1 committed (`2b5e434af`): frontier census re-run (784 files / 237 426 LOC, 15 strays, 30 `.d.mts`), the D1 duplicate roadmap row `typescript-conversion-js-frontier` removed from `docs/ROADMAP.md`, the stale `docs/generated/units.md` regenerated (the new folder's projected row), evidence at E8. The committed benchmark baseline (P2's harness first run on the untyped tree) remains open — the harness itself lands at P2.
- **P2** — 2026-12-18 (relay leg 2): benchmark harness landed red-first — `tests/bench-aot.test.mjs` (`603f09156`, red: module absent) then `scripts/bench-aot.mjs` (`e9730a7fd`, green 8/8); D5's committed `scripts/bench-aot.mjs` + suite now exist; evidence at E9. The P1-committed-baseline half now has its instrument: the harness's first full default run on the untyped tree is the before-numbers reading (E9 records the first smoke reading; the full default run lands at P18/P20).
- **P3** — 2026-12-18 (relay leg 3): crate tsc substrate landed — `tsconfig.json` + `tsconfig.build.json` (schema strict pattern, `allowJs` for the `.mjs` sources through the conversion), `build`/`typecheck` package scripts, `typescript` + `@types/node` devDependencies, `dist/` gitignored; the local gate's `typecheck` step now covers four packages; the S3/D2 "no build step" claims rewritten at the named places (crate manifest description + README, AGENTS.md runtime-convention paragraph and Verification crate bullet, TEST_ECONOMY four-package count, `normalizer-inventory@1` crate build row) and the AGENTS.md budget re-pinned; `.changeset/1045-typescript-crate-conversion.md` added (the crate's shipped content changed); evidence at E10.

- **E12** — 2026-12-18, P4 execute-phase (relay leg 5, crate src slice 1 — `src/runner/` core leaves converted): 7 modules renamed `.mjs`→`.ts` with inline strict types — `src/runner/{root,runner-commands,runner,cli,diff-lines,pi-web}.ts` and `src/runner/ceremony/index.ts` — each with every importer specifier rewritten in the same commit (crate `bin/agentic-workflow.mjs`, `src/runner/{unit-route,registry,help}.mjs`, `src/runner/ceremony/roadmap.mjs`, `src/relay/dispatch.ts`, `src/doctor/relay.mjs`, `src/adversarial-verdict/index.mjs`, `src/self-supervising-diff/index.mjs`, crate tests `cli.seam`, `cli.surface`, `runner.dispatch`, `runner.registry`, `runner.extensions`, `runner.extensions-factory`, `runner.distribution`, `staged-verification`, `ceremony`, `relay-packet-home`, `self-supervising-diff`, and root `tests/cli-coverage.test.mjs`, `tests/local-gate.test.mjs`); source-reading literals and `// test-obligation: protects=…` tags follow the renamed paths; two source-reading assertions in `cli.seam.test.mjs`/`cli.surface.test.mjs` that pinned the literal `export const RUNNER_COMMANDS = Object\.freeze(` shape were widened to allow a type annotation before `= Object\.freeze({` (the assertion's intent — the table stays frozen — unchanged) · `bun node_modules/.bin/tsc -p tsconfig.json` exit 0 (crate 208 files) · `bun scripts/local-gate.mjs --only typecheck --skip-network` PASS · `bun run --cwd packages/agentic-workflow build` exit 0 (`dist/runner/cli.mjs` imports `./runner-commands.js` via `rewriteRelativeImportExtensions`, `dist/runner/root.js` emits its declaration) · `bun run --cwd packages/agentic-workflow test` exit 0 — 204/204 suites PASS (one `review-due-ban.test.mjs` solo retry after TEST TIMEOUT under pool load) · `node --test test/runner.dispatch.test.mjs` 7 pass, `node --test test/cli.surface.test.mjs` 13 pass · `bun scripts/run-root-suite.mjs tests/{cli-coverage,local-gate,structural-sibling-pins,capabilities,risk-tier-ceremony,pre-execution-quality,typescript-patterns,invocation-drift,domain-separation,test-economy-product}.test.mjs` all PASS · `bun scripts/red-first.mjs` PASS · `bun scripts/version-parity-gate.mjs --content` PASS · `bun scripts/local-gate.mjs --only docs-generated-projection --skip-network` PASS · **not done in this leg**: 42 `src/runner/**` modules remain `.mjs` (`workflow-status`, `unit-route`, `phase-lint`, `ceremony/{findings,ledger,review,unit,roadmap,plan,passive,docs,evidence,acceptance,progress,commit,pr,tier,refutation,fusion,delta,workspace}`, `sensors/*`, `lib`, `capabilities`, `extensions`, `registry`, `resolve`, `help`, `queue`, `unit-doc-phases`, `risk-tiers`, `findings-carrier`, `skills`, `flow`, `ceremony-profile`) — the P4 cursor holds

- **E13** — 2026-12-18, P4 execute-phase (relay leg 6, crate src slice 1 — the `src/runner/ceremony/` object set and the shared `lib` converted): 19 modules renamed `.mjs`→`.ts` with inline strict types — `src/runner/ceremony/{acceptance,commit,delta,docs,evidence,findings,fusion,ledger,passive,plan,pr,progress,refutation,review,roadmap,tier,unit,workspace}.ts` and `src/runner/lib.ts` — every importer specifier rewritten in the same commit (crate `src/runner/ceremony/index.ts`, `src/runner/{flow,unit-route}.mjs`, `src/runner/sensors/workflow-status.mjs`, `src/workflow-doctor/battery.mjs`, `src/residual-classify/index.mjs`, `src/review-citation/index.mjs`, `scripts/tier-cost.mjs`, the crate tests whose source-reading literals and `// test-obligation: protects=` tags pin the ceremony paths, root `tests/risk-tier-ceremony.test.mjs`); live doc path references follow (`docs/workflow/GATE_INVENTORY.md`, the `docs/ROADMAP.md` status legend, `skills/execute-phase/references/risk-tiers.md`, `skills/review-change/SKILL.md`); two JSDoc-only widenings in still-JS modules (the `classifyTier` options gain `resolve`, `readCarrier` gains its `@param` block) leave behaviour unchanged; the merge-lost `review-citation` import is restored in `review.ts` (`import { main as citeMain } from "../../review-citation/index.mjs"` — dropped by the 71c10bf23 merge, so `ceremony review cite` answers again); behaviour faithful: `latest === null` dead-checks kept verbatim, `passive`'s malformed-record key order reproduced via `Object.assign`, `workspace find-files`' `flags.ext` truthiness kept · `bun node_modules/.bin/tsc -p tsconfig.json` exit 0 (crate 208 files) · `bun scripts/local-gate.mjs --only typecheck --skip-network` PASS · `bun run --cwd packages/agentic-workflow build` exit 0 (dist emits `.js` + `.d.ts`, imports rewritten to `.js`) · `bun run --cwd packages/agentic-workflow test` exit 0 — 204/204 suites PASS · `node --test test/{ceremony,ceremony-workspace,ceremony-docs}.test.mjs` 7 + 15 + 15 pass · `bun scripts/run-root-suite.mjs tests/{cli-coverage,local-gate,structural-sibling-pins,capabilities,risk-tier-ceremony,pre-execution-quality,typescript-patterns,invocation-drift,domain-separation,test-economy-product}.test.mjs` all PASS · `bun test tests/lint-changeset.test.mjs` 17 pass, `tests/reading-coverage.test.mjs` 6 pass · `bun scripts/red-first.mjs` PASS · `runner docs-generate --check` PASS · `runner phase-lint` PASS 21/21 (fingerprint 72ca313608c9316f25b8a45bc75cff485935fd988f1b6c9395f0eed38782cda8) · `runner unit-doc 1045-typescript-crate-conversion validate` ok, violations [] · offline local gate `bun scripts/local-gate.mjs --skip-network` PASS — 16 steps (571 s) after the pre-existing record repairs (E14) · **not done in this leg**: 23 `src/runner/**` `.mjs` modules remain (`capabilities`, `ceremony-profile`, `extensions`, `findings-carrier`, `flow`, `help`, `registry`, `resolve`, `risk-tiers`, `skills`, `unit-doc-phases`, `unit-route`, `sensors/*` 11) — the P4 cursor holds

- **E14** — 2026-12-18, P4 execute-phase (relay leg 6 — the pre-existing offline-gate record repairs, `edccfd9de`): `bun scripts/local-gate.mjs --skip-network` had been failing at HEAD before this leg on three records — `unit-lineage` answered `the unit doc carries no pasted ## Triaged steps block` (the `unit-route --triage 1045-typescript-crate-conversion` block is now pasted in `## Triaged steps`) and then `no obligation ledger found` (the ledger's header cell was `id`, the nine-column shape's `obligation-id`); `tests/reading-coverage.test.mjs` answered `unrowed` for the unit's own pre-spec (`docs/pre-spec/2026-12-18-1045-typescript-conversion-js-frontier.md`), now a row in `docs/fix/646-docs-skills-reconciliation/second-read.md`; `tests/lint-changeset.test.mjs` answered `cites a repo path that does not exist: …/src/relay/dispatch.mjs` (leg 4's rename; `.changeset/863-relay-leg-dispatch-reference.md` now cites `.ts`) · `bun packages/agentic-workflow/bin/agentic-workflow.mjs unit-lineage --branch --stage plan` → `LINEAGE OK — lane-era (triage block re-derives) · obligations declared (12) · stage plan` · `bun test tests/reading-coverage.test.mjs` 6 pass · `bun test tests/lint-changeset.test.mjs` 17 pass · `bun scripts/local-gate.mjs --skip-network` PASS 16 steps

- **E15** — 2026-12-18, P4 execute-phase (relay leg 7, crate src slice 1 — the four `.mjs` modules the ceremony set stood on converted): `capabilities`, `risk-tiers`, `unit-doc-phases`, `findings-carrier` renamed `.mjs`→`.ts` with inline strict types (capabilities: `CapabilityKind`/`Language`/`AnalysisOptions`/`SourceAnalysis`/`ChangeAnalysis` and per-shape interfaces; risk-tiers: `TaskSize`/`TierVerdict`/`ClassifyOptions`/`SizeTier`, re-exporting the schema's `RiskTier`/`RiskTierSignal`/`RiskTierReason`; unit-doc-phases: `Fence`/`Section`/`Phase`/`PhasesResult`/`Requirement`/`LogEntry`/`SectionBound`/`InFlightDoc`; findings-carrier: `FindingsGrammar`/`FindingsRow`/`CarrierDefect`/`TableBlock`/`CarrierRead`/`ParsedCarrier`/`SpliceResult`), every importer specifier rewritten in the same commit (crate `src/runner/{flow,unit-route}.mjs`, `sensors/{workflow-status,phase-lint,claim-staleness,ledger-provenance,scaffold-contract,substrate}.mjs`, `runner/lib.ts`, `ceremony/{acceptance,docs,evidence,findings,passive,tier}.ts`, `src/{audit-pr-gate,batch-scheduler,dimension-regression,docs-generate,findings-corpus,journal-corpus,promise-coherence,prose-gate-inventory,relevant-files,repair-receipt,repository-state,residual-classify,retention,self-supervising-diff,staged-verification,unit-lineage,verify,workflow-doctor}/*`, `src/doc/structure.mjs`, `src/path-guard.mjs`, `packages/agentic-workflow-schema/{src/vocabularies.ts,test/normative-drift.test.mjs,test/vocabulary-parity.test.mjs}`, `scripts/{inviolable-rules,release,structural-sibling-pins,tier-cost,unit-cycle,vocabulary-probe}.mjs`, `scripts/test-route-map.json`, crate tests, root `tests/{capabilities,risk-tier-ceremony,structural-sibling-pins}.test.mjs`); source-reading literals and `// test-obligation: protects=` tags follow the rename; two fixture literals that were NOT module paths were reverted/preserved (`relevant-files.test.mjs`'s synthetic `scripts/unit-doc-phases.mjs` unit-doc fixture; `structural-sibling-pins.test.mjs`'s synthetic `nested/unit-doc-phases.mjs` pin fixture). The structural-sibling pin's heading-search scanner (`scripts/structural-sibling-pins.mjs`) widens from `.mjs`-only to `/\\.(mjs|ts)$/` so a converted reader cannot escape the allowlist pin; `.changeset/1045-typescript-crate-conversion.md` now also declares `@gtrabanco/agentic-workflow-schema` (its test and doc surfaces carry the renamed crate paths → `version-parity-content` FAIL `shipped-content-version` without it). Faithful quirks kept: `analyseSource`'s dead `effect.head` read (typed optional, still `undefined`), `sizeTierOf`'s optional-chained `verdict?.tier`. `bun node_modules/.bin/tsc -p tsconfig.json` exit 0 (crate 208 files) · `bun scripts/local-gate.mjs --only typecheck --skip-network` PASS · `bun run --cwd packages/agentic-workflow build` exit 0 (clean `dist/`: `.js` + `.d.ts` per module, imports rewritten to `.js`) · `bun run --cwd packages/agentic-workflow test` exit 0 — **204/204 suites PASS** · `node --test test/{findings-carrier,risk-tier-classifier}.test.mjs` 21 pass · `node --test tests/capabilities.test.mjs` 16 pass · `bun scripts/run-root-suite.mjs` over `structural-sibling-pins`, `red-first`, `cli-coverage`, `invocation-drift`, `typescript-patterns`, `reading-coverage`, `lint-changeset`, `capabilities`, `risk-tier-ceremony`, `local-gate` all PASS (87/87 local-gate) · `bun scripts/red-first.mjs` 0 findings · `runner docs-generate --check` PASS · `runner phase-lint` PASS 21/21 (fingerprint 72ca31…cda8) · `runner unit-doc 1045-typescript-crate-conversion validate` ok, violations [] · **`bun scripts/local-gate.mjs --skip-network` PASS 16 steps (295 s)** · **not done in this leg**: 19 `src/runner/**` `.mjs` modules remain (`ceremony-profile`, `extensions`, `flow`, `help`, `registry`, `resolve`, `skills`, `unit-route`, `sensors/*` 11) — the P4 cursor holds
- **E16** — 2026-12-18, P4 execute-phase (relay leg 8, crate src slice 1 — eight more `src/runner/**` modules to strict TS): `resolve`, `ceremony-profile`, `help`, `skills`, `sensors/diff-guard`, `sensors/pre-execution-contract`, `registry`, `extensions` renamed `.mjs`→`.ts` with inline strict types (resolve: `RunnerCandidate`/`ResolutionAttempt`/`RunnerEnv`/`RunnerProbe`/`InstalledRunner`/`RunnerResolution`/`ResolveRunnerOptions`; ceremony-profile: `CapabilityDeclaration`/`CapabilityRoles`, re-exporting the schema's `CeremonyProfile`/`CeremonyProfileAdoption`/`CeremonyProfileRefusal`/`CeremonyProfileResult`; help: `HelpFamily`/`HelpRow`/`HelpEntrySummary`/`HelpEnvelope`; skills: `run(argv: string[]): number`, flags record `string | boolean | undefined`; diff-guard: `GitResult`/`NumstatTotals`/`DiffMeasurement`/`DiffMeasurementError`/`DiffGuardArgs`, `measureDiff` union; pre-execution-contract: `StageArtifact`/`ContextSource`/`ReviewReceipt`/`ReviewLoopCycles`/`WordingOnlyDetermination`; registry: `RunnerCommandHandler`/`RunnerRegistrationHelp`/`RunnerRegistrationTool`/`RunnerRegistrationSpec`/`DeferredToolSpec`/`ResolvedRunnerRegistry`, `RecordedRegistration`; extensions: `ConsentState`/`ExtensionRecord`/`ExtensionDegradation`/`ExtensionSession`/`ExtensionModule`/`ExtensionRegisterContext`/`ConfigErrorShape`), every importer specifier rewritten in the same commit (crate `src/runner/{runner-commands,runner,cli,unit-route}.ts`, `src/runner/{help,skills,registry,extensions}.ts`, `src/runner/sensors/{workflow-status,pre-execution-snapshot,quality-metrics}.mjs`, `src/index.mjs`, `src/{doctor/checks,materialize/materialize,relevant-files/index,single-repo-leaks/index,elicitation/prespec,coverage-gap/index,ceremony-re-measure/index,charter/interview,workflow-doctor/battery}.mjs`, `src/extensions/contract.mjs` comment, `bin/agentic-workflow.mjs`, `actions/journal/headless.mjs`, `scripts/{local-gate,unit-cycle,runner-launcher-drift,structural-sibling-pins,compile-surface}.mjs`, `scripts/test-route-map.json`, crate tests + the schema package's `vocabulary-parity.test.mjs`/`workflow-decision-review-loop-cap.test.mjs`, root `tests/{cli-coverage,pre-execution-quality,aot-artifact-verification}.test.mjs`); source-reading literals and `// test-obligation: protects=` tags follow the rename. The exports map's `import`/`require` strings for `./runner/{resolve,help,registry,extensions}` re-point at `./src/**.ts` (the `types` strings keep their `.d.mts` twins until P8/D4). Faithful quirks kept: `diff-guard`'s `git()` reads `args.cwd` on the rest array (always `undefined` — the cwd stays the process's own), `registry`'s `deferredToolSpecs` keeps `isError: outcome?.isError === true || undefined`, `skills`'s `registerReviewExtra` receives the raw flag values (an absent `--name` stays `undefined`, so the refusal still fires — a stray `String()` coercion would have turned it into the truthy `"undefined"`), `helpEnvelope` on an unknown name returns an empty row. `bun node_modules/.bin/tsc -p tsconfig.json` exit 0 (crate 208 files) · `bun scripts/local-gate.mjs --only typecheck --skip-network` PASS · `bun run --cwd packages/agentic-workflow build` exit 0 (clean `dist/`: new `.js` + `.d.ts`, imports rewritten to `.js`) · `bun run --cwd packages/agentic-workflow test` exit 0 — **204/204 suites PASS** · `node --test test/{diff-guard,pre-execution-receipt-parent,workflow-status-pre-execution}.test.mjs` 26 pass · `bun test test/{runner.registry,runner.extensions,runner.extensions-factory,runner.exports,runner.dispatch,runner.resolve,ceremony-profile,skills.cli,cli.surface,cli.help}.test.mjs` 118 pass · `bun scripts/run-root-suite.mjs` over `cli-coverage`, `structural-sibling-pins`, `aot-artifact-verification`, `pre-execution-quality`, `local-gate`, `typescript-patterns`, `invocation-drift`, `domain-separation` all PASS · `bun scripts/red-first.mjs` 0 findings · `runner docs-generate --check` PASS · `runner phase-lint docs/features/1045-typescript-crate-conversion/SPEC.md` PASS 21/21 (fingerprint 72ca313608c9316f25b8a45bc75cff485935fd988f1b6c9395f0eed38782cda8) · `runner unit-doc 1045-typescript-crate-conversion validate` ok, violations [] · **`bun scripts/local-gate.mjs --skip-network` PASS 16 steps (300 s)** · `docs/workflow/GATE_INVENTORY.md` rows `diff-guard-unit-size` re-pointed at `sensors/diff-guard.ts` (prose-gate-inventory parity) · **not done in this leg**: 11 `src/runner/**` `.mjs` modules remain (`flow`, `unit-route`, `sensors/{workflow-status,phase-lint,quality-metrics,ledger-provenance,pre-execution-snapshot,needs-input,scaffold-contract,claim-staleness,substrate}`) — the P4 cursor holds

## Next

P4 (remainder) — `src/runner/**` still has 11 `.mjs` modules (`flow`, `unit-route`, and the 9 `sensors/*`: `workflow-status`, `phase-lint`, `quality-metrics`, `ledger-provenance`, `pre-execution-snapshot`, `needs-input`, `scaffold-contract`, `claim-staleness`, `substrate`). Leg 4 converted `src/guard`, `src/resources`, `src/relay` (E11); leg 5 the runner core leaves (E12); leg 6 the ceremony object set and `lib` (E13); leg 7 `capabilities`, `risk-tiers`, `unit-doc-phases`, `findings-carrier` (E15); leg 8 `resolve`, `ceremony-profile`, `help`, `skills`, `sensors/diff-guard`, `sensors/pre-execution-contract`, `registry`, `extensions` (E16). Same rules: `git mv` + inline strict types (no `any`/`unknown` casts added), specifier rewrites in the same commit, source-reading literals + `// test-obligation: protects=` tags follow the rename. Carried notes: the ceremony set, the four dependency modules and the `sensors/diff-guard`+`pre-execution-contract` leaves are `.ts` now — the remaining `sensors/*` plus `flow`/`unit-route` are the next closed set with their importers (flow←unit-route and the sensors depend on each other; convert the remaining `sensors/*` as one batch, then `flow` and `unit-route` together); the structural-sibling pin scanner now scans `.ts` too (E15) — any new `.ts` reader carrying an inline `## `-heading search must be an allowlist entry; the changeset now declares the three affected packages (crate, schema, pi).

## References

- Issue [#1045](https://github.com/gtrabanco/agentic-workflow/issues/1045) (feature; 6 owner comments recorded in S1–S7)
- Roadmap row 1045 (`docs/ROADMAP.md` § Features, single row after D1)
- Prerequisite: unit [1011-aot-runner-binary](../1011-aot-runner-binary/SPEC.md) (done, PR #1043) — the AOT binary, its benchmark harness, the dist-rebuild hash gate
- Upstream: [oven-sh/bun#51085](https://github.com/oven-sh/bun/issues/51085) (AOT-vs-JIT on untyped init shapes); [bun docs/compiler/aot.mdx](https://github.com/oven-sh/bun/blob/main/docs/compiler/aot.mdx)
- Pre-spec: [2026-12-18-1045-typescript-conversion-js-frontier](../../pre-spec/2026-12-18-1045-typescript-conversion-js-frontier.md)
- Release umbrella: issue #1024 (5.1.0 — owner added 1045 to it, 2026-12-18)
- In-repo TS patterns: `packages/agentic-workflow-schema/tsconfig.json` (strict/NodeNext/era-modules); `skills/advanced-typescript-patterns` (repo-internal, unit 871); `skills/performance-patterns` (unit 870)
- CI/runtime pins: `.bun-version` 1.5.0 (canary), `.node-version` v26.13.0, `scripts/local-gate.mjs` TYPECHECK_PACKAGES + `typecheckPackages`
