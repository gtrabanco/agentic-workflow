# research.md — 808 machine-region-retirement

Repo-answered receipts (method: the `research` step's skipped-research exit — each row records which claim the repo answered and where). External sources are the issue's own citations (arXiv 2608.11095, owner 2026-12 session report); no fetch was needed for the mechanism — this is a repo-shape question.

## Claim receipts

| id | claim | source | provenance | certainty |
|---|---|---|---|---|
| RQ-001 | The machine region already measures as the issue states: `AGENTS.md` is 799 lines carrying 182 `normative-surfaces@1` rows and 36 `rendered-facts@1` rows (measured 2026-12-04) | `AGENTS.md` (### Normative surfaces / ### Rendered facts; guide grew #603 682 lines 2026-11-23 → 798 lines 2026-12-03, issue #808) | repository | confirmed |
| RQ-002 | The classical sweep shape is a crate module dispatched through the runner CLI: `packages/agentic-workflow/src/restatement-sweep/index.mjs` exports `sweep()` over a declared corpus; `runner/spi.mjs`→`runner/cli.mjs:96` imports and registers it under the `restatement-sweep` key; its output contract is typed findings + a tally + a verdict, stderr-only feedback | `packages/agentic-workflow/src/restatement-sweep/index.mjs`, `packages/agentic-workflow/src/runner/cli.mjs:39,96` | repository | confirmed |
| RQ-003 | The consumer classes the eligibility predicate must count are already named by law: "every consumer imports it" — schemas, suite readers, skill prose citations; `vocabulary-parity.test.mjs` enumerates a vocabulary's canonical consumers by list (parity over `schemaRuntimePath` + crate imports + skill grep is the existing commit style) | `docs/architecture/ARCHITECTURAL_INVARIANTS.md` (vocabulary-residency@1), `scripts/vocabulary-parity.test.mjs:1-90` | repository | confirmed |
| RQ-004 | Consumer counting per vocabulary is computable offline today: a probe over `DOC_GRAMMAR_FAMILIES` returns live-consumer file counts by surface (schema src 2, crate 2, scripts 1, skills 0), so the eligibility predicate needs no new discovery mechanism — scope roots + one grep pass each | measured probe 2026-12-04 (`rg -c` over schema src / crate / scripts / skills) | repository | confirmed |
| RQ-005 | The normative-drift gate is the removal's verifier: `scripts/normative-drift.test.mjs` fails closed on a surface whose row names a machine vocabulary the gate cannot accept (`machine` cell + `must-name`), which is the "no orphan restatement" check removing a row must satisfy | `scripts/normative-drift.test.mjs` (fails closed on grammar-less surfaces; drift gate scope described at `AGENTS.md` § Normative surfaces preamble) | repository | confirmed |
| RQ-006 | The machine vocabulary home for a *report's exit vocabulary* already exists as a pattern: `packages/agentic-workflow-schema/src/*.ts` publishes typed exports (e.g. `PATH_GUARD_REASONS`, `DOCTOR_CHECK_STATUSES`), bound into `AGENTS.md` `normative-surfaces@1`; a new report's finding codes follow that route | `AGENTS.md` normative-surfaces@1 rows (schema-export machinery); `packages/agentic-workflow-schema/src/vocabularies.ts` | repository | confirmed |

## Uncertainties (for the design step)

- Which consumers count as "live" (schema package reads, crate imports, script suites, skill prose citations) and how each is detected *robustly enough* for a recommendation — a false "zero" must fail closed to `not-eligible`, not recommend removal. Design decision, informed by RQ-003/RQ-004.
- The report command's own vocabulary (finding codes / verdicts) — whether it is published as a schema-export (the closed route above) or stays an internal enum; `normative-surfaces@1` registration implications follow from that choice (RQ-006).
- Whether `rendered-facts@1` rows can use the same predicate given their `machine` cell names the publisher differently (`machine:package` vs `schema-export:`). Design decision.
- Whether the eligibility scan needs `git log` for consumers-last-touched evidence or file-presence is enough for a *recommendation* tool. Design decision; the issue asks for "consumers-last-touched evidence".
