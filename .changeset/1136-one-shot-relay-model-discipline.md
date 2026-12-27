---
"@gtrabanco/agentic-workflow": patch
"@gtrabanco/pi-agentic-workflow": patch
---

fix(1136): one-shot and inline relay routes keep plan/implement/review across at least two distinct models

A `one-shot` triage verdict (or an inline per-phase relay hand-off) read as
"one session, one model, no review": ceremony reduction became model collapse.
The owner's corrected contract: **the session continues** (a fresh context is
not worth it at this size) but the **model discipline holds** — plan,
implementation and review remain, and the review runs as one independent pass
on a model **distinct from the implementer's**, at the author's tier or
stronger.

- **The floor, one home** — `ORCHESTRATE.md` §review-authority now states the
  model-distinctness floor beside the authority rule; every other surface cites
  it, never restates it (IR11): `POLICY.md`'s independence table,
  `RELAY.md`'s seam table and Degradation, `risk-tiers.md`'s compressed lane,
  `unit-lane/STEPS.md`, both `features/_TEMPLATE/SPEC.md` twins, and the
  workflow index's one-shot row (`docs/workflow/ISSUE_WORKFLOW.md`).
- **one-shot corrected record** — `triage-issue/references/ISSUE_PROCESS.md`:
  the review that "shrinks but never disappears" runs on a distinct model; the
  issue's dated closing comment names **both models** (plan/implement + review)
  and the review's verdict beside the gate receipt's digest. Where a host can
  put only one model to work, the honest `same-model` label with the recorded
  owner exception is the only silence exception (`POLICY.md` owns the label).
- **Relay crate visibility** — when both leg kinds (`execute`,
  `coherence-review`) resolve the same model reference, `runner relay tiers`
  and `relay check` print a `+ model-discipline:` advisory line under the
  block: advisory only (exit 0, verdict unchanged), naming the floor and the
  recorded-exception door, so the operator's explicit same-model config stays
  legitimate but never silent.
- Budget re-pin: `triage-issue`'s reference ceilings re-based to the measured
  7557 est / 455 lines (growth source = the corrected one-shot record).

Closes #1136
