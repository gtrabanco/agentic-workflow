# Sources — unit 1050 materialization-gap-rungs

Claims the SPEC makes that no in-tree document states, with their authority.

| claim | source | where |
|---|---|---|
| Issue #1050's full body (Goal, In scope 1-7, Out of scope, Non-negotiables, ACs, Dependencies, Surfaces) | forge, read via the guarded route | `agentic_workflow_run forge-read issue 1050` — exit 0 (SPEC.md `## Log` L1) |
| Precedent sweeps and their method | `docs/ROADMAP.md` rows 746/748; `skills/product-audit/references/AUDIT_DIMENSIONS.md` § Materialization-gap sweep | SPEC.md §Impact |
| Rung-ladder idea provenance (deterministify, MIT) | `docs/research/ATTRIBUTION.md` lines 41-42 | SPEC.md §References |
| Rung vocabulary owner decision (schema package) | issue #1050 In-scope row 4, owner decision 2026-12-18 | SPEC.md S4 |

### Design/plan claim journal (the fused pass — INV rows)

| id | claim | source | provenance | certainty |
|---|---|---|---|---|
| INV-001 | The sweep is an on-demand, outside-product-audit read-only sensor; `materialize` name already taken by src/materialize/materialize.ts (help.ts `materialize:` entry) | `packages/agentic-workflow/src/runner/help.ts:549-554`, `packages/agentic-workflow/src/materialize/materialize.ts:1-30` | repository | confirmed |
| INV-002 | The runner's closed command table is `runner-commands.ts` RUNNER_COMMANDS, pinned by registry/dispatch suites — a new command is a table entry + help.ts row + README row in the same change | `packages/agentic-workflow/src/runner/runner-commands.ts:16-113`; suites `test/runner.registry.test.mjs`, `test/runner.dispatch.test.mjs` | repository | confirmed |
| INV-003 | `MATERIALIZATION_CANDIDATE_KINDS`=4 props; rung lands as its own closed const beside the existing two materialization consts | `packages/agentic-workflow-schema/src/vocabularies.ts:329-336` | repository | confirmed |
| INV-004 | A candidate field = a table cell in the sweep receipt (issue's own `+ candidate field` wording) — schema need not publish a new struct for it; the receipt contract row pins the cell | issue #1050 In-scope row 4; `packages/agentic-workflow/README.md` materialization@1 block | owner answer + repository | confirmed |
| INV-005 | A target's prose-source + carrier declarations already have guide-owned slots: documentation map (template/AGENTS.md "## Documentation map"), charter `Architectural boundaries` slot (materialize BOUNDARY_SLOT = "Architectural boundaries") | `template/AGENTS.md:21-60`; `packages/agentic-workflow/src/charter/interview.ts:92` | repository | confirmed |
| INV-006 | An `n/a` receipt on an undeclared target is the required fail-closed answer, not a guessed sweep | issue #1050 Non-negotiable 1 | owner answer | confirmed |
| INV-007 | journal-corpus is the corpus producer and its behavior is frozen (Out-of-scope row 5); the sweep consumes its receipt shape but never re-derives it | `packages/agentic-workflow/src/journal-corpus/index.ts:1-40`; issue #1050 Out-of-scope | owner answer + repository | confirmed |
| INV-008 | machine-region-retirement is the report-command shape precedent (report-only, evidence-backed, writes nothing) | `packages/agentic-workflow/src/machine-region-retirement/index.ts:1-30` | repository | confirmed |
| INV-009 | IR4 red-first: every new suite lands as its own commit, observed failing, before the implementation commit; `tests/structural-sibling-pins.test.ts` / red-first gate enforce it | AGENTS.md §Working rules (IR4 row); `scripts/red-first.ts` | repository | confirmed |
| INV-010 | Stakeholders' vocab parity: a schema-export addition must be mirrored in `normative-surfaces@1` (AGENTS.md) with its own machine column, and the schema package version bumped with skill parity in the same PR | AGENTS.md normative-surfaces lines 690-694; issue #1050 S4 | repository + owner answer | confirmed |
| INV-011 | The charter slots this repo actually carries are `Repo purpose`/`Testing strategy` (read: filled 2); the generic `Active objective`/`Standing requirements` names answer `slot absent` here — the headlight read degrades out loud and design proceeds on the filled pair | `agentic_workflow_run charter state ... --slots "Active objective,Standing requirements"` → exit 1 absent; `--slots "Repo purpose,Testing strategy"` → exit 1 filled 2 | repository (charter read receipt) | confirmed |
| INV-012 | This repo's rung R1 instances: prose gates the runner owns today, e.g. `docs-language`, `worktree-audit`, `red-first-ordering`, `secret-scan`, `feedback` (IR12), `published-vocabulary-parity` — the S7 candidate table classifies existing prose against these | AGENTS.md `inviolable-rules@1` block (owner/state columns) | repository | confirmed |
| INV-013 | AGENTS.md measures 75,467 B vs the 32,768 B ceiling, split-saved — the candidate pool context; slimming is NOT this unit | `wc -c AGENTS.md` = 75467; AGENTS.md:415 host-byte-split marker; issue #1050 Context | repository | confirmed |
| INV-014 | The pi bundle stages skills at test/pack time; a SKILL.md change re-stages via `bun run bundle:skills`, and `test/skill-parity.test.ts` reads both trees | AGENTS.md §Verification (pi package bullet) | repository | confirmed |
| INV-015 | `relay.seam` in this repo's project config = `ask`; the owner question is owed at the hand-off under `ask`/`inline` | `.pi/agentic-workflow.jsonc` relay section; RELAY.md §The seam's default | repository | confirmed |
| INV-016 | Environment: bun 1.5.1, node v26.13.0, schema dist built via package-build.ts; `bun install` + two builds provision a fresh worktree (E4 receipt) | setup-env output; build stdout | repository (measured) | confirmed |
| CLAIM-001 | The sweep's receipt grammar extends `materialization@1` (crate README) rather than creating a second contract — the rung cell and the baseline rows are additive rows of the same block | D5/D7; README materialization@1 block | repository (decision) | confirmed |
| CLAIM-002 | The suite homes: schema → `packages/agentic-workflow-schema/test/`; crate → `packages/agentic-workflow/test/` beside the module; fixtures are in-suite temp trees (mktemp), never committed paths | AGENTS.md §Verification "Where tests live"; temp-root helper convention | repository | confirmed |
| CLAIM-003 | The skill/docs revision (P3) touches `skills/product-audit/references/AUDIT_DIMENSIONS.md` only for the sweep section; no SKILL.md frontmatter change → the pi bundle re-stage is a no-op for parity but the docs-language and budgets gates re-run | `skills/product-audit/references/AUDIT_DIMENSIONS.md:274-340`; unit docs-holder | repository (inferred for bundle no-op; confirmed for file scope) | confirmed (scope) / inferred (bundle no-op — verified at P3) |
