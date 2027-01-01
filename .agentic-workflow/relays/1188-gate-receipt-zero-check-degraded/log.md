# log — fix/1188 relay

## Leg 0 (bootstrap, conductor session)

- **2027-01-01 — L0.** Unit cut finished before dispatch: P0 at 5549cec2f
  (SPEC + decisions + Fixes row pending, validate + phase-lint PASS),
  plan-shape amendment at 4816ffadd (P1 keeps the red pins; P3 carries the
  determinism pin + the consumer readback). The mine's probes pinned the
  class face at the installed pin (5.1.0-canary.20261230.1: zero-check
  degraded receipt; the two exit shapes 1/2) and at the working crate
  (deterministic 1 today). The owner answered the relay seam ask with
  **relay** (ask id a0e916df); this approval rides the packet (recorded in
  status.md's Approvals). Next: leg 1 = P1 (the red suite).

## Leg 1 (P1 — the red suite)

- **2027-01-01 — P1 red commit `5eff0532f`.** The sibling suite gained two
  unknown-service rows and a `writeUnknownServiceGate` helper (a gate script
  that writes `EDIT REFUSAL — Unknown service: <path>` to stderr, exits 2,
  and writes no handshake document — the pinned transit's face). Observed RED
  on today's writer: `bun test packages/agentic-workflow/test/gate-receipt.test.ts`
  → 12 pass · 2 fail, exit 1. The no-write row fails on a receipt left on
  disk (`assert.ok(!fs.existsSync(GATE_RECEIPT_PATH))` false) and the mint
  banner printing; the determinism row fails on the refusal writing a
  receipt (the row also asserts exit 2 and run-to-run equality). The
  committed green/red/degraded rows stayed green.
- **Evidence `2f5658849`** — E1/P1 recorded in the unit doc's `## Log`.
- **Doc currency `d5900942d`** — `## Triaged steps` pasted verbatim (was
  `PENDING-PASTE`); obligation rows `pending` → `planned` (the closed
  vocabulary's plan-stage status the plan-done gate accepts).
- **Projection `68d192c5f`** — `docs-generate --root .` re-emitted
  `docs/generated/units.md` (the 1188 row was missing); `docs-generate
  --check --root .` → PASS.
- **Gates**: `unit-doc validate` → ok:true · `phase-lint` → PASS ·
  `red-first.ts` → PASS (0 findings) · `test-obligation-tags` → PASS ·
  crate `typecheck` → exit 0 · `docs-generate --check` → PASS.
- **Decision**: the suite's determinism row is RED at the working tree
  too (today's `exitCode === 0 ? 1 : exitCode` arm returns the relayed 2,
  but the refusal still writes a receipt) — the seam must both refuse
  pre-write and answer the refusal's own exit. Next: leg 2 = P2 (the seam).

## Leg 2 (P2–P4 — the seam, the consumer readback, the docs)

- **2027-01-01 — P2 seam commit `d75b3d335`.** `runGate` in
  `packages/agentic-workflow/src/gate-receipt/index.ts` now detects the
  unknown-service refusal (`isUnknownServiceRefusal`: the
  `EDIT REFUSAL — Unknown service: ` line reaches the raw tail and no
  handshake document exists) and returns the refusal's own exit **before**
  the receipt assembly and write. Additive seam; the honest degraded slate
  and the green/red paths untouched. Observed GREEN:
  `bun test packages/agentic-workflow/test/gate-receipt.test.ts` → 14 pass ·
  0 fail (the two P1 pins turn green; committed rows hold). Crate typecheck
  exit 0 (493 files); `red-first.ts` PASS; `phase-lint` PASS; `unit-doc
  validate` ok.
- **P2 evidence `61f9f6666`** — E2/E3/P2 recorded; OB1–OB3 → verified.
- **P3 commit `951986679`.** The determinism pin (exit 2 run-to-run) is
  green from P1; this commit adds the consumer-side readback row — a refused
  transit's absence reads as `verify` `status: missing` · `verdict: fail`
  and `audit-pr-gate`'s `gateReceiptGate` `fail`/`missing`, never a pass.
  `bun test …` → 15 pass · 0 fail; `red-first` PASS.
- **P3 evidence `6a6c988d0`** — E4/P3 recorded; OB4 → verified.
- **P4 docs commit `4b39fc076`.** The crate README's `gate-receipt` row now
  names the pre-write refusal and the deterministic exit; GATE_INVENTORY's
  `gate-producer` row stays true. `docs-generate --check` PASS; doc-discipline
  21 pass · 0 fail.
- **P4 evidence `4c6609176`** — G1/P4 recorded.
- **Pre-existing crate failures (report, not this unit's):** the full crate
  `bun test` shows 8 failures across `cli.surface.test.ts` /
  `runner.extensions.test.ts` / `runner-dispatch-inprocess.test.ts` (a
  RUNNER_COMMANDS vs `resolveRunnerRegistry` registry mismatch), visible at
  the base without the seam too and all passing in isolation — pre-existing,
  report-only, not caused by this diff.
- **Next: leg 3 = P5** (the close-out ladder — review verdict, changeset +
  parity gate, producer gate run, push, PR with `Closes #1188`, review
  receipt at the head, `relay check` PASS, `State: Complete`).
- 2027-01-01 — Leg 3 dispatched on transport: pi-web (auto: bridge present)

## Leg 3 (P5 — the close-out ladder)

- **2027-01-01 — P5 review verdict (R1).** The coherence review at head
  `23fd0ca6a` answered `REVIEW-VERDICT: PASS`: 0 material findings, 1
  report-note (the pre-existing crate failures, report-only), evidence
  reproduced at the head (gate-receipt.test.ts 15/15, doc-discipline 21/21,
  typecheck 493 clean, relay obligations open 0, docs-generate PASS,
  red-first PASS, test-obligation-tags PASS, version-parity-gate PASS,
  lint-changeset ok, unit-doc validate ok, phase-lint PASS 6/6). Recorded in
  the unit doc's `## Log` (R1) + `## REVIEW-VERDICT` block.
- **P5 release intent** — `.changeset/1188-gate-receipt-zero-check-degraded.md`
  (`@gtrabanco/agentic-workflow` patch); `lint-changeset` ok;
  `version-parity-gate --content --base origin/main` PASS.
- **Corpus delta** — the R1 review mark declared:
  `.agentic-workflow/corpus-deltas/deltas/20270101-1188-gate-receipt-zero-check-degraded-review-1.json`
  (+1 review mark); `corpus-delta-check --check` PASS (findings 1169 ·
  reviewMarks 280).
- **En-route repairs**: the `REVIEW-VERDICT` block re-worded to the published
  grammar (findings line `- Findings: 0 material, 1 report-notes`, integrity
  line `- AC integrity: unchanged from triage`) so `relay check` no longer
  faults; the stale gitignored `dist-compile/` + `apps/site/dist` rebuilt so
  `bench-aot`/`site-doctor` pass (pre-existing build artifacts, not defects);
  the full local gate PASS; the pre-push hook PASS.
- **Push + PR** — branch pushed; PR #1191 opened against `main` with
  `Closes #1188` and the unit doc as the verification record.
- **Review receipt** — `review-receipt emit --scope-base main` posted the
  SHA-bound receipt at head `379cfc5ed`
  (`https://github.com/gtrabanco/agentic-workflow/pull/1191`);
  `review-receipt verify --pr 1191 --head 379cfc5ed` → exit 0 current.
- **`relay check 1188-gate-receipt-zero-check-degraded` → PASS**; baton
  `State: Complete`, `Review: receipt current at 379cfc5ed… · pr …`.
