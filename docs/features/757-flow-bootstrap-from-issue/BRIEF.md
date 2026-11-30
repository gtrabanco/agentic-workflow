# Brief — 757-flow-bootstrap-from-issue

Reviewer brief for the design pass (2026-11-30). Claims and their receipts live
in `sources.md`; the ask ledger is `decisions.md`.

## The change in one paragraph

`/flow` and `/draft` cannot seed a unit from a tracked issue number: `resolveUnit`
returns no matches and the driver fails `unknown unit` before the router is
asked (`flow.mjs:415–416`), while the router itself already resolves that exact
token (fix-index number → `/unit-lane --fix <n>`, roadmap row →
`/unit-lane --from-issue <n>`, else exit 1 — `unit-route.mjs:1213–1226`). The
design binds the driver to **consume** the router's plan-from-issue answer: on a
no-folder resolution, consult `computeRoute`, emit the router's own `next:` verbatim
and stop — never inventing a unit, a folder name or a second router. `/draft`
hands the same invocation over ("exactly as it prints it"). The docs
re-documentation demotes `/unit-lane` in pi surfaces to the internal conductor +
portable entry for non-pi hosts, with `/flow` and `/draft` first-class in
narrative flow order. No command rename, no `/draft` semantics change, no loop
semantics (#758's, done at #767), no adapters beyond the two the router already
resolves.

## Acceptance criteria (frozen at design, `ac-hash` in frontmatter)

AC1 bootstrap hand-off for roadmap + fix-index numbers · AC2 untracked number
still refuses `unknown unit` exit 1 · AC3 folder-created resume pinned · AC4
docs + gate integrity · AC5 no second router (router's own `next:` verbatim) ·
AC6 `/draft` bootstrap. Full text: `SPEC.md` § Acceptance criteria.

## Asked → Resolution

none — no questions: every claim was settled by provenance or research
(sources.md INV-001…INV-013; the ask ledger `decisions.md` § questions).

## Reviewer obligations

- Verify every AC cites its scenario and its validator; the AC-hash must
  recompute `match`.
- Verify the no-second-router invariant (AC5/AC5 of #757's D4/D6): the
  implementation reads `computeRoute`'s answer only.
- Verify the docs task re-uses narrative flow order and never alphabetizes.
