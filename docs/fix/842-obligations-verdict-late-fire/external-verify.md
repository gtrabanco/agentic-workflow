# External verify — 2026-12-06

Full verdict, once: no prior `EXTERNAL VERIFY` block existed in this unit dir
(`rg` over the unit: 0 hits), so this is the full verdict. The verification ran
read-only in its owning session — no commit, no push, no branch, no forge
mutation; every scratch proof ran under a `mktemp` clone or directory, and the
gate ran against the live tree writing nothing beyond its own machine ledger.

EXTERNAL VERIFY — base: 360e897cc3c74578576dddf7eb9d0ffcfb8b2846 · head: d2470dac89fc5383d23f436cc3f75ad943cf7b38
Blockers: 2 — (1) **the guard enumeration trails `GUARD_NAMES`** —
  `packages/agentic-workflow-schema/src/config.ts:591`'s section description
  still enumerates `(gitIdentity, toolChoice, receipt)` while this change added
  `planLedger` to the published set; the string renders live in `config init`
  output (reproducer: `config init` in a scratch dir → the guard comment line
  omits `planLedger`), and two sibling surfaces carried the same stale fact —
  `docs/workflow/CONFIG.md`'s complete-example guard block listed 3 of 4
  published options, and the repo's own tracked `.pi/agentic-workflow.jsonc`
  carried the superseded 3-guard schema comment. Change-caused: the base
  enumeration was accurate for the three guards it named. Why blocker: a shipped
  command prints a false fact about a published vocabulary, with a one-command
  reproducer at the head.
  (2) **O17's evidence parenthetical misdescribes its own receipt** —
  `planning-obligations.md`'s O17 row says the G2 gate run's "only red is the
  pre-existing crate pair", but G2 (recorded verbatim in the unit's `## Log`,
  same commit `aa8bf9e40`) records **two** reds: `worktree-guard` and
  `crate-suite-bun`; `D10` repeats the one-red claim in `decisions.md`. Reproducer
  at the head: read the two lines side by side. Why blocker: the obligations
  ledger is the merge-gate contract and its evidence cell must describe the
  receipt it cites — an evidence cell that lies about its own run undermines
  every other row.
Advisories: 3 — (1) `docs/features/757-flow-bootstrap-from-issue/SPEC.md:226` and
  its `planning-obligations.md:5` carry present-tense claims ("the relay reader
  *consumes* only the separate-file shape") that were **true at the base** and
  are **false at the head** (the reader now accepts both homes) — change-caused
  sibling prose; its `decisions.md:79` row is append-only and dated, so it stands
  as history. Smallest action: past-tense the two narrative claims → /aw-local-apply.
  (2) `unit-lineage --unit X --branch` silently prefers `--branch` and discards
  the explicit `--unit` with empty stderr (base: `--branch` was unknown and
  `--unit` won; head: branch wins) — change-caused, though no declared
  invocation passes both (the gate passes `--branch` alone, `audit-pr` passes
  `--unit` alone) and the usage line declares the pair as an xor. Smallest
  action: usage refusal (exit 2) on both → /aw-local-apply.
  (3) `## Known pre-existing issues`' crate and pi rows do not disclose that the
  reds are **environment-contingent** — re-observed in the verifying session:
  `doc.hybrid.test.mjs` full env → 25 pass · 6 fail, env-stripped → 31 pass ·
  0 fail; pi suite full → 1227 pass · 6 fail, stripped → 1233 pass · 0 fail.
  Smallest action: one precision clause per row → /aw-local-apply.
Sibling sweep: clean but for the three advisories — the enumeration sweep
  (`rg` with `--hidden --no-ignore`, excluding history) found exactly the two
  live occurrences in blocker 1 plus `CONFIG.md`'s example value block;
  `LOGS.md`, `docs/fix/626-…`, `docs/features/610-…` carry the enumeration as
  dated history (left), and `git-identity.d.mts`'s `guardDisposition` name union
  is helper-scoped (its only carriers are the receipt and tool-choice guards —
  planLedger's carrier does not call it), not a vocabulary list; the
  `guard-reference@1` table, `config.schema.json` and `GUARD_NAMES` already
  carried `planLedger` (O13/O15); `MIGRATION.md` and `RETENTION.md` frame the
  relay change as old-pin degradation, correct as written; `docs/features/757`
  carries three relay-shape mentions — two fixed, the append-only one left. The
  sweep's own limit, disclosed: it reads prose and code, not git-history
  interactions — the loop's root-suite recheck below surfaced F6, which no
  grep could find.
Completeness: S1–S8 resolve to P1–P7 with `(Implements: S#)` (S1→P6,P7 ·
  S2→P3 · S3→P4 · S4→P5 · S5→P1,P2 · S6→P1 · S7→P3,P4 · S8→P5) and their
  validators re-ran green in the verifying session (lane-era-lineage 41/0,
  relay-packet 18/0 + 47/0, obligations-invocation 8/0, local-gate.test 67/0,
  prose-gate-inventory PASS, schema 983/0, plan-ledger-guard 10/0,
  config-guards-doc 5/0, root suite 153 PASS / 0 FAIL). Obligations O1–O17: all
  `verified` there, no planned/blank/deferred row. The correction batch below
  re-ran every touched row's validator in the foreground (Log E19/E20): all
  green except O17's root suite (E22) — see the addendum; O17 is named open.
Spot check: `bun packages/agentic-workflow/bin/agentic-workflow.mjs
  prose-gate-inventory` → the reported row matched the observed one byte-for-byte
  (`unit-lineage — script · scripts/obligations-invocation.test.mjs:31 ·
  priority 9 · script`, `verdict: PASS`), re-run green in the batch (E20).
Verdict: BLOCKED — 2 blockers at the head above; the correction batch recorded
  in the addendum repairs both (Blockers 2 → 0) and folds all three advisories
  (Advisories 3 → 0), and opens one **new** finding (F6) that the batch's own
  loop surfaced and does not absorb — `Needs your decision`, named below. The
  final verdict over the batch is the owner's.

## Addendum — 2026-12-06 — correction batch (owner order)

Owner instruction, verbatim:

> Apply to this repository: triage and fix those that deserve to fix but understand the context before fix and check you haven't broke another different thing, if you have done, start the loop again until you fixed full symbol/related stuff

Resolved as fix-findings against this receipt: five findings triaged, all five
confirmed and folded (**Blockers 2 → 0, Advisories 3 → 0**), one new finding
opened by the loop's own recheck (**F6**, `Needs your decision` — named, never
absorbed), and one further surface defect the loop's extra check caught and
folded (F7). Before anything ran, the branch was fast-forwarded to the owner's
published merge tip `211afd9af` (local had zero unique commits — a sync to the
published state, never an agent integration); every finding was re-confirmed
unchanged at that head first.

- **Blocker 1 folded (F1, `86561a3f5` → `baa98a60f`)** — the enumeration names
  `planLedger` wherever it renders: `config.ts`'s section description (the
  string `config init` prints), `CONFIG.md`'s complete-example guard block, and
  `.pi/agentic-workflow.jsonc`'s comment plus a `planLedger` comment block. The
  `.pi` bytes were spliced from a scratch `config default` run because the full
  re-run would drop the owner-decision comment inside `gitIdentity` (observed
  in the scratch diff — the live tree was never handed to the command). RED
  first (E18: 27 pass · 1 fail), GREEN after (E19: 28/0, `config init` prints
  the four-guard line, `config validate --scope project` → `project: ok`).
- **Blocker 2 folded (F4, this docs commit)** — O17's parenthetical now
  describes what G2 recorded (two pre-existing reds, `worktree-guard` and
  `crate-suite-bun`); D10's single-red claim is reconciled by `D12` (it holds of
  the batch's own gate run `G3`, where `worktree-guard` is green again after
  the 806 worktree's removal).
- **Advisory 1 folded (F2, this docs commit)** — 757's two present-tense claims
  past-tensed to history (`consumes` → `consumed`); the append-only
  `decisions.md` row stands; no suite reads the prose.
- **Advisory 2 folded (F3, `24a895d5c`)** — `unit-lineage` refuses `--unit`
  together with `--branch` (exit 2, `usage: … not both`) before either selector
  resolves. Differential: `--unit 816-doc-index-keyword-only` byte-identical
  base ↔ head (exit 1 both sides); the both-flags input goes base exit 1 (the
  branch silently ignored) → head exit 2 — the asked-for refusal and nothing
  else moved; the single-selector battery stayed 42/0 (E19).
- **Advisory 3 folded (F5, this docs commit)** — the Known-issues crate and pi
  rows now carry the environment matrix (E21), and the `worktree-guard` row
  records the worktree's removal (the step is green again).
- **F7 folded (this docs commit)** — `promise-coherence` over the unit's four
  files refused the Impact narration (`surface-missing`: `bin/agentic-workflow.mjs`
  does not resolve from the repository root); the caller list now carries the
  full paths. Pre-existing in this unit's doc, caught by the loop's extra
  check; the re-run lands as E23 below.
- **Loop recheck (S3/S4)** — every touched obligation row's validator re-ran in
  the foreground (E19/E20: all green), `test-impact --base 211afd9af` →
  `targeted`, 5 suites, all five run green here, and the root suite re-ran
  (E22): **152 PASS · 1 FAIL** — `scripts/red-first.test.mjs`'s live-history
  case, which is F6. `corpus-delta-check` over the batch's range passes
  (findings 1200 · reviewMarks 217, measured = expectation); the F6 row moves
  the corpus by +1, declared as the batch's `persist` delta (the file lands
  with G3 below).
- **New finding F6 — open, `Needs your decision`** — `red-first`'s case rule
  (brought by the owner's merge) judges commit `4d9ce83` — this unit's own P4
  push-gate commit, written 48 minutes *before* the rule existed — because the
  range is reachability-based (`4a147b4..HEAD`) and only `origin/main`-published
  commits are grandfathered (#806's `O16`: branch-side violations stay
  findings). Proven **pre-existing at the merge tip**: a scratch clone at
  `211afd9af` fails identically without this batch's commits (this batch's own
  three commits produce no finding — `bun scripts/red-first.mjs` names only
  `4d9ce83`). IR2 forbids an agent rewriting the published commit. The three
  routes, all owner calls: **(a)** the owner re-cuts `4d9ce83` into a test-only
  + implementation pair (IR2: owner-only, the PR records why the hashes moved);
  **(b)** amend the case rule's grandfathering to match its own documented
  intent ("every earlier case addition is grandfathered" — by timestamp
  `4d9ce83` predates the cutoff by 48 minutes), which is #806's surface plus
  its corpus; **(c)** merge-through disposition — the owner merges PR #851
  knowing the branch CI is red on this one case, after which
  `publishedOnMain` grandfathers `4d9ce83` on main and the case passes there.
  Until one lands, O17 stays `planned` (its validator no longer reproduces
  exit 0 at the head — E22) and this row blocks the merge gate by design.
- **Ledgers** — O1–O16 remain `verified`: every touched validator re-ran green
  in this batch (E19/E20). **O17 flipped `verified` → `planned`** — its named
  validator reproduced exit 1 at this head (E22, F6); the row is named open,
  never deferred (no deferral exists without a SPEC amendment). No
  `in-progress` or blank row exists. The batch's post-freeze edits to two
  `**/*.test.*` files carry their `path-protection-records@1` `justification`
  and `approval` rows in the unit's `decisions.md`, quoting this owner order
  verbatim.
- Scratch (the base clone, the `config init`/`config default` probes, the
  red-first scratch clone) removed with the batch; the live tree carries no side
  effect beyond the committed folds.
