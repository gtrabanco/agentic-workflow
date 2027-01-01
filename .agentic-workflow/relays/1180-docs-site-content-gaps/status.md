# Baton — 1180-docs-site-content-gaps

State: Active
Legs: 4 → 5
Phase: P1
Location: branch `feat/1180-docs-site-content-gaps` @ 0877b61b92 (pushed; PR #1185 open)
Progress: P1–P7 closed (legs 1–3). Leg 4 = the mandatory fresh-context final review
(review-change cycle 1) — it FAILED, honestly:

- Three isolated finder passes (context-clean, no cross-reads): a11y PASS 0
  findings; brand PASS 2 findings; code FAIL 4 findings — fused+classified into
  4 open rows.
- The unit doc's `## Findings` carrier holds F1–F4 as OPEN rows (machine writer
  `ceremony findings append`; F1 CRITICAL · docs-only bench refused MAJOR so
  became CRITICAL docs-only · F4 BLOCKER), with R1/R2/R3 review marks and V1–V4
  verification lines in `## Log`.
- Gate-receipt run (handshake, produced-honest): 15 pass / 1 fail /
  6 skipped — the only red is test-economy-diet (5 pre-existing normative-drift
  schema cases, byte-identical red on main). Receipt at
  `.agentic-workflow/gate/gate-receipt.json`, codigest c0ee7b83 (unrelated byte
  window).
- Typed receipt: `REVIEW-FAIL` posted at PR #1185 head 0877b61b92, cycle 1,
  4 findings — verified `current vía review-receipt verify`.
- Corpus delta declared: `.agentic-workflow/corpus-deltas/deltas/
  20261230-1180-docs-site-content-gaps-persist-1.json` (before 6a8de8f → after
  45f81d5, +4 findings +3 review marks, rowDigest ec69d1ae0783).

Findings (fold targets for leg 5):
- F1 — CRITICAL · apps/site/src/content/docs/reference/doc-index.md:125-128 +
  frontmatter :3 + es twin :135-137: the presets-listing sentence names QDiv0 as
  shipping an embed profile; QDiv0's package registers posture profiles +
  Clef 2 decision donation only.
- F2 — WARNING · apps/site/src/content/docs/guides/install.md:96-98 + es twin
  :100-102: the doc-index pointer names hybrid keyword+embeddings
  unconditionally; the contract resolves hybrid only with a provider configured
  + embedded store (page 30–33 already carries the correct conditional).
- F3 — CRITICAL (docs-only) · apps/site/src/content/docs/reference/config.md
  :99-101: guard `ask` prose describes UI-conditional asking as a property of
  every guard; the schema names only `gitIdentity` able to really ask (the
  other three answer `deny`).
- F4 — BLOCKER · docs/features/1180-docs-site-content-gaps/SPEC.md:31-35: the
  `## Acceptance criteria` section still carries the template's instruction
  prose; every sibling section (Evidence, Obligations, Future cost) cites
  AC1–AC8; sibling units 1138/1169 carry induced ACs. The fix is mechanical:
  paste the 8 ACs from issue #1180 (unavailable here — read from the relay
  charter quoted inside charter.md, the #1180 link, or re-run forge-read
  issue 1180 --comments to pull the owner's AC text), freeze the section, and
  re-pin `ac-hash` by the relocation procedure the unit's own template names.
- SUGGESTION (not persisted, review-debt column): the owner's per-guard
  "can it ask" column in docs/workflow/CONFIG.md guard-reference@1 is not a
  site surface defect; the suggested fix is prose, not a machine edit.

Gaps to the finish line (AC1–AC8):
1. Fold F1–F4 (fold-findings), repairing the cited sources and pushing the
   corrections up into the same PR #1185 branch.
2. Re-run `/review-change` cycle 2 as a delta-mode re-review at the fold's
   post-HEAD (bounded: 2 cycles max per the fan-out contract).
3. Then the close-out ladder (relay closeout) — which now passes only with the
   cycle-2 `REVIEW-PASS` receipt present at the merge head.
4. The owner then runs audit-pr / merges; relay `closeout` verdict PASS when
   the relay can go Complete.

Checks: a11y 0 · brand 2 · code 4 · gate 15 pass/1 fail/skip 6 (test-economy-diet
= the 5 pre-existing cases also red on main) · typed receipt posted/verified at
the merge head · corpus delta PASS · relay budget 892/1549.
Blockers: none (fold + re-review is mechanical)
