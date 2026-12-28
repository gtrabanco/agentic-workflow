# Log — 802-docs-website-apps-site

## Leg 0 (bootstrap)

- 2026-12-28 — packet bootstrapped after the owner closed both open questions: **Q1 = relay legs** (ask 60513429, pi-web form) and **Q2 = frozen snapshots** for historical tags. Baton: `State: Active`, `Legs: none → 1`, `Phase: P2` (P1's planning carriers landed in commits 74ac205ac + 57ea83bf2 before the packet existed). Eight legs: P2, P3, P4, P5, P6 (five execution phases) + docs/release folds into the final legs per the unit doc's Tasks (P7 rides the final execution leg's close-out with the coherence review owning push + PR + receipt). Owner decisions binding every leg are in charter.md; the full receipts live in the unit doc's Log (E1–E7), never here.

## Leg 1 — P2 (scaffold apps/site)

- 2026-12-28 — P2 landed. `apps/site` is a bun workspace member (`apps/*` added to the root `workspaces`): Astro 7.5.3 + `@astrojs/starlight` 0.43.4, `starlight-theme-rapide` 0.7.0 with the logo palette in `src/styles/custom.css` (both colour modes), logo + favicon from `docs/assets/logo.svg`, en (root locale) + es with the fallback notice, docs-first splash landing with the `InstallWizard.astro` vanilla island, five journey guide pages, four reference diagrams (Mermaid fences compiled at build by `src/lib/rehype-diagrams.mjs` and a11y-labelled with `role="img"` + `aria-label`), credits/prior-art.
- Commits: `fe0939a71` (scaffold) · `0fd4e13e3` (pages) · `a36df82d1` (unit-log evidence E8–E12).
- Checks: `bun run --cwd apps/site build` exit 0 (27 pages, Pagefind index, sitemap); `tests/guide-split.test.ts` 17 pass; `tests/inviolable-rules.test.ts` 19 pass; `bun scripts/local-gate.ts --only docs-generated-projection,secret-scan,temp-hygiene --skip-network` PASS (docs-generate refreshed the 802 row + roadmap summary into the committed projection); `bun scripts/run-root-suite.ts` only pre-existing failures (`bench-aot`, `reading-coverage`, both reproduced at HEAD with the work stashed); `bun install --frozen-lockfile` clean. `unit-doc validate` ok, ac-hash unchanged.
- Environment finding (carried forward): the build's Mermaid step needs Playwright Chromium **and** its Linux system libraries (libnspr4/libnss3/X/GTK/fontconfig + a font). This run fetched them into a local prefix and pointed `LD_LIBRARY_PATH`/`FONTCONFIG_FILE` at it; `apps/site/README.md` documents the `bunx playwright install --with-deps` step for a fresh image. Not a tree defect, but a precondition any build leg (or CI) hits.
- Next: leg 2.

## Leg 2 — P3 (versioned docs + generated outputs)

- 2026-12-28 — P3 landed. `apps/site` gained the versioned-docs pipeline: `versions.json` manifest (stable `v5.0.3`, canary `main`, archive `v5.0.0`), `src/lib/versions.mjs` as the one owner of the path grammar (`/docs/` stable, `/docs/next/` canary, `/docs/<tag>/` archive, `latest` alias), `src/lib/versioner.mjs` (one Astro build per version with its own `base`, then assembled `dist/`: landing at `/`, stable `/docs/`, canary `/docs/next/`, archive `/docs/v5.0.0/`, `_redirects` for the alias), `src/lib/llms.mjs` (`llms.txt` emitted per consultable version from that version's built pages), `src/lib/rehype-base-links.mjs` + `src/components/LanguageSelect.astro` (selector = exactly stable+canary, archive badge, locale switch keeps page+locale), migration-notes page rendered per version from `docs/workflow/MIGRATION.md` at that version's ref (gitignored build input). `astro.config.mjs` reads `SITE_BASE`/`SITE_VERSION`/`SITE_LANDING`; `package.json` `build` runs the versioner, `build:one` runs a single Astro build.
- Commits: `38dc6b565` (P3 code) · `168c8ec0a` (unit-log E13–E15 + P3 + obligations O-6/O-8 verified).
- Checks: `bun run --cwd apps/site build` exit 0 (landing + 29/html per tree, `llms.txt` both trees, zero unprefixed root-relative links); `unit-doc validate` ok + ac-hash unchanged; `local-gate --only docs-generated-projection,secret-scan,temp-hygiene` PASS and `--only unit-lineage,log-immutability,rigidity-review,dimension-regression` PASS.
- Environment note: the Mermaid build still needs the local Chromium libs prefix (`/tmp/chromium-libs`) — carried in status.md; rebuildable per `apps/site/README.md`.
- Next: leg 3.

## Leg 3 — P4 (derived pages + search)

- 2026-12-28 — P4 landed. `apps/site` gained the catalog-derived build inputs and the search pipeline:
  - `src/lib/catalog.mjs` — ref-aware catalog reads (`plugin.json` `skills` array, each skill's `SKILL.md` frontmatter, `packages/*/package.json`, `.changeset/`, `docs/workflow/TIER_COST.md`) and `emitDerivedPages`; reads a version's own ref (`git show`/`ls-tree`) or the working tree for canary.
  - `src/lib/whats-new.mjs` — the what's-new page from the changeset corpus (excerpted, per ref) + `corpusStamp` (build-time corpus fingerprint); `src/lib/tier-cost.mjs` — the `tier-cost@2` grammar render.
  - `src/components/WhatsNewBell.astro` + `Header.astro` — the bell island in the header, `localStorage` only (`aw:whats-new:last-visit`), `data-stamp` = corpus fingerprint per version.
  - `src/lib/search-index.mjs` — one Pagefind index at `dist/pagefind` over stable + canary only (archive excluded, staged without the tag dirs); `src/components/Search.astro` — Starlight Search override pointing `bundlePath` at `/pagefind/` and `baseUrl: '/'`.
  - Versioner emits the derived pages per version build, builds the root index last, then re-emits from the working tree; `.gitignore` covers the four derived build inputs.
  - Pinned exact: `pagefind@1.6.0`, `@pagefind/default-ui@1.6.0`.
- Commits: `fb70332b7` (P4 code) · `36e2b671d` (unit-log E16–E18 + P4 + obligations O-9/O-10).
- Checks: `bun run --cwd apps/site build` exit 0 (37 html/tree, root pagefind 74 pages = 36+36, archive 0); `unit-doc validate` ok + ac-hash unchanged; `local-gate --only docs-generated-projection,secret-scan,temp-hygiene` PASS; `local-gate --only unit-lineage,log-immutability,rigidity-review,dimension-regression` PASS; `bun test tests/guide-split.test.ts tests/inviolable-rules.test.ts` 36 pass; `bun install --frozen-lockfile` clean.
- Environment note: Mermaid build still needs the local Chromium libs prefix (`/tmp/chromium-libs`) — carried in status.md.
- Next: leg 4.
