# Planning obligations — 802-docs-website-apps-site

> One row per normative behaviour, compatibility invariant, affected use case,
> and required failure state. Shape owned by
> `skills/pre-execution-review/references/LEDGERS.md`. Before the unit ships,
> every row is `verified` (or an evidenced `n/a`).

| obligation-id | authority-source | affected-use-case-or-invariant | phase | task | implementation-owner | validator | required-evidence | status |
|---|---|---|---|---|---|---|---|---|
| O-1 | issue #785 § AC1 | site builds and deploys at agwo.party; canary, stable and ≥1 historical version reachable | P2, P3 | P2, P3 | apps/site + .github workflows | `bun run --cwd apps/site build` exits 0; public URL checked per push | build receipt + deploy check | planned |
| O-2 | issue § AC2 | AGENTS.md layout + ARCHITECTURE.md name `./apps/` separated from `./packages/` | P5 | P5 | AGENTS.md + docs/architecture | `rg -n "apps/" AGENTS.md docs/architecture/ARCHITECTURE.md` resolves both | rg receipt | planned |
| O-3 | issue § AC3 + tests/guide-split.test.ts:189 | doc-map rows for each site surface (one-hop ownership); the repo map stays at its pinned 7–9 rows | P2, P5 | P2, P5 | apps/site content config | map rows present; `bun test tests/guide-split.test.ts` untouched | config read | planned |
| O-4 | issue § AC4 | site checks run in the local gate under the same inventory — no skip rules, no parallel gate | P5 | P5 | scripts/site-doctor.mjs + scripts/local-gate.ts | `bun scripts/local-gate.ts` exits 0 with site steps registered | gate receipt | planned |
| O-5 | issue § AC5 + CLAUSE | README surfaces dev-facing only; no committed artifact duplicates the site's narration (IR6) | P5 | P5 | README.md, packages, .claude-plugin | rg-consensus CLAUSE sweep clean | sweep receipt | planned |
| O-6 | issue § AC6 + AC11 | llms.txt generated per consultable version, never hand-maintained | P3 | P3 | apps/site llms pipeline | llms.txt present in build output under `/docs/` and `/docs/next/` | build receipt | verified |
| O-7 | issue § AC7 | one guide page per declared journey (five), diagrams build-checked, no broken diagram references | P2 | P2 | apps/site guides + diagrams | build exits 0 with diagrams compiled; site-coverage resolves declared diagrams | build receipt | planned |
| O-8 | issue § AC8 | exactly two consultable versions; historical tags archive deep links only | P3 | P3 | apps/site versioned docs pipeline | selector emits exactly stable + canary; Q2's mode recorded | build receipt | verified |
| O-9 | issue § AC9 | reference pages build-derived from catalogs; a hand-edited restatement fails `site-coverage` | P4, P5 | P4, P5 | apps/site ref pages + site-doctor | suite case pins the refusal | suite output | in-progress — derived half landed P4 (E16: pages emitted from `plugin.json`/`SKILL.md`/`package.json` per ref, gitignored, each page cites its catalog); the `site-coverage` refusal case lands P5 |
| O-10 | issue § AC10 | what's-new + bell from the changeset corpus; bell localStorage-only, no server, no PII | P4 | P4 | apps/site what's-new + bell | build-input census + island code read | phase evidence | verified — E16/E17: what's-new rendered from `.changeset/` per ref; `WhatsNewBell.astro` reads only `localStorage` (`aw:whats-new:last-visit`) with a build-time corpus stamp — no server, no PII |
| O-11 | issue § AC12 | PR preview URL; `site-links`/`site-freshness` check diagram builds (Mermaid compiles or SVGs resolve) | P5 | P5 | .github workflows + site-doctor | workflow posts URL; site checks run the diagram build | workflow read | planned |
| O-12 | issue § AC13 | permanent narrative-prose containment outside `apps/site/` | P5 | P5 | scripts/site-doctor.mjs | synthetic narrative install prose fails the check | suite output | planned |
| O-13 | IR4 red-first ordering | the site-doctor suite lands in its own commit before the implementation | P5 | P5 | scripts/site-doctor.mjs.test.mjs | red commit then green commit observed | unit `## Log` E rows | planned |
| O-14 | IR9 English-only + S17 | committed non-site artifacts stay English; en+es is site rendering only | P2 | P2 | apps/site + all non-site sources | docs-language gate green; site i18n config read | gate output | planned |
| O-15 | IR13 no-secrets + charter dependency policy | deploy token via CI secret binding, never committed; exact dependency pins | P2, P5 | P2, P5 | apps/site package.json + .github | secret-scan green; pins exact | gate output | planned |
| O-16 | S17 fail-closed posture | a missing Spanish page falls back to English with a notice — never a broken route | P2 | P2 | apps/site i18n | fallback case observed in build | build receipt | planned |
