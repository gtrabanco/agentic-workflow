# apps/site — the documentation website (agwo.party)

The repo's front door: a documentation website built with **Astro + Starlight**
at **agwo.party**. It renders the repo's doc sources at build time and ships a
landing page, user guides with diagrams, reference pages, what's-new and
honesty/credits pages.

Unit: [docs/features/802-docs-website-apps-site](../../docs/features/802-docs-website-apps-site/SPEC.md).

## Build

```bash
bun install
bun run --cwd apps/site build     # static output in apps/site/dist/
```

`build` runs the **versioner** (`src/lib/versioner.mjs`): it renders one Astro
build per version and assembles `dist/` — the landing at `/`, the stable tree at
`/docs/`, the canary tree at `/docs/next/`, and one tree per archive tag at
`/docs/<tag>/`. `bun run --cwd apps/site build:one` runs a single `astro build`
(the versioner is the deployable-output route).

`bun run --cwd apps/site dev` serves the dev site from the current working tree;
`preview` serves a built tree.

### Versions

`versions.json` is the committed manifest — the stable tag (latest published
release), the canary ref (`main`) and the archive tags (frozen snapshots,
rebuilt only on explicit re-render). The path grammar, the manifest reader and
the selector entries are owned by one module (`src/lib/versions.mjs`):

| Version | Path | Surface |
|---|---|---|
| stable | `/docs/` | selector entry |
| canary | `/docs/next/` | selector entry |
| archive tag | `/docs/<tag>/` | deep link only (archive badge, never in the selector) |
| alias | `/latest/*` → `/docs/*` | `_redirects` |

`llms.txt` is emitted by the same pipeline into each **consultable** tree
(`/docs/llms.txt`, `/docs/next/llms.txt`) from that version's built pages —
never hand-maintained (`src/lib/llms.mjs`). The migration-notes page is rendered
per version from `docs/workflow/MIGRATION.md` at that version's ref (the tag's
file for stable/archive, the working tree for canary) and is a gitignored build
input, never a committed page.

A tag that predates `apps/site` has no site content of its own: its archive
snapshot renders the site's source set with that tag's migration notes, logged
by the versioner rather than silently assumed.

### Build prerequisites

- **Bun** (the workspace installs from the root `bun.lock`; `apps/site` is a
  workspace member).
- **Playwright's Chromium** for the build-time Mermaid rendering. Mermaid
  diagrams are compiled to inline SVG at build time by `@beoe/rehype-mermaid`,
  which drives a headless browser:

  ```bash
  bunx playwright install chromium chromium-headless-shell
  ```

  The browser needs the usual Linux system libraries (fontconfig + a font
  package + the X/GTK runtime). On a headless CI image those come from the
  base image; locally, `bunx playwright install-deps chromium` installs them
  where you have the privileges.

## What the site renders

| Surface | Source |
|---|---|
| Landing page | `src/content/docs/index.mdx` (splash template + install-wizard island) |
| Guides (five journeys) | `src/content/docs/guides/` |
| Reference + diagrams | `src/content/docs/reference/` (Mermaid fences, `src/lib/rehype-diagrams.mjs`) |
| Migration notes | rendered per version from `docs/workflow/MIGRATION.md` (`src/lib/versioner.mjs`) |
| Start here / who is this for | `src/content/docs/start/` |
| Credits / prior art | `src/content/docs/credits/` |
| Spanish locale | `src/content/docs/**` fall back to English with a notice |
| Version selector | `src/components/LanguageSelect.astro` (override beside the locale select) |

## Site decisions this folder implements

Recorded, not re-derived — the owner's decisions live in the unit doc's
`decisions.md`:

- **Theme** — Starlight Rapide (`starlight-theme-rapide`), palette from
  `docs/assets/logo.svg` in `src/styles/custom.css` (both colour modes).
- **i18n** — English is the source language and the root locale; Spanish (`es`)
  is the first translation. A missing Spanish page falls back to the English
  original **with a fallback notice** — never a broken route.
- **Path grammar** — `/docs/` stable, `/docs/next/` canary, `/docs/<tag>/`
  pinned, `latest` alias — implemented by `src/lib/versions.mjs` + the
  versioner.
- **Search** — Pagefind, built into `dist/pagefind/` at build time.
- **Analytics** — Cloudflare Web Analytics only.
- **Edit links** — on, pointing at the GitHub `main` tree under
  `apps/site/`.
- **Logo / favicon** — `docs/assets/logo.svg`, copied into `src/assets/` and
  `public/favicon.svg`.

## Build inputs and the doc map

The site's content config (`astro.config.mjs`) carries one owner entry per
shipped page (the sidebar tree), and each page names the repo surface it
renders. The checks that keep that contract — `site-links`, `site-coverage`,
`site-freshness` — land with the site gate (P5).
