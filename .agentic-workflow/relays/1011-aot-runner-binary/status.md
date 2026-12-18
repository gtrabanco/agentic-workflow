# Baton — 1011-aot-runner-binary

State: Active
Legs: 12 → 13
Phase: P8
Location: branch `feat/1011-aot-runner-binary` @ `2726243ebcc53a373be2b39c6ab350bed6d13d40`
Progress: P1–P8 executed (legs 1–8); leg 9 coherence review = REVIEW-FAIL (F1–F4);
leg 10 folded F1–F4; leg 11 integrated `origin/main`; **leg 12 re-ran the coherence
review at the integrated head — verdict REVIEW-PASS (attempt 2 of 3, cycle 2 of 2)**.
The release step remains on the triage ladder; see Gaps.

Leg 12 result:
- Delta mode re-review (`review-change`, cycle-2 rule): every folded row re-verified
  at its cited location — F1 `ceremony review topology` exit 0 byte-identical binary
  vs source, F2 `gate-receipt verify` exit 0 through a freshly compiled binary with
  all five seam sites routing through `crate-entry.mjs`, F3 `shell: bash` present
  (defaults + per-step), F4 `.bun-version` 1.5.0 meets the 1.5.0 floor. No
  regression, no new fix-now candidate; review-mark persisted as `R3` in the unit
  doc's `## Log`, corpus delta `20261218-…-review-2.json` (reviewMarks +1),
  `corpus-delta-check --check` PASS.
- Structural preconditions held: ac-hash exact match (`unit-doc validate --ac-hash`
  exit 0), gate green at the reviewed head (re-ran `gate-receipt run` after the
  ledger append; manifest-hash freshness — the receipt is current at HEAD
  `2726243eb`, 20 checks pass / 0 fail), relevant-files read set consumed, AI-001/
  AI-002 pass, domain separation 6/0, negative pins exit 1, isolated review-verify
  battery 219 pass / 0 fail, `red-first` 0 findings, `guide-bytes` ok.
- The narrow delta scope: fold commits (`57d6d9d00..dd34770e3`, 12 files) + the
  branch-side integration changes (base `9a4bc4549`, 38 files / ~1.2 kB src+scripts);
  the integration's other 258 files are `origin/main`'s own merged content.
- AC5 budget verdict re-ran at the merge-base: `over` (102.10% — 1752 test vs 1716
  production LOC), carrying the unit's pre-recorded justification (E11/P4) —
  adjudicated per the ladder, not re-derived. Recorded in R3.
- Receipt box: `n/a: no PR` (`gh pr list` empty; the merge-gate receipt and the
  roadmap `done · [#N]` write stay PR-open steps).

Gaps remaining to the finish line:
- **Leg 13 (next): the release step** (triage list: `Steps: … release`; tier
  strong). This unit's release surface (P5) is already fully implemented and
  suite-pinned (8-target matrix in `.github/workflows/publish.yml`,
  `scripts/release-binary.mjs`, SHA-256 sidecars, smoke-before-upload, bash shell,
  bun pin at the compile floor): the release step's remaining substance is the
  **PR** — open it for this branch (one unit, one PR against `main`), then the
  PR-open ladder that follows a PR: the roadmap row 1011 status write
  (`done · [#N](<pr-url>)` through the crate's writer, `runner roadmap-settle`
  PASS after), `runner review-receipt emit --pr <N>` off the current R3 REVIEW-PASS
  (its emitter refuses a stale head — emit at the exact head the review binds, or
  after confirming no foreign affecting-path commit moved), `/audit-pr` as the
  merge gate. The changeset version train (D-40-14 one-train) is handled by the
  existing `.changeset/1011-aot-compiled-surface.md`.
- No PR exists yet; the branch is local-only (`ahead 86` vs `origin/main`), so the
  first release-step movement is `git push -u origin feat/1011-aot-runner-binary`
  and PR creation via `gh`.
- Known non-blocking notes carried (no action this leg unless facts change):
  O3/AC2's live trim receipt and DEBT-1's toolchain bump await a bun ≥1.5 release
  that does not exist upstream (`n/a` recorded with reason; `.bun-version` names
  1.5.0 ahead of it).

Evidence: `docs/features/1011-aot-runner-binary/SPEC.md` — `## Log` R3, G10 (+E19,
F1–F4 plane from legs 9–10) · gate receipt current at `e88f9e0d…` (verify exit 0)
· `.agentic-workflow/corpus-deltas/deltas/20261218-1011-aot-runner-binary-review-2.json`.
Review: 2 of 3 attempts spent · R2 REVIEW-FAIL at leg 9 · R3 **REVIEW-PASS** at leg
12 · cycle 2 of 2 · final review gate satisfied for the current result (a fresh
runner finding implementation complete need not re-review; see relay-runner §Final
review — approve with the R3 receipt as the review evidence).
Blockers: none.
Manual checks owed: windows matrix rows on a real runner; the live trim receipt
(bun ≥1.5); the 8-target release end-to-end on the first real publish; darwin/musl
target runs; the no-runtime consumer scenario per platform.

## Tier routing

- execute: tier cheap · `nan/deepseek-v4-flash` · thinking off
- coherence-review: tier strong · `qdiv0/unlimited:z.ai/glm-5.3-flash` ·
  thinking high
- resolved by `runner relay tiers 1011-aot-runner-binary --global ~/.pi/agent/pi-agentic-workflow.json` (PASS); the conductor passes these as `model`/`thinkingLevel`.
