# 2026-12-14-952-init-workspace-consent-round-grammar

```text
passive-record@1
id | `2026-12-14-952-init-workspace-consent-round-grammar` | the passive unit's stable id
tier | passive | the verdict as the classifier emitted it
paths | `skills/init-workspace/SKILL.md`, `skills/init-workspace/references/BOOTSTRAP_DISCOVERY.md`, `skills/init-workspace/references/BOOTSTRAP_WRITE.md`, `.changeset/952-init-workspace-consent-round-grammar.md`, `docs/ROADMAP.md`, `.agentic-workflow/journal/20261214T192408Z-fix-952-grouped-consent-single-select-narrative-01a275fd-27b3-7534-979f-a34e36ffc8f9.md` | the readback's own scope
readback | Every changed path was read and classified: all are Markdown prose with no executable effect. skills/init-workspace/SKILL.md gains the owner consent-round grammar (one consent item per yes/no question; independent offers are never grouped into one ask_user question, and multiple: true is not a substitute); BOOTSTRAP_DISCOVERY.md and BOOTSTRAP_WRITE.md point back to that owner instead of restating it; the changeset declares the pi-agentic-workflow patch; docs/ROADMAP.md row 952 was updated through the roadmap fixrow writer with CAS to done · PR #973 and its corrupted trailing cells dropped; the journal fragment was written by journal write. Option 2 (allowing grouped questions with an explicit multi-select declaration) was not shipped; option 1 removes the grouped form. | the structural readback: every changed file read and classified
gate | `bun scripts/local-gate.mjs --jobs auto` · exit 0 | the deterministic gate that ran beside it
```
