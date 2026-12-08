## 2026-12-08T01:24:01Z — fix/874-typebox-pin-drift — fix/874 external-verify correction batch (B1-B4)
- **Commits:** 4 (`e8bdc6af…e8a52460`)
- **Files:** 7 files
- **Summary:** Applied the 2026-12-08 EXTERNAL VERIFY correction batch for fix/874-typebox-pin-drift: the Applicable-tests test-impact citation re-pointed to the crate entry (E14 supersedes E6's retired route), O6's validator and both regression rows reworded to the observed outcomes, and O3/O8's required evidence re-pointed to E15/E16. RED corpus (all four reproducers) captured before the edits; O6's differential re-run in the foreground: base 1723/15 vs head 1729/9, same 1738-test total, zero head-only failures.
- **Decisions:** Correction shape follows log-kind@1: an earlier Log line is never edited — E6 is superseded by the appended E14, and the ledger cells re-point to appended evidence (precedent: unit 777 D4/E25).
- **Next:** Owner's external delta verify over the correction head, then the local gate receipt.
