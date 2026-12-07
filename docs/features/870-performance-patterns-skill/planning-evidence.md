# 870 — performance-patterns-skill · planning evidence

One row per Engineering claim this change rests on. Six columns owned by
`skills/unit-lane/references/PLAN.md` and `skills/pre-execution-review/references/LEDGERS.md` §1;
`authority-kind` is `known | assumption | unknown`, `freshness` is
`current | stale | not-applicable`, and an obligation cites a row by id.

| id | authority-kind | claim | source | freshness | affected-decision-or-obligation |
|---|---|---|---|---|---|
| PE-001 | known | `metadata.internal: true` is the repository's declared repo-only class — the `skills` CLI excludes it from discovery, the pi bundle test requires such a skill to be absent, and the CLI-citation scan skips it entirely — so an internal skill may carry repository-specific content without reaching a target project | `skills/skill-lint/SKILL.md:1-9`; `scripts/cli-coverage.test.mjs:93-105,285`; `packages/pi-agentic-workflow/test/skill-parity.test.mjs` | current | O1, O6 |
| PE-002 | known | the surface counts are derived, never typed: at the cut the tree measures skill-files 33, user-facing 16, workflow-internals 16, metadata-internal 1, discoverable 32, so one more metadata-internal skill moves skill-files to 34 and metadata-internal to 2 while user-facing and discoverable stay put | `bun scripts/skill-surface-counts.mjs` at this head; `AGENTS.md` §Rendered facts | current | O12 |
| PE-003 | known | the budget gate measures every skill and tolerates no entry (defaults apply — `review-perf` carries `{}`), and a declared ceiling may not fall below the measured value without a refusal | `docs/workflow/SKILL_CONTEXT_BUDGETS.json` (`defaults`, `skills.review-perf`); `agentic-workflow skill-context` → `PASS context budgets: 33 skills` | current | O11 |
| PE-004 | known | on the pinned runtime (Node 26.13.0) a `.ts` file runs directly with type stripping on, `enum` is refused with `ERR_UNSUPPORTED_TYPESCRIPT_SYNTAX`, `--experimental-transform-types` is a bad option, and a relative import must carry the `.ts` extension (`.js` raises `ERR_MODULE_NOT_FOUND`) | probe runs E2–E5 in this unit's `## Log` | current | O8, O10 |
| PE-005 | known | the pinned runtime carries iterator helpers, `Object.groupBy`, `Map.groupBy`, `Promise.withResolvers`, `RegExp.escape`, `Array.fromAsync` and `using` | probe run E6 in this unit's `## Log` | current | O10 |
| PE-006 | known | `packages/agentic-workflow-schema` publishes declarations and builds with `tsc` (`declaration: true`, `main: ./dist/index.js`), so type stripping cannot replace this repository's build | `packages/agentic-workflow-schema/package.json:69-79`; `packages/agentic-workflow-schema/tsconfig.json` | current | O8 |
| PE-007 | known | `skills/review-perf/SKILL.md` owns the performance checklist already, so this unit may only cite it — a second copy is the duplicate-owner defect (`IR11`) | `skills/review-perf/SKILL.md` | current | O6 |
| PE-008 | known | issues #867 and #868 are both `OPEN` with `needs-triage` and describe unshipped work | `gh issue view 867 --json state,labels`; `gh issue view 868 --json state,labels` | current | O9 |
| PE-009 | known | a root suite must declare `// test-obligation: protects=… obligations=…`, its script needs a sibling suite, and the obligation kinds are the closed six | `packages/agentic-workflow-schema/src/vocabularies.ts:276-283`; `scripts/skill-lint.test.mjs:2`; `scripts/structural-sibling-pins.test.mjs` | current | O7 |
| PE-010 | known | root-suite suites run under a 120s wall-clock killer with a 10s per-test default, so a suite that measures machine speed is flaky by construction; the repository's own perf harness is a package script with a declared ceiling that no gate step runs | `scripts/run-root-suite.mjs`; `packages/agentic-workflow-schema/scripts/bench-verification.mjs:1-20`; `scripts/local-gate.mjs` STEPS | current | O7, O13 |
| PE-011 | assumption | `readFileSync(path)` + `.toString("utf8")` is the pair the issue's own wording names (`Buffer + toString()` vs `readFileSync(path, 'utf8')`), and a file this repository already ships is a fair large input | owner: this unit (P4); basis: the issue's S2 wording; sampled at P4 by `perf-benchmarks.mjs --case file-read` | current | O3 |
| PE-012 | unknown | the issue's `16x` / `7.7x` / `2x` multiples are not reproducible as stated: the ratio depends on the input size and on the callback body, so a single published number would be unsourced | owner: this unit (P4); the measurement is the bench table produced at P4 | current | O3, O4 |
| PE-013 | known | `scripts/cli-coverage.test.mjs`'s header pins "exactly one such skill exists at cut" for the `metadata.internal` class — a tree claim this unit falsifies, so the sentence is repaired with the change that makes it false | `scripts/cli-coverage.test.mjs:38-43` | stale | O1, O6 |

## Prior-decisions contradiction sweep

| Decision | Source | Effect on this unit |
|---|---|---|
| Stack/architecture agnostic | `AGENTS.md` §Working rules; `docs/workflow/GATE_INVENTORY.md:156` | no conflict: the skill is `metadata.internal: true`, so the `skills` CLI never offers it to a target project (PE-001). The rule's scope is the target project's stack, and this skill imposes none |
| No duplicate owner per rule (`IR11`) | `AGENTS.md` §Inviolable rules | the performance checklist stays `review-perf`'s; this unit adds citations, never a second table |
| The runner is the only invocation route; `scripts/` is gate-only | `AGENTS.md` §Working rules; `skills/runner-contract/references/RUNNER.md` | the bench is repository tooling (`scripts/`), and the internal-skill class is the one that may cite it (PE-001, PE-013). No shipped skill cites it |
| Tests never weakened (`IR3`) | `AGENTS.md` §Inviolable rules | PE-013's stale sentence is prose, repaired; no assertion is relaxed. The new suite asserts contracts only, never machine speed (PE-010) |
