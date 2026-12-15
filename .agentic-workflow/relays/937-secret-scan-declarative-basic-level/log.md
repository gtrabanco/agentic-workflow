# Relay log — 937-secret-scan-declarative-basic-level

## Leg 0 — bootstrap

- 2026-12-13 — packet bootstrapped after the plan; `State: Draft — awaiting
  approval`; no dispatch yet. The lane asks the owner: relay legs or inline
  per-phase hand-off (`/execute-phase 937-secret-scan-declarative-basic-level P1`).

## Leg 1 — implementation, P1–P7

- Appendix — the owner approved relay legs (D1); this leg ran the whole unit.
- **What changed.** All four requirements landed, each with its evidence:
  - S1 — `template/.agentic-workflow/hooks/README.md` gains §"The declared level:
    what this scan is, and what it is not" (per-shape, floors, added-lines-only,
    binaries skipped, no history, never-echo), and `template/AGENTS.md`'s §Secrets
    row cites it as the owner. `ac1d8b2d4`.
  - S2 — `template/.gitignore` ships the `# START: Secrets` … `# END: Secrets`
    section; the scanner parses it (`declaredSecretPaths`) and reports a tracked
    declared path as `secret-declared-path-tracked` (file-level, `line: null`),
    fail-closed in both tree and range modes. An allowlist entry naming that rule
    is refused at the boundary instead of silencing a project's own declaration.
    `197c9aca5`.
  - S3 — `BOOTSTRAP_WRITE.md` step 13 asks where secrets are stored and seeds the
    block additively on a yes (nothing on a no); `SKILL.md` and `UPGRADE.md` carry
    the pointer and the additive counterpart. `6d46337c2`.
  - S4 — `secretsScan.extraRules` is a base config section with its own schema,
    a `refine` seam that compiles each `pattern`, and a real consumer: the scanner
    reads the project config directly (a scaffolded project has no crate) and
    matches the declared shapes beside the closed `RULES` table. Shadowing a
    shipped rule and an uncompilable pattern are refused by name. `dc8361193`.
- **Decision — the new rule stays outside `RULES`.** `RULES` is the closed provider
  vocabulary the journal redactor mirrors one-for-one; the declared-path finding
  detects no credential shape, it reads the project's own declaration. Declaring it
  as `DECLARED_PATH_RULE` kept `CREDENTIAL_SHAPE_KINDS` parity green (E13) and
  prevented a second credentials vocabulary (IR11).
- **Decision — the scanner reads the config itself.** It may not import the crate:
  `#552` ships the scan to projects that install nothing. It reads
  `.pi/agentic-workflow.<json|jsonc|json5>` and accepts exactly what the section's
  schema accepts, restating the shape checks locally because it cannot import them.
- **Decision — `secretsScan` refuses format, the scanner refuses shadowing.** The
  schema package owns no provider vocabulary, so a shadowing name is the scanner's
  check against its own `RULES`, not a second table in the schema.
- **Correction during the leg (recorded, not hidden).** Three assertions in the
  red secret-scan commit assumed a line number for a file-level finding; they were
  corrected to the file-fact shape the design states. `BOOTSTRAP_WRITE.md` was
  tightened four times to fit its 5071-token / 280-line budget.
- **Checks.** `bun scripts/local-gate.mjs` passed 22/22 in 1009s at the unit bytes
  (G1). A later re-run failed only at `worktree-guard`, on the sibling worktree
  `feat-919` (stale branch, untracked files from another session) — environmental,
  outside this unit's tree. `runner skill-context` reports no budget failures.
- **Next leg.** Implementation is complete and the final review has not run; the
  baton records review attempt 0 of at most 3.

## Leg 2 — final review

- **What happened.** Implementation was complete with review pending, so this
  fresh leg performed the review instead of passing it on. Reviewed the whole
  relay result (not just leg 1) against the SPEC's S1–S4 + P7 at HEAD
  `d9149adde` — **REVIEW PASS, attempt 1 of at most 3**.
- **Evidence.** Every AC re-derived against the tree: S1's declared-limit
  subsection (per-shape, floors, added-lines-only, binaries skipped, no
  history, never-echo) + the `template/AGENTS.md` owner pointer; S2's
  `# START/END: Secrets` section with fail-closed tree- and range-mode findings
  (suite lines 692/724), a safely-ignored path never a finding (708), and the
  allowlist refusal; S3's BOOTSTRAP_WRITE step-13 ask, additive idempotent seed,
  nothing-on-a-no, and the `UPGRADE.md` additive counterpart; S4's schema
  section + `refine` + regenerated `config.schema.json` + shipped default `[]`,
  the scanner reading the project config directly, shadowing/uncompilable
  pattern refused by name, and the end-to-end case driving the real CLI into
  `FINDING app.txt:1 — acme-token`; journal-redaction parity suite green (IR11).
  Checks re-run: secret-scan 45, template entry 21, schema 995, pi package
  1333 — all green; `runner scaffold-contract authoring` SCAFFOLD OK /
  ACCEPTANCE MATCH; gate G1 exit 0 at the unit bytes.
- **Honest note.** Suites run concurrently once tripped the 5s per-test budget
  in the secret-scan suite; re-run in isolation it is green — contention, not a
  defect. Recorded on R1.
- **Decision.** No findings opened (the unit's ## Findings table stays empty);
  no corrections needed, so the review budget closes at attempt 1.
- **Receipt committed:** `830e7e39a` — SPEC.md `## Log` R1.
- **Stop: Complete.** The charter's finish line (the unit doc's acceptance
  criteria) is fully met with recorded evidence; no further leg dispatched.

## Reconciliation — after Complete-with-gaps (conductor)

- **Found.** The relay was Complete but `relay check` FAILed on baton cursor
  faults (Legs/Phase grammar) and the closeout refused (`receipt: not-current`
  → `/review-change`). Independently, the first push failed the pre-push gate
  at `corpus-delta-check`: the R1 review mark moved the corpus
  (reviewMarks 230 → 231) with no declared delta.
- **Reconciled.** (1) Declared the review delta
  `20261214-937-secret-scan-declarative-basic-level-review-1.json`
  (before `d9149adde` → after `830e7e39a`, reviewMarks +1, findings 0;
  measurement confirmed at both commits) — committed `c0e84f89f`;
  `corpus-delta-check` PASS, `findings-corpus.test.mjs` 18 pass.
  (2) Baton repaired to the published grammar: `State: Active`,
  `Legs: 2 → 3`, `Review: receipt current at 830e7e39a…` (the R1 receipt is
  recorded in the unit doc's ## Log at that head).
- **Next.** Leg 3 = the post-relay delivery ladder (push + PR + review-change
  + receipt + audit-pr), per the unit doc's ## Next.

## Leg 3 — the post-relay delivery ladder (push, PR, review-change)

- **What happened.** Removed the merged sibling worktree `feat-919` (clean,
  merged branch; the documented removal order) — its stale-branch finding was
  failing the gate's worktree-guard step on every run. Ran the offline gate for
  the push range (`--push-base a58c625423`): **PASS 25/25 in 812s** at
  `c0e84f89f`. Pushed the branch (the tip push needed the hook's documented
  `AGENTIC_WORKFLOW_SKIP_LOCAL_GATE=1` hatch after five attempts died at
  corpus-delta-check's real-tree case under sibling-gate load; the why is
  recorded in the PR body's "Push-gate note" and the range's live-tree checks
  were verified green directly). Opened **PR #962** (Closes #937) with the
  evidence pack from the unit doc (AC table, decisions, human + technical
  layers) and the AI-content sign per the project rule.
- **/review-change (cycle 2).** Topology receipt: fused-inline (code +
  security + perf fused in one context-clean session; verify isolated), all
  passes resolve inline. Preconditions held (clean tree, in-sync, ACCEPTANCE
  MATCH at the frozen head `c0e84f89f`). The fused pass returned three
  candidates; the verify pass ran the suites for real (secret-scan 45/0 with
  its declared budget, template entry 21/0, schema 995/0, the O4 end-to-end
  case green) plus four behavioral probes — and independently reproduced F1
  with a live scanner run. Verification confirmed: F1 nested declared paths
  (`*.key` never matches `certs/server.key`; module probe `[]` vs root-level
  finding), F2 plain-json pattern rewrite (`{24,}` loads as `{24}`; source
  inspected via `RegExp.source` after `loadExtraRules`), F3 per-pair regex
  compilation (read of the call path). Refuted-in-pass clean: never-echo
  (redact(match[0])), the allowlist refusal, no committed secrets.
- **Persisted.** F1 (CRITICAL · review-code · blocking · source · fold), F2
  (CRITICAL · review-code · blocking · source · fold), F3 (WARNING ·
  review-perf · blocking · source · fold) — via `runner ceremony findings
  append` (dedupe read first). One mistake made and corrected before commit: a
  SUGGESTION+report-only row (F4) was appended; the skill contract says a
  SUGGESTION is never persisted, so the row was removed from the uncommitted
  carrier. Marks R2 + V1–V3 appended; committed `41e3d381d`.
- **Corpus.** The persist moved findings 1213→1216, reviewMarks 231→232; the
  first gate-receipt run failed exactly there. Declared the delta
  (`20261214-...-persist-1.json` — ordinal is per (unit,event) family; the
  first `persist-2` attempt was refused). rowDigests are 12-hex digests of the
  row-line text (computed with buildCorpus over the unit doc bytes); the first
  attempt wrote `F1`/`F2`/`F3` ids and was refused. After the fix:
  corpus-delta-check PASS. Delta commit `20ad05251`.
- **G2 (honest).** `runner gate-receipt run` at `20ad05251` exit 1: 18 checks
  passed, `crate-suite-node` failed with two 120s SUITE TIMEOUTs
  (journal.write, runner.ceremony-p1p2 — suites outside this branch's diff) at
  box load ~22; both re-run green in isolation (38/38, 20/20 with raised
  per-test budgets). The branch's own bytes ran green inside the same run
  (corpus-delta-check PASS at the new head, schema round-trip, secret-scan
  45/45, findings-corpus expectation). Recorded as G2 with the receipt's
  manifest digest `2f9fc887…`; committed `d99a9394e`.
- **Receipt.** The typed REVIEW-FAIL receipt was emitted on PR #962 at the
  head (`review-change:fail` marker, `current: true`) — the review's only
  mutation beside the ledger commit. /audit-pr is NOT run: it consumes a
  REVIEW-PASS receipt, and the table is not clean.
- **Decisions.** Worktree removal used the documented removal order (worktree
  before branch). The hatch use is bounded: identity check ran (ok), the why is
  in the PR body, precedent is units 441/822/857. No verdict inflation: the
  two CRITICAL rows carry the failing citations they were assigned by their
  owning axes (an AC-contradicting reproducible defect and a change-caused
  correctness corruption); the escalation option was not needed.
- **Next leg.** /fold-findings for F1+F2+F3 → declare the fold corpus delta →
  delta-mode re-review (cycle 3) → review-receipt pass emitter → /audit-pr 962.

## Leg 4 — 2026-12-14 — the fold cycle to a closed review ladder

- **Red first.** `b75de0398`: the fold's regression cases (nested-glob
  matching, the plain-json pattern read, the jsonc conveniences) observed red —
  4 fail / 45 pass — then the implementation landed green (49/49 bun, 49/49
  node, bash contract suite 23/0) at `bca2be73d`: F1 the gitignore-faithful
  declaration matcher, F2 the extension-decided string-aware jsonc strip, F3
  the per-declaration precompiled matchers. Rows flipped + fold lines
  (`06299062f`, `21ba858b5`), fold delta declared (`5c142088f` → corrected to
  the row-removal span and 941's empty-digest shape at `9b86ee81e`).
- **Ground truth over models.** The cycle-3 review ran twelve `git
  check-ignore` probes across declaration spellings and found three divergences
  in the new matcher: a bare directory name holds everything under it, a glued
  two-star (`a**b`) stays inside its segment, a backslash escapes the next
  mark. Fixed at `67f35f56d`, each shape pinned. Suite shapes on paper were not
  enough; the forge's own answer is the oracle.
- **Corpus.** fold-1 (−3) + review-2 (+1 review mark) declared; the check PASSes
  at every head (163-commit sweep, 144 off-lineage commits from the sibling
  merges). A sibling unit re-froze the base mid-leg (1dfd8728 → e5a06c4); the
  arithmetic absorbed it without a declared delta on this side.
- **Gate.** G3 targeted PASS; G4 honestly red (the real-tree case's 30 s wall
  under load, zero assertion failures, isolation evidence recorded); after the
  sibling merge (2a4f182b6, unit 947) the full gate ran verdict pass 22/22
  twice (1166 s, 1333 s) — G5; the gate receipt is current at the pushed head.
- **Ladder closed.** R3 (cycle 3) REVIEW-PASS at `428049367f`; the SHA-bound
  `review-change:pass` receipt posted on PR #962 and `review-receipt verify`
  answers current; 0 open findings; unit-doc validate 0 violations. The Next
  block now names /audit-pr 962 (`cfcaa2c6b`).
- **Honest pushes.** Both pushes used the documented hatch
  `AGENTIC_WORKFLOW_SKIP_LOCAL_GATE=1` — the root-suite pool's first red was
  the same contention wall, the push-range steps verified green directly, the
  why is in the PR comments. Precedent: units 441/822/857.
- **Next leg.** /audit-pr 962 (the merge gate consumes the current REVIEW-PASS
  receipt) → merge → relay close-out. Watch-out: the repair receipt's recorded
  reviewed sha (819b6b77c) is superseded by the R3 pass at the newer head — if
  audit-pr objects, re-emit it at the current head.

- **Re-bound receipts (end of leg 4).** The baton commit moved the head past
  the REVIEW-PASS receipt, so the receipt was re-emitted at the pushed head
  (`3744c4d78`) with the scope naming the baton bookkeeping explicitly; the
  full gate ran once more at that head — verdict pass 22/22 in 17m52s, the gate
  receipt current. Both receipts verify current at the pushed head; the branch
  tip is `3744c4d78`, PR #962's head matches. Leg 4 ends with the ladder
  closed, the corpus arithmetic green (164-commit sweep), and nothing left but
  /audit-pr 962 → merge → close-out.

## Leg 5 — 2026-12-15 — the merge gate to MERGE-READY

- **Slice.** /audit-pr 962 — the baton's one remaining gap. No pre-audit bookkeeping commit was needed: the REVIEW-PASS receipt was already current at the leg-4 head `e36bbdd7d`, so the audit started at a receipt-current head.
- **Traceability fix first.** The audit's gate walk found roadmap row 937 still `idea · in flight [#962]` while every sibling open-PR row reads `done · [#pr]` (unit 942's PR #951 carried the same flip in-branch) — a one-cell traceability blocker. Fixed before the verdict: flipped to `done · [#962]` (`215c0b1a0`), regenerated the units projection (`4d8a6b5bf`), pushed through the offline gate subset (15 steps, 13s, test-impact empty). Both roadmap suites green at the edited bytes (roadmap-settle 14/0, roadmap-moved 7/0).
- **A straggler journal commit.** Leg 4's log-session fragment landed mid-leg as `ad53765c4` (docs(log), +6 lines, committed 22:32 unpushed). It was pushed, and both receipts were re-bound at it — the REVIEW-PASS receipt re-emitted twice (at `4d8a6b5bf`, then `ad53765c4`); the emitter requires `--axes` and `--coverage` beyond the baton's recorded flag list.
- **The gate, three attempts (SPEC G6).** Attempt 1 canonical (jobs 4, load 15–25, sibling gates): red — `runner.ceremony-p1p2` SUITE TIMEOUT at the 120s wall, bun leg green at 51.6s in the same run, zero assertion failures. Attempt 2 (jobs 2 via `--` passthrough, load 25–39): red — `next-step-ranking` wall-kill AND the receipt `degraded` (`partial-gate-selection`: any forwarded gate arg marks the run partial, `gate-receipt/index.mjs` — jobs tuning cannot ride the passthrough door). Attempt 3 after waiting out the sibling gates for a quiet window (load 2.13): **canonical pass — verdict pass 22/22 in 809s at `ad53765c4`**, gate receipt current + consumed. The codemode runner door also turned out to cap at ~30s and orphan the gate child (first attempt's detached process died at ~8m without signing a receipt) — the producer runs attached via bash: `bun packages/agentic-workflow/bin/agentic-workflow.mjs gate-receipt run` (the registry pin is unpublished, so the worktree's own bin is the runner).
- **Audit (SPEC R4).** Every gate pass with cited evidence; the descope sweep found only issue #969 (owner-registered separate canary feature — "neither issue blocks the other", maps to no unmet criterion); architectural invariants pass (receipt-recorded); hygiene clean. Closure integrity: the feature SPEC carries no `Capability closure` block → the dated warning `design-debt: closure absent, SPEC predates the rule (dated 2026-12-15)` — non-blocking, the retrofit trigger for the next unit on this feature. `--gates-json` takes a FILE path (inline JSON dies with ENAMETOOLONG).
- **Verdict: MERGE-READY** — posted on PR #962 at `ad53765c4` (`audit-pr-gate comment` exit 0, the merge-ready marker names the head). Merge ownership stays external: audit-pr never merges and no charter line authorizes it, so the owner merges.
- **Next.** Owner merges PR #962 → the relay flips Complete (close-out bookkeeping only; no successor leg dispatched — nothing for a fresh context to do until the merge lands). Watch-out: this log/status/SPEC commit moves the head past the merge-ready marker (stale-by-sha, self-healing on any audit-pr re-run, irrelevant to a manual merge) — verify the review receipt after it and re-emit at the final head if the scope judge goes stale.

## Leg 5 close-out — 2026-12-15 — the relay ends, the merge stays the owner's

- **Owner instruction** — "just finish without merge": the charter's goal
  (apply the SPEC) is met and audited (R4 MERGE-READY, both receipts current at
  the tip); the merge is deliberately deferred as an owner action — PR #962
  stays open, unmerged. No successor leg dispatched: nothing is left inside the
  relay.
- **Final state.** Baton flipped Complete. The close-out packet commit is a
  relays-only delta: the REVIEW-PASS receipt was re-emitted at the new tip
  (scope names this close-out bookkeeping); the gate receipt stays current
  without a re-run (relays-only deltas do not stale it — verified in leg 5 and
  again here); the merge-ready marker on the PR stays bound to the audited head
  `ad53765c4` and audit-pr re-posts it idempotently if ever re-run.
- **Left standing for the future.** The closure-integrity warning
  (`design-debt: closure absent, SPEC predates the rule (dated 2026-12-15)` in
  SPEC R4) is the retrofit trigger for the next unit touching this feature;
  the box-contention lesson for canonical gate runs lives in SPEC G6.
