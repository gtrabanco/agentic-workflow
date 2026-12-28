# Baton — 1124-qdiv0-preset-package

State: Complete
Legs: 5 → 6
Phase: done
Review: receipt current at 04f970e89aca982d0813123f4351368549203f2c
Location: branch `feat/1124-qdiv0-preset-package` @ `723d72f4d`, pushed to
origin; **PR #1140 open** against `main`:
https://github.com/gtrabanco/agentic-workflow/pull/1140 (`Closes #1124`)

Progress: everything the charter points at is done. P1–P5 landed (legs 1–4);
the relay's fresh-context final review VERIFIED (leg 5, R1, 0 blockers · 0 new
advisories, receipt
`docs/features/1124-qdiv0-preset-package/external-verify.md`); leg 6 ran the
delivery ladder — the branch pushed to origin and the PR opened with the
receipt pointer, the package/changeset notes and the AC5-partial note in the
body. The relay's remaining work is none: all required work is done and the
final review has passed — this baton records the Complete hand-back below.

Leg 6 specifics (all recorded as E17 in the unit doc, commit `723d72f4d`):
- The two verify@1 refusals R1's Known-1 named were repaired in the PR's own
  docs commit `a9c2f5b84` (E12's un-rooted generator citation gained its
  package root; R1's head/base shas extended to full 40-hex) — `agentic-workflow
  verify docs/features/1124-qdiv0-preset-package/SPEC.md` exit 0, 0 violations.
  The review gate stays closed (one prose-line material delta, per the runner
  skill; attempt ledger still 1 of 3, VERIFIED).
- The pre-push gate surfaced three real tree defects, all repaired in this leg:
  (1) the corpus-delta carrier was missing leg 5's +1 reviewMarks event —
  declared as `20261227-1124-qdiv0-preset-package-review-1.json` (commit
  `ce5697dde`); (2) the 646 second-read ledger did not cover this unit's
  pre-spec — row added (commit `1fb1c32b5`); (3) roadmap-settle was red on a
  pre-existing hand-row slug mismatch for NN 1124 — the row's slug cell settled
  to the doc-folder slug `qdiv0-preset-package` through the crate's typed
  writer (commit `0dd90e57`, the 3e65d789d precedent: the folder slug wins).
- The remaining gate reds were host-load artifacts (load 10–14, concurrent
  agent sessions), each proven green solo and inside the final green gate run:
  bench-aot (the gitignored crate binary had to be built in this fresh
  worktree), receipt-staleness-attribution 13/13 solo, doc.docops 37/37 solo
  (the doc-read spawn crossed the 250 ms feedback threshold under load), and
  corpus-delta-check's real-tree case timed out at its 180 s per-test bound
  under load but passes standalone (98 s) and passed inside the green gate.
  None of these are tree defects; the allowlist rows already carry the load
  history.

Finish line: AC1–AC6 verified (AC5 partial per the recorded D3/#1138 delivery
condition — delivered when #1138's pi-core consumer lands, which the merge gate
reads via #1124's native blocked-by). Review gate closed (VERIFIED, 1 of 3
attempts). Delivery ladder complete. Nothing required remains for the relay.

Owner-side items outside the relay's reach (recorded, not blockers):
- Merge is the owner's call — an agent never merges, never pushes to `main`.
- Optional: a fifth npm Trusted-Publisher record on npmjs.com before the first
  `qdiv0-publish` run (owner portal action, flagged in publish.yml).

Checks (leg 6, final): verify@1 PASS · unit-doc validate ok · roadmap-settle
PASS 0 violations · docs-generate --check PASS · version-parity --content PASS
· corpus-delta-check PASS (266 reviewMarks · 1161 findings) · full offline
gate PASS through the pre-push hook at `0dd90e57` and the incremental at
`723d72f4d` (15 steps in 5s) · typecheck ×6 packages clean.
