# Baton — 812-review-system-fold

State: Active
Legs: 10 → 11
Phase: P12
Location: branch `feat-812-review-system-fold` @ f98b08376
Progress: leg 10 (P11, slice 3 commit-stamp disposition) FINISHED. Slice 3 (#813,
commit verification stamps) is **DECLINED** in the audit table — resolved at
commit `f98b08376` by writing `## Slice 3 disposition — commit verification
stamps (P11, 2026-12-17)` into `docs/features/812-review-system-fold/research.md`:
the disposition row carries the existing-producer column (`gate-receipt run|verify`
+ the ledger marks + `audit-pr`'s SHA-bound merge comment already hold the
merge-time proof; no per-commit consumer exists), the owner's low-priority
verdict on record (issue #813's own "could be declined without controversy if
nobody consumes it"), and the zero-consumer evidence (E29: five bounded greps
over `skills/` `template/` `packages/` `scripts/` `docs/workflow/`
`docs/architecture/` → 0 files each). The trailer writer, the off/observe/enforce
gate and their suite do NOT land — IR4's red-first pin would bind them the day
telemetry asks. `planning-obligations.md` row O4 flipped to `verified`. Roadmap
row 813 kept `idea` with its own summary (the decline lives in this unit's audit
table — no other unit's row is rewritten). `## Next` → P12.

Evidence: `docs/features/812-review-system-fold/SPEC.md` · its `## Log` `E` lines, never copied here
Gaps: P12 (close-out) unexecuted — evidence rows, progress log, the review step,
the docs currency sweep, the release step, receipts (the lane's standard ladder).
Next phase: P12 (close-out). Two known debts carried into P12:
- `bun scripts/version-parity-gate.mjs --content` still FAILs
  `shipped-content-version` on `agentic-workflow`, `agentic-workflow-schema`,
  `pi-agentic-workflow` — the `.changeset/*.md` declaring all three is owed here;
- the `ceremony-re-measure` roadmap row slug mismatch — the 812 row still reads
  slug `ceremony-re-measure` against the unit folder `review-system-fold`
  (the emitter re-slug is owed here; `docs-generate --check` is PASS today
  because the row passes through byte for byte).
A pre-existing reader property noticed at P10 (not a debt of this leg): the
shipped `telemetry query` reads this repo's `docs/workflow/TIER_COST.md` as zero
sample rows (the `tier-cost@2` block is followed by `tier-cost-compare@1` before
the samples table) — the report is honest (`not-measured`), it does not invent.
Checks: `rg -n "commit stamp" …/research.md` exit 0 naming the disposition (the
P11 validator) · `test-impact --base HEAD` verdict `empty` (3 prose files, 0
executable, no test invented) · `phase-lint` PASS (`b50bfde0…`, all 12 phases) ·
`unit-doc 812-review-system-fold validate` ok · `docs-generate --check` PASS
(3 files, roadmap unchanged) · `restatement-sweep` 0 findings · `skill-context`
39 PASS · `prose-gate-inventory` PASS · `test-obligation-tags` 77 suites PASS ·
`inviolable-rules` 18 pass · `red-first` 20 pass (with the gate's own timeout —
the 5 s per-test budget times the whole-tree scan out under load, re-run green
at 60 s, same note as P7) · `doc-discipline` 21 pass · `normative-drift` 24 pass
· `relay check 812-review-system-fold` PASS.
One pre-existing two-file-process coupling (`runner.extensions.test.mjs` fails
on HEAD under a shared process with `cli.seam.test.mjs`) is unrelated to this leg.
Review: pending
Blockers: none

## Stall guards (binding on every leg of this packet)

1. **No interactive diagnostics over generated JSON.** If a JSON/envelope you wrote fails to parse, repair it with a targeted `edit` or a bounded `python3`/`bun` one-shot that reads, fixes and writes in one pass — never stream an open-ended scanner, never pipe a validator into a pager, never loop a parse-print-retry cycle in one command.
2. **Every bash command carries a timeout** (pass the tool's timeout parameter, ≤120 s for checks) so a hung process dies alone instead of taking the leg; a command that times out twice is a `Needs help` blocker, not a prompt to retry it a third time.
3. **Never run a formatting/lint command without `--check`-equivalent or a bounded write**; diff-verbosity guards: pipe long diffs through `head -50`; never `sed -n` an open range over a file you just rewrote while its parse status is unknown.
4. **Verify the tree parses after every JSON edit before any other step** (`bun -e 'JSON.parse(...)'` with a timeout); a failed parse is fixed immediately, in the same turn, before moving on.
5. **Commit the green state as soon as the phase's suites pass** — do not hold uncommitted work across further exploration; the next stall after this one dies on a committed tree, never a dirty one.
