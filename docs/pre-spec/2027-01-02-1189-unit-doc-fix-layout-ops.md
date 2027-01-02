# Pre-spec — 2027-01-02-1189-unit-doc-fix-layout-ops

The pre-spec `unit-lane`'s Layer 0 produces for fix #1189, written before the
triage block was pasted into the unit doc: the checklist answers what the issue
and the repository already say, and nothing survives to become a question.
Owner, bank and grammar: `skills/unit-lane/references/ELICITATION.md`.

```text
pre-spec@1
id: 2027-01-02-1189-unit-doc-fix-layout-ops
request: "BUG: unit-doc write ops can only address features-layout unit docs — setSection/evidence/progress refuse a docs/fix/<slug>/SPEC.md that validate resolves fine"
shape: fix
elicitor: glm (qdiv0/unlimited:z.ai/glm-5.3-flash)
implementer: none yet — the unit's execution legs dispatch through this lane
same-family: reported when the executor's family resolves at the phase hand-off; the elicitor here is the lane's glm session, and the cheap-tier execute leg resolves nan/deepseek-v4-flash (the pi package's project-scoped commands.execute-phase route), so the families differ unless the operator runs the phase inline (then the same-family label is stated in that run's report)
questions: none — the issue carries the reproducer (FIX-01: the ENOENT refusal against a delivered fix-layout doc), the expected behaviour (FIX-02: one resolver, both layouts, nonzero exit on a write refusal), and names the surfaces (FIX-03: only the write arms' target computation); the remaining scope shape is the closed precedent this unit's two siblings set (#1187's four-op face-set + exit wiring, PR #1190)
```

## Checklist (pre-spec-row@1 — one row per applicable bank row)

| field | value | provenance | receipt |
|---|---|---|---|
| reproducer | a repo with a delivered fix unit (`docs/fix/<issue>-<topic>/SPEC.md`): `unit-doc <slug> setSection "Next" body.md` → `EDIT REFUSAL — ENOENT … docs/features/<slug>/SPEC.md` while `unit-doc <slug> validate` answers `{"ok": true}` — the reader resolves the doc the writer cannot address | request | the issue's "What's broken" + "Reproduction" sections |
| expected-behaviour | the write ops resolve the unit doc through the same `resolveUnitDoc` candidate list the reader uses (features first, fix as fallback) or an explicit layout flag — one resolver, both layouts; a write refusal exits nonzero (per #1187's exit contract) | request | the issue's "Expected" section |
| blast-radius | the seam is the four write arms' target computation (`create`, `setSection`, `evidence`, `progress`) in `bin/agentic-workflow.ts`; the reader half (`validate`, `section-hash`, `provenance`) already resolves both homes through `resolveUnitDoc` and is not re-touched; consumers of the write arms' stdout receipts stay byte-stable; the ceremony writers (`ceremony roadmap row-upsert`, `ceremony progress append`) resolve their own target through `resolveUnit` and are untouched | repository | `packages/agentic-workflow/bin/agentic-workflow.ts:1950-2110` (the `unit-doc` case; `resolveUnitDoc` at `:1970-1979`), `packages/agentic-workflow/src/runner/lib.ts:221-233` (`resolveUnit`) |
| lane-collision | none on `packages/agentic-workflow` this turn: PR #1185 (the five docs-site gaps) merged 2027-01-02; PR #1190/#1191 (the #1187/#1188 writer-family fixes) are merged; no second lane touches the editor seam | repository | `rg -n "unit-doc" docs/ROADMAP.md docs/fix/1187-unit-doc-setsection-fail-open/SPEC.md docs/fix/1188-gate-receipt-zero-check-degraded/SPEC.md` → the two sibling units only · `gh pr list --state open` → no second editor-seam lane this turn |
| reversibility | reversible — the change stays inside the `unit-doc` case's arms in one bin file plus the sibling suite; reverting its own diff restores the features-only write target | request | the surface set above |

**Why `questions: none`** — the issue's Expected section carries both faces
(FIX-01 reproducer, FIX-02 expected behaviour, FIX-03 surfaces) and the scope
shape is the closed precedent the #1187 unit set one PR earlier: the same four
write ops, the same CLI wiring, one resolver both arms share. Nothing the
checklist asks survives the request, the tree, or the sibling unit's recorded
answer.
