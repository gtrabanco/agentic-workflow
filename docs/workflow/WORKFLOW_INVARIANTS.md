# Workflow architectural invariants

Architectural invariants are long-lived repository constraints. They protect the
boundaries that must remain true while features, fixes, specifications, and
implementation details evolve. They are constraints, not recommendations.

## Scope and boundaries

This workflow document defines the evaluation contract; it does not prescribe a
technology, architecture pattern, domain model, or a project's actual rules.
Projects may define their own rules in
`docs/architecture/ARCHITECTURAL_INVARIANTS.md` (or declare an equivalent path
in their documentation map).

Keep these concerns separate:

| Concern | Owner | May change it |
|---|---|---|
| Feature specification | Feature product and engineering halves | Feature design/planning process |
| Repository architecture | Architecture docs and project invariants | Explicit architectural decision |
| Workflow architecture | This repository's workflow contract | Explicit workflow decision and review |

A specification can constrain one feature, but it cannot silently relax a
repository invariant. Architecture evolution is not implementation evolution.

## Project invariant document

The optional project document lists stable rules with enough evidence for an
agent to check them, one entry per rule. Its **shape** — the `## AI-001` entry
and its five fields — is owned by
[`docs/architecture/ARCHITECTURAL_INVARIANTS.md`](../architecture/ARCHITECTURAL_INVARIANTS.md)
§ How to use this document, together with the classification each field demands;
this page does not carry a second copy of it.

Good rules describe ownership, dependency direction, layer isolation, public
contract compatibility, extension boundaries, or repository organisation. Do
not use the project document for style preferences, a feature backlog, a
technology choice without a stable boundary, or an implementation checklist.

## Evaluation protocol

Before proposing, planning, implementing, reviewing, or auditing an
architectural change:

1. Discover the declared invariant document from the project documentation map.
   If it is absent, record `n/a: no project invariants declared` and continue;
   existing repositories remain compatible.
2. When a frozen `docs/workflow/REPOSITORY_STATE.md` exists, check its
   freshness **first** — `bunx -y @gtrabanco/agentic-workflow@$(awk -F'"' '/"version"/{print $4; exit}' "${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}/npm/node_modules/@gtrabanco/pi-agentic-workflow/package.json") repository-state` answers `fresh` or
   `stale` from the snapshot's `covers-through` date, the decision dates and the
   declared TTL (owner: `skills/resolve-repository-state/references/STATE_CONTRACT.md`).
   Consume its evidence-backed facts and accepted decisions only while it is
   fresh. A stale snapshot, or an accepted decision dated after its coverage date,
   is a contradiction to report and route to `resolve-repository-state` — never
   current truth. Inspect the repository directly for an absent fact; the
   repository remains the source of truth.
3. For every applicable invariant, classify the proposed change as exactly one
   of: `preserves`, `violates`, `introduces`, or `changes`.
4. Cite the invariant ID and repository evidence. Never infer a rule from an
   implementation preference or a feature SPEC.
5. A `violates`, `introduces`, or `changes` result stops the normal feature/fix
   path. Require an explicit architectural decision that records the rule,
   rationale, affected boundaries, compatibility impact, and verification plan.
   A skill may report the required decision; it may not create or accept it
   silently.
6. Once a decision exists, update the invariant document through the declared
   authority, then resume the appropriate design, planning, or execution path.

## Workflow responsibilities

| Workflow role | Required behaviour |
|---|---|
| `unit-lane` (triage + design + plan catalog steps) | Classify whether the proposed capability preserves or needs an architectural decision before marking product design complete. |
| `unit-lane` (plan catalog step) | Record applicable invariants and the evidence/decision in the engineering half; do not turn a violation into a phase task. |
| `verification-contract` | Own the frozen acceptance bytes and validation ladder. Execution and correction may strengthen coverage but may not weaken the finish line. |
| `execute-phase` | Verify frozen acceptance and recorded invariants before each step; use a fresh worker context, bounded repair attempts, and stop on no progress or a required decision. |
| `review-change` | Authoritative for final diff quality, frozen-acceptance coverage, current-unit classification (fix-now / replan-in-unit / decision-required / proposal), and invariant preservation. Reports findings; posts exact-SHA REVIEW-PASS receipt on clean table. Never emits MERGE-READY. |
| `review-change` + `fold-findings` (manual path) | Own the manual review→fold loop: run `/fold-findings`, then re-run `/review-change` on a changed HEAD, bounded at two cycles (`LOOP CAP REACHED`), and route unresolved findings to `triage-issue --prioritize-now` for replan or manual phase execution. Never merge or silently discard findings. |
| `audit-pr` | Consumes current review-change REVIEW-PASS receipt (absent/stale with no current repair receipt → BLOCKED, never re-reviews diff). Owns delivery gates only (phases/docs/CI/mergeability/traceability/closure + receipt invariants result). Emits MERGE-READY or evidenced BLOCKED; never edits/merges. |

## Evidence and compatibility

Invariant evaluation is evidence-based. Tests, architecture checks, public API
contracts, dependency analysis, and cited repository paths are valid evidence;
documentation alone is not proof of implementation. Normalized repository state
is an optional shared evidence source, not a prerequisite and never a
replacement for inspecting the repository.

An invariant document may be introduced or changed only through the project's
explicit architectural-decision process. This prevents an implementation, its
tests, or its SPEC from becoming retroactive justification for drift.
