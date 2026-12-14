# external verify — 919-ac-discriminated-at

Fresh-context review of the whole relay result, run by relay leg 2 (the leg did
not implement P1–P4, so it is the independent verifier). Budget: attempt 1 of 3.

```text
EXTERNAL VERIFY — base: eba487a0f · head: 965641ea4
Blockers: 4
  1. scripts/discriminated-at.mjs:143-146,196-200 — the check is blind to the
     record where the lane actually writes it. The row scope only reads
     `## Evidence`/`## Obligations` table rows and top-level `## Log` `E` bullets;
     an `E` entry whose body runs onto continuation lines (the shape every E
     entry in this unit doc uses, and the shape the obligation ledger's
     `required-evidence` column uses) is not classified, and an annotation inside
     a backticked evidence cell is read from the raw table line. Reproducer:
     `bun scripts/discriminated-at.mjs docs/features/919-ac-discriminated-at/SPEC.md`
     → `DISCRIMINATED-AT PASS — 0 row(s) · 0 present · 0 present-with-red · 0 at
     the advisory cap`. Base-vs-head: the script does not exist at base (no
     drift), so the finding is the change's own — AC4 asks for a check that
     "refuses what the rules refuse", and this one refuses nothing on the only
     unit doc it ships beside.
  2. docs/features/919-ac-discriminated-at/SPEC.md `## Log` E1–E11 and
     `### Obligations` OB1–OB8 — the unit's own AC-evidence rows carry no
     `discriminated-at:` record. By the rule this unit ships (S2, AC2: "a
     validator row counts as AC evidence only with a recorded mutation run …
     un-recorded, its verdict caps at advisory") every AC1–AC6 row caps at
     advisory. Reproducer: `rg -c "discriminated-at:" SPEC.md` matches only prose
     mentions, never a record; the check reports `0 present, 0 present-with-red`.
     Base-vs-head: the rule is this change's, so the gap is the change's.
  3. docs/features/_TEMPLATE/SPEC.md and template/docs/features/_TEMPLATE/SPEC.md
     — the example the template orders writes
     `… · discriminated-at: <red-sha>, restored green at <green-sha> · red: exit 1,
     1 pass / 1 fail`. Reproduced on a scratch copy of the template: the
     red-evidence reader keeps the text before the first comma, so the trailing
     `1 pass / 1 fail` is dropped and `RED_GREEN` (`/red:\s*(?:exit\s*)?0\b/`)
     matches the `0` of the pass count — the record reports `red-without-failure`
     although it recorded `exit 1`. The repository's own template example fails
     the repository's own check.
  4. skills/unit-lane/references/DESIGN.md, skills/unit-lane/references/PLAN.md,
     skills/execute-phase/references/EXECUTION_CONTRACT.md, and the
     `discriminated-at@1` block in both template mirrors — AC5/IR11 ("each hit
     outside skills/verification-contract/SKILL.md cites it as owner, no
     restatement"): the first three restate the rule or the malformed-case list
     in the same breath as the owner link, and the template block declares its
     own `state` row for present/present-with-red/absent — a second copy of a
     vocabulary the owner already publishes, splitting one vocabulary across two
     owners.
Advisories: 3 — each new, each out of this unit's scope
  1. `scripts/discriminated-at.mjs` accepts an `## Evidence` row whose first cell
     is `ACn`, but every lane-era unit doc writes its criteria as
     `- **AC1** — …` bullets and its receipts as `## Log` `E` lines; the table
     arm only ever fires on the legacy shape. (Same family as blocker 1; it is
     counted there as the scope defect and here as the reach it leaves unused.)
  2. The check runs nowhere in the gate: the inventory row is `cli`
     (`judgment-needed`, per D4's recorded carrier), so nothing executes it on
     push. That is the row's declared carrier, not a defect — noted only so the
     next leg does not expect a step.
  3. docs/ROADMAP.md row 269 still reads `idea`: no PR exists, so
     `roadmap-settle` has nothing to write. Delivery state, not a review
     finding.
Known: 2 — counted once, blocking nothing
  - The template example's own validity (blocker 3) is blocked by the reader it
    pins; callers only ever had the example as an assertion (`red: exit 1`), so
    nothing could regress silently — the record owns it as blocker 3.
  - The repo-wide non-standard token substitutions (`discriminated-at` shortened
    to `n-at`, `obligation` to `ln`, `acceptance` to `n`) arrive with the
    integration of `main`'s merged 960, not from this change; the rename must run
    over this branch's own new files before delivery.
Sibling sweep: clean — no page in the branch asserts the pre-rule truth about
  `verification-contract`; `rg "discriminated-at" docs/` and `skills/` find no
  surviving contradicting mention.
Completeness: AC1 (1 hit, surface named) · AC2 (3 hits, two-state record named) ·
  AC3 (4 hits in each mirror) · AC4 (suite 14/14 bun and node; the inventory row
  resolves through prose-gate-inventory) · AC5 (4 files, the restatement defect
  is blocker 4) · AC6 (`node scripts/run-root-suite.mjs` exit 0, 160 suites;
  `bun scripts/local-gate.mjs --skip-network --jobs 4` PASS, 18 steps in 979s).
  Obligations OB1–OB8 declared closed and re-running green, but capped at
  advisory by blocker 2.
Spot check: `bun test scripts/discriminated-at.test.mjs` → match (14 pass /
  0 fail) · `bun scripts/discriminated-at.mjs docs/features/919-ac-discriminated-at/SPEC.md`
  → mismatch against AC4's intent (0 rows classified; blocker 1)
Verdict: NEEDS-DECISION (4 open blockers)
```

## Dispositions

- **Blocker 4 was corrected in this pass** (attempt 1, before any other blocker):
  the red-evidence reader is anchored to a pass/fail phrase instead of accepting
  any prose before the comma (D10 in `decisions.md`). The repository's own
  template example now classifies `present-with-red`, and a trailing sentence
  fabricates nothing.
- **Blocker 3 is the same defect as 4**, reproduced from the reader side.
- **Blockers 1 and 2 stay open.** They are coupled: 2's records cannot land green
  until 1's scope is fixed, and the fix is a `scripts/` implementation line whose
  companion case must land on its own earlier commit (IR4 red-first ordering).
  Both are queued in `status.md` with the exact scope.
