# BRIEF — 802-docs-website-apps-site (reviewer brief)

> The lane's fused design+plan pass restates its questions and resolutions here
> so a reviewer never re-derives them. Owner: the design step (§ questions pane).

## What this unit is

`apps/site` — the documentation website at **agwo.party** (Astro + Starlight,
Starlight Rapide theme, logo palette, Pagefind, path-based versioned docs
stable/canary/archive, en+es rendering) plus the CLAUSE initial docs pass
(README trims, supersede-not-fork, retire parallel narration) and three new
gate checks (`site-links`, `site-coverage`, `site-freshness`) wired into the
local gate. Roadmap row 802 carries issue #785.

## Asked

| Asked | Resolution |
|---|---|
| Q1 — execution route: Relay legs (8 legs = 7 phases + coherence review) or inline `/execute-phase P<k>` hand-offs? | pending the owner (the machine's relay seam is `ask`; the lane stops before the first execution hand-off) |
| Q2 — version-archive build mode: frozen snapshots per historical tag (rebuilt on explicit re-render) or redirects to stable + migration notes? | pending the owner (the issue defers this to triage) |

## Already decided by the owner — never re-asked

Theme Rapide (fallback stock + palette on a proven wall) · en source + es
translation, en-fallback-with-notice · path-based versioned grammar · Pagefind ·
docs-first landing + wizard island · Cloudflare Web Analytics only · `editUrl`
on · logo/favicon reuse · Cloudflare Workers static assets at agwo.party ·
per-push canary, per-tag stable+archive · PR preview URLs.

## Assumptions (cheap defaults, dated, correctable)

Preview mechanism (Workers Builds branch previews, else wrangler direct upload)
· site gates packaged as one `scripts/site-doctor.mjs` (+ sibling suite, gate
wiring) · Mermaid sources rendered at build via `@beoe/rehype-mermaid@0.4.2`.

## Read-set

`docs/features/802-docs-website-apps-site/SPEC.md` · `decisions.md` ·
`sources.md` · `planning-evidence.md` · `planning-obligations.md` · the pre-spec
`docs/pre-spec/2026-12-28-802-docs-website-apps-site.md` · issue #785 (body +
decision registries).
