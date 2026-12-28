# Relay log — 1149-canary-platform-binaries

## Bootstrap (2026-12-28, conductor session — fix/1149-canary-platform-binaries)

- Pre-spec `docs/pre-spec/2026-12-28-fix-1149-canary-platform-binaries.md` — the
  owner's three in-session messages are the request of record (the forge guard
  excluded issue #1149's title/body: author `cristian055`, trust NONE, policy
  explicit). `questions: none`.
- Unit doc + planning ledgers cut: commits `74fb28261`, `8ccf34094`; triage run —
  steps plan, implement, tests, evidence, review, docs; tier **high** (ci +
  publish signals); obligations OB-1..OB-10 planned.
- AC1–AC6 induced from the owner's scenarios; `ac-hash: 6880700a…b8` pinned
  (commit `be5f1c75d`); phase-lint PASS 7/7; `unit-doc validate` ok.
- Owner policy sealed in decisions D1–D4: payload modes close as
  `aot | jit | js`; `jit` requires a recorded beats-JS receipt (none exists —
  the committed benchmark measured JIT 1.43–1.52× slower than bun-run source;
  a JIT-vs-node-CLI measurement has never been taken, INV-006, so non-native
  rows default `js`); packages never removed (S2a); the AOT-cross flip is a
  measured probe (never a bun version pin); js rows stage the crate's emitted
  `dist/bin/agentic-workflow-cli.js` as `bin/cli.mjs`.
- Execution route: owner chose **relay legs** at the seam question
  (`relay-seam: ask`). Baton seeded at Phase P1, leg 1 next.
- transport: pi-web (auto: bridge present) — dispatch via
  `agentic_workflow_dispatch_relay`.
- Handoff: dispatch leg 1 (P1 — AOT-cross capability probe, red-first).

## Leg 0 — bootstrap (conductor, 2026-12-28)

- Lane prep only: pre-spec, unit doc + AC1–AC6 (`ac-hash:` pinned), sources.md,
  decisions D1–D4, obligations OB-1..OB-10, triage pasted, phases P1–P7 cut
  (phase-lint PASS 7/7). Commits `74fb28261`, `8ccf34094`, `be5f1c75d`.
- Packet seeded (charter pointer → docs/fix/1149-canary-platform-binaries/SPEC.md,
  baton Active at Phase P1, this log); relay tiers resolved with
  `--global /home/agent/.pi/agent/pi-agentic-workflow.json`: execute = cheap →
  `qdiv0/subscription:deepseek/deepseek-v4.1-flash-1214` (thinking off),
  coherence-review = strong → `qdiv0/unlimited:z.ai/glm-5.3-flash` (thinking
  high); transport pi-web (auto: bridge present); relay budget PASS
  (581/1200 est, 40/120 lines).
- Handoff: dispatch leg 1 (P1 — the AOT-cross capability probe, red-first) as
  the session's final operational action.
