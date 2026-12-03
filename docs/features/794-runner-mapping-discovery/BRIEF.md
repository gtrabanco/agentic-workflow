# Brief — 794 runner-mapping-decision/discovery

> One-line for the reviewer: the fix makes the pi runner's deferred-tool
> discovery actually work — the generic runner tool's description enumerates
> every registry subcommand (derived, parity-tested), and the `discovery`
> mapping row teaches the by-name codemode call first with an honest search
> fallback.

## Ask stage

| Asked | Resolution |
|---|---|
| none — no questions closed by the owner at freeze: every claim was settled by provenance or the issue's own verified repro matrix | pre-spec `questions: none`, receipts in `docs/pre-spec/2026-12-03-794-runner-mapping-discovery.md`; one plan-route question (Q1, the live-canary verification route) is pending the owner's form answer in `decisions.md` `open-questions@1`, batched with the execution hand-off |

## What the plan commits to

- **S1** — description names every published-registry subcommand; the parity
  suite lands red-first (P1) then the enumeration is *derived* from the paired
  crate's `HELP_REGISTRY` via `createRequire` with a families-only fallback
  (P2) — D3, scope unit-only.
- **S2** — the `discovery` row rewritten so the by-name codemode invocation of
  `agentic_workflow_run` is the primary route; M4's matcher list re-pins the
  new wording's substance in the same change; `bun run bundle:skills` closes
  the delivery path (P3).
- **S3** — the diagnosed failing matrix queries hit on the built surface
  (P4's verification half); the live-canary leg routes per Q1.
- **S4** — diagnosed flow re-run on the new train without dev-copy execution;
  close-out leg, verified on the canary the release process publishes.
- O1–O5 pin the failure states (parity red, injection red, family index kept,
  ceiling kept, no launcher) — statuses flip to `verified` with evidence
  before the unit ships.

## What the reviewer must not accept without reaction

- A test edit that relaxes M-set substance to accommodate the new wording —
  the flip is legitimized only if every old fact (owner-block byte parity,
  no launcher, ceiling, tool name) stays asserted.
- Any hand-maintained name list in the description.
- Scope growth onto the deferred residual deltas (SPEC `## Future`).
