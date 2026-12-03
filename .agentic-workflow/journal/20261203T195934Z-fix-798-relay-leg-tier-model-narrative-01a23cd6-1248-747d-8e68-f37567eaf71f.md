## 2026-12-03T19:59:34Z — fix/798-relay-leg-tier-model — narrative
- **Commits:** 26 (`c1a277c5…2f6853aa`)
- **Files:** 23 files
- **Summary:** Delivered unit 798: relay legs resolve their tier to a concrete model reference at dispatch time (AC1–AC4). P1 red suite → P2 green export → P3 relay tiers wiring (--global/--project, resolved reference block, both entry points) → P4 retire inherit stanza → P5 whole-unit verification (gate green). Three review cycles (R1 BLOCKED on 2 docs-currency folds → R2 PASS after folds → R3 PASS at integrated head). PR #801 open against main, roadmap settled to done. 25 commits, 22 files, relay legs 1–11.
- **Decisions:** D6: relay legs chosen. D7: freeze after P1 for red-first. D8: block shape (tier·model·thinking·source), texts-not-discovery, PassesError→RELAY REFUSAL translation. D9: diff-guard exception 457 lines/8 files. P3 needed owner approval (ask 732ce34b) for post-freeze shim-suite modify (+64/−9, 0 cases deleted).
