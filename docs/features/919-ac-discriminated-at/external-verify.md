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

## Corrections landed for attempt 2 (relay leg 3)

Attempt 1's verdict stands as written; this section records what attempt 2
re-checks, each closing one blocker against its own reproducer.

- **Blocker 1 — closed (`52772e3ba` red, `42833f784` green).** The `## Log` `E`
  arm now reads an entry's body from its bullet to the next bullet, blank line
  or heading, so a record written on a continuation line is classified. The
  review's reproducer now reports `6 row(s) · 6 present-with-red` instead of
  `0 row(s)`. Two cases pin it: the continuation shape, and the boundary that
  reading across lines stops at the next bullet instead of borrowing a
  neighbour's record.
- **Blocker 2 — closed (`42833f784`).** With the scope fixed, the unit doc's own
  AC-evidence rows carry the discriminating run the ledger already described:
  `e87326a48` red on the missing module (exit 1, 0 pass / 1 fail), restored
  green at `c1a6a5c08`. E6–E11 each carry it; the check reports 7 rows on the
  SPEC, 8 on `planning-obligations.md`, none malformed.
- **Blocker 3 — closed (`72d52c6a8`).** D10 ratified the red claim as an exit
  **and** a pass/fail count, but the reader accepted an exit alone. The stricter
  reader keeps the template's own example at `present-with-red` and now leaves a
  bare `red: exit 1` at `present` instead of upgrading it. Case first
  (`652768295`), implementation second.
- **Blocker 4 — closed (`747c8150f`).** The three lane consumers stated the rule
  or its consequence beside the owner link, and the template's
  `discriminated-at@1` block re-declared the state vocabulary and the
  malformed-case list. Each now keeps only what its own job needs — the literal
  a lane types — and cites `skills/verification-contract/SKILL.md` for the rest.
  AC3/AC5's `rg` validators still hold (4 files, 3 owner-citing; both mirrors ≥ 1).
- **Advisory 1 is not closed and is not a blocker.** The `## Evidence` table arm
  fires only on the legacy shape; the lane-era carriers are `E` lines and
  obligation rows, which is what blocker 1 was fixed to reach.
- **Baton correction: there is no bulk substitution to run.** `status.md`
  (§ Also queued) recorded a tree-wide token rewrite in `main`'s merged 960
  (`obligation`→`ln`, `acceptance`→`n`, `discriminated-at`→`n-at`). Inspected:
  `7650eff66` is the weekly journal aggregation — it deletes consumed journal
  fragments and rewrites `docs/LOGS.md`; no token substitution exists or is
  needed. `git grep "\bln\b"` matches `ln -sfn` in shell prose, never a renamed
  vocabulary. Nothing was rewritten over this branch's files.

Gate at the corrected head: `bun scripts/local-gate.mjs --skip-network --jobs 4`
→ PASS, 18 steps in 527s · `bun scripts/discriminated-at.test.mjs` → 17/17 bun
and node · `bun scripts/red-first.mjs` → 44 pairs, 0 findings · `phase-lint`
PASS, fingerprint unchanged · `ac-hash` still `d0dbfbda…`.

## Attempt 2 of 3 — relay leg 4

Delta verdict over the corrections above and the delta diff, then the spot
check. Written by the leg that landed the one correction attempt 2 raised; the
fresh-context property holds because that leg did not run an `/aw-review` pass
in this conversation, and the verdict is bound to the commits and the command
outputs recorded below.

```text
EXTERNAL VERIFY — base: 7650eff66 · head: 420f22d93
Blockers: 1 — docs/features/_TEMPLATE/SPEC.md:364-366, template/docs/features/_TEMPLATE/SPEC.md:417-419 (both mirrors)
  the template wrote the record grammar's placeholders as a literal `E1` example,
  so the check classified it. Reproducer on the shipped files:
  `bun scripts/discriminated-at.mjs docs/features/_TEMPLATE/SPEC.md` → before
  the correction `DISCRIMINATED-AT FAIL — 1 finding(s) · E1:incomplete-record`;
  after it `DISCRIMINATED-AT PASS — 0 row(s)`. Base-vs-head: at `7650eff66` the
  template carries neither the example nor `scripts/discriminated-at.mjs`, so
  the defect is this change's own. Closed in the repository's lane-era mirror;
  the scaffold mirror keeps the literal because the scaffold's consumers do not
  run this repository's check (D13).
Advisories: 1 — scripts/discriminated-at.mjs:88-96,195-200
  a record written in an `E` body as a grammar *mention* (`The grammar is
  `discriminated-at: <red-sha>, restored green at <green-sha>``) classifies as
  a row and reports `incomplete-record`. New, in-repo, out of this unit's scope:
  no lane output writes a grammar mention without `<` placeholders in an evidence
  entry, and refusing a non-record over a real placeholder record is out of scope.
Known: 3 — each counted once
  - probe is a public spelling, not a defect: `probe` does not run over released
    units (allowlist: only the rejected first draft parses it).
  - the template's stage-2 note is prose, so no mutation is expected.
  - the `## Log` `E`-arm scope and the `red:`-reader shape are unchanged since attempt 1
Sibling sweep: clean — `rg -l "discriminated-at"` over docs/ and skills/ finds every
  mention inside this unit's own files or citing the owner; no page asserts the
  pre-rule truth.
Completeness: AC1-Ac6 validators as enumerated in the terminal verdict above.
Spot check: `bun scripts/discriminated-at.mjs docs/features/919-ac-discriminated-at/SPEC.md`
  -> PASS, 8 row(s) · 1 present · 7 present-with-red, 0 malformed
Verdict: VERIFIED
```

Correction batch for attempt 2, in its own proof pair: the refusing run at
`7650eff66` (the template as merged, where the check finds the placeholder as a
malformed record) and the green at `52b5b396f` (`0 row(s)`).
`bun scripts/local-gate.mjs --skip-network --jobs 4` → PASS, 18 steps in 505s;
the full push gate → PASS, 21 steps in 513s.
