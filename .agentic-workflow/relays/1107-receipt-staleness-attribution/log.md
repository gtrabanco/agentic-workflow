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

## Leg 2 (coherence review)

- 2026-12-21 — leg 2 ran the coherence review of the whole relay result against
  the charter and the unit doc's S1/S2 + O1–O6, and recorded it as `R1` in the
  unit doc's `## Log` (commit `d44525f18`, HEAD). Verdict: clean — no finding in
  the change's own contract.
  - Verified by re-running: S1 resolves to P1–P6 across the three surfaces
    (`review-receipt verify`, `gate-receipt verify`, `audit-pr-gate` blocked
    body); S2 holds (verdict, exit codes and marker bytes computed before
    attribution and never rewritten; `reason` is appended, `attribution: n/a` on
    an unresolvable delta); O1–O6 all `verified`; class names read the
    schema-published `STALENESS_ATTRIBUTION_CLASSES`, never a local literal;
    one batched `git log` walk + one `git diff` per merge parent (no per-path
    spawn); the grouped line plus one attribution line per path.
  - Probed the module myself on throwaway fixture repos (a branch rewriting or
    deleting a main-owned file, a hand-resolved merge) — origin, introducing
    commit, conflict flag and the grouped line all answer as the issue words.
  - Checks re-run: `bun run --cwd packages/agentic-workflow typecheck` exit 0 ·
    `bun test` over the attribution + review-receipt + gate-receipt +
    audit-pr-receipt + scope-manifest suites · 108 pass / 0 fail ·
    `unit-lineage --branch --stage plan` LINEAGE OK · `local-gate --only
    root-suite` exit 0 after `bun run --cwd packages/agentic-workflow
    build:compile` rebuilt the gitignored AOT binary (the leg-1 bench-aot
    failure was the absent binary, not a branch defect; `tests/bench-aot.test.ts`
    passes now) · the offline `local-gate` steps PASS.
  - Root-suite wall was 190 s (over the 180 s local wall, not a failure);
    `docs-generated-projection` and `skill-context-budgets` PASS.
  - Next: open the PR (`Closes #1107`) and post the `/review-change` receipt at
    its head, then `State: Complete`. The branch is 14 commits ahead of
    `origin/main`, unpushed.

## Leg 3 (delivery — PR + receipts)

- 2026-12-21 — leg 3 delivered the unit and closed the relay.
  - **Corpus delta.** The first push was refused by the pre-push gate:
    `corpus-delta-check` measured reviewMarks 249 against a declared 248 at
    `d44525f18` — the leg-2 `R1` review mark was a corpus movement with no
    declared delta. Declared it the way 1102 did:
    `20261221-1107-receipt-staleness-attribution-review-1.json` (`review`,
    `findings: 0`, `reviewMarks: 1`, `f73ddccbd` → `d44525f18`), commit
    `eb43c3613`; the check then answered PASS (expectation 249 = measured 249).
  - **Push + PR.** Pushed `fix/1107-receipt-staleness-attribution` (pre-push
    local-gate PASS, 20 steps, 621 s — over the 180 s wall under load, slowest
    `tests/corpus-delta-check.test.ts` 179 s) and opened PR #1108
    (`Closes #1107`, fix template, evidence pack). Head at open `eb43c3613`.
  - **Delivery records.** Settled the Fixes row via `roadmap fixrow`
    (`done · [#1108](https://github.com/gtrabanco/agentic-workflow/pull/1108)`),
    added `Closes #1107` + `PR:` to the unit doc `## References`, regenerated
    `docs/generated/units.md`, updated `## Next` — commit `951d8c2a2`.
  - **Gate receipt (producer).** `gate-receipt run` at `951d8c2a2` → PASS
    21/0/0, manifest `39d22b15…`; recorded `G1` in the unit doc `## Log`
    (`feeebb68d`), re-ran the producer at `feeebb68d` → PASS, manifest
    `5944f14d…`; refreshed `G1` to name both runs (`8127d643b`), re-ran at
    `8127d643b` → PASS, `gate-receipt verify` answers `current`+`pass`.
  - **Review receipt.** Pushed `8127d643b`; `review-receipt emit --pr 1108
    --head 8127d643bb1fd7307b3d8d196d0e3913acd14743 --scope-base main` →
    `current` at the PR head (scope manifest `f3f43a27…`); `review-receipt
    verify --pr 1108` exit 0, `status: current`.
  - **Baton.** `State: Complete`, `Phase: done`,
    `Review: receipt current at 8127d643bb1fd7307b3d8d196d0e3913acd14743 · pr
    https://github.com/gtrabanco/agentic-workflow/pull/1108`; `relay check`
    PASS.
  - Next: none — the finish line is met.
