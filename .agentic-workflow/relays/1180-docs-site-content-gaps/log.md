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
- 2026-12-30 — Leg 1 dispatched on transport: pi-web (auto: bridge present)

## Leg 1 (P1 — the two guide surfaces)

- What: `apps/site/src/content/docs/guides/choosing-your-ceremony.md` cut —
  the four ceremony levels table, how the tier is computed (with the two
  callers), the compressed lane (`size_tier`), minimal mode, the charter
  ceremony profile (`ceremony-profile@1`), and the init-workspace-skip
  get/lose table. `guides/install.md` gained the After-install pointers to
  ceremony, config, forge-text, doc-index and the two presets pages.
- Validator: `rg -c 'ceremony' …/guides/install.md` → 2 (≥ 2) and
  `rg -c 'reference/(forge-text-trust|doc-index|config|presets)' …/guides/install.md`
  → 5 (≥ 3); AC5 evidence row + P1 progress-log entry written via the writers
  (`ceremony evidence append`, `unit-doc 1180-docs-site-content-gaps progress`).
- Checks: site-doctor `runner-commands` PASS; `site-coverage` FAILS on the new
  page's missing sidebar entry — expected until P4 wires the nav rows; the
  unit doc validates (`ok: true`) and the ac-hash digests unchanged
  (`64e899f5…`). No site build run (P7's validator).
- Commits: `c38fc1ff2` (pages) → `cb4aa9fb9` (unit doc evidence + log).
- Next: leg 2 — P2 (three en reference pages: forge-text-trust, doc-index,
  config).

## Leg 2 (P2–P4 — three reference pages, two presets, nav + changeset)

- What: `reference/forge-text-trust.md` (the content guard's closed
  `CONTENT_GUARD_REASONS`/hidden-kind vocabularies read from the schema
  module, the `contentGuard` policy, the `forge-read` fenced delivery and the
  shim, the three seams + four declared residuals); `reference/doc-index.md`
  (the `doc --query` hybrid/keyword resolution, the one provider call per
  query, the `index.provider` block, the companion default-on embed profile,
  the `/aw-index` / `doc_search` surfaces); `reference/config.md` (files and
  scopes, resolution order, the 14-row `## Sections` table bounded to
  `config list`'s 94 rows, the `guard-reference` table, the relay seam +
  transport, phase batching/guard plugins, CLI). `reference/presets/nan.md`
  and `reference/presets/qdiv0.md` carry the posture/selection surface only and
  cite their package READMEs + catalog snapshots as the ladder/tariff owners.
  `astro.config.mjs` gained a sidebar row + es translation for all six pages;
  `.changeset/1180-site-content-gaps.md` is the what's-new entry. install.md
  already cross-links all six (P1) — the P1 rg probe reads 5.
- Validator: P2 probes — `rg -l 'forge-read' …forge-text-trust.md` (1) ·
  `rg -l 'doc --query' …doc-index.md` (1) · `rg -c 'Sections' …config.md` (1);
  P3 probes — `rg -c 'nan:' …nan.md` (8) · `rg -c 'qdiv0:' …qdiv0.md` (7);
  P4 probes — `site-doctor --check site-coverage` exit 0 (0 findings) and
  `--check runner-commands` exit 0. Evidence rows AC1/AC2/AC4 (P2), AC3 (P3),
  AC6 (P4) written; progress log P2–P4 entries written.
- Checks: `unit-doc validate` ok: true · ac-hash `64e899f5…` unchanged ·
  `bun scripts/site-doctor.mjs --root .` verdict FAIL only on the two
  site-freshness `llms.txt` findings (they need the full build, P7).
- Commits: `171650e48` → `68b6d38a3` (P2) · `198fbed8d` → `f925c076c` (P3) ·
  `6d5eb0155` → `242bd7ed8` (P4).
- Next: leg 3 — P5 (the six es mirrors + the parity sweep script).
