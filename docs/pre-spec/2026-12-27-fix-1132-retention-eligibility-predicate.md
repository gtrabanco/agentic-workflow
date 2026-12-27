# pre-spec — fix/1132-retention-eligibility-predicate

```text
pre-spec@1
- [x] request understood: two defects in the doc-retention sweep's candidacy/verdict plumbing — Bug A (eligibility predicate reports `eligible` for units the write path always refuses: 21 empty-trim → `manifest-invalid`, 8 legacy SPECs without `## Acceptance criteria` → `missing-settled-section`) and Bug B (a partial sweep's refusal line states "refused before any byte moved" while its own `archived ·` rows prove bytes moved)
- [x] source: tracked forge issue #1132 (read via the guarded route); reproduction steps and AC1–AC4 stated in the issue body
- [x] tier: `standard` (executable content in packages/agentic-workflow/src, packages/agentic-workflow-schema/src) → unit-doc ceremony
- [x] unit: `docs/fix/1132-retention-eligibility-predicate/`, fix template, ROADMAP Fixes index
- [x] risks: closed vocabulary change (RETENTION_STATES gains rows) → schema suite red-first; rendering branch in `bin/agentic-workflow.ts` `doc archive` case; docs currency in RETENTION.md
- questions: none — the issue states the expected behaviour and both repair options; AC1 names the preferred route (typed states in RETENTION_STATES with published refusal reasons)
```
