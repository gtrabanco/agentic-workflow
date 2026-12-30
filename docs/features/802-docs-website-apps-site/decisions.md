# decisions — 802-docs-website-apps-site

Append-only open-questions ledger. The `open-questions@1` block is unfenced
(the reader skips fenced examples — the block must be raw pipe rows).

open-questions@1
id | date | type | question | blocks | search-receipt | options | route
Q1 | 2026-12-28 | open-question | Execution route for this unit: Relay legs (packet at .agentic-workflow/relays/802-docs-website-apps-site; 8 legs = 7 phases + 1 fresh-context coherence review; the final leg owns push + PR + receipt + `runner relay check`) or inline `/execute-phase 802-docs-website-apps-site P<k>` hand-offs (one phase per turn, cheaper tokens, less context isolation)? | the triage's relay-seam is `ask` (relay.seam absent = relays) and the lane must not hand off before the owner answers | unit-route --triage 802 output 2026-12-28 (relay: bootstrap-needed; relay-seam: ask); SPEC Triaged steps block | relay legs — per-phase fresh context + the coherence review, the machine's printed default \| inline hand-offs — this session conducts, one phase per turn, cheaper \| Decide for me \| Explain the options | unit-lane
Q2 | 2026-12-28 | open-question | Version-archive build mode — the issue defers this decision to triage: historical release tags render as **frozen snapshot builds** (rebuilt only on explicit re-render; `/docs/<tag>/` serves that tag's real pages) or resolve as **redirects to stable + the migration notes** (cheapest CI; `/docs/<tag>/` 302s to the consultable set)? | pins S16's archive behaviour and P3's versioner before it wires the routes | issue §Open questions ("they may render as frozen snapshots rebuilt only on explicit re-render, or resolve as redirects to stable + migration notes — decide at triage; the versioner pins per tag-build either way"); owner round-2 registry (path-based grammar `/docs/<tag>/`); no versioner exists yet (rg apps/ → absent) | frozen snapshots per tag, rebuilt on explicit re-render — real deep links, archive-honest, CI cost only on demand \| redirects to stable + migration notes — cheapest CI, every deep link lands on the consultable docs \| Decide for me \| Explain the options | design

## Decisions (newest last — only the owner closes a question)

| Asked | Resolution |
|---|---|
| Q1 — execution route | **relay legs** — human-owner via pi-web ask form 60513429 (2026-12-28); packet at .agentic-workflow/relays/802-docs-website-apps-site, 8 legs = execution phases + coherence review; the final leg owns push + PR + `/review-change` receipt + `runner relay check` PASS; inline hand-offs discarded |
| Q2 — version-archive build mode | **frozen snapshots** — human-owner via pi-web ask form 60513429 (2026-12-28); historical tags render as real static builds of that tag's docs at `/docs/<tag>/`, rebuilt only on explicit re-render; the versioner pins assets per tag-build; redirects-to-stable discarded (deep links must resolve to archived content) |
| Post-merge CI reshape (owner 2026-12-30) | **one deploy on push to main** — human-owner via pi-web chat (2026-12-30, unit local-site-deploy-single-deploy): the PR preview route and the `tags: v*` trigger are superseded; site-deploy publishes through one route (push main / manual dispatch — no per-branch or per-tag deploys), stable + canary + archive in one `wrangler@4 deploy`; the PR route keeps build + site gate only; the deploy fires only when a site input changes (`paths` filter over apps/site/**, .claude-plugin/plugin.json, packages/*/package.json, skills/*/SKILL.md, .changeset/**, docs/workflow/TIER_COST.md, docs/workflow/MIGRATION.md). Supersedes this unit's PR-preview assumption (below) and the tag-trigger half of the Deploy row (above); the deploy surface itself (Workers static assets at agwo.party) is unchanged. Superseding unit: docs/fix/local-site-deploy-single-deploy/SPEC.md |

All three rows' scope: `unit-only` — each binds this unit's route/behaviour alone; nothing is promoted to a cross-unit owner doc.

## Recorded owner answers (already decided — never re-asked)

| Fact | Owner answer (where recorded) |
|---|---|
| Theme | Starlight Rapide, fallback to stock Starlight + palette `custom.css` only on a proven build wall (round-3 registry, issue comment 7352552552) |
| Site i18n | en source of truth + es first translation; a missing Spanish page falls back to the English original with a fallback notice — never a broken route (round-3 registry) |
| Versioned-docs grammar | `/docs/` stable · `/docs/next/` canary · `/docs/<tag>/` pinned · `latest` alias (round-2 registry) |
| Search / landing / analytics / edit links / logo | Pagefind · docs-first landing + hero + install-wizard island · Cloudflare Web Analytics only · `editUrl` on (GitHub main) · logo/favicon reuse of `docs/assets/logo.svg` (round-2 registry) |
| Deploy | Cloudflare Workers static assets at agwo.party; per-push canary, per-tag stable + archive; PR preview URLs (issue body + round-2) |

## Assumptions (cheap defaults, dated, correctable by the owner)

| Assumption | Date | Default taken |
|---|---|---|
| PR preview mechanism | 2026-12-28 | Cloudflare Workers Builds per-branch preview URLs if the account has it, else wrangler direct upload from the PR workflow with the URL posted to the PR — both satisfy the owner's "preview deploys per PR (Cloudflare preview URLs)" |
| Site-gate packaging | 2026-12-28 | one `scripts/site-doctor.mjs` carrying the three checks under the issue's working names (`site-links`, `site-coverage`, `site-freshness`), sibling suite beside it, wired into `scripts/local-gate.ts` — a rename later is cheap |
| Diagram rendering | 2026-12-28 | Mermaid sources rendered at build via a rehype renderer (`@beoe/rehype-mermaid@0.4.2`, MIT, receipt on the pinned registry read 2026-12-28); committed SVG pre-renders acceptable beside the sources where a page needs a static asset |

## residual-promise@1

```text
residual-promise@1
surface | consumer | date | owner
apps/site | docs/features/802-docs-website-apps-site (P2–P6 land it; row 802 consumes it as the repo's narration surface) | 2026-12-28 | 802-docs-website-apps-site
apps/site content config (doc map) | docs/features/802-docs-website-apps-site (P1 defines it; P2–P4 fill it; audit-docs check 15 + site-coverage audit it) | 2026-12-28 | 802-docs-website-apps-site
apps/site versioner (stable/canary/archive) | docs/features/802-docs-website-apps-site (P3 lands it; release cuts consume it) | 2026-12-28 | 802-docs-website-apps-site
apps/site llms.txt pipeline | docs/features/802-docs-website-apps-site (P3 lands it; agent consumers read it per consultable version) | 2026-12-28 | 802-docs-website-apps-site
apps/site reference pages (catalogs-derived) | docs/features/802-docs-website-apps-site (P4 lands it; every shipped skill/package/command resolves to an owner page) | 2026-12-28 | 802-docs-website-apps-site
apps/site what's-new + bell | docs/features/802-docs-website-apps-site (P4 lands it; readers + the bell island consume it) | 2026-12-28 | 802-docs-website-apps-site
scripts/site-doctor.mjs (site-links/site-coverage/site-freshness) | docs/features/802-docs-website-apps-site (P5 lands it; local-gate.ts consumes it) | 2026-12-28 | 802-docs-website-apps-site
apps/site prose-containment check | docs/features/802-docs-website-apps-site (P5 lands it; the permanent CLAUSE enforcement consumes it) | 2026-12-28 | 802-docs-website-apps-site
```
