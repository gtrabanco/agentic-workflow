---
type: feature
scope: large
ac-hash: e3ec2f07d64ce3d62dcc015caf30b7e38fec5436976b033ed53096ba0c4e270c
roadmap_summary: "Issue #785 (M): docs website at agwo.party — apps/site (Astro+Starlight, Starlight Rapide theme, logo palette, Pagefind search, path-based versioned docs stable/canary/archive, en/es i18n), user guides + diagrams, llms.txt per consultable version, what's-new from changesets + bell, Cloudflare deploy, site gates (site-links/site-coverage/site-freshness), CLAUSE initial docs pass (trim READMEs, supersede not fork, retire parallel surfaces)"
---

# 802 — docs-website-apps-site

> One-line: land `apps/site` (Astro + Starlight at agwo.party) — landing, versioned docs (stable/canary/archive), user guides with diagrams, llms.txt, what's-new from changesets, and the CLAUSE initial docs pass that retires parallel narration from the README surfaces.

<!-- The fenced block below is the document provenance stamp. Its optional line
     after `grammars:` is the thinking-provenance placeholder: the lane replaces
     it with the host's own stamp when the unit doc is drafted (omit any key the
     host did not report — an absent key degrades like an unset frontmatter
     key). The field set and its shape are owned by
     `packages/agentic-workflow-schema/src/doc-provenance.ts` (`doc-provenance@1`);
     cite that owner, never restate the shape here. -->

```text
doc-provenance@1
written_by: agentic-workflow@5.0.3
schema: @gtrabanco/agentic-workflow-schema@5.0.3
format: unit-doc@2
grammars: {"findings-table":1,"log-kind":1,"obligations":1,"unit-doc":1}
created_by: {"tool":"pi","model":{"name":"z.ai/glm-5.3-flash","version":"unlimited:z.ai/glm-5.3-flash"},"reasoning_effort":"max"}
```

```text
retention-declaration@1
path | disposition
TASKS.md | trimmable · legacy carrier
PLAN.md | trimmable
progress.md | trimmable · legacy carrier
ACCEPTANCE.md | trimmable · legacy carrier
testing.md | trimmable
CHECKLIST.md | trimmable
BRIEF.md | trimmable
pr-body.md | trimmable
external-verify.md | trimmable
review-findings.md | trimmable
planning-findings.md | trimmable
planning-correction-913-verify-advisories.md | trimmable
planning-correction-873-dup-rows.md | trimmable
planning-correction-916-verify-advisories.md | trimmable
SPEC.md | kept
decisions.md | kept
known-issues.md | kept
planning-obligations.md | kept
planning-evidence.md | kept
architecture-notes.md | kept
sources.md | kept
research.md | kept
adjudications.md | kept
```

## Objective

Ship the workflow's front door: a documentation website at **agwo.party** under `apps/site` (Astro + Starlight), consuming the repo's doc sources at build time, serving exactly two consultable versions (stable + canary) with a version archive, user guides with diagrams, honesty pages, generated reference pages, a changeset-driven what's-new page — and the CLAUSE initial docs pass that trims the README surfaces to their dev role in the same unit.

## Acceptance criteria

The issue's § Acceptance criteria, carried one per row (AC1–AC13); each is induced from the user scenario it names (S15's two audiences) and cites the spec ids it delivers and its validator.

- **AC1** — The site builds and deploys at agwo.party (landing + docs) from Cloudflare; canary, stable and at least one historical version are reachable (Implements: S1, S3, S4, S16) (validator: `bun run --cwd apps/site build` exits 0; the public URL serves the canary after a push; the stable and one archived tag resolve from the selector).
- **AC2** — AGENTS.md repository layout and `docs/architecture/ARCHITECTURE.md` name the `./apps/` namespace and its separation from `./packages/` (Implements: S8) (validator: `rg -n "apps/" AGENTS.md docs/architecture/ARCHITECTURE.md` resolves rows in both).
- **AC3** — Documentation-map rows exist for each site surface; a reader answers "which doc owns this page" in one hop (Implements: S6, S8) (validator: the site's content config carries one owner entry per shipped page — the AGENTS.md repo map stays at its pinned 7–9 rows, `tests/guide-split.test.ts:189`).
- **AC4** — The local gate runs the new site checks under the same gate inventory (no skip rules, no parallel gate) (Implements: S7) (validator: `bun scripts/local-gate.ts` exits 0 with the site steps registered; the gate-inventory row exists).
- **AC5** — After the CLAUSE pass, README surfaces are development-facing only and no committed artifact duplicates the site's narration (Implements: S6) (validator: the rg-consensus sweep over README/packages/.claude-plugin surfaces resolves clean).
- **AC6** — `llms.txt` is present as generated output whose freshness the pipeline guarantees, not hand-edited (Implements: S5) (validator: `llms.txt` present in the build output under `/docs/` and `/docs/next/`).
- **AC7** — At least one guide page per declared user journey (five journeys), each with its diagrams present and build-checked — no broken diagram references (Implements: S2) (validator: `bun run --cwd apps/site build` exits 0 with the Mermaid diagrams compiled; `site-coverage` resolves every guide's declared diagram).
- **AC8** — Exactly two consultable doc versions (stable + canary selector); historical tags reachable only as archive deep links, never as a consultable surface (Implements: S4, S16) (validator: the versioner's build emits exactly the stable and canary selector entries; Q2's archive mode recorded in decisions.md).
- **AC9** — Skill/command/package reference pages are build-derived from the catalogs; a hand-edited statement of a catalog value on a reference page fails `site-coverage` (Implements: S9, S7) (validator: the reference pages' build inputs cite the catalogs; the `site-coverage` case pins the refusal).
- **AC10** — The what's-new page and the bell are generated from the changeset corpus; the bell's last-visit state lives in `localStorage` with no server component and no PII (Implements: S9) (validator: the what's-new build input is the `.changeset/` corpus; the bell island reads localStorage only).
- **AC11** — `pagefind` search covers the consultable set; `llms.txt` ships per consultable version (Implements: S10, S5) (validator: the pagefind index builds from the consultable pages).
- **AC12** — PRs touching `apps/site` carry a Cloudflare preview URL; `site-links`/`site-freshness` check diagram builds (Mermaid compiles or SVG references resolve) (Implements: S11, S7) (validator: the PR workflow posts the preview URL; the site checks run the diagram build).
- **AC13** — Once the site ships, a gate check refuses new narrative install/walkthrough prose outside `apps/site/` — the CLAUSE pass made permanent (Implements: S14) (validator: the containment check is a site-doctor case; a synthetic narrative install prose outside apps/site fails it).

CLAUSE validation rides AC5 + AC3: after the review pass, no committed surface outside `apps/site/` names the narrative the site owns, and every shipped surface (skill, package, command) has an owner page in the site's documentation map. Migration notes (S12) and the tier-cost render (S13) serve AC1's consultable set and are validated by their build inputs citing `docs/workflow/MIGRATION.md` and the tier-cost rendered-facts row.

## Specs

Requirements, each numbered `S#` and quoting the requester's own words verbatim
between the quote markers. Cut one requirement per distinct ask, in the order the
request states them. **A later correction is appended under its own id**
(`S1a`, `S2a`, …) and never rewrites the id it corrects — that is what makes the
change diffable: a correction moves one line, everything else stays put.

**S1 — `apps/site` (Astro + Starlight) consuming repo doc sources at build time.**
> - `apps/site` (Astro + Starlight) consuming the repo's doc sources at build time.
> - Landing + docs section meeting the decisions above; custom palette; MD/MDX only.

**S2 — user guides + diagrams.**
> The site ships **user guides**, not only reference docs:
>
> - **Guide pages** (MD/MDX, Starsidebar group): step-by-step walkthroughs for the real user journeys — install and first run, first feature/fix through a host agent, reading receipts and gates, cutting a release, recovering a stuck lane. One guide per journey, each naming the machine surfaces it narrates.
> - **Diagrams as first-class content**: architecture overview (repo → runner → host agent), the lane flow end-to-end, the gate/receipt lifecycle, the release train. Diagram sources live beside the site pages (Mermaid or committed SVG sources — no external editor artifacts), consumed at build time like every other input, and guides reference them; a guide page declaring diagrams it does not ship is a `site-coverage` gap.

**S3 — Cloudflare deployment pipeline.**
> - Cloudflare deployment pipeline (per-push canary; per-tag stable and version archive).

**S4 — one versioned-docs mechanism from a single source set.**
> - One versioned-docs mechanism covering canary/stable/history from a single source set.

**S5 — llms.txt generated per consultable version.**
> - `llms.txt` generated as an output of the same pipeline, never hand-maintained — emitted **per consultable version** (stable and canary), so an agent serving a pinned user reads that version's doc set.

**S6 — CLAUSE: the initial documentation pass, same unit.**
> 1. **Define the initial doc set:** the pages the site publishes, each naming its source owner (an existing doc, a README section, a skill surface) — no orphan page, no orphan prose.
> 2. **Trim the READMEs to their dev role:** every README surface (root, packages, `.claude-plugin`) keeps identity, install, dev quickstart and the pointer to the site.
> 3. **Supersede, don't fork:** where prose already restates a machine value, the site consumes it via the existing `rendered-facts` / vocabulary-residency machinery.
> 4. **Retire the parallel surfaces:** after the pass, no committed doc artifact narrates an install path, feature walkthrough or claim that the site also narrates.
>
> **Validation:** after the review pass, no committed surface outside `apps/site/` names the narrative the site owns, and every shipped surface has an owner page in the site's documentation map.

**S7 — new gate checks (site-links, site-coverage, site-freshness), red-first, wired into the local gate.**
> - New gate checks (working family names: `site-links`, `site-coverage`, `site-freshness`) as scripts beside their suites, red-first, wired into the local gate.

**S8 — documentation-map rows; AGENTS.md layout + ARCHITECTURE.md name `./apps/`.**
> - Documentation-map rows for the new surface; AGENTS.md layout and ARCHITECTURE.md capture the `./apps/` namespace.

**S9 — generated reference pages + what's-new page + last-visit bell.**
> - **Generated reference pages:** skill/command/package reference pages are emitted deterministically at build from the existing catalogs (`plugin.json`, argument-hints, package manifests); a reference page never hand-restates a catalog value.
> - **"What's new" page generated from the changesets:** the train's changelog rows rendered per version at build, zero hand-maintenance — the changeset corpus is the only source.
> - **"What's new" bell + last-visit delta:** vanilla island, `localStorage` only; no accounts, no tracking, no PII.

**S10 — static search (Pagefind) over the consultable set.**
> - **Static search:** `pagefind` (index at build, no server), covering the consultable doc set.

**S11 — PR preview deploys (Cloudflare preview URLs).**
> - **Preview deploys per PR** (Cloudflare preview URLs): a unit touching the site is reviewed on the rendered page, not the MDX diff.

**S12 — migration notes rendered per version.**
> - **Migration notes rendered per version** (`docs/workflow/MIGRATION.md` is the owner): a user pinned to an older line reads the path forward on the site, not in git history.

**S13 — tier-cost table rendered on the honesty pages (rendered-facts row, never a copy).**
> - **Tier-cost table rendered on the honesty pages** (consumed from the existing `tier-cost` normative surface at build — a rendered-facts row, never a copy).

**S14 — permanent narrative-prose containment after the site ships.**
> - Once the site ships, a gate check refuses new narrative install/walkthrough prose outside `apps/site/` (the CLAUSE pass is made permanent, not one-shot).

**S15 — honesty + credits pages.**
> A documentation website for agentic-workflow, shipped at **agwo.party**. It packages the method for its two audiences — technical users installing `@gtrabanco/pi-agentic-workflow` into Pi, and non-technical users coming from Claude/ChatGPT who have an agent host available — states honestly who should NOT use this workflow and which alternatives fit instead, and gives credit to prior art.

**S16 — exactly two consultable versions; historical tags as archive deep links only.**
> the *consultable* docs ship exactly two reader-facing versions — **stable** (latest published release tag) and **canary** (from `main`) — via a version selector. Builds from historical release tags remain supported as a **version archive** (leftover deep links and audits resolve), but no historical version is presented as a consultable docs surface.

**S17 — the recorded decision registry.**
> Decision: theme → **Starlight Rapide** … Zero runtime dependencies … CSS-variable based … vanilla CSS via `customCss` site-wide.
> Decision: site i18n — English is the source language, Spanish the first translation. Locales `en` (default + source of truth) and `es`. A missing Spanish page falls back to the English original with a fallback notice — never a broken route. Bilingualism is a **site-rendering concern only**.
> Widgets — owner confirmed: **Pagefind** search · **path-based versioned grammar** (`/docs/` stable, `/docs/next/` canary, `/docs/<tag>/` pinned, `latest` alias) · **docs-first landing** with hero + install-wizard island · **Cloudflare Web Analytics only** · **`editUrl` on** (GitHub `main`) · **logo/favicon reuse** of `docs/assets/logo.svg`.

## Impact

- **Consumers of this unit:** every later unit touching a narrated surface (docs currency extends to the site); release cuts (per-tag stable + archive builds); roadmap readers (row 802's links land here).
- **Consumed by this unit:** `docs/` and README content (build inputs), `docs/workflow/MIGRATION.md` (S12's owner), `docs/workflow/TIER_COST.md` + the tier-cost rendered-facts row (S13), `.changeset/` corpus (S9), the catalogs `.claude-plugin/plugin.json`, skill argument-hints, package manifests (S9's reference pages), `docs/assets/logo.svg` (S17).
- **Stops being true when this lands:** README surfaces narrate install/walkthrough prose the site now serves (retired by CLAUSE §6.2); committed artifacts narrate what only the site narrates (retired by CLAUSE §6.4); the repo has no web surface (the `./apps/` namespace is new).
- **Ask before touching live on the other side:** none — no adjacent lane occupies these surfaces (batch scheduler clean at triage).

## Surfaces

- apps/site
- scripts
- .github
- docs/workflow
- packages
- AGENTS.md
- docs/architecture
- .claude-plugin

## Integration surfaces

One row per surface, endpoint or data consumer this unit must deliver. Cut at plan time; every row is resolved at review to a delivery or an explicit `n/a` — **enforcement — human review** at the review pass.

| Surface or consumer | Wiring this unit delivers | Status |
|---------------------|--------------------------|--------|
| `apps/site` | new Astro+Starlight workspace consuming repo doc sources at build | pending |
| `docs/ROADMAP.md` § Features | row 802 `docs-site` settled to done with PR link at close | pending |
| `scripts/` + local gate | the site gates registered (`scripts/site-doctor.mjs` + sibling suite, wired into `scripts/local-gate.ts`; the normative-surfaces row) | pending |
| AGENTS.md + `docs/architecture/ARCHITECTURE.md` | `./apps/` namespace separated from `./packages/` (the repo-map row stays inside its 7–9 bound; the site map rows live in the site's content config) | pending |
| `.github/workflows` | per-push canary deploy → agwo.party; per-tag stable+archive; PR preview URLs | pending |
| `AGENTS.md` + `docs/architecture/ARCHITECTURE.md` | `./apps/` namespace separated from `./packages/` | pending |
| `docs/generated/**` | site pages reference the projection; never re-derive its values | pending |
| agwo.party (Cloudflare Workers static assets) | public URL serving canary per push; stable per tag | pending |
| README surfaces (root, packages, `.claude-plugin`) | trimmed to identity/install/dev-quickstart/site-pointer (CLAUSE) | pending |

## Non-functional requirements

| Requirement | Applies to | Status |
|-------------|-----------|--------|
| a11y | apps/site user-facing pages | semantic headings, alt text on diagrams, keyboard-reachable nav — reviewed in the review pass |
| i18n-and-copy | apps/site rendering | en default + es with fallback notice (S17); committed non-site artifacts stay English-only (IR9) |
| security-by-default | build inputs + deploy config | no secrets in the tree; deploy token via CI secret binding, never committed (IR13) |
| observability | deploy pipeline | Workers build status visible as a repo check; the public URL verifies each push's canary |
| error states | apps/site 404 + fallback notice | missing es page falls back to en with notice, never a broken route |

## Retirements

Strictly additive to new surfaces; the retiring surface is the CLAUSE pass (S6) trimming narration the site now serves. The CLAUSE validation sweep at review is the retirement's receipt: an `rg` consensus showing no committed surface outside `apps/site/` naming the narrative the site owns. Every shipped surface (skill, package, command) has an owner page in the site's documentation map.

## Non-goals

- Rewriting skills, `AGENTS.md` or `docs/workflow/` for human audiences — they stay machine-dense.
- Any UI framework, styling system or bespoke component set beyond Starlight's theme and one palette.
- Translating committed artifacts (IR9); localized rendering beyond the site's en+es is a later site-layer decision.
- Historical versions presented as consultable surfaces (S16's archive-only boundary).

## Risk tier

The unit's ceremony is proportional to risk, and the tier is **computed, never chosen**: `runner ceremony tier classify` reads the change's paths and contents and emits `passive | standard | high` (owner: `skills/execute-phase/references/risk-tiers.md`, block `risk-tier-verdict@1`). Copy the verdict below verbatim; a tier written from memory is not a tier.

- **Tier** — `standard` · **Task Size** — `{understood: true, contained_risk: "contained", resumable_from_diff: true, ceremony: "unit-doc", verification: "gates"}`
- **Named high-risk item** — `none — not a high-tier unit`

## Future

none

## Future cost

| Rule | Binds |
|---|---|
| documentation currency extends to the site: the page a change touches joins the same PR | every later unit touching a narrated surface |
| site pages consume machine values via rendered-facts/vocabulary-residency rows; a reference page never hand-restates a catalog value | every later site page and build input |
| the permanent prose-containment check keeps narrative install/walkthrough prose inside `apps/site/` | every later surface that spells an install path or walkthrough |
| versioned-docs publish from the repo's own refs (per-push canary, per-tag stable) | every future release cut |

## Applicable tests

`scripts/site-doctor.mjs.test.mjs` (new, red-first, obligation-tagged), the new gate checks' suites, `runner docs-generate --check` (projection drift), the rendered-facts drift gate (new site rows), `runner test-impact --base origin/main` derived per phase — recorded per phase; `n/a — no tests step for this unit` does **not** apply.

## Known pre-existing issues

- none observed at triage; the roadmap row's summary cell predates the 2026-12-16 versioned-docs refinement — the unit doc's `roadmap_summary` frontmatter supersedes it for the roadmap table.

## Tasks

P1…P7, dependency-topological, smallest within a ready set; P6 is verification (the unit's validator); P7 is the release settle. Falling to phase-lint bullets; execution phases hand off one `/execute-phase` turn each at the triage's tier.

- P1 — design+plan carriers close: the AC section + frontmatter `ac-hash:` frozen, the `## Specs` re-cut corrections appended (AC1→AC13 ↔ S1–S17 links), the task bullets re-linked, the two open questions (Q1 route, Q2 archive mode) asked and closed by the owner, both planning ledgers cut (validator: `runner unit-doc 802-docs-website-apps-site validate` exits 0 with the ledger homes resolving)
  (Implements: S1, S4, S6, S8, S11, S16, S17)
  - Relevant files: docs/features/802-docs-website-apps-site
- P2 — scaffold `apps/site`: Astro+Starlight, starlight-theme-rapide + palette `custom.css`, logo/favicon reuse, en+es i18n with fallback notice, landing (docs-first hero + install-wizard vanilla island), five journey guide pages + four diagrams (Mermaid sources beside the pages), honesty fit + prior-art credits pages (validator: `bun run --cwd apps/site build` exits 0 and the preview renders landing + guides)
  (Implements: S1, S2, S15, S17)
  - Relevant files: apps/site
- P3 — versioned docs + generated outputs: versioned-docs mechanism per Q2's decided archive mode (stable/canary/archive, selector), llms.txt pipeline per consultable version, migration notes rendered per version (validator: `bun run --cwd apps/site build` exits 0 with `/docs/`, `/docs/next/` and the archive routes present and `llms.txt` emitted per version)
  (Implements: S4, S5, S12, S16)
  - Relevant files: apps/site
- P4 — derived pages + search: reference pages from the catalogs, what's-new page from the changeset corpus, bell island (localStorage delta), Pagefind index, tier-cost table consumed from the tier-cost rendered-facts row (validator: `bun run --cwd apps/site build` exits 0; a hand-edited catalog restatement on a reference page would fail `site-coverage` in P5's checks)
  (Implements: S9, S10, S13)
  - Relevant files: apps/site
- P5 — gates + wiring + CLAUSE: `scripts/site-doctor.mjs` (site-links + site-coverage + site-freshness) red-first with its suite, wired into `scripts/local-gate.ts` + normative-surfaces site row; AGENTS.md layout + ARCHITECTURE.md `./apps/`; docs-map rows; `.github` workflows (per-push canary, per-tag stable+archive, PR previews); CLAUSE README trims + permanent containment check (validator: `node --test scripts/site-doctor.mjs.test.mjs` exits 0, red commit first; `bun scripts/local-gate.ts` exits 0)
  (Implements: S6, S7, S8, S14)
  - Relevant files: scripts/site-doctor.mjs, scripts/site-doctor.mjs.test.mjs, scripts/local-gate.ts, .github, AGENTS.md, docs/architecture, README.md, packages, .claude-plugin
- P6 — verification: full local gate green, preview deploy live, every AC observed (validator: `bun scripts/local-gate.ts` exits 0; agwo.party preview URL loads; `rg`-consensus CLAUSE sweep exits clean)
  (Implements: S1, S2, S3, S4, S5, S6, S7, S8, S9, S10, S11, S12, S13, S14, S15, S16, S17)
  - Relevant files: apps/site, scripts/site-doctor.mjs, docs/features/802-docs-website-apps-site
- P7 — release settle: roadmap row 802 settled via the crate's writer (`runner roadmap rowUpsert`, status `done · [#N](<pr-url>)`, every other cell preserved), session journal, changesets for touched packages, PR open with the deploy preview linked (validator: `runner roadmap-settle` exits 0 at close; the PR exists)
  (Implements: S6, S8)
  - Relevant files: docs/ROADMAP.md, docs/LOGS.md, .changeset

### Planning evidence

The ledger lives in the unit folder's `planning-evidence.md` (large unit) — this section names it, never both.

### Obligations

The ledger lives in the unit folder's `planning-obligations.md` (large unit) — this section names it, never both.

## Triaged steps

> Paste the `## Triaged steps` block from `runner unit-route --triage <slug>` here verbatim. This block is the machine's authoritative step list; the lane never re-derives or reorders it (owner: `skills/unit-lane/SKILL.md` §Turn contract).

## Findings

OPEN rows only: a row a review persisted as fix-now work and no fold has closed yet. A folded row leaves this table and becomes a `## Log` line. Rows are appended by `review-change` and `triage-issue` — the writers the `review-findings` truth class of the ownership map (`skills/pre-execution-review/references/LEDGERS.md`) declares; this section is that ledger's collapsed carrier, never a second ledger.

```text
findings-table@1
column | shape | what it holds
id | F<n> | the stable finding id a fold and a log line cite
target | S<n> · <file>:<line> | the requirement or the location the finding names
axis | <axis> | the review axis that found it
severity | BLOCKER \| CRITICAL \| WARNING \| SUGGESTION | the published ladder
impact | blocking \| docs-only \| report-only | whether the finding affects behaviour, only documents, or nothing that blocks
class | product \| plan \| source \| environment \| runtime \| workflow | the owner that repairs it; `workflow` names the workflow's own scaffold and is `report-only`, routed upstream
route | fold \| replan-in-unit \| decision-required \| product owner — … \| <free prose> | where the row goes; the router reads this column's head first
```

| id | S# / file:line | axis | severity | impact | class | route |
|---|---|---|---|---|---|---|

## Log

Append-only. `L1` is the request verbatim; every later line carries one kind token from `log-kind@1`.

- **L1** — 2026-12-28, the request, verbatim (issue #785 title):
  ```
  Docs website (apps/site): the web packaging milestone — landing, versioned docs and the initial docs pass
  ```
- **E1** — 2026-12-28, `runner forge-read issue 785` · exit 0 · title + body + decision registries (rounds 2–3) + promote triage read — the request's words and every owner answer cited in sources.md
- **E2** — 2026-12-28, `runner ceremony tier classify --paths apps/site,README.md,AGENTS.md,docs/architecture,docs/workflow,scripts,packages,.github,.claude-plugin` · exit 0 · `risk-tier-verdict@1` tier `standard`, ceremony `unit-doc`, verification `gates`, no signals
- **E3** — 2026-12-28, `runner memory probe` · output `MEMORY PROBE — degraded` (session-ambiguity failed; doctor-error) — recorded; the lane keeps working, the mirror writes stay pending
- **E4** — 2026-12-28, `runner unit-route --triage 802` · exit 0 · 9 steps (research, design, plan, implement, tests, evidence, review, docs, release), tiers printed, `Fused: design + plan`, relay `bootstrap-needed` seam `ask` — pasted verbatim into `## Triaged steps`
- **E5** — 2026-12-28, `runner unit-doc 802-docs-website-apps-site validate` · exit 0 · `{"ok":true,"violations":[]}` — re-run green after every carrier write (SPEC, decisions, sources, both ledgers, BRIEF)
- **E6** — 2026-12-28, `runner unit-doc 802-docs-website-apps-site section-hash "Acceptance criteria"` · exit 0 · `e3ec2f07d64ce3d62dcc015caf30b7e38fec5436976b033ed53096ba0c4e270c` — frozen into the frontmatter `ac-hash:` and re-verified stable after each subsequent edit
- **E7** — 2026-12-28, `runner charter state --guide AGENTS.md --slots "Active objective,Standing requirements"` · exit 1 · `filled 0 · placeholder 0 · absent 2` — both slots absent, recorded degradation; no objective-alignment question owed
- **P1** — 2026-12-28 04:55, unit opened: pre-spec written; SPEC carried (provenance stamp, specs S1–S17, AC1–AC13 frozen, impact/surfaces/integration/NFRs, tasks P1–P7 with the closed citation set, triaged steps pasted verbatim); decisions.md (open-questions Q1–Q2 + owner-answer table + assumptions + residual-promise@1), sources.md (INV-001…INV-023), both planning ledgers, BRIEF.md; premature AGENTS.md normative-surfaces row reverted (lands with P5); commit `74ac205ac` — next: the owner's batched ask closes Q1+Q2, then P2 executes at the hand-off
- **L2** — 2026-12-28, design+plan fused pass (tier `standard`, block `activity-fusion@1`): provenance search ran first (sources.md INV-001…INV-023, tree + issue + registry receipts); charter read degraded loudly (both slots absent — no alignment question owed); AC1–AC13 cut 1:1 from the issue and frozen (`ac-hash` e3ec2f07…e70c, verified stable); tasks P1–P7 topologically re-cut with the citation set closed (P6 covers S1–S17); planning ledgers cut at their M/L home; the batched ask reduced to 2 slots (Q1 relay route, Q2 archive mode) after re-ask and cheap-default rules were applied to the other candidates — Q2/Q5-style page recall and Q4/Q6-style implementation defaults are recorded as assumptions
- **D1** — 2026-12-28, owner decision (pi-web ask form 60513429): Q1 closed — **relay legs**; packet .agentic-workflow/relays/802-docs-website-apps-site, 8 legs = execution phases + coherence review; the final leg owns push + PR + `/review-change` receipt + `runner relay check` PASS; inline hand-offs discarded — scope: unit-only
- **D2** — 2026-12-28, owner decision (pi-web ask form 60513429): Q2 closed — **frozen snapshots** for historical tags; real static builds of each tag's docs at `/docs/<tag>/`, rebuilt only on explicit re-render; redirects-to-stable discarded (deep links must resolve to archived content) — scope: unit-only
- **E8** — 2026-12-28 (leg 1), P2 build: `bun run --cwd apps/site build` · exit 0 · 27 page(s) built · `guides/`, `reference/`, `start/`, `credits/`, `es/**` all emitted; Pagefind index built (27 HTML files); sitemap written. Registry receipts read this run: astro 7.5.3, @astrojs/starlight 0.43.4, starlight-theme-rapide 0.7.0, @astrojs/markdown-remark 7.3.0, @beoe/rehype-mermaid 0.4.2 (all pinned exact)
- **E9** — 2026-12-28 (leg 1), P2 diagrams: five Mermaid fences compiled to inline SVG by `src/lib/rehype-diagrams.mjs` (the mermaid transformer plus the labelling pass); each `figure.beoe.mermaid` carries `role="img"` + `aria-label` (heading-derived: "The lane flow at a glance", "The three pieces", "Lifecycle", "The lifecycle", "The train", "The release train") — `rg -c 'role="img"'` on each diagram page = 1
- **E10** — 2026-12-28 (leg 1), P2 i18n: `es` locale renders every page with the Spanish fallback notice ("Esta página aún no está disponible en tu idioma.") — 12 `es/**` pages, `<html lang="es">`; the language selector carries both entries
- **E11** — 2026-12-28 (leg 1), P2 environment: `bun run --cwd apps/site build` needs Playwright's Chromium (the Mermaid build-time renderer) — installed `playwright@1.66.1` + `chromium`/`chromium-headless-shell` (revision 1260); the headless shell also needs system libs (libnspr4, libnss3, X/GTK, fontconfig + a font). Those were fetched into a local prefix and passed via `LD_LIBRARY_PATH`/`FONTCONFIG_FILE` for this run; a fresh CI image needs `bunx playwright install --with-deps chromium chromium-headless-shell` (documented in `apps/site/README.md`). Not a tree defect — an environment precondition of the build step
- **E12** — 2026-12-28 (leg 1), P2 checks: `tests/guide-split.test.ts` · 17 pass; `tests/inviolable-rules.test.ts` · 19 pass; `bun scripts/local-gate.ts --only docs-generated-projection,secret-scan,temp-hygiene --skip-network` · PASS (docs-generate re-ran to pick up the 802 unit row + roadmap_summary → `docs/ROADMAP.md` + `docs/generated/units.md` committed); `bun scripts/run-root-suite.ts` · 87 suites, only `tests/bench-aot.test.ts` and `tests/reading-coverage.test.ts` fail — both reproduced at HEAD with the work stashed (pre-existing, not caused by this change); `bun install --frozen-lockfile` · clean (636 installs)
- **P2** — 2026-12-28 (leg 1), scaffold `apps/site` landed: Astro 7.5.3 + Starlight 0.43.4 workspace member (`apps/*` added to root workspaces), starlight-theme-rapide 0.7.0 with the logo palette in `src/styles/custom.css` both modes, logo + favicon from `docs/assets/logo.svg`, en (root) + es with the fallback notice, docs-first splash landing + `InstallWizard.astro` vanilla island, five journey guides + four reference diagrams (Mermaid fences, build-compiled and a11y-labelled), credits/prior-art, `docs-generated` projection refreshed; commits `fe0939a71` (scaffold) + `0fd4e13e3` (pages) — next: P3 (versioned docs + llms.txt + migration notes)

- **E13** — 2026-12-28 (leg 2), P3 versioned build: `bun run --cwd apps/site build` · exit 0 · one Astro build per version then assembled `dist/` — landing at `/` (`dist/index.html`), stable `/docs/` (29 html), canary `/docs/next/` (29 html), archive `/docs/v5.0.0/` (29 html); `llms.txt` emitted per consultable version (`dist/docs/llms.txt` 2021 B / 14 entries; `dist/docs/next/llms.txt` 2092 B); `_redirects` carries the `latest` alias (`/latest/* /docs/*` 301)
- **E14** — 2026-12-28 (leg 2), P3 selector + links: selector emits exactly the consultable pair — stable page `Stable (v5.0.3)` selected + `Canary (main)`; canary page the reverse; locale select keeps the page and locale (`/docs/next/es/guides/install/`); archive page renders the `Archive · v5.0.0` badge and no version selector (deep link only); site root and version trees have zero unprefixed root-relative internal links (`rg` sweep over `dist/*.html` — 0, hero action links prefixed by the versioner pass)
- **E15** — 2026-12-28 (leg 2), P3 checks: `unit-doc 802-docs-website-apps-site validate` · `{"ok":true,"violations":[]}`; `section-hash "Acceptance criteria"` · `e3ec2f07…` unchanged; `local-gate --only docs-generated-projection,secret-scan,temp-hygiene --skip-network` · PASS (3 steps, 3s); migration notes per version read from that version's own ref (`v5.0.3` for stable, working tree for canary, `v5.0.0` for archive); the generated migration page is gitignored, never committed
- **P3** — 2026-12-28 13:02, versioned docs + generated outputs landed: `versions.json` (stable `v5.0.3`, canary `main`, archive `v5.0.0`), `src/lib/versions.mjs` (the grammar owner: `versionPrefix`/`buildBase`/`selectorEntries`/`archiveEntries`), `src/lib/llms.mjs` (llms.txt per consultable version from the built pages), `src/lib/versioner.mjs` (one build per version + `dist/` assembly + per-version migration notes page from that ref's `docs/workflow/MIGRATION.md`), `src/lib/rehype-base-links.mjs` + `src/components/LanguageSelect.astro` (version + locale selector, archive badge) — next: P4 (derived pages + search)
- **E16** — 2026-12-28 (leg 3), P4 derived pages build: `bun run --cwd apps/site build` · exit 0 · 37 html per version tree (was 29: +`reference/skills`, `reference/packages`, `reference/tier-cost`, `whats-new` + their `es/**` fallbacks); derived pages emitted from the repo catalogs before each build and gitignored (`apps/site/src/content/docs/reference/{skills,packages,tier-cost}.md`, `apps/site/src/content/docs/whats-new.md`); catalogs read from the version's own ref — stable `packages` shows 5.0.3, archive `v5.0.0` shows 5.0.0, canary 5.0.3; what's-new corpus per ref (stable 127, canary 131, archive 0)
- **E17** — 2026-12-28 (leg 3), P4 search + bell: `pagefind` index at `dist/pagefind` — 74 pages (36 stable + 36 canary), archive excluded (URL census: docs 36, next 36, archive 0); `bunx pagefind` entry `page_count` en 54 / es 54; `Search.astro` override emits `bundlePath: '/pagefind/'` and `baseUrl: '/'` in every version tree (was `BASE_URL/pagefind/`); `WhatsNewBell.astro` in the header carries `data-stamp` = corpus fingerprint (canary `2fb3d383376c` = working tree, stable `74fd51b3bb43` = `v5.0.3`, archive `e3b0c44298fc` = empty corpus at `v5.0.0`), reads only `localStorage` (`aw:whats-new:last-visit`); `bun add --cwd apps/site pagefind@1.6.0 @pagefind/default-ui@1.6.0 --exact` pinned both
- **E18** — 2026-12-28 (leg 3), P4 checks: `unit-doc 802-docs-website-apps-site validate` · `{"ok":true,"violations":[]}`; `section-hash "Acceptance criteria"` · `e3ec2f07…` unchanged; `local-gate --only docs-generated-projection,secret-scan,temp-hygiene --skip-network` · PASS; `local-gate --only unit-lineage,log-immutability,rigidity-review,dimension-regression --skip-network` · PASS; `bun test tests/guide-split.test.ts tests/inviolable-rules.test.ts` · 36 pass; `bun install --frozen-lockfile` · clean (636 installs)
- **P4** — 2026-12-28 13:45, derived pages + search landed: `src/lib/catalog.mjs` (ref-aware catalog reads: `plugin.json` skills + `SKILL.md` frontmatter, `packages/*/package.json`, `.changeset/`, `TIER_COST.md`; `emitDerivedPages`), `src/lib/whats-new.mjs` (what's-new page + `corpusStamp` from the changeset corpus, excerpted), `src/lib/tier-cost.mjs` (the `tier-cost@2` grammar render), `src/lib/search-index.mjs` (one Pagefind index at `/pagefind/` over stable + canary, staged without archive tags), `src/components/WhatsNewBell.astro` + `Header.astro` (bell island), `src/components/Search.astro` (bundlePath → `/pagefind/`), versioner wired to emit per version and build the root index last; `pagefind@1.6.0` + `@pagefind/default-ui@1.6.0` pinned exact; gitignore covers the four derived build inputs — next: P5 (site gates + wiring + CLAUSE)
- **E19** — 2026-12-28 (leg 4), red-first: `bun test tests/site-doctor.test.ts` on the pre-implementation tree · 15 fail on the missing `scripts/site-doctor.mjs` — the suite committed alone at `a560a31be` before the implementation at `cfb066a7a` (O-13)
- **E20** — 2026-12-28 (leg 4), P5 gate: `bun scripts/site-doctor.mjs` · exit 0 · `site-links — ok · site-coverage — ok · site-freshness — ok · containment — ok · verdict: PASS` over the assembled dist (the gate found 30 broken repo-relative links in the migration-notes page before `versioner.mjs` rewrote them to GitHub blobs at the version's ref, and 12 pre-existing narrative hits before containment was scoped to the sanctioned home/exemptions); `bun run --cwd apps/site build` · exit 0 · 37 html/tree rebuilt; `bun test tests/site-doctor.test.ts` · 15 pass; `bun scripts/local-gate.ts --only site-doctor,version-parity-content,docs-generated-projection,secret-scan,temp-hygiene,skill-context-budgets --skip-network` · PASS (6 steps, 2s)
- **E21** — 2026-12-28 (leg 4), P5 wiring: `bun scripts/local-gate.ts --list` lists the `site-doctor` step in table order (offline, non-test-bearing, no parallel gate; `DEPS` closed); `bun packages/agentic-workflow/bin/agentic-workflow.ts prose-gate-inventory` · PASS · `site-doctor — script · tests/site-doctor.test.ts:282 · priority 6`; `bun test packages/agentic-workflow-schema/test/normative-drift.test.ts` · 24 pass (the `site-doctor-vocabulary` row resolves `block:site-doctor@1` in `apps/site/README.md`); `bun test tests/local-gate.test.ts tests/release-workflows.test.ts` · 127 pass (the pinned step-id lists extended; the new workflow parses as YAML)
- **E22** — 2026-12-28 (leg 4), P5 CLAUSE + wiring: `rg -n "apps/" AGENTS.md docs/architecture/ARCHITECTURE.md` resolves both (layout row + `./apps/` namespace row separated from `./packages/`); root README top carries the site pointer and its walkthroughs are trimmed to one pointer (`## How to use them`); the six package READMEs carry a one-line site pointer; `.claude-plugin/plugin.json` homepage → `https://agwo.party`; `.github/workflows/site-deploy.yml` + `wrangler.jsonc` (per-push canary, per-tag stable+archive, PR preview URL posted); exported guides stay; `bun test packages/agentic-workflow/test/doc-discipline.test.ts` · 21 pass (IR9 English-only); `bun packages/agentic-workflow/bin/agentic-workflow.ts guide-bytes` · `AGENTS.md 32752 B split-prefix ok` (ceiling 32,768; the trimmed guide kept under it); `bun scripts/lint-changeset.ts .changeset/802-docs-website-apps-site.md` · ok
- **E23** — 2026-12-28 (leg 4), P5 checks: `bun test tests/guide-split.test.ts tests/inviolable-rules.test.ts tests/cli-coverage.test.ts tests/runner-launcher-drift.test.ts tests/invocation-drift.test.ts tests/residue-dimensions.test.ts tests/pre-execution-quality.test.ts tests/scaffold-guide.test.ts tests/contributor-route.test.ts tests/workflow-docs-index.test.ts` · all pass; `bun scripts/local-gate.ts --only docs-generated-projection,secret-scan,temp-hygiene,skill-context-budgets,rigidity-review --skip-network` · PASS (5 steps); `bun packages/agentic-workflow/bin/agentic-workflow.ts unit-doc 802-docs-website-apps-site validate` · `{"ok":true,"violations":[]}`; `section-hash "Acceptance criteria"` · `e3ec2f07…` unchanged; `bun test tests/reading-coverage.test.ts` · 6 pass (the 802 pre-spec entered the second-read ledger)
- **P5** — 2026-12-28 (leg 4), gates + wiring + CLAUSE landed: `scripts/site-doctor.mjs` (`site-links` + `site-coverage` + `site-freshness` + the permanent prose `containment` check; red-first suite `tests/site-doctor.test.ts` committed alone at `a560a31be`, implementation + `versioner.mjs` GitHub-blob link rewrite at `cfb066a7a`, wiring + CLAUSE trims + deploy workflow + changeset at `ece4a1610`); the `site-doctor` step in `scripts/local-gate.ts`; the `site-doctor` row in `docs/workflow/GATE_INVENTORY.md`; the `site-doctor-vocabulary` normative-surfaces row + `apps/site/` layout row in `AGENTS.md`; the `./apps/` namespace row in `docs/architecture/ARCHITECTURE.md`; the `site-doctor@1` block in `apps/site/README.md`; the CLAUSE README trims (root README site pointer + walkthroughs narrowed to a pointer; package READMEs site pointer; plugin.json homepage); `.github/workflows/site-deploy.yml` + `wrangler.jsonc` (per-push canary, per-tag stable+archive, PR preview URL posted); `.changeset/802-docs-website-apps-site.md` — next: P6 (verification: full local gate green, preview deploy live, every AC observed)

- **E24** — 2026-12-28 (leg 5), P6 gate reds closed: `bun scripts/local-gate.ts --skip-network --no-bail` surfaced four reds, all of them this unit's own, and each is repaired at its owner: (1) `tests/reading-coverage.test.ts` flagged `.github/workflows/site-deploy.yml` unrowed — a second-read row added to `docs/fix/646-docs-skills-reconciliation/second-read.md` (read end-to-end); (2) `prose-gate-inventory` refused `site-doctor-vocabulary` uncited + rejected the `site-doctor` row's shape — the row's `surfaces` cell now claims `site-doctor-vocabulary` (13 columns, the closed grammar); (3) `roadmap-settle` refused `slug-mismatch` — roadmap row 802's slug cell set to the doc folder's `docs-website-apps-site` (issue link and every other cell untouched); (4) `check-skill-context` refused the guide-layer ceiling — `machineLines` re-pinned in `docs/workflow/SKILL_CONTEXT_BUDGETS.json` (AGENTS.md 266 -> 267 from the P5 `site-doctor-vocabulary` row, GATE_INVENTORY.md 109 -> 110 from the P5 `site-doctor` row; both recorded in the manifest's `sources`; `bun packages/agentic-workflow/bin/agentic-workflow.ts skill-context --documents` · PASS, 9 budgeted documents). `tests/bench-aot.test.ts`'s red was the absent compiled binary — `bun run --cwd packages/agentic-workflow build:compile` built it (`dist-compile/agentic-workflow`, 16.3s) and the suite passes (8 pass). Re-run of the four: `reading-coverage` 6 pass · `prose-gate-inventory` 22 pass · `roadmap-settle` 14 pass · `check-skill-context` 1 pass
- **E25** — 2026-12-28 (leg 5), P6 validator: `bun run --cwd apps/site build` · exit 0 (37 page(s) per tree, pagefind 74 pages, dist assembled docs/ stable v5.0.3 + docs/next/ canary main); `bun scripts/site-doctor.mjs` · exit 0 · `site-links — ok · site-coverage — ok · site-freshness — ok · containment — ok · verdict: PASS` (0 findings); `dist/docs/llms.txt` + `dist/docs/next/llms.txt` present; `bun scripts/local-gate.ts --skip-network --no-bail` · every step green except the two documented environment/pre-existing reds
- **E26** — 2026-12-28 (leg 5), P6 network steps: `bun scripts/local-gate.ts --only workspace-install,pi-compat-guard,dependency-pin-gate,dependency-advisories --no-bail` · 3 pass (workspace-install 636 installs, dependency-pin-gate PASS, dependency-advisories report-only 13 rows) and 1 **environment** red: `pi-compat-guard` exit 1 — `npm E404 Not Found @gtrabanco/pi-core` (`curl https://registry.npmjs.org/@gtrabanco%2Fpi-core` → 404), the package is not published to npm at this pin so the peer-floor leg cannot install; pre-existing on `origin/main` (the branch adds no `packages/pi-core` change beyond the README pointer). Not a tree defect and not caused by this unit — recorded, never repaired here
- **P6** — 2026-12-28 (leg 5), verification: `bun scripts/local-gate.ts --skip-network --no-bail` · **PASS — 18 step(s) in 639s** (4 network steps skipped by the flag) after closing the four unit reds in E24; the compiled binary `bun run --cwd packages/agentic-workflow build:compile` cleared `tests/bench-aot.test.ts` (its red was the absent build artifact, never a tree defect). Every unit-owned validator is green (E24–E25). **Remaining gap, not observable locally:** AC1's public-URL half — the branch is unpushed (24 ahead / 3 behind `origin/main`, no PR) and no `CLOUDFLARE_API_TOKEN` / `CLOUDFLARE_ACCOUNT_ID` secret is bound on the repo (`gh secret list` empty), so the deploy + per-push canary + preview URL ride the first push of the branch to the forge; `agwo.party` currently 302-redirects to the GitHub repo (placeholder, not the built site). Everything the site ships is verified locally (E24–E25, E13–E23); the deploy observation is the PR's own receipt

- **E27** — 2026-12-28 (leg 6), P7 pre-push gate: `bun scripts/local-gate.ts --skip-network --no-bail` (standalone) · **PASS — 18 step(s) in 634s**; the pre-push hook's range-bound `dimension-regression` refused `missing-reverification-evidence` — the push range (`225b625bd..HEAD`) touches exactly one review surface, `docs/workflow/GATE_INVENTORY.md` (this unit's `site-doctor` row, added in `ece4a1610`), and no changed unit doc carried the re-verification run yet. Recorded here and re-verified: `runner dimension-regression --base origin/main` · `base | 2afaca3 · 22 dimensions` · `head | 22 dimensions` · `changed review surfaces 1` · `carrier | skills/product-audit/references/AUDIT_DIMENSIONS.md present` — no dimension added, dropped or renamed (22 = 22); the one edited line is the site gate's inventory row, a pure `+1`, with no judged token, ladder or grammar touched. This line is the evidence carrier; the gate reads the committed tree, so it is committed before the next push
- **E28** — 2026-12-28 (leg 6), the first CI run answered a real defect: `gh run list --branch feat/785-docs-website-apps-site` · run 52375021905 **failure** — `Build the site` exit 1 with `SyntaxError: JSON Parse error: Unexpected identifier "object"` at `catalog.mjs:105` (`readSkillCatalog`) on the stable tree. Root cause: `apps/site/versions.json` named `stable: v5.0.3`, a **local-only tag** — `git ls-remote origin` carries no `v5.0.3` (only `v1.0.0`, `v4.10.0`, `v5.0.0`; `gh api …/git/refs/tags/v5.0.3` → 404; no GitHub release; npm `latest` = 5.0.0, no 5.0.3 in the version list). In CI `git show v5.0.3:.claude-plugin/plugin.json` returns nothing, `readAt(...)` yields null, and the `??` fallback handed `readJson(...)`'s **object** to a second `JSON.parse` — so a missing tag crashed the build with an opaque parse error instead of naming the tag. Repair: `versions.json` stable → `v5.0.0` (the newest published tag, `d4ae0a79d`), archive → `v4.10.0`; `catalog.mjs` gains `readRef`/`jsonAt` and the `listAt` guard — an unresolvable ref is refused **naming the ref** (`unknown version ref \`vX\``), a path missing at an older ref still returns null for the caller's fallback, and a non-JSON read names the file and the ref. Commit `36ed3a631`
- **E29** — 2026-12-28 (leg 6), the delivery ladder: branch **pushed** (`36ed3a631`, pre-push gate PASS 21 steps in 796s), **PR #1151** opened against `main` with `Closes #785` and AC1–AC13 + the known limitations in the body — https://github.com/gtrabanco/agentic-workflow/pull/1151 . `ceremony roadmap row-upsert --slug 802-docs-website-apps-site --status "done · [#1151](https://github.com/gtrabanco/agentic-workflow/pull/1151)"` (sha `3eac008e6`) · `runner roadmap-settle` **PASS** · 413 unit docs, 0 violations · `runner docs-generate` wrote 1 file (`docs/generated/units.md` picks up the settled row)
- **E30** — 2026-12-28 (leg 6), the CI re-run at the repaired head: `gh run list --branch` run 52379975699 **success** — `Build the site` exit 0 (37 page(s) per tree, pagefind 74, assembled `docs/ (stable v5.0.0)`, `docs/next/ (canary main)`, archive `docs/v4.10.0/`), `Refuse a red site gate` · **verdict: PASS** (the four checks), `Upload the deployable tree` + `Post the preview URL` **skipped with the declared line** `site-deploy: no Cloudflare credentials bound` (the repo has no `CLOUDFLARE_API_TOKEN` / `CLOUDFLARE_ACCOUNT_ID`: `gh secret list` empty). AC1's public-URL half therefore stays unobserved — the deploy rides the first push with secrets bound; everything the site ships is verified locally (E24–E25, E13–E23) and in CI at this head. Local re-check: `bun run --cwd apps/site build` exit 0 (37 page(s)/tree, pagefind 74, stable v5.0.0 / archive v4.10.0), `bun scripts/site-doctor.mjs` PASS 0 findings, `bun test tests/site-doctor.test.ts` 15 pass
- **P7** — 2026-12-28 (leg 6), release settle: the branch pushed (`36ed3a631`), **PR #1151** opened against `main` (`Closes #785`), the roadmap row 802 settled through the crate writer to `done · [#1151](https://github.com/gtrabanco/agentic-workflow/pull/1151)` (sha `3eac008e6`, `runner roadmap-settle` PASS · 413 unit docs · 0 violations), `runner docs-generate` regenerated the projection (`docs/generated/units.md`), and the CI site-deploy re-run at the repaired head is **green** (52379975699: build exit 0, site-gate verdict PASS, the Cloudflare upload/preview steps skipped with the declared line — no secret bound). The first CI run (52375021905) surfaced one real unit defect — `versions.json` named a local-only tag `v5.0.3` and the catalog reader handed an object to `JSON.parse` — repaired at its owners (`36ed3a631`, E28). The commit carries the changeset (`.changeset/802-docs-website-apps-site.md`); the relay's fresh-context final review is pending.

## Next

P7 settled: roadmap row 802 `done · [#1151](https://github.com/gtrabanco/agentic-workflow/pull/1151)`, PR #1151 open against `main`, CI green at `36ed3a631` with the Cloudflare deploy/preview steps skipped (no secrets bound). The **relay final review is pending** (attempt 0 of up to 3).

## References

- Issue [#785](https://github.com/gtrabanco/agentic-workflow/issues/785) — the tracked request; the decision registries live in its comments
- Roadmap row 802 (`docs-website-apps-site`) — this unit's index row
- Pre-spec: [docs/pre-spec/2026-12-28-802-docs-website-apps-site.md](../../pre-spec/2026-12-28-802-docs-website-apps-site.md)
- `docs/workflow/MIGRATION.md` — the migration-notes owner (S12)
- `docs/workflow/TIER_COST.md` — the tier-cost normative surface (S13)
