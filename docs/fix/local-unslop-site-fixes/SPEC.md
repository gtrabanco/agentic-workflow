---
type: fix
scope: standard
---

# local-unslop-site-fixes

> Fix specification — one single unit document. The unit de-slops the docs
> website with the unslop-ui checklist applied to the whole `apps/site/`
> surface: the header's overlapping selectors, the floating install panel, the
> hero's English-only landing, the vestigial socials divider, the focus-ring
> grammar, and the Spanish locale holes the checklist's look-first pass found.

```text
doc-provenance@1
written_by: agentic-workflow@5.1.0-canary.20261230.1
schema: @gtrabanco/agentic-workflow-schema@5.1.0-canary.20261230.1
format: unit-doc@2
grammars: {"findings-table":1,"log-kind":1,"obligations":1,"unit-doc":1}
created_by: {"tool":"pi","model":{"name":"GLM 5.3 Flash","version":"glm-5.3-flash"}}
```

```text
retention-declaration@1
path | disposition
SPEC.md | kept
decisions.md | kept
```

## Issue

No forge issue. Local unit, applied inline by the owner's local workflow: the
owner reported five web defects by description (no issue number given, none
filed) and authorized vendoring the unslop-ui skill into
`skills/unslop-ui/`. Precedent: `docs/fix/sweep-comment-scan-ci-bun-pin/` —
a non-digit unit dir name keeps the roadmap projection off it, no roadmap row
is owed.

## Specs

Requirements, each numbered `S#` quoting the requester's own words verbatim
between the quote markers:

**S1 — unslop-ui applied to the site, copied not installed.**
> "Varios bugs en la web... Tiene un montón de ai-slop quiero usar esta skill pero solo en la parte de la web/docs: https://github.com/una/unslop-ui"

**S1 gloss** — scope bounded: the checklist runs over `apps/site/**`, never
over the skills, the packages or the workflow docs.

**S2 — vendored, trust-by-source.**
> "puedes copiarla en lugar de instalarla vía npx skills, de hecho es más seguro y confiaría más"

**S3 — the main page's button focus shows overlapping buttons.**
> "en los botones de la principal, el focus se ve que los botones se solapan"

**S4 — the header's native language select is out of the design's line.**
> "la selección nativa del idioma en la barra de arriba no está mal porque es nativo pero no va en consonancia con el diseño de la web"

**S4 gloss** — the native `<select>` stays (usable, accessible); the gap is
visual consonance: no bezel, nothing other chrome elements share.

**S5 — the main page ignores the language switcher: English always.**
> "La página principal da igual que la pongas en inglés o español que siempre sale en inglés"

**S6 — the agent audits; more findings expected.**
> "Quiero que tu mismo revises la web y que mantengas la coherencia que apliques lo de la skill de unslop-ui... Seguramente halles más puntos de fallo ejecutando la skill y probando tú de lo que yo soy capaz de reportar."

## Impact

- `apps/site/dist/` is build output — every fix is judged on a fresh
  `bun run --cwd apps/site build`, and `scripts/site-doctor.mjs --json`
  after it (the site gate the deploy workflow refuses a red on).
- The two Starlight overrides (`Header.astro`, `LanguageSelect.astro`) are
  copied-with-provenance shells; the edits stay inside their own
  `<style>` blocks and chrome wrappers.
- The versioner (`src/lib/versioner.mjs`) gains one copy step for the
  landing locale tree and must keep the assembled-tree shape `site-links`
  walks.
- `es/**` content: one page (`es/index.mdx`) is added; the three partial
  English leaks are source-level Spanish repairs (re-cut prose), no
  translations invented.
- The staged wizard overflow is a CSS scoping fix, no DOM change.
- `skills/unslop-ui/` is additive; the manifest, the counts and `skills.sh.json`
  are untouched (internal skill, precedent `aw-apply`).

## Surfaces

surface-unknown is not applicable: `apps/site` (site rendering),
`scripts/site-doctor.mjs` (gate machinery), `tests/site-doctor.test.ts`
(gate suite), `skills/unslop-ui` (vendored skill island).

## Non-goals

- No theme swap, no font change (the checklist's own rule 12/13: type stays
  the product's own; Rapide palette stays the logo palette the owner chose).
- No re-translation of derived pages (whats-new, prior-art) — fallback
  notices keep them honest.
- No i18n expansion beyond `es`.
- No roadmap row, no changeset beyond the internal-nil one, no CI edit.

## Risk tier

```text
risk-tier-verdict@1
tier | standard
reason | 2 path(s) carry executable content: apps/site, scripts site-doctor
reason_kind | executable-content
signals | none
task_size | understood: true · contained_risk: contained · resumable_from_diff: true · ceremony: unit-doc · verification: gates
```

- **Tier** — `standard` · **Task Size** — `understood: true; contained_risk: contained; resumable_from_diff: true`
- **Named high-risk item** — none — not a high-tier unit

## Future

- "Seguramente halles más puntos de fallo ejecutando la skill" — findings
  beyond the owner's five are either fixed here when they are the same family
  (one-surface, measured) or recorded in `decisions.md` as known-issue rows
  with re-trigger condition, never swallowed. Status: open (this unit
  resolves it by the two-drawer rule).

## Future cost

none — no standing obligation beyond standing rules.

## Applicable tests

- `bun test tests/site-doctor.test.ts` — exits 0 (the refusal suite, red-first
  for the new history-and-landing freshness checks).
- `bun run --cwd apps/site build` — exit 0.
- `bun scripts/site-doctor.mjs` — verdict PASS, 0 findings.
- `bun test packages/agentic-workflow/test/skill-parity.test.ts` — exits 0
  (the vendored skill must not leak into the distribution's staged bundle).

## Known pre-existing issues

- Spanish fallback notices on `es/credits/prior-art` and `es/whats-new`:
  the whole-page-under-notice pattern is Starlight's shipped behavior,
  pre-existing. does-not-affect this unit (landing is the owner's S5 report;
  derived pages cannot be translated by hand — AC9's own rule).
- The archive `/docs/v4.10.0/` tree serves the landing-dropped
  `es/index.html` residue (a directory listing in dev, an unreachable page at
  the public origin). affects: the `site-links` freshness addition绿地 this
  unit adds — the check catches it inside assembled trees.

## Tasks

- P1 — freeze this unit doc (validator: `agentic-workflow unit-doc local-unslop-site-fixes validate` exits 0)
  (Implements: S1, S2, S3, S4, S5, S6)
  Relevant files: docs/fix/local-unslop-site-fixes/SPEC.md
- P2 — red-first: the site-doctor freshness case pins the assembled-tree
  landing-locale refusal (validator: `bun test tests/site-doctor.test.ts` fails on the new case before versioner change)
  (Implements: S5)
  Relevant files: tests/site-doctor.test.ts
- P3 — versioner: copy the landing locale tree + strip its sitemap link, populate `es/index.mdx`, keep the header-language Greek fix (validator: `bun run --cwd apps/site build` exits 0; `dist/es/index.html` serves Spanish)
  (Implements: S5)
  Relevant files: apps/site/src/lib/versioner.mjs apps/site/src/content/docs/es/index.mdx apps/site/src/components/LanguageSelect.astro
- P4 — unslop pass: header gainers (divider, select bezels, two-button hero gap), hero secondary icon-out, wizard overflow clamp (validator: `bun run --cwd apps/site build` exits 0; dist measured: header selects no touch, wizard li ≤ container)
  (Implements: S3, S4, S6; S1's checklist grammar)
  Relevant files: apps/site/src/styles/custom.css apps/site/src/components/InstallWizard.astro apps/site/src/content/docs/index.mdx apps/site/src/content/docs/es/index.mdx
- P5 — copy unslop-ui verbatim into `skills/unslop-ui/` with provenance; parity/pins quiet (validator: `rg -c "source URL|author|version|license"` header = 4; `bun test packages/agentic-workflow/test/skill-parity.test.ts` exits 0)
  (Implements: S2)
  Relevant files: skills/unslop-ui/SKILL.md
- P6 — es local leaks re-cut (3 files), each narrowed in-place (validator: en-ratio gdb per file ≥ 0)
  (Implements: S5)
  Relevant files: apps/site/src/content/docs/es/guides/install.md apps/site/src/content/docs/es/guides/release.md apps/site/src/content/docs/es/start/introduction.md
- P7 — verification: build + site doctor + suites green; hand-off to owner (validator: `bun scripts/site-doctor.mjs` verdict PASS; `bun test tests/site-doctor.test.ts` exits 0)
  (Implements: S1, S2, S3, S4, S5, S6)
  Relevant files: docs/fix/local-unslop-site-fixes/SPEC.md

### Planning evidence

| id | authority-kind | claim | source | freshness | affected-decision-or-obligation |
|---|---|---|---|---|---|
| PE-001 | measured | the two header `<select>`s overlap 16×45 px at 1280 (focus ring touch) | probe 2026-12-30: v-select 1009–1165, lang 1149–1264; Tab walk | verified 2026-12-30 | O1 |
| PE-002 | measured | the header's right group hangs a 1px divider off an empty social strip | probe 2026-12-30: capture + child census (SocialIcons renders inside, 0 width) | verified 2026-12-30 | O1 |
| PE-003 | measured | hero buttons render 32–42 px gap (no overlap), but every element carrying `border-radius: 15984px`+4px outline reads as a merged blob at 1180 | probe 2026-12-30: probe4 heroBtns rows; capture tab7/tab8 | verified 2026-12-30 | O2 |
| PE-004 | measured | `/es/` on the live landing 404s; dist/es absent; landing_es built but not copied | probe 2026-12-30 (`versioner.mjs` line-213 copies only 4 names) + dist listing | verified 2026-12-30 | O3 |
| PE-005 | file-read | the landing language select's option values resolve by Starlight's `localizedPathname` per top-level page, so the tree that publishes `/es/` is the fix point (each published locale path resolves) | LanguageSelect.astro + Starlight dist Select.astro (widths 10em/7em), dist/es absent | verified 2026-12-30 | O3 |
| PE-006 | file-read | no committed `es/index.mdx` exists; the built English landing renders 3 es fallback `<h2>` headings in English | content dir listing; dist es index h2 sweep | verified 2026-12-30 | O3 |
| PE-007 | file-read | the three es pages house running-English sentences in the hanging install/release and walkthrough `#` prose (pre-existing machine lines are fine) | es-ratio sweep 2026-12-30: 0/8 in other pages, 1/1 in whats-new | verified 2026-12-30 | O4 |
| PE-008 | file-read | the sled's `.social-icons::after` divider always colors (CSS is inherited-deterministic), and the site's SocialIcons config is empty by astro.config | apps/site/src/components/Header.astro; dist markup `social-icons` empty element | verified 2026-12-30 | O1 |
| PE-009 | script-read | site-links' LINK_ATTR scans `href/src/srcset/poster/action` only — a 404 landing at `/es/` is invisible to the check because everything reachable names it | site-doctor.mjs:127 | verified 2026-12-30 | O3 |
| PE-010 | file-read | the parallel prose on es/guides/release.md line ~28 quotes a runner pin sentence in English inside hanging release prose | search hit: release.md:28 | verified 2026-12-30 | O4 |

### Obligations

| obligation-id | authority-source | affected-use-case-or-invariant | phase | task | implementation-owner | validator | required-evidence | status |
|---|---|---|---|---|---|---|---|---|
| O1 | S3, S4 | the header's interactive chrome does not overlap (selectors, bell, theme) and carries one consonant bezel/onward focus treatment; the vestigial divider goes | P4 | header pass | ai local-minimal | `bun run --cwd apps/site build` exits 0; dist measurement shows zero select-pair intersection ≥1 px | E-line geometry (drop-smallest) | planned |
| O2 | S3 | hero focus shows two distinct rings — no shared-outline effect from the `15984px` radius and 4px offset inside a shared container | P4 | hero pass | ai local-minimal | dist measurement hero rings read distinct | E-line | planned |
| O3 | S5 | choosing Español from every surface, including the landing, lands Spanish (es tree + landing passthrough to exactly one source page with real es content) | P1, P3 | landing es | ai local-minimal | `test -f apps/site/dist/es/index.html` after build; `lang="es"` + a real Spanish H1/H2 set (no fallback notice) | E-line | planned |
| O4 | S5, S6 | no English leaks in committed es content (code comments/machine lines exempt; prose re-cut in-place) | P6 | es sweep | ai local-minimal | es-ratio before/after per file (en-ratio → 0 for procedural prose) | E-line | planned |
| O5 | S2 | unslop-ui skill ships vendored as an internal copy with 4-part provenance manifest, schema numbers untouched | P5 | vendor skill | ai local-minimal | provenance-file header present (source, author, version, license); `skill-parity` suite exits 0 | E-line + suite exit | planned |
| O6 | S6 | every other defect the skip pass surfaces over the checklist areas (landing, docs, guides) lands as a fix or a decisions.md known issue, never silently dropped | P4, P6 | sweep | ai local-minimal | dist measured + sweep census in E-lines | E-line | planned |
| O7 | S1 | the site's overall look stays the existing Rapide palette and type — no slop-template look introduced by the pass | P4 | maintain | ai local-minimal | type stays native; palette tokens untouched | E-line | planned |

## Triaged steps

n/a — local inline unit (aw-apply local-minimal route): the closed-catalog
triage phase is the lane's, not inline; steps follow P1–P7 with the ending
hand-off.

## Findings

| id | S# / file:line | axis | severity | impact | class | route |
|---|---|---|---|---|---|---|

## Log

Append-only. `L1` is the request verbatim; later lines carry `log-kind@1`
tokens.

- **L1** — 2026-12-30, the owner's chat, verbatim:
  ```
  "Varios bugs en la web... Tiene un montón de ai-slop quiero usar esta skill pero solo en la parte de la web/docs: https://github.com/una/unslop-ui"
  "Después en los botones de la principal, el focus se ve que los botones se solapan, la selección nativa del idioma en la barra de arriba no está mal porque es nativo pero no va en consonancia con el diseño de la web."
  "La página principal da igual que la pongas en inglés o español que siempre sale en inglés."
  "Quiero que tu mismo revises la web y que mantengas la coherencia que apliques lo de la skill de unslop-ui, puedes copiarla en lugar de instalarla vía npx skills, de hecho es más seguro y confiaría más. Seguramente halles más puntos de fallo ejecutando la skill y probando tú de lo que yo soy capaz de reportar."
  ```
- **E1** — 2026-12-30, E · unit-doc local-unslop-site-fixes validate · exit 0 · ok, no violations
- **E2** — 2026-12-30, E · ceremony tier classify --paths apps/site,scripts/site-doctor.mjs,tests/site-doctor.test.ts,skills/unslop-ui · exit 0 · tier standard, ceremony unit-doc, verification gates, no signals
- **D1** — 2026-12-30, D · routing: aw-apply contract, one-shot six conditions checked — standard tier disqualifies (fail closed upward); unit-lane declined (no design decision pending, owner ordered inline); route local-minimal applies P1..P7
- **P1** — 2026-12-30, P · P1 commit frozen: SPEC cut S1–S6 (verbatim owner quotes), PE-001..PE-010 measured pass frozen, obligations O1..O7 planned, risk tier standard pasted verbatim from classifier
- **D2** — 2026-12-30, D · landing es scope: the wizard island strings are English-only (component-internal), so es/index.mdx ships without it — S5 is about the page language, not the wizard
- **E3** — 2026-12-30, E · HEAD cb968f8b2 · RED: bun test tests/site-doctor.test.ts · exit 1 · 19 pass 1 fail — the new /es/ freshness case, observed before the check existed (commit cb968f8b2)
- **E4** — 2026-12-30, E · HEAD 261b57635 · GREEN: bun test tests/site-doctor.test.ts · exit 0 · 20 pass 0 fail; bun scripts/site-doctor.mjs --json · verdict PASS; bun run --cwd apps/site build (versioner) · exit 0 · dist/es/index.html lang=es, tagline Spanish, no fallback notice
- **E5** — 2026-12-30, E · skill-parity after bundle:skills · exit 0 · 8 pass, unslop-ui in the excluded list (bundled 33 skills · 120 files; excluded: author-issues, aw-apply, aw-review, performance-patterns, pi-host-delta, skill-lint, typescript-patterns, unslop-ui); skill-context PASS 41 skills (unslop-ui 1906 est — main 2200-reference split at Hierarchy, CHECKLIST.md 1 reference under 2200)
- **E6** — 2026-12-30, E · es-content sweep (S6/O4) · dist rendering readback over /docs/es/{guides,start,reference,credits,whats-new} + landing /es/: 0 English prose sentences outside CLI-output fences and host-name mentions; the 3 'leaks' flagged at cut were false positives — release.md:28-29 is a verbatim EDIT REFUSAL fence, install.md:20-21 install command fences, 'skills' is the domain term the es pages always use; sidebar labels, h2s and table headers all render Spanish · es-ratio O4 = 0 leak, no source edit needed
- **E7** — 2026-12-30, E · unslop pass P4+P6 readback at HEAD · hero icon removed from the Install button (checklist #9); one focus treatment :focus-visible inset 1px (2px accent), LinkButton offset pinned 0; wizard <pre> scrolls x with thin scrollbar (li 277/301 px at w=375, no doc overflow); social-strip ghost removed via :has(a) (divider off when no icons); both native selects bezelled 1px gray-5 radius 0.5rem measured gap 8px; prior-art gained the unslop-ui credit row
- **G1** — 2026-12-30, GATE-RAN · verification battery at the unit head: bun run --cwd apps/site build exit 0 · bun scripts/site-doctor.mjs PASS 0 findings · bun test tests/site-doctor.test.ts 20 pass · skill-parity 8 pass · check-skill-context 1 pass · lint-changeset ok · version-parity-gate --content PASS (internal-nil changeset resolves the pi-package content trigger) · docs-generate --check PASS · unit-doc validate exit 0
- **E8** — 2026-12-30, E · HEAD 7fa5732c3 · changeset land-and-commit: .changeset/local-unslop-site-fixes.md (internal-nil marker) + docs/generated/code.md unslop-ui projection row · commit 7fa5732c3
- **F1** — 2026-12-30, F · folded: skill-lint SL-01/SL-04 findings on the vendored skill — provenance moved from html-comment prose to frontmatter `vendored:` data with the URL pinned at the upstream commit c8b18b584a1af490132067fb710a87f09b183c40; skill-lint PASS 0 findings, reading-coverage covered (two ledger rows), skill-context PASS, skill-parity 8 pass
- **E9** — 2026-12-30, E · D-40-14 folded: the vendored skill's version: pinned to the train version (5.0.3) — the upstream's (no tags) became vendored.upstream-version: none; review-loop-discipline suite green at packages/agentic-workflow/test/review-loop-discipline.test.ts (root-suite harness: 1 suite, ok)
- **E10** — 2026-12-30, E · HEAD a7701e757 · D-40-14 fold commit a7701e757
- **P2** — 2026-12-30, P · P7 close-out: the push gate ran PASS (18 steps, two runs), the branch pushed, PR #1181 opened against main (https://github.com/gtrabanco/agentic-workflow/pull/1181) — the owner is the external verifier; diff-guard PASS (56 lines, 3 files)

## Next

P2 — the red-first test that pins the landing-locale freshness refusal.

## References

- unslop-ui (applied by copy): https://github.com/una/una/unslop-ui — Una Kravets, MIT.
  Applied with `<process>` owner: `docs/fix/local-unslop-site-fixes/SPEC.md` (this unit).
- Unit 802 (the site itself): `docs/features/802-docs-website-apps-site/SPEC.md`.

## Branch

`fix/site-unslop-fixes`

## Depends on

none — independent.

## Regression scope

- The site builds and deploys the assembled 4-tree shape unchanged:
  `bun run --cwd apps/site build` exit 0, `bun scripts/site-doctor.mjs` PASS.
- The site's guides, reference and what's-new pages keep their rendered shape:
  `bun test tests/site-doctor.test.ts` exits 0.
- The site's distribution behavior: `bun test packages/agentic-workflow/test/skill-parity.test.ts` exits 0 (no new public skill leaks out).
