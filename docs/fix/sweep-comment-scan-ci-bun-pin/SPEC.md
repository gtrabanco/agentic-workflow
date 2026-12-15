---
type: fix
scope: standard
---

# sweep-comment-scan-ci-bun-pin

> One-line: the weekly delivery-conditions sweep stops inventing conditions across clause and negation boundaries, its comment scan stops passing a flag `gh` rejects, CI runs the bun the repository pins, and the journal workflow states the credential its PR needs.

```text
doc-provenance@1
written_by: agentic-workflow@5.0.2
schema: @gtrabanco/agentic-workflow-schema@5.0.2
format: unit-doc@2
grammars: {"findings-table":1,"log-kind":1,"obligations":1,"unit-doc":1}
```

## Issue

No forge issue. Local unit, applied inline by the owner's local workflow: the
request reported three red runs by their run ids and asked for investigation and
fix; no issue number was given and none was filed. The directory name carries no
issue number by design — `scripts/docs-generate.mjs`'s `unitDirs()` filters
`/^\d/`, so a non-digit unit dir stays invisible to the roadmap projection
(precedent: `docs/fix/local-f7-progress-log-scan-flake/`,
`docs/fix/local-first-gate/`); no roadmap row exists and none is owed.

- delivery-conditions sweep run — `49402545124`
- publish.yml run — `49418600279`
- the journal workflow's weekly bot PR shows a failed `journal-carrier` run
  (`49418526982` on PR #978, `49200070850` on PR #960)

## Specs

**S1 — The journal PR's other CI fails on the docs/LOGS.md change.**
> When the journal action runs, another CI also fails with an error because a PR is created with changes to `docs/LOGS.md`.

**S2 — The delivery-conditions sweep fails.**
> Delivery conditions fail: run `49402545124`.

**S3 — The publish workflow fails, maybe caused by the delivery-conditions failure.**
> The publish-packages action fails: run `49418600279` (the reporter was unsure whether the delivery-conditions failure caused it).

## Impact

**What consumes this unit's deliverable.** The three red runs are the whole
surface: the weekly `.github/workflows/delivery-conditions.yml` sweep (exit 1 on
a finding or an unresolved citation), the `delivery-conditions` CLI embedded in
`@gtrabanco/agentic-workflow` (whose `extractConditions` / `readCorpus` the
sweep and the close-time guard share), `.github/workflows/publish.yml` and the
other four workflows carrying a `oven-sh/setup-bun` step, and the weekly
`.github/workflows/agentic-workflow-journal.yml` batch PR.

**What this unit consumes.** The issue-process owner's citation rule
(`skills/triage-issue/references/ISSUE_PROCESS.md` § Delivery conditions), the
committed bun pin `.bun-version` (1.4.4), the `oven-sh/setup-bun@v2.2.0` input
`bun-version-file`, the decision D8 of feature 953 (the tsconfig `paths` mapping
is type-lookup only), and the repository's `gh` behaviour measured in scratch.

**What stops being true.** `extractConditions` never crossed a comma and never
noticed a negated phrase, so two live issue bodies produced conditions they do
not state (`#752`'s `waits for, and #444…`, `#710`'s `not covered by PR #689`);
the comment scan called `gh search issues --state all`, a value `gh` rejects, so
it degraded on every live sweep; a `MERGED` PR state read as `OPEN`; CI pinned
bun 1.4.0 while the repository pinned 1.4.4, and bun 1.4.0 applies tsconfig
`paths` at runtime (the publish gate's `nanEmbedRaw` crash); `docs/workflow/SETUP.md`
restated `.bun-version` as the stale literal 1.4.0.

**What must be asked before touching something live.** Creating the repository
secret `JOURNAL_PR_TOKEN` is the owner's action (the workflow reads it when
present and falls back to `github.token`); nothing in this change writes to the
forge.

## Surfaces

- `packages/agentic-workflow/src/delivery-conditions/index.mjs`
- `scripts/delivery-conditions.test.mjs`
- `.github/workflows/agentic-workflow-journal.yml`
- `.github/workflows/publish.yml`
- `.github/workflows/root-suite.yml`
- `.github/workflows/delivery-conditions.yml`
- `.github/workflows/journal-carrier.yml`
- `scripts/release-workflows.test.mjs`
- `skills/triage-issue/references/ISSUE_PROCESS.md`
- `docs/workflow/SETUP.md`

## Retirements

- The hardcoded `bun-version: 1.4.0` in every workflow's `oven-sh/setup-bun`
  step — replaced by `bun-version-file: .bun-version`, the committed pin.
- The `--state all` flag on the comment scan's `gh search issues` call — invalid
  for `search`, valid only for `issue list`; dropped.
- The stale literal in `docs/workflow/SETUP.md` that called 1.4.0 the version
  CI pins.

## Non-goals

- No change to the `delivery-condition@1` phrase table: the published vocabulary
  (`CONDITION_PATTERNS`, the doc's block) is unchanged, so the parity pin holds
  byte-for-byte.
- No template change: `template/.github/workflows/agentic-workflow-journal.yml.example`
  is the generic example for target projects, which ship no `journal-carrier`
  workflow; the token preference is this repository's own workflow's concern.
- No road-map or issue-forge mutation; no push, no PR (the owner decides the
  delivery).
- No fix for the `delivery-conditions` sweep's `--issues-file` truncation or the
  `covered-by` citations naming PR numbers in general: `gh search issues` adds
  `type:issue` (PE-008) and `gh issue list` never returns PRs, so only a cache
  author or a future corpus reader decides that route.

## Risk tier

- **Tier** — `high` · **Task Size** — `understood · contained · resumable-from-diff`
- **Named high-risk item** — `ci` (`.github/workflows/*.yml`) and `publish`
  (`scripts/release-workflows.test.mjs`), from
  `bun packages/agentic-workflow/bin/agentic-workflow.mjs ceremony tier classify --paths …`
  (`E0`): `reason_kind: named-high-risk`. The high tier's `review-change`
  ceremony is substituted by the owner's external verification: this unit is
  applied inline under the owner's local workflow (aw-apply §4 forbids running
  the repo's review machinery on its own surgery), so the diff is handed back.

## Future

- The `JOURNAL_PR_TOKEN` secret is the owner's one-time action: until it exists
  the journal PR still gets GitHub's 0-job startup-failure `journal-carrier` run
  (GitHub's recursion prevention for events a `GITHUB_TOKEN` created) while the
  aggregation itself keeps landing.
- A future corpus reader could teach the sweep to resolve a PR number's state;
  today no live read path puts a PR in the corpus (PE-008), so the `MERGED`
  mapping is the cache-path guard only.

## Future cost

- `CLAUSE_END` and the negation matcher are an extractor rule: a new phrasing
  row joins `CONDITION_PATTERNS` and inherits both automatically; a rule that
  stopped at a stricter boundary would start reporting advisories where a
  condition used to be found — the suite's positive fixtures (`closed as covered
  by #260`, the #301 Spanish comment, multi-cite clauses) pin that direction.
- `bun-version-file: .bun-version` couples every workflow to the committed pin:
  a future bun bump moves one file, never five workflows — and any workflow that
  hardcodes a version again is the drift this suite refuses.

## Applicable tests

- `bun test scripts/delivery-conditions.test.mjs` — the extraction rules, the
  comment-scan fixture and the state mapping.
- `bun test scripts/release-workflows.test.mjs` — the workflow pins (bun pin
  read from `.bun-version`; journal PR token preference).
- `bun test scripts/journal-carrier-ci.test.mjs` — the carrier workflow's
  command parity with the local gate (unchanged).
- `bun test scripts/version-parity-gate.test.mjs` and
  `bun scripts/lint-changeset.mjs` — the release intent for both triggered
  packages.
- `bun packages/agentic-workflow/bin/agentic-workflow.mjs skill-context --documents`
  and `bun packages/agentic-workflow/bin/agentic-workflow.mjs skill-context`
  — the guides and skill references stay inside their budgets.
- `bun test` in `packages/pi-nan-agentic-workflow` under the pinned bun 1.4.4
  — the publish gate's failing step.

## Known pre-existing issues

- The two journal bot PRs #960 and #978 already merged with the red
  `journal-carrier` startup-failure run; the fix changes future PRs only.
- The `delivery-conditions` sweep's `covered-by [260,704]` row on #698 (one
  clause, two cited issues) becomes `[260]` under the comma boundary — the
  second citation was in the next clause, not a regression.
- `docs/workflow/SETUP.md` carried the stale literal `1.4.0` since bun moved to
  1.4.4 (commit `1a50bf8cf`); repaired here because the workflow change makes
  that sentence false.

## Tasks

- P1 — Freeze the failure corpus and simulate the rules in scratch: the 479-issue
  cache sweep under `mktemp -d` (observed `VIOLATION` from `#752` and the
  `#710 → #689` unresolved row), the `gh search issues --state all` rejection,
  the comma/negation simulation landing `PASS` (conditions 36→28, findings 0,
  unjudged 0), and the bun 1.4.0 reproduction of the publish gate's
  `nanEmbedRaw` crash (validator: the `E1`–`E3` receipts and the `PE` table)
  (Implements: S2, S3)
  - Relevant files: (scratch only — no tree change)
- P2 — Land the red tests: the extraction boundary cases, the negation case, the
  `readCorpus` comment-scan fixture (a `gh` shim that rejects `--state all`), the
  `MERGED` state case, the workflow bun-pin case and the journal token
  preference case — observed failing before the implementation (validator:
  `bun test scripts/delivery-conditions.test.mjs` and
  `bun test scripts/release-workflows.test.mjs` exit 1 on the missing
  behaviour) (Implements: S1, S2, S3)
  - Relevant files: scripts/delivery-conditions.test.mjs, scripts/release-workflows.test.mjs
- P3 — Implement: `CLAUSE_END` gains the comma, a negated phrase is skipped,
  `MERGED` maps to `CLOSED`, the comment scan drops `--state all`; every workflow
  reads `.bun-version`; the journal merge step reads
  `secrets.JOURNAL_PR_TOKEN || github.token`; the owner docs (`ISSUE_PROCESS.md`,
  `SETUP.md`) state the rules; the changeset declares both triggered packages
  (validator: the P2 suites exit 0 and the `E` receipts land in `## Log`)
  (Implements: S1, S2, S3)
  - Relevant files: packages/agentic-workflow/src/delivery-conditions/index.mjs,
    .github/workflows/agentic-workflow-journal.yml, .github/workflows/publish.yml,
    .github/workflows/root-suite.yml, .github/workflows/delivery-conditions.yml,
    .github/workflows/journal-carrier.yml, skills/triage-issue/references/ISSUE_PROCESS.md,
    docs/workflow/SETUP.md, .changeset/sweep-comment-scan-ci-bun-pin.md
- P4 — Verify and hand off: touched suites, the live-cache sweep `PASS`, the
  pinned-bun package suite, skill-context budgets and the changeset linter; the
  journal fragment through the writer (validator: the `G` lines in `## Log` exit
  0) (Implements: S1, S2, S3)
  - Relevant files: .agentic-workflow/journal/*, docs/fix/sweep-comment-scan-ci-bun-pin/SPEC.md

### Planning evidence

| id | authority-kind | claim | source | freshness | affected-decision-or-obligation |
|---|---|---|---|---|---|
| PE-001 | file-read | `.bun-version` is `1.4.4`; every workflow with a `oven-sh/setup-bun` step hardcodes `bun-version: 1.4.0` (7 in publish.yml, 1 each in root-suite, delivery-conditions, journal-carrier, agentic-workflow-journal) | `.bun-version`; `rg -n "bun-version" .github/workflows/*.yml` at `c32904988` | verified 2026-12-15 | O4 |
| PE-002 | measured-probe | The publish run's failing step is `cut-prerelease`'s "Gate the cut's packages": `SyntaxError: Export named 'nanEmbedRaw' not found in module '…/src/pi-nan-provider.d.ts'`; reproduced locally under bun 1.4.0 (`bunx bun@1.4.0 test` in `packages/pi-nan-agentic-workflow`), green under 1.4.4 (137 pass) | run 49418600279; scratch reproduction at `c32904988` | measured 2026-12-15 | O4, O5 |
| PE-003 | file-read | Feature 953's decision D8 declares the tsconfig `paths` mapping type-lookup only; bun 1.4.0 applies `paths` at runtime (resolving the `.d.ts`), bun 1.4.4 resolves the real package — so the `paths` map is the right declaration and only the runtime pin is wrong | `docs/features/953-preset-doc-index-embedder-seam/decisions.md`; `bunx bun@1.4.0 -e 'Bun.resolveSync(…)'` probe | verified 2026-12-15 | D1; O4 |
| PE-004 | file-read | `oven-sh/setup-bun@v2.2.0`'s `action.yml` declares the `bun-version-file` input (line 13) beside `bun-version` | `https://raw.githubusercontent.com/oven-sh/setup-bun/v2.2.0/action.yml` | verified 2026-12-15 | D1; O4 |
| PE-005 | measured-probe | The delivery-conditions sweep over the live cache (479 issues) reports `VIOLATION`, 1 finding: `covered-by-open · #752 · the cited #444 is open` (#752 CLOSED, #444 OPEN) | scratch run over `gh issue list --state all --limit 500` saved under `/tmp` | measured 2026-12-15 | O1, O3 |
| PE-006 | file-read | `#752`'s sentence is `…fixture waits for, and #444's SystemOne substrate builds on.` — the extractor's `CLAUSE_END` lacks the comma, so it reads `#444` across the clause | issue 752 body at `c32904988`; `CLAUSE_END` in the module | verified 2026-12-15 | O1 |
| PE-007 | file-read | `#710` carries `not covered by PR #689` (a table row and an out-of-scope line): the anchor matches a negated phrase, and the cited #689 is a MERGED PR the issue corpus never lists → `unjudged: 1` → `UNRESOLVED` exit 1 | issue 710 body; `evaluate` output over the live cache | verified 2026-12-15 | O1, O2 |
| PE-008 | measured-probe | `gh search issues --state all` exits 1 with `invalid argument "all" for "--state" flag: valid values are {open\|closed}`, so the comment scan degraded on every live sweep; `gh search issues` adds `type:issue` and never returns PRs | `gh search issues … --state all` and `gh search issues …` at `c32904988` | measured 2026-12-15 | O2 |
| PE-009 | measured-probe | `gh issue view 689 --json number,state` returns `state: MERGED`; `normalizeEntry` maps any state other than `CLOSED` to `OPEN` | `gh issue view 689` at `c32904988`; `normalizeEntry` in the module | measured 2026-12-15 | O2 |
| PE-010 | measured-probe | The two `journal-carrier` runs on bot PRs (#978 run 49418526982, #960 run 49200070850) are `event: pull_request`, `actor: github-actions[bot]`, `conclusion: failure`, 0 jobs; human PR runs on the same workflow succeed; the journal workflow's `gh pr create` uses `GH_TOKEN: ${{ github.token }}` | GitHub runs API; `.github/workflows/agentic-workflow-journal.yml:117` | measured 2026-12-15 | D2; O6 |
| PE-011 | file-read | `checkJournal` scans the carrier directory only; after aggregation the branch's carrier holds `.gitkeep`, so `journal aggregate --check` passes there — the carrier job would be green if the PR event triggered it | `packages/agentic-workflow/src/journal/aggregate.mjs:215-244` | verified 2026-12-15 | D2; O6 |
| PE-012 | file-read | `contentTriggerPrefixes("packages/pi-agentic-workflow")` includes `skills/` and the package's own tree; `contentTriggerPrefixes("packages/agentic-workflow")` includes `packages/agentic-workflow/` — so both packages need a changeset entry | `scripts/version-parity-gate.mjs:79-93` | verified 2026-12-15 | O8 |
| PE-013 | measured-probe | A scratch copy of the module with the comma clause boundary and the negation skip over the 479-issue cache answers `PASS`: conditions 36→28, findings 0, unjudged 0; removed rows are the six negated ones plus the cross-clause cite, and `#752` stays an advisory | scratch simulation at `c32904988` | measured 2026-12-15 | O1, O3 |
| PE-014 | measured-probe | `ceremony tier classify` over the planned paths answers `high`, `named-high-risk` (`ci`, `publish`) | `E0` | measured 2026-12-15 | Risk tier |
| PE-015 | file-read | `docs/workflow/SETUP.md:143,216` restate `.bun-version` as the literal 1.4.0 while the committed pin is 1.4.4 | `docs/workflow/SETUP.md`; `.bun-version`; commit `1a50bf8cf` | verified 2026-12-15 | O7 |
| PE-016 | file-read | `scripts/delivery-conditions.test.mjs` is offline and deterministic, imports the module at its head, and has no `gh` shim yet; `readCorpus` accepts `ghBin` and `cwd` | `scripts/delivery-conditions.test.mjs`; `readCorpus` signature | verified 2026-12-15 | O2 |

### Obligations

| obligation-id | authority-source | affected-use-case-or-invariant | phase | task | implementation-owner | validator | required-evidence | status |
|---|---|---|---|---|---|---|---|---|
| O1 | S2 | a citation stays inside its clause (comma, sentence punctuation, `)`, newline) and a negated phrase is no delivery condition; positive phrasings keep their citations | P3 | P3 | execute-phase | `bun test scripts/delivery-conditions.test.mjs` exits 0 | `E4` line | verified |
| O2 | S2 | the comment scan calls `gh search issues` with valid flags only, never degrades on the flag, and a `MERGED` state reads as `CLOSED` | P3 | P3 | execute-phase | `bun test scripts/delivery-conditions.test.mjs` exits 0 with the shim case | `E4` line | verified |
| O3 | S2 | the sweep over the 479-issue live cache answers `PASS` (findings 0, unjudged 0) | P4 | P4 | execute-phase | `bun packages/agentic-workflow/bin/agentic-workflow.mjs delivery-conditions --sweep --issues-file <cache>` exits 0 | `G2` line | verified |
| O4 | S3 | every workflow reads the committed bun pin (`bun-version-file: .bun-version`), with no hardcoded version | P3 | P3 | execute-phase | `bun test scripts/release-workflows.test.mjs` exits 0 and `rg -n "bun-version:" .github/workflows/` is empty | `E5` line | verified |
| O5 | S3 | the publish gate's failing suite passes under the pinned bun: `bun test` in `packages/pi-nan-agentic-workflow` exits 0 under 1.4.4 (red under 1.4.0) | P4 | P4 | execute-phase | `bun run test` in `packages/pi-nan-agentic-workflow` exits 0 | `G1` line | verified |
| O6 | S1 | the journal workflow authenticates its PR create/merge with `secrets.JOURNAL_PR_TOKEN \|\| github.token` and states the recursion-prevention reason | P3 | P3 | execute-phase | `bun test scripts/release-workflows.test.mjs` exits 0 with the token case | `E5` line | verified |
| O7 | S2/S3 | the owner docs stop saying what the code no longer does: `ISSUE_PROCESS.md` states the clause and negation rule, `SETUP.md` stops restating a stale bun literal | P3 | P3 | execute-phase | `bun packages/agentic-workflow/bin/agentic-workflow.mjs skill-context --documents` and `bun test scripts/delivery-conditions.test.mjs` exit 0 | `G3` line | verified |
| O8 | S2/S3 | the release intent declares both triggered packages and the changeset linter passes | P3 | P3 | execute-phase | `bun scripts/lint-changeset.mjs` exits 0 and `bun test scripts/version-parity-gate.test.mjs` exits 0 | `G4` line | verified |
| O9 | S1/S2/S3 | the working tree moves only through the named surfaces, no push or PR is made, and the session lands as a journal fragment through the writer | P4 | P4 | execute-phase | `git diff --name-only <branch-point> HEAD` names only this unit's surfaces; `bun packages/agentic-workflow/bin/agentic-workflow.mjs journal aggregate --check` exits 0 | `E6` line | verified |

## Acceptance criteria

| # | Criterion | Proved by |
|---|---|---|
| AC-1 (S2) | `#752`'s sentence yields no `#444` citation and no finding; a negated `not covered by PR #689` yields no condition; positive phrasings keep their cites | the extraction cases in `scripts/delivery-conditions.test.mjs` (red `E4`, green `E4`) |
| AC-2 (S2) | the comment scan's `gh` invocation carries no `--state all`, never degrades on the flag, finds the comment-carried condition, and a `MERGED` state judges as delivered | the gh-shim and `MERGED` cases in `scripts/delivery-conditions.test.mjs` (`E4`) |
| AC-3 (S2) | the sweep over the live 479-issue cache exits 0 with 0 findings and 0 unjudged | `G2` |
| AC-4 (S3) | every workflow's `setup-bun` step reads `.bun-version` and no workflow hardcodes a bun version | the workflow case in `scripts/release-workflows.test.mjs` (`E4`, `E5`) |
| AC-5 (S3) | the publish gate's failing package suite is green under the pinned bun 1.4.4 and red under 1.4.0 | `G1` and `E1` |
| AC-6 (S1) | the journal workflow prefers `secrets.JOURNAL_PR_TOKEN` and documents the recursion prevention; the owner secret is the only pending action | the journal-workflow case in `scripts/release-workflows.test.mjs` (`E4`, `E5`), `D2`, `## Next` |
| AC-7 (S2/S3) | the owner docs state the rules and the release intent declares both packages | `G3`, `G4` |

## Triaged steps

> Local, unpublished workflow: this unit is applied inline by the owner's
> instruction, so `runner unit-route` is not run and this block stays empty by
> design, never by omission (the change is handed back as a diff, not as a lane
> execution).

## Findings

| id | S# / file:line | axis | severity | impact | class | route |
|---|---|---|---|---|---|---|

## Log

- **L1** — 2026-12-15, the request (three red runs, reported in Spanish): S1
  journal action creates a PR whose changed `docs/LOGS.md` makes another CI fail;
  S2 delivery-conditions sweep run `49402545124`; S3 publish run `49418600279`,
  the reporter unsure whether S3 was caused by S2.
- **D1** — 2026-12-15, the publish fix is the runtime pin, not the `paths` map:
  feature 953's D8 declares the `paths` entry type-lookup only; any map that
  satisfies `tsc` is also applied by bun 1.4.0 at runtime (PE-003), so the fix is
  reading the committed `.bun-version` (1.4.4) in CI, leaving the declaration
  untouched.
- **D2** — 2026-12-15, the journal fix is a token preference, not a carrier
  removal: GitHub never runs a `pull_request` workflow for a PR a
  `GITHUB_TOKEN` created, so the only way the carrier check can execute on the
  weekly PR is a credential that is not `GITHUB_TOKEN`. The workflow uses the
  optional `JOURNAL_PR_TOKEN` secret and falls back to `github.token`; the owner
  creates the secret as a one-time action. Removing the carrier workflow would
  drop the human-PR gate (issue #783 S2) and a path filter cannot exclude the
  bot branch because `pull_request` filters the base branch.
- **E0** — 2026-12-15, tier classify: `bun packages/agentic-workflow/bin/agentic-workflow.mjs ceremony tier classify --paths …`
  · exit 0 · `tier: high`, `reason_kind: named-high-risk`, signals `ci`, `publish`.
- **E1** — scratch (to land): bun 1.4.0 reproduction of the publish gate failure.
- **E2** — scratch (to land): the 479-issue cache sweep before the change.
- **E3** — scratch (to land): the comma+negation simulation landing `PASS`.
- **E1** — 2026-12-15, bun 1.4.0 reproduction (scratch): `cd packages/pi-nan-agentic-workflow && bunx bun@1.4.0 test test/embed-transport.test.mjs`
  · exit 1 · `SyntaxError: Export named 'nanEmbedRaw' not found in module '…/src/pi-nan-provider.d.ts'` — the publish gate's failure reproduces; the same file under 1.4.4 is green. Probe: `bunx bun@1.4.0 -e 'Bun.resolveSync("@gtrabanco/pi-nan-provider", …)'` → `src/pi-nan-provider.d.ts` (the tsconfig `paths` map applied at runtime).
- **E2** — 2026-12-15, the live-cache sweep before the change: `evaluate` over the 479-issue cache · `verdict: VIOLATION`, corpus `conditions=36 findings=1 advisories=31 unjudged=1`; the finding is `covered-by-open · #752 · the cited #444 is open` and the unjudged row is `#710 → #689`.
- **E3** — 2026-12-15, the rules simulated in scratch (comma clause end + negation skip) over the same cache · `verdict: PASS`, conditions 36→28, findings 0, unjudged 0; the removed rows are the six negated and the cross-clause cite, and `#752` degrades to an advisory.
- **E4** — 2026-12-15, red-first receipts: `bun test scripts/delivery-conditions.test.mjs` · exit 1 · 4 fail (`#752`, `#710`, `MERGED`, gh-shim) at commit `9bc1e5300`; `bun test scripts/release-workflows.test.mjs` · exit 1 · 2 fail (bun pin, journal token) in the same commit. After the implementation both suites exit 0: delivery-conditions 25 pass / 0 fail, release-workflows 34 pass / 0 fail.
- **E5** — 2026-12-15, `rg -n "bun-version:" .github/workflows/` returns two comment lines only (`bun-version` flag absent everywhere); `rg -c "bun-version-file"` counts 11 steps across 5 workflows; `rg -n "GH_TOKEN" .github/workflows/agentic-workflow-journal.yml` answers `secrets.JOURNAL_PR_TOKEN || github.token`.
- **E6** — 2026-12-15, `bun packages/agentic-workflow/bin/agentic-workflow.mjs unit-doc sweep-comment-scan-ci-bun-pin validate` · exit 0 · `{"ok":true,"violations":[]}`; `git diff --name-only` names only this unit's surfaces.
- **G1** — 2026-12-15, `cd packages/pi-nan-agentic-workflow && bun run test` · exit 0 · 137 pass / 0 fail (11 files) under the pinned bun 1.4.4 — the publish gate's failing step is green at the pin (O5).
- **G2** — 2026-12-15, `bun packages/agentic-workflow/bin/agentic-workflow.mjs delivery-conditions --sweep --issues-file /tmp/issues-cache.json --root .` · exit 0 · `verdict PASS`, corpus `issues=479 text-units=519 conditions=28 findings=0 advisories=26 unjudged=0` (O3).
- **G3** — 2026-12-15, `bun packages/agentic-workflow/bin/agentic-workflow.mjs skill-context` · exit 0 · `PASS context budgets: 39 skills`; `… skill-context --documents` · exit 0 · `PASS context documents: 9 budgeted documents` (O7).
- **G4** — 2026-12-15, `bun scripts/lint-changeset.mjs` · exit 0 · `ok sweep-comment-scan-ci-bun-pin.md` plus every pre-existing file; `bun test scripts/version-parity-gate.test.mjs` · exit 0 · 53 pass / 0 fail (O8).
- **G5** — 2026-12-15, `cd packages/agentic-workflow && bun run test` (schema build + the crate's full per-file suite) · exit 0 · 112 PASS files / 0 FAIL; the delivery-conditions consumer `test/runner.dispatch.test.mjs` included.
- **G6** — 2026-12-15, `bun test scripts/journal-carrier-ci.test.mjs` · exit 0 · 6 pass / 0 fail — the carrier workflow's command parity is untouched by this change.

## Next

- The owner's external verification of this diff (the branch is local; the owner
  decides push/PR).
- The owner creates the repository secret `JOURNAL_PR_TOKEN` (fine-grained PAT
  with `contents: write` and `pull-requests: write`) so the weekly journal PR's
  `journal-carrier` check runs and passes instead of GitHub's startup failure.

## References

- `skills/triage-issue/references/ISSUE_PROCESS.md` § Delivery conditions — the
  owner of the recognisable phrasings and the citation rule.
- `docs/features/953-preset-doc-index-embedder-seam/decisions.md` D8 — the
  `paths` mapping is type-lookup only.
- `packages/agentic-workflow/src/journal/aggregate.mjs:215-244` — the carrier
  check `journal-carrier.yml` runs.
- GitHub docs, "Triggering a workflow": events created with `GITHUB_TOKEN` do
  not create new workflow runs (predictable recursion guard), exceptions
  `workflow_dispatch` and `repository_dispatch`.

## Branch

`fix/sweep-comment-scan-ci-bun-pin` — local branch off `main` (`c32904988`), no
push yet; the owner decides the delivery (push/PR or inline fold).

## Depends on

none — the three runs are independent; S3's suspicion that S2 caused it was
checked and disproved (different workflows, different root causes).

## Regression scope

`delivery-conditions` extraction and corpus read (both pinned by
`scripts/delivery-conditions.test.mjs`); the five workflows carrying a
`setup-bun` step; the journal workflow's merge step; the owner docs
(`ISSUE_PROCESS.md`, `SETUP.md`). The published `delivery-condition@1` table and
`CONDITION_PATTERNS` are unchanged, so the parity test holds.
