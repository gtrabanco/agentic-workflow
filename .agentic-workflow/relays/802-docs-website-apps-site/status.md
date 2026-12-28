# Baton — 802-docs-website-apps-site

State: Active
Legs: 1 → 2
Phase: P3
Location: branch `feat/785-docs-website-apps-site` @ `a36df82d1` (unpushed; planning carriers + P2 scaffold)
Progress: P1 carriers landed (SPEC ac-hash e3ec2f07…, tasks P1–P7, decisions, sources, both ledgers); **P2 landed** — `apps/site` is a bun workspace member (`apps/*` in root `workspaces`): Astro 7.5.3 + Starlight 0.43.4, `starlight-theme-rapide` 0.7.0 + logo palette (`src/styles/custom.css`, both modes), logo/favicon from `docs/assets/logo.svg`, en (root) + es with fallback notice, docs-first splash landing + `InstallWizard.astro` island, five journey guides, four reference diagrams (Mermaid compiled at build + `role="img"`/`aria-label`), credits/prior-art; `docs-generated` projection refreshed (roadmap row 802 + roadmap_summary)
Evidence: `docs/features/802-docs-website-apps-site/SPEC.md` `## Log` E8–E12 + P2 — rerun there, never from here. Build: `bun run --cwd apps/site build` exit 0 · 27 pages · Pagefind index · sitemap
Gaps: P3–P6 unexecuted (P3 versioned docs + llms.txt + migration notes; P4 derived pages + search; P5 gates + wiring + CLAUSE; P6 verification); P7 release settle at close; coherence review leg after the last phase.
Checks: `unit-doc 802-docs-website-apps-site validate` ok · ac-hash stable · `local-gate --only docs-generated-projection,secret-scan,temp-hygiene --skip-network` PASS · root suite: only pre-existing `bench-aot` + `reading-coverage` failures (reproduced at HEAD)
Environment preconditions (carry forward): the site build's Mermaid step needs Playwright Chromium + its Linux system libs (libnspr4/libnss3/X/GTK/fontconfig + a font). This leg fetched them into a local prefix and passed `LD_LIBRARY_PATH`/`FONTCONFIG_FILE`; `apps/site/README.md` documents `bunx playwright install --with-deps chromium chromium-headless-shell` for a fresh image. A build leg without them fails at the Mermaid step, not in the tree.
Review: pending
Blockers: none
