# Relay log — 1161-ceremony-carriers-fold

## Leg 0 — bootstrap (the lane's plan step; no leg dispatched yet) — 2026-12-30

- Unit doc cut at `docs/fix/1161-ceremony-carriers-fold/SPEC.md` from the fix template (spec-by-reference shape, `planning-obligations.md` + `planning-evidence.md` frozen beside it); phase-lint PASS 7/7; `unit-doc validate` ok; commit `cdf3c799b` (unit doc + fixes row + projection), packet bootstrapped at `6c036c2f4`.
- Fixes-table row + `docs/generated/units.md` projection row landed through the row-upsert writer and `docs-generate` (check PASS after).
- Triage block pasted verbatim into the SPEC's `## Triaged steps`; relay addendum read `bootstrap-needed` + `relay-seam: ask`.
- Owner pre-answered (q2, in the session start line): **relay legs** — `State: Active` + dispatch leg 1 is the recorded answer executed by code; the owner also pre-answered the PR-body shape (q1: full plan-upfront, the #1150 → #1160 shape).
- Packet checks: `relay check` (with the global routing file) PASS fingerprint `5c2dd8577667c18b`; `relay budget` PASS (629 est / 21 lines against 1200 / 120); `relay tiers` PASS (`execute: cheap · deepseek-v4.1-flash-1214 · off · commands.execute-phase`; `coherence-review: strong · glm-5.3-flash · high · commands.review-change`); transport `pi-web (auto: bridge present)`.
- Handoff: dispatch leg 1 (execute, cheap tier) as the turn's final operational action.
