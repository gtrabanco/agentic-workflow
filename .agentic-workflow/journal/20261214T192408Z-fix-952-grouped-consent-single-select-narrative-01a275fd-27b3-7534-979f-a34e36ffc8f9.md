## 2026-12-14T19:24:08Z — fix/952-grouped-consent-single-select — narrative
- **Commits:** 1 (`99200d71…99200d71`)
- **Files:** .changeset/952-init-workspace-consent-round-grammar.md, skills/init-workspace/SKILL.md, skills/init-workspace/references/BOOTSTRAP_DISCOVERY.md, skills/init-workspace/references/BOOTSTRAP_WRITE.md
- **Summary:** Applied issue #952 through the local minimal path (aw-apply, passive tier): init-workspace now declares the consent-round grammar as one item per question, so independent consent offers are never grouped into one ask_user form question; bootstrap discovery and write point back to the owner. Opened PR #973.
- **Decisions:** Option 1 (one consent item per yes/no question) over the grouped multi-select alternative; the owner grammar lives in skills/init-workspace/SKILL.md § Consent — Consent-round grammar, with discovery/write pointers only. Roadmap row 952 updated through the fixrow writer with CAS and now carries done + PR #973; its corrupted trailing cells were dropped by the same 4-column splice.
- **Next:** Owner review of PR #973; merge when ready.
