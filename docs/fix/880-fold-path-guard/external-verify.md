# external-verify — fix/880-fold-path-guard

First external pass (no prior receipt in this unit dir → full verdict, once).

## Receipt — 2026-12-08

```
EXTERNAL VERIFY — base: a14c799e7adc0bcf56749659f8a167af3c1c1043 · head: 9bcb232840a10b8e38be159724630df273cf8684
Blockers: 0 — none
Advisories: 5 — each: file:line, why advisory
  A1 · docs/features/107-mechanization-inventory/INVENTORY.md:331 and :1072 — FF13 still states "Six fields: repaired/refuted ids, gate exit at head, batch class, fold diff, branch"; the receipt now carries eight (Path guard + Closure). Why advisory: pre-existing staleness (base's FOLD_PROCESS.md already showed seven fields against this six), no gate or suite reads the inventory, and the stability check fires on untouched adjacent code. Smallest action: refresh FF13's field list → /aw-local-apply.
  A2 · docs/features/30-repair-receipt-delta-review/SPEC.md:595 and :624 — the settled unit's design snapshot says "Six fields, always present" and carries the old clamp-table row. Why advisory: a historical record that was already stale at base (it omits the product-owner class too); it is not a live contract surface and no validator reads it. Smallest action: none required; refresh only if the retention sweep rewrites settled specs → /aw-local-apply.
  A3 · skills/fold-findings/SKILL.md:237 — the receipt gains a `- Closure:` field and "Six fields" → "Eight fields", beyond issue #880's ask (the issue asks only for the quoted `Path guard:` verdict). Why advisory: it resolves a base-side sibling mismatch — FOLD_PROCESS.md already carried `Closure:` at base and scripts/review-loop-discipline.test.mjs:263 already pinned it there — so the change makes the two fold surfaces agree rather than changing behaviour nobody declared; disclosed as an output widening, not a defect. Smallest action: none, or record the widening as a decision line in the unit's Log → /aw-local-apply.
  A4 · skills/fold-findings/references/FOLD_PROCESS.md:120 — the new `all-repair-in-place` clamp-table cell keys only on the checkpoint verdict and drops base's qualifier "all taken rows foldable". Why advisory: for foldable batches the class and behaviour are unchanged ("fold as today"), and a batch with a disputed row, no freeze row and a passing checkpoint was unclassified at base; a lost qualifier on a table cell whose modality ("never reclassifies", freeze rows first) survives intact. Smallest action: restore the foldable condition as a second conjunct in the cell → /aw-local-apply.
  A5 · packages/agentic-workflow/src/path-policy.mjs:362-364 (untouched by this diff) — parseRecords reads only the FIRST `path-protection-records@1` fenced block, while the new fold contract (skills/fold-findings/references/FOLD_PROCESS.md:66-69) says the fold writes its rows "in the unit's `decisions.md`" without naming the block; a unit that already carries a records block (e.g. 859) whose fold appends a NEW block would keep answering `approval-required` despite the row. Why advisory: base behaviour — the reproducer fires identically at base on the untouched parser, and the realistic case (no prior block) works, as do my probes A–D. Smallest action: one clause in the fold contract — append to the unit's existing records block, creating the first block when absent → /aw-local-apply.
Sibling sweep: clean — every live surface that enumerates the receipt's routes, the batch classes, the fold's step numbers, the `fold-path-checkpoint` inventory row and the budget pins was re-grepped and matches (ENVELOPE_FIELDS, SENSOR_SIGNALS, REVIEW_AND_CLASSIFY, LANE_FLOW, TURN_CONTRACT, README, AGENTS.md, GATE_INVENTORY, SKILL_CONTEXT_BUDGETS); the only surviving old-truth mentions are A1/A2, both pre-existing historical records.
Completeness: S1–S4 resolved (AC5's S5→S1 rides S1) — every S# has tasks carrying `(Implements: S#)` whose validators re-ran green here; no open ids.
Spot check: bun test scripts/repair-receipt.test.mjs → match (reported E2: 16 pass / 0 fail; observed: 16 pass / 0 fail)
Verdict: VERIFIED
```

## Evidence (command: observed result), all at the head above

- `bun test packages/agentic-workflow/test/path-guard.run.test.mjs` → 11 pass / 0 fail (exit 0)
- `bun test packages/agentic-workflow/test/path-guard.engine.test.mjs` → 18 pass / 0 fail (unedited)
- `bun test scripts/path-protection.test.mjs` → 24 pass / 0 fail
- `bun test scripts/repair-receipt.test.mjs` → 16 pass / 0 fail
- `bun test scripts/review-loop-discipline.test.mjs` → PASS, exit 0
- `bun test scripts/normative-drift.test.mjs` → 24 pass / 0 fail
- `bun packages/agentic-workflow/bin/agentic-workflow.mjs skill-context` → `PASS context budgets: 35 skills`; `--documents` → `PASS context documents: 8 budgeted documents`; `--routes` → `PASS route budgets: 14 routes`
- `… phase-lint docs/fix/880-fold-path-guard/SPEC.md` → `verdict PASS`, fingerprint `60ca5de98a7193dc038a3270f03d707d5cf007325aa56a6ca771327a06aaa39b`
- `… roadmap check docs/fix/880-fold-path-guard/SPEC.md` → `verdict: PASS, violations: 0`
- `… docs-generate --check` → `verdict: PASS` (3 checked, 0 stale)
- `… test-impact --base a14c799e7` → exit 0, `TEST IMPACT — targeted` (8 executable, 11 suites, 14 symbols; `changed: 24` vs E6's 21 — the later docs/journal commits)
- `bun scripts/lint-changeset.mjs .changeset/880-fold-path-guard.md` → `ok 880-fold-path-guard.md`
- `rg -c -- '--porcelain|--name-status' packages/agentic-workflow/bin/path-guard.mjs` → 0 (no match, exit 1); `rg -c 'fold-path-checkpoint' AGENTS.md` → 1; `rg -c 'Path-protection checkpoint' skills/fold-findings/references/FOLD_PROCESS.md` → 1
- `bun scripts/local-gate.mjs` (embedding env stripped as in G1) → `local-gate: PASS — 22 step(s) in 950s`, exit 0 — O16/P7/AC green at this head, which the unit's G1 receipt only had at `03ee1e39f`
- Own probes derived from the S# wording (mktemp -d scratch, `path-guard` is read-only, scratch removed): A post-freeze strengthened assertion, no records → `PATH-GUARD fail — protected-modification` exit 1 (S4: no intent exception) · B + `justification` row at P7 → `fail — approval-required` · C + `human-owner` `approval` row in the same block → `pass — approved` exit 0 (S3) · D approval reverted → `fail — approval-required` · E pre-freeze P3 append → `fail — protected-modification` (pre-freeze needs its justification row) · F phase `P9` with records at P7 → records not honoured (S/O7: a record answers only the label the run passes) · `parseRecords` refuses a fold-authored `approval` row (`authority must be "human-owner"`, S3) · unknown argument → stderr + usage + exit 2
- Contract-text qualifier check over SKILL.md / FOLD_PROCESS.md / TURN_CONTRACT.md / LANE_FLOW.md / REVIEW_AND_CLASSIFY.md / ENVELOPE_FIELDS / SENSOR_SIGNALS / AGENTS.md / GATE_INVENTORY: no lost qualifier on a binding rule; "Six/Seven → Eight fields" and "the other three → four grant nothing" are count corrections consistent with the closed route set; "frozen rows **only**" → "frozen rows and the checkpoint's verdict" is the requested change with "the fold never reclassifies" preserved (the dropped sub-qualifier is A4)

## Disclosures

- No mutation was executed against the live tree: `path-guard` (read-only `git status`/`git diff`, `--no-optional-locks`) ran only in `mktemp -d` scratch, removed after; the only live-tree command that writes is none — every declared validator here is check-only or test-only, and `local-gate` is the unit's own declared P7 validator.
- Concurrent commit during the run: `9bcb23284` (`docs(log): narrative for #880 fold path-protection checkpoint session`, journal narrative, author date 19:05:50) landed on this branch mid-verification — not produced by this session (no `git commit` was run here; the gate contains no commit step). Delta from the originally bound head `5f95bb882` is that one journal file (`git diff --stat 5f95bb882..9bcb23284` = 1 file, 6 insertions), inert for every validator above; the tree was clean at close.
- Base-side defects confirmed present at `a14c799e7` and left as advisories only (A1, A2, A5); no reproducer fired on head that was quiet at base.

## Triage — 2026-12-08

Scope (owner instruction, unit Log `L3`): findings **1, 6, 7, 8** of the
2026-12-08 non-folded list are triaged here; findings **2 and 3** (the owner
counts them one error) and the **ceremony** findings **4, 5, 9** are ignored by
owner order (`D6`). Ids survive: the receipt's own `A2`/`A5`, the sweep's two
`E12` mentions. Every verdict re-ran its check against the current tree first —
a receipt is evidence, never authority.

```text
REVIEW FINDING A5 — path-policy reads only the first records block
Checked: `sed -n '362,366p' packages/agentic-workflow/src/path-policy.mjs` → `extractFencedBlock` selects with `findIndex` (first `path-protection-records@1` block only), byte-identical at head and `origin/main`; this unit's fold-contract clause now names the block, and the single-block probes (E11) pass.
Criteria: workflow-generic
VERDICT: postpone
Action taken: recorded with its trigger — a fold that appends a SECOND records block; ground `D5` (2026-12-08): the engine half stays out of this fix unit (feature 60's untouched parser).
↳ triaged 2026-12-08: postpone
```

```text
REVIEW FINDING A2 — feature 30's frozen "Six fields" snapshot
Checked: `rg -c "Six fields" docs/features/30-repair-receipt-delta-review/SPEC.md` → 1 at head AND 1 at `origin/main` (base-identical — the snapshot already omitted #293's product-owner class at base); no gate or suite reads the file.
Criteria: workflow-generic
VERDICT: wontfix
Action taken: disposition `D5` (2026-12-08) — a settled unit's design record; editing it would rewrite a shipped unit's own history.
↳ triaged 2026-12-08: wontfix
```

```text
REVIEW FINDING E12-1 — MIGRATION.md's receipt route list is incomplete
Checked: `rg -c "PATH-PROTECTION-ROUTE" docs/workflow/MIGRATION.md` → absent at head, while `PRODUCT-ROUTE` is absent at BASE too — the defect class reproduces at base, so the stability rule classes it pre-existing, never change-caused; every LIVE route list was updated by this unit (E12).
Criteria: workflow-generic
VERDICT: postpone
Action taken: recorded with its trigger — the next `audit-docs` doc-currency sweep (check 15) re-reads this note; a pre-existing advisory never earns a correction round.
↳ triaged 2026-12-08: postpone
```

```text
REVIEW FINDING E12-2 — INVENTORY's unit-lane row counts 11 boxes, the skill ships 10
Checked: `rg -c "^✓" skills/unit-lane/SKILL.md` → 10 at head AND at `origin/main`; `docs/features/107-mechanization-inventory/INVENTORY.md:888` says 11 → pre-existing, unrelated to #880, and no gate reads the inventory (E12).
Criteria: workflow-generic
VERDICT: wontfix
Action taken: recorded; smallest action if a sweep ever rewrites the inventory → one-cell count fix.
↳ triaged 2026-12-08: wontfix
```

No verdict above is `fix-now`: all four answer `postpone`/`wontfix` under the
stability rule (base-identical or already decided), so the unit's `## Findings`
table gains no row and `unit-route` stays `close-out`.
