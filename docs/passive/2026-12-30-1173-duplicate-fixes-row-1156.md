# 2026-12-30-1173-duplicate-fixes-row-1156

```text
passive-record@1
id | `2026-12-30-1173-duplicate-fixes-row-1156` | the passive unit's stable id
tier | passive | the verdict as the classifier emitted it
paths | `docs/ROADMAP.md`, `docs/fix/1173-duplicate-fixes-row-1156/SPEC.md`, `docs/pre-spec/2026-12-30-1173-duplicate-fixes-row-1156.md`, `.changeset/1173-duplicate-fixes-row-1156.md`, `.agentic-workflow/journal/20261230T060003Z-fix-1156-duplicate-fixes-row-narrative-local.md`, `docs/generated/units.md` | the readback's own scope
readback | Every changed path was read and classified: all are Markdown prose with no executable effect. docs/ROADMAP.md's Fixes table lost one duplicate row (the PR-#1171 merge residue: the union-form copy be72f8474 anticipated) and keeps the fuller self-linked intake form d6f40f7b5 registered, plus the unit's own in-progress row registered through the fixrow writer with CAS; the one-row-per-issue pin (index-document.test.ts) answers 11/11 green after the moves and red before them (commit 1d020bfde), and the pin test's own file is byte-identical to origin/main (the fix repairs the document, never the test - IR3). The SPEC/units-projection row and pre-spec are this unit's own cut; the changeset declares the two packages patch; the journal fragment was written by journal write; docs/generated/units.md was written by docs-generate (its own emitter, never a hand edit). The publish cut's crate gate was rerun green after the fix: bun run test in packages/agentic-workflow, 229 PASS / 0 FAIL (E5). | the structural readback: every changed file read and classified
gate | `bun scripts/local-gate.ts --jobs auto` · exit 0 | the deterministic gate that ran beside it```
