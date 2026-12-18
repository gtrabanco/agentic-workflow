# pre-spec — 1045 typescript-conversion-js-frontier

```text
pre-spec@1
field | shape | what it holds
id | 2026-12-18-1045-typescript-conversion-js-frontier
request | "--from-issue #1045 — NEW FEATURE: TypeScript conversion of the runner crate + repo tooling — the JS frontier (≈195k LOC) after AOT"
shape | refactor
elicitor | glm
implementer | glm
same-family | one host session runs the whole lane; no second family is available in this environment
questions | none — the request, six owner issue-comments, the tree and the #1011 unit record answer every checklist row; the design-tier decisions route to the design step's batched ask
```

## Checklist (elicitation-checklist@1 — applicable rows, shape refactor + any)

| id | field | value | provenance | receipt |
|---|---|---|---|---|
| REF-01 | held-constant | Behaviour pinned by the existing suites: every root-gate suite green, `runner` CLI receipts byte-compatible, exit codes and envelope shapes unchanged. The conversion is language-only; no surface may change observable behaviour. | repository | AGENTS.md §Verification; `scripts/run-root-suite.mjs`; IR3/REF-01 rule (held behaviour = the suites) |
| REF-02 | boundary | Module boundaries do not move: same directory trees, same import graph, same public exports. Only the file extension and the added type annotations change (plus the distribution decision the design step owns). | assumption | assumed 2026-12-18 — no boundary moves (the request says "conversion", never restructure) |
| ANY-01 | lane-collision | Batch plan (97a56956a, this session): #1045 not launched; lane general [light] carries #1018/#1019/#1021; no other lane occupies the crate/scripts/tests surface. Batch 1 docs-lane issues name the crate as surface-conflict targets but 1045 itself is unlaunched and the owner ordered it prioritary. | repository | `runner batch-scheduler` output 2026-12-18; owner message 2026-12-18 04:17 "1045 es prioritaria" |
| ANY-02 | reversibility | Reversible by reverting its own diff (git tracks the .mjs→.ts renames; the binary rebuild follows the source). Not one-shot: multi-phase. | repository | the unit runs on a branch + worktree; PR reverts apply |
| PER-01 | measurement | Before numbers: binary ~+70 ms user-CPU slower than `bun run` per trivial invocation on the untyped crate (interleaved harness, recorded in unit 1011's relay log + oven-sh/bun#51085). Re-baseline required at this branch head with the same harness. | repository | issue #1045 body; memory topic unit/1011-aot-runner-binary/doc; journal 20261218T040243Z |
| PER-02 | budget | Target: typed crate flips the AOT-vs-JIT regression (binary ≤ `bun run` user-CPU, or a recorded residual) and the performance pass records measured gains; budget pinned by the acceptance evidence, not invented. | request | issue comment 7829408863 "benchmark-first and benchmark-last … the deltas are the unit's acceptance evidence" |

## Refactor shape — the measured frontier (supersedes the issue's ≈195k table)

Measured now on this worktree (`.mjs` files, non-blank LOC):

| tree | files | LOC |
|---|---|---|
| packages/agentic-workflow/src | 204 | 71 719 |
| packages/agentic-workflow/bin | 5 | 2 669 |
| packages/agentic-workflow/test | 206 | 78 166 |
| scripts/ | 57 | 18 948 |
| tests/ | 82 | 28 154 |
| packages/pi-agentic-workflow/test | 117 | 27 417 |
| packages/pi-agentic-workflow/scripts | 4 | 1 043 |
| packages/agentic-workflow-schema/test | 75 | 25 043 |
| packages/agentic-workflow-schema/scripts | 8 | 1 377 |
| packages/pi-nan-agentic-workflow/test | 11 | 2 708 |
| **total** | **~769** | **~257 000** |

Owner comment 7829402373 supersedes the body's "optionally test suites": **absolutely all** JavaScript converts — crate src+bin+test, scripts/, tests/, every package's test suites and package-local tooling. Nothing `.mjs` remains when the unit is done.

## Toolchain facts (measured, this session)

- Node 26.13.0 (`.node-version` pin) **runs `.ts` natively** (type-stripping on) — measured: `node probe.ts` → OK.
- Node **refuses** `import "./file.ts"` from a `.mjs` file (measured: exit 1 at the import). Consequence: there is no long-lived mixed state under the node fallback — conversion per package must finish whole; bun (which runs mixed trees) is the transition runtime.
- Bun 1.5.0 runs `.ts` natively and its AOT compiler consumes TS directly — measured + bun docs (`docs/compiler/aot.mdx`, cited in the issue).
- The schema package is the in-repo pattern for strict TS coexisting with `.mjs`-style era tooling: `tsconfig.json` carries `strict: true`, `verbatimModuleSyntax`, `erasableSyntaxOnly`, `NodeNext`, `skipLibCheck` — `erasableSyntaxOnly` is also the constraint that keeps the node-fallback runner (`node --test`) working, because node strips types only when the syntax is erasable.

## Owner additions carried into the unit (issue comments, verbatim receipts)

- 7829402373: scope = absolutely all JS, tests included — recorded above.
- 7829408863: benchmark-first/last with the #1011 interleaved harness; profile, don't guess; deltas are acceptance evidence.
- 7829418878: the benchmark publishes as a permanent repository artifact + announced in PR and CHANGELOG (headline numbers).
- 7829984420: test-elimination audit at `strict: true` — runtime shape/field assertions tsc now covers; deletion only through IR3/TESTS.md § Deletion authority with cited ground; audit recorded as acceptance evidence (retirable count).
- 7830016482 (amendment to 7830013519): classifier = **`qdiv0/public:clef-2`** exactly, via `models.classify()`, ≤4 concurrent calls; a classifier verdict routes, never authorizes: every `delete` routes through IR3 authority, ties/low-confidence fail closed to `keep`, the recorded reason is always "strict tsc coverage makes the runtime assertion redundant".

## Route

Shape `refactor` with a render-facing performance contract → design step owns the batched gap interview (distribution contract, roadmap-row duplicate, benchmark artifact home, phase granularity); triage decides the step list; execution phases hand off per `risk-tiers@1` (`standard` tier, measured by `runner ceremony tier classify --paths packages/agentic-workflow/src,packages/agentic-workflow/bin,scripts,tests` → `standard`, task_size: understood/contained/resumable).
