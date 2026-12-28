# Log — 802-docs-website-apps-site

## Leg 0 (bootstrap)

- 2026-12-28 — packet bootstrapped after the owner closed both open questions: **Q1 = relay legs** (ask 60513429, pi-web form) and **Q2 = frozen snapshots** for historical tags. Baton: `State: Active`, `Legs: none → 1`, `Phase: P2` (P1's planning carriers landed in commits 74ac205ac + 57ea83bf2 before the packet existed). Eight legs: P2, P3, P4, P5, P6 (five execution phases) + docs/release folds into the final legs per the unit doc's Tasks (P7 rides the final execution leg's close-out with the coherence review owning push + PR + receipt). Owner decisions binding every leg are in charter.md; the full receipts live in the unit doc's Log (E1–E7), never here.

## Leg 1 — P2 (scaffold apps/site)

- 2026-12-28 — P2 landed. `apps/site` is a bun workspace member (`apps/*` added to the root `workspaces`): Astro 7.5.3 + `@astrojs/starlight` 0.43.4, `starlight-theme-rapide` 0.7.0 with the logo palette in `src/styles/custom.css` (both colour modes), logo + favicon from `docs/assets/logo.svg`, en (root locale) + es with the fallback notice, docs-first splash landing with the `InstallWizard.astro` vanilla island, five journey guide pages, four reference diagrams (Mermaid fences compiled at build by `src/lib/rehype-diagrams.mjs` and a11y-labelled with `role="img"` + `aria-label`), credits/prior-art.
- Commits: `fe0939a71` (scaffold) · `0fd4e13e3` (pages) · `a36df82d1` (unit-log evidence E8–E12).
- Checks: `bun run --cwd apps/site build` exit 0 (27 pages, Pagefind index, sitemap); `tests/guide-split.test.ts` 17 pass; `tests/inviolable-rules.test.ts` 19 pass; `bun scripts/local-gate.ts --only docs-generated-projection,secret-scan,temp-hygiene --skip-network` PASS (docs-generate refreshed the 802 row + roadmap summary into the committed projection); `bun scripts/run-root-suite.ts` only pre-existing failures (`bench-aot`, `reading-coverage`, both reproduced at HEAD with the work stashed); `bun install --frozen-lockfile` clean. `unit-doc validate` ok, ac-hash unchanged.
- Environment finding (carried forward): the build's Mermaid step needs Playwright Chromium **and** its Linux system libraries (libnspr4/libnss3/X/GTK/fontconfig + a font). This run fetched them into a local prefix and pointed `LD_LIBRARY_PATH`/`FONTCONFIG_FILE` at it; `apps/site/README.md` documents the `bunx playwright install --with-deps` step for a fresh image. Not a tree defect, but a precondition any build leg (or CI) hits.
- Next: leg 2.
