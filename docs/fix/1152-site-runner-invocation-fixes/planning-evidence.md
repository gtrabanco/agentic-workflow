# Planning evidence — 1152-site-runner-invocation-fixes

One row per Engineering claim (column order owned by
`skills/pre-execution-review/references/LEDGERS.md`).

| id | claim | check | status |
|---|---|---|---|
| PE-001 | Every service name the pages cite resolves at the dist-tag the page's version tree serves (latest 5.0.0 / canary 20261227.2); `version-parity-gate` is canary-only today | `bunx -y @gtrabanco/agentic-workflow@latest <service> --help` per service; `npm view @gtrabanco/agentic-workflow dist-tags --json` | verified |
| PE-002 | The committed `apps/site/src/lib/rehype-diagrams.mjs` renders figures at HEAD (the built HTML carries the `beoe mermaid` figures); S2's defect is the `LR` orientation, not a missing render | figure count in a fresh `dist/docs/next/` build | verified |
| PE-003 | IR9's machine check scans only `docs/` and `skills/` for `.es.md` siblings, so the site's `es/` tree is the sanctioned Spanish home (owner decision 2026-10-27, #232: bilingualism is a web-layer concern) | `runner ceremony docs check-docs-language .` → valid | verified |
| PE-004 | The four wide figures measure 1067–1820px viewBox width against a ~760px content column — the scale-to-fit that shrinks the labels | viewBox extraction from the fresh dist build | verified |
| PE-005 | The symbolic `runner <service>` form appears as a literal command in exactly the nine site surfaces the task list names (no other file in `apps/site/src` teaches it) | `rg -n "\brunner (setup-env|elicitation|unit-route|unit-doc|review-receipt|gate-receipt|version-parity-gate)" apps/site/src` before the change | verified |
