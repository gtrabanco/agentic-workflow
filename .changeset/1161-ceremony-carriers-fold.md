---
"@gtrabanco/agentic-workflow": patch
"@gtrabanco/agentic-workflow-schema": patch
"@gtrabanco/pi-agentic-workflow": patch
---

fix(1161): the ceremony carriers accept the shapes the field reproduces

One umbrella for the five ceremony-carrier defect families the 2026-12-29
cross-project audit reproduced in ≥2 consumer projects each — one fold, one
branch, one PR, one commit per slice (#1150/PR #1160's model):

- **S1 — relay dispatched cursor (rqe.es).** `Legs: N → M · dispatched
  (session <id> · transport <t>)` is written into the baton at dispatch and
  read back dual-shape (the bare `Legs: N → M` form stays valid); a second
  dispatch over a live cursor is a typed `DispatchCursorRefusal` naming the
  holder, with the owner's `force` override; `relay check` gains the
  `reality:` HEAD/branch/upstream probe line read before the slice choice.
- **S2 — journal/session writer base chain (sos).** git-facts base
  resolution reorders to upstream → default branch (remote HEAD, then
  main/master/trunk) → explicit `--base`, never `origin/main` first; an
  orphan-`main` clone with no `--base` degrades to commit facts alone instead
  of crashing the write; a placeholder mechanical header (`Summary: x`,
  `test`, `tbd`) is refused before shipping; auto-generated close subjects
  pass the scaffold's own commitlint (leading case lowered, trailing
  full stop dropped).
- **S3 — session-close idempotency (pi-provider-core, pi-qdiv0,
  dotSloth).** a repeat close on an already-committed session exits 0 with a
  `dedupe` field (the entry's first-lines hash; the committed fragment name on
  the carrier) and writes no stub; a filler bookkeeping append is refused as
  nothing appended; staging stays pathspec-scoped to the entry's own paths; a
  foreign `index.lock` holder is a typed stall naming the lock and its
  repair, never removed and never a lock race.
- **S4 — readers accept the emitted shapes (trabunquen, dotSloth,
  pi-qdiv0, webs).** `staged-verification` resolves acceptance from `## Specs`
  (`spec-requirement@1`) when `## Acceptance criteria` is absent, the legacy
  shape still read; the `ac-hash` window is section-boundary-defined, so the
  template's adjacent `### Obligations` table no longer burns a review
  re-homing it; `relay check` normalizes a `Review:` field wrapped onto an
  indented continuation line; the fix-index reader keys its `Issue`/`Status`
  columns by the table header, keeping the first-cell read as the no-header
  fallback.
- **S4b — relay budget graduation (webs, 5-of-9 consumers).** a missing
  `docs/workflow/SKILL_CONTEXT_BUDGETS.json` is a named
  `advisory: manifest-missing` graded against the seeded default (1200 est /
  120 lines) instead of a hard refusal (a present-but-broken manifest keeps
  its typed refusal), and the shipped ceiling is calibrated from the measured
  rqe handover: `docs/workflow/SKILL_CONTEXT_BUDGETS.json`
  `relays.legHandoverEstimateMax` 1200 → 1549.

Consumer projects adopt through init-workspace after this ships (the audit
list owns that step); no backfill migration of stale batons or fragments
ships (#1163 owns reconciliation).

Closes #1161
