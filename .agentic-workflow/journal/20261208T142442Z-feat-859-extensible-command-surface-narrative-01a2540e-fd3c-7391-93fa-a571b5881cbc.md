## 2026-12-08T14:24:42Z — feat/859-extensible-command-surface — narrative
- **Commits:** 97 (`83929ea7…fd73775e`)
- **Files:** 118 files
- **Summary:** Leg 15 of the 859-cli-extension-registry relay completed the fold cycle: the owner selected fold-blocking-only, F14 was repaired red-first (the commands array bug where refused extensions report empty), F15-F17 were closed as accepted notes, the producer gate ran green, and the delta re-review was dispatched to leg 16.
- **Decisions:** fold-blocking-only: F14 is a behaviour defect (the session record contradicts live dispatch on a partial refusal), F15-F17 are docs-only cells. The owner chose to fold F14 now and accept F15-F17 as known notes, rather than full fold. D30 records this as the explicit instruction the two-cycle cap requires for the third review.
- **Next:** Leg 16 is running the delta re-review over 851f2b1e2..HEAD (third cycle, owner-authorised). On REVIEW-PASS only: producer gate -> review-receipt emit -> audit-pr-gate evaluate + comment. The merge is the owner's act.
