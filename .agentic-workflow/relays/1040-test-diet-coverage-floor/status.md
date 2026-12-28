# Baton — 1040-test-diet-coverage-floor

State: Complete
Legs: 22 → 22
Phase: done
Location: branch `feat/1040-test-diet-coverage-floor` pushed to origin; PR
  [#1141](https://github.com/gtrabanco/agentic-workflow/pull/1141) (`Closes #1040`);
  head `e8d9d164d4e7ce90ad1c366adfcaa8d48cde7f36`.
Progress: the plan is closed (P1–P14), the floor is met (merged **80.78%**, own
run 80.53%, 5 host surfaces measured by the gate step — pi-nan 97.17% ideal,
aw 80.77% ok), the coherence review ran (R1 REVIEW-FAIL → F2–F4 folded → R2
REVIEW-PASS), and the roadmap row 1040 is settled `done · [#1141](pull url)`.
Evidence: `docs/features/1040-test-diet-coverage-floor/SPEC.md` · `## Log`
(E49–E51, P13–P14, R1–R2, F1–F4)
Gaps: none in the plan. Open review item: **F1** — the self-supervising-diff
finding (decision-required, the owner's call: a diff touching AGENTS.md
normative rows / GATE_INVENTORY.md / vocabularies.ts); the owner-approved plan
P1/P6/P12 is the standing decision on those yardstick changes. The gate receipt
is `current` + `degraded` (`partial-gate-selection`: the `--skip-network`
subset; the full gate's `pi-compat-guard` fails E404 — environment).
Checks: `relay check` PASS · `relay closeout` PASS · `review-receipt verify --pr
1141` current · `test-economy-diet` 5 surfaces PASS · `test-budget 37/0` ·
`local-gate 91/0` · `vocabulary-parity 40/0` · `normative-drift 24/0` ·
`red-first` PASS · `roadmap-settle` PASS · `unit-lineage` LINEAGE OK ·
`unit-doc validate` ok · `phase-lint` PASS 6/6 `430b44d1…` · ac-hash
`9934e7be…` unchanged.
Review: receipt current at e8d9d164d4e7ce90ad1c366adfcaa8d48cde7f36 · pr https://github.com/gtrabanco/agentic-workflow/pull/1141
Blockers: none — F1 is the owner's call (recorded above), not a blocker.

## Leg 23 — the close-out

Opened PR #1141; review-change coherence review (code FAIL → F2–F4 fix-now,
security/perf/verify PASS; fused-inline with review-verify isolated); persisted
F1–F4; `review-change:fail` marker; folded F2–F4 (red-first `a6785b4ff` →
`5dceb68bf`); delta re-review R2 REVIEW-PASS; gate step re-measured 5 surfaces
PASS; P14 roadmap row settled; `review-change:pass` receipt emitted at the PR
head. Commits: `ee751fd6c` → `5ddf688f9` → `a6785b4ff` → `5dceb68bf` →
`aa68aca6c` → `cc15f7c90` → `d8f7f2fcb` → `06fb06746` → `717c97ac2` → packet.

## Pointers

History and per-leg detail: `log.md`. Evidence carrier: the unit doc's
`## Log`. Decisions: `docs/features/1040-test-diet-coverage-floor/decisions.md`
(D1–D20). Packet discipline: `skills/unit-lane/references/RELAY.md`.
