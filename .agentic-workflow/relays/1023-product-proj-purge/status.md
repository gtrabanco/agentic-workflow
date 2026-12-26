# Baton — 1023-product-proj-purge

State: Active
Legs: 6 → 7
Phase: review (coherence corrections owed)
Location: branch `fix/1023-product-proj-purge` @ f9fc81578 (base ee1e4bd7b)
Progress: leg 6 ran the coherence review (review-change default route, fresh
context). VERDICT: **REVIEW-FAIL** — cycle 1, two fix-now findings folded
pending:
- **F1** (S5 · `scripts/skill-lint.ts:112`) — the new SL-10
  `REPO_ESCAPING_HREF` floor `(\.\./){3,}` misses 2-level escapes: from
  `skills/<name>/references/` two `../` leave the skills root (dead on target),
  from a SKILL.md they reach the repo root. Live unflagged example:
  `skills/init-workspace/SKILL.md:408`. Fix red-first (the suite case lands in
  its own commit — the red-first case rule counts any changed assertion line).
- **F2** (S2 · `bin/agentic-workflow.ts:2050-2053`) — the diff added a third
  verbatim copy of the identical 6-line unit-doc candidate/target/refuse block
  (validate `:2011`, provenance `:2066`); extract one `resolveUnitDoc(slug)`.
Dispositions: C1 (op arity) C3 (SectionHashReceipt) C5 (owner citation)
REFUTED with reproducer/read evidence (V3/V4/V5); C6 (whole-line SL-10
exemption) SUGGESTION report-only; C7 (memoize isInternalSkill) premature,
ignored; F3 coverage report-note records the skipped axes (no UI/web surface).
R1 full record + V1–V7 in the SPEC `## Log`.
- Gate receipt at review head: `gate-receipt verify` exit 0 · current · pass
  · 21 steps (leg 5's bench-aot environmental red was repaired by building the
  AOT binary: `bun run build:compile` in `packages/agentic-workflow` — do this
  once in any fresh worktree before the gate). Gate citation
  `review-citation@1` **pass** (17 rows, 0 rerun). `ac-hash` `867c2151…`
  matches; `unit-doc validate` ok; phase-lint PASS. Self-supervising-diff: 15
  typed findings, each hunk read — all N3/N4 citation conversion lines, no
  judged token moved (1042-R1 disposition precedent).
- No PR receipt yet (`n/a: no PR`); review-change ends at the report on FAIL.
Gaps: fold F1+F2 (atomic, red-first case commit separate from its fix) →
cycle-2 review-change at the changed HEAD (attempt 2 of 3; delta-mode rules)
→ on REVIEW-PASS: push the branch, open the PR with `Closes #1023` and the
unit doc as verification record, post the `/review-change` receipt at the PR
head (`runner review-receipt emit --pr <N> --head "$(git rev-parse HEAD)"
--scope-base main`), record `Review: receipt current at <40-hex>[ · pr
<url>]` here, run `runner relay check 1023-product-proj-purge` to PASS, write
`State: Complete`. If cycle 2 also fails, fold + cycle 2 is the cap — a third
full review needs the owner (skill's two-cycle rule + the relay's 3-attempt
review budget).
Checks (at f9fc81578): full gate PASS 21/21 (exit 0, 408s) via
`gate-receipt run` at the pre-review head; citation PASS; `bun test
tests/skill-lint.test.ts tests/lint-changeset.test.ts` 54/0; op suite 5/0;
AC1–AC6 re-run at the head by review-verify — all hold; residual-classify
E18 matches. Post-review docs invariants re-validated after the SPEC edits.
Review: REVIEW-FAIL cycle 1 at 6865c680169e (record R1; corrections leg next)
Blockers: none
Note: commit with `AGENTIC_WORKFLOW_SKIP_TELEMETRY_HOOK=1` and stage only
your own paths; `docs/workflow/TIER_COST.md` and `.pi/.telemetry/
sessions.jsonl` are machinery-owned (machine-ledger-commit@1, exempt) —
do not revert or review them. `ceremony review set-verdict` had a writer
defect (duplicated the doc tail sections) — repaired by hand this leg; if it
recurs on cycle 2, fix the duplicated tail and re-validate, or file it.
`gate-receipt run` through `bun packages/agentic-workflow/bin/agentic-workflow.ts`
(the local wrapper refuses the repo's gate path in this worktree).
