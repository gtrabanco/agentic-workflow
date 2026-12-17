# Baton — 812-review-system-fold

State: Active
Legs: 7 → 8
Phase: P9
Location: branch `feat-812-review-system-fold` @ d7b9e1bf1
Progress: leg 7 (P8, slice 10 capability-keyed ceremony profiles) FINISHED. The
`model-capability` closed vocabulary (`floor | mid | frontier`),
`MODEL_CAPABILITY_ROLE_FLOORS` (`{executor: floor, reviewer: mid}`), the
`ceremony-profile@1` role×capability keys (`model-capability`,
`executor-capability`, `reviewer-capability`, two new refusals
`unknown-capability`/`empty-capability`), the router role-floor discarding
(fail-closed: unknown class keeps full ceremony), the pi package's
`profileFallback.onCreditLimit` (`fall-to-next` default, `stop` configurable —
D3), the 402 `model_credit_limit_reached` fall-to-next in `dispatch.ts`, and the
`init-workspace` interview slot `CAP-01` + the template `Model capability`
charter slot all landed. Commits: `6091eabc3` (code + tests), `6bd6efc10`
(evidence + O14/O15), `d7b9e1bf1` (obligation tag). Green on disk.
Evidence: `docs/features/812-review-system-fold/SPEC.md` · its `## Log` `E` lines, never copied here
Gaps: P9–P12 unexecuted. Next phase: slice 4 (P9) — the review-recall eval:
build the corpus from the 9 reverts + the REVIEW-FAIL records with per-row
evidence citations, consume the shipped `review-change` skill as a skill, score
per layer (raw → post-verification → final verdicts) with the #1002 seeded
contrast control set, report-only (research-graded; record the `test-impact`
`empty` verdict in Evidence). Known debts: `bun scripts/version-parity-gate.mjs
--content` still FAILs `shipped-content-version` on `agentic-workflow`,
`agentic-workflow-schema` (newly in the set) and `pi-agentic-workflow` — the
`.changeset/*.md` declaring all three is owed at P12; the `ceremony-re-measure`
roadmap row slug mismatch (emitter re-slug at P12); nothing pushed (no upstream).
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
