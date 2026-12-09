# External verify — fix/886-dimension-regression-refusal

2026-12-08 (UTC) — full verdict, no prior receipt for this unit. Read-only run:
no commit, no push, no branch, no forge mutation; every command below was
re-run by the verifier at the stated head, and all mutating-path reproducers
ran only over `mktemp -d` fixtures (removed after). Ambient
`AGENTIC_WORKFLOW_DOC_EMBEDDINGS_*`/`NAN_API_KEY` stripped for gate runs, the
same isolation G1/G2 used (issue #885).

```
EXTERNAL VERIFY — base: a14c799e7 · head: dde8e42a6
Blockers: 2 —
  B1: docs/fix/886-dimension-regression-refusal/SPEC.md (AC7, Obligations O9, Log E9) · reproducer: `git diff --name-only origin/main...HEAD` at head · base-vs-head evidence: 10 paths at head (the extra one is `.agentic-workflow/journal/20261208T181100Z-fix-886-dimension-regression-refusal-narrative-01a25689-….md`, added by the head commit dde8e42a6 after E9 was recorded) vs the 9 paths E9/AC7 declare and the same command answers at 8a88bcda5 (E9's head) — the `verified` outcome no longer reproduces. Smallest action: append a dated line to the unit doc declaring the journal-fragment path in the locality claim (AC7 enumeration + O9), text only.
  B2: packages/agentic-workflow/src/dimension-regression/index.mjs:147 · reproducer: `mktemp -d` fixture — base commit carries dimensions A,B plus two unit docs; the range commit drops B from the carrier and records a committed `E` line in the range's own unit doc; an owner `D` line naming B is then appended UNCOMMITTED to the second unit doc, which sits outside the committed range; run `bun <bin> dimension-regression --root <fixture> --base <rev>` · base-vs-head evidence: head exit 0 `verdict | clean` (the uncommitted decision cleared `dimension-dropped`), base a14c799e7 exit 1 `finding — dimension-dropped · B is gone … and no D line names the retirement` — the D-decision leg reads working-tree text (`decisionNames(doc.text, id)`) while this change's enumeration widening (index.mjs:227) feeds it outside-range docs, so a clean verdict now rests on a decision the push does not publish — contradicting the unit's own Non-goals ("a `D` line written and not committed keeps counting only once committed"), its Impact ("judges the verdict on the committed line") and decision D1 ("diagnosed and never counted"); stability: the control with the D line committed is byte-identical on both sides. Smallest action: judge `decisionNames(publishedText(doc), id)` with a suite case pinning the uncommitted-D refusal, or amend Non-goals/Impact/D1 to disclose — the code fix is the coherent one.
Advisories: 5 —
  A1: scripts/single-repo-leaks.test.mjs:13,57,65 · 3/15 red under this session's ambient `AGENTIC_WORKFLOW_DOC_EMBEDDINGS_*`/`NAN_API_KEY` exports — pre-existing issue #885 (probes time out), suite and module byte-identical to base, 15/15 green with the env G1/G2 stripped; advisory because it reproduces at base and is environmental.
  A2: packages/agentic-workflow/README.md:134 and packages/agentic-workflow/src/dimension-regression/index.mjs (module header) · the rewrite drops the qualifier "changed" ("a changed unit doc's log" → "a unit doc's log"); no modality flip and functionally equivalent post-fix (a committed receipt always lands in a changed doc), prose-grade.
  A3: docs/fix/886-dimension-regression-refusal/SPEC.md:434 (`## Next`) · still says "P2 — land the three new suite cases alone (red), then … P3" though the same doc's Log records P2–P5 done; sibling close-out convention (858/863/874) states the actual next action; text only.
  A4: packages/agentic-workflow/src/dimension-regression/index.mjs:206-218 (`workingUnitDocs`) · `git status --porcelain` collapses a wholly-untracked unit directory to `?? docs/fix/x/`, which fails `UNIT_DOC`, so a receipt written into a never-committed new unit dir still reports `evidence | none` (probe observed at head; identical output at base, hence advisory); smallest action: resolve directory entries to their SPEC.md or document the shape.
  A5: skills/runner-contract/references/RUNNER.md:204 · the row advertises `[--json]` but the command exits 2 (`unknown argument --json`) — pre-existing at base (the flag cell this diff did not touch); advisory.
Sibling sweep: clean — the old refusal text ("record a … run in a changed unit doc's `## Log`") survives only inside this unit's verbatim frozen issue quotes; other units' `evidence | none` lines are dated receipts; AUDIT_DIMENSIONS.md prose stays true; README, RUNNER.md and GATE_INVENTORY.md carry the new three-state truth; no stale copy in hidden dirs, template, changeset or the pi package.
Completeness: S1–S12 resolved (P1 `phase-lint` verdict PASS; P2's red re-derived at 6c8a05f91 → exit 1, 12 pass/5 fail with the five new cases; P3 suite exit 0 17/0; P4 `skill-context` PASS + `prose-gate-inventory` PASS; P5 `local-gate` PASS — 22 steps in 1531s) · open ids: none
Spot check: bun packages/agentic-workflow/bin/agentic-workflow.mjs dimension-regression --base origin/main → match (exit 0, `evidence | docs/fix/886-dimension-regression-refusal/SPEC.md`, `verdict | clean`, 22 dimensions, 1 review surface — E8 verbatim)
Verdict: NEEDS-DECISION (B1 O9/AC7 locality claim, B2 uncommitted-D clears dimension-dropped)
```

---

**2026-12-08 — correction-batch recheck (append-only addendum).** One batch per
the receipt above, across `fdb5a6582`…`84c8ac334` plus this evidence commit:
**B1** fixed — AC7 declares the session journal fragment, O12's diff lists only
declared paths; **B2** fixed — the D-decision leg now judges `publishedText`
(the modality D1 gave the evidence leg and S6 states for this leg): the
reproducer refuses on both sides again, the committed-`D` control ends clean on
both, and the only new differences are the two D2 discloses (an uncommitted `D`
inside the range now refuses; a published `D` outside the range now counts);
**A4** fixed — porcelain-collapsed unit dirs enumerate to their `SPEC.md`;
**A3** and **A5** text-currency fixed. **A1** stays issue #885's unit (wontfix
here), **A2** wontfix with D2's reason. Recheck limited to the reported
findings: red-first pair `d39035463` → 17 pass / 3 fail, `28f5cf2a9` → 20 pass /
0 fail; the nine-state differential clean; derived set `targeted · 2 suites`
both green (`single-repo-leaks` with the ambient embedding exports stripped);
O12–O16 validators run in the foreground and flipped `verified`; phase-lint
PASS, unit-doc validate ok, `local-gate` **PASS — 22 step(s) in 961s**. No new
finding was raised inside the batch. The batch ends here — the owner's delta
verdict over these blockers is the next step.

---

## Triage — 2026-12-08 (`triage-issue`, receipt mode)

Ceremony findings excluded per the owner's instruction — the `runner verify`
refusals on this document (receipt-malformed-head, cited-path-missing) and the
`roadmap check --slug` fixes-table family (#843) are project-domain bookkeeping;
no verdict is recorded for them here. The product-domain findings were triaged:

- **A1** — ↳ triaged 2026-12-08: `fix-now` — **issue #885**, already open and already classified `fix-now` there; re-confirmed with the ambient-env A/B on `scripts/single-repo-leaks.test.mjs` (12 pass / 3 fail with the four vars exported, 15 pass / 0 fail stripped, both at `09f1b0d14`) and commented. No urgency label (severity medium). The comment also reports the surface gap — the root suite reds the same way while the issue's `## Surfaces` names only `packages/pi-agentic-workflow` — reported, never edited.
- **A2** — ↳ triaged 2026-12-08: `disputed` — the qualifier loss is factually true and preserved, but the defect claim is disproved: post-fix "a changed unit doc" and "a unit doc" denote the same set (a committed receipt always lands in the range, so it *is* a changed doc; an uncommitted one always modifies its doc, so it is too), and the new text already states the commit-first rule the old one implied — D2 records the wontfix reason. Row preserved, no fold.

The two SPEC Known pre-existing issues in the product domain were triaged as
issues: the one-physical-line `recordsRun` reader → **issue #892** (`fix-now`,
fix index row `pending`, `needs-triage` cleared) and the head-side working-tree
table asymmetry, both false-answer directions reproduced → **issue #893**
(`fix-now`, fix index row `pending`, `needs-triage` cleared).
