# Baton — 1180-docs-site-content-gaps

State: Active
Legs: 5 → 6
Phase: P1
Location: branch `feat/1180-docs-site-content-gaps` @ de9c44970 (pushed; PR #1185 open; fold head 585f3fcb3)
Progress: P1–P7 closed (legs 1–3). Leg 4 = the mandatory fresh-context final review
(review-change cycle 1) — FAILED, 4 open rows. Leg 5 = the fold of F1–F4 (done):

- Folded the four cycle-1 rows via the machine writer (`ceremony findings update
  --folded true`, one F line per row in `## Log`), repaired in commit
  `ffb53c377` (subject claims F1+F2+F3+F4):
  - F1 — `apps/site/src/content/docs/reference/doc-index.md` (+ es twin): the
    preset sentence now names only NaN as the embed-profile companion, the
    "the presets that ship a profile are NaN and QDiv0" line fixed to NaN-only.
  - F2 — `apps/site/src/content/docs/guides/install.md` (+ es twin): the
    doc-index pointer is now conditional — hybrid once a provider is configured
    and the store holds embedded chunks, keyword otherwise.
  - F3 — `apps/site/src/content/docs/reference/config.md` (+ es twin): the `ask`
    prose now says only `gitIdentity` can really ask and the table gained the
    owner's `can it ask` column (toolChoice/receipt/planLedger answer `deny`).
  - F4 — `docs/features/1180-docs-site-content-gaps/SPEC.md` `## Acceptance
    criteria` pasted verbatim from issue #1180's 8 ACs, ac-hash re-pinned to
    `a304757b2f1f7dba7058ecd406335d45cf0f7b94576bec81967f4b2d4cc159a2`.
- Fold bookkeeping: F lines carry the fold commit (the `fold ffb53c377 in
  <path>` citation)
  — `ledger-provenance --check` PASS (4 proven-cited), `promise-coherence` PASS
  (4 checked); corpus fold delta declared at
  `.agentic-workflow/corpus-deltas/deltas/20270101-1180-docs-site-content-gaps-fold-1.json`
  (before cea6591c6 → after ffb53c377, findings −4); G2 gate-run mark appended.
  Commits: 78cb19f7b (citations + delta) · 585f3fcb3 (G2 mark) — pushed.
- Gate receipt produced at head 585f3fcb3 (handshake): 15 pass / 1 fail / 6
  skipped — the only red is `test-economy-diet` (5 pre-existing normative-drift
  schema cases, byte-identical to main). `gate-receipt verify` = current, verdict
  fail (the standing pre-existing red).
- Repair receipt emitted at PR #1185: `fold-findings:repair sha=585f3fcb3
  reviewed=0877b61b9 class=ceremony route=RE-REVIEW-REQUIRED open=0` — the route
  the facts support (delta not provably ceremony-only) = re-review in delta mode.
- Pre-push offline gate: PASS 21/21.

Known residual (carrier shape, pre-existing): `unit-doc validate` reports one
violation — `Half-migrated section: Findings belongs to the other accepted
shape`: the doc keeps the legacy section set (Objective…Evidence…Progress log)
and leg 4's persist added `## Findings` + `## Log` (spec-by-reference only).
Introduced in `45f81d5da` (before leg 5); not flagged by the gate's
`unit-lineage` (LINEAGE OK) and not touched by leg 5. Repairing it is a document
shape migration (add `## Specs`, drop the legacy-only sections) — recorded here,
not done.

Gaps to the finish line (AC1–AC8):
1. Re-run `/review-change` cycle 2 as a delta-mode re-review at HEAD 585f3fcb3
   (bounded: the review attempt budget is 2 cycles). The reviewed head the
   cycle-1 receipt names is 0877b61b9; the fold delta is 0877b61b9..585f3fcb3.
2. Then the close-out ladder (relay closeout) — passes only with the cycle-2
   `REVIEW-PASS` receipt present at the merge head.
3. The owner then runs audit-pr / merges; relay `closeout` verdict PASS when
   the relay can go Complete.

Checks: gate 15 pass/1 fail/skip 6 (test-economy-diet = the 5 pre-existing cases
also red on main) · gate-receipt verify current at 585f3fcb3 · corpus delta PASS ·
ledger-provenance PASS · promise-coherence PASS · site-doctor PASS 5/5 · parity
sweep 14 green/0 red · build exit 0 (49 pages) · pre-push gate PASS 21/21.
Blockers: none.
