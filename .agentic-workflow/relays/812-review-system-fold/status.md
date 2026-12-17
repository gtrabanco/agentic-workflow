# Baton — 812-review-system-fold

State: Active
Legs: 8 → 9
Phase: P10
Location: branch `feat-812-review-system-fold` @ 01ffd0a66
Progress: leg 8 (P9, slice 4 review-recall eval) FINISHED. The recall eval
landed at `docs/research/2026-12-16-review-recall-eval/`: `harness/corpus.json`
(8 revert-named commits — 4 replayable + 4 excluded with reasons — plus 7
REVIEW-FAIL unit records and the #1002 seeded contrast pair CM-1),
`harness/recall.mjs` (the shipped-skill context prompt — reading order read
verbatim from `skills/review-change/SKILL.md` §Progressive loading — the
three-layer run and per-layer score), `results/recall-2026-12-16.csv` (67
lines), `report.md` (method names the consumed skill and its reading order;
three layers separate; honest limits), 66 raw call records. Recall measured:
raw 20/22 key hits → post-verify 21/22 → final 21/22; one parse error per
layer (REV-7 glm).

Commits: `84ec732c0` (slice), `883c91a6b` (evidence + O5/O6).
Evidence: `docs/features/812-review-system-fold/SPEC.md` · its `## Log` `E` lines, never copied here
Gaps: P10–P12 unexecuted. Next phase: slice 1 (P10) — the `runner` re-measure
report subcommand: join telemetry rows × gate receipts × the ceremony
profile's declared per-piece costs, one keep/retune/drop candidate per piece,
`not-measured` honestly, cadence keyed to model-generation changes,
advisory-only (never decides a verdict); red-first. A carrier note found at
P9: `packages/agentic-workflow/src/runner/ceremony/review.mjs`'s `reviewDue`
reports `phases`/`reviews` counts only — if the report's telemetry layer needs
deterministic fixtures, a corpus can be synthesized at test time (the
`ceremony-profile.test.mjs` precedent: fixture trees written and deleted in
the suite). Known debts: `bun scripts/version-parity-gate.mjs --content` still
FAILs `shipped-content-version` on `agentic-workflow`,
`agentic-workflow-schema`, `pi-agentic-workflow` — the `.changeset/*.md`
declaring all three is owed at P12; the `ceremony-re-measure` roadmap row slug
mismatch (emitter re-slug at P12); nothing pushed (no upstream).
Checks: schema `bun run test` 1233 pass · pi `bun run test` 1365 pass · crate
`ceremony-profile.test.mjs` 13 pass · `charter.test.mjs` 37 pass ·
`review-loop-discipline` exit 0 · `test-impact --base HEAD` 23-suite set green ·
`test-obligation-tags` PASS · `red-first` 44 pairs PASS · `normative-drift` 24 ·
`prose-gate-inventory` PASS · `restatement-sweep` PASS · `docs-generate --check`
PASS · `phase-lint` PASS · `unit-doc validate` ok · `skill-context` 39 +
`--documents` 9 PASS
Review: pending
Blockers: none

## Stall guards (binding on every leg of this packet)

1. **No interactive diagnostics over generated JSON.** If a JSON/envelope you wrote fails to parse, repair it with a targeted `edit` or a bounded `python3`/`bun` one-shot that reads, fixes and writes in one pass — never stream an open-ended scanner, never pipe a validator into a pager, never loop a parse-print-retry cycle in one command.
2. **Every bash command carries a timeout** (pass the tool's timeout parameter, ≤120 s for checks) so a hung process dies alone instead of taking the leg; a command that times out twice is a `Needs help` blocker, not a prompt to retry it a third time.
3. **Never run a formatting/lint command without `--check`-equivalent or a bounded write**; diff-verbosity guards: pipe long diffs through `head -50`; never `sed -n` an open range over a file you just rewrote while its parse status is unknown.
4. **Verify the tree parses after every JSON edit before any other step** (`bun -e 'JSON.parse(...)'` with a timeout); a failed parse is fixed immediately, in the same turn, before moving on.
5. **Commit the green state as soon as the phase's suites pass** — do not hold uncommitted work across further exploration; the next stall after this one dies on a committed tree, never a dirty one.
