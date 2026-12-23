---
"@gtrabanco/agentic-workflow": patch
"@gtrabanco/pi-agentic-workflow": patch
---

fix(shared-merge): arm the compiled driver line with the shared-merge subcommand

The compiled binary's router reads the class token as a subcommand, so the
merge-driver line the crate armed on its embedded surface (`<binary> <class>
%O...`) refused with exit 2 for every class — a checkout then degraded the
shared documents to git's textual merge and rendered conflict markers on every
two-sided append. The embedded line now names the dispatch-table subcommand
first (`<binary> shared-merge <class> %O...`).

feat(pi): telemetry sink no longer commits per settled run

Cadence revised 2026-12-23; the settled-boundary commit of #727 S1a is
withdrawn. Committing at every settled run kept `docs/workflow/TIER_COST.md`
dirty in parallel checkouts at the routine cross-checkout merge windows, and
each merge then reached the shared-document driver with an uncommitted side.
`agent_settled` now only writes the row; the commit points are the git-fenced
ones: the session-shutdown flush, the next session's auto-reconstruct fill, and
the pre-push gate's machine-ledger prelude (#727 S1c). The JSONL stream still
carries every intermediate sample.
