# External verify — fix/940-push-range-tree-state

## 2026-12-12 — base 43f8549474768cdd26b7c5e497936f7266b62079 · head b71abe3675f1f4c1bd9e191e606ca85d14ef6734

Read-only run: real tree untouched (`git status` clean throughout, no commit, no push, no forge call came from it); every mutation-path command (`test-impact`, the empty-arm gate, a simulated `pre-push` push) executed inside a `mktemp -d` throwaway clone with a bare scratch remote, removed after.

Commands observed: `bun test scripts/local-gate.test.mjs` → 74 pass / 0 fail (10.3 s) · `bun test scripts/release-workflows.test.mjs` → 32 pass / 0 fail · `bun test scripts/contributor-route.test.mjs` → 10 pass / 0 fail · `bun scripts/red-first.mjs` → 0 findings · `bun scripts/inviolable-rules.mjs` → 14 rows PASS · `runner docs-generate --check` → PASS (0 stale) · `runner skill-context --documents` → PASS, 8 budgeted documents · `runner test-obligation-tags` → 158 suites, 0 findings · base-side `bun test scripts/local-gate.test.mjs` (scratch clone at origin/main, full install) → 71 pass / 0 fail.

Reproducer re-run (S3): scratch clone, docs-only commit appending an unsettled PR URL to `docs/fix/863-relay-leg-dispatch-reference/SPEC.md`; at base, the gate answered `verdict: empty` and planned 15 steps with `root-suite` skipped, while `roadmap-settle` itself ran 11 fail / 2 pass — the red the hook would have published; at head the same range planned 17 steps with `tree-state-readers` first and the class run reached it (`roadmap-settle` 13.9 s PASS, `index-document` reddening); a simulated `pre-push` push of that commit was refused by the hook (`failed to push some refs`, scratch remote stayed empty).

Counters: E10 `runner test-obligation-tags` re-run: 158 suites, 0 findings — matches. SPEC "Retirements" claims `rg -c 'tree-state-readers' scripts/local-gate.mjs` answers 1 (the step); observed 3 (the step row, the module-head prose at line 43, the DEPS edge it needs) — prose over-count in the frozen unit doc, drifted first; the underlying property (no consumer outside the gate file, no duplicated step) reproduces, and a range-bound or `--only`-dropped step is not introduced by it.

Sibling sweep: clean of blocking stale truth. Two dated receipts state the old causal sentence ("a prose-only push skips the test-bearing steps" — `docs/features/645-guide-minimalism/external-verify.md:24` and `scripts/local-gate.mjs` step-table comments): the literal sentence stays true today (the skip still covers every `tests: true` step; the class is not a test-bearing step), and receipts are point-in-time records — neither asserts the challenge change made false.

Notes (not findings): (1) the empty-arm probes in the scratch worktree observed `roadmap-settle` at 13.9–14.2 s wall (load 4–12) against the receipt's 9.3–9.6 s — same magnitude, both inside the budget property the S5 validator asserts; (2) the duplicate `#928`/`#915` Fixes red surfaces now on every docs-only push by the class's declared design, as the O8 disclosure promised.

EXTERNAL VERIFY — base: 43f8549474768cdd26b7c5e497936f7266b62079 · head: b71abe3675f1f4c1bd9e191e606ca85d14ef6734
Blockers: 0
Advisories: 1 — docs/fix/940-push-range-tree-state/SPEC.md (Retirements block, rg citation): asserted count 1, actual 3 for `tree-state-readers` in scripts/local-gate.mjs — the two extra mentions are the module-head prose and the dependency edge that reference the step; no functional drift.
Known: 1 — scripts/index-document.test.mjs:198 duplicate `#928`/`#915` Fixes rows → owned by the unit's own record (SPEC "Known pre-existing issues", D4, E6) and issue #926; red verified identical at base 22272dfb, not worsened by this change.
Sibling sweep: clean
Completeness: S1–S5 resolved (P1–P5 validators re-run green here: local-gate suite 74 pass, release-workflows 32 pass, reader class run per suite, budget docs-only 3→13 s inside 480 s) · Obligations O1–O9 all verified with validators re-run green (O8's validator discloses the standing red rather than excusing it)
Spot check: `bun scripts/local-gate.mjs --only tree-state-readers --dry-run --skip-network` → `plan: tree-state-readers`, exit 0 → match
Verdict: VERIFIED
