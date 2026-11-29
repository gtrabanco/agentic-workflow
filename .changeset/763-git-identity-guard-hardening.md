---
"@gtrabanco/agentic-workflow": patch
"@gtrabanco/pi-agentic-workflow": patch
---

fix(guards): make git attribution non-escapable, consent operator-only, and identity verified in the suite

Issue #763 closes three escape vectors in the git identity guard:

- **Attribution is non-escapable.** The emitted `pre-push` hook runs the
  push-range identity check *before* the `AGENTIC_WORKFLOW_SKIP_LOCAL_GATE=1`
  hatch, so the hatch (kept for an environment-broken suite) can no longer make
  a misattributed push publishable. `guard.gitIdentity.mode: deny` now answers
  before the allow-list, so no allow-listed key — and no persisted consent —
  bypasses it (`src/guard/git-identity.mjs` gains `deniesAllWrites`).
- **A consent requires an explicit operator request.** The consent store records
  the `requestedBy` surface of every grant and answers only an `operator`-origin
  write; a grant persisted before this change carries no origin and authorizes
  nothing. A model's bash call declares an `agent` origin, so it can neither
  mint, renew nor consume an approval.
- **The identity is verified in the suite.** `scripts/identity-resolved.mjs`
  asserts that the identity a commit would carry here — read from
  `git config --show-origin --get-all` and the `git var` fallback, required to
  agree — is the project's approved profile, and refuses with the repair block
  otherwise. A project with no approved profile is inert.
