# Baton — 812-review-system-fold

State: Active
Legs: 11 → 12
Phase: P12
Location: branch `feat-812-review-system-fold` @ e5ba463a5
Progress: leg 11 (P12, close-out) FINISHED — the lane's standard ladder for the
close-out is done: the two carried debts closed and the three root-suite reds
repaired at their owners, the gate green, the evidence lines + review verdict
written, O16/O17 verified.

- `.changeset/812-review-system-fold.md` landed (E30) declaring the four packages
  + the four skills (minor): `scripts/changeset-create.mjs --level minor --name
  812-review-system-fold`; `lint-changeset` ok; `version-parity-gate --content`
  PASS (each shipped package on the changeset route); `release.mjs plan` →
  train `5.1.0` (plan only).
- Roadmap row 812 re-slugged `ceremony-re-measure` → `review-system-fold` by the
  crate's own writer (E31): `roadmap read --nn 812` → `rowUpsert --expect …` →
  receipt pass (`812f2034 → 8e3175f0`); `roadmap-settle` PASS; `docs-generate
  --check` PASS.
- Three root-suite reds at the first P12 gate run, repaired at their owners
  (E32/E33): (a) `packages/agentic-workflow/test/self-supervising-diff.test.mjs`
  committed with `git config` (the `git-config-writes` gate) → now `git -c …`;
  (b) `docs/fix/646-docs-skills-reconciliation/second-read.md` gains three
  `# excluded:` directives for the slice-4/7/8 harness raw-run dirs
  (`out-campaign/`, `out-recall/`) and 5 rows for the new prose/json files →
  `reading-coverage` covered (315 in scope, 0 findings); (c) unit 974's AC-NG
  pin (`review-convergence-cap.test.mjs`) filtered schema exports with a bare
  `CAP` substring, colliding with the sanctioned S10 `MODEL_CAPABILITIES` /
  `MODEL_CAPABILITY_ROLE_FLOORS` → narrowed to the cap's own words
  (`CONVERGENCE|REVIEW.*CAP`), justification row in `decisions.md`.
- Gate (G1): `gate-receipt run` → exit 0, receipt `verdict: pass`, `checks: 23
  passed, 0 failed, 0 skipped`; `local-gate: PASS — 23 step(s) in 304s` (network
  steps included). Receipt manifest digest `e0fe2b39…` binds `8c0f736ee`.
- Evidence E30–E33, G1, the review verdict R1 (`REVIEW-VERDICT: PASS`, 0
  material / 3 report-notes, AC hash re-derived = frozen `1cab85c5…`, non-goals
  sweep O16), and `planning-obligations.md` O16/O17 `verified`.

Evidence: `docs/features/812-review-system-fold/SPEC.md` · its `## Log` `E`/`G`/`R` lines, never copied here
Gaps: the **relay coherence review (leg 12)** is the only remaining step — a
fresh runner performs the final review of the whole relay result (charter, ACs
AC1–AC12, project guidance) instead of another implementation leg. Review
attempts used: 0 of the 3-attempt budget (the in-doc R1 is the lane's review
step, not the relay's fresh-context final review). The release step (PR open +
review-receipt post against the PR) is a forge action left for the owner/PR
stage — no PR exists yet on this branch.
Checks: `relay check 812-review-system-fold` PASS (`verdict: PASS`, fault-free) ·
`unit-doc 812-review-system-fold validate` ok · `phase-lint` PASS (`b50bfde0…`,
all 12 phases) · `roadmap-settle` PASS (378 unit docs, 0 violations) ·
`docs-generate --check` PASS (3 files, roadmap unchanged) · `version-parity-gate
--content` PASS · `lint-changeset` ok · `release.mjs plan` 5.1.0 ·
`restatement-sweep` 0 findings · `skill-context` 39 PASS · `red-first` 44 pairs
PASS · `inviolable-rules` 15 rows PASS · `test-obligation-tags` 77 suites PASS
· `git-config-writes` PASS (471 carriers, 0 findings) · `reading-coverage`
covered · `bun scripts/local-gate.mjs` PASS 23 steps (G1).
Review: pending (the fresh-context coherence review, leg 12; 0/3 attempts used)
Blockers: none

## Stall guards (binding on every leg of this packet)

1. **No interactive diagnostics over generated JSON.** If a JSON/envelope you wrote fails to parse, repair it with a targeted `edit` or a bounded `python3`/`bun` one-shot that reads, fixes and writes in one pass — never stream an open-ended scanner, never pipe a validator into a pager, never loop a parse-print-retry cycle in one command.
2. **Every bash command carries a timeout** (pass the tool's timeout parameter, ≤120 s for checks) so a hung process dies alone instead of taking the leg; a command that times out twice is a `Needs help` blocker, not a prompt to retry it a third time.
3. **Never run a formatting/lint command without `--check`-equivalent or a bounded write**; diff-verbosity guards: pipe long diffs through `head -50`; never `sed -n` an open range over a file you just rewrote while its parse status is unknown.
4. **Verify the tree parses after every JSON edit before any other step** (`bun -e 'JSON.parse(...)'` with a timeout); a failed parse is fixed immediately, in the same turn, before moving on.
5. **Commit the green state as soon as the phase's suites pass** — do not hold uncommitted work across further exploration; the next stall after this one dies on a committed tree, never a dirty one.
