# Pre-spec — 2026-12-03 · declared-delta corpus pins

```text
pre-spec@1
request: "--from-issue #799" — the findings-corpus pin stops conflicting on concurrent units
shape: feature (from tracked issue)
family | verdict | why
notes: the request arrives fully specified on the forge (goal, in-scope, out-of-scope, ACs); the checklist is answered from the request, the tree and the forge read.
```

## Checklist

| id | field | verdict | provenance | receipt |
|---|---|---|---|---|
| FEA-01 | user-scenario | The actor is **the repository's own agents/owner running concurrent relay-delivered units that persist or fold findings**. Observed working: two concurrent units each produce a disjoint per-event delta file under `.agentic-workflow/`; post-merge the pin test computes `base + Σ deltas` and the push gate passes with **no edits to `scripts/findings-corpus.test.mjs`**. | request | issue #799 body (Goal, first AC) |
| FEA-02 | non-goals | Bounded and stated: no union merge drivers over non-unionable prose, no generalization to budgets/tier-cost pins, no changes to `packages/agentic-workflow`, `skills/`, `template/`, `.github/`. | request | issue #799 body (Out of scope) |
| FEA-03 | observation | The pin test (`bun scripts/findings-corpus.test.mjs` / the root-suite invocation) computes the joined expectation; the push gate refuses declared-but-unmeasured and measured-but-undeclared deltas with a message naming declared vs measured and the delta file. | request | issue #799 body (In scope, ACs 2–4) |
| ANY-01 | lane-collision | No open unit occupies the pins: `rg -l findings-corpus docs/features/*/SPEC.md` names 437/553/694/728/744/770/… all settled or unrelated; units 746/747/794 are merged; the sibling row in flight (#802 deferred-cli-tools, #803 workflow-event-core) touches neither `scripts/` nor `scripts/findings-corpus.test.mjs`. Lane free. | repository | `rg` receipts above; `docs/ROADMAP.md` rows 800–802 read 2026-12-03 |
| ANY-02 | reversibility | Reversible by reverting the branch's own diff — the carrier files, the gate step and the test edit are ordinary commits; the base compaction is declared deliberate single-unit work only. | request | issue #799 body (In scope, last bullet) |

## Pre-check against the tree

- The pin today is a frozen exact-equal block in `scripts/findings-corpus.test.mjs` (`assert.equal(corpus.findings.length, 1197)`, `assert.equal(corpus.reviewMarks, 209)` at lines ~476/479, with the provenance arithmetic carried as a ~60-line comment chain). Confirmed.
- The scanner is the same test's own read of the real tree; the crate's `runner findings-corpus` stays the measurement reader (out of scope to change). Confirmed.

## Open questions

`questions: none — pre-triage` · the issue's three named open questions (carrier path/naming convention, base-compaction cadence, whether the `R<n>` mark joins the same event grammar or a sibling class) are design-stage owned decisions the issue already routes to design/triage; none is a pre-triage ambiguity that changes the shape the triage reads. They surface through the design step's gap interview.
