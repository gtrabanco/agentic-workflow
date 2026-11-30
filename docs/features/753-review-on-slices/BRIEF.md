# BRIEF — 753-review-on-slices (reviewer's quick brief)

| Asked | Resolution |
|---|---|
| Q1 — AC sketch adoption | **Resolved** — owner accepted the sketch as written (form 2026-11-30); ACs frozen, `ac-hash` recorded. Two clarifications appended: a boundary triggers the verdict computation; the missing/failed assessment is a named unavailability receipt and never inferred. |
| Q2 → D2 — tier→cadence mapping | **Resolved — superseded by D2**: the owner's Q3 note ("if this review is evidently more powerful, shouldn't it be the default unless triage says normal review is enough?") + Q7 confirmation: slice review is the DEFAULT for non-passive tiers; the downgrade ("normal review is enough" → one monolithic pass at close) is the recorded plan-time exception applied when the reviewer tier is strong or the unit/triage says so — never the reverse. The 2026-11-28 A/B is the measured support (slices ≥ mono everywhere, decisive on weak tiers, marginal at strong). |
| Q3 — verdict CLI placement | **Resolved** — `ceremony review due <unit>`, an op on the existing `review` object in the ceremony registry (form 2026-11-30 + confirmation form). |
| Q4 — verdict shape | **Resolved** — `{kind: due|not_due, reasons[]}` closed schema-published vocabulary + a typed unavailability receipt naming the missing assessment (form 2026-11-30). |
| Q5 — AC4 ban-check carrier | **Resolved** — a suite beside the change in `packages/agentic-workflow/test/` with the narrow allowlist (form 2026-11-30). |
| Q6 — sensor projection field | **Resolved** — `detail.review_due {kind, reasons}`, mirroring the `detail.risk_tier` precedent (form 2026-11-30). |

Carriers: `sources.md` journals every claim with its provenance and certainty;
`decisions.md` carries the `open-questions@1` block above and will carry the
`decision` rows. The design half's claims cite: #566 B3 (frozen contract), the
2026-11-28 A/B research (enforcement baseline), the row-97 surfaces (reused), and
the refusal/projection precedents the design mirrors.
