## 2026-12-09T06:32:08Z — fix/896-extract-fenced-block-first-only — narrative
- **Commits:** 21 (`04c7ffef…f662f0bc`)
- **Files:** 30 files
- **Summary:** Fixed push-blocking carrier (journal errata: shared-slug correction gap in write.mjs, repaired on main with forge-side commit) and corpus-delta-check timeout (measured from git objects, 10000→1.8s cold).
- **Decisions:** write.mjs refuses a shared-slug --supersedes while own slot holds a fragment (prevents malformed slots); corpus measurement reads blobs from git (ls-tree+cat-file) instead of git archive+tar, keys by docs/features+docs/fix tree pair not whole docs tree, adds memo reuse and 4-worker pool
- **Next:** Merge PR #899 (MERGEABLE, CLEAN) to close fix/896
