## 2026-12-03T13:44:12Z — feat/747-model-provenance-unit-doc — narrative
- **Commits:** 23 (`f088c35b…4e272087`)
- **Files:** 38 files
- **Summary:** Relay 747: unit doc opened, P1–P4 implemented across legs 1–4 (red-first, all suites green), coherence review passed, unit delivered end-to-end via PR #796
- **Decisions:** D6 diff-guard exception at leg 4: 11 files > 8 ceiling, 279 < 400 lines — no honest split exists because the red-first suites, the two-ledger record and the --created-by grammar mirrored into three carriers (README block + CLI row + action input) cannot move separately; P5 gate and coherence review handled by a single review leg rather than separate legs
- **Next:** Unit 747 delivered to PR #796; next: integrate the PR, then continue with P5 if the gate doesn't cover all remaining verification, or move to the next unit in the ROADMAP
