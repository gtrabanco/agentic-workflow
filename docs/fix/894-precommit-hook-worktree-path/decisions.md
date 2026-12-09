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
