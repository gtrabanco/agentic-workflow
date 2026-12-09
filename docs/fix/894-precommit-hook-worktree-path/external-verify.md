# EXTERNAL VERIFY — fix/894-precommit-hook-worktree-path (2026-12-09)

Full verdict (no prior `EXTERNAL VERIFY` receipt exists for this unit; PR
[#898](https://github.com/gtrabanco/agentic-workflow/pull/898) head matches this
branch). Read-only run: no commit, no push, no branch, no forge mutation, no
source edit; base-side proofs ran in `mktemp -d` scratch worktrees (detached at
`3370b7650`, removed after). This receipt is the only file written, left
uncommitted by the run's hard limits.

```text
EXTERNAL VERIFY — base: 3370b7650 · head: 94468a021
Blockers: 4
  B1 · docs/fix/894-precommit-hook-worktree-path/SPEC.md:337 (O8 row, status `planned`)
    reproducer: `bun scripts/local-gate.mjs` → exit 1, `local-gate: FAILED at root-suite`
      (steps 1–9 and 11–17 green; root-suite red on `scripts/corpus-delta-check.test.mjs`,
      fail-fast killed 3 in-flight suites, steps 18–22 never dispatched)
    base-vs-head: the red itself is base-identical — corpus-delta-check head 30 pass/1 fail
      (30028 ms, `check: the real tree passes at HEAD…`) vs base 3370b7650 30 pass/1 fail
      (30119 ms, same case); setup-env head 83/2 vs base 83/2 (same two 5 s cases).
      Not change-caused — but O8's obligation row is still `planned` with no `verified`
      and no evidenced `n/a`, so the obligations ledger does not close (D5 leaves it open).
    smallest action (→ /aw-local-apply): owner decision per D5 — amend O8's validator to
      the recorded base-vs-head differential or flip the row `n/a` with that evidence, then re-run the cell.
  B2 · docs/fix/894-precommit-hook-worktree-path/SPEC.md:133 (AC6) and :336 (O7 row, `verified`)
    reproducer: `rg -c 'git rev-parse --git-common-dir' "$(git rev-parse --git-path hooks)/pre-commit"`
      → exit 1, no output (the installed body reads `common="$(git -C "$top" rev-parse --git-common-dir)"`);
      AC6's literal `<(...)` spelling → rg exit 2, `IO error … Not a directory`.
      O7's stated outcome "matches 1" does not reproduce.
    base-vs-head: the claim is new in this change (base has no AC6/O7); the substance holds
      (the live hook is byte-equal to the annex heredoc), so only the validator cell is wrong.
    smallest action (→ /aw-local-apply): correct both cells to `rev-parse --git-common-dir`
      (the form ## Log E6 recorded) and `"$(…)"` instead of `<(...)`; text-only, then re-run.
  B3 · template/.agentic-workflow/hooks/git-identity-check.sh:16 and :18 (surviving retired forms)
    reproducer: `rg --hidden -n 'git-identity-check\.sh \|\| exit 1' docs template skills`
      → hits line 18 (the SPEC's Retirements command without `--hidden` answers "no match"
      only because ripgrep skips dot-directories); line 16 still teaches
      `ln -s ../../.agentic-workflow/hooks/git-identity-check.sh .git/hooks/pre-commit`,
      which cannot install in a linked worktree (`.git` is a file there) — the #894 class.
    base-vs-head: the comment existed at base and then agreed with the annex; this change
      retired the chain line and asserts (SPEC.md Retirements, "No other surface names them")
      a consumer count of 0 that is false at head — the change made the sibling a lie.
    smallest action (→ /aw-local-apply): rewrite the shim header's Install block to cite the
      annex §"Install the pre-commit hook" (or carry the common-dir body), and run the
      Retirements greps with `--hidden`.
  B4 · docs/fix/880-fold-path-guard/SPEC.md:294-298 (known pre-existing issue 1) and :375 (PE-012, freshness `current`)
    reproducer: `rg -n 'every commit in a worktree fails' docs/fix/880-fold-path-guard/SPEC.md`
      → present-tense claim that the installed pre-commit hook is root-relative and every
      worktree commit dies with `No such file or directory` before the gate runs.
    base-vs-head: true at base, false at head — the live hook is the fixed body and a linked
      worktree commit runs the guard (fixture probe: leaked identity refused with the guard's
      own verdict, approved identity commits), so this surviving mention asserts the old truth.
    smallest action (→ /aw-local-apply): append a dated "repaired by #894" note (or mark
      PE-012 superseded); one line, no other edit.
Advisories: 3
  A1 · scripts/corpus-delta-check.test.mjs:604 — `check: the real tree passes at HEAD…`
    times out at its own 30 s bound; base-identical (see B1 evidence), pre-existing and
    already recorded in the unit's known issues; not change-caused.
  A2 · scripts/identity-hook-parity.test.mjs:135 — `a JSONC profile reads the same in both
    carriers` exceeded its 5 s per-test bound (5099/5056 ms) twice while this run executed
    it concurrently with another suite; green standalone at head (15 pass, 34.4 s) and at
    base 3370b7650 (15 pass, 33.7 s). Load-sensitive; the suite and the shim are untouched
    by the diff — measurement artifact, not a defect.
  A3 · gate coverage gap — because root-suite is red (A1/B1), fail-fast left steps 18–22 and
    root-suite's dependents (crate-suite-bun/node, schema-node-compat, pi-node-compat,
    pi-compat-guard) unexecuted in this run, exactly as G1 recorded. Disclosed, not hidden;
    the change touches no package code and the package suite that matters
    (`packages/agentic-workflow/test/git-identity.hook.test.mjs`, 27 pass) ran green.
Sibling sweep: 2 hits, both counted as blockers — template/.agentic-workflow/hooks/
  git-identity-check.sh:16,18 (B3) and docs/fix/880-fold-path-guard/SPEC.md:294-298,375 (B4).
  All other retired-form greps clean (hidden-aware): `exec bash "$root/.agentic-workflow…"`
  and `cat > … .git/hooks/pre-commit` answer no match outside this unit's own quotes.
Completeness: S1–S6 resolved — each carries a task with `(Implements: S#)` whose validator
  re-runs green here (P1 `unit-doc … validate` → ok; P3 `bun test
  scripts/identity-hook-install.test.mjs` → 5 pass/exit 0, bun and node; P2's red-first
  recorded at E2 and re-proved by the base differential below). P4's validator (the full
  gate) is red — that is blocker B1/O8, not a dropped S#. S5 ordering holds: #813 is OPEN.
Spot check: `bun test scripts/identity-hook-install.test.mjs` → match (E3 reported exit 0 ·
  5 pass; observed exit 0 · 5 pass; `node --test` leg 5 pass · exit 0)
Verdict: NEEDS-DECISION (B1/O8, B2/O7+AC6, B3 shim sibling, B4 unit-880 sibling)
```

## Independent probes run (not the change's own suite)

| probe | result |
|---|---|
| head body in a fixture: main checkout holds the store, linked worktree commits without `--no-verify`, **leaked** identity | exit 1, refused with `agentic-workflow git identity: the resolved author is not the approved identity` — the guard judged, no missing-file death (S2/S3) |
| same fixture, **approved** identity | exit 0, commit created (S2/S3) |
| head body, fixture with **no guard anywhere** | exit 1, stderr names `.agentic-workflow/hooks/git-identity-check.sh` (S4) |
| **base** body (`3370b7650` annex heredoc), same worktree fixture, approved identity | exit 1, `.git/hooks/pre-commit: line 3: .agentic-workflow/hooks/git-identity-check.sh: No such file or directory` — the issue reproduces at base; base main-checkout commit passes (defect is worktree-scoped) |
| live hook in this worktree, run directly | exit 0 — the installed gate runs and approves (S6); `diff` of the annex heredoc vs `$(git rev-parse --git-path hooks)/pre-commit` is empty |
| `ls .agentic-workflow/hooks/` in this worktree | `No such file or directory` (S3 step 2) |
| carrier parity, own extraction | owner annex heredoc byte-equal to the scaffold mirror's; store README carries no body copy |
| base differential, `setup-env` and `corpus-delta-check` standalone | identical reds at base and head (see A1/B1) — pre-existing |

Gate run recorded here: `bun scripts/local-gate.mjs` (the literal O8/P4 validator,
fail-fast) · 23 steps · 161 s to the red · `machine-ledger-commit` prelude clean ·
`secret-scan`, `temp-hygiene`, `tmp-gc`, `worktree-guard`, `rigidity-review`,
`dependency-pin-gate`, `schema-build`, `root-suite` (everything dispatched), plus
`docs-generated-projection`, `unit-lineage`, `skill-context-budgets`,
`journal-carrier-check`, `log-immutability`, `identity-resolved`,
`dependency-advisories` all exit 0; `root-suite` exit 1 on A1 only, first red.

Disclosures: origin/main advanced to `06abe7097` during the run (2 commits — a
runner.exports test edit and a journal fragment, neither touching this change's
surfaces); the base bound above is the merge-base `3370b7650`. No mutating path
introduced by this change exists to guard (the change adds docs, one suite and
retires prose); every fixture commit above ran in `mktemp -d` scratch, and the
gate's own `tmp-gc` step is the repository's declared sweeper.

Route: `/aw-local-apply` — one correction batch (B1–B4) → one blockers-only
recheck → a second only if the same blocker persists → `Needs your decision`.
