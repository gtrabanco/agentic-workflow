# Relay log — 1180-docs-site-content-gaps

## Bootstrap (2026-12-30, conductor session — feat/1180-docs-site-content-gaps)

- Pre-spec `docs/pre-spec/2026-12-30-1180-docs-site-content-gaps.md` — ELICITATION CHECK PASS (4 rows, 1 question).
- Owner answers (pi-web ask form bac21a0a, 2026-12-30 21:02): presets = two pages, es = full mirrors, config = full table, roadmap row = register+flip-on-settle, execution = relay legs.
- Unit doc cut and validated (`72206f4d7`); phase-lint PASS 7/7; ac-hash frozen (`64e899f5…`); triage block pasted.
- Roadmap row 1180 registered `planned` (row-upsert CAS receipt).
- Packet seeded: charter pointer, baton Active at Phase P1, leg 1 next; dispatch via agentic_workflow_dispatch_relay (relay.transport auto → pi-web bridge).

## Leg 0 — bootstrap (conductor, 2026-12-30)

- Lane prep only: pre-spec, unit doc, ledgers, triage, roadmap row, packet seed; commit `72206f4d7`.
- relay tiers resolved with `--global /home/agent/.pi/agent/pi-agentic-workflow.json` and `--project .pi/pi-agentic-workflow.jsonc`: execute = cheap → `nan/deepseek-v4-flash` (off); coherence-review = strong → `qdiv0/unlimited:z.ai/glm-5.3-flash` (high); transport pi-web (auto: bridge present).
- Handoff: dispatch leg 1 (P1 — the two guide surfaces: ceremony guide + install.md post-install pointers).
