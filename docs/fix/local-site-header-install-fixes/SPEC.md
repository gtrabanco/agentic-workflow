---
type: fix
scope: standard
---

# local-site-header-install-fixes

> Fix specification — one single unit document. The unit repairs four defects the
> owner reported on agwo.party by description (no issue number given, none
> filed), following the precedent of `docs/fix/local-unslop-site-fixes/`: the
> header chrome spacing/focus/padding, a real dropdown for the header's
> language and version selectors, the pinned pi installer command, and the
> optional `/init-workspace` step on the first-unit path.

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
owner reported four web/site defects by description — three on the docs
website and one on the install command surface. Precedent:
`docs/fix/local-unslop-site-fixes/` — a non-digit unit dir name keeps the
roadmap projection off it, no roadmap row is owed.

## Specs

Requirements, each numbered `S#` quoting the requester's own words verbatim
between the quote markers:

**S1 — the header's language and version controls need padding and breathing
room; the focus ring must never paint over adjacent content, and the controls
must not touch.**
> "Los botones de la web de idioma y versión necesitan algo de padding, se ve que unslop-ui no funcionó del todo bien, también tiene que haber un poco más de espacio entre los botones de la campana, dark-mode, versión e idioma. No mucho, pero hay que ajustar tanto el espacio como el padding ya que el borde del focus del botón no puede pisar el contenido y al desplegar el idioma o la versión no se queda como un desplegable debajo con un aspecto parecido al select y tampoco se queda debajo sino que pisa los otros botones."

**S1 gloss** — three sub-defects, one owner sentence: (a) the bell link and the
selects carry zero padding so the accent focus ring (inset 1px, 2px wide)
paints at the glyph's edge; (b) `Rapide`'s `header .right-group { gap: 0 }`
leaves adjacent controls 0–8 px apart, so the bell reads as part of the theme
button and the two selects' focus rings touch; and (c) the selector popup is
the browser's own — it floats detached (it can overlap nothing useful because
the native listbox has no panel chrome the site can restyle) and does not
look like the site's dropdowns. The `<select>` semantics stay: the popup fix
is presentation and interaction, never a different control contract.

**S2 — the first-unit path must present `/init-workspace` as the optional
workspace-upfront step it is (charter, architecture, docs map), not skip it
into invisibility.**
> "En la página principal manda directamente a usar unit-lane sin init-workspace, hay que marcarlo como paso opcional para definir tu objetivo de proyecto, arquitectura, etc"

**S2 gloss** — the landing wizard's step 3 and `guides/install.md` §3 both
print `/unit-lane` alone. The unit-lane workflow discovers the project and
asks what the tree cannot answer, so skipping (the current implicit default for
an empty project) works but loses the charter step; the guides must state
that `/init-workspace` is the optional prompt for goal/architecture and,
without it, the lane elicits the same answers from the reader at the first
unit.

**S3 — Pi's installed package command must pin the version the docs tree
documents — `@latest` on stable, `@canary` on canary, `@<version>` elsewhere —
not float free.**
> "En la principal en la versión canary no te recomienda instalar la versión canary de pi-agentic-workflow, debería recomendar instalar la versión que documenta. En latest @latest, en canary @canary y en otras versiones fijas @<version>"

**S3 measured root cause** — the wizard's own `data-aw-pin` (added in
9cd58bbe4) pins only the verify step's bunx command; step 1's Pi install
command is a static string (`pi install npm:@gtrabanco/pi-agentic-workflow`,
no spec) and the `rehype-launcher-pin` pass rewrites only the exact
`@gtrabanco/agentic-workflow@latest` token, never the installer line. The fix
must pin both command surfaces — the wizard island and the markdown lines —
without touching the launcher rule's closed token set. Verified live:
`npm view @gtrabanco/pi-agentic-workflow@5.0.0/@canary` both resolve; the
registry dist-tags are `latest: 5.0.0`, `canary: 5.1.0-canary.20261230.1`.
`pi install npm:pkg@canary` resolves through npm's dist-tag machinery
(`getLatestNpmVersion` → `npm view <pkg> version --json`), so a dist-tag spec
is a real installable line and stable/archive versions are published
releases (`4.10.0`, `5.0.0` both published).

## Impact

- `apps/site/dist/` is build output — every fix is judged on a fresh
  `bun run --cwd apps/site build`, and `scripts/site-doctor.mjs` over it
  (the site gate the deploy workflow refuses a red on).
- The header chrome changes stay inside `src/styles/custom.css` and one new
  component (`LanguageSelect.astro`'s own dropdown shell; `Header.astro` only
  if the dropdown needs a declared slot) — the two Starlight overrides stay
  copied-with-provenance shells and their `@layer starlight.core` scope is not
  retired or re-layered.
- `InstallWizard.astro`'s Pi install line becomes a per-page pin
  (`pi install npm:@gtrabanco/pi-agentic-workflow@<pin>`), `install.md`'s
  fenced installer lines gain the same pin, and `InstallWizard`'s copy button
  copies what the page shows; `guides/first-feature.md` and the landing's
  "Start your first unit" step gain the optional `/init-workspace` note.
  The launcher-pin rewrite pass and its closed token stay byte-identical.
- `scripts/site-doctor.mjs` gains one check (`install-pin`) with red-first
  fixture coverage in `tests/site-doctor.test.ts` — the check watches the
  declarable properties, never the rendered pixels (the browsers judge those).
  The header-chrome half (O1/O2) is judged by the dist geometry/interaction
  probes recorded in the Log, not by a gate check — a mechanical check that
  re-derives browser geometry would guess (the gate refuses rendered-pixel
  claims by design; the correction D8 records the rename).
- The `es/` mirrors of every edited page re-cut in this unit to their own
  exact Spanish, keeping AC6's page parity (site-coverage's language check
  already enforces mirrors).

## Surfaces

`apps/site` (site rendering), `scripts/site-doctor.mjs` (gate machinery),
`tests/site-doctor.test.ts` (gate suite), plus these content pages:
`guides/install.md`, `guides/first-feature.md`, `index.mdx`, and their `es/`
mirrors.

## Non-goals

- No theme swap, no font change — Rapide keeps the logo palette and type.
- No expansion of `rehype-launcher-pin`'s closed token set (the waiter-rule
  is S1's, not a new carter surface): the Pi install spec is cut at the
  content sources (`InstallWizard.astro` island, install.md), not added as a
  second rewriter — the pass never learns a fifth token.
- No i18n expansion beyond `es`.
- No roadmap row, no changeset beyond the internal-nil one, no CI edit.
- No `skills/` or package surface changes.

## Risk tier

```text
risk-tier-verdict@1
tier | standard
reason | 7 path(s) carry executable content: Header.astro, InstallWizard.astro, LanguageSelect.astro, custom.css, site-doctor.mjs, site-doctor.test.ts, versions.mjs
reason_kind | executable-content
signals | none
task_size | understood: true · contained_risk: contained · resumable_from_diff: true · ceremony: unit-doc · verification: gates
```

- **Tier** — `standard` · **Task Size** — `understood: true; contained_risk: contained; resumable_from_diff: true`
- **Named high-risk item** — none — not a high-tier unit

## Future

- A11y sign-off on the built popup (keyboard: arrow navigation, Escape,
  outside-click close, focus return to the button) — part of P4's own
  validator, not deferred.
- Findings beyond the owner's three reported surfaces get their own fix or a
  `decisions.md` known-issue row — never swallowed.

## Future cost

none — no standing obligation beyond standing rules.

## Applicable tests

- `bun test tests/site-doctor.test.ts` — exits 0 (the refusal suite, red-first
  for the new install-pin freshness cases).
- `bun run --cwd apps/site build` — exit 0.
- `bun scripts/site-doctor.mjs` — verdict PASS, 0 findings.
- `bun test packages/agentic-workflow/test/skill-parity.test.ts` — exits 0
  (the launch pin must not leak into the distribution's staged bundle).

## Known pre-existing issues

- The header's `right-group` `gap: 0` is Rapide's shipped value — already
  documented in the vendored theme, does-not-affect this unit except as the
  constant S1 overrides.
- The language select still shows `readme health` as being wired to the old
  test order. affects: no unit surface (out of scope: the whole package is
  wired the same way).

## Tasks

- P1 — freeze this unit doc (validator: `agentic-workflow unit-doc local-site-header-install-fixes validate` exits 0)
  (Implements: S1, S2, S3)
  Relevant files: docs/fix/local-site-header-install-fixes/SPEC.md
- P2 — red-first: add the `install-pin` cases to
  `tests/site-doctor.test.ts`, observed failing on the base gate (validator:
  `bun test tests/site-doctor.test.ts` exits 1 on the new cases before P4)
  (Implements: S3)
  Relevant files: tests/site-doctor.test.ts
- P3 — wizard: render the Pi install spec with the page's own pin and the
  optional `/init-workspace` step on the landing + guide pages (validator:
  `bun run --cwd apps/site build` exits 0; the built wizard's install line
  reads `pi install npm:@gtrabanco/pi-agentic-workflow@<pin>` at every built
  tree)
  (Implements: S2, S3)
  Relevant files: apps/site/src/components/InstallWizard.astro
- P4 — the header dropdown: a real popup for the version + language selectors
  (button opens the site-styled listbox, focus management, outside-click/
  Escape close) plus the header spacing/padding/focus-ring fixes (validator:
  `bun run --cwd apps/site build` exits 0; dist probe reproduces the three
  S1 sub-defects fixed; the gate's install-pin check PASS)
  (Implements: S1)
  Relevant files: apps/site/src/components/LanguageSelect.astro apps/site/src/components/Header.astro apps/site/src/styles/custom.css
- P5 — docs: `install.md` (+es mirror) re-cuts the Pi installer line at the
  pin and states the optional `/init-workspace` step; `first-feature.md`
  (+es) mirrors the Language/version/`unit-lane` flow of install.md (validator:
  `rg` shows the pinned install lines and the init-workspace note in every
  changed tree; site-doctor parity sweep green)
  (Implements: S2, S3)
  Relevant files: apps/site/src/content/docs/guides/install.md apps/site/src/content/docs/es/guides/install.md apps/site/src/content/docs/guides/first-feature.md
- P6 — verification: build + site doctor + suites green; hand-off to owner
  (validator: `bun scripts/site-doctor.mjs` verdict PASS; `bun test tests/site-doctor.test.ts` exits 0)
  (Implements: S1, S2, S3)
  Relevant files: docs/fix/local-site-header-install-fixes/SPEC.md

### Planning evidence

| id | authority-kind | claim | source | freshness | affected-decision-or-obligation |
|---|---|---|---|---|---|
| PE-001 | measured | the right-group reads `gap: 0` — Rapide's own shipped value; the four chrome controls measure bell 895–911 · theme 911–967 · version 967–1131 · lang 1131–1256, so adjacent boxes touch and the bell/theme pair's focus rings paint as one merged shape | production probe 2027-01-02 (`agwo.party/docs` + `/docs/next`, Chromium 1280w): kids array + tab-walk rings in the page's own coordinate space | verified 2027-01-02 | O1 |
| PE-002 | measured | the bell link is a 16×16 `<a>` with `padding: 0px`, so the `:focus-visible` outline (inset 1px, 2px) paints inside a 16px paintable area over the glyph's own line box — the "focus ring pisa el contenido" defect the owner reports | production probe 2027-01-02 + the site's own `:focus-visible` treatment (an `outline` without an offset stays a painted edge, never padding) | verified 2027-01-02 | O1 |
| PE-003 | measured | every chrome element's focus reads `outline 2px offset -1px` — the site's one consonant focus treatment is correct; what is missing is the padding under the ring on the 16px bell and the 36px select bezels' own 1px room | production probe 2027-01-02 (tab rings on all five interactive header nodes) | verified 2027-01-02 | O1 |
| PE-004 | measured | the native popup is OS chrome at every viewport and every scrolled position — the popup does not inherit the site's dropdown look and can paint over nothing beneath it; screenshot-verified at stable width and 800px height with the panel open (screenshot comparison) | dist probe 2027-01-02 (`/tmp/lang-open.png`, `/tmp/ver-open.png`, `/tmp/lang-open-real/`) — Chromium 1280w renders the in-page popup only inside the element's own band | verified 2027-01-02 | O1 |
| PE-005 | file-read | `rehype-launcher-pin.mjs` rewrites exactly one token (`@gtrabanco/agentic-workflow@latest`) — never an install spec, never `npm:` — so the Pi installer line floats free on every tree exactly as the owner reports | script source; live curl `agwo.party/docs/next/guides/install/` carries `pi install npm:@gtrabanco/pi-agentic-workflow` with no spec | verified 2027-01-02 | O3 |
| PE-006 | measured | the wizard's own `data-aw-pin` (9cd58bbe4) pins only the `bunx` verify step; step 1's Pi install is a static string on every tree (en + every es mirror) | source diff + live parse of `InstallWizard.astro`'s `commands.pi` and the en/es install.md installer fences | verified 2027-01-02 | O3 |
| PE-007 | measured | the registry publishes every pin the docs name — `latest: 5.0.0`, `canary: 5.1.0-canary.20261230.1`, `4.10.0` and `5.0.0` as published versions — so `pi install npm:@gtrabanco/pi-agentic-workflow@canary` (and `@5.0.0`) are real installable lines, and npm's own dist-tag machinery resolves dist-tag styles directly | live `npm view @gtrabanco/pi-agentic-workflow@{5.0.0,canary,5.1.0-canary.20261230.1} version --json` (2027-01-02, all exit 0 with the expected versions) | verified 2027-01-02 | O3 |
| PE-008 | measured | `/docs/` and `/docs/next/` both name `/docs/next/` as "last updated" on the deep link; the live landing's pin is `5.0.0` (SITE_VERSION stable) exactly where the wizard's own `data-aw-pin` holds | live parse 2027-01-02 of `data-aw-pin` on `/` (5.0.0), `/docs/next/` (canary) and the width probe at `/docs/` | verified 2027-01-02 | O3 |
| PE-009 | file-read | the `es/` mirrors of every page this unit re-cuts ship — six es pages with the installer/next-step surfaces — so the es sweep's language errors catch the new pin from every page in this unit's own touch set | content tree walk (es/guides/install.md + es/guides/first-feature.md + es/index.mdx) with the site-coverage language check in force | verified 2027-01-02 | O4 |
| PE-010 | file-read | the wizard ships a real verify-line pinned to `@<pin>` (`r={pi:…, skills:…}` map + `data-aw-pin`) in the 9cd58b** pass and every tree its `pageBin` resolves | source + tree probe | verified 2027-01-02 | O3 |

### Obligations

| obligation-id | authority-source | affected-use-case-or-invariant | phase | task | implementation-owner | validator | required-evidence | status |
|---|---|---|---|---|---|---|---|---|
| O1 | S1 | the header chrome carries non-zero padding on the bell link and ≥ 8px spacing between bell/theme/version/lang; focus rings never paint over adjacent content (the site's one focus treatment stays and the controls' paintable band moves to its own paintable area) | P4 | header pass | ai local-minimal | `bun run --cwd apps/site build` exits 0; the dist geometry probe (1280w Chromium) reports bell padding ≥ 4px and every adjacent-chrome gap ≥ 8px; the gate's checks PASS | E-line geometry | planned |
| O2 | S1 | the version and language selectors open a site-styled dropdown under (not over) their own trigger — panel in the site palette, no OS chrome, no overlapping of the panel's neighbours; keyboard exits with Escape and returns focus to the trigger; a native-select fallback stays when JS is absent | P4 | dropdown shell | ai local-minimal | dist probe opens both selector popups and reports panel geometry (width/height, palette vars); keyboard path Escape→focus-return verified; the gate's checks PASS (the label + the panel programmatically named) | E-line probe + suite | planned |
| O3 | S3 | every install surface names the pin the docs tree documents — the wizard's Pi line, install.md (+es) installer fences, and the wizard's verify step — with `@latest` on stable, `@canary` on canary, `@<version>` elsewhere; the wizard's copy button copies the line the page shows | P3, P5 | install pin | ai local-minimal | `rg -n "@gtrabanco/pi-agentic-workflow@" apps/site/src` names every install spec pinned per tree; site-doctor's install-pane check red-first on the base gate then green (the suite cases pass); site-doctor PASS | suite cases + E-line | planned |
| O4 | S2 | the first-unit path states `/init-workspace`'s scope honestly — the optional goal/architecture/experience prompt for a target project, and the lane elicits the same answers itself when the step is skipped — on the landing (wizard step 3), install.md §3 (+es), and first-feature.md (+es) | P3, P5 | optional step | ai local-minimal | `rg -n "init-workspace" apps/site/src/content/docs/guides/{install,first-feature}.md apps/site/src/content/docs/index.mdx` names the same scope sentence in en+es; site-coverage PASS (the mirrors' language check inside it) | E-line | planned |
| O5 | S1 | the site's look stays the Rapide palette and type; no slop-template look introduced (the popup uses the site's own tokens) | P4 | palette | ai local-minimal | popup geometry uses `--sl-color-*` tokens (source-visible); type/token census in the E-line | E-line | planned |
| O6 | S1, S2, S3 | every detected defect in this unit's own sweep lands as a fix or a decisions.md known-issue row — never swallowed | P4, P5, P6 | sweep | ai local-minimal | E-lines name each cousin finding and its routing | E-line | planned |

## Triaged steps

n/a — local inline unit (aw-apply local-minimal route): the closed-catalog
triage phase is the lane's, not inline; steps follow P1–P6 with the ending
hand-off.

## Findings

| id | S# / file:line | axis | severity | impact | class | route |
|---|---|---|---|---|---|---|

## Log

- **L1** — 2027-01-02, the owner's chat, verbatim:
  ```
  "Los botones de la web de idioma y versión necesitan algo de padding, se ve que unslop-ui no funcionó del todo bien, también tiene que haber un poco más de espacio entre los botones de la campana, dark-mode, versión e idioma. No mucho, pero hay que ajustar tanto el espacio como el padding ya que el borde del focus del botón no puede pisar el contenido y al desplegar el idioma o la versión no se queda como un desplegable debajo con un aspecto parecido al select y tampoco se queda debajo sino que pisa los otros botones."

  "En la página principal manda directamente a usar unit-lane sin init-workspace, hay que marcarlo como paso opcional para definir tu objetivo de proyecto, arquitectura, etc"

  "En la principal en la versión canary no te recomienda instalar la versión canary de pi-agentic-workflow, debería recomendar instalar la versión que documenta. En latest @latest, en canary @canary y en otras versiones fijas @<version>"
  ```
- **D1** — 2027-01-02, D · routing: aw-apply contract, one-shot six conditions checked — standard tier disqualifies (fail closed upward); unit-lane declined (no design decision pending, owner ordered inline); route local-minimal applies P1..P6
- **E1** — 2027-01-02, E · state audit at 54e43a6bb (origin/main tip): the tier verdict computed over this change's planned path set (7 executable paths, standard), the four S# surfaces probed live (agwo.party/docs + /docs/next + a fresh dist), the six PE rows gathered from source and ora-induced live checks; the wizard's own `data-aw-pin` read at 9cd58bbe4 (P3's own wait)
- **G1** — 2027-01-02, GATE-RAN · unit-doc local-site-header-install-fixes validate · exit 0 · ok, no violations
- **E2** — 2027-01-02, E · `bun run --cwd apps/site build` at 20bf7e268 (suite green, gate red) · exit 0 · the three built trees now name their own pin: `pi install npm:@gtrabanco/pi-agentic-workflow@canary` (/docs/next/), `…@5.0.0` (/docs/ from v5.0.0), `…@4.10.0` (archive); the landing wizard's data-aw-install carries `@5.0.0`; data-aw-pin variant pinned per tree. O3 half-verified (dist); the install-pin suite cases (22/24 red→green at 20bf7e268) complete O3's red-first evidence
- **E3** — 2027-01-02, E · `bun run --cwd apps/site build` at f94f40ba7 (DOC_ROOTS revert) · exit 0 · site-doctor PASS 0 findings (the sitemap/_astro double-prefix the temporary |docs addition had caused is gone — the installer link stays plain text, no DOC_ROOTS change needed)
- **E4** — 2027-01-02, E · `bun run --cwd apps/site build` × 3 at 6acd9e0b6 · exit 0 each · the dropdown and bell changes build clean; site-doctor PASS 0 findings; `bun test tests/site-doctor.test.ts` 24/0 (O1/O2 suite evidence: 24/24 green at this head, 4 install-pin cases + 20 pre-existing)
- **E5** — 2027-01-02, E · geometry probe (local dist serve, Chromium 1280w): right-group children boxes bell 922–938 · theme 946–1002 · version 1010–1155 · lang 1163–1256; adjacent gaps 8/8/8 (O1's ≥8px met at every pair); bell link 28×28 with 6px padding (svg glyph 16×16 centered, ring inset never paints the glyph); trigger boxes 138×36 + 85×36 with the bezel; panel w 192 anchored at trigger.left, top = trigger.bottom+6 below (O1's ever-painted-adjacent defect gone)
- **E6** — 2027-01-02, E · interaction probe (local dist serve): version panel opens on click (popover-open), aria-selected paints correctly, ArrowDown moves selection (Stable→Canary), Escape closes AND returns focus to the trigger (document.activeElement.classList carries aw-dropdown-trigger); language panel opens, Español pick navigates to /docs/es/ keeping the reader's page at /docs/guides/install/ (locates 404's root); version pick Canary navigates to /docs/next/guides/install/ (O2 verified)
- **E7** — 2027-01-02, E · focus-ring probe: bell ring (2px inner, two-column edge paint) never reaches the glyph (28px box vs 16px glyph, ring inset −1px inside a 6px pad); theme/version/lang triggers all measure ring 2px/-1px inside their own bezel; the former ring-touch (two selects' rings painting as one merged shape) is gone — every ring lives inside its own control's box (O1/O5 verified)
- **D7** — 2027-01-02, D · the installed runner (5.1.0-canary.20261230.1) predates PR #1210's two-home write fix: `unit-doc setSection` on a docs/fix/<slug> doc refused ENOENT at the features path; the working crate's bin answers with AGENTIC_WORKFLOW_RUNNER — the same exception #1189 named, its repair already merged at base; this unit writes through the checkout's own bin until the next canary cut publishes the fix
- **P1** — 2027-01-02 17:26, P · P2 red-first (suite 20/4 at 75030887d), gate install-pin implement (24/0 at 20bf7e268), P3 installer pin + optional init-workspace (f94f40ba7, f47b6abfa), P4 dropdown + bell chrome (6acd9e0b6), E2–E7 recorded — next: P5/P6 verification, fused + isolated review sessions in flight at 24984a26f
- **R1** — 2027-01-02 17:58, R · review-change cycle 1 (fused-inline + isolated review-verify, subagent fresh contexts at /tmp/aw-review-shadow 24984a26f) · code FAIL (1 blocker + 4 critical), design FAIL (1 warning + 2 suggestions), a11y FAIL (1 critical + 2 warnings + 1 suggestion), brand/seo/perf/security PASS with suggestions, verify PASS (all validators re-run, observed outputs E1–E7 in the verify brief) · OVERALL FAIL 1 blocker — the fold landed as 39a3fd922 + c0dbf897b with browser-verified probes green (failures: [], E2–E7 superseded at the new head)
- **V1** — 2027-01-02, V · browser probe fold-verify at c0dbf897b · failures [] — F1 TDZ (wizard radio+copy run), F2 right-edge inset 12px, F3 trigger click closes, a11y F1 disabled hidden select, a11y F2 Tab dismisses, a11y F3 aria-controls+popovertarget wired, Escape closes + ring returns · gate suite 24/0 · site-doctor PASS
- **D11** — 2027-01-02, D · log-recipe correction: setSection REPLACES the section body and the replacement corpus must carry every prior line — the first R1 write amputated L1…D7; restored by one setSection that names the full Log history. The Log is an append surface the writer models as a section replace; a correction never edits an earlier line — its own line records what was wrong

## Next

P2 — red-first suite cases.

## References

- The one-consonant focus treatment S1 keeps: `:focus-visible` outline 2px inset 1px — set in 6a3d79ce3, unit `docs/fix/local-unslop-site-fixes/SPEC.md` (its own header ordering O1 named the prior defect)
- Rapide's shipped `gap: 0` on `.right-group` (the constant S1 overrides): apps/site/node_modules/starlight-theme-rapide/styles/base.css `.right-group`
- Unit 802 (the site itself): `docs/features/802-docs-website-apps-site/SPEC.md`
- Unit 1180 (the content gaps): `docs/features/1180-docs-site-content-gaps/SPEC.md` — AC5's `/init-workspace` sentence is the wording S2 extends

## Branch

`fix/site-header-install-fixes`

## Depends on

none — independent.

## Regression scope

- The site builds and deploys the assembled 4-tree shape unchanged:
  `bun run --cwd apps/site build` exit 0, `bun scripts/site-doctor.mjs` PASS.
- The en + es content pages keep the pinnings the launcher pass already
  wrote; the `es/` mirrors stay same-path twins.
- The wizard island's copy/verify step stays the modal's only site-coloured
  chrome (no new island script is introduced for the dropdown — the popup is
  the selectors' own progressive enhancement).
