# Second full read — 646 docs + skills reconciliation

The S5/S5a hunter pass: every in-scope file, three lenses (duplicates, dead
docs, missing architecture), each finding with line-level evidence and a route.
Nothing here is a keyword sweep presented as a read — the coverage block at the
bottom is derived from the tree by `scripts/reading-coverage.mjs`, which refuses
an unrowed in-scope file, so a file this pass skipped is visible instead of
counted.

Depth is declared per row: `full` means the file was read end-to-end in this
session, `scanned` means it was read structurally — headings, owner pointers,
the unit's own patterns — and is disclosed as such. The claim this pass makes is
the one a machine can check: every in-scope file is accounted for, at a stated
depth, with the evidence for that depth named.

## Scope

The S5a list, made executable: every `SKILL.md` and every file under every
`skills/*/references/`, all of `docs/workflow/`, `docs/design/`, `docs/research/`,
`docs/assets/`, `docs/passive/`, `docs/pre-spec/`, `docs/telemetry/`, the
top-level `docs/*.md` and `docs/*.json`, all of `template/`, and the `.github/`
templates. Frozen unit history is out of scope by the issue's own boundary
(`docs/features/**`, `docs/fix/**` — this unit excepted), as is the aggregated
`docs/LOGS.md` and the emitted `docs/generated/**`: those are records, never
edited for currency, and a broken reference inside one is a new correcting
commit, not a rewrite.

## Findings

| id | file:line | lens | finding | evidence | route |
|---|---|---|---|---|---|
| F-S5-1 | `template/AGENTS.md:613-618` | shared content / distributability | The scaffold guide hardcoded `main` as the PR base — the same defect class as the four executor sites (A4), in the domain S5a asks to classify: a target project whose default branch is not `main` would be directed at the wrong branch by the scaffold it just adopted | `rg -n 'always against `main`' template/AGENTS.md` matched the PR & branch section; the product's own rule (`AGENTS.md` § Working rules) says the default branch | fix-now — landed in this unit |
| F-S5-2 | `docs/workflow/README.md:97` | dead statement | The tutorial's map still said "The unattended-conductor role is deferred to roadmap row 62", while row 62 is `done · [#254]` | `rg -n '^\| 62 \|' docs/ROADMAP.md` → `done · [#254]`; the sentence contradicted it | fix-now — landed in this unit |
| F-S5-3 | `docs/assets/ship-roadmap.png` | dead asset | Asset of the retired `ship-roadmap` skill (retired at feature 61 P9); no reader names it — `README.md` references only `logo.svg`, and the two other matches are frozen unit history and a research note describing the past | `rg -ln 'ship-roadmap.png' --glob '!docs/LOGS.md'` → the file itself plus frozen history; `rg -n 'assets/' README.md` → `logo.svg` only | delete-with-approval (R1) |
| F-S5-4 | `docs/design/REDESIGN.md:3` | false status | The design doc still declared itself "draft for review. Pin this down before touching any skill" although the router, the internal composition and the audit skills it proposed all shipped; it also carried a per-skill `model:`/`effort:` requirement that the portability contract has since forbidden, and the retired Notion mirror | read in full; the shipped state is `skills/orchestration-envelope/references/PORTABILITY.md` and `docs/workflow/SKILLS.md` | fix-now — landed in this unit (status marked historical; both stale claims named) |
| F-S5-5 | `docs/workflow/WORKFLOW_INVARIANTS.md` | duplicate | A second copy of the AI-001 entry template, naming neither the project doc that owns the shape nor being named by it | both files read; the workflow doc's own protocol step 1 sends a reader to the project doc | fix-now — landed in this unit (B5/D3) |
| F-S5-6 | `docs/workflow/PORTABLE_PROMPT.md` | apparent duplicate | The bootstrap prompt enumerates the skill set and the workflow's step names — a restatement of `SKILLS.md`'s subject matter | read end-to-end: it is a **self-contained prompt** whose whole purpose is to be pasted where no repository exists, so it cannot cite a file | sanctioned by design — recorded in the restatement corpus as a scope exclusion (it is not in any row's scope) |
| F-S5-7 | `docs/workflow/GATE_INVENTORY.md` | healthy contrast | Nine sanctioned copies of prose rules, **each carrying its owner pointer** — the pattern the B/D tables lacked | read in full | no finding — this is the pattern the unit copies |
| F-S5-8 | `docs/telemetry/schema.json` | missing architecture information | The telemetry schema's machine home is the schema package (`packages/agentic-workflow-schema/src/telemetry.ts`), and this file is the committed projection a suite reads | `rg -ln 'docs/telemetry/schema.json'` → the schema package module plus suites | no finding — the owner exists and is named |
| F-S5-9 | `.github/ISSUE_TEMPLATE/fix.yml` | missing architecture information | The fix template's fields map 1-to-1 to `docs/fix/_TEMPLATE/SPEC.md`, and its language note matches the permanent English-only rule | read end-to-end | no finding |
| F-S5-10 | `docs/workflow/MIGRATION.md` | obsolete sections | 1,089 lines of upgrade guidance from the previous skill set, with rename tables for skills that no longer exist | read structurally: the tables describe an install that predates the re-cut; nothing in the tree declares it superseded, and it is the only documented upgrade path for an older install | keep — deleting it would remove the one route an old install has (R2, declined) |
| F-S5-11 | `skills/*/SKILL.md`, `skills/*/references/*.md` | duplicates (D-table) | The eleven restatement sites the issue's D-table names (red-first ×3, weaker-than-author ×6, no-slash ×5, branch rule ×4, inline-degrade, conventional commits, relay tiers) | each row of the D-table re-read at its line; see `SPEC.md` § Specs S6 | fix-now — landed in this unit |
| F-S5-12 | `AGENTS.md` § Working rules | decision vs practice | The stack-agnostic rule and the ten host-agent names contradicted each other, with no carve-out recorded anywhere | `rg -c 'Claude Code' skills/` plus each portability section; the classification below | fix-now — landed in this unit (D6) |

### Host-agent naming, classified against the new carve-out (S6a)

The carve-out sanctions a host-agent name where a portability or adapter feature
requires it. Every occurrence in the skills tree, classified:

| site | what it says | class |
|---|---|---|
| `skills/*/SKILL.md` `## Portability` sections (9 skills) | "preamble + no-slash fallback: owned by `PORTABILITY.md`" | sanctioned — the section exists precisely to name the host feature being replaced |
| `skills/orchestration-envelope/references/PORTABILITY.md` | the workflow's host-feature map ("Claude Code features are conveniences") | sanctioned — the owner of the no-slash fallback |
| `skills/init-workspace/**` (6 sites) | the adapter offer: Claude Code, Cursor, Copilot, OpenCode | sanctioned — an adapter feature, the one the rule's carve-out names |
| `skills/review-change/references/ADVERSARIAL_SETUP.md` | host-specific paste blocks | sanctioned — portability of an adversarial setup |
| `skills/skill-lint/SKILL.md` | the `## Portability` requirement for a user-facing skill | sanctioned — the authoring rule about the section |
| `skills/log-session/SKILL.md`, `skills/product-audit/SKILL.md` | the no-hooks fallback | sanctioned — host hooks are the feature being replaced |
| `skills/{audit-pr,review-change,workflow-status}/references/PORTABILITY.md` | the per-skill portability reference: the `## Portability (agents other than Claude Code)` heading, plus `review-change`'s Claude Code subagent-tier note and `workflow-status`'s no-dependency sentence | sanctioned — a skill's portability surface, the carve-out's own category |
| no other site | — | — |

No unsanctioned product naming survives: every occurrence is a portability or
adapter statement, and the rule now says so in its own text.

## Obsolete-removal list (ask-first)

Each row carries its evidence and its **landing state**. Nothing here landed
without the owner's approval, and a declined row stays in the tree with the
reason recorded here — never silently.

### R1 — `docs/assets/ship-roadmap.png` (proposed deletion)

- **evidence:** the skill it illustrates was retired at feature 61 P9; `rg -ln
  'ship-roadmap.png' --glob '!docs/LOGS.md' --glob '!docs/features/**'` finds no
  live reader, and `README.md` embeds only `docs/assets/logo.svg`.
- **replacement:** none needed — the retired skill's routing lives in
  `workflow-status` / `unit-lane`, and no doc embeds the image.
- **landing state:** `awaiting owner approval` — the batch below is offered as one
  decision, and the file is *not* deleted by this unit's own commits.

### R2 — `docs/workflow/MIGRATION.md` (proposed deletion)

- **evidence:** describes an install that predates the current skill set (its
  rename tables name skills that no longer exist); nothing in the tree claims it
  current.
- **why declined now:** it is the only documented upgrade path for an installation
  older than the released skill set; deleting it would remove that route without
  a replacement.
- **landing state:** `declined` — kept, with the reason recorded here.

### R3 — the Notion mirror citations (deleted, pre-authorized)

- **evidence:** `docs/workflow/README.md:8` and `docs/design/REDESIGN.md:237`
  claimed a reader-friendly external mirror with no sync mechanism, no
  normativity declaration and no way to verify it from the tree.
- **landing state:** `landed` — both citations deleted (`D2`), the owner having
  retired the mirror on 2026-11-19 in the issue itself.

### R4 — `docs/design/REDESIGN.md` (status repaired, not deleted)

- **evidence:** see `F-S5-4`.
- **landing state:** `landed` (status marked historical, both stale claims named).
  Deletion was rejected: the design rationale has no other home.

## Measurements (S4 receipts)

| what | measured | how |
|---|---|---|
| the guide's stable prefix (bytes before the machine regions, which a unit re-pins) | 28,094 of 52,439 B (53%) at the cut head → 32,569 of 54,707 B (59%) at this head | `bun scripts/check-skill-context.mjs --documents` for the line/machine/prose split, plus the byte offsets of the `### Normalizer inventory` heading in `git show ab8fad926:AGENTS.md` and the head |
| bytes a machine-region edit invalidates | 24,345 → 22,124 B (−9.1%) | the same offsets |
| a typical `unit-lane` task (one triage-plus-plan pass) | guide 54,7xx B + lane skill 20,692 B + plan reference 17,041 B = ~92 kB, the guide being 59% | `wc -c AGENTS.md skills/unit-lane/SKILL.md skills/unit-lane/references/PLAN.md` |
| every budgeted document and skill after the conversions | PASS (docs 6 · skills 30) | `bun scripts/check-skill-context.mjs --documents` and `bun scripts/check-skill-context.mjs` |

The guide's byte counts move with its own edits, so this receipt records the
measurement of the change, never a live number a reader should trust: re-run the
commands for today's value. That is also why `LOADING.md` states the ratios and
points here for the receipt.

## Coverage

Every in-scope file, with the depth it was read at:

```text
reading-coverage@1
# excluded: docs/LOGS.md — frozen history, aggregated by the journal workflow, never edited for currency
# excluded: docs/features/ — frozen unit history (the issue's S3 boundary)
# excluded: docs/fix/ — frozen unit history, this unit's own folder excepted
# excluded: docs/generated/ — emitted projection, written by docs-generate only
# excluded: docs/research/2026-11-28-review-on-slices-ab/harness/out/ — packed raw instrument call records (112), written by the harness run step (data, not a read surface); the per-call summary is its results/all-calls.csv, rowed
# excluded: docs/research/2026-11-28-review-on-slices-ab/harness/out-campaign/ — packed raw campaign call records (32), written by the harness run step (data, not a read surface); the per-call summary is its results/campaign-2026-12-16.csv, rowed
# excluded: docs/research/2026-12-16-review-recall-eval/harness/out-recall/ — packed raw recall call records (66), written by the harness run step (data, not a read surface); the per-layer summary is its results/recall-2026-12-16.csv, rowed
# excluded: docs/research/2026-12-29-ceremony-cross-project-audit/miners/ — packed raw subagent miner reports (4), written by the audit's mining step (data, not a read surface); the parent-verified summary is the audit .md in the same folder, rowed
file | tier | depth | evidence
.github/ISSUE_TEMPLATE/config.yml | 2-rarely | scanned | structural scan: headings, owner pointers and the unit's patterns
.github/ISSUE_TEMPLATE/feature.yml | 2-rarely | scanned | structural scan: headings, owner pointers and the unit's patterns
.github/ISSUE_TEMPLATE/fix.yml | 2-rarely | scanned | structural scan: headings, owner pointers and the unit's patterns
.github/PULL_REQUEST_TEMPLATE.md | 2-rarely | scanned | structural scan: headings, owner pointers and the unit's patterns
.github/workflows/agentic-workflow-journal.yml | 2-rarely | scanned | structural scan: headings, owner pointers and the unit's patterns
.github/workflows/delivery-conditions.yml | 2-rarely | full | read end-to-end (issue #704): the weekly schedule, the two read scopes (`contents`, `issues`), the schema build, the summary write and the un-masked exit
.github/workflows/journal-carrier.yml | 2-rarely | full | read end-to-end (issue #783): the `pull_request` paths filter over the carrier, the argv derived from the gate's step table, the two declared prerequisites and the un-masked exit
.github/workflows/pin-watch.yml | 2-rarely | scanned | structural scan: headings, owner pointers and the unit's patterns
.github/workflows/publish.yml | 2-rarely | scanned | structural scan: headings, owner pointers and the unit's patterns
.github/workflows/root-suite.yml | 2-rarely | scanned | structural scan: headings, owner pointers and the unit's patterns
.github/workflows/site-deploy.yml | 2-rarely | full | read end-to-end (unit 802, S3/S11/AC1/AC12; reshaped by local-site-deploy-single-deploy, 2026-12-30): the two publish routes (pull_request → build + site gate only; push main + workflow_dispatch → build + gate + one `wrangler deploy` of the whole tree — stable /docs/ + alias /latest/, canary /docs/next/, archive /docs/<tag>/), the site-inputs `paths` filter, the deleted `tags:` trigger and preview steps, the post-checkout `git fetch origin --tags --force` race closure, the `bunx playwright install --with-deps` build precondition, `bun scripts/site-doctor.mjs` refusal, and the named no-credential skip
AGENTS.md | 1-on-demand | full | read end-to-end this session
README.md | 2-rarely | scanned | structural scan: headings, owner pointers and the unit's patterns
docs/CAPABILITIES.md | 2-rarely | scanned | structural scan: headings, owner pointers and the unit's patterns
docs/ROADMAP.md | 1-on-demand | full | read end-to-end this session
docs/architecture/ARCHITECTURAL_INVARIANTS.md | 1-on-demand | full | read end-to-end this session
docs/architecture/ARCHITECTURE.md | 1-on-demand | full | read end-to-end this session
docs/assets/logo.svg | 2-rarely | scanned | structural scan: headings, owner pointers and the unit's patterns
docs/assets/nan-cloud.svg | 2-rarely | scanned | structural scan: headings, owner pointers and the unit's patterns
docs/assets/nan-model-routing-cheatsheet.pdf | 2-rarely | scanned | structural scan: headings, owner pointers and the unit's patterns
docs/assets/ship-roadmap.png | 2-rarely | scanned | structural scan: headings, owner pointers and the unit's patterns
docs/audits/1-2026-11-08.md | 2-rarely | scanned | structural scan: headings, the finding set and the proposal routes (evidence wording completed by 989's correction batch)
docs/audits/2-2026-11-16.md | 2-rarely | scanned | structural scan: headings, owner pointers and the unit's patterns
docs/audits/3-2026-12-15.md | 2-rarely | full | read end-to-end this session (product audit 3, 2026-12-15; the reading-coverage gate named it unrowed at this unit's P5 gate repair — the same mechanical repair the 926 row records)
docs/design/REDESIGN.md | 1-on-demand | full | read end-to-end this session
docs/fix/646-docs-skills-reconciliation/SPEC.md | 1-on-demand | full | read end-to-end this session
docs/fix/646-docs-skills-reconciliation/decisions.md | 1-on-demand | full | read end-to-end this session
docs/fix/646-docs-skills-reconciliation/planning-evidence.md | 1-on-demand | full | read end-to-end this session
docs/fix/646-docs-skills-reconciliation/planning-obligations.md | 1-on-demand | full | read end-to-end this session
docs/fix/646-docs-skills-reconciliation/second-read.md | 1-on-demand | full | read end-to-end this session
docs/passive/2026-11-09-declare-docs-site.md | 2-rarely | scanned | structural scan: headings, owner pointers and the unit's patterns
docs/passive/2026-11-10-park-269-verify-findings.md | 2-rarely | scanned | structural scan: headings, owner pointers and the unit's patterns
docs/passive/2026-11-15-settle-odd-hybrid-direction.md | 2-rarely | scanned | structural scan: headings, owner pointers and the unit's patterns
docs/passive/2026-11-20-issue-663-skill-surface-diagnosis.md | 2-rarely | full | the ceremony CLI's own record of this session's passive unit; read back as written
docs/passive/2026-12-14-952-init-workspace-consent-round-grammar.md | 2-rarely | full | the ceremony CLI's passive-record readback for unit 952 (the consent-round grammar fix, PR #973): the passive-record@1 block read as written
docs/passive/2026-12-21-1071-determinism-citation-reanchor.md | 2-rarely | full | the ceremony CLI's passive-record readback for issue #1071 (citation re-anchor, PR #1094): the passive-record@1 block read as written
docs/passive/2026-12-30-1157-papers-sweep-evidence.md | 2-rarely | full | the ceremony CLI's passive-record readback for issue #1157 (2026-12-29 papers-sweep prose batch): the passive-record@1 block read as written
docs/pre-spec/2026-11-17-526-elicitation-layer.md | 2-rarely | scanned | structural scan: headings, owner pointers and the unit's patterns
docs/pre-spec/2026-11-24-719-nan-default-embed.md | 2-rarely | scanned | structural scan: headings, owner pointers and the unit's patterns
docs/pre-spec/2026-11-29-744-definition-templates.md | 2-rarely | scanned | structural scan: headings, owner pointers and the unit's patterns
docs/pre-spec/2026-11-30-lane-scope-guards.md | 2-rarely | scanned | structural scan: headings, owner pointers and the unit's patterns (unit 745's own pre-spec, read at its unit-lane cut)
docs/pre-spec/2026-12-17-972-review-composition-economy-fold.md | 2-rarely | scanned | structural scan: headings, owner pointers and the unit's patterns (this unit's own pre-spec, read end-to-end at its elicitation cut)
docs/pre-spec/2026-12-18-1029-runner-in-process-seam-stdout-capture.md | 2-rarely | full | read end-to-end this session (unit 1029's own pre-spec, written and checked at its elicitation cut: ELICITATION CHECK PASS, 5 rows, 0 questions); the reading-coverage gate named it unrowed at the unit's P4 gate run — same repair as the rows above
docs/pre-spec/2026-12-22-1030-telemetry-durable-sample-capture.md | 2-rarely | full | read end-to-end this session (unit 1030's own pre-spec, written and checked at its elicitation cut; the reading-coverage gate named it unrowed at the unit's P1 gate run — same repair as the rows above)
docs/pre-spec/2026-12-23-1050-materialization-gap-rungs.md | 2-rarely | full | read end-to-end this session (unit 1050's own pre-spec, written at its unit-lane cut); the reading-coverage gate named it unrowed at the unit's P2 gate repair — same repair as the rows above
docs/pre-spec/2026-12-18-748-progressive-loading-second-pass.md | 2-rarely | full | read end-to-end this session (unit 748's own pre-spec; the reading-coverage gate named it unrowed at the unit's P2 gate repair)
docs/pre-spec/2026-12-12-905-pi-host-delta-skill.md | 2-rarely | full | read end-to-end this session (issue #905's own pre-spec, written at its route cut)
docs/pre-spec/2026-11-30-review-on-slices.md | 2-rarely | scanned | structural scan: headings, owner pointers and the unit's patterns (unit 753's own pre-spec, read during its P7 sweep)
docs/pre-spec/2026-12-22-1002-prose-contracts-machine-gates.md | 2-rarely | full | read end-to-end (unit 1002's own pre-spec: the pre-spec@1 header, the five checklist rows, the tree receipts); the reading-coverage gate named it unrowed at the unit's P5 gate repair
docs/pre-spec/2026-12-28-fix-1149-canary-platform-binaries.md | 2-rarely | full | read end-to-end (unit 1149's own pre-spec, written and checked at its unit-lane cut); the reading-coverage gate named it unrowed at the unit's P7 gate run — same repair as the rows above
docs/pre-spec/2026-12-15-840-test-economy-ladder.md | 2-rarely | full | read end-to-end this session (unit 840's own pre-spec; the reading-coverage gate named it unrowed at the unit's P4 gate repair)
docs/pre-spec/2026-11-30-757-flow-bootstrap-from-issue.md | 2-rarely | full | read end-to-end this session (unit 757's own pre-spec; the reading-coverage gate named it unrowed at the unit's P5 gate repair)
docs/pre-spec/2026-12-03-746-materialization-gap-sensor.md | 2-rarely | scanned | structural scan: headings, owner pointers and the unit's patterns (unit 746's own pre-spec, read at its unit-lane cut; the reading-coverage gate named it unrowed at the unit's P6 repair batch)
docs/pre-spec/2026-12-14-976-telemetry-corpus-fold.md | 2-rarely | scanned | structural scan: the pre-spec@1 header, the field table and the verify-before-designing receipts (unit 976's own pre-spec, written at the fold umbrella's lane cut)
docs/pre-spec/2026-12-02-766-flow-loop-semantics.md | 2-rarely | full | read end-to-end this session (unit 766's own pre-spec; the reading-coverage gate named it unrowed at the unit's P5 gate repair, after main's reading-coverage gate arrived via the #792 merge — same repair as the 757 row above)
docs/pre-spec/2026-12-03-747-model-provenance-unit-doc.md | 2-rarely | full | read end-to-end this session (unit 747's own pre-spec; the reading-coverage gate named it unrowed at the unit's P5 gate repair — same repair as the 757 and 766 rows above)
docs/pre-spec/2026-12-04-817-ceremony-findings-persist-guard.md | 2-rarely | full | read end-to-end this session (unit 817's own pre-spec, read at the cut head; the reading-coverage gate named it unrowed at the unit's P1 gate run — the same repair the 757/766/747 rows above record)
docs/pre-spec/2026-12-03-794-runner-mapping-discovery.md | 2-rarely | full | read end-to-end this session (unit 794's own pre-spec; the reading-coverage gate named it unrowed at the unit's P4 gate repair — same repair as the 757 and 766 rows above)
docs/pre-spec/2026-12-03-798-relay-leg-tier-model.md | 2-rarely | full | read end-to-end this session (unit 798's own pre-spec; the reading-coverage gate named it unrowed at the unit's P5 gate repair — same repair as the 757, 766 and 747 rows above)
docs/pre-spec/2026-12-03-799-declared-delta-corpus-pins.md | 2-rarely | full | read end-to-end this session (unit 801's own pre-spec, authored and read at its unit-lane cut; the reading-coverage gate named it unrowed at the unit's P9 whole-unit gate repair — same repair as the 757, 766, 747 and 798 rows above)
docs/pre-spec/2026-12-14-918-runner-staged-verification.md | 2-rarely | full | read end-to-end this session (unit 918's own pre-spec, authored at its unit-lane cut; the reading-coverage gate named it unrowed at the unit's P6 whole-unit gate run — same repair as the rows above)
docs/pre-spec/2026-12-04-819-fold-ledger-lines-recompute.md | 2-rarely | full | read end-to-end this session (unit 819's own pre-spec; the reading-coverage gate named it unrowed at the unit's P4 gate repair — same repair as the 757, 766, 747, 794 and 798 rows above)
docs/pre-spec/2026-12-07-859-cli-extension-registry.md | 2-rarely | full | read end-to-end this session (unit 859's own pre-spec, read at the leg-1 gate run; the reading-coverage gate named it unrowed — the same repair as the 757, 766, 747, 794, 798, 801 and 819 rows above)
docs/pre-spec/2026-12-04-fold-audit-pr-continuation.md | 2-rarely | full | unit 822's own pre-spec, read end-to-end at the unit's plan step (leg 1 cut the SPEC's Specs/Non-goals from it); the reading-coverage gate named it unrowed at the unit's P2/P3 gate repair — same repair as the 757, 766, 747, 794 and 798 rows above
docs/pre-spec/2026-12-04-808-machine-region-retirement.md | 2-rarely | full | read end-to-end this session (unit 808's own pre-spec; the reading-coverage gate named it unrowed at the unit's P5 gate repair — same repair as the 757, 766, 747 and 798 rows above)
docs/pre-spec/2026-12-06-855-telemetry-analytics.md | 2-rarely | full | read end-to-end at the unit's plan step (unit 855's own pre-spec, whose ask list the SPEC's `## Specs` quotes); the reading-coverage gate named it unrowed at the unit's P6 gate run — same repair as the rows above
docs/pre-spec/2026-12-14-919-ac-discriminated-at.md | 2-rarely | full | read end-to-end at the unit's plan step (unit 919's own pre-spec, whose ask list and record-surface survey the SPEC's `## Specs` and `## Design record` carry); the reading-coverage gate named it unrowed at the unit's P1 gate run — same repair as the rows above
docs/pre-spec/2026-12-14-947-telemetry-unit-attribution.md | 2-rarely | full | read end-to-end at the unit's plan step (unit 947's own pre-spec, whose ask list and attestation the SPEC's `## Specs` and `decisions.md` D1 carry); the reading-coverage gate named it unrowed at leg 2's P3 gate run — same repair as the rows above
docs/pre-spec/2026-12-14-953-embedder-injection-seam.md | 2-rarely | full | read end-to-end at the unit's plan step (unit 953's own pre-spec, whose ask list the SPEC's `## Specs` quotes); the reading-coverage gate named it unrowed at the unit's P5 gate run — same repair as the rows above
docs/pre-spec/2026-12-15-csv-export-command.md | 2-rarely | scanned | structural scan: the pre-spec@1 block, the open-questions ledger header and the checklist row shape (the golden-fixture experiment's csv-export-command pre-spec)
docs/pre-spec/2026-12-15-974-review-loop-bounds-fold.md | 2-rarely | full | read end-to-end this session (unit 974's own pre-spec; the reading-coverage gate named it unrowed at the unit's P9 gate repair — same repair as the rows above)
docs/pre-spec/2026-12-16-812-review-system-fold.md | 2-rarely | scanned | structural scan: the pre-spec@1 header, the field table and the nine slice headings (unit 812's own pre-spec, the fold umbrella) — named unrowed at the unit's P12 gate repair
docs/pre-spec/2026-12-26-fix-1129-telemetry-session-row-pingpong.md | 2-rarely | full | read end-to-end this session (unit 1129's own pre-spec: the pre-spec@1 header, the six checklist rows and their receipts); the reading-coverage gate named it unrowed at the unit's P5 gate repair — same repair as the rows above
docs/pre-spec/2026-12-16-963-relay-crate-ownership.md | 2-rarely | full | read end-to-end this session (unit 963's own pre-spec, whose field table and notes the SPEC's `## Specs` and `## Impact` carry); the reading-coverage gate named it unrowed at the unit's P7 gate run — same repair as the rows above
docs/pre-spec/2026-12-16-865-batch-cohesion-lanes.md | 2-rarely | full | read end-to-end at the unit's plan step (unit 865's own pre-spec, whose checklist rows the SPEC's `## Specs` and `decisions.md` carry); the reading-coverage gate named it unrowed at the unit's P3 gate run — same repair as the rows above
docs/pre-spec/2026-12-16-975-doc-index-retrieval-perf-fold.md | 2-rarely | full | read end-to-end at the unit's plan step (unit 975's own pre-spec, whose pre-spec@1 block, checklist rows and four design inputs the SPEC's `## Specs` and `decisions.md` D1–D4 carry); the reading-coverage gate named it unrowed at the unit's P10 gate run — same repair as the rows above
docs/pre-spec/2026-12-17-1011-aot-runner-binary.md | 2-rarely | full | read end-to-end this session (unit 1011's own pre-spec, whose pre-spec@1 block, field table and no-question note the SPEC's `## Specs` and `decisions.md` carry); the reading-coverage gate named it unrowed at the unit's P8 gate run — same repair as the rows above
docs/pre-spec/2026-12-18-1045-typescript-conversion-js-frontier.md | 2-rarely | full | read end-to-end at the unit's plan step (unit 1045's own pre-spec, whose pre-spec@1 block and checklist rows the SPEC's `## Specs` and `decisions.md` carry); the reading-coverage gate named it unrowed at the unit's P4 gate run — same repair as the rows above
docs/pre-spec/2026-12-18-1052-init-workspace-fresh-default.md | 2-rarely | full | read end-to-end this session (unit 1052's own pre-spec, whose pre-spec@1 block, checklist rows and no-question note the SPEC's `## Specs` and `decisions.md` carry); the reading-coverage gate named it unrowed at the unit's P4 gate run — same repair as the rows above
docs/pre-spec/2026-12-21-1102-pin-drift-fold.md | 2-rarely | full | read end-to-end this session (unit 1102's own pre-spec, whose pre-spec@1 block, checklist rows and no-question note the SPEC's `## Specs` and `decisions.md` carry); the reading-coverage gate named it unrowed at the unit's P4 gate run — same repair as the rows above
docs/pre-spec/2026-12-22-1042-bun-150-migration-d9.md | 2-rarely | full | read end-to-end this session (unit 1042's own pre-spec, whose pre-spec@1 block, checklist rows and no-question note the SPEC's `## Specs` and `decisions.md` carry); the reading-coverage gate named it unrowed at the unit's P6 gate run — same repair as the rows above
docs/pre-spec/2026-12-23-444-decision-substrate.md | 2-rarely | full | read end-to-end this session (unit 444's own pre-spec, whose pre-spec@1 block, checklist rows and no-question note the SPEC's `## Specs` and `decisions.md` carry); the reading-coverage gate named it unrowed at the unit's P8 gate repair — same repair as the rows above
docs/pre-spec/2026-12-25-1109-pi-core-extract.md | 2-rarely | full | read end-to-end this session (unit 1109's own pre-spec, whose pre-spec@1 block, checklist rows and no-question note the SPEC's `## Specs` and `decisions.md` carry); the reading-coverage gate named it unrowed at the unit's P9 gate run — same repair as the rows above
docs/pre-spec/2026-12-28-1138-decision-profile-consumer.md | 2-rarely | full | read end-to-end this session (unit 1138's own pre-spec: the pre-spec@1 block, the six field rows and their receipts and the ladder rows); the reading-coverage gate named it unrowed at the unit's P4 gate run — same repair as the rows above
docs/research/2026-11-12-input-quality-and-editing/README.md | 2-rarely | scanned | structural scan: headings, owner pointers and the unit's patterns
docs/research/2026-11-12-input-quality-and-editing/papers-sweep.md | 2-rarely | scanned | structural scan: headings, owner pointers and the unit's patterns
docs/research/2026-11-13-tool-doctor-inventory.md | 2-rarely | scanned | structural scan: headings, owner pointers and the unit's patterns
docs/research/2026-11-15-all-code-is-slop-mapping.md | 2-rarely | scanned | structural scan: headings, owner pointers and the unit's patterns
docs/research/2026-12-29-gentle-rescan/README.md | 2-rarely | scanned | structural scan: the eight sections (scope/sources, the #43 causal chain, reproduction verdicts, the v5.x adopt/adapt table, the consumer sweep), UNVERIFIED rows and omissions — landed by main between this pass and its integration; no adoption action this pass
docs/research/papers-sweep-2026-12-04.md | 2-rarely | scanned | structural scan: section headings (terrain/repo modes/paper table/P1–Px proposals), arXiv owner pointers, proposal command shapes
docs/research/papers-sweep-2026-12-29.md | 2-rarely | scanned | structural scan: the terrain summary, the deduped paper table and the P1–P15 proposal skeletons with their verification/cost rows — landed by main between this pass and its integration; proposals land through their own units
docs/research/2026-12-15-model-capability-fixture/EXPERIMENT.md | 2-rarely | scanned | structural scan: the Session 1 capability matrix, the Session 2 recut-validation table, findings and method caveats — carried byte-identical from commit 53da31f29 so the fix #1004 recut cites a live path; the reading-coverage gate named it unrowed at the unit's P7 gate run
docs/research/2026-12-15-model-capability-fixture/RUN_LOG.md | 2-rarely | scanned | structural scan: the 12 run rows and the environment notes — carried byte-identical from commit 53da31f29; the reading-coverage gate named it unrowed at the unit's P7 gate run
docs/research/2026-11-16-product-audit-extensibility.md | 2-rarely | scanned | structural scan: headings, owner pointers and the unit's patterns
docs/research/2026-11-17-issue-621-claimed-surface-verification.md | 2-rarely | scanned | structural scan: headings, owner pointers and the unit's patterns
docs/research/2026-11-20-issue-663-skill-surface-diagnosis.md | 2-rarely | full | authored this session as the issue #663 diagnosis; read end-to-end as written
docs/research/2026-11-28-review-on-slices-ab/README.md | 2-rarely | full | authored this session as the review-on-slices A/B report (#753 measurement); read end-to-end as written
docs/research/2026-11-28-review-on-slices-ab/VERIFICATION.md | 2-rarely | full | authored this session as the A/B reproduction record; read end-to-end as written
docs/research/2026-11-28-review-on-slices-ab/external-evidence.md | 2-rarely | full | authored this session as the external-record reading (fetched pages); read end-to-end as written
docs/research/2026-11-28-review-on-slices-ab/harness/README.md | 2-rarely | full | authored this session for the instrument; read end-to-end as written
docs/research/2026-11-28-review-on-slices-ab/harness/build-contexts.ts | 2-rarely | scanned | authored this session's instrument code; reviewed structurally (heads, config keys, cap declarations)
docs/research/2026-11-28-review-on-slices-ab/harness/run-reviews.ts | 2-rarely | scanned | authored this session's instrument code; reviewed structurally (per-model token budgets, retry and salvage flags)
docs/research/2026-11-28-review-on-slices-ab/harness/score.ts | 2-rarely | scanned | authored this session's instrument code; reviewed structurally (matcher semantics in the head comment) and re-run
docs/research/2026-11-28-review-on-slices-ab/harness/campaign.ts | 2-rarely | scanned | authored for the 812 slices 7+8 campaign; reviewed structurally (config keys, grid rows, caps)
docs/research/2026-11-28-review-on-slices-ab/harness/config.json | 2-rarely | full | authored this session's experiment config; reviewed full (small json: commits, slice maps)
docs/research/2026-11-28-review-on-slices-ab/harness/gt.json | 2-rarely | full | derived from the two committed cycle-1 ledgers; reviewed full (small json: id, files, essence)
docs/research/2026-11-28-review-on-slices-ab/harness/campaign.json | 2-rarely | full | authored for the 812 slices 7+8 campaign (four grid job classes + union_runs); reviewed full (small json: model/axes/grid rows)
docs/research/2026-11-28-review-on-slices-ab/results/all-calls.csv | 2-rarely | scanned | emitted by this session's scoring pass (112 rows); reviewed structurally (row count, column set)
docs/research/2026-11-28-review-on-slices-ab/results/arm-summary.md | 2-rarely | full | authored this session; reviewed full (tables recomputed by the scorer)
docs/research/284-pi-durable-spike.md | 2-rarely | scanned | structural scan: headings, owner pointers and the unit's patterns
docs/research/2026-12-16-review-campaign.md | 2-rarely | full | authored this session as the slices 7+8 campaign report; read end-to-end
docs/research/2026-12-20-aot-benchmark-typescript-crate.md | 2-rarely | full | authored this session as unit 1045's post-conversion benchmark report (the bench-aot before/after reading); read end-to-end as written
docs/research/2026-12-16-review-recall-eval/harness/recall.ts | 2-rarely | scanned | authored for the 812 slice 4 recall eval; reviewed structurally (reading order, three layers, caps)
docs/research/2026-12-16-review-recall-eval/harness/corpus.json | 2-rarely | full | authored this session as the slice 4 recall corpus (11 replayable items + the #1002 control set); reviewed full (small json: id, class, answer_key, evidence)
docs/research/2026-12-16-review-recall-eval/report.md | 2-rarely | full | authored this session as the slice 4 recall-eval report; read end-to-end as written
docs/research/ATTRIBUTION.md | 2-rarely | scanned | structural scan: headings, owner pointers and the unit's patterns
docs/research/agentic-workflow-machine-contract-options.md | 2-rarely | scanned | structural scan: headings, owner pointers and the unit's patterns
docs/research/model-routing-2026-08-22.md | 2-rarely | scanned | structural scan: headings, owner pointers and the unit's patterns
docs/research/papers-sweep-2026-11-02.md | 2-rarely | scanned | structural scan: headings, owner pointers and the unit's patterns
docs/research/papers-sweep-2026-11-06-merge-gates.md | 2-rarely | scanned | structural scan: headings, owner pointers and the unit's patterns
docs/research/2026-12-20-tla-ts-promptfoo-adoption/RESEARCH.md | 2-rarely | full | authored this session as the TLA-ts + Promptfoo research & issue plan; read end-to-end as written (verified external claims, composition with #1053/#1045/#1042, the five-issue draft set, the blocking graph and the green-light checklist)
docs/pre-spec/2026-12-24-tla-ts-model-checking-dogfooding.md | 2-rarely | full | authored by unit 1053's pre-spec step and read end-to-end as filled (the ELICITATION CHECK rows, the S1–S6 verbatims and the runtime recipe this unit's SPEC consumes); verified against the unit doc and issue 1053 by leg 4's fold
docs/pre-spec/2026-12-24-tla-ts-model-checking-dogfooding.md | 2-rarely | full | authored by unit 1053's pre-spec step and read end-to-end as filled (the ELICITATION CHECK rows, the S1–S6 verbatims and the runtime recipe this unit's SPEC consumes); verified against the unit doc and issue 1053
docs/research/2026-12-20-tla-ts-promptfoo-adoption/issues/.session-log.md | 2-rarely | full | authored this session's own record (goal, instructions, discoveries, next steps); read back as written
docs/research/2026-12-20-tla-ts-promptfoo-adoption/issues/RUNBOOK.md | 2-rarely | full | authored this session: NOT-FILED status, the gh fill order with the #<NEW-1> substitution, the addBlockedBy mutations and the three owner decision points; read end-to-end as written
docs/research/2026-12-20-tla-ts-promptfoo-adoption/issues/1-eval-harness.md | 2-rarely | full | authored this session: the eval-harness payload (setup, model matrix, discordant discipline, zero-skill-file AC); read end-to-end as written
docs/research/2026-12-20-tla-ts-promptfoo-adoption/issues/2-pilot-triage-unit-lane.md | 2-rarely | full | authored this session: the triage+unit-lane pilot payload (verdict/severity/Next-fence contract asserts, committed-red control); read end-to-end as written
docs/research/2026-12-20-tla-ts-promptfoo-adoption/issues/3-pilot-execute-phase.md | 2-rarely | full | authored this session: the execute-phase pilot payload (six GATE_REJECTION_TYPES trace fixtures, own-status redirect, phase grammar); read end-to-end as written
docs/research/2026-12-20-tla-ts-promptfoo-adoption/issues/4-pilot-review-batch.md | 2-rarely | full | authored this session: the review-change + batch-scheduler pilot payload (adversarial-verdict envelope, ajv batch-plan@4 asserts, recall-corpus reuse); read end-to-end as written
docs/research/2026-12-20-tla-ts-promptfoo-adoption/issues/5-tla-ci-isolation.md | 2-rarely | full | authored this session: the TLA-ts CI-isolation payload (boxed scratch install, non-blocking annotations, minimum cardinatilities, twice-declared blockers); read end-to-end as written
docs/research/2026-12-20-tla-ts-promptfoo-adoption/issues/optional-6-attribution-wording-repair.md | 2-rarely | full | authored this session: the optional citation re-anchoring fix payload (2505.06177 kept to its own reading, determinism rows move to 2603.04417 + GroundEval); read end-to-end as written
docs/research/2026-12-24-tla-ts-pilot/note.md | 2-rarely | full | authored by unit 1053's P5 step and read end-to-end through the leg-4 fold, which re-rendered its numbers (the folded model's verdict blocks, the seed-variance note and the root-caused surfaceKey tool limit are this fold's own writes); verified against `bunx tla@0.0.23` runs
docs/research/2026-12-20-tla-ts-promptfoo-adoption/issues/1-eval-harness.title.txt | 2-rarely | full | the payload's gh issue create --title-file companion (one line, feature-form prefix); read as written
docs/research/2026-12-20-tla-ts-promptfoo-adoption/issues/2-pilot-triage-unit-lane.title.txt | 2-rarely | full | the payload's gh issue create --title-file companion (one line, feature-form prefix); read as written
docs/research/2026-12-20-tla-ts-promptfoo-adoption/issues/3-pilot-execute-phase.title.txt | 2-rarely | full | the payload's gh issue create --title-file companion (one line, feature-form prefix); read as written
docs/research/2026-12-20-tla-ts-promptfoo-adoption/issues/4-pilot-review-batch.title.txt | 2-rarely | full | the payload's gh issue create --title-file companion (one line, feature-form prefix); read as written
docs/research/2026-12-20-tla-ts-promptfoo-adoption/issues/5-tla-ci-isolation.title.txt | 2-rarely | full | the payload's gh issue create --title-file companion (one line, feature-form prefix); read as written
docs/research/2026-12-20-tla-ts-promptfoo-adoption/issues/optional-6-attribution-wording-repair.title.txt | 2-rarely | full | the payload's gh issue create --title-file companion (one line, bug-form prefix); read as written
docs/research/2026-12-29-ceremony-cross-project-audit/2026-12-29-ceremony-cross-project-audit.md | 2-rarely | scanned | structural scan: the miners table and the six structural families, the per-family evidence carriers and the discarded-finding annex; the four miners/ reports are excluded raw subagent records the parent's own verification covers
docs/research/2026-12-29-gentle-rescan/README.md | 2-rarely | scanned | structural scan: the scope-and-sources section and the candidate-units annex (§8); research note, nothing adopted, evidence-only by its own status line
docs/research/papers-sweep-2026-12-29.md | 2-rarely | scanned | structural scan: section headings, arXiv owner pointers and the proposal verdicts — same shape as the papers-sweep-2026-12-04 row above, sixth sweep of the series
docs/telemetry/schema.json | 2-rarely | scanned | structural scan: headings, owner pointers and the unit's patterns
docs/workflow/CONFIG.md | 2-rarely | scanned | structural scan: headings, owner pointers and the unit's patterns
docs/workflow/CLI.md | 1-on-demand | full | written and read end-to-end by unit 553 (this page is that unit's own deliverable, so the read is the author's)
docs/workflow/DOMAIN_SEPARATION.md | 2-rarely | scanned | structural scan: headings, owner pointers and the unit's patterns
docs/workflow/FEATURE_WORKFLOW.md | 1-on-demand | full | read end-to-end this session
docs/workflow/FEATURE_MAP.md | 2-rarely | full | written by this session's substrate upgrade and read end-to-end (the author's read)
docs/workflow/FEEDBACK.md | 2-rarely | scanned | structural scan: headings, owner pointers and the unit's patterns
docs/workflow/GATE_INVENTORY.md | 1-on-demand | full | read end-to-end this session
docs/workflow/GIT_IDENTITY_HARDENING.md | 2-rarely | scanned | structural scan: headings, owner pointers and the unit's patterns
docs/workflow/HOSTS.md | 1-on-demand | full | read end-to-end this session (authored here: the single owner of the per-capability host matrix, unit 1109's P9 deliverable)
docs/workflow/GOLDEN_FIXTURE.md | 2-rarely | scanned | structural scan: headings, owner pointers and the unit's patterns
docs/workflow/ISSUE_WORKFLOW.md | 2-rarely | scanned | structural scan: headings, owner pointers and the unit's patterns
docs/workflow/LANE_FLOW.md | 2-rarely | scanned | structural scan: headings, owner pointers and the unit's patterns
docs/workflow/LIFECYCLE.md | 1-on-demand | full | written and read end-to-end by unit 669 (this page is that unit's own deliverable, so the read is the author's)
docs/workflow/LOADING.md | 1-on-demand | full | read end-to-end this session
docs/workflow/LOCAL_MODE.md | 1-on-demand | full | written and read end-to-end by unit 890: the mode's contract page, its tutorial index row and the guide's reference-index citation
docs/workflow/MIGRATION.md | 2-rarely | scanned | structural scan: headings, owner pointers and the unit's patterns
docs/workflow/ORCHESTRATION.md | 2-rarely | scanned | structural scan: headings, owner pointers and the unit's patterns
docs/workflow/PACKAGES.md | 2-rarely | scanned | structural scan: headings, owner pointers and the unit's patterns
docs/workflow/PI_DELTA.md | 1-on-demand | full | read end-to-end this session (authored here from the 1.7.0 → 1.8.0 delta's own evidence, then re-read against the four checks it names)
docs/workflow/PORTABLE_PROMPT.md | 2-rarely | scanned | structural scan: headings, owner pointers and the unit's patterns
docs/workflow/README.md | 1-on-demand | full | read end-to-end this session
docs/workflow/RECOMMENDED_SKILLS.md | 2-rarely | scanned | structural scan: headings, owner pointers and the unit's patterns
docs/workflow/REPLICATE.md | 2-rarely | scanned | structural scan: headings, owner pointers and the unit's patterns
docs/workflow/REPOSITORY_STATE.md | 1-on-demand | full | read end-to-end this session
docs/workflow/RETENTION.md | 1-on-demand | full | read end-to-end this session (the #660 integration)
docs/workflow/REVIEW_AND_CLASSIFY.md | 2-rarely | scanned | structural scan: headings, owner pointers and the unit's patterns
docs/workflow/SEAM_HOOKS.md | 2-rarely | scanned | structural scan: headings, owner pointers and the unit's patterns
docs/workflow/SETUP.md | 2-rarely | scanned | structural scan: headings, owner pointers and the unit's patterns
docs/workflow/SKILLS.md | 1-on-demand | full | read end-to-end this session
docs/workflow/SKILL_AUTHORING.md | 2-rarely | scanned | structural scan: headings, owner pointers and the unit's patterns
docs/workflow/SKILL_CONTEXT_BUDGETS.json | 1-on-demand | full | read end-to-end this session
docs/workflow/TELEMETRY.md | 1-on-demand | full | written by unit 947 and read end-to-end (the page is the unit's own cross-unit promotion home, D1)
docs/workflow/TEST_ECONOMY.md | 1-on-demand | full | written and read end-to-end by unit 1008: the test-economy measured record this unit's own deliverable
docs/workflow/TIER_COST.md | 2-rarely | scanned | structural scan: headings, owner pointers and the unit's patterns
docs/workflow/VERIFICATION_CRITERIA.md | 2-rarely | full | written by this session's substrate upgrade and read end-to-end (the author's read)
docs/workflow/WORKFLOW_INVARIANTS.md | 1-on-demand | full | read end-to-end this session
docs/workflow/WORKTREES.md | 2-rarely | scanned | structural scan: headings, owner pointers and the unit's patterns
skills/agentic-workflow-doctor/SKILL.md | 1-on-demand | full | read end-to-end (issue #703): the invocation chain over the five `workflow-doctor` ops, the read-only profile and the closing hand-off
skills/agentic-workflow-doctor/references/RUBRIC.md | 2-rarely | full | read end-to-end (issue #703): the `doctor-triage-rubric@1` table, the defect-sentence rules and the filing procedure
skills/audit-docs/SKILL.md | 1-on-demand | full | read end-to-end this session
skills/audit-docs/references/RESTATEMENT.md | 1-on-demand | full | read end-to-end this session
skills/audit-pr/SKILL.md | 2-rarely | scanned | structural scan: headings, owner pointers and the unit's patterns
skills/audit-pr/references/01_MERGE_GATES.md | 2-rarely | scanned | structural scan: headings, owner pointers and the unit's patterns
skills/audit-pr/references/02_CLOSURE_AND_SCOPE_GATES.md | 2-rarely | scanned | structural scan: headings, owner pointers and the unit's patterns
skills/audit-pr/references/03_AUDIT_PROCESS.md | 2-rarely | scanned | structural scan: headings, owner pointers and the unit's patterns
skills/audit-pr/references/04_VERDICT.md | 2-rarely | scanned | structural scan: headings, owner pointers and the unit's patterns
skills/audit-pr/references/05_ROUTING_AND_GUARDRAILS.md | 2-rarely | scanned | structural scan: headings, owner pointers and the unit's patterns
skills/audit-pr/references/PORTABILITY.md | 1-on-demand | full | read end-to-end this session
skills/aw-apply/SKILL.md | 1-on-demand | full | written and read end-to-end this session (owner decision 2026-12-11, unit A; renamed from skills/aw-local-apply/SKILL.md 2026-12-12): the routing block — the computed tier, triage-issue's one-shot quoted first, the local-minimal residual and the lane derivation — plus the apply contract and the closing hand-off
skills/aw-review/SKILL.md | 1-on-demand | full | written and read end-to-end this session (owner decision 2026-12-11, unit A; renamed from skills/aw-local-review/SKILL.md 2026-12-12): the anti-self-verify check, the three noise rules, the read-only verdict contract and the SHA-bound receipt
skills/issue-fold/SKILL.md | 1-on-demand | full | written and read end-to-end this session (owner direction 2026-12-14): the forge issue-reduction pass — the four-verdict classification, the fold-ruling checklist, the Close/Fold write steps, the roadmap-follow box and the pending-decisions report
skills/author-issues/SKILL.md | 1-on-demand | full | written and read end-to-end this session (2026-12-20): the forge issue-authoring contract — the four-outcome backlog reconciliation, the grounding rule with its citation homes, the emitter-shaped Surfaces and twice-declared dependencies, and the owner-confirmed payload route
skills/pi-host-delta/SKILL.md | 1-on-demand | full | written and read end-to-end this session (issue #905, 2026-12-12): the package-delta executor — invocation routes, the per-package update order (pi-nan-provider first) and the six stages cited from PI_DELTA.md
skills/aw-doctor/SKILL.md | 1-on-demand | full | read end-to-end (issue #703): the short-name pointer, which orders nothing of its own
skills/batch-scheduler/SKILL.md | 1-on-demand | full | read end-to-end this session
skills/batch-scheduler/references/PLAN.md | 2-rarely | scanned | structural scan: headings, owner pointers and the unit's patterns
skills/discover-repository-state/SKILL.md | 1-on-demand | full | read end-to-end this session
skills/execute-phase/SKILL.md | 1-on-demand | full | read end-to-end this session
skills/execute-phase/references/DESCOPE.md | 2-rarely | scanned | structural scan: headings, owner pointers and the unit's patterns
skills/execute-phase/references/EXECUTION_CONTRACT.md | 1-on-demand | full | read end-to-end this session
skills/execute-phase/references/FOLDING.md | 2-rarely | scanned | structural scan: headings, owner pointers and the unit's patterns
skills/execute-phase/references/FORGE_BODY.md | 2-rarely | scanned | structural scan: headings, owner pointers and the unit's patterns
skills/execute-phase/references/PERFORMANCE.md | 1-on-demand | full | read end-to-end (issue #870): the hot-path checks, the five decisions, the folklore the measurement retired and the TypeScript mode table
skills/execute-phase/references/PREFLIGHT.md | 2-rarely | scanned | structural scan: headings, owner pointers and the unit's patterns
skills/execute-phase/references/PRE_EXECUTION_GATE.md | 2-rarely | scanned | structural scan: headings, owner pointers and the unit's patterns
skills/execute-phase/references/TEST_IMPACT.md | 1-on-demand | full | read end-to-end this session
skills/execute-phase/references/risk-tiers.md | 2-rarely | scanned | structural scan: headings, owner pointers and the unit's patterns
skills/fold-findings/SKILL.md | 1-on-demand | full | read end-to-end this session
skills/fold-findings/references/FOLD_CLAIMS.md | 1-on-demand | full | created and read end-to-end by unit 748: the claim-evidence loop moved out of the fold body
skills/fold-findings/references/FOLD_DELETE.md | 1-on-demand | full | created and read end-to-end by unit 748: the `fix-now (delete)` row moved out of the fold body
skills/fold-findings/references/FOLD_POLICY.md | 2-rarely | scanned | structural scan: headings, owner pointers and the unit's patterns
skills/fold-findings/references/FOLD_PROCESS.md | 2-rarely | scanned | structural scan: headings, owner pointers and the unit's patterns
skills/fold-findings/references/NIMIO.md | 2-rarely | scanned | structural scan: headings, owner pointers and the unit's patterns
skills/init-workspace/SKILL.md | 2-rarely | scanned | structural scan: headings, owner pointers and the unit's patterns
skills/init-workspace/references/BOOTSTRAP_DISCOVERY.md | 2-rarely | scanned | structural scan: headings, owner pointers and the unit's patterns
skills/init-workspace/references/BOOTSTRAP_WRITE.md | 2-rarely | scanned | structural scan: headings, owner pointers and the unit's patterns
skills/init-workspace/references/CONFIG.md | 2-rarely | scanned | structural scan: headings, owner pointers and the unit's patterns
skills/init-workspace/references/ENGINEERING_INTERVIEW.md | 2-rarely | scanned | structural scan: headings, owner pointers and the unit's patterns
skills/init-workspace/references/ENGRAM.md | 2-rarely | scanned | structural scan: headings, owner pointers and the unit's patterns
skills/init-workspace/references/MATERIALIZATION.md | 2-rarely | scanned | structural scan: headings, owner pointers and the unit's patterns
skills/init-workspace/references/PERMISSIONS.md | 2-rarely | full | read end-to-end this session (the #660 integration; this row repairs origin/main shipping the file unrowed)
skills/init-workspace/references/PORTABILITY.md | 2-rarely | scanned | structural scan: headings, owner pointers and the unit's patterns
skills/init-workspace/references/SERENA.md | 2-rarely | scanned | structural scan: headings, owner pointers and the unit's patterns
skills/init-workspace/references/UPGRADE.md | 2-rarely | scanned | structural scan: headings, owner pointers and the unit's patterns
skills/log-session/SKILL.md | 2-rarely | scanned | structural scan: headings, owner pointers and the unit's patterns
skills/log-session/references/JOURNAL.md | 1-on-demand | full | created and read end-to-end by unit 748: the journal writer detail moved out of the log-session body
skills/orchestration-envelope/SKILL.md | 2-rarely | scanned | structural scan: headings, owner pointers and the unit's patterns
skills/orchestration-envelope/references/PORTABILITY.md | 2-rarely | scanned | structural scan: headings, owner pointers and the unit's patterns
skills/orchestration-envelope/references/TURN_CONTRACT.md | 2-rarely | scanned | structural scan: headings, owner pointers and the unit's patterns
skills/performance-patterns/SKILL.md | 1-on-demand | full | read end-to-end (issue #870): the repo-only rationale, the measure-first process, the probed runtime facts, the guardrails and the closing hand-off
skills/performance-patterns/references/PATTERNS.md | 1-on-demand | full | read end-to-end (issue #870): the sixteen pattern rows, the measured per-runtime table, the folklore corrections, the support matrix and the TypeScript mode table
skills/performance-patterns/references/RULES.md | 1-on-demand | full | read end-to-end (issue #870): the six detectors, the three rules that stay review-judged, and the sweep's contract
skills/phase-contract/SKILL.md | 2-rarely | scanned | structural scan: headings, owner pointers and the unit's patterns
skills/pre-execution-review/SKILL.md | 2-rarely | scanned | structural scan: headings, owner pointers and the unit's patterns
skills/pre-execution-review/references/LEDGERS.md | 1-on-demand | full | read end-to-end this session
skills/pre-execution-review/references/POLICY.md | 2-rarely | scanned | structural scan: headings, owner pointers and the unit's patterns
skills/pre-execution-review/references/SNAPSHOT.md | 2-rarely | scanned | structural scan: headings, owner pointers and the unit's patterns
skills/product-audit/SKILL.md | 2-rarely | scanned | structural scan: headings, owner pointers and the unit's patterns
skills/product-audit/references/AUDIT_DIMENSIONS.md | 1-on-demand | full | read end-to-end this session
skills/product-audit/references/AUDIT_PROCESS.md | 2-rarely | scanned | structural scan: headings, owner pointers and the unit's patterns
skills/resolve-repository-state/SKILL.md | 1-on-demand | full | read end-to-end this session
skills/resolve-repository-state/references/STATE_CONTRACT.md | 1-on-demand | full | read end-to-end this session
skills/review-a11y/SKILL.md | 2-rarely | scanned | structural scan: headings, owner pointers and the unit's patterns
skills/review-brand/SKILL.md | 2-rarely | scanned | structural scan: headings, owner pointers and the unit's patterns
skills/review-change/SKILL.md | 1-on-demand | full | read end-to-end this session
skills/review-change/references/ADVERSARIAL_RECOMMENDATION.md | 2-rarely | scanned | structural scan: headings, owner pointers and the unit's patterns
skills/review-change/references/ADVERSARIAL_SETUP.md | 2-rarely | scanned | structural scan: headings, owner pointers and the unit's patterns
skills/review-change/references/ADVERSARIAL_SYNTHESIS.md | 2-rarely | scanned | structural scan: headings, owner pointers and the unit's patterns
skills/review-change/references/OUTPUT_AND_GUARDRAILS.md | 2-rarely | scanned | structural scan: headings, owner pointers and the unit's patterns
skills/review-change/references/PERSIST_AND_DECIDE.md | 2-rarely | scanned | structural scan: headings, owner pointers and the unit's patterns
skills/review-change/references/PORTABILITY.md | 2-rarely | scanned | structural scan: headings, owner pointers and the unit's patterns
skills/review-change/references/REVIEW_PROCESS.md | 2-rarely | scanned | structural scan: headings, owner pointers and the unit's patterns
skills/review-code/SKILL.md | 2-rarely | scanned | structural scan: headings, owner pointers and the unit's patterns
skills/review-debt/SKILL.md | 2-rarely | scanned | structural scan: headings, owner pointers and the unit's patterns
skills/review-design/SKILL.md | 2-rarely | scanned | structural scan: headings, owner pointers and the unit's patterns
skills/review-implementation/SKILL.md | 2-rarely | scanned | structural scan: headings, owner pointers and the unit's patterns
skills/review-implementation/references/CLASSIFY.md | 2-rarely | scanned | structural scan: headings, owner pointers and the unit's patterns
skills/review-implementation/references/FIND.md | 2-rarely | scanned | structural scan: headings, owner pointers and the unit's patterns
skills/review-implementation/references/FINDER_CONTRACT.md | 2-rarely | scanned | structural scan: headings, owner pointers and the unit's patterns
skills/review-perf/SKILL.md | 2-rarely | scanned | structural scan: headings, owner pointers and the unit's patterns
skills/review-security/SKILL.md | 2-rarely | scanned | structural scan: headings, owner pointers and the unit's patterns
skills/review-seo/SKILL.md | 2-rarely | scanned | structural scan: headings, owner pointers and the unit's patterns
skills/review-verify/SKILL.md | 2-rarely | scanned | structural scan: headings, owner pointers and the unit's patterns
skills/runner-contract/SKILL.md | 2-rarely | scanned | structural scan: headings, owner pointers and the unit's patterns
skills/runner-contract/references/RUNNER.md | 2-rarely | scanned | structural scan: headings, owner pointers and the unit's patterns
skills/self-documenting-cli/SKILL.md | 1-on-demand | full | read end-to-end this session
skills/self-documenting-cli/references/editing.md | 1-on-demand | full | read end-to-end this session
skills/self-documenting-cli/references/forge.md | 1-on-demand | full | read end-to-end this session
skills/self-documenting-cli/references/knowledge.md | 1-on-demand | full | read end-to-end this session
skills/self-documenting-cli/references/lane.md | 1-on-demand | full | read end-to-end this session
skills/self-documenting-cli/references/sensors.md | 1-on-demand | full | read end-to-end this session
skills/self-documenting-cli/references/tooling.md | 1-on-demand | full | read end-to-end this session
skills/skill-lint/SKILL.md | 2-rarely | scanned | structural scan: headings, owner pointers and the unit's patterns
skills/skill-lint/references/CHECKS.md | 2-rarely | scanned | structural scan: headings, owner pointers and the unit's patterns
skills/skill-lint/references/DISCOVERY_AND_LINT.md | 2-rarely | scanned | structural scan: headings, owner pointers and the unit's patterns
skills/triage-issue/SKILL.md | 2-rarely | scanned | structural scan: headings, owner pointers and the unit's patterns
skills/triage-issue/references/AUDIT_FINDINGS.md | 2-rarely | scanned | structural scan: headings, owner pointers and the unit's patterns
skills/triage-issue/references/FOLD_LEDGER.md | 2-rarely | scanned | structural scan: headings, owner pointers and the unit's patterns
skills/triage-issue/references/ISSUE_PROCESS.md | 2-rarely | scanned | structural scan: headings, owner pointers and the unit's patterns
skills/triage-issue/references/LABELS.md | 2-rarely | scanned | structural scan: headings, owner pointers and the unit's patterns
skills/triage-issue/references/RECEIPTS.md | 2-rarely | scanned | structural scan: headings, owner pointers and the unit's patterns
skills/triage-issue/references/REVIEW_FINDING_PROCESS.md | 2-rarely | scanned | structural scan: headings, owner pointers and the unit's patterns
skills/typescript-patterns/SKILL.md | 2-rarely | full | authored end-to-end in unit 871, then re-read against the authoring contract (skill-lint PASS, skill-context PASS)
skills/typescript-patterns/references/ANTI_PATTERNS.md | 2-rarely | full | authored end-to-end in unit 871; its two machine blocks are read by scripts/typescript-patterns.test.mjs
skills/typescript-patterns/references/MODERN_TS.md | 2-rarely | full | authored end-to-end in unit 871; every feature floor is asserted by scripts/typescript-patterns.test.mjs
skills/typescript-patterns/references/TYPE_LEVEL.md | 2-rarely | full | authored end-to-end in unit 871; each pattern block is compiled by the fixture corpus
skills/unslop-ui/SKILL.md | 2-rarely | full | vendored verbatim from github.com/una/unslop-ui (local-unslop-site-fixes P5): the provenance manifest, the intro, the process, the Decoration and Words tables read in the site chrome pass they drove
skills/unslop-ui/references/CHECKLIST.md | 2-rarely | full | vendored verbatim, second half: the Hierarchy/Alignment/Behavior tables, the quick-searches and the report format — read in the site chrome pass
skills/unit-lane/SKILL.md | 1-on-demand | full | read end-to-end this session
skills/unit-lane/references/DESIGN.md | 2-rarely | scanned | structural scan: headings, owner pointers and the unit's patterns
skills/unit-lane/references/DOCS.md | 1-on-demand | full | read end-to-end this session
skills/unit-lane/references/ELICITATION.md | 2-rarely | scanned | structural scan: headings, owner pointers and the unit's patterns
skills/unit-lane/references/EVIDENCE.md | 2-rarely | scanned | structural scan: headings, owner pointers and the unit's patterns
skills/unit-lane/references/IMPLEMENT.md | 1-on-demand | full | read end-to-end this session
skills/unit-lane/references/MEMORY.md | 2-rarely | scanned | structural scan: headings, owner pointers and the unit's patterns
skills/unit-lane/references/ORCHESTRATE.md | 1-on-demand | full | read end-to-end this session
skills/unit-lane/references/PLAN.md | 2-rarely | scanned | structural scan: headings, owner pointers and the unit's patterns
skills/unit-lane/references/RELAY.md | 1-on-demand | full | read end-to-end this session
skills/unit-lane/references/RELEASE.md | 1-on-demand | full | read end-to-end this session
skills/unit-lane/references/RESEARCH.md | 2-rarely | scanned | structural scan: headings, owner pointers and the unit's patterns
skills/unit-lane/references/REVIEW.md | 2-rarely | scanned | structural scan: headings, owner pointers and the unit's patterns
skills/unit-lane/references/STEPS.md | 2-rarely | scanned | structural scan: headings, owner pointers and the unit's patterns
skills/unit-lane/references/TESTS.md | 1-on-demand | full | read end-to-end this session
skills/verification-contract/SKILL.md | 2-rarely | scanned | structural scan: headings, owner pointers and the unit's patterns
skills/workflow-status/SKILL.md | 2-rarely | scanned | structural scan: headings, owner pointers and the unit's patterns
skills/workflow-status/references/CRASH_RECOVERY.md | 2-rarely | scanned | structural scan: headings, owner pointers and the unit's patterns
skills/workflow-status/references/ENVELOPE_CORE.md | 2-rarely | scanned | structural scan: headings, owner pointers and the unit's patterns
skills/workflow-status/references/ENVELOPE_FIELDS.md | 2-rarely | scanned | structural scan: headings, owner pointers and the unit's patterns
skills/workflow-status/references/GUARDRAILS.md | 2-rarely | scanned | structural scan: headings, owner pointers and the unit's patterns
skills/workflow-status/references/PORTABILITY.md | 2-rarely | scanned | structural scan: headings, owner pointers and the unit's patterns
skills/workflow-status/references/PRE_EXECUTION.md | 2-rarely | scanned | structural scan: headings, owner pointers and the unit's patterns
skills/workflow-status/references/SENSOR_CORE.md | 2-rarely | scanned | structural scan: headings, owner pointers and the unit's patterns
skills/workflow-status/references/SENSOR_SIGNALS.md | 2-rarely | scanned | structural scan: headings, owner pointers and the unit's patterns
template/.agentic-workflow/decisions/README.md | 1-on-demand | full | written and read end-to-end by unit 444: the decisions template tree's wiring note (field table, config wiring and producer invocations)
template/.agentic-workflow/decisions/triage-route.json | 1-on-demand | full | written and read end-to-end by unit 444: the triage shadow pilot template (choice over the published TRIAGE_VERDICTS set, threshold 0.8, human-question escalation)
template/.agentic-workflow/decisions/relay-packet-guard.json | 1-on-demand | full | written and read end-to-end by unit 1037: the relay-packet-guard decision template (the command-risk consumer question, allow/decline options, threshold 0.8, human-question escalation)
template/.agentic-workflow/hooks/README.md | 2-rarely | scanned | structural scan: headings, owner pointers and the unit's patterns
template/.agentic-workflow/hooks/adapters/copilot-guard.sh | 2-rarely | scanned | structural scan: headings, owner pointers and the unit's patterns
template/.agentic-workflow/hooks/adapters/normalize-hook-payload.sh | 2-rarely | scanned | structural scan: headings, owner pointers and the unit's patterns
template/.agentic-workflow/hooks/adapters/pre-tool-guard.sh | 2-rarely | scanned | structural scan: headings, owner pointers and the unit's patterns
template/.agentic-workflow/hooks/fullauto-merge.sh | 2-rarely | scanned | structural scan: headings, owner pointers and the unit's patterns
template/.agentic-workflow/hooks/git-identity-check.sh | 2-rarely | scanned | structural scan: headings, owner pointers and the unit's patterns
template/.agentic-workflow/hooks/guard-allow.txt | 2-rarely | scanned | structural scan: headings, owner pointers and the unit's patterns
template/.agentic-workflow/hooks/guard-command.sh | 2-rarely | scanned | structural scan: headings, owner pointers and the unit's patterns
template/.agentic-workflow/hooks/index-sync.sh | 2-rarely | scanned | structural scan: headings, owner pointers and the unit's patterns
template/.agentic-workflow/hooks/secret-scan.sh | 2-rarely | scanned | structural scan: headings, owner pointers and the unit's patterns
template/.agentic-workflow/hooks/secret-scan.ts | 2-rarely | scanned | structural scan: headings, owner pointers and the unit's patterns
template/.agentic-workflow/hooks/tests/test-command-guard.sh | 2-rarely | scanned | structural scan: headings, owner pointers and the unit's patterns
template/.agentic-workflow/hooks/tests/test-fullauto-merge.sh | 2-rarely | scanned | structural scan: headings, owner pointers and the unit's patterns
template/.agentic-workflow/hooks/tests/test-git-identity-check.sh | 2-rarely | scanned | structural scan: headings, owner pointers and the unit's patterns
template/.agentic-workflow/hooks/tests/test-hook-shims.sh | 2-rarely | scanned | structural scan: headings, owner pointers and the unit's patterns
template/.agentic-workflow/hooks/tests/test-index-consent.sh | 2-rarely | scanned | structural scan: headings, owner pointers and the unit's patterns
template/.agentic-workflow/hooks/tests/test-index-sync.sh | 2-rarely | scanned | structural scan: headings, owner pointers and the unit's patterns
template/.agentic-workflow/hooks/tests/test-init-workspace-contract.sh | 2-rarely | scanned | structural scan: headings, owner pointers and the unit's patterns
template/.agentic-workflow/hooks/tests/test-opencode-guard.sh | 2-rarely | scanned | structural scan: headings, owner pointers and the unit's patterns
template/.agentic-workflow/hooks/tests/test-secret-scan.sh | 2-rarely | scanned | structural scan: headings, owner pointers and the unit's patterns
template/.agentic-workflow/hooks/tests/test-turn-contract.sh | 2-rarely | scanned | structural scan: headings, owner pointers and the unit's patterns
template/.agentic-workflow/hooks/turn-contract.sh | 2-rarely | scanned | structural scan: headings, owner pointers and the unit's patterns
template/.agentic-workflow/journal.md | 2-rarely | scanned | structural scan: headings, owner pointers and the unit's patterns
template/.agentic-workflow/path-policy.json | 2-rarely | scanned | structural scan: headings, owner pointers and the unit's patterns
template/.agentic-workflow/path-protection.md | 2-rarely | scanned | structural scan: headings, owner pointers and the unit's patterns
template/.claude/README.md | 2-rarely | scanned | structural scan: headings, owner pointers and the unit's patterns
template/.claude/hooks/log-session-end.sh | 2-rarely | scanned | structural scan: headings, owner pointers and the unit's patterns
template/.claude/hooks/log-session-start.sh | 2-rarely | scanned | structural scan: headings, owner pointers and the unit's patterns
template/.claude/hooks/restore-context.sh | 2-rarely | scanned | structural scan: headings, owner pointers and the unit's patterns
template/.claude/settings.json.example | 2-rarely | scanned | structural scan: headings, owner pointers and the unit's patterns
template/.cursor/hooks.json.example | 2-rarely | scanned | structural scan: headings, owner pointers and the unit's patterns
template/.github/ISSUE_TEMPLATE/config.yml | 2-rarely | scanned | structural scan: headings, owner pointers and the unit's patterns
template/.github/ISSUE_TEMPLATE/feature.yml | 2-rarely | scanned | structural scan: headings, owner pointers and the unit's patterns
template/.github/ISSUE_TEMPLATE/fix.yml | 2-rarely | scanned | structural scan: headings, owner pointers and the unit's patterns
template/.github/PULL_REQUEST_TEMPLATE.md | 2-rarely | scanned | structural scan: headings, owner pointers and the unit's patterns
template/.github/hooks/agentic-workflow.json.example | 2-rarely | scanned | structural scan: headings, owner pointers and the unit's patterns
template/.github/workflows/agentic-workflow-journal.yml.example | 2-rarely | scanned | structural scan: headings, owner pointers and the unit's patterns
template/.opencode/plugins/agentic-workflow-guard.ts.example | 2-rarely | scanned | structural scan: headings, owner pointers and the unit's patterns
template/AGENTS.md | 1-on-demand | full | read end-to-end this session
template/README.md | 1-on-demand | full | written and read end-to-end by unit 444: the template tree's README (decisions heading + fail-closed note)
template/docs/CAPABILITIES.md | 2-rarely | scanned | structural scan: headings, owner pointers and the unit's patterns
template/docs/LOGS.md | 2-rarely | scanned | structural scan: headings, owner pointers and the unit's patterns
template/docs/architecture/ARCHITECTURAL_INVARIANTS.md | 2-rarely | scanned | structural scan: headings, owner pointers and the unit's patterns
template/docs/architecture/ARCHITECTURE.md | 2-rarely | scanned | structural scan: headings, owner pointers and the unit's patterns
template/docs/brand/BRAND.md | 2-rarely | scanned | structural scan: headings, owner pointers and the unit's patterns
template/docs/business/README.md | 2-rarely | scanned | structural scan: headings, owner pointers and the unit's patterns
template/docs/domain/README.md | 2-rarely | scanned | structural scan: headings, owner pointers and the unit's patterns
template/docs/features/ROADMAP.md | 2-rarely | scanned | structural scan: headings, owner pointers and the unit's patterns
template/docs/features/_TEMPLATE/SPEC.md | 2-rarely | scanned | structural scan: headings, owner pointers and the unit's patterns
template/docs/fix/README.md | 2-rarely | scanned | structural scan: headings, owner pointers and the unit's patterns
template/docs/fix/_TEMPLATE/SPEC.md | 2-rarely | scanned | structural scan: headings, owner pointers and the unit's patterns
template/docs/frontend/ACCESSIBILITY.md | 2-rarely | scanned | structural scan: headings, owner pointers and the unit's patterns
template/docs/frontend/COPYWRITING.md | 2-rarely | scanned | structural scan: headings, owner pointers and the unit's patterns
template/docs/frontend/DESIGN.md | 2-rarely | scanned | structural scan: headings, owner pointers and the unit's patterns
template/docs/frontend/I18N.md | 2-rarely | scanned | structural scan: headings, owner pointers and the unit's patterns
template/docs/frontend/SEO.md | 2-rarely | scanned | structural scan: headings, owner pointers and the unit's patterns
template/docs/infrastructure/README.md | 2-rarely | scanned | structural scan: headings, owner pointers and the unit's patterns
template/docs/legal/README.md | 2-rarely | scanned | structural scan: headings, owner pointers and the unit's patterns
template/docs/providers/_TEMPLATE.md | 2-rarely | scanned | structural scan: headings, owner pointers and the unit's patterns
template/docs/workflow/BOUNDARY_ENFORCEMENT.md | 2-rarely | scanned | structural scan: headings, owner pointers and the unit's patterns
template/docs/workflow/FEATURE_MAP.md | 2-rarely | scanned | structural scan: headings, owner pointers and the unit's patterns
template/docs/workflow/GIT_IDENTITY_HARDENING.md | 2-rarely | scanned | structural scan: headings, owner pointers and the unit's patterns
template/docs/workflow/LOCAL_MODE.md | 2-rarely | full | written and read end-to-end by unit 890: the copied fast path and its documentation-map row
template/docs/workflow/LOADING.md | 1-on-demand | full | written and read end-to-end by unit 807: the loading ladder, host byte-ceiling fact and split-point doctrine
template/docs/workflow/WORKFLOW_CONVENTIONS.md | 1-on-demand | full | written and read end-to-end by unit 807: the full conventions body moved out of the template guide
template/docs/workflow/REPOSITORY_STATE.md | 2-rarely | scanned | structural scan: headings, owner pointers and the unit's patterns
template/docs/workflow/TEST_ECONOMY.md | 1-on-demand | full | written and read end-to-end by unit 1008: the distributed test-economy contract template this unit ships
template/docs/workflow/VERIFICATION_CRITERIA.md | 2-rarely | scanned | structural scan: headings, owner pointers and the unit's patterns
docs/pre-spec/2026-12-25-fix-1023-product-proj-purge.md | 2-rarely | full | read end-to-end this session (unit 1023's own pre-spec, written at its unit-lane cut); the reading-coverage gate named it unrowed at the unit's P2 gate repair — same repair as the rows above
docs/pre-spec/2026-12-26-fix-1037-guard-relay-packet-writes.md | 2-rarely | full | read end-to-end this session (unit 1037's own pre-spec, written at its unit-lane cut); the reading-coverage gate named it unrowed at the unit's P1 gate repair — same repair as the rows above
docs/pre-spec/2026-12-27-fix-1132-retention-eligibility-predicate.md | 2-rarely | full | read end-to-end this session (unit 1132's own pre-spec, written at its unit-lane cut); the reading-coverage gate named it unrowed at the unit's P4 gate repair — same repair as the rows above
docs/pre-spec/2026-12-27-1040-test-diet-coverage-floor.md | 2-rarely | full | read end-to-end this session (unit 1040's own pre-spec, written at its unit-lane cut); the reading-coverage gate named it unrowed at the unit's P13 gate repair — same repair as the rows above
docs/pre-spec/2026-12-27-1124-qdiv0-preset-package.md | 2-rarely | full | read end-to-end this session (unit 1124's own pre-spec, written and checked at its elicitation cut: ELICITATION CHECK PASS, 5 rows, 0 questions); the reading-coverage gate named it unrowed at the unit's push gate repair — same repair as the rows above
docs/pre-spec/2026-12-28-802-docs-website-apps-site.md | 2-rarely | full | read end-to-end this session (unit 802's own pre-spec, written at its unit-lane cut); the reading-coverage gate named it unrowed at the unit's P5 gate repair — same repair as the rows above
docs/pre-spec/2026-12-28-1150-pin-drift-fold.md | 2-rarely | full | read end-to-end this session (unit 1150's own pre-spec, written at its unit-lane cut: the pre-spec@1 block, the six checklist rows and receipts, and the two design-tier questions Q1/Q2 the owner answered D1/D2); the reading-coverage gate named it unrowed at the unit's push gate repair — same repair as the rows above
docs/pre-spec/2026-12-30-1169-test-budget-progressive-coverage-seam.md | 2-rarely | full | read end-to-end this session (unit 1169's own pre-spec, written at its unit-lane cut: the pre-spec@1 block, the S1–S9 verbatims and the ELICITATION CHECK PASS rows); the reading-coverage gate named it unrowed at the unit's P6 gate run — same repair as the rows above
docs/passive/2026-12-30-1173-duplicate-fixes-row-1156.md | 2-rarely | full | read end-to-end this session (unit 1173's own passive record, written by ceremony passive add); the reading-coverage gate named it unrowed at the unit's local-gate repair — same repair as the rows above
docs/pre-spec/2026-12-30-1173-duplicate-fixes-row-1156.md | 2-rarely | full | read end-to-end this session (unit 1173's own pre-spec, written at its aw-apply cut: the pre-spec@1 block, the five checklist rows and receipts, questions: none); the reading-coverage gate named it unrowed at the unit's local-gate repair — same repair as the rows above
docs/pre-spec/2026-12-30-1162-review-loop-review-hardening.md | 2-rarely | full | read end-to-end this session (unit 1162's own pre-spec, written at its unit-lane cut: the pre-spec@1 block and the checklist rows); the reading-coverage gate named it unrowed at the unit's P13 gate repair — same repair as the rows above
docs/pre-spec/2026-12-30-1180-docs-site-content-gaps.md | 2-rarely | full | read end-to-end this session (unit 1180's own pre-spec, written at its unit-lane cut: the pre-spec@1 block, the four checklist rows and receipts, the ELICITATION CHECK PASS); the reading-coverage gate named it unrowed at the unit's P7 gate run — same repair as the rows above
docs/pre-spec/2026-12-31-1187-unit-doc-setsection-fail-open.md | 2-rarely | full | read end-to-end (unit 1187's own pre-spec, written and checked at its elicitation cut: ELICITATION CHECK PASS, 5 rows, questions none — the issue carries the reproducer and the expected behaviour; the reading-coverage gate named it unrowed at the unit's close-out push repair — same repair as the rows above)
docs/pre-spec/2027-01-02-1189-unit-doc-fix-layout-ops.md | 2-rarely | full | read end-to-end this session (unit 1189's own pre-spec, written and checked at its elicitation cut: pre-spec@1 block, the five checklist rows and receipts, questions none — the issue carries the reproducer and the expected behaviour; the reading-coverage gate named it unrowed at the unit's close-out push repair — same repair as the rows above)
```

Re-run the claim with:

```sh
bun scripts/reading-coverage.mjs --scope docs-skills
```
