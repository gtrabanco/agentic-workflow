---
"@gtrabanco/agentic-workflow": minor
"@gtrabanco/pi-agentic-workflow": minor
---

feat(retention): close the trim matrix after the first --all-eligible sweep (owner decision 2026-12-26)

The first `runner doc archive --all-eligible` sweep classified the residuals the matrix left unclassified at ship time. `adjudications.md` stays kept (a ruling record on the #598 estate baseline). The one-time process artifacts join the trim set: `estate.md` (#598, regenerated baseline, superseded by its ruling record), `migration-census.md` + `census-recount.ts` (#840, derived census re-runnable from the tree), `backfill-sweep.md` (650, run-once sweep carrier) and `planning-correction-*.md` (913/915/916, one-time correction batches). The four templates re-publish the declaration gate's matrix — the gate refuses a row the matrix does not publish.
