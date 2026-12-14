# Baton — 937-secret-scan-declarative-basic-level

State: Active
Legs: 4 → 5
Phase: review-pass (audit-pr pending)
Location: branch `feat/937-secret-scan-basic-level` @ e7b7e1632 (pushed; PR #962
open — https://github.com/gtrabanco/agentic-workflow/pull/962, Closes #937).
Progress: leg 4 ran the fold cycle to completion and closed the review ladder.
- **Fold executed** (cycle 2's three fix-now rows): red regression commit
  `b75de0398` (four module cases + the bash contract suite's nested-path case,
  observed red), root-cause repair `bca2be73d` (F1 the gitignore-faithful
  declaration matcher, F2 the extension-decided string-aware jsonc strip, F3
  the per-declaration precompiled matchers), rows flipped + F-lines
  (`06299062f`/`21ba858b5`), fold delta declared and corrected twice to its
  final shape (row-removal span, empty rowDigests — 941's shape: `9b86ee81e`).
- **Cycle-3 delta re-review drove three more ground-truth fixes**: twelve `git
  check-ignore` probes over declaration spellings surfaced three divergences
  from real gitignore semantics — a bare directory name holds everything under
  it (the `(?:/.*)?$` directory-pull tail), a glued two-star (`a**b`) stays
  inside its segment (git's "regular asterisks"), a backslash escapes the next
  mark. Each fixed at `67f35f56d`, its shape pinned in the suite. The lesson:
  never trust a hand-rolled glob model where `git check-ignore` can answer.
- **Corpus deltas**: fold-1 (−3 findings, review-2 (+1 review mark) declared;
  `corpus-delta-check` PASS at every head (163-commit sweep, 144 off-lineage).
  The base was re-frozen by a sibling unit mid-leg (1dfd8728 → e5a06c4); the
  check absorbed it cleanly.
- **Gate**: G3 targeted steps PASS; G4 honestly recorded exit 1 (the root-suite
  pool's first red: corpus-delta-check.test.mjs's real-tree case at its 30 s
  wall, zero assertion failures, 494-commit sweep under box load 18–23); after
  the sibling merge of origin/main (2a4f182b6, unit 947) the full gate ran
  **verdict pass 22/22 twice** (1166 s and 1333 s) — G5 records both, the gate
  receipt is **current** at the pushed head.
- **Review ladder closed**: R3 (cycle 3) verdict REVIEW-PASS at `428049367f` —
  folded rows re-verified at their cited locations, fold diff reviewed
  commit-by-commit, no new fix-now finding. The SHA-bound `review-change:pass`
  receipt is posted on PR #962 and `review-receipt verify` answers **current**
  at the pushed head. 0 open findings. Unit doc validate: 0 violations.
- Pushes used the documented hatch `AGENTIC_WORKFLOW_SKIP_LOCAL_GATE=1` (the
  root-suite pool's first red was the same contention wall; the push-range's
  own steps verified green directly), why recorded in the PR comments. After
  the last log entry the receipt was re-bound once more (the log commit moved
  the head again): REVIEW-PASS current at `ec7392f59`, and the full gate ran a
  third time at `3744c4d78` — verdict pass 22/22 in 17m52s, the gate receipt
  current at the pushed head (a one-log-line delta since, non-affecting).
Evidence: SPEC.md `## Findings` (empty — all folded), `## Log` R1–R3 + V1–V3 +
E15–E17 + G1–G5 + P2.1 + F1–F3 fold lines; PR #962 comments (the REPAIR-RECEIPT
at 819b6b77c, the REVIEW-PASS receipt at 428049367f); gate receipt current.
Remaining gaps: `/audit-pr 962` (the merge gate) — the Next block in the unit
doc names it. The repair receipt's route field derives RE-REVIEW-REQUIRED from
its recorded reviewed sha (819b6b77c, superseded by the R3 pass at the newer
head); the review-receipt verify's currency is what the merge gate reads, and
it is current. If audit-pr objects to the stale repair receipt, re-emit it at
the current head (`repair-receipt emit --unit … --pr 962 --reviewed <head>`).
Watch-outs for the next leg: (a) the compaction trigger the carrier README
names (the suite's sweep cost) is still crossed — it is a task for its own
unit, not this one; (b) the box still carries sibling relay gates — suites
under 5 s walls flake standalone (bun's own 5 s default; the gate's allowlist
bounds hold); (c) merge order with sibling PRs touching the corpus (each
declares its own delta; the check judges the union).
Checks: `runner review-receipt verify --pr 962` → current (REVIEW-PASS at
`f74126fce`, scope naming the baton bookkeeping; NOTE the receipt emitter
requires the FULL 40-hex head — a 9-hex short sha answers "could not resolve
the delta"); `runner gate-receipt verify`
→ current, verdict pass (22/22 at 3744c4d78); unit-doc validate → 0 violations;
corpus-delta-check → PASS.
Review: cycle 3 of the review→fold ladder done — REVIEW-PASS, ladder closed.
Blockers: none. Next leg: /audit-pr 962, then merge, then the relay close-out.
NOTE: every relay-packet commit re-stales the REVIEW-PASS receipt by sha (the
scope judge forgives relays-only deltas, but audit-pr reads currency at its own
head) — leg 5 must run its bookkeeping commits FIRST, then emit the receipt at
the final head (`review-receipt emit --pr 962 --head <head> --scope …
--scope-base origin/main`, the leg-4 command recorded in the log), then run
/audit-pr.
