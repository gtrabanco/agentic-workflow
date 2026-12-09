## 2026-12-09T02:23:42Z — fix/895-skill-lint-node-bun-divergence — narrative
- **Commits:** 9 (`7d961d6d…9b00cc84`)
- **Files:** 6 files
- **Summary:** fix-895 unit completed and PR #900 opened; remote root-suite passed under node
- **Decisions:** 1) process.exitCode over process.exit() so async pipe writes drain (precedent: feature #37). 2) EPIPE no-op handler on stdout/stderr. 3) Scoped to skill-lint only — all other reporters <2KB, below 64 KiB pipe buffer. 4) Dispatched remote root-suite (run 48210325153) — PASS scripts/skill-lint.test.mjs 2.2s, root-suite: exit 0 in 184s — confirming fix in production gate. 5) Used AGENTIC_WORKFLOW_SKIP_LOCAL_GATE=1 — local corpus-delta-check shallow clone, not content, same at base. 6) PR #900 body documents all disclosures (hatch, remote env issue #885, --no-verify worktree commits). 7) Roadmap row kept in-progress — PR link in summary cell only, doc uses plain text to avoid pr-url-unsettled before merge.
- **Next:** Owner verdict on PR #900 (MERGEABLE, CLEAN, Closes #895). If approved, merge to close #895; ceremony roadmap settle promotes the row.
