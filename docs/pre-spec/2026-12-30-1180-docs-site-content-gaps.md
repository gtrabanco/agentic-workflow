# pre-spec — 1180-docs-site-content-gaps

```text
pre-spec@1
id: 2026-12-30-1180-docs-site-content-gaps
request: "--from-issue #1180"
shape: docs
elicitor: z.ai/glm-5.3-flash (glm family)
implementer: nan/deepseek-v4-flash (deepseek family — the pi package's project-scoped `commands.execute-phase` cheap-tier route, read by `relay tiers`)
same-family: n/a — the families differ; the execute leg resolves to the deepseek route and the coherence-review leg to the glm strong-tier route, so the model-distinctness floor holds (advisory printed by `relay check`)
questions: Q1
```

## Checklist (pre-spec-row@1 — one row per applicable bank row)

| field | value | provenance | receipt |
|---|---|---|---|
| reader | Site readers choosing whether to install: the trust question (forge-text) answered first, the adoption question (ceremony) second, capability reference pages (doc index, presets, config) for evaluators | request | — |
| superseded | none — no existing site page states forge-text trust, the doc index, preset posture/ladder detail, the config reference or ceremony levels | repository | rg -l "forge-read/content-guard" apps/site/src/content/docs → 0 hits; rg -l -i "embedding/doc --query" apps/site/src/content/docs → 0 hits; apps/site/astro.config.mjs:57-97 names none of the five surfaces |
| lane-collision | none — row 802 done (PR #1151), the unslop fix batch closed (PR #1181) and this branch's tree is clean at the origin/main tip; sibling worktrees touch other trees | repository | docs/ROADMAP.md:249; `git log origin/main -1` = f7373ae79; `git worktree list` → 1162 (review-finder) and main |
| reversibility | reversible — each new page and the generator change revert by their own diff; no product code, no config key, no migration | repository | docs/pre-spec/2026-12-30-1180-docs-site-content-gaps.md:22 — the planned paths are site content, apps/site/src/lib/catalog.mjs and astro.config.mjs only |

## Design-tier items routed to the design step (not pre-spec questions)

Four decisions the issue leaves open decide the page budget and the plan; they enter the design step's batched ask (Q1 in the unit folder's `decisions.md`):

1. **Preset pages shape** — one `reference/presets.md` vs two pages under `reference/presets/` (issue: "or one `presets.md` if the lane prefers; decide during design").
2. **es-mirror depth** — the issue's own note: `reference/` carries no es mirrors today while `guides/` and `start/` do; AC6 requires parity for the new pages regardless, so the question is full-mirror vs English-fallback notice.
3. **Config-page depth contract** — full section table vs "generated from § owner" summary with owner links (the issue prefers the latter "where possible"; the depth decides the maintenance cost the page imposes).
4. **Done-drop** — the issue's `## Dependencies` row (soft-only) is superseded when AC7's verification lands; whether the lane asks the owner or drops it by code stays the lane's settle policy.

## Cross-family note

No same-family degradation: the elicitor is glm (z.ai), the execution legs resolve to the deepseek cheap-tier route (`commands.execute-phase` in `.pi/pi-agentic-workflow.jsonc`), and the coherence-review leg resolves to the glm strong-tier route (`review-change`'s `qdiv0/unlimited:z.ai/glm-5.3-flash` key).

## Open questions block

```text
open-questions@1
id | date | type | question | blocks | search-receipt | options | route
Q1 | 2026-12-30 | open-question | the four design decisions above (presets page shape, es-mirror depth, config-page depth contract, done-drop) | they decide the page budget, the plan's phase count and the review's parity sweep | pre-spec reader/superseded/lane-collision rows + `rg -l` probes + astro.config.mjs:57-97 (issue #1180 §Open questions / risks) | see the four Design-tier items — each carries its option and trade-off in the design step's batched ask \| Decide for me \| Explain the options | design
```
