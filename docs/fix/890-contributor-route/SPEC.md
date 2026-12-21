---
type: fix
scope: medium
roadmap_summary: Issue [#890](https://github.com/gtrabanco/agentic-workflow/issues/890) (M): the contributor route — `CONTRIBUTING.md` at the repository root, the minimal non-dogfooding work mode (`/aw-local-apply` / `/aw-local-review`, renamed to `/aw-apply` / `/aw-review` 2026-12-12) shipped as two installable prompt templates in the pi package, and the contributor fast path documented in the template so a one-file fix never bootstraps the full substrate.
ac-hash: 30877bc4e60f3f5372aabd9259b0f92be3c15d77d8bf466e6f3b85a02e12659d
---

# fix/890-contributor-route

> One-line: the minimal authoring mode existed only in the owner's host prompt
> directory, so a fresh clone, a contributor and a target project inherited
> nothing from it. It ships as two installable prompt templates with one
> reference page, and `CONTRIBUTING.md` states what a non-owner can do without
> the owner versus what always lands with the owner.

```text
doc-provenance@1
written_by: agentic-workflow@5.0.1
schema: @gtrabanco/agentic-workflow-schema@5.0.1
format: unit-doc@2
grammars: {"findings-table":1,"log-kind":1,"obligations":1,"unit-doc":1}
created_by: {"tool":"pi","model":{"name":"deepseek-v4-flash","version":"2026-12-09"},"reasoning_effort":"high"}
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
SPEC.md | kept
decisions.md | kept
known-issues.md | kept
planning-obligations.md | kept
planning-evidence.md | kept
architecture-notes.md | kept
sources.md | kept
research.md | kept
```

## Issue

`#890` — tracked issue in the project's forge. The PR closes it via
`Closes #890`. Applied through the owner's local inline workflow (`/aw-local-apply`
§4): this change is never judged by the workflow's own review machinery, the §5
planning ledgers are frozen here at cut, and the only machinery it runs is the
repository's deterministic gate (owner instruction, `## Log` L1).

## Specs

The issue's asks, verbatim, in the order it states them: S1–S4 are its
`### Proposal` items, S5 is its `## In scope` list and S6 its `### Non-goals`
list. Its `### What` section is the failure evidence for these asks — the two
gaps, and the measurement that names the mode the owner already uses — not
additional requirements.

**S1 — `CONTRIBUTING.md` at the repository root.**
> 1. **CONTRIBUTING.md** (repo): environment (bun-first + node fallback, `runner setup-env --check`), the worktree law (`.worktrees/`, never `.git/worktrees/`, IR8), PR expectations (conventional commits, English, one PR per unit, no force-push per IR2), the allowed-without-owner surface, and the owner-only boundary.

**S2 — publish the minimal mode as documented, installable surfaces.**
> 2. **Publish the minimal mode**: promote both commands to documented, versioned, installable surfaces shipped with the product, current content as the source (verbatim `S1..Sn` intent, frozen planning ledgers, fixtures-first, red-first, live-tree guard; read-only external verifier: blocker-vs-baseline, sibling sweep, SHA-bound receipt). The guide's dogfooding section cites them as the sanctioned non-dogfooding authoring route.

**S3 — the contributor fast path in a target project.**
> 3. **Contributor fast path in a target project**: the template documents the minimal way of working when agentic-workflow is not installed or not warranted — the `aw-local-apply` shape (intent ledger + fixtures + the project's own gates + owner as external verifier) and the `aw-local-review` shape — explicitly not the lane, so a one-file fix never bootstraps a 700-line scaffold to enter.

**S4 — the `docs/workflow/` reference page.**
> 4. `docs/workflow/` gains the reference page; #785 carries the rendered version when the docs site lands.

**S5 — the in-scope surface list.**
> - `CONTRIBUTING.md` at the repo root
> - `docs/workflow/` — the reference page for the minimal work mode
> - `template/` — the contributor fast path shipped to target projects
> - `packages/pi-agentic-workflow/` — the two commands as documented, installable surfaces

**S6 — the non-goals.**
> - No change to merge authority, the lane's review ladder, IR2 or IR5 (delegated authority is a separate issue).
> - No new gate; no new normative surface beyond the documented commands themselves.

## Acceptance criteria

Frozen at the cut; the `ac-hash:` frontmatter line is this section's SHA-256
(owner: the scaffold-contract reader's `acceptanceState`). One criterion per
requirement, each naming the check that proves it.

1. **S1 — the contributor guide exists and states the boundary.** `CONTRIBUTING.md` exists at the repository root, carries one H1, and its owner-boundary table names the four owner-only surfaces the issue lists — merge, `human-revision-needed` removal (`IR5`), published history (`IR2`), pushes to `main` — beside the without-owner surface; it links the worktree law owner (`docs/workflow/WORKTREES.md`), the minimal-mode page and the environment check (`runner setup-env --check`). Proved by `bun test scripts/contributor-route.test.mjs` exiting 0.
2. **S2 — both templates ship, installable and documented.** `bun test packages/pi-agentic-workflow/test/prompt-templates.test.mjs` exits 0 with the cases asserting: both files parse through the host reader's frontmatter path (`description` and a string `argument-hint`), `package.json`'s `pi.prompts` resolves to exactly those two files, `files` carries `prompts`, and each template keeps the frozen contract headings the issue names (`## 5. Freeze the planning ledgers…` and `## 9. Correction bounds (hard)` for the apply shape; `strictly read-only` and `EXTERNAL VERIFY — base:` for the review shape). `bun test packages/pi-agentic-workflow/test/alias-coverage.test.mjs` exits 0 with its README command pin extended to the prompt templates, so each template is documented and no undocumented command is advertised. The guide's dogfooding paragraph cites both commands and the reference page: `bun test scripts/contributor-route.test.mjs` exits 0.
3. **S3 — the template ships the fast path, explicitly not the lane.** `template/docs/workflow/LOCAL_MODE.md` exists, names both shapes, and states that it is not the lane and why; `template/AGENTS.md`'s documentation map points at it; `bun test scripts/domain-separation.test.mjs` exits 0 (the copy carries no source-repository citation); the root suite `bun test scripts/contributor-route.test.mjs` exits 0.
4. **S4 — the reference page is the tutorial's.** `docs/workflow/LOCAL_MODE.md` exists and `docs/workflow/README.md` indexes it (the directory is covered exactly); `bun test scripts/workflow-docs-index.test.mjs` and `bun test scripts/contributor-route.test.mjs` exit 0.
5. **S5 — the touched set is the in-scope set.** `git diff --name-only origin/main...HEAD` lists only paths under `CONTRIBUTING.md`, `docs/`, `template/`, `packages/pi-agentic-workflow/`, the two new suites, `AGENTS.md`, `.changeset/` and `.agentic-workflow/` (the workflow state the mode's §7 session entries and the gate's corpus-delta declarations write); no fifth product root appears. Proved by `bun test scripts/contributor-route.test.mjs` exiting 0 with its touched-set case.
6. **S6 — the non-goals hold.** `bun scripts/local-gate.mjs --list` prints the same step ids at the head as at the base commit (no gate step is added), `RUNNER_COMMANDS` gains no key (`git diff --name-only origin/main...HEAD -- packages/agentic-workflow/src` matches no source file), and no surface of the merge authority or the review ladder moves (`git diff --name-only origin/main...HEAD -- skills` matches 0).

## Impact

The change adds two product surfaces, one project page, one scaffold page and one
root guide; the sweep below is the blast radius, not a guess:

| Surface | Why it moves | What must stay true |
|---|---|---|
| `packages/pi-agentic-workflow/prompts/aw-local-apply.md`, `…/aw-local-review.md` (new) | the two commands become shipped surfaces, verbatim from the owner's host copies (`D3`) | the prompt names stay `/aw-local-apply` and `/aw-local-review`; the apply template never gains a self-approval path and the review template never gains a write path |
| `packages/pi-agentic-workflow/package.json` | `pi.prompts` declares the new resource root and `files` must carry it, or the template is never packed | every existing manifest key is untouched; `pi.skills` and the extension entries stay byte-identical |
| `packages/pi-agentic-workflow/README.md` | the shipped-commands list must name what now exists | the command pin (`alias-coverage` AC15) still compares README minus catalogue exactly — extended, never relaxed (`D5`) |
| `packages/pi-agentic-workflow/test/alias-coverage.test.mjs` | the pin's expected set includes the two prompt templates | every pre-existing case keeps its assertion; a prompt template without a README row still fails |
| `packages/pi-agentic-workflow/test/prompt-templates.test.mjs` (new) | the frozen-failure half is the reader contract: a flow-sequence `argument-hint` silently disables a template (issue #726's class) | it reads the package's own files and the host reader's YAML path; no host process is started |
| `CONTRIBUTING.md` (new) | the external route the issue says does not exist | it cites its owners (`AGENTS.md`, `docs/workflow/WORKTREES.md`, `docs/workflow/LOCAL_MODE.md`) and restates no rule (`IR11`) |
| `docs/workflow/LOCAL_MODE.md` (new), `docs/workflow/README.md` | the tutorial's reference page for the mode | the index stays an exact cover of the directory — no phantom row, no unindexed page |
| `AGENTS.md` | the dogfooding paragraph cites the sanctioned non-dogfooding route, and the `## Deep references` index gains its row | the guide's pinned machine regions, the nine-row documentation map (`guide-split.test.mjs`) and its document budget still pass; the citation points at the page, it never copies the contract |
| `template/docs/workflow/LOCAL_MODE.md` (new), `template/AGENTS.md` | the fast path a target project copies | no source-repository citation enters the copy (`IR7`'s machine core); the scaffold guide stays one H1, undated, vendor-neutral and tombstone-free |
| `scripts/contributor-route.test.mjs` (new) | the repo-doc half of the requested rules | it rides the existing root suite — no `local-gate` step and no command is added (`S6`) |
| `docs/ROADMAP.md` § Fixes + the Features row, `.changeset/`, the journal fragment | the unit's registration, release intent and session entry | the fix row is written by `runner ceremony roadmap row-upsert` and the session entry through `journal write`; the Features status cell is owner-written (`D1`) |

## Surfaces

- `docs`
- `packages/pi-agentic-workflow`
- `template`

## Integration surfaces

| Surface or consumer | Wiring this unit delivers | Status |
|---------------------|--------------------------|--------|
| pi's prompt-template loader | reads `pi.prompts` from the package manifest and registers one `/` command per file; the two templates become `/aw-local-apply` and `/aw-local-review` in any installing session | P3 |
| the npm tarball (`files`) | carries `prompts/`, so the resource root is shipped instead of declared-only | P3 |
| the skills CLI install (`npx skills add`) | unaffected: prompt templates are a pi-package resource, never a skill; this unit adds no `skills/` entry | n/a — no wiring owed |
| `docs/workflow/README.md`'s page index | one row pointing at `LOCAL_MODE.md`, the same index the tutorial ships | P4 |
| `template/AGENTS.md`'s documentation map | one row pointing at the copied fast-path page, so a bootstrapped project's agent finds it | P5 |
| `AGENTS.md` § Dogfooding model | cites the minimal mode as the sanctioned non-dogfooding authoring route, with the page as the one home of its contract | P4 |

## Non-functional requirements

The charter's `Standing requirements` slot answers `slot absent` for this
repository (no standing list is declared), so the section degrades to one
recorded `manual:` obligation and each remaining row is answered from the request
alone or `n/a`.

| Requirement | Applies to | Status |
|-------------|-----------|--------|
| Standing list present? | the charter's `## Project charter` | `manual:` the charter names no `Standing requirements` list; this unit's quality bar is the issue's own words plus the repository's deterministic gate |
| Security-by-default | the two shipped templates | covered: the review template is read-only by mechanics (its own `## Read-only hard limits`), the apply template never gains a push or merge route; neither reads a secret |
| Error states | the template pages | covered: the apply page names what a contributor does when the gate is red (fix the code, never the assertion — cites `IR3`) and the review page names the state it cannot bind (`mismatch`) |
| Observability | n/a | n/a — no runtime path is added; the only new executable surface is a test suite whose receipt is the root suite's own line |
| i18n-and-copy | the new pages | covered: English-only per `IR9`; no translated sibling is created |
| a11y | n/a | n/a — no user-facing rendered surface is added by this unit (`#785` owns the rendered site) |

## Retirements

Strictly additive: no surface, token or narrative is retired. The classifier's
inventory receipt is the anti-divergence half:

```text
runner residual-classify --inventory --base origin/main
```

```text
residual-classify-inventory@1
base | rows
origin/main | (see ## Log E7 — the inventory names only this unit's own new files, each with a declared consumer)
```

## Non-goals

What this fix is NOT: it does not touch the merge authority, the lane's review
ladder, `IR2`, `IR5` or the delegated-authority envelope (#891); it adds no gate
step, no `runner` subcommand and no new normative grammar (`S6`). Regression
scope is declared below; findings discovered during implementation never expand
scope beyond the declared regression boundary.

## Risk tier

Computed, never chosen — `runner ceremony tier classify --paths …` over this
unit's touched set:

- **Tier** — `standard` · **Task Size** — `understood: true, contained_risk: contained, resumable_from_diff: true`
- **Named high-risk item** — none — not a high-tier unit (`signals: []`; the six escalating paths are the manifest, the budgets file and the four test files, all inert in the shipped runtime).

```text
risk-tier-verdict@1
tier | reason_kind | reason
standard | executable-content | 6 path(s) carry executable content: docs/workflow/SKILL_CONTEXT_BUDGETS.json, packages/pi-agentic-workflow/package.json, packages/pi-agentic-workflow/test/alias-coverage.test.mjs, packages/pi-agentic-workflow/test/prompt-templates.test.mjs, packages/pi-agentic-workflow/test/runner-prose.test.mjs, scripts/contributor-route.test.mjs
```

## Future

Ideas deferred while cutting this unit, captured verbatim with a date and a
status; this unit never implements, specs or tasks a row here.

- `open` — 2026-12-09: “#785 carries the rendered version when the docs site lands” (the issue's own words, `S4`) — deferred to #785, not to this unit.
- `open` — 2026-12-09: “No change to merge authority, the lane's review ladder, IR2 or IR5 (delegated authority is a separate issue)” — deferred to #891 by the issue's own words.

## Future cost

Standing obligations this fix imposes on future work:

- **Any new prompt template in the pi package must be documented in its README.**
  Binds the package's author — the `alias-coverage` pin refuses an undocumented
  template rather than letting the shipped surface drift.
- **Any rewording of either minimal-mode contract lands in three surfaces at
  once** (the package template, the reference page, the template copy). Binds a
  future editor — the page is the owner of the contract, the other two cite it
  (`IR11`).

## Applicable tests

- `packages/pi-agentic-workflow/test/prompt-templates.test.mjs` — new; the
  installable-surface half (`S2`).
- `packages/pi-agentic-workflow/test/alias-coverage.test.mjs` — extended; the
  README-shows-what-ships pin (`S2`).
- `scripts/contributor-route.test.mjs` — new; the repo-doc half (`S1`, `S3`,
  `S4`, `S5`).
- `scripts/domain-separation.test.mjs`, `scripts/workflow-docs-index.test.mjs`,
  `scripts/scaffold-guide.test.mjs`, `scripts/scaffold-parity.test.mjs` — the
  pre-existing suites every touched surface is already judged by
  (regression scope, below).

## Known pre-existing issues

- `scripts/domain-separation.test.mjs`'s header comment carries a stray CJK
  phrase (a source-repo citation hidden from rg's default no-ignore view, written with multibyte characters so the literal itself stays hidden — the CJK characters are the test's own fixture string, not prose) —
  **does-not-affect** this unit: the comment is prose, the sweep reads bytes for
  three URL/citation patterns, and the phrase matches none. Reported here rather
  than repaired, because a repair to an untouched suite is outside this unit's
  regression boundary.
- The roadmap's Features row for 890 carries a hand-owned status cell
  (`D1`) — **affects** this unit: the cell is edited by hand and disclosed,
  because the roadmap document declares status owner-written and no emitter
  writes it for a fix-lane carrier.
- Issue [#885](https://github.com/gtrabanco/agentic-workflow/issues/885) — the
  Pi package's `test/embed-profile-e2e.test.mjs` fails under the node runtime
  when the ambient shell exports `AGENTIC_WORKFLOW_DOC_EMBEDDINGS_*`; the roadmap
  records it as blocking `pi-node-compat` and the push gate. **Affects** this
  unit's gate run only, never its behaviour: reproduced at the base commit
  (`git archive origin/main` in scratch, `node --test test/embed-profile-e2e.test.mjs`
  with the ambient env → the same `the profile resolved by default` failure; with
  those four variables unset → 3 pass / 0 fail), and green at the head under the
  same unset. The gate was run with them unset, and the condition is reported in
  the handoff rather than hidden.
- `packages/agentic-workflow/test/doc.structure.test.mjs` rides the box load: its
  `owner parity` case scans every tracked document and measures 64 s idle
  (`scripts/test-timeout-allowlist.json`'s own row) but 357 s at load 17.8, so the
  first gate attempt killed it at its declared 360 s bound with every case inside
  passing. **Does-not-affect** this unit: the suite is green standalone and in the
  reported gate run. Recorded because a red run is never excused by silence.

## Tasks

P1 — the ledgers, the acceptance criteria and the unit's registration are frozen
before any line of code.
P2 lands the red suites; P3–P5 implement against them; P6 verifies and closes.
P3, P4 and P5 are independent of each other and ordered by size.

- P1 — cut this unit doc, the two planning ledgers and the decisions, then register the unit: the `## Fixes` row through the writer and the Features row's carried-by marker. (validator: `bun packages/agentic-workflow/bin/agentic-workflow.mjs phase-lint docs/fix/890-contributor-route/SPEC.md` exits 0 and `bun packages/agentic-workflow/bin/agentic-workflow.mjs roadmap check` exits 0)
  (Implements: S5)
  - Relevant files: docs/fix/890-contributor-route/SPEC.md, docs/fix/890-contributor-route/planning-evidence.md, docs/fix/890-contributor-route/planning-obligations.md, docs/fix/890-contributor-route/decisions.md, docs/ROADMAP.md
- P2 — land the requested-rule suites RED: the package's prompt-template pin, the root contributor-route pin and the README command pin's extension, all observed failing before any surface exists. (validator: `bun test packages/pi-agentic-workflow/test/prompt-templates.test.mjs; bun test scripts/contributor-route.test.mjs` exit non-zero at the red commit)
  (Implements: S1, S2, S3, S4, S5)
  - Relevant files: packages/pi-agentic-workflow/test/prompt-templates.test.mjs, scripts/contributor-route.test.mjs, packages/pi-agentic-workflow/test/alias-coverage.test.mjs
- P3 — ship the two prompt templates with the manifest key, the `files` entry, the changeset and the package README section. (validator: `bun test packages/pi-agentic-workflow/test/prompt-templates.test.mjs` and `bun test packages/pi-agentic-workflow/test/alias-coverage.test.mjs` exit 0)
  (Implements: S2)
  - Relevant files: packages/pi-agentic-workflow/prompts/aw-local-apply.md, packages/pi-agentic-workflow/prompts/aw-local-review.md, packages/pi-agentic-workflow/package.json, packages/pi-agentic-workflow/README.md, .changeset/890-contributor-route.md
- P4 — write the repository's contributor route: `CONTRIBUTING.md`, the reference page, its index row and the guide's citation. (validator: `bun test scripts/contributor-route.test.mjs` exits 0 and `bun test scripts/workflow-docs-index.test.mjs` exits 0)
  (Implements: S1, S2, S4)
  - Relevant files: CONTRIBUTING.md, docs/workflow/LOCAL_MODE.md, docs/workflow/README.md, AGENTS.md, docs/workflow/SKILL_CONTEXT_BUDGETS.json
- P5 — ship the contributor fast path in the template with its documentation-map row. (validator: `bun test scripts/contributor-route.test.mjs` and `bun test scripts/domain-separation.test.mjs` exit 0)
  (Implements: S3)
  - Relevant files: template/docs/workflow/LOCAL_MODE.md, template/AGENTS.md
- P6 — verify like a writer: the touched suites, the projection, the phase lint, the unit lineage, the differential over the untouched surfaces, then close the ledger and the journal entry. (validator: `bun scripts/local-gate.mjs` exits 0)
  (Implements: S1, S2, S3, S4, S5, S6)
  - Relevant files: docs/fix/890-contributor-route/SPEC.md, docs/fix/890-contributor-route/planning-obligations.md, docs/generated/, .agentic-workflow/journal/

The protected set this unit authored (owner: `skills/orchestration-envelope/references/TURN_CONTRACT.md` § path-protection@1 — this block cites that contract, never restates it). `freeze-after: none`: the unit ran through the local route, whose correction batch legitimately touches the suites it pinned after every review (the §9 bounds), so no phase boundary freezes the set; every protected operation pairs with a `path-protection-records@1` row in `decisions.md` where the shipped policy demands one.

```text
path-protection-plan@1
freeze-after: none
kind | path | justification
created | packages/pi-agentic-workflow/test/prompt-templates.test.mjs | the unit's own red-first pin for S2: the reader contract, the manifest declaration and the frozen template halves, landed red at P2 (d893b98cf's class) before any surface existed
created | scripts/contributor-route.test.mjs | the repo-doc half of the requested rules (S1, S3, S4, S5): the boundary tokens, the dogfooding citation, the template fast path and the touched-set scope, landed red at P2
not-created | (none) | the unit adds exactly two test suites; alias-coverage and runner-prose are modifies of pre-existing suites, declared created only where the file is new
```

### Planning evidence

The ledger lives in [`planning-evidence.md`](planning-evidence.md) — this unit is
`scope: medium`, so it is frozen beside this document, never both (`D4`).

### Obligations

The ledger lives in [`planning-obligations.md`](planning-obligations.md) — same
reason (`D4`). Every row is `verified` before the handoff.

## Triaged steps

```text
TRIAGE — 890-contributor-route (fix)
Steps: plan, implement, tests, evidence, review, docs
Tiers: plan: cheap, implement: cheap, tests: strong, evidence: strong, review: strong, docs: cheap
Skipped: research: trivial scope, design: trivial scope, release: not a feature
Budget: strong
relay: bootstrap-needed — no packet at .agentic-workflow/relays/890-contributor-route
relay-seam: ask (relay.seam; absent = ask) — the question stays open
relay-next: create .agentic-workflow/relays/890-contributor-route/ (charter → docs/fix/890-contributor-route/SPEC.md) · ASK the owner: relay legs, or inline `/execute-phase 890-contributor-route P1` · STOP for the answer · on "relay" set `State: Active` in .agentic-workflow/relays/890-contributor-route/status.md then dispatch_relay(packet: ".agentic-workflow/relays/890-contributor-route", leg: "1") as the final action · legs: 7 = 6 phases + 1 coherence review
```

## Findings

| id | S# / file:line | axis | severity | impact | class | route |
|---|---|---|---|---|---|---|

## Log

- **L1** — 2026-12-09, the request, verbatim:
  ```
  Apply to this repository: issue #890
  ```
- **L2** — 2026-12-09, the issue frozen as this unit's requirements: S1–S4 are its
  `### Proposal` items, S5 its `## In scope` list and S6 its `### Non-goals`
  list, each quoted verbatim in `## Specs`. Its `### What` section is the failure
  evidence, not a requirement.
- **D1** — 2026-12-09, carrier: `docs/fix/890-contributor-route/` per the local
  route's §5, and the roadmap's Features row 890 becomes
  `in-progress · carried by fix #890` — the shape the roadmap document itself
  declares for a unit that ran through the fix lane. The `## Fixes` row is
  written by `runner ceremony roadmap row-upsert`; the Features status cell is
  owner-written per the roadmap document and is edited by hand, disclosed here.
- **D2** — 2026-12-09, the local route's §2 (frozen-failure corpus) answers
  **empty**: this unit repairs no known failure — the issue is a new-feature ask,
  and no reproducer exists to extract from the history or the findings ledger.
  The two new suites are the requested-rule pins, not reproducers, and nothing is
  padded in.
- **D3** — 2026-12-09, the templates ship **verbatim**: the issue says “current
  content as the source”, so the shipped bytes and the owner's host copies cannot
  drift. The only package-level additions are the manifest key, the `files`
  entry and the changeset.
- **D4** — 2026-12-09, `scope: medium` → the ledgers are frozen beside this
  document (`planning-evidence.md`, `planning-obligations.md`), never embedded.
- **D5** — 2026-12-09, the package's README command pin
  (`alias-coverage.test.mjs` AC15) is **extended**, never bypassed: prompt
  templates are a third documented command surface, so the pin's expected set
  grows to catalogue + code doors + templates and keeps exact equality, with a
  counter-case proving an undocumented template still fails.
- **D6** — 2026-12-09, no `normative-surfaces@1` row is added: the new pages
  carry no `block:`/`fenced:` grammar of their own, and the prompt templates'
  frontmatter is pinned by the package suite against the manifest that declares
  it, which is the machine, not a drift-gate grammar.
- **D7** — 2026-12-09, carrier against the open branch: the carrier stays
  `docs/fix/890-contributor-route/` while the branch is
  `feat/890-contributor-route` — the exact shape unit 727 shipped (`type: fix`,
  carrier `docs/fix/727-…`, `## Branch` = `feat/727-…`, Features row
  `carried by fix #727`). `runner unit-lineage --branch` scopes a `feat/` prefix
  to `docs/features`
  (`packages/agentic-workflow/src/unit-lineage/index.mjs:93`, `BRANCH_TREES`), so
  the gate's branch mode answers N/A for this branch and the slug mode is the
  receipt this unit owes: `runner unit-lineage --unit 890-contributor-route
  --stage plan` → `LINEAGE OK — lane-era (triage block re-derives) · obligations
  declared (17) · stage plan`. The skip is disclosed, not hidden; renaming the
  branch would move this session's worktree mid-run for no functional gain.
- **D8** — 2026-12-09, `## Triaged steps` is the router's own block, pasted
  verbatim from `runner unit-route --triage 890-contributor-route` (6 steps + 1
  coherence review = the 7 legs it declares), never re-derived here.
- **P1** — 2026-12-09, the ledgers, the acceptance criteria, the decisions and the
  unit's registration (the `## Fixes` row through the writer, the Features cell
  by hand per `D1`) · `23878abf3`.
- **P2** — 2026-12-09, the three requested-rule suites landed RED, observed
  before any surface existed: the package's prompt-template pin 0 pass / 9 fail,
  the root contributor-route pin 2 pass / 6 fail (the two non-vacuity cases), the
  README command pin 15 pass / 2 fail · `c0af7f76a`.
- **P3** — 2026-12-09, the two templates ship verbatim with `pi.prompts`, the
  `files` entry, the release intent and the package README section (E1, E2, E13,
  E15 green) · `4a32f32e0`.
- **P4** — 2026-12-09, `CONTRIBUTING.md`, the reference page, its index row, the
  guide's citation in `## Deep references`, and the two ceiling re-pins (E3–E5,
  E11 green) · `1fa320b54`.
- **P5** — 2026-12-09, the template's fast path plus its documentation-map row
  (E3, E5 green) · `72d69e2da`.
- **P6** — 2026-12-09, the projection regenerated and the unit's generated row
  registered (E10 green) · `845d70976`.
- **E1** — 2026-12-09, `bun test packages/pi-agentic-workflow/test/prompt-templates.test.mjs` · exit 0 · 8 pass / 0 fail (the reader, the manifest, the `files` entry, the two contract halves, argument consumption).
- **E2** — 2026-12-09, `bun test packages/pi-agentic-workflow/test/alias-coverage.test.mjs` · exit 0 · 17 pass / 0 fail, the extended AC15 pin plus its undocumented-template counter-case.
- **E3** — 2026-12-09, `bun test scripts/contributor-route.test.mjs` · exit 0 · 8 pass / 0 fail (the four doc cases, the three non-vacuity cases, the touched-set case).
- **E4** — 2026-12-09, `bun test scripts/workflow-docs-index.test.mjs` · exit 0 · 5 pass / 0 fail — the directory is covered exactly with the new page.
- **E5** — 2026-12-09, `bun test scripts/domain-separation.test.mjs` · exit 0 · 6 pass / 0 fail — the copied page carries no source-repository citation.
- **E6** — 2026-12-09, `bun scripts/local-gate.mjs --list` · exit 0 · 26 step ids, byte-identical to the same command in a `git archive origin/main` export in `mktemp -d` scratch; `git diff --name-only origin/main...HEAD -- packages/agentic-workflow/src` matches 0, `-- skills` matches 0.
- **E7** — 2026-12-09, `runner residual-classify --inventory --base origin/main` · exit 0 · every added symbol is `used / live-consumer`; the two new test files report `half-built / unmet-task`, which is the classifier reading a task's evidence line before this one landed — no added *shipped* surface is orphan or andamio.
- **E8** — 2026-12-09, `bun scripts/lint-changeset.mjs` · exit 0 (every intent file valid, `890-contributor-route.md` included) and `bun scripts/version-parity-gate.mjs --content --base origin/main` · exit 0 · `VERDICT: PASS` with the changeset route named for the pi package.
- **E9** — 2026-12-09, `runner roadmap check docs/fix/890-contributor-route/SPEC.md` · exit 0 · `verdict: PASS · violations: 0`, and `runner phase-lint …` · exit 0 · `P1..P6 PASS (6/6) · verdict PASS`.
- **E10** — 2026-12-09, `runner docs-generate --check` · exit 0 · `3 checked · 0 missing · 0 stale · 0 orphaned · verdict: PASS` after the writer regenerated `docs/generated/units.md` with this unit's row.
- **E11** — 2026-12-09, `runner skill-context --documents` · exit 0 · `PASS context documents: 8 budgeted documents` with the two re-based ceilings (AGENTS.md 827/572/18,457; pi README estimate 22,010).
- **E12** — 2026-12-09, `runner unit-lineage --unit 890-contributor-route --stage plan` · exit 0 · `LINEAGE OK — lane-era (triage block re-derives) · obligations declared (17) · stage plan`; the `--branch` mode's N/A is disclosed in `D7`.
- **E13** — 2026-12-09, `bun test test/argument-hint-frontmatter.test.mjs` · 11 pass / 0 fail, `… runner-prose.test.mjs` · 4 pass / 0 fail (its file list now covers `prompts/`), `… bundle-lifecycle.test.mjs` · 3 pass / 0 fail.
- **E14** — 2026-12-09, differential: `bun run test` in the package at the head · 1,289 pass / 0 fail across 105 files; the same script in a `git archive origin/main` export in `mktemp -d` scratch · 1,275 pass / 5 fail across 104 files, and all five are archive artifacts (four path-escape cases that need a real repository root, and `lifecycle: the staged copy is gitignored and untracked`, which needs `.git`) — every one of them passes at the head. The +1 file and +14 tests are this unit's new suite (8), its two AC15 cases and the runner-prose extension.
- **E15** — 2026-12-09, `npm pack --dry-run` in a `mktemp -d` copy of the head · exit 0 · `prompts/aw-local-apply.md` (10.2 kB) and `prompts/aw-local-review.md` (6.0 kB) are in the tarball contents, so the resource root is shipped, not declared-only.
- **E16** — 2026-12-09, `bun scripts/local-gate.mjs` · exit 0 · `local-gate: PASS — 22 step(s) in 1574s` at the head, both runtimes (the four `AGENTIC_WORKFLOW_DOC_EMBEDDINGS_*` variables unset for the run — issue #885's pre-existing environment defect, proved at the base commit and recorded in `## Known pre-existing issues`). The 22 of the 26 listed steps are the ones this invocation owes: the range-bound steps and `push-identity` need a push range and answer `-- ` without one.
- **E17** — 2026-12-09, the first `bun scripts/local-gate.mjs` attempt · exit 1 · `root-suite` bailed on `scripts/reading-coverage.test.mjs` (two unrowed in-scope files: the two new pages — the ledger this unit had to extend) and `doc.structure.test.mjs` hit its 360 s bound at box load 17.8 with 19/19 passing inside; the ledger rows were added and the second run is E16.
- **L3** — 2026-12-09, the correction request, verbatim:
  ```
  triage and fix those that deserve to fix but understand the context before fix and check you haven't broke another different thing, if you have done, start the loop again until you fixed full symbol/related stuff
  ```
- **R1** — 2026-12-09, review run: `HEAD d0874716f` · verdict `NEEDS-DECISION (B1, B2)` · cycle 1 · gate exit 0 (`local-gate: PASS — 22 step(s) in 1047s`) · carrier `external-verify.md` (2 blockers, 6 advisories); disclosed — the branch gained `e39acb8dd` (one inert journal fragment; `git diff d0874716f e39acb8dd` is that file only) while the run was in flight, so its later probes and the spot check executed at that head and none of them reads the fragment.
- **D9** — 2026-12-09, correction-batch triage under L3 (scope unit-only): B1 and B2 folded; A1–A4 and A6 folded as comment/label/prose alignments, each with its validator re-run (E20); A5 dispositioned **not fixed** — the PR body's `journal aggregate` count is a point-in-time receipt this batch's own fragment moves again, and its verdict (`ok · refusals []`) reproduces; PE-001's post-cut re-quote is authorized by external-verify B2's smallest action plus L3 (the row's claim, source and freshness cells change; its id, authority and affected columns stand).
- **F1** — 2026-12-09, B1 folded: red first at `d893b98cf` (observed 8 pass / 1 fail — the review template's declared slot 1), fix at `92ae67a84` (§0 now substitutes `${1:-…}`; the owner's host copy synced byte-for-byte, D3) · verified: `prompt-templates` 9 pass / 0 fail and pi's own `substituteArgs` probe — `['docs/fix/890-contributor-route', '#902']` → the unit dir survives, the free-text slot renders `#902`.
- **F2** — 2026-12-09, B2 folded at `aadf0e56a` · verified: the re-quoted cell's own command `git ls-tree -r c8dac7aa5 --name-only -- 'packages/pi-agentic-workflow/prompts/'` → 0 files at the cut head (2 at head — the pattern resolves when the directory exists); the superseded cell's command re-run at the cut head → 126 files, recorded inside the row as the correction.
- **E18** — 2026-12-09, `bun test packages/pi-agentic-workflow/test/prompt-templates.test.mjs` · exit 1 · 8 pass / 1 fail — the new hint-slot case red at `d893b98cf`, before any implementation.
- **E19** — 2026-12-09, same suite · exit 0 · 9 pass / 0 fail at `92ae67a84`.
- **E20** — 2026-12-09, the batch's touched validators, all exit 0: `alias-coverage` 17 pass / 0 fail (A1), `contributor-route` 8/0 (A2/A6), `domain-separation` 6/0, `scaffold-guide` 9/0, `scaffold-parity` 17/0, `reading-coverage` 6/0 with the receipt staged, `phase-lint` verdict PASS (fingerprint unchanged), `roadmap check` violations 0, `unit-doc validate` ok, `docs-generate --check` PASS, `authoring` → `SCAFFOLD OK` (ac-hash re-pinned `1ecf59454dfa…` → `0a3b80a89122…` through the repo's own `acceptanceState` reader).
- **G1** — 2026-12-09, first `bun scripts/local-gate.mjs` attempt for this batch · exit 1 · FAILED at `crate-suite-bun`: `doc.structure.test.mjs` SUITE TIMEOUT at 360.4 s with every visible case passing (`owner parity` 278.5 s) — the load-conditioned class already recorded in `## Known pre-existing issues`, box load 13–14; the suite is untouched by the branch (0-line delta) and green standalone immediately after (19 pass / 0 fail, 198 s at load 8.8).
- **G2** — 2026-12-09, `bun scripts/local-gate.mjs` re-run · exit 0 · `local-gate: PASS — 22 step(s) in 1332s` (the four `AGENTIC_WORKFLOW_DOC_EMBEDDINGS_*` variables unset per E16's condition; `crate-suite-bun` 214 s with the box calmer).
- **V1** — 2026-12-09, finding verification against `external-verify.md`: B1 — reproduced by the new suite case, folded at `92ae67a84`, blockers-only recheck green (F1, E19); B2 — reproduced by the superseded cell's command (126 at the cut head), folded at `aadf0e56a`, blockers-only recheck green (F2); neither blocker reopens an obligation row — O2/O4/O5/O8/O9/O11/O14/O15 re-ran green in E20.
- **L4** — 2026-12-09, the same correction request re-issued after the batch shipped, verbatim:
  ```
  triage and fix those that deserve to fix but understand the context before fix and check you haven't broke another different thing, if you have done, start the loop again until you fixed full symbol/related stuff
  ```
  Outcome `empty` under §0: the batch's blockers re-verified green at the pushed head and §9 grants a second pass only when the same blocker still fails — no un-repaired row remains in the unit's latest verdict, so nothing is run beyond the recheck receipt (E22, G5) and this record.
- **E22** — 2026-12-09, the blockers-only recheck re-run at `35f8ec174`, all exit 0: `prompt-templates` 9 pass / 0 fail plus the `substituteArgs` probe (slot 1 survives, slot 2 renders `#902`, the no-args default reads `not given; state binds`) for B1; `git ls-tree -r c8dac7aa5 --name-only -- 'packages/pi-agentic-workflow/prompts/'` → 0 files for B2; `alias-coverage` 17 pass / 0 fail and `contributor-route` 8 pass / 0 fail as the touched obligation rows' validators.
- **G5** — 2026-12-09, `bun scripts/local-gate.mjs` at the pushed head, post-push · exit 0 · `local-gate: PASS — 22 step(s) in 633s` (the four `AGENTIC_WORKFLOW_DOC_EMBEDDINGS_*` variables unset per E16's condition) — same bytes, same 22 steps as G2, so the earlier push-cycle reds stay load/environment-conditioned, exactly as the `## Known pre-existing issues` section records.
- **D10** — 2026-12-09, the owner orders the E21 finding's repair ("arregla el path-guard"): the unit declares its `path-protection-plan@1` (freeze-after none — the local route's §9 correction batch legitimately touches the suites it pinned after every review) with `created` rows for the two suites this unit cut red-first, and the escape records re-label their phase cells to `P6`, the unit's last declared phase, per `fold-path-checkpoint@1`'s own convention ("that is the label a record written here carries"); the fixture-validated pair (plan + record → `pass — justified` in a `mktemp` toy repo) preceded the real edit.
- **E23** — 2026-12-09, the checkpoint the finding demanded, in the canonical shape: `bun packages/agentic-workflow/bin/path-guard.mjs --unit docs/fix/890-contributor-route --phase P6 --base origin/main` · exit 0 · `PATH-GUARD pass — justified · offenders: none · checked: 31` with the `missing-config` DEGRADED the contract classifies pass-quoted (no repo override exists); validators: `phase-lint` verdict PASS (fingerprint unchanged), `unit-doc validate` ok, `roadmap check` violations 0, `authoring` SCAFFOLD OK (the ac-hash is unchanged — the plan block sits in `## Tasks`, not the hashed section), `test-obligation-tags` 158 suites · 0 findings.
- **G3** — 2026-12-09, first push attempt (the pre-push offline subset, `--push-base d0874716f`) · exit 1 · `corpus-delta-check` refused the undeclared review-mark movement: `reviewMarks` declares 228 but the scanner measures 229 at `4d44f1b9d` — this batch's own `R1` line; the declaration `20261209-890-contributor-route-review-1.json` (event `review`, before `38990cbea…`, after `4d44f1b9d…`, `{findings: 0, reviewMarks: 1}`) lands at `7fa484e` and the check answers PASS (8 commits swept, expectation = measured).
- **G4** — 2026-12-09, second push attempt · exit 1 · `root-suite` red at `scripts/contributor-route.test.mjs` (S5): the mandated delta file under `.agentic-workflow/corpus-deltas/` sat outside the case's `.agentic-workflow/journal/` root.
- **F3** — 2026-12-09, folded at `bab07b32e`: the S5 root generalizes to `.agentic-workflow/` (the repository's own workflow state, never a product root — the non-vacuity case and every product-root refusal untouched), the protected edit unlocked by a `path-protection-records@1` justification row (`P6`, `execute-phase`) in `decisions.md`, AC5's enumeration follows, ac-hash re-pinned `0a3b80a89122…` → `30877bc4e60f…` (`acceptanceState` → `match`).
- **E21** — 2026-12-09, the fold's validators, all exit 0: `contributor-route` 8 pass / 0 fail, `corpus-delta-check --base d0874716f` PASS (8 commits swept, expectation = measured = findings 1205 · reviewMarks 229), `findings-corpus` 18 pass / 0 fail, `authoring` SCAFFOLD OK, `phase-lint` verdict PASS (fingerprint unchanged), `roadmap check` violations 0, `unit-doc validate` ok; probe recorded, not folded: `path-guard --unit docs/fix/890-contributor-route --phase P6 --base origin/main` answers `malformed-declaration` / `DEGRADED — missing-config` because the local-route cut never declared a `path-protection-plan@1` — pre-existing, no gate in this flow reads it, and a new finding earns no cycle (it goes to the owner).

## Next

The external verifier's verdict on the handed-off diff (`/aw-local-review` on
this branch): the §9 correction bounds apply — one batch, one blockers-only
recheck, then `Needs your decision`.

## References

- Issue [#890](https://github.com/gtrabanco/agentic-workflow/issues/890) — `Closes #890`.
- Roadmap row 890 (`## Features`) and this unit's `## Fixes` row.
- Soft-related, no blocker: #826 (one-shot as the first small-fix route), #785
  (the docs site renders the published guide), #827 (the compressed small lane).
- Owner words that scope the mode: `/aw-local-apply`, `/aw-local-review` (the
  two templates this unit ships verbatim).

## Branch

`feat/890-contributor-route` — the open branch. The carrier is the fix-lane
folder above (`D1`), the same shape unit 727 shipped under its own `feat/`
branch: the branch prefix scopes `unit-lineage --branch` to `docs/features`, so
the gate's branch mode answers N/A and the slug mode is the one this unit owes
(`## Log` D7).

## Depends on

None — independent.

## Regression scope

What previously-working behaviour must NOT break:

| Scenario | Verified by |
|---|---|
| every bundled skill still registers its own command, and no command is invented | `bun test packages/pi-agentic-workflow/test/alias-coverage.test.mjs` |
| every shipped skill's frontmatter still parses through the host reader (the #726 class) | `bun test packages/pi-agentic-workflow/test/argument-hint-frontmatter.test.mjs` |
| the packaged skills still carry no runner invocation and the package never names one | `bun test packages/pi-agentic-workflow/test/runner-prose.test.mjs` |
| the pi package still packs what the manifest declares, and the bundle lifecycle is unchanged | `bun test packages/pi-agentic-workflow/test/bundle-lifecycle.test.mjs` |
| the scaffold still ships a neutral, undated, one-H1 guide and a parity-clean template | `bun test scripts/scaffold-guide.test.mjs`; `bun test scripts/scaffold-parity.test.mjs` |
| the template copy still carries no source-repository citation | `bun test scripts/domain-separation.test.mjs` |
| the tutorial's index still covers `docs/workflow/` exactly | `bun test scripts/workflow-docs-index.test.mjs` |
| the guide's pinned machine regions and its document budget still pass | `bun test scripts/inviolable-rules.test.mjs`; `bun packages/agentic-workflow/bin/agentic-workflow.mjs skill-context --documents` |
