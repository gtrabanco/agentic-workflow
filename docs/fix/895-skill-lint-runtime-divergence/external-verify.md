# External verify — fix/895-skill-lint-runtime-divergence

- **Date:** 2026-12-09 (UTC)
- **Base:** `3370b765064e3713eb8569b895ba2e86a45ca6a5` (merge-base with `origin/main` `4bd469e39`; `origin/main` is 3 commits ahead, all corpus-suite changes this branch does not carry)
- **Head:** `ee37c34e1ab2ed20b06f59e1593c8de01040da98` — the head moved during the run: it was `9b00cc84c` (the PR's head) when binding started, and a concurrent session committed the journal fragment `ee37c34e1` at 02:23:46Z. Only `.agentic-workflow/journal/` bytes changed between the two; every result below was re-taken at `ee37c34e1`.
- **Scope:** full verdict — no earlier `EXTERNAL VERIFY` block or review verdict exists for this unit (the unit dir carried `SPEC.md` only).
- **Discipline:** read-only. No commit, no push, no branch, no forge write, no edit to the change. Every base-side proof ran in `mktemp -d` scratch (`/tmp/ev895-br3UV7`, `git archive 3370b7650`), removed after. No command introduced by this change was executed against the live tree outside the declared, read-only routes; the only file this run wrote is this receipt.

```text
EXTERNAL VERIFY — base: 3370b765064e3713eb8569b895ba2e86a45ca6a5 · head: ee37c34e1ab2ed20b06f59e1593c8de01040da98
Blockers: 2 —
  (1) docs/fix/880-fold-path-guard/SPEC.md:308-317 · reproducer: the bullet states, in the present tense of a standing known-issues list, that "`scripts/skill-lint.test.mjs`'s sweep case diverges by runtime … **affects** only the remote gate … Recorded for the owner, not repaired here"; at head `node --test scripts/skill-lint.test.mjs` → 27 pass / 0 fail (7 runs) and `bun test scripts/skill-lint.test.mjs` → 27 pass / 0 fail, so the divergence is repaired and the remote node leg is green (G7) · base-vs-head: at base 3370b7650 the same command answers 24 pass / 1 fail under node in 4 of 5 runs (the 5th completes — the truncation is nondeterministic, PE-002) against 25 pass / 0 fail under bun, so the bullet was true at base and only this change falsified it; stability: the reproducer is quiet on any change that does not repair skill-lint · smallest action: annotate the bullet with a dated "superseded by fix #895 (PR #900)" pointer — text only, no code.
  (2) docs/fix/895-skill-lint-runtime-divergence/SPEC.md:269-277 (and its repeat in `## Next` at :466) · reproducer: the known-issue diagnoses the corpus red as commits "outside the fetched history … fails to resolve one", repaired by `git fetch --unshallow`; the opposite is observed — `bun scripts/corpus-delta-check.mjs --check` sweeps all 70 commits of the carrier range and prints `verdict: PASS` in 61 s, the failing sha varies between runs (3acb7c446, then 09f1b0d1), both sha's `git archive … | tar -x` succeed standalone in 1.2 s (status 0), and what actually fails is the case's own `timeout: 30000` against a ~61 s sweep under this box's load (`30 pass / 1 fail`, children killed mid-sweep → `status null`) · base-vs-head: the corpus suite, the carrier and the range are untouched by this diff (the 7-path name list) and the same red was observed at base (E13), so the red is base-identical — the blocker is the new diagnosis and the owner action it prescribes, which cannot fix it · smallest action: reword the bullet to the measured cause (sweep cost vs the 30 s per-test bound; the carrier README's own remedy is a base re-freeze or a re-measured bound) and drop `git fetch --unshallow` from `## Next` — text only.
Advisories: 3 —
  (A1) docs/fix/895-skill-lint-runtime-divergence/SPEC.md:157 · declared `rg -c 'process\.exit\(' scripts/skill-lint.mjs` → 0 after this unit (it was 3); observed 1 — the match is the new header sentence at scripts/skill-lint.mjs:37 that names the mechanism. Why advisory: the substantive claim (no call site survives) holds, base's 3 is correct, and no gate, obligation or AC reads the count. Change-caused, not pre-existing.
  (A2) docs/fix/895-skill-lint-runtime-divergence/SPEC.md:117, 124, 162, 215, 242, 448 · the "105 call sites" census does not reproduce: the SPEC's own declared pattern `rg -c 'process\.exit\(' scripts/*.mjs packages/agentic-workflow/src/**/*.mjs` yields 182 at head (184 at base), `scripts/` alone yields 104 (106 at base), and no pattern tried yields 105 — the figure looks like a mid-edit snapshot of `scripts/` alone. Why advisory: D2's decision (do not sweep) holds and the class is if anything larger than stated, no obligation binds the number (O11's validator only matches the SPEC's own text), and the correction is a text re-measure.
  (A3) docs/fix/895-skill-lint-runtime-divergence/SPEC.md:434 (E11) · "`runner red-first` exit 0 · `43 pair(s) · 0 finding(s)`" does not reproduce: `red-first` is not a runner service (the crate's `help` lists none; `agentic-workflow.mjs red-first` → `EDIT REFUSAL — Unknown service: red-first`, exit 2). Why advisory: the reported numbers reproduce on the real route — `bun scripts/red-first.mjs` → `43 pair(s) · 28 after the cutoff · 0 finding(s) · verdict: PASS` — the other five citations in E11 re-ran green here, and no obligation's required evidence is E11's red-first clause.
Sibling sweep: one live survivor — docs/fix/880-fold-path-guard/SPEC.md:308-317 (blocker 1). Not findings: docs/fix/880-fold-path-guard/SPEC.md:463 (G5) and docs/LOGS.md are dated, sha-bound frozen receipts; scripts/skill-lint.mjs:41 and scripts/skill-lint.test.mjs:374 are past-tense and accurate; docs/ROADMAP.md row 895 and skills/skill-lint/SKILL.md:113 ("same argv, same block") are now true; the GATE_INVENTORY authoring-lint row still names an existing case; the S1–S7/L1 quotes inside the unit doc are verbatim issue text; .github/workflows/root-suite.yml carries no skill-lint claim.
Completeness: S1–S7 resolved — P1 carries `(Implements: S1…S7)`, P3 → S1/S2/S7, P4 → S2/S7, P2 → S1/S3, P5 → S4/S5/S6; validators re-run green here: P1 `phase-lint` → `verdict PASS` (five phases `PASS (6/6)`), P3 → both runtimes 27 pass / 0 fail, P4 → `skill-context` `PASS context budgets: 35 skills`, P5's readers → `scaffold-contract` `SCAFFOLD OK`, `unit-lineage` `LINEAGE OK · obligations declared (11)`, `red-first` 43 pairs / 0 findings PASS, `roadmap-settle` `PASS · violations: 0`, `docs-generate --check` `PASS · 0 stale` (P2's validator is the historical red, observed red on the base CLI and green on this one — AC4/O8). Obligations: O1–O9 and O11 `verified` with validators that re-ran green here (suites both runtimes; independent probes for the byte-equal blocks, the 0/1/2 exit contract, the early-close consumer and the complete `--json`; the 7-path name list with no `skills/`, `packages/` or `.github/` path; the three SL-09 cases; the 1-removed-line test diff; O11's `rg` → 6 matches with the slice named in PR #900's body); O10 = evidenced `n/a` (D3) and its evidence re-reproduced: `bun scripts/local-gate.mjs --jobs 4` → `local-gate: FAILED at root-suite` on the base-identical `corpus-delta-check` red (30 pass / 1 fail), every other reachable step exit 0, matching G4. Open ids: none.
Spot check: `bun test scripts/skill-lint.test.mjs` → 27 pass / 0 fail, exit 0 → match (E6). Cross-checks: `node --test scripts/skill-lint.test.mjs` → 27 pass / 0 fail → match; `phase-lint docs/fix/895-skill-lint-runtime-divergence/SPEC.md` → `verdict PASS`, five `PASS (6/6)` → match (E11). One other reported command does not match — E11's `runner red-first` (advisory A3) — disclosed rather than folded into the spot check.
Verdict: NEEDS-DECISION (2 open blockers)
```

Corrections belong to `/aw-local-apply`: one batch over the two blockers, then a blockers-only recheck; a second batch only if the same blocker persists.

---

## Addendum — 2026-12-09, correction batch (`/aw-local-apply`, S1/S2)

One batch over this receipt's five findings — triaged, all five fixed, with two
collateral breakages the batch found on itself and repaired in the same loop:

- **Blocker 1 folded** — `docs/fix/880-fold-path-guard/SPEC.md:308-317` now
  carries a dated `superseded by fix #895 (PR #900)` amendment naming the
  observed `27 pass / 0 fail` on both runtimes; 880's dated `## Log` G5 receipt
  untouched (`rg -n 'superseded by fix #895' …` → 1).
- **Blocker 2 folded** — the corpus known-issue and `## Next` now state the
  measured cause (the case's `timeout: 30000` against a sweep measured at 21 s
  and 61 s on this box; `--check` sweeps the whole range and passes; the failing
  sha varies run to run) and `git fetch --unshallow` is withdrawn in favour of
  the carrier README's base re-freeze or a re-measured allowlist bound.
- **A1 folded** — Retirements now records `rg -c 'process\.exit\(' … → 1` (the
  P4 header sentence) beside the call-site-only `→ exit 1`, with the earlier
  `→ 0` amended.
- **A2 folded** — the census is re-measured at `188` lines at this head / `189`
  at the branch base under the shell-independent
  `rg -c 'process\.exit\(' scripts packages/agentic-workflow/src -g '*.mjs'`
  (the old shell-glob pattern read `182`/`184`; `105` never reproduced);
  `D2`'s frozen line and the session fragment keep their `105` and are
  superseded by `F4`/`D5`.
- **A3 folded** — E11's `runner red-first` clause is superseded: the service
  refuses (`EDIT REFUSAL`, exit 2) and its numbers reproduce on
  `bun scripts/red-first.mjs` → `43 pair(s) · 0 finding(s) · verdict: PASS`.
- **Collateral 1 (self-found, fixed)** — the batch's first `R1` Log line moved
  the findings corpus's `reviewMarks` 228 → 229 and
  `bun scripts/corpus-delta-check.mjs --check` answered
  `CORPUS DELTA REJECTION … a corpus change with no declared delta`; the line
  was re-recorded as `E15` (this unit runs no review cycle), the corpus is back
  to `228`, and no delta file was written for a line this unit does not need.
- **Collateral 2 (self-found, fixed)** — the first draft of the corpus amendment
  claimed the case "cannot pass in this checkout"; it then ran `31 pass / 0 fail`
  twice, so the text now states the load-dependent bound instead (21 s vs 61 s
  measured on the same day).

**Re-runs (blockers-only recheck, foreground):** O11's new validator `6 ≥ 4`
matches + hand-off `1` → row `verified` (E16) · `phase-lint` → `verdict PASS`,
fingerprint unchanged `76bb2162…` · `scaffold-contract` → `ACCEPTANCE MATCH`
(ac-hash holds) · `unit-lineage` → `LINEAGE OK · 11` · `skill-context` and
`--documents` → `PASS` · `roadmap-settle` → `PASS · 0 violations` ·
`docs-generate --check` → `PASS · 0 stale` · `promise-coherence` → `PASS · 52
checked` · `red-first` → `43 pairs · 0 findings` · `findings-corpus` → `17/0` ·
skill-lint suites → `27/0` on both runtimes · `test-impact --base ee37c34e1` →
`empty` (prose only) · `bun scripts/corpus-delta-check.mjs --check` → `PASS` ·
`bun scripts/local-gate.mjs --jobs 4` → `FAILED at root-suite` with the single
base-identical corpus red (standalone `31/0` twice, in-pool `30/1` at its 30 s
bound) — the same red O10 records as `n/a`.

The verdict block above stands until the owner's blockers-only recheck.

---

## Addendum — 2026-12-09, scope extension after the external verdict

The verdict above is untouched. The owner ordered the triage of this receipt's
findings and then ordered that whatever deserves repair lands **in this PR**, not
in a separate worktree or branch (S8, S9). Of the nine findings, two were
repaired here and seven were not:

| finding | disposition |
|---|---|
| `ceremony roadmap check --slug` answers `row-missing` for every `## Fixes` row (A-side, found in this run's spot check) | **repaired** (P6): the check read a row's second cell; the key is the first, read through `issueKeyInCell` — the fixes writer's own locator |
| the `process.exit(`-after-write class (D2) | **repaired at the seam** (P7): the bin writes stdout synchronously before any exit, so the crate's three shared emitters and the twenty-five modules that write their own report all deliver a whole answer. The `scripts/` half (104 lines in 45 files, 10 suites) stays recorded in Known pre-existing issues |
| the corpus case's load-dependent bound | not repaired — issue #882 owns it |
| the pre-commit hook's relative path (#894) | not repaired — issue #894 owns it |
| `EXP-6` with no `rg` on the remote runner | not repaired — issue #885 owns it |
| suite bounds under load / the allowlist | not repaired — issue #840 owns it |
| `gh pr edit` refuses on the Projects-classic deprecation | wontfix — a forge CLI defect, not this repository's |
| the append-only frozen lines | wontfix by design — `log-immutability` is green *because* they stay |
| `--supersedes` cannot correct a `local`-slugged fragment | **not repaired on purpose**: it is a contract decision (forbid the write, or let a correction name it), explained to the owner and recorded in the unit doc's `## Future`. Its blast radius measured here: 10 of 56 fragments on this tree |

Evidence for the two repairs is the unit doc's E17 (both red runs, one per new
case, each committed before its implementation) and E18 (both green runs on both
runtimes, the live `check --slug` answer, the piped byte count equal to the file
capture, and the crate suite at `101` suites / exit 0).

## Addendum 2 — 2026-12-09, the `--supersedes` decision (S10)

The owner answered **B**: a correction may name a fragment written under the
shared `local` slug. That finding was the one left open in the addendum above,
and it is now repaired in this PR too (P8):

| before | after |
|---|---|
| `--supersedes` refused a `local` fragment twice over — the explicit-`--session` rule and the conversation rule — while unflagged writes under that slug were accepted, so a stale shared entry had no door and appended to `docs/LOGS.md` as current text forever | a correction (still a conversation's act; the shared slug never corrects anything) may name a shared entry, scoped to its own branch and kind; the aggregator consumes the superseded fragment instead of appending it, and the carrier lint accepts the link instead of calling it dangling |

The proof is not a synthetic fixture: this session's own stale shared entry
(`20261209T034508Z-…-narrative-local.md`, whose "105 call sites" and "No push"
lines were both false) was refused twice earlier today and accepted on the first
attempt after P8 — it now carries a correction that supersedes it. Two design
points were measured, not assumed: the shared chain is per branch (a concurrent
unit's newer entry blocked the first attempt) and its key is the filename's slug
(`fix/895-…` never equals `fix-895-…`). Evidence: the unit doc's E19 and D7.
