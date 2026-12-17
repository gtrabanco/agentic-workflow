## 2026-12-16T18:33:18Z — feat/975-doc-index-perf-fold — narrative
- **Commits:** 42 (`dbeb2e35…fbaa80b1`)
- **Files:** 23 files
- **Summary:** Relay 975 leg 4: ran P6's S3 escalation-gate probe and recorded the measured gate holding NOT ARMED.
- **Decisions:** E17 probe (read-only /tmp copy of the live store, sha256 a61b6599… unchanged, scratch cleaned): embedded 15,053 vs D1 threshold 22,222 (1s / 45us per vector) — arm js-full-pool, headroom 7,169; validator clean (sqlite-vec count 0 in package.json/bun.lock, no unavailable-sqlite-vec in DOC_DEGRADATIONS). Per AC1a/AC4 slice 3 stays dormant verbatim; P7 recorded n/a. Worktree path flickered ENOENT under 99% disk pressure mid-leg — worked through /proc/<pid>/cwd, no data lost.
- **Next:** Leg 5 = P8 (S4 dim-reduction A/B fixture, AC6): live-store 15,053 vectors x repo retrieval-probe queries, fused top-K rank agreement 4099 vs 512 dims; <=5% ships the reducer, else the measured negative. Then P9 docs, P10 gate, P11 PR + roadmap settle, coherence-review leg.
