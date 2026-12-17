# Baton — 812-review-system-fold

State: Active
Legs: 6 → 7
Phase: P8
Location: branch `feat-812-review-system-fold` @ 8712b3257
Progress: leg 6 (P7, the owner-ordered restart) FINISHED. The restarted attempt
reconciled the stalled detector work and closed the three gaps: the guide's
laws table now carries `IR15-judge-immunity` in `materialized:
self-supervising-diff` state (the `inviolable-rules@1` block 18 → 19 lines,
its pin re-based); the SPEC `## Log` carries E18/E19 + the `P7 work` line and
`## Next` reads P8; O3 flipped `verified`. Two defects the stalled tree had
left were fixed on the way: `prose-gate-inventory` FAILed `missing-token` (the
GATE_INVENTORY row's token `self-supervising-diff finding —` was not a literal
in the sibling suite — the assertion in `self-supervising-diff.test.mjs` now
names the emit line) and the GATE_INVENTORY `machineLines` pin was 105 against
a measured 106 (re-based). Commits: `c20e11149` (detector + IR row + pins),
`8712b3257` (evidence + O3). Green on disk.
Evidence: `docs/features/812-review-system-fold/SPEC.md` · its `## Log` `E` lines, never copied here
Gaps: P8–P12 unexecuted. Next phase: slice 10 (P8) — the `model-capability`
closed vocabulary, the role×capability matrix in `ceremony-profile@1`, the 402
fallback (fall to the next profile as default, configurable via the pi package
config key through the four config-policy questions), the init-workspace
interview slot; all red-first (O14/O15 owed here). Also known: `bun
scripts/version-parity-gate.mjs --content` still FAILs (`shipped-content-version`
on agentic-workflow + pi-agentic-workflow) — a `.changeset/*.md` declaring both
packages is owed at P12; `local-gate.test.mjs` fails its `--jobs auto` case
through that same version-parity step; nothing pushed (no upstream); pkg 812's
roadmap row slug is still `ceremony-re-measure` vs the unit folder
`review-system-fold` (emitter re-slug at P12); the S7/S8 campaign's honest hole
(gt.json has 0 prose-reading-axis ids) stays recorded in the campaign report
§Honest limits; the secret-scan tree-wide case times out at the 5 s per-test
budget under load (54 pass at the gate's own 30 s timeout).
Checks: `bun test packages/agentic-workflow/test/self-supervising-diff.test.mjs`
12 pass · the 13-suite test-impact set (`--base 5b874bb44`) green after
`bun run bundle:skills` in the pi package · `prose-gate-inventory` PASS ·
`inviolable-rules` 15 rows · 1 home PASS · `red-first` PASS 44 pairs ·
`skill-context` 39 + `--routes` 14 + `--documents` 9 PASS · `skill-lint` PASS
0 findings · `restatement-sweep` PASS · `docs-generate --check` PASS ·
`phase-lint` PASS · `unit-doc validate` ok · `secret-scan` 54 pass
Review: pending
Blockers: none

## Stall guards (binding on every leg of this packet)

1. **No interactive diagnostics over generated JSON.** If a JSON/envelope you wrote fails to parse, repair it with a targeted `edit` or a bounded `python3`/`bun` one-shot that reads, fixes and writes in one pass — never stream an open-ended scanner, never pipe a validator into a pager, never loop a parse-print-retry cycle in one command.
2. **Every bash command carries a timeout** (pass the tool's timeout parameter, ≤120 s for checks) so a hung process dies alone instead of taking the leg; a command that times out twice is a `Needs help` blocker, not a prompt to retry it a third time.
3. **Never run a formatting/lint command without `--check`-equivalent or a bounded write**; diff-verbosity guards: pipe long diffs through `head -50`; never `sed -n` an open range over a file you just rewrote while its parse status is unknown.
4. **Verify the tree parses after every JSON edit before any other step** (`bun -e 'JSON.parse(...)'` with a timeout); a failed parse is fixed immediately, in the same turn, before moving on.
5. **Commit the green state as soon as the phase's suites pass** — do not hold uncommitted work across further exploration; the next stall after this one dies on a committed tree, never a dirty one.
