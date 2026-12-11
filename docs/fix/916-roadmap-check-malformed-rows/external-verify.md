# External verification — 2026-12-11

Full verdict, once: no prior `EXTERNAL VERIFY` block existed in this unit dir, the
unit doc carries no review verdict, and PR #922 carries no review comment
(verified 2026-12-11 via `gh pr view 922 --comments`). The owner is the external
verifier per the unit's tier verdict; no corrections have landed since the branch
head, so this is the full verdict, not a delta.

Verification performed read-only: no commit, no push, no branch, no forge
mutation, no file edit outside this receipt. The two checkers the change modifies
(`roadmap check`, `roadmap-settle`) are read-only by code review and were also run
only over scratch fixtures (`mktemp -d`, removed after) and the live tree in their
read paths. Base-vs-head differentials ran against a base copy extracted with
`git archive a91802bb6` into scratch (removed after).

EXTERNAL VERIFY — base: a91802bb619a6d54cf3f31d56f113dbb69745e6b · head: 5ee6e2548
Blockers: 0
Advisories: 5 — (1) `packages/agentic-workflow/src/edit/Roadmap.mjs` `checkIndexTable`: a verbatim junk row in a `## Fixes` table (`| undefined | days-off | defined | |`) answers no violation — in the 4-column fixes header the row is width-clean and its `undefined` sits in the key cell (`Issue`), which no new rule reads; out-of-domain for S1–S3 as written (the specs name the slug cell and row width, and S2 is features-only), advisory not blocker; smallest action if ever wanted: extend the placeholder rule to the key column as its own unit. (2) `packages/agentic-workflow/bin/agentic-workflow.mjs` roadmap-check case: doc-comparison violations are appended after the table refusals and the merged list is sorted by line only — two violations on the same line (one table, one doc) order by append and no test pins the interleaving; pre-existing `checkUnitDoc` cases already rely on push order, so this is a pin-strength gap, not an observed wrong output. (3) bun-leg 5s-default timeouts hit the live-spawning suites on a loaded box — `scripts/roadmap-settle.test.mjs`'s live-tree case and three `edit.test.mjs` CLI cases failed at ~5000ms under load, and `scripts/red-first.test.mjs`'s history walk (allowlisted) likewise; reproduced identically at base `a91802bb6` in the scratch copy (base `roadmap-settle` on this tree alone measured 8.1–9.8s against the 5s default; node leg green on both sides, 102/102 crate suites green on both runtimes when the box was idle) — pre-existing load sensitivity, not change-caused; smallest action: an allowlist entry for `scripts/roadmap-settle.test.mjs` (and the `edit.test.mjs` CLI cases) or a documented slower-box bound. (4) pre-existing live `[#873]` duplicate Fixes rows at `docs/ROADMAP.md:301` and `:320` keep `scripts/index-document.test.mjs` red — disclosed in the PR, reproduced at base, left to its own unit; it is the gate's single red. (5) verifier-process, not the change: mid-verification a `git stash pop` executed from this session dropped a pre-existing unrelated stash entry (`WIP on fix/874-typebox-pin-drift`); the apply itself moved no byte ("Already up to date", working tree clean before and after) and the entry was restored byte-identically from the object database — `git stash store` of the exact SHA `c2f2e012ea82f62502e2f7f917e9d1b16bfcc110`, `git rev-parse stash@{0}` now returns it; disclosed per the read-only protocol, tree state provably restored.
Sibling sweep: clean — all six `ROADMAP_CHECK_CODES` references agree on the six-code set (`src/edit/Roadmap.mjs`, `src/roadmap-settle/index.mjs` header+import, `bin/agentic-workflow.mjs` import, `packages/agentic-workflow/README.md` rows, `test/roadmap-check.test.mjs` pin, this unit's SPEC); no stale three-code list survives in `skills/`, `docs/workflow/`, `template/` or `packages/pi-agentic-workflow/`; the `roadmap` help summary carries no code list; `docs-generate --check` PASS (projection current); changeset lint `ok`; contract-text review of every rewritten sentence found no lost qualifier and no flipped modality (the re-pinned vocabulary case is a strengthening: three `includes` → one `deepStrictEqual` over six codes; the exit-contract comment kept its "0/1/2" wording verbatim).
Completeness: S1, S2, S2a, S3, S4, S5 all resolved — every task P1–P6 carries its `(Implements: S#)` with a validator that re-ran green here; obligations O1–O11 all `verified` with validators re-run green here (placeholder bounds, duplicate/no-unit rule, shared-stem legality, short/extra-cell widths, both entry points on the verbatim row, the E8 removed-assertion readback reproduced exactly — 5 removed lines, all the re-pinned case's own, the six-code pin, README match `rg -c 'slug-placeholder' = 2`, changeset lint, crate suites 102/102 on both runtimes, exit contract 0/1/2 and the `--json` envelope fields with the index `path` on table violations).
Spot check: `bun packages/agentic-workflow/bin/agentic-workflow.mjs roadmap check docs/fix/916-roadmap-check-malformed-rows/SPEC.md` → exit 0 · `verdict: PASS` · `violations: 0` — matches E4 and the PR's verification table.
Verdict: VERIFIED

Evidence beyond the unit's own E-lines, all run 2026-12-11:

- S4 verbatim reproducer (`| undefined | 02-days-off-request | defined | |` added
  to a scratch tree's `## Features` table): head `roadmap check` exit 1 naming
  `row-short` and `slug-duplicate` at the junk row's line; head `roadmap-settle
  --root` exit 1 with the same codes; base binary over the same fixture exit 0
  `PASS` for both entry points — the refusal is the only behavioral delta, and the
  base side never reproduced the defect (blocker criterion satisfied in reverse:
  the fix, not a regression).
- Own probes derived from the S-wording (not the shipped cases): `null` slug with
  no status cell → clean; backtick-quoted `` `undefined` `` slug with a status →
  `slug-placeholder`; `undefined` in the summary cell → clean; two `undefined`
  slugs → two `slug-placeholder`, no `slug-duplicate`; a filler row colliding with
  three numbered units sharing a stem → one `slug-duplicate` naming the filler
  line only; empty line, trailing separator row, single-data-row table, escaped
  pipe, and a header without a slug column (short row still caught) all behave as
  the docblock states; violation list is line-sorted and deterministic.
- Live-index probe: 240 `## Features` rows (header incl.), 0 shorter than the
  5-cell header, 9 longer (unescaped pipes), 0 placeholder slugs, duplicate-slug
  groups exactly `174/41`, `227/53`, `758/766` — matches PE-002/PE-003 verbatim.
- `roadmapTableRows` is byte-identical to the projection of
  `roadmapTableRowsWithLines` on both live tables (240/33 rows, order preserved).
- `bun test scripts/roadmap-settle.test.mjs` → 12 pass / 0 fail (box idle);
  `bun test packages/agentic-workflow/test/roadmap-check.test.mjs` → 36/0;
  `bun test scripts/index-document.test.mjs` → 9 pass / 1 fail, the failure the
  `[#873]` duplicate, reproduced identically at base; `bun test
  scripts/cli-coverage.test.mjs`, `scripts/normative-drift.test.mjs`,
  `scripts/structural-sibling-pins.test.mjs` green; `phase-lint` on this SPEC →
  PASS (6/6).
- `bun scripts/local-gate.mjs --no-bail --skip-network --jobs 4` → 165 steps PASS,
  the single red `scripts/index-document.test.mjs`, `root-suite`'s 4 dependents
  skipped — matches the unit's G1 line exactly.
- `packages/agentic-workflow-schema` and `packages/pi-agentic-workflow` node legs
  → 985 and 1291 pass / 0 fail.

No fix suggestions beyond the advisories named above; corrections belong to
`/aw-local-apply` under its own bounds.
