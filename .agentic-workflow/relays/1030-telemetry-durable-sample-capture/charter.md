# Charter — 1030-telemetry-durable-sample-capture

Goal: make the telemetry sample durable for long-lived hosts — a settled-run
write for bash-driven sessions and a git pre-commit hook that reconstructor-writes
the two telemetry carriers into the commit that produced them.

The plan and the finish line live in the unit doc:
`docs/features/1030-telemetry-durable-sample-capture/SPEC.md` — its
`## Acceptance criteria` section (frozen: `ac-hash:
fb29cad1e0725d2054db4f937d40db38f2aa3490ff1dc7278bc99c5893f36370`) is the
finish line.

Scope boundaries: the unit doc's `## Non-goals` (referenced, never restated
here). Tracked issue: #1030 — the PR closes it via `Closes #1030`.

One leg = one triaged phase (P1…P4), then the coherence-review leg.
