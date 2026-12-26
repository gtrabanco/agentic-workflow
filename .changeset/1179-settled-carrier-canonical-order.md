---
"@gtrabanco/agentic-workflow": patch
---

fix(retention): the settle emits the settled carrier's canonical section order (idempotent writer)

The 2026-12-26 retention sweep exposed an untested seam: `settleUnitDoc` preserved the legacy carrier's section order, while the settled verifier (`UnitDoc.validate`) resolves the settled shape and refuses a required section out of the settled sequence — 25 settled documents came out `section-misordered` against their own writer. The writer now owns the order it emits: required sections re-emit in `UNIT_DOC_SETTLED_SECTIONS` order, sections no accepted carrier requires follow the required block in their relative order, every section's bytes survive untouched, and the emitted body validates clean — a re-run on the output is refused as `already-settled`, so the writer is idempotent by construction.
