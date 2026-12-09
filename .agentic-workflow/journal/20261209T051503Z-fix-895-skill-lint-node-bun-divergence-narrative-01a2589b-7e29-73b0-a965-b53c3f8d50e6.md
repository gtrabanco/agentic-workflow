## 2026-12-09T05:15:00Z — fix/895-skill-lint-node-bun-divergence — narrative
- **Commits:** 12 (`38243ad18…af2a9eee8`)
- **Files:** 13 files (3 changesets, 3 tests, 4 source, 2 generated docs, 1 SPEC, 1 ROADMAP)

**Summary:**
Applied the owner's order to triage the external-verify findings and fix what deserved repair directly in PR #900. Of 9 findings: 2 repaired (ceremony roadmap check --slug keys by issue link, not second cell — and the bin writes stdout synchronously before any exit, so reports past 64 KiB don't truncate through a pipe), 1 repaired after owner's answer B (a correction may name a shared-slug fragment, scoped to its branch and kind), 4 owned by open issues (#882, #894, #885, #840), 2 wontfix. PR #900 merged main with merge, regenerated projection, now MERGEABLE.

**Decisions:**
Owner rejected opening issues and ordered all repairs into this PR. Journal --supersedes: B (correction may name shared-slug, scoped to branch/kind) over A (forbid narrative under local). Two self-inflicted bugs discovered mid-session and fixed before committing: shared chain was global (one unit's entry blocked another's correction), branch key used raw text not slug (fix/895- ≠ fix-895-). Both measured, then pinned by new tests.
- **Supersedes:** 20261209T050913Z-fix-895-skill-lint-node-bun-divergence-narrative-01a2589b-7e29-73b0-a965-b53c3f8d50e6.md
