---
"@gtrabanco/agentic-workflow": patch
"@gtrabanco/agentic-workflow-schema": patch
---

fix(retention): the settle emits the settled carrier's canonical section order (idempotent writer)

The 2026-12-26 retention sweep exposed an untested seam: `settleUnitDoc` preserved the legacy carrier's section order, while the settled verifier (`UnitDoc.validate`) resolves the settled shape and refuses a required section out of the settled sequence — 25 settled documents came out `section-misordered` against their own writer. The writer now owns the order it emits: required sections re-emit in `UNIT_DOC_SETTLED_SECTIONS` order, sections no accepted carrier requires follow the required block in their relative order, every section's bytes survive untouched, and the emitted body validates clean — a re-run on the output is refused as `already-settled`, so the writer is idempotent by construction. The schema package's matrix closed the same sweep's residuals (`estate.md`, `migration-census.md`, `census-recount.ts`, `backfill-sweep.md`, the three `planning-correction-*` carriers join the trim set; `adjudications.md` joins the keep set) — the four unit-doc templates re-publish the 27-row declaration.
