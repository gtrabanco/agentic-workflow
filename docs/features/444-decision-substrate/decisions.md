# decisions.md — 444 decision-substrate

```text
open-questions@1
id | date | type | question | blocks | search-receipt | options | route
```

none — no questions: every claim was settled by provenance or research (the tracked issue's verbatim design + the owner's dated comments 2026-11-13/2026-11-15/2026-12-09/2026-12-22 + the in-session direction relay the legs and plan the phases; the only residual — the shadow-panel calibration measurement — is a future-dated.measure recorded in `## Future`, not a scope decision)

```text
decision-scope-registry@1
id | question | resolution | authority | source | scope
```

- D1 | 2026-12-23 | decision | — (no Q; provenance-settled) | owner-comments synthesized | "decide" ships as a runner-crate subcommand family (`run`, `explain`) in `RUNNER_COMMANDS`, templates as data under `template/.agentic-workflow/decisions/`, per-consumer switches + audit log on the `decisions`/telemetry substrates | owner (issue #444 + comment history) | `docs/features/444-decision-substrate/SPEC.md` § Tasks | unit-only
- D2 | 2026-12-23 | decision | — (no Q; provenance-settled) | owner-comments synthesized | byte-identity double-tested (no section; section present + all consumers off) before any consumer exists | owner requirement 8 | `docs/features/444-decision-substrate/SPEC.md` § Tasks P4 | unit-only
- D3 | 2026-12-23 | decision | — (no Q; provenance-settled) | owner-comments synthesized | wire contract published as schema-package code (closed vocabularies, IR1), never restated in prose | owner (home split ND2/ND3) | `packages/agentic-workflow-schema/src/decision-model.ts` (planned consumer: the crate's decide producer) | unit-only
- D4 | 2026-12-23 | decision | — (no Q; provenance-settled) | owner-comments synthesized | triage pilot lands shadow-only; enforcement wakes only after measured calibration against a live, funded decision endpoint | owner requirement set (2026-11-15 #2 + 2026-12-17 Clef-Flash disqualification) | SPEC § Non-goals + ## Future | unit-only

```text
residual-promise@1
surface | consumer | date | owner
packages/agentic-workflow/src/signalone/index.ts (runner signal) | unit:444-decision-substrate (P6 shadow harness; later consumers: the parked backlog rows) | 2026-12-23 | lane
template/.agentic-workflow/decisions/triage-route.json | unit:444-decision-substrate (P6 shadow pilot) | 2026-12-23 | lane
packages/agentic-workflow-schema/src/decision-model.ts | unit:444-decision-substrate (P3 producer reads the contract) | 2026-12-23 | lane
```

## Assumptions

- assumed 2026-12-23 — the pilot harness reads its "authorized verdict" rows from a JSON file the operator points at (`--expected <file>`), instead of coupling the validator to the forge: cheapest reversible default, correctable by the owner without rework.
- assumed 2026-12-23 — `runner decide` reads templates from `<repo-root>/template/.agentic-workflow/decisions/` (create-if-missing), so the same tree answers both the product copy and per-project overrides; #427 merge rules decide a project's own `decisions-templates` override path later if one is ever requested (recorded in ## Future cost, not invented now).

## Findings recorded in-session (not scope decisions — for the coherence review)

- **Pre-existing test-isolation defect, recorded only (2026-12-23, leg 5).** A single-process
  `bun test packages/agentic-workflow/test/` runs `cli.seam.test.ts`, which calls the bin's
  `run()` in-process; `run()` executes `registerProjectExtensions()` against the checkout root
  and loads this repository's consented `aw-surface` extension (`surface-report`) into the
  process-global runner registry, so later suites in the same process (`cli.surface.test.ts`'s
  help-envelope row set, `runner.extensions.test.ts`'s extensions-off surface identity) see an
  extra `surface-report` name and fail. Each suite in its own process — what
  `scripts/run-root-suite.ts` and the crate's `bun run test` do — is green (208/208 PASS).
  Proven pre-existing on `origin/main`: `cli.seam.test.ts` landed 2026-12-15 (`e7ad71545`)
  after the aw-surface hermetic fix (2026-12-07, `5afcf74f5`), and `surface-report` is
  consented on main. Not #444's; a repair (reset the registry after the in-process `run`, or a
  hermetic bin entry for `cli.seam`) belongs to its own unit. Recorded so the AC9 verbatim
  command (`bun test <schema> <crate> <pi>` in one invocation) is not read as a #444 regression.
