# fix/894-precommit-hook-worktree-path — decisions

```text
path-protection-records@1
kind | paths | phase | date | authority | justification
justification | scripts/identity-hook-install.test.mjs | P2 | 2026-12-09 | execute-phase | The unit's Red-first corpus is this suite: the issue's own reproduction (store in the main checkout only, a linked `git worktree add`, a commit without `--no-verify`), the body's store resolution, the carriers' parity and the fail-closed refusal. Its case set grows here once, before the fix body exists, and the assertion it corrects is its own README-parity check (a store README that carries a second copy of the body) after that README was reduced to a pointer — a new contract, never a weakened one.
```

## D1 — the store root is git's common directory, never `--show-toplevel` alone

A git hook runs in the checkout that made the commit; the store it execs belongs
to the checkout that installed it. In a linked worktree those are two different
trees, so the body resolves `git rev-parse --git-common-dir` (anchored at
`--show-toplevel` because the main checkout answers the relative `.git`) and
falls back to the worktree root for a project that tracks its store. The
retired form — `root="$(git rev-parse --show-toplevel)"` + a root-relative exec
— is deleted, not kept beside the new one (`IR6`).

Recorded scope: `cross-unit` in intent, but promoted nowhere new — the annex
[`docs/workflow/GIT_IDENTITY_HARDENING.md`](../../workflow/GIT_IDENTITY_HARDENING.md)
§"Install the pre-commit hook" already owns the hook body, and this decision is
the body's own rule, stated there.

## D2 — one body, one owner, parity-pinned carriers

The body lives in `docs/workflow/GIT_IDENTITY_HARDENING.md` (the owner) and is
mirrored byte-for-byte in its scaffold twin. The store README cites the annex
instead of carrying a third copy, and `scripts/identity-hook-install.test.mjs`
asserts the owner/carrier equality, so no carrier can drift back to the
root-relative form: the alternative — three prose copies — is the #353 class of
defect this repository keeps repairing.

## D3 — the fix installs nothing

No `runner` subcommand, no installer flag: installation stays the documented
`cat > "$(git rev-parse --git-path hooks)/…"` flow, and
`scripts/local-gate.mjs --install-hook` keeps writing only `pre-push`. Adding a
writer would extend the surface this issue does not ask for, and the parity suite
already refuses a fourth copy of the body (a writer joins the parity set or is
refused).

## D4 — the live installed hook is repaired after the scratch run

`.git/hooks/pre-commit` in the main checkout is gitignored local state, not a
tracked surface. It is rewritten to the fixed body **only after** the suite
passes against the extracted body in a throwaway fixture, and the unit's own
commit in this worktree is the end-to-end receipt (the hook judges it). Had the
live run failed, the file would have been restored from its captured bytes and
the failure reported — a live-tree side effect is disclosed, never hidden.

The body it replaced, kept verbatim here because the file is local state and a
future reader may want the exact previous text:

```sh
#!/usr/bin/env bash
# Git identity gate (pre-commit) — installed additively by init-workspace
# (upgrade mode, 2026-11-25) after explicit consent. The approved identity and
# its scope live in .pi/agentic-workflow.jsonc § gitIdentity; the annex:
# docs/workflow/GIT_IDENTITY_HARDENING.md.
set -u
root="$(git rev-parse --show-toplevel)" || exit 1
export AGENTIC_WORKFLOW_BIN="${AGENTIC_WORKFLOW_BIN:-$root/packages/agentic-workflow/bin/agentic-workflow.mjs}"
exec bash "$root/.agentic-workflow/hooks/git-identity-check.sh"
```

## D5 — O8 stays open: the full gate cannot be green on this base

O8's validator is `bun scripts/local-gate.mjs` exits 0. It exits 1 here, and the
red is outside this unit: two of the four failing suites are red on the untouched
base commit `3370b7650` (reproduced in a throwaway worktree, `## Log` `E8`), and
the other two pass standalone on both trees (`E9`). Narrowing the row's validator
after the freeze — or flipping it `n/a` — would be a self-granted exception on a
gate the owner never waived, so the row stays `planned` and the owner decides:
amend the validator to the differential this unit can prove, or accept the
recorded environment reds. The no-regression invariant the row encodes is
evidenced by `E8` (the red set is identical before and after the change) and by
`O1`–`O7`.

## D6 — the correction batch re-pins the frozen cells under owner authority

Owner instruction 2026-12-09 (`## Log` L2): triage and fix the external-verify
blockers. For B2 the freeze offers two discharges — make the frozen validator
literally true, or an owner SPEC amendment. AC6's command cannot be made
literally true by any change to the shipped body: its `<(...)` spelling expands
to `/dev/fd/63/pre-commit` and `rg` exits 2 (`Not a directory`) before it reads
anything, so the amendment is the only discharge. The batch therefore re-pins
three quoted fragments to the form the shipped body and `## Log` E6 actually
carry — AC2's assertion quote, AC6's command (also `$(...)` instead of `<(...)`)
and O7's validator cell, all to `rev-parse --git-common-dir` — and re-derives
`ac-hash` with `acceptanceState`, the reader `ac-hash` is defined over
(`scaffold-contract authoring` answers `ACCEPTANCE MATCH`).

The hook body, its three carriers and every executable byte are untouched: the
batch is prose and comment only, and the shim's edit is its header comment —
the file O6's invariant calls "untouched" — with both of O6's validators re-run
green (`E10`); the main checkout's gitignored store copy was synced to match
(local state, disclosed like `D4`'s live hook).

B1/O8 is deliberately NOT touched: narrowing O8's validator or flipping it `n/a`
would be a self-granted exception on a gate the owner never waived, so the row
stays `planned` and `D5`'s question goes back to the owner. B3 ships as the shim
header's Install block pointing at the annex instead of carrying the retired
forms; B4 ships as the dated repair note on unit 880's known issue plus
PE-012's freshness `current` → `stale`.

## D7 — O8 waits for #882; the known-issue carrier is the owner's call

Owner decision 2026-12-09, answering `D5`: **option B — wait for
[#882](https://github.com/gtrabanco/agentic-workflow/issues/882), and record it
as a known issue for now.** The `corpus-delta-check` bound is repaired by that
open `fix-now` unit, not by this one, so O8's frozen validator
(`bun scripts/local-gate.mjs` exits 0) stays literally unproven above this unit
and the row stays `planned`. No differential rewording of the frozen cell is
made and no `n/a` is claimed: the owner declined both discharges of `D5`, which
keeps the unit's acceptance honest at the cost of merge readiness until #882
lands.

The record is `## Known pre-existing issues` — the corpus-delta row gains the
dated owner decision and the issue it waits on — so a later reader sees the
deferral where the red already lives instead of inferring it from a `planned`
row. Consequence for the PR: #898 does not reach MERGE-READY on its own; it
does so after #882's unit lands and the gate exits 0, at which point O8 flips
`verified` with that `G` line and nothing else changes.

## D8 — the gate's `--bail` plumbing is repaired inside this unit

Owner instruction 2026-12-09 (`## Log` L3), after the triage asked whether the
finding needed its own unit: it does not — the defect is one wrong token in the
step table, so it lands here. `scripts/local-gate.mjs`'s `root-suite` row baked
`--bail` into its own argv, so the module's documented `--no-bail` stopped only
the *outer* pool while the inner runner still killed the dispatch at its first
red: the one run that exists to report every red reported one red and the
suites it killed beside it (observed three times this session as `E12`'s push
blockade, and as `G1`/`G2`'s "one red per run").

The repair is the flag's ownership, not its value: the table declares that a
step *carries* the gate's fail-fast decision (`bailFlag: true`) and `stepArgv`
appends `--bail` at run time when the gate runs fail-fast. Both step call sites
— the prelude and the pool — pass `options.bail`, so no future step can be
spawned with a decision the caller did not take. Red-first: the case landed
alone in `cedea4f59` and was observed failing before the implementation
(`## Log` E13).

**The O5 amendment is the consequence, and it is owner-authorized.** O5's frozen
validator was `bun test scripts/local-gate.test.mjs` exits 0 AND
`git diff --stat scripts/local-gate.mjs` is empty — a cell that asserted this
unit never touches the sibling file. The instruction makes that premise false,
so the cell is re-pinned to the behaviour it was protecting: the sibling writer
(`--install-hook`, `hooksDir()` through `git rev-parse --git-path hooks`) is
untouched and its two cases stay green. The `git diff` clause is not silently
relaxed: it is replaced by the case-level assertion, and this decision records
why. `## Known pre-existing issues` and the `P4` relevant-file row already named
`scripts/`, so no scope statement moves.
