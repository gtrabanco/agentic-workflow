## 2026-12-15T15:02:00Z — fix/990-997-audit3-docs-batch — narrative
- **Commits:** 5 (`1a1946fdd…275513cc4`, log range 1a1946fdd..275513cc4)
- **Files:** 26 decisions ledgers, VERIFICATION_CRITERIA.md, CAPABILITIES.md, ROADMAP.md (fix index), docs/generated/units.md; docs/LOGS.md only restored to the aggregator-owned baseline
- **Summary:** Journal correction for the carrier line `## 2026-12-25T00:00:00Z — fix/572-legacy-broken-links — 572 legacy-broken-links` already inside docs/LOGS.md's frozen block: the work it describes — commit 77fba0af, PR #579, annotated dead references in frozen legacy unit docs — landed 2026-11-16, not 2026-12-25. The misdated line stays in place (append-only; the aggregator owns the file); this entry is the correction a date-filtering reader reads. Audit 3 F9 (docs/audits/3-2026-12-15.md), issue #997. The direct LOGS.md edit this session attempted first was refused by the log-immutability gate, as designed — the gate is why this fragment exists.
- **Decisions:** Append-only correction via a fragment; the misdated carrier line is never edited in place.
- **Next:** none — the record is consistent once the fragment aggregates on merge to main.
