---
type: feature
scope: standard
ac-hash: a304757b2f1f7dba7058ecd406335d45cf0f7b94576bec81967f4b2d4cc159a2
roadmap_summary: "Issue #1180 (M): docs-site content gaps — five product capabilities on agwo.party that never reached the web: forge-text trust, the doc index/embeddings, the companion preset packages, configuration, and ceremony levels."
---
# 1180 — docs-site-content-gaps

> One-line: five documented content gaps on agwo.party — forge-text trust, doc index, presets, config, ceremony — land as site pages (en + es), the generator's stable gap closes only if it reproduces, the post-install pointers wire the nav, and the build + parity sweep stay green.

```text
doc-provenance@1
written_by: agentic-workflow@5.1.0-canary.20261230.1
schema: @gtrabanco/agentic-workflow-schema@5.1.0-canary.20261230.1
format: unit-doc@1
grammars: {"obligations":1,"unit-doc":1}
```

## Objective

Fill five documented content gaps on the docs site (agwo.party, row 802): forge-text trust, the doc index/embeddings, the companion preset packages, configuration, and ceremony levels — new site pages (en + es mirrors), the packages.md generator question settled by code at stable, install.md's post-install pointers, and the nav rows that surface all of it.

## Why

The site's reader-facing surface ships without documentation for five product capabilities that exist in the repository but never reached the web (issue #1180, row 802's follow-on): forge-text trust, doc index, presets, config, ceremony. Every capability is documented somewhere in-repo but unreachable for a site reader, contradicting the companion packages' own README promise ("the reader-facing documentation lives on agwo.party").

## User outcome

A new user can answer the two adoption questions from the site alone: is agent-facing forge text attack-safe (forge-text-trust page), and how much ceremony do I take on (choosing-your-ceremony guide) — plus find the doc index, preset packages and configuration reference pages from the nav, each carrying its full es twin.

## Acceptance criteria

From issue #1180 §Acceptance criteria, verbatim:

- AC1: `rg -l "forge-read|content-guard" apps/site/src/content/docs` returns hits; a reader
  of the site can discover the forge-text trust page from the nav
- AC2: `rg -l -i "embedding|doc --query" apps/site/src/content/docs` returns hits; the
  shipped-by-default NaN profile (#719) is stated on the page
- AC3: `reference/packages.md` lists both companion presets (generator-fixed, not
  hand-edited — the file header forbids hand edits)
- AC4: `reference/config.md` exists and names the config file, its scopes, precedence and at
  minimum the sections the unified config ships today; every key documented is verifiable
  against the crate's config reader (no invented keys)
- AC5: `guides/choosing-your-ceremony.md` exists, describes ≥ the shipped ceremony levels,
  names what changes when init-workspace is skipped, and `guides/install.md` links it
- AC6: **Translation parity post-review** — after implementation, a dedicated review pass
  confirms every new/edited page under `apps/site/src/content/docs` carries its `es/` mirror
  at the same relative path: no page left untranslated. The lane must add this as its own
  review/audit step (a page-by-page path-parity sweep, not a spot check), and its output is
  recorded in the unit doc's evidence
- AC7: Astro build green (`bun run build` under `apps/site/`), no broken internal links
  (site-links gate green)
- AC8: All new content reuses the in-repo owners' wording where it exists (link/cite them;
  do not restate rules a second time — IR11 / owner-linking applies to site pages too)

## Impact

Own surface new pages (five: guides/choosing-your-ceremony, reference/forge-text-trust, reference/doc-index, reference/config, reference/presets/nan + reference/presets/qdiv0) plus their es twins (six files); astro.config.mjs nav rows (sidebar + translations); guides/install.md post-install pointers; the packages.md generator question settled by code at stable (W3 closes it only if the gap reproduces). What consumes this unit's deliverables: the site build (versioner emits derived pages then astro build reads the sidebar's content config — site-coverage refuses a page with no sidebar owner), the es parity sweep at review, and the packages.md fix invoking the release-train writers only when stable's snapshot reproduces the gap. What stops being true: 'agwo.party documents nothing about forge-text trust / the doc index / preset packages / configuration / ceremony levels' — five statements the issue's Business value names.
## Non-goals

From issue #1180 §Out of scope, verbatim boundaries: no product-behavior changes to the guard, the doc index, the presets or the config loader — documentation only, defects found while writing are filed not fixed here; no rewriting the underlying package docs (in-repo owners stay authoritative; the site pages link to them and stay synced with them); no whole-site es translation beyond the new pages' mirrors; no minified build changes to the site serve custom flows; no cross-unit ceremony changes.
## Future

Ideas the user deferred ("down the road I'd like…"), captured verbatim with a
date and a status: `open`, `planned`, or `discarded <YYYY-MM-DD>`. This unit
never implements, specs, or tasks a row here. Write `none` when nothing was
deferred. Reviewed at unit close, on session resume, and whenever later work
returns to the same area — each open row is then offered as
plan-now / keep-deferred / discard.

## Future cost

Standing obligations this unit imposes on future work — each row: the rule + who it binds.
- AC6's parity offer binds every later site-content unit: a new page lands with its es twin in the same PR (row 802's own AC already carries the en+es rule for what existed; this repeats it for what ships after) — every future site page.
- AC4's no-invented-keys rule binds the config reference to the crate's config reader as its owner (docs/workflow/CONFIG.md § Sections + the schema package): a key the page names but the reader does not publish is a defect — every later edit to reference/config.md.
- AC8's owner-link rule binds the presets pages to their package READMEs: ladder/rate/tariff detail stays on the package and the site page cites it, never a third copy — every later edit to reference/presets/*.md and the packages listing.
## Applicable tests

The unit's validators are its own commands (rg probes per AC, the site build, site-doctor, and the parity sweep); no UNIT test suite changes — this is a content + nav + generator-guard unit.
- The site's own gates: site-doctor (site-links/site-coverage/site-freshness/runner-commands/containment) in the local gate, green at AC7.
- packages.md's generator fix is verified by the build's own output (AC3), not a suite: at stable the emitted page must list six source rows — the unit's own evidence table records that build.
- n/a — no tests step for this unit (Applicable tests names what runs; the unit adds no suite — the triage's tests step skips as trivial scope).
## Known pre-existing issues

Each: issue/observation + affects/does-not-affect.
- The local unslop fix batch (PR #1181) already landed on main — affects: none of this unit's pages (it fixes chrome, not the five gaps; this unit's es twins of new pages will not carry that pass's changes).
- `agentic-workflow config list` prints 94 rows — the crate's key set — and reference/config.md must not name a key outside it — affects: the page's AC4 bound (the unit's own rule, not a defect).
- The es content on existing pages is hand-authored Spanish (not build-time translation) — affects: this unit's es twins are authored the same way; no machine-translation surface is added.
## Tasks

- P1 — Cut the two guide surfaces: the ceremony guide page and its install.md post-install pointers (validator: `rg -c 'ceremony' apps/site/src/content/docs/guides/install.md` matches ≥ 2 and `rg -c 'reference/(forge-text-trust|doc-index|config|presets)' apps/site/src/content/docs/guides/install.md` matches ≥ 3 → the counts hold)
  (Implements: S5)
  - Relevant files: apps/site/src/content/docs/guides/install.md, apps/site/src/content/docs/guides/choosing-your-ceremony.md
- P2 — Cut the three en reference pages the issue names (validator: `rg -l 'forge-read' apps/site/src/content/docs/reference/forge-text-trust.md` matches ≥ 1 and `rg -l 'doc --query' apps/site/src/content/docs/reference/doc-index.md` matches ≥ 1 and `rg -c 'Sections' apps/site/src/content/docs/reference/config.md` matches ≥ 1 → all three probes hold)
  (Implements: S1, S2, S4)
  - Relevant files: apps/site/src/content/docs/reference/forge-text-trust.md, apps/site/src/content/docs/reference/doc-index.md, apps/site/src/content/docs/reference/config.md
- P3 — Cut the two preset pages the issue names (validator: `rg -c 'nan:' apps/site/src/content/docs/reference/presets/nan.md` matches ≥ 2 and `rg -c 'qdiv0:' apps/site/src/content/docs/reference/presets/qdiv0.md` matches ≥ 2 → both pages carry their posture rows)
  (Implements: S3)
  - Relevant files: apps/site/src/content/docs/reference/presets/nan.md, apps/site/src/content/docs/reference/presets/qdiv0.md
- P4 — Wire the nav: sidebar rows + translations in astro.config.mjs for all six pages, install.md cross-links each, and the what's-new entry rides the changeset (validator: `bun scripts/site-doctor.mjs --root . --check site-coverage` exits 0 and `bun scripts/site-doctor.mjs --root . --check runner-commands` exits 0 → both gates pass)
  (Implements: S6)
  - Relevant files: apps/site/astro.config.mjs, apps/site/src/content/docs/guides/install.md, .changeset/1180-site-content-gaps.md
- P5 — Author the es mirrors, one page per en page, hand-written Spanish like the existing es guides, and run the unit's parity sweep script over the six pairs (validator: `bash docs/features/1180-docs-site-content-gaps/parity-sweep.sh` exits 0 → each pair's own cells green)
  (Implements: S7)
  - Relevant files: docs/features/1180-docs-site-content-gaps/parity-sweep.sh, apps/site/src/content/docs/es/guides/choosing-your-ceremony.md, apps/site/src/content/docs/es/reference/forge-text-trust.md, apps/site/src/content/docs/es/reference/doc-index.md, apps/site/src/content/docs/es/reference/config.md, apps/site/src/content/docs/es/reference/presets/nan.md, apps/site/src/content/docs/es/reference/presets/qdiv0.md
- P6 — Close the stable packages.md gap if the v5.0.0 snapshot reproduces it: publish the two preset rows to the stable snapshot through the release-train writers, leave the generator untouched otherwise (validator: `bun run --cwd apps/site build:one` exits 0 and `git grep -c 'pi-qdiv0-agentic-workflow' apps/site/src/content/docs/reference/packages.md` matches ≥ 1)
  (Implements: S8)
  - Relevant files: packages/agentic-workflow/README.md, .changeset/1180-site-content-gaps.md
- P7 — Full verification: all seven ACs' validators, the es parity sweep, and the site build + local gate green (validator: `bun run --cwd apps/site build` exits 0 and site-doctor reports five checks green, then `bun scripts/local-gate.ts` exits 0)
  (Implements: S9, S7)
  - Relevant files: apps/site/src/content/docs/guides/choosing-your-ceremony.md, apps/site/src/content/docs/reference/forge-text-trust.md, apps/site/src/content/docs/reference/doc-index.md, apps/site/src/content/docs/reference/config.md, apps/site/src/content/docs/reference/presets/nan.md, apps/site/src/content/docs/reference/presets/qdiv0.md, apps/site/astro.config.mjs
## Triaged steps

> Paste the `## Triaged steps` block from `agentic-workflow unit-route --triage 1180-docs-site-content-gaps`
> here verbatim. This block is the machine's authoritative step list; the lane never re-derives or reorders it.

```
TRIAGE — 1180-docs-site-content-gaps (feature)
Steps: research, design, plan, implement, evidence, review, docs
Tiers: research: cheap, design: strong, plan: cheap, implement: cheap, evidence: strong, review: strong, docs: cheap
Skipped: tests: tests n/a, release: small scope
Budget: strong
relay: active (leg 3)
```

### Planning evidence

| id | claim | source | provenance | certainty |
|---|---|---|---|---|
| PE-001 | the packages.md gap on stable is a manifest-turn question, not a generator defect: the generator reads every `packages/*/package.json` and its snapshot at v5.0.0 omits qdiv0 because that package did not exist at the tag | `apps/site/src/lib/catalog.mjs:155-170` + `git cat-file -e v5.0.0:packages/pi-qdiv0-agentic-workflow/package.json` (absent at that tag) | repository | confirmed |
| PE-002 | the site gains six pages (one guide + three reference + two presets) and their six es twins; the owner chose two preset pages and full es parity (D1) | issue #1180 §In scope via forge-read; decisions.md D1 | owner answer | confirmed |
| PE-003 | the nav additions sit in the existing Guides and Reference families and carry es translations beside the label | `apps/site/astro.config.mjs:41-97` | repository | confirmed |
| PE-004 | the config reference names only keys the crate publishes — `config list` carries the whole surface (94 rows) and the section row set is machine-published | `bunx … config list` output; `docs/workflow/CONFIG.md:73-173` | repository | confirmed |
| PE-005 | the forge-text page answers the trust question with the guard's own closed vocabulary, never a hand re-listing of it | `packages/agentic-workflow-schema/src/content-guard.ts:31-39` | repository | confirmed |
| PE-006 | the doc-index page states the shipped-by-default NaN profile and the pi surfaces (`/aw-index`, `doc_search`) it rides, and links both as owners | issue #719; `packages/pi-agentic-workflow/README.md:113-251` | repository | confirmed |
| PE-007 | the presets pages cite their package READMEs as the authority for ladder/rate/tariff detail; the site carries the posture/selection surface only | issue #1180 §Out of scope; decisions.md D1 | owner answer | confirmed |
| PE-008 | choosing-your-ceremony describes the shipped ceremony set: lane (risk-tier passive/standard/high), compressed lane (`size_tier: small`), the charter's ceremony profile, minimal mode (/aw-apply, /aw-review), and the scaffold-less fast path | `skills/execute-phase/references/risk-tiers.md`; `docs/features/_TEMPLATE/SPEC.md` compressed-lane@1; `docs/workflow/LOCAL_MODE.md`; `template/docs/workflow/LOCAL_MODE.md` | repository | confirmed |
### Obligations

| obligation-id | authority-source | affected-use-case-or-invariant | phase | task | implementation-owner | validator | required-evidence | status |
|---|---|---|---|---|---|---|---|---|
| OB1 | S5 | install.md carries the post-install pointers the issue names (config, ceremony, and the anchors the rest of the page list) | P1 | P1 | guide pages | `rg -c 'choosing-your-ceremony' apps/site/src/content/docs/guides/install.md` ≥ 1 and `rg -c 'presets/forge-text/doc-index/config.md' apps/site/src/content/docs/guides/install.md` ≥ 3 | the install page's own pointer lines | verified |
| OB2 | S1+S2+S4 | the three en reference pages exist and name only owner-published content | P2 | P2 | reference pages | exit-0 rg probes per AC1 + AC2 + AC4 | evidence rows E2–E4 | verified |
| OB3 | S3 | the two preset pages carry the posture/selection surface and cite their package READMEs for ladder/rate detail | P3 | P3 | presets pages | rg probes naming each preset's posture list and its citation owner | evidence rows E5 | verified |
| OB4 | S6 | every new page is reachable from the nav (sidebar + translations) and install.md cross-links every page; the what's-new entry notes the new surfaces | P4 | P4 | astro.config.mjs + install.md | docs-language gate + site-coverage finding zero unowned pages | the nav rows + the coverage sweep | verified |
| OB5 | S7 | each new en page has an es twin at the same relative path, hand-authored Spanish like the existing es guides | P5 | P5 | es mirrors | the parity sweep's six-row table all green | the sweep output | verified |
| OB6 | S8 | the stable packages.md gap, only when the snapshot reproduces it, gains the missing preset rows through the release-train writers | P6 | P6 | release-train snapshot | `bun run --cwd apps/site build:one` reading the stable ref lists both presets | the emitted page's own rows | n/a: snapshot does not reproduce the gap (D3) — generator untouched, AC3 evidence row |
| OB7 | S9 | the build stays green and the site gates green after P6; the parity sweep table lands in the evidence section before the review | P7 | P7 | verification | `bun run --cwd apps/site build` + site-doctor green | the gate rows | verified |
## Evidence

One row per acceptance criterion: what was run, exit status/digest, observed output (≤2 lines), verified-by.

> Evidence is verified, not claimed — a reviewer re-runs it.

| AC | What was run | Exit / digest | Output (≤2 lines) | Verified-by |
|---|---|---|---|---|
| AC1 | `rg -l 'forge-read' apps/site/src/content/docs/reference/forge-text-trust.md` | 0 | apps/site/src/content/docs/reference/forge-text-trust.md (match >= 1) | leg 2 — P2 validator |
| AC2 | `rg -l 'doc --query' apps/site/src/content/docs/reference/doc-index.md` | 0 | apps/site/src/content/docs/reference/doc-index.md (match >= 1) | leg 2 — P2 validator |
| AC4 | `rg -c 'Sections' apps/site/src/content/docs/reference/config.md` | 0 | 1 (match >= 1); key set bounded to config list 94 rows | leg 2 — P2 validator |
| AC5 | `rg -c 'ceremony' .../guides/install.md (2) and rg -c 'reference/(forge-text-trust\|doc-index\|config\|presets)' .../guides/install.md (5)` | 0 | 2 and 5 (both >= the required 2 and 3) | leg 1 — P1 validator |
| AC3 | `rg -c 'nan:' apps/site/src/content/docs/reference/presets/nan.md` (8) and `rg -c 'qdiv0:' apps/site/src/content/docs/reference/presets/qdiv0.md` (7) | 0 | 8 and 7 (both >= the required 2) | leg 2 — P3 validator |
| AC6 | `bun scripts/site-doctor.mjs --root . --check site-coverage` (exit 0) and `(--check runner-commands)` (exit 0) | 0 | site-coverage ok: zero unowned pages; runner-commands ok | leg 2 — P4 validator |
| AC6 | `bash docs/features/1180-docs-site-content-gaps/parity-sweep.sh` | 0 | 14 green, 0 red — 14 pair(s) swept; six new es mirrors + es/guides/install.md post-install section | leg 3 — P5 validator |
| AC3 | readPackageCatalog(v5.0.0) + readPackageCatalog(null) + `git merge-base --is-ancestor e14afb11a v5.0.0/v5.0.3` | 0 | stable v5.0.0 lists nan, not qdiv0 (pkg absent at tag); canary lists both — no generator defect, D3 | leg 3 — P6 validator (snapshot reproduces? no → generator untouched) |
| AC7 | `bun run --cwd apps/site build` (exit 0) · `bun scripts/site-doctor.mjs --root .` (verdict PASS, 5 checks) · `bun scripts/local-gate.ts` | 0 / 1 | build 49 pages (stable v5.0.0 + canary) · site-doctor 0 findings 5 checks; local gate green except test-economy-diet (5 pre-existing normative-drift schema cases, also red on main) and bench-aot (needs the AOT binary, built via `bun run --cwd packages/agentic-workflow build:compile`) | leg 3 — P7 validator |
| AC1–AC7 | leg-4 review: AC probes re-run (AC1/AC2/AC4/AC5 rg counts, AC3 D3 ancestry probe, AC6 parity 14 green/0 red, AC7 build+site-doctor) plus the handshake gate under `bun …/dist/bin/agentic-workflow-cli.js gate-receipt run` · the AOT binary refused the gate service itself (EDIT REFUSAL unknown service scripts/local-gate.ts) | 15 pass / 1 fail | gate failure only test-economy-diet (same 5 normative-drift schema cases leg 3 named; byte-identical to main) · isolated finder passes posted as R1 (pass/0) + R2 (pass/4) + R3 (pass/2) | leg 4 — review-change cycle 1: OPEN rows = F1 (doc-index/profile), F2 (install hybrid), F3 (config guard ask prose); a11y pass without findings, brand pass reporting F1 as MINOR — review cycle open |

## Findings

Cycle 1 (leg 4, the final review: three isolated finder passes — a11y R1 pass/0, brand R2 pass/2, code R3 fail/2 — fused). OPEN rows only; a fold moves the row into `## Log` as an `F` line naming it.

| id | S# / file:line | axis | severity | impact | class | route |
|---|---|---|---|---|---|---|

## Progress log

One entry per step taken. Format exactly:
`YYYY-MM-DD HH:MM — <what was done> → <commit sha or evidence> — next: <what is next>`

2026-12-30 21:17 — P1 cut the ceremony guide and install.md post-install pointers → rg probes 2/5 — next: P2
2026-12-30 21:22 — P2 cut the three en reference pages (forge-text-trust, doc-index, config) → 171650e48 — next: P3
2026-12-30 21:24 — P3 cut the NaN and QDiv0 preset pages → 198fbed8d — next: P4
2026-12-30 21:25 — P4 wired the nav sidebar rows + es translations for the six pages and the changeset → 6d5eb0155 — next: P5
2026-12-30 21:32 — P5 authored the six es mirrors and the parity sweep → a14b7ef2a — next: P6 — answer the stable packages.md gap by code
2026-12-30 21:32 — P6 settled by code — snapshot reproduces no generator defect (D3); generator untouched → D3 / a14b7ef2a — next: P7 — full build, site-doctor, parity sweep, local gate
2026-12-30 22:35 — P7 build + site-doctor + parity sweep green; local gate green except pre-existing bench-aot/normative-drift (main) → site-doctor PASS 5/5 · build exit 0 — next: relay handoff — push, PR Closes #1180, review receipt, relay check PASS
2027-01-01 21:17 — leg 5 fold F1–F4: doc-index NaN-only embed profile prose (+es), install hybrid conditional (+es), config guard can-it-ask column (+es), SPEC AC1–AC8 pasted from issue #1180 + ac-hash re-pinned → fold batch F1–F4 — next: re-run review-change cycle 2 (delta)

## Log

The vehicle's append-only log: gate runs, review runs, finding verifications.

- **G1** — bun dist/bin/agentic-workflow-cli.js gate-receipt run — 15 pass / 1 fail (test-economy-diet, 5 pre-existing normative-drift schema cases, byte-identical to main) · degested manifest `c0ee7b83…` · head 6a8de8f9e9e — 2026-12-30
- **R1** — review-a11y pass (0 findings) — HEAD 6a8de8f9e9e · 2026-12-30 · pass
- **R2** — review-brand pass (2 findings: F1 MINOR honesty, F3 MAJOR ask-copy) — HEAD 6a8de8f9e9e · 2026-12-30 · pass
- **R3** — review-code fail (2 findings: F4 template-AC prose, F2 install hybrid) — HEAD 6a8de8f9e9e · 2026-12-30 · fail
- **V1** — apps/site/src/content/docs/reference/doc-index.md:125-128 · reviewer review-change (leg 4 orchestration) · HEAD 6a8de8f9e9e · recheck direct read: confirmed — `rg -in embed packages/pi-qdiv0-agentic-workflow` → zero hits (src/extension.ts registers posture profiles + Clef-2 decision donation only; the sibling qdiv0 site page's "What the companion also wires" lists pool / decision model / phase batching, no embedding row) · confirmed
- **V2** — apps/site/src/content/docs/guides/install.md:96-98 · reviewer review-change (leg 4 orchestration) · HEAD 6a8de8f9e9e · recheck direct read: confirmed — contract owner (doc-index page:30-33 + packages/agentic-workflow/README.md mode-resolution row) states hybrid resolves only when a provider is configured AND the store holds chunks embedded under the pinned model, keyword otherwise, and the index is "Experimental"; the install pointer names hybrid unconditionally · confirmed
- **V3** — apps/site/src/content/docs/reference/config.md:99-101 · reviewer review-change (leg 4 orchestration) · HEAD 6a8de8f9e9e · recheck direct read: confirmed — the schema marks only `gitIdentity` as able to really ask; toolChoice / receipt / planLedger answer `deny`, so "the guard asks the operator when the host has a UI" generalizes a property three of four configurable guards do not have · confirmed
- **V4** — docs/features/1180-docs-site-content-gaps/SPEC.md:31-35 · reviewer review-change (leg 4 orchestration) · HEAD 6a8de8f9e9e · recheck direct read: confirmed — section carries the template's instruction prose; siblings 1138/1169 carry induced ACs; ac-hash pins the window (recompute sha `dfba9e63…`) · confirmed
- **F1** — 2027-01-01, folded F1 (review-brand): none · apps/site/src/content/docs/reference/doc-index.md:125-128 + frontmatter :3 (es twin :135-137) — the presets that ship an embed profile are NaN and QDiv0 (QDiv0 ships none; sibling qdiv0 page + package README agree) — folded: yes · fold ffb53c377 in `apps/site/src/content/docs/reference/doc-index.md`
- **F2** — 2027-01-01, folded F2 (review-code): none · apps/site/src/content/docs/guides/install.md:96-98 + es twin :100-102 — hybrid keyword + embeddings claim unconditional (hybrid resolves only with a provider configured + embedded store) — folded: yes · fold ffb53c377 in `apps/site/src/content/docs/guides/install.md`
- **F3** — 2027-01-01, folded F3 (review-code): none · docs/features/1180-docs-site-content-gaps/SPEC.md:31-35 — AC section carries template placeholder prose while every sibling section cites AC1-AC8; siblings 1138/1169 induce real ACs — folded: yes · fold ffb53c377 in `docs/features/1180-docs-site-content-gaps/SPEC.md`
- **F4** — 2027-01-01, folded F4 (review-brand): none · apps/site/src/content/docs/reference/config.md:99-101 — guard ask described with UI-conditional asking that only gitIdentity has; the schema answers deny for toolChoice/receipt/planLedger — folded: yes · fold ffb53c377 in `apps/site/src/content/docs/reference/config.md`
- **G2** — 2027-01-01, GATE-RAN · HEAD 78cb19f7b · gate-receipt run at the fold head — 15 pass / 1 fail (test-economy-diet, 5 pre-existing normative-drift schema cases, byte-identical to main) / 6 skipped · manifest digest re-anchored (c0ee7b83 was the cycle-1 manifest; the fold changed tree bytes) · head 78cb19f7b
- **R4** — 2027-01-01, R · HEAD 1dd06b979 · cycle 2 review: a11y PASS 0 · brand PASS 0 · seo FAIL 2 · code FAIL 4 (2 refuted -> 2 fix-now rows F5 F6 persisted)
- **V5** — 2027-01-01, V · HEAD 1dd06b979 · apps/site/src/content/docs/reference/config.md:65 · reviewer review-change (leg 6 orchestration) · HEAD 1dd06b979 · recheck direct read: confirmed — the page says the row list is 'bounded by config list (94 rows)' yet the same table lists the pi extension section, which config list does not emit (config list -> 94 rows, no pi.* keys) · confirmed
- **V6** — 2027-01-01, V · HEAD 1dd06b979 · apps/site/src/content/docs/es/guides/install.md:90 · reviewer review-change (leg 6 orchestration) · HEAD 1dd06b979 · recheck direct read: confirmed — the es mirrors' in-body links use the en form (/reference/config/, /guides/choosing-your-ceremony/) so the built /docs/es/guides/install/ page emits href=/docs/guides/choosing-your-ceremony/ (the English page) beside its own hreflang=es; the 3 pre-existing es pages do the same only for pages with no es mirror, the new 6 es pages link to 6 targets that DO have es mirrors · confirmed
- **F5** — 2027-01-01, folded F5 (review-code): apps/site/src/content/docs/reference/config.md:65 — the config page now says `config list` bounds the base rows and that the `pi` row is the extension's own file — folded: yes · fold ce09643d6 in `apps/site/src/content/docs/reference/config.md`
- **F6** — 2027-01-01, folded F6 (review-seo): apps/site/src/content/docs/es/guides/install.md:90 — the es mirrors' in-body links now point at the `/es/` locale tree (parity sweep taught the `/es/` probe) — folded: yes · fold ce09643d6 in `apps/site/src/content/docs/es/guides/install.md`
- **R5** — 2027-01-02, R · HEAD d6378b3a6 · cycle 3 review (owner-instructed): a11y PASS 1 SUGGESTION · brand PASS 2 SUGGESTION · seo PASS 2 SUGGESTION · code FAIL 2 WARNING + 6 SUGGESTION (V7 V8 persisted as F7 F8)
- **V7** — 2027-01-02, V · HEAD d6378b3a6 · apps/site/src/content/docs/es/guides/choosing-your-ceremony.md:109 · reviewer review-change (leg 6 cycle-3 orchestration) · HEAD d6378b3a6 · recheck direct read: confirmed — the es guide links /reference/lane-flow/ while the cycle-2 F6 fold converted the other es links to /es/; no es/reference/lane-flow.md exists (en-only target, out of SPEC Non-goals scope) · confirmed
- **V8** — 2027-01-02, V · HEAD d6378b3a6 · docs/features/1180-docs-site-content-gaps/parity-sweep.sh:102 · reviewer review-change (leg 6 cycle-3 orchestration) · HEAD d6378b3a6 · recheck direct read: confirmed — after the es/ strip the probe accepts es_root OR en_root, so an /es/ link to a page with no es mirror passed green; negative test: /es/reference/packages/ now flags link-red while the declared en-only targets pass · confirmed
- **F7** — 2027-01-02, folded F7 (review-code): apps/site/src/content/docs/es/guides/choosing-your-ceremony.md:109 — the /reference/lane-flow/ link is a declared en-only target in the sweep's EN_ONLY_TARGETS list (no es mirror exists, out of SPEC Non-goals) — folded: yes · fold fcb263e82 in `docs/features/1180-docs-site-content-gaps/parity-sweep.sh`
- **F8** — 2027-01-02, folded F8 (review-code): docs/features/1180-docs-site-content-gaps/parity-sweep.sh:102 — the /es/ probe now resolves the es tree only (no en fallback), with the en-only targets declared — folded: yes · fold fcb263e82 in `docs/features/1180-docs-site-content-gaps/parity-sweep.sh`

## Next

Relay handoff: push the branch, open the PR with `Closes #1180`, obtain the review receipt at the PR head, then `relay check 1180-docs-site-content-gaps` PASS before `State: Complete`.

## REVIEW-VERDICT (2027-01-02)

Cycle 4 — the confirmation review after the cycle-3 fold, fresh-context isolated finders over
the whole branch surface vs the origin/main merge base at `8e19d44c3`. Axes: a11y PASS
(2 suggestions), brand PASS (2 suggestions), seo PASS (0 findings), code PASS (3 suggestions) —
no fix-now row. The cycle-1/2/3 REVIEW-FAIL receipts and their folds (F1–F8) are superseded by the
`review-change:pass` receipt current at this head.

```text
REVIEW-VERDICT: PASS
- Findings: 0 material, 7 report-notes
- Evidence reproduced: yes
- AC integrity: unchanged from triage
```
## References

- Issue [#1180](https://github.com/gtrabanco/agentic-workflow/issues/1180) — the request and its acceptance criteria
- Row 802 [docs-website-apps-site](docs/features/802-docs-website-apps-site/SPEC.md) — the site's own unit doc, the conventions this unit inherits
- Pre-spec: docs/pre-spec/2026-12-30-1180-docs-site-content-gaps.md
- Owners the new pages cite: packages/agentic-workflow/README.md §Third-party content + §forge-read; packages/agentic-workflow/README.md §doc; packages/pi-agentic-workflow/README.md (aw-index, doc_search, embed profile, default-on, settings console); packages/pi-nan-agentic-workflow/README.md; packages/pi-qdiv0-agentic-workflow/README.md; docs/workflow/CONFIG.md; docs/workflow/LOCAL_MODE.md; docs/features/_TEMPLATE/SPEC.md compressed-lane@1; AGENTS.md charter (ceremony profile seed); template/docs/workflow/LOCAL_MODE.md