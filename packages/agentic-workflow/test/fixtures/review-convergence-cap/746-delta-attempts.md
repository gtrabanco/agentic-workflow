# feature/974-fixture

Historical over-cap replay fixture — unit 746's post-correction delta reviews
(attempts 2 and 3): a review loop that kept re-dispatching delta reviews past
the convergence cap instead of stopping for the owner's decision. Replayed by
`packages/agentic-workflow/test/review-convergence-cap.test.mjs` (AC-S1c).

## Risk tier

```json
{"contract":"risk-tier-verdict@1","tier":"standard","reason_kind":"empty-change"}
```

## Log

- **R1** — HEAD 746a000000, cycle 1, state open, verdict: FAIL
- **R2** — HEAD 746a000001, cycle 2, state open, verdict: FAIL
- **R3** — HEAD 746a000002, cycle 3, state open, verdict: FAIL

## References

- Issue #824 §Measured motivation — the 746 delta attempts 2–3 replay case.
