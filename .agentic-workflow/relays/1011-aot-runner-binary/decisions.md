# decisions.md — 1011-aot-runner-binary (relay-execution half)

Owner decisions D1–D5 live in the unit folder's decisions.md (docs/features/1011-aot-runner-binary/decisions.md); this file carries relay-execution decisions only.

## Integration note (2026-12-17, owner instruction)

The owner merged PR #1039 (fix #1036) into origin/main mid-relay (head 25dff3058; takeaway row `| [#1036] … | done · [#1039] |` in the fixes table). The integration onto this branch belongs to the **conductor** (this session), not to a leg — a leg re-running the gate over a moving base would void its own review receipt (IR2 / the coherence checklist's reviewed-head binding).

Discoveries from a pre-flight `git merge-tree` (mechanical, already rerun on demand):

1. `docs/ROADMAP.md` is the only content conflict. Its shared-document merge driver resolves salient rows but the hand-merge must **keep both sides**: our row 1011 slug correction (`aot-runner-binary`, the same slug `roadmap-settle` already enforces) + origin's new rows (1018, 1019, 1020, 1021, 1022, 1023 ideas; 812 rewording; 1040; the fixes-table `#1036 … done · [#1039]` + `1035` rows) + our pending-vs-in-progress state prints. A merge-tree dry run showed the simple line-merge would silently DROP: the #1036/1035 fix rows, row 1040, and our 1011 slug row is kept while origin's `runner-aot-binary` variant is what `roadmap-settle` enforces — reconcile so BOTH `runner roadmap-settle` and the on-disk facts hold, then re-run the driver (`runner docs-generate`).
2. Everything else auto-merges, verified in the merge-tree result: `scripts/run-root-suite.mjs` (origin's solo-retry timeout machinery + our dev-compile hook coexist), `tests/run-root-suite.test.mjs` (106 retry/timeout hits + our compile-hook cases), `scripts/local-gate.mjs` (our P3 node-leg deletions survive; origin carried no opposite edit there), `AGENTS.md` (IR15 lands beside our runtime prose), `packages/agentic-workflow/package.json` (`build:compile` survives; `test:node` already deleted by us on base).
3. After the merge: `runner docs-generated-merge`/`docs-generate` regen (the tree's units.md would otherwise drop rows), then the full `bun scripts/local-gate.mjs`, then `runner relay check <unit>`.

The coherence leg (leg 9) must NOT open the PR, push, write `State: Complete`, or run the closeout ladder — it finishes its review verdict, commits, and stops. The close-out ladder runs after this integration.
