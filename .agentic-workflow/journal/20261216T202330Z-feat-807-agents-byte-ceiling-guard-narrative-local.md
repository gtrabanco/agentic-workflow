## 2026-12-16T20:23:30Z — feat/807-agents-byte-ceiling-guard — 807 correction: split-marker scan bounded to the comment form
- **Commits:** 12 (`f222cc84…bb66bdf5`)
- **Files:** 29 files
- **Summary:** Correction batch on the 2026-12-16 EXTERNAL VERIFY advisory: guide-bytes now measures the declared HTML comment form only (<!-- host-byte-split ... -->), prose mentions and unterminated openers are whole-file, dead bare-token counter removed (IR6). Red 9728ed9f6 -> green 11037bbfe -> docs bb66bdf58; differential receipts E19-E22; loop closed green (10+24+15+49 tests, live tree ok).
