# Planning evidence — 753-review-on-slices

One row per Engineering claim the SPEC's Engineering half makes. Shape owner:
`skills/pre-execution-review/references/LEDGERS.md`.

| id | claim | source | provenance | certainty |
|---|---|---|---|---|
| PE-001 | The `review_due` verdict is machine-computable over the unit's own state (tier from the row-97 classifier, boundary signals from the unit doc's Tasks/Progress log) | packages/agentic-workflow/src/runner/risk-tiers.mjs; packages/agentic-workflow/src/runner/ceremony/review.mjs | repository | confirmed |
| PE-002 | The closed reason vocabulary covers the contract's degradation paths: assessment_missing and assessment_failed are the clause-2 paths; budget_threshold, escalation_line, user_ask are the kind-due paths | INV-004 (#566 B3 clause 2); INV-002/N2 (the D2 cadence decision, decisions.md) | repository | confirmed |
| PE-003 | A boundary event alone never produces kind `due` — the reason vocabulary has no boundary-only token; the test asserts the refusal | P3 validator (ceremony-review-due.test.mjs AC1 pin); INV-006 | owner answer (Q1/D2) | confirmed |
| PE-004 | The sensor projection field `detail.review_due {kind, reasons}` mirrors the `detail.risk_tier` precedent | SENSOR_CORE.md:98-103,156-158; Q6 decision | repository | confirmed |
| PE-005 | The B3-3 sentence's only legitimate committed-surface occurrences today are the known-bug citations (#566's record, the research report, this unit's S5 quote); a scan of the tree names exactly these | CLAIM-003 (the scan receipt); INV-006 | repository | confirmed |
| PE-006 | The verdict vocabulary is schema-published and pinned in `normative-surfaces@1` (AC3's own requirement), so the prose gate and the sensor cannot disagree about "absent" | normative-surfaces@1 + drift gate (AGENTS.md); packages/agentic-workflow-schema/src/vocabularies.ts | repository | confirmed |
| PE-007 | The depth ladder is untouched — review-due schedules when, never how deep; no second review mechanism exists | INV-007, INV-008; #753 Out of scope | owner answer | confirmed |
| PE-008 | Progressive-by-default cadence is measured, not judged: the 2026-11-28 A/B (112 calls) shows slices ≥ mono at every reviewer strength, decisive on weak tiers, marginal at strong tiers — the downgrade exception is where the marginal case lives | docs/research/2026-11-28-review-on-slices-ab/ (recorded A/B); D2 | repository | confirmed |
| PE-009 | The `## Log`-carrier principle: review-due never parks on a closed carrier — the verdict vocabulary ships as code + schema + normative pin in the same PR | INV-005; Future cost row | repository | confirmed |
| PE-010 | `research` phase receipts point to: `docs/research/2026-11-30-review-on-slices/README.md` (the adopt direction, assets, evidence) — the session's own research folder covers the unit's ## Impact surface | INV-011; CLAIM-007; the unit doc's ## Impact | repository | confirmed |

## Assumptions

- ASSUMPTION-UNVERIFIED — none: every claim above carries a source or an owner
  answer (no assumption survived the pre-spec's own receipt scan).
