# Baton — 812-review-system-fold

State: Active
Legs: 5 → 6
Phase: P7
Location: branch `feat-812-review-system-fold` @ 5b874bb44
Progress: leg 6 (P7) RESTARTED by the owner — its first attempt stalled 2026-12-16 14:47 on a hung interactive diagnostic (a `bun -e` scanner over a JSON it had just half-repaired) and died silently after 13 h with no Needs-help mark. Its uncommitted work is reconciled state: the detector module, runner wiring, GATE_INVENTORY/README/RUNNER rows and REVIEW_PROCESS contract section are on disk and green (72 tests PASS); the only repair the stall left was two trailing commas in `SKILL_CONTEXT_BUDGETS.json`'s re-basis sources — already fixed (the JSON parses, ceilings verified 31774/28339/28339/28813). Execute-phase is idempotent: re-run the phase's steps, reconcile what is already on disk into your evidence rows, finish what is missing (the AGENTS.md IR row `materialized:`, the SPEC Log E lines + P7 work line, O3 verified, the green commit).
Evidence: `docs/features/812-review-system-fold/SPEC.md` · its `## Log` `E` lines, never copied here
Gaps: P7–P12 unexecuted (P7 reconciled — its detector work sits on disk green, see Progress). This gap to close: slice 2 judge-immunity (P7) finish — the AGENTS.md IR row `materialized: self-supervising-diff` (the only missed landing), the SPEC Log E lines + `P7 work`, O3 `verified`, the green commit, baton 6→7. Also known: `bun scripts/version-parity-gate.mjs --content` still FAILs (`shipped-content-version` on agentic-workflow + pi-agentic-workflow) — a `.changeset/*.md` declaring both packages is owed at P12; `local-gate.test.mjs` fails its `--jobs auto` case through that same version-parity step; nothing pushed (no upstream); pkg 812's roadmap row slug is still `ceremony-re-measure` vs the unit folder `review-system-fold` (emitter re-slug at P12); the S7/S8 campaign's honest hole (gt.json has 0 prose-reading-axis ids) stays recorded in the campaign report §Honest limits.
Checks: `bun test packages/agentic-workflow/test/self-supervising-diff.test.mjs` 12 pass (reconciled state) · `bun test tests/triage-rescope.test.mjs` 24 pass (E15) · `skill-context` 39 + `--routes` 14 PASS · `skill-lint` PASS · `phase-lint` PASS · `unit-doc validate` ok · `inviolable-rules` 18 pass
Review: pending
Blockers: none

## Stall guards (binding on every leg of this packet)

1. **No interactive diagnostics over generated JSON.** If a JSON/envelope you wrote fails to parse, repair it with a targeted `edit` or a bounded `python3`/`bun` one-shot that reads, fixes and writes in one pass — never stream an open-ended scanner, never pipe a validator into a pager, never loop a parse-print-retry cycle in one command.
2. **Every bash command carries a timeout** (pass the tool's timeout parameter, ≤120 s for checks) so a hung process dies alone instead of taking the leg; a command that times out twice is a `Needs help` blocker, not a prompt to retry it a third time.
3. **Never run a formatting/lint command without `--check`-equivalent or a bounded write**; diff-verbosity guards: pipe long diffs through `head -50`; never `sed -n` an open range over a file you just rewrote while its parse status is unknown.
4. **Verify the tree parses after every JSON edit before any other step** (`bun -e 'JSON.parse(...)'` with a timeout); a failed parse is fixed immediately, in the same turn, before moving on.
5. **Commit the green state as soon as the phase's suites pass** — do not hold uncommitted work across further exploration; the next stall after this one dies on a committed tree, never a dirty one.
