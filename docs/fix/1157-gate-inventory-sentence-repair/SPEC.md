---
type: docs
scope: xs
---

# 1157 — gate-inventory-sentence-repair

> One-line: repair the malformed closing sentence in `docs/workflow/GATE_INVENTORY.md` § Why this exists named by the 2026-12-30 external-verify receipt's advisory 1; advisory 2 (the passive-record fence shape) is writer-shaped and dispositioned without a fix.

```text
doc-provenance@1
written_by: agentic-workflow@5.1.0-canary.20261227.2
schema: @gtrabanco/agentic-workflow-schema@5.1.0-canary.20261227.2
format: unit-doc@1
grammars: {"obligations":1,"unit-doc":1}
```

## Issue

`#1157` — the landing unit this correction batch serves.

## Specs

**S1 — triage-and-fix, context first, no collateral breakage, loop to full closure.**
> Apply to this repository: triage and fix those that deserve to fix but understand the context before fix and check you haven't broke another different thing, if you have done, start the loop again until you fixed full symbol/related stuff

**S2 — the external-verify receipt's advisory 1 (the malformed sentence), verbatim:**
> docs/workflow/GATE_INVENTORY.md:16: the rewrite turned the base closing sentence into "Before this inventory nothing maintained answered which gates were script-pinned and which prose-only." — grammatically broken ("nothing maintained answered"); base read "there was no maintained answer to *which gates are script-pinned and which are prose-only*". Prose-only defect, new at head, introduced by this diff; no gate reads the sentence (prose-gate-retriage@1 block untouched, normative-drift 24/24 pass) — advisory per the contract-text rule (prose, not a binding rule). Smallest action: restore the base phrasing or reflow to "Before this inventory no maintained answer said which gates were script-pinned and which prose-only."

**S3 — the external-verify receipt's advisory 2 (the passive-record fence), verbatim:**
> docs/passive/2026-12-30-1157-papers-sweep-evidence.md:8: the closing ``` fence is glued to the end of the `gate` row instead of sitting on its own line as the sibling records render it; byte-identical to `renderRecord` in ceremony/passive.ts@head (writer-shaped), `ceremony passive read` parses it green, so cosmetic-only — advisory, no action needed.

## Impact

One prose sentence in `docs/workflow/GATE_INVENTORY.md` § Why this exists (the
prose-gate narrative block). No gate, vocabulary or grammar reads the sentence;
the paragraph is the same one the papers-sweep citation lands in. No sibling
asserts the sentence: the aw-review sibling sweep was clean, and
`docs/features/96-prose-gate-inventory/SPEC.md` quotes the sentence's
*predecessor* as a frozen historical carrier (unchanged at base, retention
owns it) — its Greek-neighbour wording stops being current only on the live
surface this unit edits.

## Non-goals

No change to the rewrite's measured claims (the 2612.12229 numbers stay); no
edit to the `prose-gate-retriage@1` block or any normative block; no reshaping
of `docs/passive/2026-12-30-1157-papers-sweep-evidence.md` (writer-shaped bytes
stay writer-shaped — a hand edit would diverge the file from `renderRecord`,
and the receipt itself answers `no action needed`); no new scope from the sweep.

## Future cost

none

## Applicable tests

`n/a — no tests step for this fix` (prose-only; `test-impact` answers empty —
recorded at E2).

## Known pre-existing issues

- `docs/ROADMAP.md` carries duplicate `## Fixes` rows for issue #1156,
  byte-identical at `origin/main`. does-not-affect: this unit (no roadmap row
  authored or edited).
- `apps/site/dist` is a gitignored pre-build artifact (site-doctor red until a
  build runs). does-not-affect: this unit's prose diff.

## Tasks

- P1 — apply the smallest prose repair to GATE_INVENTORY.md § Why this exists (validator: `rg -c "nothing maintained answered" docs/workflow/GATE_INVENTORY.md` matches 0)
  (Implements: S1, S2)
  - Relevant files: docs/workflow/GATE_INVENTORY.md
- P2 — record the advisory-2 disposition and run the related-symbol closure sweep; log evidence (validator: `rg -c "nothing maintained answered" docs/ skills/` matches 0)
  (Implements: S1, S3)
  - Relevant files: docs/features/1157-papers-sweep-evidence-landing/external-verify.md

## Triaged steps

> Verbatim from `bunx-…-agentic-workflow unit-route --triage 1157-gate-inventory-sentence-repair`:

```text
TRIAGE — 1157-gate-inventory-sentence-repair (docs)
Steps: evidence, docs
Tiers: evidence: strong, docs: cheap
Skipped: research: docs/chore unit, design: docs/chore unit, plan: docs/chore unit, implement: docs unit, tests: docs unit, review: docs unit, release: not a feature
Budget: strong
```

## Findings

No open rows: the driving receipt answered `Blockers: 0` and its advisory 1 is
the work this unit performs; advisory 2 closes as an evidenced `n/a` (writer-shaped
bytes, `ceremony passive read` green) in `## Log`.

| id | S# / file:line | axis | severity | impact | class | route |
|---|---|---|---|---|---|---|

## Log

- **L1** — 2026-12-30, the request, verbatim:
  ```
  Apply to this repository: triage and fix those that deserve to fix but understand the context before fix and check you haven't broke another different thing, if you have done, start the loop again until you fixed full symbol/related stuff
  ```
- **L2** — 2026-12-30, the driving receipt quote (advisories 1 and 2 verbatim), captured from `docs/features/1157-papers-sweep-evidence-landing/external-verify.md` (2026-12-30 aw-review · VERIFIED · Blockers 0 · Advisories 2).
- **E1** — 2026-12-30, `runner unit-doc validate 1157-gate-inventory-sentence-repair` | exit 0 · ok, 0 violations (the frozen cut).
- **E2** — 2026-12-30, `runner skill-context --documents` | exit 0 · GATE_INVENTORY 12,997 est ≤ 12,998 after the final reflow (the first reflow attempt measured 13,000 over the ceiling — caught by this check, then reflowed to the receipt's shorter suggested wording); 9 budgeted documents PASS.
- **E3** — 2026-12-30, `runner docs-generate --check` | exit 0 · PASS (after `runner docs-generate` wrote the new repair-unit row into docs/generated/units.md).
- **E4** — 2026-12-30, `bun scripts/skill-lint.ts` | exit 0 · PASS · 0 findings repo-wide.
- **E5** — 2026-12-30, `git diff -- docs/workflow/GATE_INVENTORY.md` | surgical · only the two § Why this exists narrative lines; every table row and the prose-gate-retriage@1 block byte-identical.
- **E6** — 2026-12-30, `git diff -- docs/passive/2026-12-30-1157-papers-sweep-evidence.md` | empty · writer-shaped bytes untouched (O3).
- **E7** — 2026-12-30, `rg -c "nothing maintained answered" docs/ skills/` | 0 live-surface matches · the two remaining hits are the verbatim receipt carriers (this SPEC's L1/L2 quotes; the landing unit's receipt) — history, not live truth (O4).
- **P1** — 2026-12-30, the malformed sentence repaired GATE_INVENTORY.md § Why this exists (the receipt's suggested reflow, meaning-preserving, budget-fitting).
- **P2** — 2026-12-30, advisory 2 dispositioned without edit; delta receipt appended to the landing unit's external-verify carrier.
- **E8** — 2026-12-30 (push-range receipt), `runner dimension-regression --base origin/main` | exit 0 · clean — 22 dimensions base, 22 head, changed review surfaces 1 (docs/workflow/GATE_INVENTORY.md, this batch's own touch); the run recorded here per the push gate's missing-reverification-evidence refusal.


## Next

Run P1 and P2, log the evidence, then hand the diff to the owner (external verifier).

## References

`docs/features/1157-papers-sweep-evidence-landing` (the landing unit);
`external-verify.md` beside it (2026-12-30).

## Branch

`fix/1157-papers-sweep-evidence`

## Depends on

`docs/features/1157-papers-sweep-evidence-landing` (the landing unit it corrects).

## Regression scope

- The § Why this exists paragraph's measured claims must not change —
  validator: `rg -c "2612.12229" docs/workflow/GATE_INVENTORY.md` matches 1 and
  the paragraph keeps the 38.4–52.5% / 28.2–42.4% figures.
- The file's normative rows must not move — validator: `git diff -- docs/workflow/GATE_INVENTORY.md` names only the narrative lines (no `|`-table rows).

### Planning evidence

| id | authority-kind | claim | source | freshness | affected-decision-or-obligation |
|---|---|---|---|---|---|
| PE-001 | receipt | The sentence defect at `docs/workflow/GATE_INVENTORY.md:16` exists exactly as quoted in S2 on this branch's head | `docs/features/1157-papers-sweep-evidence-landing/external-verify.md` (2026-12-30 verbatim block) | captured 2026-12-30 at head 03b6cdb9 (receipt) · pre-P1 | P1, O1 |
| PE-002 | contract | A prose defect on prose is advisory per the aw-review contract-text rule; the sentence is gate-free, so the tier is `passive` with readback verification | aw-review SKILL.md §Contract-text qualifier check; the pasted `risk-tier-verdict@1` verdict below | owner doc current at 5.1.0 · verified by this session's tier run | routing, O1 |
| PE-003 | receipt | Advisory 2's bytes are exactly what `renderRecord` emits (`packages/agentic-workflow/src/runner/ceremony/passive.ts:84` emits `rows.join("\\n") + "```\\n"`, fence glued to the last row); a hand edit would diverge the file from its writer | external-verify.md advisory 2; the cited source line | captured 2026-12-30 at this head · pre-P2 | O3 |

### Obligations

| obligation-id | authority-source | affected-use-case-or-invariant | phase | task | implementation-owner | validator | required-evidence | status |
|---|---|---|---|---|---|---|---|---|
| O1 | S1, S2 | The sentence's base meaning survives: the paragraph still records the inventory's before-state (no maintained answer), now grammatical, with the 2612.12229 numbers beside it | P1 | P1 | executor | `runner docs-generate --check` exits 0 and `bun scripts/skill-lint.ts` PASSes (0 findings) | the gate runs recorded at E3/E4 | verified |
| O2 | S1, S2 | The repair moves no other byte in the file: the `prose-gate-retriage@1` block and every table row stay byte-identical | P1 | P1 | executor | `git diff -- docs/workflow/GATE_INVENTORY.md` touches only the narrative lines of § Why this exists | the surgical diff observed at E5 | verified |
| O3 | S1, S3 | The passive record stays writer-shaped: no hand edit to docs/passive/2026-12-30-1157-papers-sweep-evidence.md; advisory 2 dispositioned in the carrier instead | P2 | P2 | executor | `git diff -- docs/passive/2026-12-30-1157-papers-sweep-evidence.md` is empty after the batch | the empty diff recorded at E6 | verified |
| O4 | S1 | Related-symbol closure: no surface carries the malformed phrase after the repair and the sweep answer is recorded | P2 | P2 | executor | `rg -c "nothing maintained answered" docs/ skills/` matches 0 | the grep receipt at E7 | verified |

## Risk tier

**Tier** — `passive` · **Task Size** — understood · contained risk · resumable-from-diff · ceremony none · verification readback
**Named high-risk item** — none — not a high-tier unit (computed verdict: `ceremony tier classify --paths docs/workflow/GATE_INVENTORY.md` → `passive / no-executable-effect`, run 2026-12-30 twice).
