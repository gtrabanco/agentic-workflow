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

## Deploy (`.github/workflows/site-deploy.yml`)

One deploy route — no per-branch, per-PR or per-tag deploys, and no PR check:

- **Push to `main` (site inputs only)** — build + gate + the deploy: one
  `wrangler@4 deploy` uploads the whole assembled tree, so one push publishes
  everything — stable at `/docs/` (aliased `/latest/` → `/docs/`), canary
  (`main`) at `/docs/next/`, and the archive trees from their own tags.
  There is no `pull_request` trigger: the root gate already checks the site
  build on every merge-driven change, so a PR runs no site CI at all.
- **`versions.json` rotation** rides the stable cut's release pull request,
  which is itself a push to `main` — the deploy that merge fires publishes
  the new stable and archives the previous one. A post-checkout
  `git fetch origin --tags --force` closes the merge-vs-tag race (the deploy
  may start while the cut's tag push is still landing).
- The site-input paths are the workflow's `paths` filter: `apps/site/**`,
  `.claude-plugin/plugin.json`, `packages/*/package.json`, `skills/*/SKILL.md`,
  `docs/workflow/TIER_COST.md`, `docs/workflow/MIGRATION.md`
  — the repo's true site inputs (see the render table below), so a push to
  `main` that touches none of them runs no site CI at all (`.changeset/**`
  was dropped from the filter: changesets feed the what's-new corpus but do
  not affect rendering).
- Credentials are repository secrets only (IR13): with none bound, the deploy
  step skips with its named line and the build stays green.

### Versions

`versions.json` is the committed manifest — the stable tag (latest published
release), the canary ref (`main`) and the archive tags (frozen snapshots,
rebuilt only on explicit re-render). The stable cut rotates it **as part of
the release train** (`scripts/release.ts` `apply`): `stable` moves to the tag
being cut, the previous stable becomes an archive entry, and the rotation
rides the release commit — so the tag this build checks out carries the
manifest that already names it, and a hand edit is never part of the flow.
`site-doctor` refuses a manifest whose stable entry lags behind the highest
v-tag (a dropped rotation is a finding, not a silent staleness). The path
grammar, the manifest reader and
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
| Skills reference (derived) | `src/lib/catalog.mjs` from `.claude-plugin/plugin.json` + each `SKILL.md` — gitignored build input |
| Packages reference (derived) | `src/lib/catalog.mjs` from each `packages/*/package.json` — gitignored build input |
| Tier-cost ledger (derived) | `src/lib/tier-cost.mjs` from the `tier-cost@2` grammar in `docs/workflow/TIER_COST.md` — gitignored build input |
| What's new (derived) | `src/lib/whats-new.mjs` from the `.changeset/` corpus — gitignored build input |
| What's-new bell | `src/components/WhatsNewBell.astro` (added to the `Header` override); `localStorage` only |
| Search (Pagefind) | `src/lib/search-index.mjs` — one index at `/pagefind/` over stable + canary (no archive) |
| Migration notes | rendered per version from `docs/workflow/MIGRATION.md` (`src/lib/versioner.mjs`) |
| Start here / who is this for | `src/content/docs/start/` |
| Credits / prior art | `src/content/docs/credits/` |
| Spanish locale | `src/content/docs/**` fall back to English with a notice |
| Version selector | `src/components/LanguageSelect.astro` (override beside the locale select) |
| Header / Search overrides | `src/components/Header.astro` (bell beside the selectors), `src/components/Search.astro` (site-root Pagefind bundle) |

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
- **Search** — Pagefind, one index at `/pagefind/` built over the consultable set
  (stable `/docs/` + canary `/docs/next/`; archives stay out), read by every version
  tree through the `Search` override (`src/lib/search-index.mjs`).
- **Analytics** — Cloudflare Web Analytics only.
- **Edit links** — on, pointing at the GitHub `main` tree under
  `apps/site/`.
- **Logo / favicon** — `docs/assets/logo.svg`, copied into `src/assets/` and
  `public/favicon.svg`.

## Build inputs and the doc map

The site's content config (`astro.config.mjs`) carries one owner entry per
shipped page (the sidebar tree), and each page names the repo surface it
renders. The gate that keeps that contract is `scripts/site-doctor.mjs`,
wired into the local gate as the `site-doctor` step; its six checks are the
fixed set below.

```text
site-doctor@1
check | what it refuses | finding names
site-links | an internal link a built page emits that resolves to nothing in the assembled dist/, or a version tree's link that escapes its own prefix | the target URL and file:line
site-coverage | a shipped page with no sidebar owner entry, a guide page that declares a diagram it does not ship, or a committed derived reference page (a hand-edited catalog restatement) | the page path and the class
site-freshness | a consultable tree missing its own llms.txt, or a gitignored derived build input present in the committed tree | the missing path or the derived page
runner-commands | a page teaching the symbolic `runner <service>` form as a shell command (a shell has no runner executable) | the file:line and the symbolic command
install-pin | a Pi installer line or wizard install spec with no version pin — the docs tree documents one | the file:line and the spec
containment | narrative install/walkthrough prose outside apps/site/ | the file:line and the pattern
```

## Derived pages (S9, S13)

The reference pages, the what's-new page and the tier-cost render are **build
outputs, never committed** (gitignored): the versioner emits them from the
repo's own catalogs before each Astro build (`src/lib/catalog.mjs`,
`src/lib/whats-new.mjs`, `src/lib/tier-cost.mjs`), so a catalog value on a
reference page cannot drift from its owner — a hand-edited restatement is
caught by `site-coverage`. The emitted files are:

| Derived page | Input catalog |
|---|---|
| `reference/skills.md` | `.claude-plugin/plugin.json` `skills` array + each `SKILL.md` frontmatter |
| `reference/packages.md` | `packages/*/package.json` (name, version, description) |
| `reference/tier-cost.md` | the `tier-cost@2` grammar block in `docs/workflow/TIER_COST.md` |
| `whats-new.md` | `.changeset/*.md` corpus |

## What's-new bell (S9, AC10)

`src/components/WhatsNewBell.astro` is a vanilla island in the header. It reads
only its own `localStorage` key (`aw:whats-new:last-visit`), compares it to the
build-time corpus fingerprint (`corpusStamp`, from `src/lib/whats-new.mjs`), and
offers the what's-new page while unseen — no accounts, no server, no tracking,
no PII.
