# Baton — 963-relay-crate-ownership

State: Active
Legs: 8 → 9
Phase: done
Location: branch `feat/963-relay-pi-package`, pushed at `d9515826c` (the owner merged `main` in `9d960d788`; leg 8's edits + push in `ec9fe037f..d9515826c`; PR [#1026](https://github.com/gtrabanco/agentic-workflow/pull/1026))
Progress: P1–P8 complete; gate green at `c55428134` (19/19); changeset covers schema/crate/pi minor; PR #1026 open (`Closes #963`); roadmap row 963 `done · [#1026](…)`; two gate reds repaired on the way (`f1af73a1e`). Leg 8: **REVIEW-VERDICT PASS, cycle 1** — AC1–AC8 verified at the head, ac-hash equal to triage, 0 material / 3 report-notes (repaired in-leg: obligations ledger closed 15/15, O15's validator cell corrected, baton trimmed past the budget ceiling).
Evidence: `docs/features/963-relay-crate-ownership/SPEC.md` · its `## Log` E1–E37 + R1, never copied here
Gaps: the review-change receipt at the PR head — the last leg runs `/review-change 963-relay-crate-ownership` (PASS receipt posted at the PR head → `relay closeout` routes `→ Next: /audit-pr <pr-url>`; it refuses while `State: Active`, so the receipt leg moves the state per RELAY.md's receipt boundary). Attempt 1 consumed; two remain.
Checks: gate green 19/19 at `c55428134` (E35/E37); full 22-step gate PASS at the leg-8 head (529s) and the pre-push run 22/22 (453s); at the review head: relay suites 50+34 pass/0 fail, schema 1228/0, `relay check` PASS (`transport: pi-web (auto: bridge present)`), `red-first` PASS (0 findings, 44 pairs), `relay obligations` PASS (open: 0), `unit-doc validate` ok, `phase-lint` PASS (fingerprint `49cb78e1…`), `roadmap-settle` PASS, ac-hash recomputed equal, push-range offline gate `--push-base c55428134` 15/15 PASS.
Review: attempted 1 — PASS (R1 in the unit doc's Log; repo evidence at the branch tip)
Blockers: none
