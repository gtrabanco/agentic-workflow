# Decisions — 794 runner-mapping-discovery

Append-only conversation for this unit. Open questions are `open-questions@1`
rows; each records its provenance search before it was asked and its resolution
when the owner answers.

## Open questions

`questions: none` — the request (tracked issue #794) names the reproducer, the
expected behaviour, both root causes with file:line, the approach decision
(C1 + C2 chosen by the owner, C3 rejected, C4 out of scope), the surfaces, the
four acceptance criteria, the blast radius, a rollback strategy and an explicit
deference list. The pre-spec carries the receipts
([docs/pre-spec/2026-12-03-794-runner-mapping-discovery.md](../../pre-spec/2026-12-03-794-runner-mapping-discovery.md)).

## Owner decisions carried into the unit

- **D1 (owner, issue #794 §Considered fixes)** — C1 + C2 is the fix: C1
  enumerates every registry subcommand in `agentic_workflow_run`'s description
  behind a parity test; C2 rewrites the `discovery` row so the by-name codemode
  call is the primary route and the search fallback is described honestly.
  C3 (typed tools per subcommand) is rejected; C4 (upstream pi change) is out
  of scope.
- **D2 (owner, issue #794 §Depends on)** — no dependencies; the residual
  deltas (a) and (c) are tracked separately and must not merge into this fix.
