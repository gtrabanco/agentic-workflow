# decisions.md — 1011-aot-runner-binary (relay-execution half)

Owner decisions D1–D5 live in the unit folder's decisions.md (docs/features/1011-aot-runner-binary/decisions.md); this file carries relay-execution decisions only.

## Integration note (2026-12-17, owner instruction)

The owner merged PR #1039 (fix #1036) into origin/main mid-relay (head 25dff3058; takeaway row `| [#1036] … | done · [#1039] |` in the fixes table). The integration onto this branch belongs to the **conductor** (this session), not to a leg — a leg re-running the gate over a moving base would void its own review receipt (IR2 / the coherence checklist's reviewed-head binding).

Discoveries from a pre-flight `git merge-tree` (mechanical, already rerun on demand):

1. `docs/ROADMAP.md` is the only content conflict. Its shared-document merge driver resolves salient rows but the hand-merge must **keep both sides**: our row 1011 slug correction (`aot-runner-binary`, the same slug `roadmap-settle` already enforces) + origin's new rows (1018, 1019, 1020, 1021, 1022, 1023 ideas; 812 rewording; 1040; the fixes-table `#1036 … done · [#1039]` + `1035` rows) + our pending-vs-in-progress state prints. A merge-tree dry run showed the simple line-merge would silently DROP: the #1036/1035 fix rows, row 1040, and our 1011 slug row is kept while origin's `runner-aot-binary` variant is what `roadmap-settle` enforces — reconcile so BOTH `runner roadmap-settle` and the on-disk facts hold, then re-run the driver (`runner docs-generate`).
2. Everything else auto-merges, verified in the merge-tree result: `scripts/run-root-suite.mjs` (origin's solo-retry timeout machinery + our dev-compile hook coexist), `tests/run-root-suite.test.mjs` (106 retry/timeout hits + our compile-hook cases), `scripts/local-gate.mjs` (our P3 node-leg deletions survive; origin carried no opposite edit there), `AGENTS.md` (IR15 lands beside our runtime prose), `packages/agentic-workflow/package.json` (`build:compile` survives; `test:node` already deleted by us on base).
3. After the merge: `runner docs-generated-merge`/`docs-generate` regen (the tree's units.md would otherwise drop rows), then the full `bun scripts/local-gate.mjs`, then `runner relay check <unit>`.

The coherence leg (leg 9) must NOT open the PR, push, write `State: Complete`, or run the closeout ladder — it finishes its review verdict, commits, and stops. The close-out ladder runs after this integration.

## Owner instruction (2026-12-17, later): extend the relay instead of an inline integration

The owner directed: let the relay legs finish (leg 10 folds F1–F4, then the next coherence-review leg runs at the integrated head), and carry the main integration as **one extra relay leg** rather than a conductor inline pass. So the chain is now:

- leg 10 (in flight): fold F1–F4 — folds its own commits first, does not touch origin/main.
- leg 11 (next dispatch, tier execute/cheap): **the integration leg** — merge `origin/main` into this branch (`git merge origin/main`), resolve the one real conflict (`docs/ROADMAP.md` — keep BOTH sides: row 1011 slug `aot-runner-binary` we enforce via `roadmap-settle`, origin's new idea rows 1018–1023 + reworded 812 + 1040, and the fixes-table rows `#1036 … done · [#1039]` + `1035` that a naive auto-merge drops; verified by the merge-tree dry run), then `runner docs-generate`, the full local gate, and `runner relay check`. Nothing from either side is lost: the merge keeps every branch commit and every main commit.
- leg 12 (tier strong): the coherence review re-run at the integrated head (attempt 2 of the budget), since leg 9's verdict binds `HEAD a60f6d882` which moves after the merge.

The reconciliation already done for this plan: the un-committed unit-doc evidence edit of leg 4 was reviewed against its artifacts and committed (`779031ddd`); the leg-9 sequence (findings commit → corpus delta → baton) landed in `a60f6d882` + `21723e9a4` + `1188d69a7`; the fold leg's work belongs to leg 10 itself.

## Leg 11 integration result (2026-12-17)

The integration landed (`b89eb1d94`). Two facts from the pre-flight discovery above changed on contact with the real merge, both recorded here so a later leg does not re-derive them:

- The real merge carries **two** conflicts, not one: `docs/ROADMAP.md` plus `packages/agentic-workflow/src/audit-pr-gate/index.mjs` (`gateReceiptGate`), where origin's #954 declared-absence branch and the F2 crate-entry seam both rewrite the spawn. The resolution is the union: the crate-entry spawn stays (F2) and origin's `declaredGateAbsence` → `receiptGateOutcome(result, { absence })` branch rides on top, with `unit` threaded through the gate call. Keeping only one side would have re-introduced F1/F2's defect or dropped #954's `n/a` route; the union keeps both and `audit-pr-receipt.test.mjs` (41 pass) covers the merged gate.
- The merge driver had already refused on `docs/ROADMAP.md` (duplicate key 1018) because both base and our branch carried the 1018–1023 idea-row block twice. The hand reconciliation unions both sides once: 1011 slug `aot-runner-binary` (roadmap-settle's enforced slug), origin's 1018–1023 + 1040 + 812 reword + fixes #1036/#1035, one row per key.
- One post-merge repair the merged tree forced: `runner-contract`'s `RUNNER.md` re-measures at 5985 est / 290 lines once origin's #812 S1/S2 Subcommands rows join unit 1011's `runner-bin@1` contract, over the 5899 ceiling — `referenceEstimateMax` re-bases to 6584 (`ceil(5985 x 1.10)`) with its growth source recorded, the line ceiling 317 unchanged, per the manifest's own arithmetic.

The `docs/generated/units.md` row for 1011 (`docs-generate`) is the other merge-introduced edit: the merged roadmap now carries the 1011 row, so the projection must too.
