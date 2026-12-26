# Baton — 1023-product-proj-purge

State: Active
Legs: 7 → 8
Phase: P6
Location: branch `fix/1023-product-proj-purge` — code+ledger head e57385f9d, ledger/deltas committed; the relay packet commits ride after it (a docs(relay) commit per leg). Base ee1e4bd7b. Read `git rev-parse HEAD` for the live tip.
Progress: leg 7 folded the two cycle-1 fix-now findings and repaired the
corpus-delta pin the cycle-1 review had left undeclared.
- **F1** folded · `57d03f0b6` in `scripts/skill-lint.ts` — the SL-10
  escape check is now depth-aware: a relative href escapes when its `../` hop
  count exceeds the file's own depth below `skills/` (`skillDepth` +
  `escapingHrefs`). Red-first case commits: `60ed8a092` (the first case) and
  `546352e03` (corrected to the true depth contract — the cycle-1 F1 text's
  "two `../` from a `references/` file leaves the skills root" was off by one;
  two lands on a sibling skill, three leaves). The sweep's first run named five
  pre-existing leaks (init-workspace/SKILL.md ×3, unit-lane/SKILL.md ×1,
  orchestration-envelope/SKILL.md ×1) — converted to plain doc/package
  citations. `CHECKS.md` SL-10 row states the depth rule.
- **F2** folded · `cef6f4f17` in `packages/agentic-workflow/bin/agentic-workflow.ts`
  — one `resolveUnitDoc()` helper owns the two-home candidate/target/refuse
  block for `validate`, `section-hash` and `provenance` (3 call sites).
- Ledger `8e2e58806`: F1/F2 rows left `## Findings` (F3 stays), `## Log` F lines
  landed, `## Next` re-cut. `ac-hash` unchanged `867c2151…`; `unit-doc validate`
  ok; phase-lint PASS 6/6 (`8d81667b…`).
- Corpus-delta pin repaired `e57385f9d`: the cycle-1 review's persist
  (f9fc81578: findings +3, reviewMarks +1) and this leg's fold
  (cef6f4f17→8e2e58806: findings −2) had no declared delta → the
  `findings-corpus` suite and `corpus-delta-check` were red at leg 6's head.
  Two deltas landed under `.agentic-workflow/corpus-deltas/deltas/`
  (`20261226-1023-product-proj-purge-review-1.json`,
  `20261226-1023-product-proj-purge-fold-1.json`); `corpus-delta-check --check`
  PASS · findings 1171 · reviewMarks 262 · swept 1103 commits.
Checks (at the code+ledger head e57385f9d; the relay packet commit 3bf7f99f0 rides after and the receipt reads `current`): gate receipt `current` · pass · 21/21 (394s) ·
`bun packages/agentic-workflow/bin/agentic-workflow.ts gate-receipt run`;
`bun test tests/skill-lint.test.ts` 34/0; `bun scripts/skill-lint.ts` PASS ·
0 findings over 134 files; `bun scripts/red-first.ts` PASS (49 pairs · 0
findings); crate suite 213 suites PASS (exit 0); pi package 1421 pass / 0 fail;
`bun test tests/lint-changeset.test.ts` ok; AC1 `rg 'docs/workflow/CONFIG.md'
skills/init-workspace/` exit 1; AC2 `rg 'unit-doc-phases\.mjs' skills/` exit 1;
`unit-doc validate` `violations: []`; phase-lint PASS 6/6.
Environment notes for the successor:
- Before the gate in a fresh worktree: `bun run build:compile` in
  `packages/agentic-workflow` (else `tests/bench-aot.test.ts` reds).
- A stray `/tmp/package.json` (junk from a `bun init`) broke
  `test/aot-compiled-surface.test.ts` by being walked up from `/tmp` scratch
  dirs; it was moved aside this leg (`/tmp/package.json` now absent). If it
  reappears, delete it before the gate.
- `gate-receipt run` goes through
  `bun packages/agentic-workflow/bin/agentic-workflow.ts` (the local wrapper
  refuses the repo's gate path in this worktree).
Gaps: **final review pending (coherence cycle 2 of 2; relay attempt 2 of the 3
allowed)** at the changed HEAD e57385f9d → on REVIEW-PASS: push the branch,
open the PR with `Closes #1023` and the unit doc as verification record, post
the `/review-change` receipt at the PR head
(`runner review-receipt emit --pr <N> --head "$(git rev-parse HEAD)"
--scope-base main`), record `Review: receipt current at <40-hex>[ · pr <url>]`
here, run `runner relay check 1023-product-proj-purge` to PASS, write `State:
Complete`. If cycle 2 also fails, a third full review needs the owner (the
skill's two-cycle rule + the relay's 3-attempt budget).
Review: REVIEW-FAIL cycle 1 at 6865c680169e (record R1); cycle 2 pending —
review the whole relay result at e57385f9d, carrying R1's dispositions
(C1/C3/C5 refuted, C6 suggestion report-only, C7 ignored, F3 report-only).
Blockers: none
Note: commit with `AGENTIC_WORKFLOW_SKIP_TELEMETRY_HOOK=1` and stage only your
own paths; `docs/workflow/TIER_COST.md` and `.pi/.telemetry/sessions.jsonl` are
machinery-owned (machine-ledger-commit@1, exempt) — do not revert or review
them. `ceremony review set-verdict` had a writer defect in leg 6 (duplicated the
doc tail sections) — if it recurs, repair the duplicated tail and re-validate.
Corpus rule: any commit that changes a `## Findings` row count or a review mark
needs a delta under `.agentic-workflow/corpus-deltas/deltas/`
(`<YYYYMMDD>-<unit>-<event>-<n>.json`), and `corpus-delta-check --check` must
pass at HEAD.
