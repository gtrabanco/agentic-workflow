# Charter — 1109-pi-core-extract

Goal: land the Pi-free half of `packages/pi-agentic-workflow` as the
host-neutral package `@gtrabanco/pi-core` (routing, conductor, guards, config,
stateflow, telemetry, the donation seams), with the `capabilities@1` host
manifest, the pi package as a thin adapter, and the docs/architecture carrier —
move, never copy (IR6); no behavior change in the pi package's public surface.

The plan and the finish line live in the unit doc:
`docs/features/1109-pi-core-extract/SPEC.md` — its
`## Acceptance criteria` section (frozen ac-hash
`95f4605de04f03b329d822052e3b95b0c472bf0e`) is the finish line.

Scope boundaries: the unit doc's `## Non-goals` (referenced, never restated
here); decisions D1–D5 in `docs/features/1109-pi-core-extract/decisions.md`
stand (signals re-export leaves; public surface = the `pi` manifest key +
`files` + `agentic-workflow.config.json`; the decision-profile seam is born in
pi-core). Tracked issue: #1109 — the PR closes it via `Closes #1109`. The
release-train duties (changeset minor for both packages, one-train parity) ride
P9/P10 per the plan.

One leg = one triaged phase (P1…P10), then the coherence-review leg. The
telemetry carrier `.pi/.telemetry/sessions.jsonl` is staged by the pre-commit
capture net — leave its churn to its own commits, never mix it into a phase
commit.
