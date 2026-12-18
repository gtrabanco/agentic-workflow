---
"@gtrabanco/agentic-workflow": minor
"@gtrabanco/pi-agentic-workflow": minor
"audit-docs": minor
"init-workspace": minor
---

docs(1052): init-workspace fresh-default route inversion + guard-rail restatement-corpus expansion

Two prose-only halves, zero function change — the #748 method (move-only plus
owner-backed dedup, suite-pinned blocks byte-in-place).

- **`init-workspace` route inversion.** The body's Step-0 detection bullet is
  now the trigger: both scaffold markers present means one hop to
  `references/UPGRADE.md`, whose new `### The route split — the upgrade entry
  fields` section owns the merge / adapt-in-place / abort presentation and the
  foreign-scaffold rule byte-verbatim from the body. `## Progressive loading`
  opens with the default route — the linear fresh bootstrap — so a bare or
  foreign repository never pays for the upgrade route, and an installed
  workflow substrate loads exactly one pointer. The upgrade SERENA sentence
  re-homes onto the permission-layer bullet naming `UPGRADE.md` step 9.
- **Guard-rail restatement corpus.** `skills/audit-docs/references/RESTATEMENT.md`
  gains two rows in the existing `restatement-corpus@1` block, each citing a
  resolvable owner: `urgency-label-vocabulary` (owner
  `skills/triage-issue/references/LABELS.md`, phrase `fix-next`) and
  `diff-anti-gaming` (owner
  `packages/agentic-workflow/src/runner/sensors/diff-guard.mjs`, phrase
  `shrink a diff`), with their dated allow paths declared in `## What a copy is
  allowed to be`. The corpus runs 8 rules over 16 files, 0 findings, and a
  planted guard-rail restatement is caught (`unowned-restatement`, exit 1).

`docs/workflow/SKILL_CONTEXT_BUDGETS.json` re-bases `init-workspace`'s main
ceilings downward by the manifest's own arithmetic (7536 est / 481 lines →
8290 est / 530 lines) with the shrink source declared, and pins `audit-docs`
reference ceilings for the grown corpus (1127 est / 70 lines → 1240 est / 77
lines) with the growth source declared. No other skill ceiling moves.

The 646 reading-coverage ledger rows the unit's own pre-spec.
