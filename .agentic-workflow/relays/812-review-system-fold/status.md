# Baton — 812-review-system-fold

State: Active
Legs: 12 → done
Phase: done
Location: branch `feat-812-review-system-fold` @ 4e0655179
Progress: leg 12 (the relay coherence review) FINISHED — the fresh-context final
review of the whole relay result passed at HEAD `475b1cd6d` (R2,
`REVIEW-VERDICT: PASS`, 0 material / 2 report-notes), and the one material gap
it surfaced was repaired before the verdict was written.

What leg 12 did:
- **Independent re-verification (AC1–AC12) against the tree.** AC section hash
  re-derived with the owner reader `sectionText` → `1cab85c5…`, identical to
  the `ac-hash:` frozen at P3. AC1–AC12 walked row by row: D1–D8 receipts
  (AC1), `ceremony-re-measure` prints all 5 pieces + `advisory: only` (AC2),
  the single `IR15-judge-immunity` row `materialized: self-supervising-diff`
  (AC3), the `#813 … declined` row (AC4), the recall-eval folder + report
  (AC5), the ISSUE_PROCESS.md `Wave check` (AC6), the audit table with 12
  `#1002` cross-references (AC7), the campaign report + CSV (AC8), the
  2612.02313 measure-first ladder paragraph (AC9), `declaredGateAbsence`
  (AC10), `MODEL_CAPABILITIES` + `onCreditLimit` (AC11). Validators:
  `unit-doc validate` ok, `phase-lint` PASS (`b50bfde0…`, 12/12 phases),
  `roadmap-settle` PASS, `docs-generate --check` PASS, `corpus-delta-check`
  43 pass.
- **The one material gap found and repaired (the review's correction).**
  Re-running the gate at leg-12 HEAD surfaced `corpus-delta-check` FAIL: the
  R1 review-mark line landed in `10399df08` after the gate receipt had been
  bound to `8c0f736ee`, so the scanner measured `reviewMarks 237` against a
  carrier accounting for `236` — R1 was an undeclared corpus delta. Declared
  `.agentic-workflow/corpus-deltas/deltas/20261217-812-review-system-fold-review-1.json`
  (event `review`, `8c0f736ee… → 10399df08…`, `findings 0`, `reviewMarks 1`).
  The R2 review node then moved `reviewMarks` once more → declared
  `…-review-2.json` (`475b1cd6d… → a37bd2ee6…`, `findings 0`, `reviewMarks 1`).
  `corpus-delta-check --check` PASS (`expectation 1215/238 = measured
  1215/238`, 646 commits swept, 29 off-lineage reported).
- **The receipt re-bound.** `gate-receipt run` → `verdict: pass · checks: 23
  passed, 0 failed, 0 skipped`; `gate-receipt verify` → `status: current ·
  verdict: pass` at HEAD `4e0655179`, manifest digest `d6bf130c…`;
  `local-gate: PASS — 23 step(s) in 370s` (G2).
- **Report-note fixed:** E30's wording read "the four packages + the four
  skills" while the changeset lists three packages + five skills — corrected to
  "the three shipped packages + the five skills" (prose only).

Recorded in `docs/features/812-review-system-fold/SPEC.md` `## Log`: R2 (the
fresh-context review, evidence reproduced, non-goals sweep O16, report-notes)
and G2 (the re-bound gate receipt). Commits: `475b1cd6d` (R1 corpus delta),
`a37bd2ee6` (R2 + E30 wording + the R1-delta record), `7afcc3d68` (R2 corpus
delta), `4e0655179` (log-session entry).

Evidence: `docs/features/812-review-system-fold/SPEC.md` · its `## Log` `E`/`G`/`R` lines, never copied here
Gaps: none in the relay's scope. The release step (PR open + `review-receipt
post` against the PR) is a forge action left for the owner/PR stage — no PR
exists on this branch yet, so the machine review receipt is not emitted here
(`review-receipt verify --pr` answers "no pull requests found").
Checks: `relay check 812-review-system-fold` PASS (`verdict: PASS`) ·
`unit-doc 812-review-system-fold validate` ok · `phase-lint` PASS (`b50bfde0…`,
all 12 phases) · `roadmap-settle` PASS (378 unit docs, 0 violations) ·
`docs-generate --check` PASS · `corpus-delta-check --check` PASS (1215/238,
646 commits swept) · `bun scripts/local-gate.mjs` PASS 23 steps ·
`gate-receipt verify` → status current, verdict pass (G2).
Review: receipt current at 8e29e3becf41d0119d990f2d56ab300513d9deff · pr
https://github.com/gtrabanco/agentic-workflow/pull/1031 — the fresh-context
coherence review (leg 12) PASSES (1 of the 3-attempt budget used). PR #1031 is
open and **MERGEABLE / CLEAN** after the integration: origin/main was merged
into the branch (merge `2430d6221` + the guide-prefix compression `8e29e3bec`)
with both sides' rows kept, the roadmap's six duplicated rows deduped and the
812 slug re-applied through the writer (CAS receipt pass); the guide's
split-prefix compressed back under the 32,768 B host ceiling. The gate receipt
is current at HEAD `8e29e3bec` (23/23), the review receipt is re-emitted at the
pushed head, the `dimension-regression` run (E34) is recorded — clean, 22
dimensions unchanged.
Blockers: none

## Stall guards (binding on every leg of this packet)

1. **No interactive diagnostics over generated JSON.** If a JSON/envelope you wrote fails to parse, repair it with a targeted `edit` or a bounded `python3`/`bun` one-shot that reads, fixes and writes in one pass — never stream an open-ended scanner, never pipe a validator into a pager, never loop a parse-print-retry cycle in one command.
2. **Every bash command carries a timeout** (pass the tool's timeout parameter, ≤120 s for checks) so a hung process dies alone instead of taking the leg; a command that times out twice is a `Needs help` blocker, not a prompt to retry it a third time.
3. **Never run a formatting/lint command without `--check`-equivalent or a bounded write**; diff-verbosity guards: pipe long diffs through `head -50`; never `sed -n` an open range over a file you just rewrote while its parse status is unknown.
4. **Verify the tree parses after every JSON edit before any other step** (`bun -e 'JSON.parse(...)'` with a timeout); a failed parse is fixed immediately, in the same turn, before moving on.
5. **Commit the green state as soon as the phase's suites pass** — do not hold uncommitted work across further exploration; the next stall after this one dies on a committed tree, never a dirty one.
