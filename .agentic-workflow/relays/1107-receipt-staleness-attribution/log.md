# Log — 1107-receipt-staleness-attribution

## Leg 0 (bootstrap)

- 2026-12-21 — packet bootstrapped after plan step (lane conductor session).
  Unit doc created from `docs/fix/_TEMPLATE/SPEC.md`; triage block pasted
  verbatim; obligations ledger planned; risk tier `standard` (classifier);
  owner answered the relay seam question: complete using relays (7 legs =
  P1–P6 + coherence review). Next: dispatch leg 1 (P1).

## Leg 1 (P1–P6 implementation)

- 2026-12-21 — leg 1 ran the whole implementation slice (P1–P6 + P7 suites).
  - Red-first suite `packages/agentic-workflow/test/receipt-staleness-attribution.test.ts`
    (commit `2d3931420`), then the module `src/review-receipt/attribution.ts`,
    the schema vocabulary `STALENESS_ATTRIBUTION_CLASSES`, and the verify wiring
    (`39142a279`); then gate-receipt + audit-pr-gate attribution, the schema
    README `staleness-attribution@1` block, and the branch's broken
    `relay/config-text.ts` build fixed (`84255446a`); changeset + regenerated
    `docs/generated/units.md` (`7d0844155`); triage block pasted, obligations
    verified, E rows (`7b04a6c4f`).
  - Decisions: origin is decided by `merge-base --is-ancestor <introducing> main`
    (not by merge-base); a merge commit never claims introducing-commit
    attribution (its first-parent diff names what the merge brought); the
    conflict flag needs a path differing from BOTH parents; attribution appends
    to `reason` and never rewrites it (`attribution: n/a` when unresolvable);
    class names come from the scope-manifest matchers, published by the schema
    package.
  - Checks: `bun run test` (agentic-workflow) exit 0 · 206 suites PASS;
    `bun test` (schema) exit 0 · 1247 pass; `bun run typecheck` exit 0;
    `runner unit-lineage --branch` exit 0; `local-gate --jobs 4 --no-bail` — all
    steps exit 0 except `root-suite`, whose only failure is the pre-existing
    `tests/bench-aot.test.ts` (needs `dist-compile/agentic-workflow`, absent in
    this checkout, fails on the base commit too).
  - Next: final review ladder (coherence review), then the PR + receipt.
