# Relay status — 947 telemetry-unit-attribution

State: Complete
Legs: 2 → 3
Phase: done
Review: receipt current at 3e9ac74d82372950b90f6321a731974379701b12

## Goal
Land unit attribution for reconstructed telemetry samples per the owner's A+ rule (D1): worktree evidence + unit-doc writes decide; incidental mentions never; absence or ambiguity stays `unit: null`; the rule lives in reconstruct.mjs at write time; AC1–AC4 verified, gate green, rule promoted to docs/workflow/TELEMETRY.md.

## Baton
- Branch: feat/947-telemetry-unit-attribution (worktree .worktrees/feat-947-telemetry-unit-attribution). Head: **3e9ac74d8** (pushed; `origin/feat/947-telemetry-unit-attribution` matches). Reviewed work: everything under `f3c7e8b99` (the implementation/evidence/docs/release surface) — the only commits after it are packet-only and the session-close journal fragment `d371515f4`. PR **#964** open against main: https://github.com/gtrabanco/agentic-workflow/pull/964 (`Closes #947`, MERGEABLE). Review receipt posted to the PR at `3e9ac74d8` (scope manifest 47c98111…, current).
- Legs 1–2 (from the previous baton, unchanged): P1 red-first suite `13cd3436b`; P2 green `bc9d25f4a`; evidence `06c403029`; docs/promotion `154fd5853`; roadmap settle `e6cfda848`; units projection `f3c7e8b99`.

## Final review — attempt 1 of max 3, verdict PASS (no blockers)

Reviewed work: branch head `f3c7e8b99` / PR #964, re-verified at leg 3 on `d371515f4` (`git diff main...HEAD`, 27 files / +804 −19).

Evidence re-run by the review (not trusted from the recorded rows):
- **Rule correctness** — `attributionOf({worktree, unitDocWrites}, census)` probed directly: `feat-` and `fix-` worktree names both resolve the census slug (a `fix-` worktree naming a feature unit still resolves `947-telemetry-unit-attribution`, honest — the slug is what the census holds); a bare census name with no `feat`/`fix` prefix yields `none` (documented: the worktree token must be a branch-shaped name); unknown → `unresolved`; two units → `ambiguous`; worktree + corroborating doc-write agree → `worktree`; worktree + a *different* doc-write → `ambiguous`; empty census → `unresolved`; `unitDocWrites`-only → `unit-doc-write`. Every branch of D1's honesty bar is real code.
- **Real-corpus behaviour** — local transcript store, this worktree as `--project`: 3 transcripts → 2 attributed by `worktree`, 1 refused `ambiguous`, `unitCensus` 363 units (holds the 947 row). The rule attributes on real data, not only fixtures.
- **AC1** — D1 in `decisions.md` (owner answer A+, silence on B/C) + `sources.md` INV rows; human-owner route recorded. Met.
- **AC2** — red-first proven independently: `git show 13cd3436b:…/reconstruct.mjs` has zero occurrences of `attributionOf|unitCensus|collectAttributionEvidence` while the suite landed in that commit; the suite then passes green at `bc9d25f4a` and today. `bun test telemetry-reconstruct.test.mjs` → 28 pass / 0 fail. Met.
- **AC3** — `bun test telemetry-query.test.mjs` → 11 pass / 0 fail, including `a reconstructed-and-attributed corpus answers --by unit without a rollup store`. Met.
- **AC4** — gate re-run in leg 3: `bun scripts/local-gate.mjs` **FAILED at `crate-suite-node` on this box**, but the failures are three SUITE TIMEOUTs (`flow.test.mjs`, `journal.write.test.mjs`, `runner.ceremony-p1p2.test.mjs`) at load average ~24 on 6 cores, on suites the branch never touches (`git diff --name-only main...HEAD` → only `reconstruct.mjs`, `reconstruct.d.mts`, their tests and fixtures under `packages/`). Each passes standalone: 26/0 in 52s, 38/0 in 102s, 23/0 in 92s. `crate-suite-bun --jobs 1` → PASS in 368s. `runner.c ceremony`'s WriterError in `flow`/`p1p2` is the same timeout artifact (a fixture write raced its own kill), reproducible on any tree. The recorded E13 PASS on `154fd5853` stands; the leg-3 red is environmental, reported here rather than hidden. Met.
- **Docs / promotion** — `docs/workflow/TELEMETRY.md` states the rule, names `reconstruct.mjs` as its executable owner, restates no grammar; `runner decision-promotion .` → `verdict | clean`; `runner skill-context --documents` → PASS (TELEMETRY.md 75/1005 inside its 83/1106 pin); `bun test scripts/reading-coverage.test.mjs` → 6/0; no stale "attributes no unit" claim left in shipped docs (only the pre-spec and fix 624's own historical S5 text remain, correctly). Met.
- **Release** — roadmap row 947 `done · [#964](…)`, `runner roadmap-settle --root .` → PASS (0 violations), `docs-generate --check` → PASS, `runner relay obligations` → 3/3 verified, `runner unit-doc … validate` → ok, `runner needs-input` → 0 open questions, `runner phase-lint` → PASS 4/4. Unpushed journal fragment `d371515f4` pushed; pre-push gate PASS (15 steps, 29s). Met.
- **Constraints** — conventional commits; `pi:reconstruct=` prefix preserved and asserted; per-phase (#946), backfill (#948) and in-place rewrites untouched; the diff-guard exception is recorded in D2 with nothing shrunk and `--max-lines` never raised.

No concrete, evidence-backed, in-scope blocker remains. Optional improvements and the box's own load are not blockers.

## Remaining gaps
None on the charter's finish line. PR #964 is open and MERGEABLE, awaiting the human merge; the unit is otherwise done.

## Useful pointers
- Unit doc: docs/features/947-telemetry-unit-attribution/ (SPEC.md E1–E14, obligations O1–O3 verified; decisions.md D1 cross-unit, D2 diff-guard exception, D3 promotion; sources.md).
- Rule home: packages/agentic-workflow/src/telemetry/reconstruct.mjs (`unitCensus`, `attributionOf`, `collectAttributionEvidence`, `attributionSummary`).
- Promotion home: docs/workflow/TELEMETRY.md.
- PR #964: https://github.com/gtrabanco/agentic-workflow/pull/964
