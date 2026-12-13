## 2026-12-12T16:08:47Z — feat/905-pi-host-delta-skill — narrative
- **Commits:** 52 (`3906f4bc…a5346ae5`)
- **Files:** 60 files
- **Summary:** Integrated origin/main into feat/905-pi-host-delta-skill with a plain merge (no rebase, linear history preserved): resolved 5 content conflicts around the aw-local-apply/aw-local-review → aw-apply/aw-review rename (#943) — README.md skill counts, REPLICATE.md and SKILLS.md repo-only lists, second-read.md rows, ROADMAP.md 890 rows plus keeping the branch's deduped Fixes table — then re-ran runner docs-generate to refresh docs/generated/code.md (docs-generate --check PASS). Merge committed as a5346ae58.
- **Decisions:** Kept main's rename wording on the 890 rows while preserving the branch's own duplicate-row removal (#928/#915) instead of resurrecting them; merged the pi-host-delta repo-only rationale with main's renamed commands rather than picking one side. Remaining aw-local-* mentions are intentional rename-provenance notes matching main's wording.
- **Next:** Run the local gate (bun scripts/local-gate.mjs) before pushing the merge commit; PR #905 stays open awaiting review.
