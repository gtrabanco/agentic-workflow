---
type: feature
scope: medium
---
# fix/435-project-charter

> One-line: `init-workspace` gains a project-charter step — a two-layer owner
> interrogation whose answers land where every downstream tier-0 read reaches
> them (agent guide + registered docs), audited for coverage by `audit-docs`.

## Issue

`#435` — "NEW FEATURE: project charter in init-workspace — two-layer owner
interrogation whose answers become tier-0 sources". Open, labels `promoted` +
`feature`, triaged 2026-11-06. The PR closes it via `Closes #435` in the body.

## Specs

**S1 — Apply issue #435 to this repository.**
> Apply to this repository: issue #435

**S2 — Identity layer, forced at bootstrap.**
> 1. **Identity layer — forced at bootstrap** (the workflow may not guess these): what the project is (web app / desktop / library / CLI / docs / infra repo); who uses it and why; where it is deployed and how it is served; the project's license; and the **ceremony profile seed** (see the piecewise-ceremony issue, `blocked-by` there).

**S3 — Domain layer, open-with-defaults.**
> 2. **Domain layer — open-with-defaults** (recorded as dated assumptions, surfaced by the first unit that needs them, not re-asked at every bootstrap): tests policy and the project's gate commands; dependency policy incl. selection criteria and third-party license respect; documentation policy (generated vs authored, serving, audit cadence, captures); required tooling; data/PII; i18n.

**S4 — Content rule (evidence-bound): decisions and policies, never derived description.**
> 3. **Content rule (evidence-bound)**: the charter records **decisions, policies and commands — never derivable-from-code description**. arXiv 2602.11988 found context files with repository *overviews* cost +20% tokens with no success gain while instructions work; arXiv 2601.20404 found root guides reduce tokens on real PRs. arXiv 2605.10039 (instruction adherence): content is positioned and sized per the documentation map, never one monolithic document.

**S5 — Mechanics reuse, none new.**
> 4. **Mechanics reuse, none new**: the interrogation is the existing `needs-input.mjs` / `open-questions@1` fail-closed flow (recommended option + why, one alternative, "Decide for me", "Explain the options"), batched, cheap-to-undo as dated assumptions; expensive-to-undo unanswered.

**S6 — Answers land in the agent guide + registered docs.**
> 5. **Answers land in the agent guide + registered docs** (documentation map rows), so the design/plan provenance searches reach them at tier-0 with no new machinery.

**S7 — Coverage is computed, not policed by prose.**
> 6. **Coverage is computed**: the declared mandatory sections are audited by `audit-docs` (the CAPABILITIES pattern), not policed by prose.

**S8 — Tooling behaviour of `init-workspace` preserved untouched.**
> 7. **Tooling behaviour of `init-workspace` is preserved untouched** — this adds the interrogation step; every existing consent gate stays.

**S9 — The charter's domain layer owns the verification-criteria catalogue.**
> The charter's domain layer (`open-with-defaults`) explicitly includes the **verification-criteria catalogue**: which acceptance criteria exist *at project level*, which review passes apply per surface type, what "done" means beyond the workflow's generic baseline (framework-specific gate commands, docs coverage, captures, manual-check rows).

**S10 — Provenance is mandatory per criterion.**
> **Provenance is mandatory per criterion** — `workflow-generic` / `project-declared` / `stamped assumption (dated)`; triage and execution consume the catalogue and never invent criteria silently.

**S11 — Non-technical owners get help-mode, never silent defaults.**
> **Non-technical owners**: where the project has no declared criteria, the interrogation enters help-mode (recommended option + why, "Explain the options", "Decide for me") so the owner can define them with guidance or let the agent propose them as recorded dated assumptions — never silent defaults.

**S12 — The catalogue's coverage is computed too.**
> Coverage of the declared catalogue is computed by `audit-docs` (same pattern as the mandatory sections), not policed by prose.

### Correction batch 2026-11-07 — owner request (frozen verbatim)

The 2026-11-07 `EXTERNAL VERIFY` block (`external-verify.md`) reported two
blockers and two advisories. The owner's request that routes them is frozen
here, verbatim:

**S13 — Repair both blockers and both advisories.**
> repair both the blockers and the advisories (owner, translated from Spanish)

**S14 — Prove the repair with evidence.**
> verify the repair with evidence (owner, translated from Spanish)

**S15 — Plan and evaluate the route before repairing.**
> plan and evaluate before repairing which route will be the right one to solve the problem (owner, translated from Spanish)

**Assumption A1 (recorded, not asked).** The "repair … the advisories" half is applied
to the **claims**, not to the reds they point at: both advisories' underlying
defects reproduce byte-identically at the base commit on surfaces this unit
never touches (`packages/pi-agentic-workflow/**` for the `pi-compat-guard`
TS2307 ×4; the crate suites' journals probe for S15), so repairing those here
would be another unit's surgery. Repairing an advisory means making its claim
true and re-runnable.

### Repair of the repair 2026-11-07 — owner request (frozen, translated from Spanish)

**S16 — Repair the repair batch's own defects.**
> Fix the defects of your repair (owner, translated from Spanish)

The defects are the batch's **own claims that its own commands contradict** —
not new findings, so this is the second correction batch the owner ordered, not
a cycle earned by the review:

1. AC2 and O18 stated a validator outcome nobody can observe: `rg -c` prints
   **nothing** on zero matches (exit 1), so "prints `0`" is not an outcome the
   command produces.
2. "seven fixtures" overstated the differential's corpus: the copy is the same
   bytes as the shipped template, so there are **six** distinct inputs.
3. The Impact bullet still read "prose-only" while the change has touched
   `scripts/review-loop-discipline.test.mjs` since D5.
4. `## Applicable tests` still read `n/a` while the repair batch's test impact
   is `targeted`.
5. `audit-docs` grew 3116 → 3246 est after this unit set its ceiling, and the
   growth was recorded nowhere.
6. P12's validator ended in "AC1–AC4 hold", a claim rather than a command and
   an outcome.
7. Found while applying 1–6: their replacements reproduced defect 1 — a
   validator that greps for a phrase its own text quotes matches itself, so the
   clean claim stayed unreachable. Every grep whose target is "this must be
   absent" is now scoped to the region that must be clean (`awk` over the `E9`
   log line, the `PE-015` row, the `## Impact` block), never the whole tree.

Route: all six are **text corrections plus one command rewrite**, no behaviour
changes, so there is no new RED test — pinning prose counts would invent the
ceremony §6 declines. The RED of this batch is each claim's own command run
against the claim (`## Log` `E10`).

## Acceptance criteria

One observable criterion per requirement of this correction batch; the unit's
own S1–S12 are proven by tasks P1–P10 and obligations O1–O14.

- **AC1** — `audit-docs` check 16's unfilled-slot scan is bounded to the guide's
  `## Project charter` section: it prints nothing on a filled charter while
  honest residual placeholders survive elsewhere in the guide, and it still
  prints the offending `path:line` for an unfilled identity **or** domain slot.
  Check: `node --test scripts/review-loop-discipline.test.mjs` (fixture matrix:
  raw template 11 lines · filled 0 · identity-partial 1 · domain-partial 1 ·
  no-section 0 · legal `unresolved — <question>` 0). *(S13)*
- **AC2** — `## Retirements` asserts only what its own command shows: no retired
  surface, every one of the change's 14 deleted lines enumerated as an in-place
  rewrite, the R100 fragment rename named, and the "no deletion outside this unit
  doc" sentence gone. Check:
  `rg -n "no deletion outside this unit doc" docs/fix/435-project-charter/SPEC.md`
  → no match, and the section's paths equal the six paths
  `git diff e1d94057 --numstat` reports with a non-zero deletion count, plus the
  `--name-status` R100 rename. Check:
  `awk '/^## Retirements/,/^## Non-goals/' docs/fix/435-project-charter/SPEC.md | rg -c 'no deletion outside'`
  → prints nothing (exit 1 — `rg -c` emits no `0` line). *(S13)*
- **AC3** — P10's declared validator reproduces at this head: the offline
  deterministic gate exits 0, and the default gate's pre-existing network-leg
  red stays declared in Known pre-existing issues instead of being claimed
  green. Check: `bun scripts/local-gate.mjs --skip-network` exits 0 with
  `local-gate: PASS`. *(S13)*
- **AC4** — O14's recorded run describes what the gate prints now: the
  `local-gate: FAILED` grep prints nothing on the offline gate, and the
  pre-existing reds are named as pre-existing. Check:
  `bun scripts/local-gate.mjs --no-bail --skip-network 2>&1 | rg "^local-gate: FAILED"`
  → no match, the row still `verified`, the run recorded in `## Log`. *(S13)*
- **AC5** — One correction batch, no new scope folded in: every edit of the
  first batch traces to a finding of the 2026-11-07 verify block, and that batch
  touched only this unit dir, `skills/audit-docs/SKILL.md`,
  `scripts/review-loop-discipline.test.mjs` and the session-log fragment. Check:
  `git diff --name-only 995b28de..2941ec6c` → those seven paths. *(S15)*
- **AC6** — Every reproducer of that verify block was observed RED before the
  edit and GREEN after, both runs recorded. Check: `## Log` `E8` (RED) and
  `E9`/`G5` (GREEN). *(S14)*
- **AC7** — No test relaxed to pass: the suite change is additive (the
  check-16 fixture matrix and its conditional pin), and D5's IS-2 count pin
  (15 → 16) is untouched. Check: `git diff 995b28de -- scripts/` adds no deleted
  assertion. *(S13)*
- **AC8** — Every validator states an outcome its command produces: AC2 and O18
  read "prints nothing (exit 1)" for the `rg -c` form, because `rg -c` prints
  nothing on zero matches. Check: the two commands re-run and their stdout is
  empty with exit 1. *(S16)*
- **AC9** — The unit doc's own claims survive their commands: the differential
  covers **six** distinct fixtures (the shipped template plus five derived — the
  copy is the same bytes), the Impact bullet names the suite the change touches,
  and `## Applicable tests` records the `targeted` set. Check — each grep scoped
  to the region that must be clean, because a validator quoting its own pattern
  matches itself:
  `awk '/^- \*\*E9\*\*/' docs/fix/435-project-charter/SPEC.md | rg -c "seven fixtures"`
  → prints nothing (exit 1);
  `awk '/^## Impact/,/^## Retirements/' docs/fix/435-project-charter/SPEC.md | rg -c "prose-only"`
  → prints nothing (exit 1);
  `awk -F'|' '/^\| PE-015 /' docs/fix/435-project-charter/planning-evidence.md | rg -c "seven fixtures"`
  → prints nothing (exit 1). *(S16)*
- **AC10** — `docs/workflow/SKILL_CONTEXT_BUDGETS.json` records `audit-docs`'
  post-repair measurement under the same ceiling (no re-base needed), so the
  growth the batch caused is visible where the ceiling was declared. Check:
  `rg -c "3246" docs/workflow/SKILL_CONTEXT_BUDGETS.json` matches ≥1 and
  `bun scripts/check-skill-context.mjs` prints `PASS context budgets`. *(S16)*

## Impact

- **`init-workspace` bootstrap** gains a pre-substrate charter step: the identity
  layer is asked and blocking (expensive-to-undo unanswered → the existing
  fail-closed flow), the domain layer is open-with-defaults (cheap-to-undo →
  dated assumptions, never re-asked at every bootstrap).
- **`init-workspace` upgrade mode** offers the missing charter blocks additively
  (its diff-against-current-template contract picks them up; never re-asking what
  the project answered).
- **`template/AGENTS.md`** carries the charter skeleton (identity slots + domain
  slots + the dated-assumption record) and two new documentation-map rows
  (charter, criteria catalogue) — a copied-but-unfilled template is the shape
  `audit-docs`' new check flags, not a silent pass.
- **`template/docs/workflow/VERIFICATION_CRITERIA.md`** — the criteria-catalogue
  template: per-criterion provenance from the closed set
  (`workflow-generic` / `project-declared` / `stamped assumption (dated)`).
- **`audit-docs`** gains one mechanical check (16) auditing charter + catalogue
  coverage with the CAPABILITIES pattern (rg-backed commands, not prose policing).
- **Consumers reached at tier-0 with no new machinery**: design/plan provenance
  searches reach the charter through the agent guide + map rows; triage and
  execution consume the catalogue.
- **Soft deps composed, not delivered here**: #436 owns the ceremony profile's
  machine grammar (this unit asks for the seed conceptually); #366's doc CLI is
  the future cheap reader; the #357 AGENTS.md-evidence rider composes at
  implementation.
- **Nothing live is touched**: skill prose, template docs, the attribution
  ledger, the roadmap row and this unit doc — plus one **suite pin**
  (`scripts/review-loop-discipline.test.mjs`: D5's contract-count update and the
  repair batch's IS-2b check-16 pin) whose only effect is to judge prose. No
  script, schema or package gains a runtime path.

## Retirements

Nothing is retired — no superseded surface, helper or narrative exists for a
charter that did not exist. The change is additive **in surface terms**: it adds
a bootstrap step, a template doc, two map rows, one audit check, one attribution
trio, one roadmap row and this unit doc.

The diff deletes 14 lines and renames one file. Every deletion is an **in-place
rewrite this change needs**, never a retired surface — measured, not asserted
(`git diff e1d94057 --numstat` → six paths with deletions, summing to 14;
`--name-status` → one R100 rename):

| path | deleted lines | what they were | recorded as |
|---|---|---|---|
| `docs/ROADMAP.md` | 1 | the empty fixes-table placeholder row (`none \| — \| — \| No fix is in flight.`) the unit's own registration replaces | P9 |
| `scripts/review-loop-discipline.test.mjs` | 4 | the `Check (1-15)` / `<n>/15` contract pin — audit-docs owns the count and the pin follows it | D5 |
| `skills/audit-docs/SKILL.md` | 4 | the pre-check-16 description tail and the `1-15` report contract, now `1-16` | P8 |
| `docs/workflow/SKILL_CONTEXT_BUDGETS.json` | 3 | the superseded `init-workspace` ceilings (4066 / 281) and the `audit-docs` description-only shape, re-based with the growth declared | P4, P8 |
| `skills/init-workspace/SKILL.md` | 1 | a route bullet rewrapped to carry the charter round | P4 |
| `skills/init-workspace/references/UPGRADE.md` | 1 | a sentence rewrapped to carry the additive charter offer | P7 |
| `.agentic-workflow/journal/…-manual.md` | rename (R100) | the fragment whose kind token `manual` sat outside `journal-fragment-grammar@1`'s closed set | D6 |

No file is deleted. Nothing survives in the tree that the change superseded.

## Non-goals

- **No force-filling of all questions at bootstrap** (the anti-pattern:
  reflexive answers that rot) — only the identity layer is blocking (issue
  `Non-goals`, verbatim).
- **No new receipt format**; the charter is prose + existing grammar blocks only.
- **No machine grammar for the ceremony profile** — #436's deliverable; here the
  identity layer asks for the seed conceptually and records the answer.
- **No doc-CLI section reader** — #366's; the charter lands in files the map
  already reaches at tier-0.
- **This repository's own `AGENTS.md` is not rewritten into a charter** — the
  repo's guide predates the charter and already carries its identity in the
  guide's own shape (D2); the unit ships the capability, it does not re-cut this
  repo's guide (the #357 evidence rider composes when it lands, not here).

## Risk tier

Computed, never chosen — `bun scripts/ceremony.mjs tier classify --paths` over
the planned paths at the cut head (`e1d94057`), verdict copied verbatim:

```json
{
  "contract": "risk-tier-verdict@1",
  "tier": "passive",
  "reason": "every changed path is documentation, an image or prose: no executable effect",
  "reason_kind": "no-executable-effect",
  "task_size": {
    "understood": true,
    "contained_risk": "contained",
    "resumable_from_diff": true,
    "ceremony": "none",
    "verification": "readback"
  },
  "signals": [],
  "paths": {
    "changed": [
      "skills/init-workspace/SKILL.md"
    ],
    "escalating": []
  }
}
```

- **Tier** — `passive` · **Task Size** — `understood + contained + resumable (ceremony: none, verification: readback)`
- **Named high-risk item** — `none — not a high-tier unit`

Carrier note (D1, `decisions.md`): the passive verdict's default carrier is
`docs/passive/<id>.md` with **no unit doc**; the owner's standing local workflow
for this change (S1, frozen request) explicitly orders the unit doc + planning
ledgers instead — "This command substitutes for the lane's plan step". The
unit-doc carrier is therefore cut by owner instruction; the deterministic gate
remains the whole verification either way, and no `ceremony passive add` record
is written for the same scope (the two carriers are mutually exclusive, never
both).

## Future

- The ceremony profile seed's **machine grammar** (a `@1` block, vocabulary,
  tier-cost integration) — its own unit, issue [#436](https://github.com/gtrabanco/agentic-workflow/issues/436), `blocked-by` this one. Status: `planned`.
  **Resolved 2026-11-16 (fix #560 external-verify advisory 2):** the work
  shipped — issue #436 closed 2026-11-11, PR
  [#515](https://github.com/gtrabanco/agentic-workflow/pull/515) merged
  2026-11-11, and roadmap row 436 settled `done · [#515]` (fix #560 D6). The
  original status line above is kept as the cut-time state it was.
- **Section-level charter reads** through the doc CLI (`doc read`, feature 106's
  locator) so downstream skills read charter sections cheaply — issue
  [#366](https://github.com/gtrabanco/agentic-workflow/issues/366). Status: `planned`.
  **Resolved 2026-11-16 (fix #560 external-verify advisory 2):** issue #366
  closed `completed` 2026-11-08 (the runner-crate Doc CLI section-level
  read/edit/index, feature 71 half A of #192). The original status line above
  is kept as the cut-time state it was.

## Future cost

- **Target projects**: triage and execution consume the charter's criteria
  catalogue and never invent acceptance criteria silently — a criterion absent
  from the catalogue is recorded (`project-declared` or a dated assumption), not
  inferred. Owner: the template agent guide's charter section +
  `audit-docs`' charter check, binding the lane skills at runtime in every
  scaffolded project.
- **This repository**: none imposed — the repo's own guide is not rewritten by
  this unit (D2).

## Applicable tests

`n/a — no tests step` at cut: the machine's triage skipped it (`tests: tests
n/a`, prose-only unit). The change is not test-free any more, and the two
correction batches own the impact: D5 re-pointed the `audit-docs` contract count
(non-empty `scripts/` impact), and the 2026-11-07 repair batch added IS-2b in
`scripts/review-loop-discipline.test.mjs`.

`bun scripts/test-impact.mjs --base 995b28de` → `TEST IMPACT — verdict:
targeted · executable: 1 · suites: scripts/check-skill-context.test.mjs,
scripts/guide-split.test.mjs, scripts/promise-coherence.test.mjs`; the pin's own
suite is `scripts/review-loop-discipline.test.mjs`. All four run green at the
batch heads.

## Known pre-existing issues

- `template/docs/features/ROADMAP.md` + `template/docs/fix/README.md` still ship
  the pre-319 two-index layout while this repo's own tree is consolidated —
  deliberate (upgrade step 4 offers the move to old installs), **does-not-affect**
  this unit: the charter lands in `template/AGENTS.md` and
  `template/docs/workflow/`, neither of which the consolidation moves.
- `audit-docs` check 10's legacy-carrier grep (`grep -rnE '\bS[0-9]+\b…'`) is
  scoped to `PLAN/TASKS/progress.md` files this unit never creates —
  **does-not-affect**.
- **`pi-compat-guard` is red on `main` — does-not-affect** this unit. Evidence:
  the guard's temp install cannot resolve `@gtrabanco/agentic-workflow/src/log/{render,publish}.mjs` and `…/journal/fragment.mjs` from `packages/pi-agentic-workflow/src/auto-log-session.ts` (TS2307 ×4), and the byte-identical failure was reproduced on a copy of the base commit (`e1d94057`); the files are the in-flight journal units' surface (roadmap rows 114/115), touched by no commit here.
- **The crate suites' S15 probe is red on `main` — does-not-affect** this unit.
  Evidence: `packages/agentic-workflow/test/journal.surfaces.test.mjs:118` fails on the committed fragment `.agentic-workflow/journal/20261107T001707Z-direction-review-odd-hybrid-design-notes-manual.md` — its name carries the kind token `manual`, outside `journal-fragment-grammar@1`'s closed set (`mechanical | narrative`), so `parseFragmentName` returns null; the fragment landed on `main` at `9b27fab9` and the identical failure reproduces on the base copy. The fragment belongs to the journal units' carrier; renaming it here would be another unit's surgery, not this one's.
- **`scripts/audit-pr-receipt.test.mjs`'s gh-subprocess tests flake intermittently — does-not-affect** this unit. Evidence: at the base copy three consecutive runs reported `fail 1`; at head one pooled-gate run failed 6 cases and an isolated rerun plus four further runs reported `fail 0` (28 pass) — the tests shell out to real `git`/`gh` and their outcome depends on environment state, never on this change's files (none of its fixtures touch `skills/`, `template/` or `docs/fix/435-*`).

## Tasks

- [x] P1 — Cut the unit doc + planning ledgers (this freeze): `SPEC.md`,
  `planning-evidence.md`, `planning-obligations.md`, `decisions.md`; paste the
  machine's triaged steps (validator: `bun scripts/phase-lint.mjs docs/fix/435-project-charter/SPEC.md` prints `verdict PASS`)
  (Implements: S1)
  Relevant files: docs/fix/435-project-charter/
- [x] P2 — Record the adopted-knowledge attribution row (cite-sources clause) in
  `docs/research/ATTRIBUTION.md` (validator: `rg -c "#435" docs/research/ATTRIBUTION.md` matches 3)
  (Implements: S4)
  Relevant files: docs/research/ATTRIBUTION.md
- [x] P3 — Ship the charter substrate in the template: `## Project charter` skeleton
  (identity slots + domain slots + dated-assumption record + content rule) and
  the two documentation-map rows in `template/AGENTS.md`; the criteria-catalogue
  template `template/docs/workflow/VERIFICATION_CRITERIA.md` with the closed
  provenance set (validator: `rg -c "## Project charter" template/AGENTS.md` matches 1 and `test -f template/docs/workflow/VERIFICATION_CRITERIA.md` exits 0)
  (Implements: S4, S6, S9, S10)
  Relevant files: template/AGENTS.md template/docs/workflow/VERIFICATION_CRITERIA.md
- [x] P4 — `skills/init-workspace/SKILL.md`: the charter step before any substrate
  action — identity layer asked and blocking, domain layer open-with-defaults,
  halt through the existing fail-closed dispatcher, answers land per the map
  (validator: `rg -c "Project charter" skills/init-workspace/SKILL.md` matches ≥1 and `bun scripts/check-skill-context.mjs` prints `PASS context budgets`)
  (Implements: S2, S3, S5, S6, S8)
  Relevant files: skills/init-workspace/SKILL.md
- [x] P5 — `skills/init-workspace/references/BOOTSTRAP_DISCOVERY.md`: the charter
  interview round — identity questions blocking, domain questions as dated
  assumptions, non-technical help-mode (validator: `rg -c "identity layer" skills/init-workspace/references/BOOTSTRAP_DISCOVERY.md` matches ≥1 and `rg -c "help-mode" skills/init-workspace/references/BOOTSTRAP_DISCOVERY.md` matches ≥1)
  (Implements: S2, S3, S11)
  Relevant files: skills/init-workspace/references/BOOTSTRAP_DISCOVERY.md
- [x] P6 — `skills/init-workspace/references/BOOTSTRAP_WRITE.md`: where the answers
  land — charter section + map rows in the guide, the catalogue doc, the
  charter's own verify step (validator: `rg -c "Project charter" skills/init-workspace/references/BOOTSTRAP_WRITE.md` matches ≥1)
  (Implements: S6, S9)
  Relevant files: skills/init-workspace/references/BOOTSTRAP_WRITE.md
- [x] P7 — `skills/init-workspace/references/UPGRADE.md`: the additive charter offer
  for existing installs — blocks missing from the diff, never re-asking what the
  project answered (validator: `rg -c "Project charter" skills/init-workspace/references/UPGRADE.md` matches ≥1)
  (Implements: S6, S8)
  Relevant files: skills/init-workspace/references/UPGRADE.md
- [x] P8 — `skills/audit-docs/SKILL.md`: charter-coverage check 16 — mandatory
  charter section present and non-placeholder, catalogue rows
  provenance-typed, per the CAPABILITIES pattern (validator: `rg -n "16\. \*\*Project-charter coverage" skills/audit-docs/SKILL.md` matches 1)
  (Implements: S7, S12)
  Relevant files: skills/audit-docs/SKILL.md
- [x] P9 — Register the unit and ship the change's own docs state: roadmap `## Fixes`
  row, the changeset intent file (the repo's changeset CLI), rendered
  projections, `docs/LOGS.md` session entry (validator: `rg -n "#435" docs/ROADMAP.md` matches ≥1)
  (Implements: S1)
  Relevant files: docs/ROADMAP.md .changeset/ docs/LOGS.md
- [x] P10 — Verification: run every obligation validator in the foreground, close the
  obligations ledger, run the offline deterministic gate (validator: `bun scripts/local-gate.mjs --skip-network` exits 0; the default gate's network leg `pi-compat-guard` is red at the base commit too — Known pre-existing issues)
  (Implements: S1, S2, S3, S4, S5, S6, S7, S8, S9, S10, S11, S12)
- [x] P11 — RED: freeze the correction batch's reproducer corpus as a failing pin
  in `scripts/review-loop-discipline.test.mjs` — the check-16 slot scan is
  charter-section-scoped and still catches an unfilled slot, proven by a
  six-fixture matrix built from `template/AGENTS.md` under `mktemp -d` scratch
  (validator: `node --test scripts/review-loop-discipline.test.mjs` exits 1
  before the fix, naming the check-16 scan assertion)
  (Implements: S13)
  Relevant files: scripts/review-loop-discipline.test.mjs
- [x] P12 — GREEN: scope check 16's slot scan to the `## Project charter`
  section (one `awk` section scan, severity per layer), rewrite the Retirements
  evidence to enumerate the 14 in-place rewrites plus the R100 rename, and
  correct the two advisory claims — P10's validator names the offline gate, O14's
  recorded run names the empty `FAILED` grep
  (validator: `bun scripts/local-gate.mjs --skip-network` exits 0, `bun scripts/skill-lint.mjs` prints `verdict: PASS` and `node --test scripts/review-loop-discipline.test.mjs` exits 0)
  (Implements: S13, S15)
  Relevant files: skills/audit-docs/SKILL.md docs/fix/435-project-charter/SPEC.md docs/fix/435-project-charter/planning-obligations.md
- [x] P14 — Audit the repair batch's own claims: run each claim's command
  against the claim and record the mismatch as the batch's RED corpus
  (validator: `rg -c "E10" docs/fix/435-project-charter/SPEC.md` matches 1, the line naming the five mismatches)
  (Implements: S16)
  Relevant files: docs/fix/435-project-charter/
- [x] P15 — Correct the six defects the audit found: the two `rg -c` outcomes,
  the fixture count, the Impact bullet's "prose-only" claim, `## Applicable
  tests`, the unrecorded `audit-docs` growth, and P12's validator shape
  (validator: `bun scripts/check-skill-context.mjs` prints `PASS context
  budgets` and `awk '/^- \*\*E9\*\*/' docs/fix/435-project-charter/SPEC.md | rg -c "seven fixtures"` prints nothing, exit 1)
  (Implements: S16)
  Relevant files: docs/fix/435-project-charter/ docs/workflow/SKILL_CONTEXT_BUDGETS.json
- [x] P16 — Re-run the corrected commands, close O19–O20 and the offline gate
  (validator: `bun scripts/local-gate.mjs --skip-network` exits 0 and O19–O20
  are both `verified`)
  (Implements: S16)
  Relevant files: docs/fix/435-project-charter/
- [x] P13 — Close the correction ledger, run the offline deterministic gate and
  the impacted suites, record the RED-to-GREEN evidence and the docs state
  (validator: `bun scripts/local-gate.mjs --skip-network` exits 0 and O15–O18 are all `verified`)
  (Implements: S14)
  Relevant files: docs/fix/435-project-charter/ docs/LOGS.md

## Triaged steps

Derived by `bun scripts/unit-route.mjs --triage 435-project-charter` and pasted
verbatim; this block is authoritative for routing.

```text
TRIAGE — 435-project-charter (feature)
Steps: research, design, plan, implement, evidence, review, docs, release
Tiers: research: cheap, design: strong, plan: cheap, implement: cheap, evidence: strong, review: strong, docs: cheap, release: strong
Skipped: tests: tests n/a
Budget: strong
```

**Declared deviation.** The steps run under the owner's local workflow, not the
lane: research/design/plan are collapsed into the frozen ledgers above (the
owner's command substitutes for the lane's plan step); `implement` is P3–P8;
`evidence` + `docs` are P9; `review` does **not** run as a self-review — the
diff is handed to the owner as the external verifier (recorded as D1/D4 in
`decisions.md`); `release` is the changeset intent + gate run of P9/P10. The
tests step is skipped by the machine itself (`tests: tests n/a` — prose-only
unit).

## Next

Printed at hand-off per the lane's contract — the closing recommendation block
lives in the conversation and in `docs/LOGS.md`, never frozen here.

## References

- Issue [#435](https://github.com/gtrabanco/agentic-workflow/issues/435) + the owner's charter-extension comment (2026-11-06, `#issuecomment-6697247126`).
- Child issue [#436](https://github.com/gtrabanco/agentic-workflow/issues/436) (ceremony profile grammar) · soft dep [#366](https://github.com/gtrabanco/agentic-workflow/issues/366) (doc CLI) · adjacent rider #357 comment.
- Direction umbrella [#307](https://github.com/gtrabanco/agentic-workflow/issues/307) (row 83, design notes 1–14).
- arXiv [2602.11988](https://arxiv.org/abs/2602.11988) · [2601.20404](https://arxiv.org/abs/2601.20404) · [2605.10039](https://arxiv.org/abs/2605.10039) — verified 2026-11-07 (PE-004…PE-006).
- `docs/research/ATTRIBUTION.md` (the cite-sources clause's ledger) · `skills/unit-lane/references/DESIGN.md` (`ask-dont-infer`) · `docs/workflow/REPLICATE.md` (companion-surface comparison).

## Findings

OPEN rows only, appended by `review-change` and `triage-issue` — none at cut.

| id | S# / file:line | axis | severity | impact | class | route |
|---|---|---|---|---|---|---|

## Log

- **L1** — 2026-11-07 · request (verbatim): "Apply to this repository: issue #435"
- **L2** — 2026-11-07 · evidence — issue #435 read in full (body + 2 comments, labels `promoted` `feature`, triage 2026-11-06); no unit dir existed; branch `feat/435-project-charter` at `e1d94057` (merge-base with `origin/main`), tree clean.
- **L3** — 2026-11-07 · evidence — the three arXiv citations verified against arxiv.org (2602.11988 title + the 20% developer-written-context reasoning-token figure in its HTML body; 2601.20404 and 2605.10039 titles/subjects confirmed) before they anchor the content rule (PE-004…PE-006).
- **D1** — 2026-11-07 · owner-instruction application — the passive-tier verdict's default carrier (`docs/passive/<id>.md`, no unit doc) is replaced by the unit-doc + ledgers carrier the owner's standing local workflow orders; no `ceremony passive add` record is written for the same scope (never both). Rationale in `decisions.md` D1.
- **D2** — 2026-11-07 · decision — this repository's own `AGENTS.md` is not re-cut into a charter; the unit ships the capability (decisions.md D2).
- **D3** — 2026-11-07 · decision — the verification-criteria catalogue is its own registered doc (`template/docs/workflow/VERIFICATION_CRITERIA.md` + map row), not a charter paragraph — content rule (arXiv 2605.10039) and one mechanical audit target (decisions.md D3).
- **D4** — 2026-11-07 · decision — home `docs/fix/435-project-charter/` despite the `feature` label: the workflow's explicit home + ~12 `docs/fix/<issue>-<topic>/` precedents resolve the sub-decision (decisions.md D4).
- **E3** — 2026-11-07 · evidence — `bun scripts/test-impact.mjs --base e1d94057` at P1 head → `TEST IMPACT — empty / verdict: empty / executable: 0` (prose-only; no TDD ceremony invented).
- **P1** — 2026-11-07 · phase — P1 done: unit doc + three ledgers cut; `bun scripts/phase-lint.mjs docs/fix/435-project-charter/SPEC.md` → `verdict PASS` (10/10 phases after the box-4/box-5 rewords); triage block pasted. Commit `6329f417`.
- **P2** — 2026-11-07 · phase — P2 done: three idea-adapted rows landing at #435 in `docs/research/ATTRIBUTION.md`; `rg -c "#435" docs/research/ATTRIBUTION.md` → 3. Commit `c3d8ffef`.
- **P3** — 2026-11-07 · phase — P3 done: `## Project charter` + two docs-map rows in `template/AGENTS.md`; `template/docs/workflow/VERIFICATION_CRITERIA.md` with the provenance closed set. Validated on a throwaway checklist before landing (counts O2/O3/O6/O9/O10 measured: 2/1/1+1/3·5·3/2, `assumed` → 0). Commit `bae6fd5a`.
- **P4** — 2026-11-07 · phase — P4 done: `init-workspace/SKILL.md` charter step (turn-contract box, route bullet, §Charter); measured 4358 est / 297 lines over the 4066/281 ceilings → re-based to ceil(4358×1.10)=4794 / ceil(297×1.10)=327 in `SKILL_CONTEXT_BUDGETS.json`, growth source named (issue #435). Commit `74f8cfe7`.
- **P5** — 2026-11-07 · phase — interview round in `BOOTSTRAP_DISCOVERY.md`: charter block first, identity questions blocking, domain as dated assumptions, help-mode (same commit as P4).
- **P6** — 2026-11-07 · phase — landing in `BOOTSTRAP_WRITE.md` step 4: charter answers to the guide's section + map rows + catalogue with provenance (same commit as P4).
- **P7** — 2026-11-07 · phase — additive charter offer in `UPGRADE.md` step 2's diff list, never re-asking answered identity (same commit as P4).
- **P10** — 2026-11-07 · phase — verification pass complete: all fourteen obligation validators run in the foreground, the ledger closed `verified` ×14, the differential run recorded (E6), the gate runs recorded (G1–G3). Commit `5cec89c7`.
- **P8** — 2026-11-07 · phase — `audit-docs` check 16 + description trigger + report template 15→16; inventory fixture validated on throwaway copies (`mktemp -d`): fail-shapes detected (missing section, unfilled slot, raw catalogue cells), pass-shapes clean. Ceiling 3116 est over the 2800 flat default → re-based ceil(3116×1.10)=3428, growth source named. Commit `d5e443b5`.
- **E4** — 2026-11-07 · evidence — **live-tree side effect, disclosed and cleaned:** a transient `/tmp` full made `mktemp` fail and the first fixture script `cd`'d into the repo root — the repo's own `AGENTS.md` was overwritten (+4/−455) and a stray `VERIFICATION_CRITERIA.md` appeared at root; both restored/removed immediately (§4 rule: disclosed, cleaned, never hidden). Root cause fixed: the rerun fails fast before `cd`, and the fixture output below is from the guarded run.
- **P9** — 2026-11-07 · phase — registered: roadmap `## Fixes` row #435 (in-progress), changeset `feat-435-project-charter-…` (minor, lint ok), `docs-generate` write regenerated `docs/generated/units.md` (`--check` read DRIFT first — one stale file — then rewritten by the renderer, never by hand, and now `verdict: PASS`). Commit `78a1942f`.
- **D5** — 2026-11-07 · owner-directed exception — `review-loop-discipline.test.mjs` IS-2 pin updated 15→16 in the same change (audit-docs owns the count; the same move feature 32 P3 made 13→14). The test-impact verdict changes accordingly: `empty` → 2 executable paths / 3 suites (`check-skill-context`, `guide-split`, `promise-coherence`), all run green under `node --test` (1/14/37 pass). Commit `508736b8`.
- **E5** — 2026-11-07 · evidence — obligation validators run in the foreground (§Verification block): O1 `rg -ci "identity layer"` → 3/1, blocking wording present; O2 `rg -c "dated assumption"` → 1/2; O3 → 1/1; O4 → 3; O5 `rg -c "open-questions@1"` → 4, `git diff e1d94057 --name-only -- scripts/` → only `review-loop-discipline.test.mjs`, `-- scripts/needs-input.mjs` → empty; O6 → 1/1; O7 → 1 hit at `skills/audit-docs/SKILL.md:142`; O8 consent-deletion lines → 0 (rg exit 1, zero matches); O9 file exists, 3/5/3; O10 `stamped assumption (dated)` → 2, `assumed` → no output; O11 help-mode 1 / recommended option 2 / "Decide for me" 2 / "Explain the options" 2; O12 → 2; O13 roadmap hit 1, changeset file present, `--check` PASS, fragment written and parses.
- **E6** — 2026-11-07 · evidence — §6 differential: `skill-lint` byte-identical verdicts at base and head (0 findings / PASS); `check-skill-context` differs only in the two changed skills' counts (init-workspace 3987→4358, audit-docs 2730→3116 — the asked-for deltas); `needs-input.mjs` output identical on the same input (script untouched).
- **G1** — 2026-11-07 · gate — `bun scripts/local-gate.mjs` (default): FAILED at `pi-compat-guard` — TS2307 ×4 resolving `@gtrabanco/agentic-workflow/src/log/*` from `packages/pi-agentic-workflow/src/auto-log-session.ts` — reproduced byte-identical on a base-commit copy (pre-existing, rows 114/115's surface).
- **G2** — 2026-11-07 · gate — `bun scripts/local-gate.mjs --no-bail --skip-network`: every step green except `crate-suite-node`/`crate-suite-bun` (exit 1 each) — the journals S15 probe failing on the malformed fragment `.agentic-workflow/journal/20261107T001707Z-direction-review-odd-hybrid-design-notes-manual.md` (kind token `manual`, outside `journal-fragment-grammar@1`; committed on `main` at `9b27fab9`; identical fail on the base copy). `root-suite` exit 0 after the IS-2 pin update. Per-step: docs-generated-projection 0 · version-parity-content 0 · schema-build 0 · pi-node-compat 0 · schema-node-compat 0 in isolation (one pooled dispatch observed a transient red, green on three isolated re-runs — infra contention, recorded, not this unit's surface).
- **G3** — 2026-11-07 · gate — `bun scripts/local-gate.mjs --only dependency-pin-gate,dependency-advisories` → PASS (advisory rows pre-existing, report-only).
- **D6** — 2026-11-07 · owner-directed repair (PR push blocker) — the pre-push hook's full gate refused the push on the pre-existing journals S15 red (the malformed fragment carrying kind `manual`, outside `journal-fragment-grammar@1`). The workflow forbids self-granted gate exceptions, so the artifact was made conformant instead of bypassing the gate: `20261107T001707Z-direction-review-odd-hybrid-design-notes-manual.md` → `20261107T001707Z-main-narrative-local.md` (its own content header reads `main — narrative`; the session slug is `local`, the grammar's fallback for a writer without a session id). Test untouched; crate suites 388/0, offline gate PASS 8/8. Commit `11e14db2`, a named rider in the PR body.
- **G4** — 2026-11-07 · gate — final full offline run over the finished tree (`bun scripts/local-gate.mjs --no-bail --skip-network`): docs-generated-projection 0 · version-parity-content 0 · schema-build 0 · pi-node-compat 0 · root-suite 1 / crate-suite-node 1 / crate-suite-bun 1. The root-suite red is `audit-pr-receipt.test.mjs`'s gh-subprocess flake (isolated rerun at head: 29 pass / 0 fail, then four runs × 0 fail; at the base copy three runs × 1 fail — pre-existing flake, recorded in Known pre-existing issues); the two crate reds are the recorded journals S15 probe. Nothing naming this unit's files failed.
- **E7** — 2026-11-07 · evidence — final state of the impacted deterministic checks after the last commits: `guide-split` 14/0 · `check-skill-context` 1/0 · `promise-coherence` 37/0 · `review-loop-discipline` 1/0 · `check-skill-context.mjs` → `PASS context budgets: 28 skills` · `skill-lint` → PASS · `docs-generate --check` → PASS · `phase-lint` on the unit doc → PASS · ceremony docs checks (tasks-ticks, progress-entry, phase-labels) → all `valid: true`.
- **D7** — 2026-11-07 · decision (repair route) — the 2026-11-07 `EXTERNAL VERIFY` batch, applied by the owner's request (S13–S15). Routes weighed before editing: **(a)** narrow the slot regex to a hardcoded list of the template's eleven slot labels — rejected, a project that adds a charter slot then goes unscanned, so coverage would depend on a name list this repo would have to keep in two places; **(b)** a new `scripts/` checker — rejected, a new script owes a red-first sibling suite and a gate step for what is one section read, and the `audit-docs` checks are declared commands by contract (CAPABILITIES pattern), not scripts; **(c)** bound the existing scan to the `## Project charter` section — **chosen**: one POSIX `awk` (`FILENAME":"FNR` preserved, so findings stay `path:line`), no new file, no new gate step, and the earlier inline `\`` escapes (undefined in POSIX awk) disappear because the command now sits in a `text` fence where backticks need no escaping. Severity is layered instead of duplicated: an identity bullet is **HIGH** (the blocking layer), a domain bullet **LOW** (it should carry the mandated `assumed <date> — <value>` form). The two advisories were repaired as **claims**: their reds reproduce byte-identically at the base commit on surfaces this unit never touches (A1), so P10's validator now names the offline gate it actually passes and O14's recorded run names the empty `FAILED` grep.
- **E8** — 2026-11-07 · evidence (RED, before any edit) — the frozen corpus, five reproducers, all observed failing: (1) the declared guide-wide slot scan over a **filled** charter still printed `AGENTS.md:387: - **Backward compatibility — …` — a healthy scaffold's permanent false positive, and the check's pass condition unreachable; (2) `rg -n "no deletion outside this unit doc" …/SPEC.md` → 1 hit while `git diff e1d94057 --numstat` → 14 deletions outside the unit doc, so the Retirements evidence contradicted its own command; (3) P10's validator `bun scripts/local-gate.mjs` exits 0 → observed exit 1 at `pi-compat-guard`; (4) O14's recorded run named `crate-suite-node`/`crate-suite-bun` as `FAILED`, which the offline gate no longer prints; (5) `scripts/review-loop-discipline.test.mjs` carried no check-16 pin (`rg -c "Project charter" → exit 1`).
- **E9** — 2026-11-07 · evidence (route proof, before the edit) — the `awk` section scan was differentially measured against `rg` over `sed -n '/^## Project charter/,/^## /p'` on **six distinct** fixtures (the shipped template, plus five derived under `mktemp -d`: filled, identity-partial, domain-partial, no-section, legal `unresolved — <question>`): **byte-identical match sets in all six** under `mawk 1.3.4`. The template was measured twice — once as the tracked file and once as a copy — and counted once. Fixture matrix after the fix, exit 0 each: raw template 11 lines (5 identity + 6 domain, none the back-compat stub) · filled 0 · identity-partial 1 · domain-partial 1 · no-section 0 · legal residual 0.
- **P11** — 2026-11-07 · phase — RED pin landed in `scripts/review-loop-discipline.test.mjs` (IS-2b): the declared scan is read **out of** `skills/audit-docs/SKILL.md` and executed against the six fixtures, so the pin judges the shipped command, not a copy. Observed before the fix: `node --test scripts/review-loop-discipline.test.mjs` → `fail 1`, `AssertionError: check 16 declares a fenced charter-section scan that prints nothing`. Commit `61687756`.
- **P12** — 2026-11-07 · phase — GREEN: check 16's slot scan bounded to the `## Project charter` section (fenced `awk`, severity per layer); `## Retirements` rewritten to enumerate the 14 deleted lines as in-place rewrites plus the R100 rename; P10's validator re-pointed at the offline gate (landed with the freeze commit); O14's recorded run corrected. Two defects of my own repair were caught by running its validators and fixed before commit: the first Retirements rewrite quoted `+659 / -14`, already stale at the batch head (the doc's own growth perturbs insertions), so the text now states the stable deletion count only; and AC2's and O18's validators quoted the very phrase they grep for, so both were scoped (`awk` over the `## Retirements` / `O14` row) instead of self-matching. Observed after the fix: `review-loop-discipline` 1/0 · `phase-lint` `verdict PASS` · `skill-lint` PASS · `check-skill-context` `PASS context budgets: 28 skills` (audit-docs 3246 est / 238 lines, under the 3428 ceiling — no re-base).
- **P13** — 2026-11-07 · phase — ledger closed (O15–O18 `verified`, validators re-run in the foreground), differential run against a `995b28de` copy clean (only audit-docs moved: 3116→3246 est, 228→238 lines, the asked-for delta; `skill-lint` and `docs-generate --check` byte-identical verdicts), gate green (G5), test-impact `targeted` → 3 suites all green, session fragment written.
- **E10** — 2026-11-07 · evidence (RED for the repair-of-the-repair, before any edit) — each of the batch's own claims run against its own command, all observed mismatching: (1) AC2 and O18 stated an `rg -c` outcome of a zero count, but `rg -c` emits **no stdout line** on zero matches (exit 1) — observed through `awk … | rg -c …`, so the stated outcome was unobservable; (2) "seven fixtures" — the differential's copy is the same bytes as the shipped template, so six inputs were distinct; (3) the Impact bullet still read "prose-only" while `git diff --name-only 995b28de` lists `scripts/review-loop-discipline.test.mjs`; (4) `## Applicable tests` read `n/a` while `bun scripts/test-impact.mjs --base 995b28de` reported `targeted / executable: 1 / 3 suites`; (5) `audit-docs` measured 3246 est / 238 lines while `docs/workflow/SKILL_CONTEXT_BUDGETS.json` recorded only the 3116 measurement the ceiling was set from.
- **E11** — 2026-11-07 · evidence — applying the fixes reproduced defect 1 twice more, both caught by running the validators before committing: the replacement checks grepped for the phrase their own text quotes (`seven fixtures`, `prose-only`), so the clean claim stayed unreachable; every such check is now scoped with `awk` to the region that must be clean (the `E9` log line, the `PE-015` row, the `## Impact` block, the `## Retirements` section) instead of the whole tree. The O19 sweep then surfaced a **pre-existing** instance of the same class in O8 (`… | rg -c '^-.*[Cc]onsent'` claimed a zero count); O8's cell now states the observable outcome too, and both cells re-run empty at exit 1.
- **P14** — 2026-11-07 · phase — the batch's RED corpus recorded (`E10`, five mismatches) and the frozen defect list extended with the recurrence found while applying it (defect 7, `E11`). No new RED test: the batch changes text and one command shape, so pinning prose counts would invent ceremony the workflow declines.
- **P15** — 2026-11-07 · phase — the six defects plus the recurrence corrected: AC2/O8/O18/O19 state the observable `rg -c` outcome, six distinct fixtures, the Impact bullet names the suite pin, `## Applicable tests` records the `targeted` set, `SKILL_CONTEXT_BUDGETS.json` carries the 3246 re-measurement under the unchanged 3428 ceiling, and P12's validator names three commands instead of "AC1–AC4 hold". Observed: `phase-lint` `verdict PASS` · `check-skill-context` `PASS context budgets: 28 skills` · the scoped greps all print nothing (exit 1) · `rg -c "3246" SKILL_CONTEXT_BUDGETS.json` matches 1.
- **P16** — 2026-11-07 · phase — O19/O20 `verified` with their validators re-run in the foreground, the offline gate green (G6) and the outstanding set green: `review-loop-discipline` 1/0 · `check-skill-context` 1/0 · `guide-split` 14/0 · `promise-coherence` 37/0 · ledger suites 14/23/4 · `skill-lint` PASS · `docs-generate --check` PASS.
- **G6** — 2026-11-07 · gate — `bun scripts/local-gate.mjs --no-bail --skip-network` on the repair-of-the-repair head: **PASS, 8 steps** — docs-generated-projection 0 · version-parity-content 0 · schema-build 0 · pi-node-compat 0 · crate-suite-node 0 · crate-suite-bun 0 · root-suite 0 · schema-node-compat 0. The network leg is unchanged (pi-compat-guard TS2307 ×4, red at base — Known pre-existing issues).
- **G5** — 2026-11-07 · gate — `bun scripts/local-gate.mjs --no-bail --skip-network`: **PASS, 8 steps in 104s** (docs-generated-projection 0 · version-parity-content 0 · schema-build 0 · pi-node-compat 0 · crate-suite-node 0 · crate-suite-bun 0 · root-suite 0 · schema-node-compat 0). One earlier run of the same command reported `root-suite: exit 1` naming four suites (`workflow-status-compact`, `turn-contract-grammar`, `unit-route`, `workflow-status-sensor`) that the gate runs alongside the crate suites: each passes in isolation, and three consecutive `node scripts/run-root-suite.mjs --bail` pooled runs then reported `fail 0` — CPU contention across the gate's concurrent steps, not this change (none of the four reads a file this batch touches). Recorded, not hidden; the network leg is unchanged (`pi-compat-guard` TS2307 ×4, red at base — Known pre-existing issues).
