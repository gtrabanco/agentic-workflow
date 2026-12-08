## 2026-12-08T03:42:53Z — feat/859-extensible-command-surface — narrative

This session (legs 12-13 of the 859-cli-extension-registry relay) delivered PR #883 from open to ready for the merge gate review.

### What happened

- **Integration.** `origin/main` had moved 20 commits ahead. The PR was `CONFLICTING` because the branch carried `origin/main` from `077310410`. Integrated again (`1bb468e97`): one content conflict in `scripts/test-timeout-allowlist.json` resolved as the union of both sides' `corpus-delta-check` measurement history (this branch's 30s compacted-bound vs main's 180s/480s suite-bound re-measures), the shared-doc drivers unioned `docs/ROADMAP.md` and handed `docs/generated/units.md` to the incoming projection. The PR went from `CONFLICTING` to `CLEAN/MERGEABLE`.
- **Corpus re-freeze (D23).** The merge made the carrier's range non-linear: main's 20 commits measure `1201 · 218` where this branch's base owned `221` (its own `R` marks). The per-commit sweep refused all 18 distinct-tree commits — no delta could declare that honestly. Re-froze the base at the integration commit (`1bb468e97`) with its measured counts. `FAIL` (18 rejections, 9.1s) → `PASS` (`swept: 1 commit`, 0.87s), suite `31 pass` 4.23s, real-tree 769ms, so the declared `30000ms` budget stands.
- **Roadmap settle (D24).** `roadmap-settle` found a red leg 11's own record left: `pr-url-unsettled` — the unit doc names its PR in `## Log` while the row still read `in-review`. The lane's release step's checklist makes the index settle a pass condition of the release itself. The row settled through `findRow` + `roadmap rowUpsert` to `done · [#883](…)`. The `## References` fixed contract was written. `unit-route` moved from "settle the index or roadmap status" → `status: done · route: close-out · next: /audit-pr`.
- **Producer gate (E59).** `runner gate-receipt run -- --no-bail` at `b6ab111a4` (`--no-bail`, embeddings env unset): `21 passed, 1 failed, 0 skipped` · `degraded: []` · digest `c0149f3f…` · 537s. The single failure is `worktree-guard` — three worktrees in another session's `.worktrees/fix-874-typebox-pin-drift/`, each clean, each at `aa390e1c9`, each on a branch merged into `origin/main`. Everything else green: `root-suite`, `crate-suite-bun`, `crate-suite-node`, `pi-node-compat`, `corpus-delta-check`.
- **Owner answer (D25/E60).** The owner was asked who removes the foreign worktrees and chose **leave them**: the PR merges with that red disclosed and the producer receipt stays `fail`. `audit-pr-gate`'s `gate-receipt` gate cannot go green while the finding stands.

### Decisions

1. **Release step index settle (D24) overrode the baton's instruction** that the row moves at merge. The baton carried `runner unit-route 859-cli-extension-registry` refusing until merge — but `pr-url-unsettled` is a root-suite red the moment the doc names its PR. The release step (the owner doc for the settle) decides, not the merge timing.
2. **Corpus base re-freeze (D23)** preserved the measured counts at the integration commit instead of widening the budget. The "Where the base sits" rule unit 818 fixed is the same remedy here.
3. **Leave the foreign worktrees (D25).** The owner chose to merge with the `worktree-guard` red disclosed rather than have this unit remove another session's work. This is not a defect — it is an accepted delivery state.

### Next

Leg 13 (dispatched as independent session `01a253be`) runs `review-change` over the delivery delta at a context that did not write it (the authored surface: `packages/agentic-workflow/package.json`'s two new `exports` keys, `src/relay/dispatch.mjs` + its `.d.mts` twin, the `packages/pi-agentic-workflow` consumer on the mapped specifier, the pinning suites, the corpus base and allowlist records). On a pass: `review-receipt emit --pr 883 --head "$(git rev-parse HEAD)" --scope-base main`, then `audit-pr-gate evaluate --pr 883` and `audit-pr-gate comment`. The `gate-receipt` gate stays red (D25) — the owner merges with that one row.

### Branch status

PR [#883](https://github.com/gtrabanco/agentic-workflow/pull/883) on `feat/859-extensible-command-surface` → `main`, head `03705244e`, `MERGEABLE`. 137 commits since `83929ea75`, 109 files touched. The relay's review closed at 3/3 attempts with an approval.
