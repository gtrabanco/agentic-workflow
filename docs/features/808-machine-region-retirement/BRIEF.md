# BRIEF.md — reviewer brief (refreshed by the fused design+plan pass)

| Asked | Resolution |
|---|---|
| Which surfaces does the predicate cover? | Any machine-region row whose recompute source is a published schema export — normative rows via `grammar: schema-export:<NAME>`, rendered-facts rows via `machine: const:<NAME>`/`schema-export:` (D2); everything else is `not-eligible` with `no-schema-export-source` |
| Which consumers count as live? | The closed root set D3 (schema src, crate src+test, pi-package src+test, scripts, skills); the guide's own tables and tutorial prose never count; declarations never self-veto |
| Where does the report live? | `packages/agentic-workflow/src/machine-region-retirement/index.mjs` + the `machine-region-retirement` runner CLI service, the classical sweep shape (D1) |
| Recommendation-only? | Yes — AC3: the report writes nothing (suite-proven); removals are owner decisions through the existing drift gate (S3) |
| Vocabulary publication? | `machine-region-retirement.ts` in the schema package (`MACHINE_REGION_VERDICTS`, `MACHINE_REGION_REASONS`), bound into `normative-surfaces@1` with `must-name: yes`, same PR (D5, AC4) |
| Objective alignment? | Charter slot-read `Active objective: slot absent` recorded; alignment settled by the charter's objectives layer — "keeps the docs in order" (D4) |
| Owner questions asked? | none — every claim settled by provenance or research; the one owner-facing moment owed is the execution hand-off's relay seam ask |
