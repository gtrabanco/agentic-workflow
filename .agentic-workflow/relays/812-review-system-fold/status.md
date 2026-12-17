# Baton — 812-review-system-fold

State: Active
Legs: 9 → 10
Phase: P11
Location: branch `feat-812-review-system-fold` @ c28e6fda9
Progress: leg 9 (P10, slice 1 ceremony re-measure report) FINISHED. The
`ceremony-re-measure` runner subcommand landed at commit `9833f451e` (red commit
`9644eb715`): `packages/agentic-workflow/src/ceremony-re-measure/index.mjs`
joins the telemetry rows (`readTelemetry` — the `tier-cost@N` ledger or the
session JSONL), the `gate-receipt@1` machine receipt
(`.agentic-workflow/gate/gate-receipt.json`) and the guide's declared
`ceremony-profile@1` per-piece costs (through the shared `readCeremonyProfile`),
answering one `keep`/`retune`/`drop` candidate per ceremony piece or the literal
`not-measured` when the telemetry cannot measure it. The cadence key is the model
generation the rows measured (`--previous <file>` reads the previous run's
envelope; a changed generation answers `due`, the same `current`); the report is
advisory only (`advisory_only`, no owner verdict) and a project with neither a
telemetry store nor a receipt is refused by name (exit 2). Registered in the
runner dispatch table + help registry (the closed dispatch-table pin and the
crate README usage line/table row updated; the pi runner-subcommands leaf
regenerated to 84 names); the `RUNNER.md` row and the `GATE_INVENTORY` row added.

Commits: `9833f451e` (slice), `b7466d9a8` (evidence + O1/O2), `5ace94f84` (baton), `c28e6fda9` (GATE_INVENTORY documents budget re-base).
Evidence: `docs/features/812-review-system-fold/SPEC.md` · its `## Log` `E` lines, never copied here
Gaps: P11–P12 unexecuted. Next phase: P11 (slice 3 commit-stamp disposition) —
the audit table's row records the chosen end state: the decline with the
owner's low-priority reason when nobody consumes the surface (the issue's own
words — `#813` is owner-declared low priority and declinable without
controversy), else the trailer writer + off/observe/enforce gate landing
red-first with the explicit `none` allowed. The P2 audit table lives at
`docs/features/812-review-system-fold/research.md` (the disposition row is
the validator `rg -n "commit stamp" …/research.md`).
Known debts: `bun scripts/version-parity-gate.mjs --content` still FAILs
`shipped-content-version` on `agentic-workflow`, `agentic-workflow-schema`,
`pi-agentic-workflow` — the `.changeset/*.md` declaring all three is owed at
P12; the `ceremony-re-measure` roadmap row slug mismatch (emitter re-slug at
P12); nothing pushed (no upstream).
A pre-existing reader property noticed at P10: the shipped `telemetry query`
reads this repo's `docs/workflow/TIER_COST.md` as zero sample rows (the
`tier-cost@2` grammar block is followed by the `tier-cost-compare@1` block
before the samples table, so the ledger reader stops early) — the report is
honest about that (`not-measured`), it does not invent around it.
Checks: `ceremony-re-measure.test.mjs` 11 pass · `runner.dispatch.test.mjs` 7 pass ·
`cli.help.test.mjs` 25 pass · `ceremony-profile.test.mjs` 13 pass ·
`telemetry-query`/`telemetry-grammar` 28 pass · pi `bun run test` 1365 pass ·
schema `bun run test` 1233 pass · `skill-context` 39 + `--routes` 14 PASS ·
`docs-generate --check` PASS · `prose-gate-inventory` 100 rows PASS ·
`restatement-sweep` 0 findings · `inviolable-rules` 15 rows · `red-first` 44 pairs
PASS · `test-obligation-tags` 77 suites PASS · `phase-lint` PASS (`b50bfde0…`) ·
`normative-drift` 24 pass · `doc-discipline` 21 pass · `unit-doc validate` ok.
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
