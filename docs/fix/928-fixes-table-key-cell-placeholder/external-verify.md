# External verification — 2026-12-11 (unit 928, PR #931)

State binding: base `4d8209dba` (origin/main, which already carries the fix-916
correction batch and its EXTERNAL VERIFY receipt) · head `c3dea63e6` (the six
928 commits: `bfe79f4b2`…`c3dea63e6`). No prior `EXTERNAL VERIFY` block existed
in this unit dir and the 928 unit doc carries no review verdict, so this is a
full verdict, once — scope limited to the delta diff (the 928 change) with the
stability check applied against base. Read-only throughout: no commit, no push,
no branch, no forge mutation, no file edit (a scratch spec-contract probe against
a docblock was applied and immediately reverted byte-identically — disclosed
below). Non-read mutation paths (`roadmap fixrow`) ran only in `mktemp -d`
scratch copies, removed after.

EXTERNAL VERIFY — base: 4d8209dba51e1d2f0e5718536bc58861e3c9c641 · head: c3dea63e6
Blockers: 0
Advisories: 1 — (1) `packages/agentic-workflow/src/roadmap-settle/index.mjs` docblock (the
`Codes (closed set…)` list, ~lines 26–37) enumerates the #916 codes but not the
new `key-placeholder`, so a prose list under the code vocabulary's fence now
names six of the seven codes — the sibling sweep's surviving-mention class,
prose-only (the machine consumers — `codes: ROADMAP_CHECK_CODES` at :180 and the
README rows — are the closed-set surfaces the change does own and they agree);
smallest action: append the `key-placeholder` line to that docblock list in a
correction batch.
Sibling sweep: clean — `ROADMAP_CHECK_CODES` held seven codes at head with all
consumers agreeing (`src/edit/Roadmap.mjs` constant, `src/roadmap-settle/index.mjs`
import, `bin/agentic-workflow.mjs` import, README rows, suite pin, CHANGELOG via
package-versions); no stale `key-moved` code survives in any machine surface
(its only mention is D1's superseded-record prose in the unit doc, which is the
correct carrier); `docs-generate --check` exit 0 (projection current); changeset
lint ok; README 'key-placeholder' count = 2 (both entry-point rows).
Completeness: S1, S2, S3, S4 all resolved — P1–P6 each carry `(Implements: S#)`
with validators re-run green here; obligations O1–O6 all `verified` with
validators re-run green here (O1/O2 the refusal bounds 42/0, O3 13/0 + both
entry points on the verbatim reproducer, O4 seven-code pin + README match +
changeset ok, O5 writer guard probes, O6 live-settle PASS + crate suites green).
Spot check: `bun packages/agentic-workflow/bin/agentic-workflow.mjs roadmap check
docs/fix/928-fixes-table-key-cell-placeholder/SPEC.md` → exit 0 · `verdict PASS` ·
`violations: 0` — matches E8 and the PR's verification table.
Verdict: VERIFIED

Evidence beyond the unit's own E-lines, all run 2026-12-11:

- S2 verbatim reproducer (`| undefined | days-off-request | done | filler |` in a
  `## Fixes` table of a base/head scratch tree): base both entry points exit 0
  PASS; head both exit 1 naming `key-placeholder` at the row's line, settle
  `verdict: FAIL`. The defect reproduces at base and not at head — blocker
  criterion satisfied in reverse (the fix, not a regression).
- Own probes derived from the S1/S4 wording (not the shipped cases): `null` key
  beside a status → `key-placeholder` (exit 1); empty key beside a status →
  `key-placeholder`; a well-formed `[#99](issues/99)` key with an **empty status**
  cell → clean (the AC2 stub-row bound holds — the refusal fires only beside a
  status); a real key with `undefined` in the *slug* cell → `slug-placeholder`,
  not `key-placeholder` (the rules do not overlap); the feature table's `NN`
  column is reachable: the fixes fixture's clean `02` row answers clean.
- Writer guard (S4/AC5, scratch only): base `roadmap fixrow` notes-only update on
  `| [#77](issues/77) | …` → key cell becomes bare `77` (loss reproduced); head
  same payload → `[#77](issues/77)` preserved, notes updated; head with explicit
  `url` → caller's url written (the #684 ceremony contract); head fresh create
  with no url → bare number compose as before (no create-arm regression).
- Suites re-run here: `bun test packages/agentic-workflow/test/roadmap-check.test.mjs`
  42/0; `bun test packages/agentic-workflow/test/edit.test.mjs` 42/0 (bun, exact
  E4's documented node leg also green earlier in the session);
  `bun test scripts/roadmap-settle.test.mjs` 13/0; live `roadmap-settle` exit 0
  `verdict: PASS` (AC6); `phase-lint` on this SPEC `verdict PASS`; changeset lint
  `ok`; live README matches: `rg -c 'key-placeholder' packages/agentic-workflow/README.md`
  = 2 (O4).
- Verifier-process disclosure: a two-line docblock probe appends and reverted in
  `packages/agentic-workflow/src/roadmap-settle/index.mjs` — the working tree
  before and after is byte-identical (`git status` clean).

No fix suggestions beyond the advisory named above; corrections belong to
`/aw-local-apply` under its own bounds.
