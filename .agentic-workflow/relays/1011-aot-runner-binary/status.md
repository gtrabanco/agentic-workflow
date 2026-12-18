# Baton — 1011-aot-runner-binary

State: Active
Legs: 11 → 12
Phase: P8
Location: branch `feat/1011-aot-runner-binary` @ a088b26b2
Progress: P1–P8 executed (legs 1–8); leg 9 coherence review = REVIEW-FAIL
(F1–F4); leg 10 folded F1–F4 (gate green, G9); **leg 11 integrated
`origin/main`** and the gate plus gate receipt are green at the integrated head
(G10).

Leg 11 result:
- `git merge origin/main` (145 main commits through #1039/#1036). Both
  `origin/main` (dacff7836) and the pre-merge head (`68f089f9c`) are ancestors
  of HEAD.
- Conflicts, both carried as a union: `docs/ROADMAP.md` keeps row 1011's
  enforced slug `aot-runner-binary` AND origin's rows (1018–1023, 1040, 812
  reword, fixes #1036/#1035); the pre-existing 1018–1023 double block is
  de-duplicated. `src/audit-pr-gate/index.mjs` `gateReceiptGate` keeps the
  crate-entry spawn seam (F2) AND origin's `declaredGateAbsence` → `n/a` branch
  (`unit` threaded from the CLI). All F2 seams survive.
- Post-merge repairs: `SKILL_CONTEXT_BUDGETS.json` re-bases runner-contract
  `referenceEstimateMax` 5899 → 6584 (union of #812's two Subcommands rows and
  unit 1011's `runner-bin@1` contract: RUNNER.md 5985 est / 290 lines);
  `runner docs-generate` adds unit 1011's generated-units row.
- Commits: `b89eb1d94` merge · `006a4a48d` ceiling re-base · `a088b26b2` docs
  projection.
- Checks: `bun scripts/local-gate.mjs --jobs 4` PASS (20 steps, 770 s; first
  run red at `skill-context-budgets`, repaired) · `gate-receipt run` PASS →
  `gate-receipt verify` current+pass (digest 631dc79a…) · `roadmap-settle` PASS
  0 violations · `unit-doc validate` ok · `phase-lint` PASS 8/8 ·
  `docs-generate --check` PASS · aot-parity + audit-pr-receipt +
  ceremony-unit-plan 65 pass / 0 fail · `relay check` PASS.

Gaps remaining to the finish line:
- **Leg 12 (next): the coherence review re-run at the integrated head
  `a088b26b2`** — attempt 2 of the relay's 3-attempt review budget, cycle 2 of
  the 2-cycle cap. Reads the relay result as it now stands (the F1–F4 fold
  repairs plus the integration), not a fresh audit.
- The close-out ladder after a green re-review: docs, release; no PR yet
  (`gh pr list` empty) — the roadmap `done · [#N](<pr-url>)` write and the
  merge-gate receipt stay PR-open steps.
- AC5's budget verdict rides the fold leg's diff (`runner test-budget --base
  <merge-base>`).
- O3 / AC2's trim receipt and DEBT-1's toolchain bump await a bun ≥1.5 release
  that does not exist upstream (recorded n/a with its reason). `.bun-version`
  names 1.5.0 ahead of that release, per F4.

Evidence: `docs/features/1011-aot-runner-binary/SPEC.md` — `## Log` E19, F1–F4
fold lines, G9 · `planning-obligations.md` (15 verified; O3 `n/a` inline) ·
`.agentic-workflow/corpus-deltas/deltas/20261217-1011-aot-runner-binary-fold-1.json`.
Review: 1 of 3 attempts spent · REVIEW-FAIL at leg 9 · F1–F4 folded (leg 10),
origin/main integrated (leg 11).
Blockers: none.
Manual checks owed: windows matrix rows on a real runner; the live trim receipt
(bun ≥1.5); the 8-target release end-to-end; darwin/musl target runs; the
no-runtime consumer scenario per platform.

## Tier routing

- execute: tier cheap · `nan/deepseek-v4-flash` · thinking off
- coherence-review: tier strong · `qdiv0/unlimited:z.ai/glm-5.3-flash` ·
  thinking high
- resolved by `runner relay tiers 1011-aot-runner-binary --global ~/.pi/agent/pi-agentic-workflow.json` (PASS); the conductor passes these as `model`/`thinkingLevel`.
