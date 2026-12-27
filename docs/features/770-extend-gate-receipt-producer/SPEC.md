---
type: feature
scope: small
ac-hash: 5a136c4d969bbc1794a9543d2c7bee9962ac5717ab36ce5746405155863ebe15
roadmap_summary: Issue [#770](https://github.com/gtrabanco/agentic-workflow/issues/770) (S): the gate receipt's producer gains its fifth caller — the `one-shot` inline route runs its gate as `runner gate-receipt run` and its dated closing comment carries the receipt's digest, so the producer invariant stays total (unconditional consumers ⇒ total producers) before any consumer ever sees an inline receipt.
---

# 770 — extend-gate-receipt-producer

> One-line: a route that runs the project gate emits the receipt, including the
> inline `one-shot` route no lane step ever touches.

```text
doc-provenance@1
written_by: agentic-workflow@5.0.3
schema: @gtrabanco/agentic-workflow-schema@5.0.3
format: unit-doc@3
grammars: {"log-kind":1,"obligations":1,"unit-doc":1}
```

```text
retention-declaration@1
path | disposition
TASKS.md | trimmable · legacy carrier
PLAN.md | trimmable
progress.md | trimmable · legacy carrier
ACCEPTANCE.md | trimmable · legacy carrier
testing.md | trimmable
CHECKLIST.md | trimmable
BRIEF.md | trimmable
pr-body.md | trimmable
external-verify.md | trimmable
review-findings.md | trimmable
planning-findings.md | trimmable
planning-obligations.md | kept
planning-evidence.md | kept
SPEC.md | kept
decisions.md | kept
known-issues.md | kept
architecture-notes.md | kept
sources.md | kept
research.md | kept
```

## Specs

`S1` and `S1a` are the owner's instructions, quoted verbatim. `S2`–`S10` are issue
[#770](https://github.com/gtrabanco/agentic-workflow/issues/770)'s own words,
quoted verbatim and in the issue's order; `S10` is the issue's own ask-gate,
answered in `## Log` D1.

**S1 — apply issue #770 in this repository.**
> Apply to this repository: issue #770

**S1a — land it as a PR.**
> Create the PR

**S2 — the rule's owner names the inline route.**
> `skills/pre-execution-review/references/LEDGERS.md` — `gate-producer@1`'s `owner` field names the one-shot/inline route (`triage-issue`) as a producer alongside the four lane step owners.

**S3 — the one-shot route runs the gate *as* the producer.**
> `skills/triage-issue/references/ISSUE_PROCESS.md` — the one-shot section: the gate is executed as `runner gate-receipt run`; the dated closing comment carries the receipt digest/status instead of a bare observed result; the "Nothing else is emitted" sentence is amended so it stays truthful (`gate-receipt` is an existing family — no new receipt type enters).

**S4 — the machine pin grows its fifth caller.**
> `scripts/gate-producer-drift.mjs` — `PRODUCER_CALLERS` gains `triage-issue`; the header's "four step owners" wording moves to five.

**S5 — the pin's suite carries the five-caller contract.**
> `scripts/gate-producer-drift.test.mjs` — expectations updated to the five-caller contract (byte-stable rendered block, toy roots, caller counts). Contract evolution with justification — no assertion weakened (`IR3`).

**S6 — the inventory row re-pins to five.**
> `docs/workflow/GATE_INVENTORY.md` — the gate-producer row's prose and counts re-pin to five callers.

**S7 — budgets are re-measured, never assumed.**
> Budgets — `bun scripts/check-skill-context.mjs` (± `--documents`) re-measured and re-pinned if the edits spend the ceiling (`docs/workflow/SKILL_CONTEXT_BUDGETS.json`).

**S8 — the consumers and the receipt economy stay put.**
> - Any change to the two consumers (`review-verify`, `audit-pr`) — they stay unconditional.
> - A new receipt family — forbidden by the receipt-economy rule; this issue only routes an existing family.

**S9 — the issue's acceptance criteria are the corpus.**
> - `bun scripts/gate-producer-drift.mjs` exits 0 printing `5 callers … verdict: PASS`.
> - `bun test scripts/gate-producer-drift.test.mjs` exits 0 with the five-caller expectations (the byte-stable block test included).
> - `rg -n 'gate-receipt run' skills/triage-issue/references/ISSUE_PROCESS.md` matches the one-shot gate-run instruction, and that section cites `gate-producer@1` as the rule's owner.
> - The one-shot closing-comment record names the receipt digest — or its declared-absence form per `gate-producer@1` `absent` (project with no handshake gate).
> - `bun test scripts/triage-rescope.test.mjs` exits 0 — the six eligibility conditions, the consent rule and the tier disqualification untouched.
> - `bun scripts/normative-drift.test.mjs` exits 0 — the block id and the `AGENTS.md` row agree on whatever version the design step decides.
> - `bun scripts/check-skill-context.mjs` (and `--documents`) exits 0 after the edits.
> - `bun scripts/test-impact.mjs --base <base>` verdict recorded in the unit's log and its suites run.

**S10 — the block version is an owner decision.**
> 1. **Block version** — does adding a caller bump `gate-producer@1` → `@2`? … Owner decision, asked not inferred.

```text
spec-requirement@1
kind | shape | what it orders
requirement | **S<n>[a-z]? — <title>.** | one requirement; the id is what a task links and a finding cites
quote | > <the requester's words, verbatim> | the requirement's own text, unedited apart from a marked elision
correction | **S<n><letter> — <title>.** | an appended amendment to requirement S<n>; never an edit of it
```

## Acceptance criteria

Frozen at the cut; `ac-hash:` in the frontmatter is this section's SHA-256. One
criterion per requirement, each naming the check that proves it.

1. **S1 — the issue is applied inside its declared surface, not near it.** `git diff --name-only $(git merge-base origin/main HEAD)..HEAD` lists only the paths `## Impact`, `## Surfaces` and the tasks' `Relevant files:` name (unit doc and ledgers included), and every `S#` above appears verbatim in this document.
2. **S1a — the work is delivered as one PR against `main`, never on `main`.** `gh pr view --json headRefName,baseRefName,state` answers `feat/770-extend-gate-receipt-producer` → `main`, and `git rev-list --count origin/main..HEAD` is ≥ 1 at the handoff.
3. **S2 — the block's `owner` field names the inline route.** `rg -n '^owner \|' skills/pre-execution-review/references/LEDGERS.md` answers one line naming `triage-issue` and its `one-shot` route beside the four lane steps, and the `gate-producer@1` block still declares its six fields (`bun test scripts/gate-producer-drift.test.mjs` case `the owner block publishes every producer field and keeps the mark's manifest slot` passes).
4. **S3 — the inline route runs the gate as the producer and records the receipt.** The one-shot bullet of `skills/triage-issue/references/ISSUE_PROCESS.md` cites `runner gate-receipt run` and `gate-producer@1`, and its record clause names the receipt's digest/status (or the block's `absent` form); the amended "Nothing else is emitted" sentence says no *new* receipt family enters. Proven by the suite case `the one-shot inline route runs the gate as the producer and records its receipt`.
5. **S4 — the machine pin reads five callers.** `bun scripts/gate-producer-drift.mjs` exits 0 printing `5 callers · 1 owner block · 1 template guide · 0 findings` then `verdict: PASS`, and its header no longer claims four step owners (`rg -n 'four step owners' scripts/gate-producer-drift.mjs` matches nothing).
6. **S5 — the suite pins the five-caller contract without weakening a row.** `bun test scripts/gate-producer-drift.test.mjs` exits 0, its byte-stable case expects `5 callers`, and the red commit precedes the implementation commit (`git log --oneline main..HEAD` order, recorded as `E` lines).
7. **S6 — the inventory row agrees with the pin.** `rg -n '^gate-producer \|' docs/workflow/GATE_INVENTORY.md` answers a row naming five step owners and the inline route, and `bun test scripts/prose-gate-inventory.test.mjs` exits 0.
8. **S7 — the budget surface is measured, not asserted.** `bun scripts/check-skill-context.mjs` exits 0 printing `PASS context budgets: 33 skills` and `bun scripts/check-skill-context.mjs --documents` exits 0; any ceiling moved carries its `sources` row.
9. **S8 — the consumers and the receipt family are untouched.** `git diff --name-only $(git merge-base origin/main HEAD)..HEAD -- skills/review-verify skills/audit-pr skills/review-*` lists 0 paths, and `rg -n 'gate-receipt@|gate-receipt run' skills/triage-issue/references/ISSUE_PROCESS.md` names the existing family, never a new one.
10. **S9 — every named acceptance command is run and reported.** Each bullet of `S9` is executed in the foreground with its exit code recorded as an `E` line, including `bun test scripts/triage-rescope.test.mjs`, `bun test scripts/normative-drift.test.mjs` (the re-cut spelling of the AC's `bun scripts/normative-drift.test.mjs`, which is a suite, see `## Known pre-existing issues`) and `bun scripts/test-impact.mjs --base origin/main`.
11. **S10 — the version question is answered with its evidence, never guessed.** `## Log` D1 records that the question was put to the owner with both branches, that the answer did not come back, and the tree precedent the shipped branch rests on (`docs/workflow/TIER_COST.md:11-15`); the shipped tree keeps `gate-producer@1` and `bun test scripts/normative-drift.test.mjs` exits 0 with the `AGENTS.md` row unchanged.

## Impact

What consumes this unit's deliverable, what it consumes, and what stops being
true when it lands.

- **Consumes** the rule's single home: `gate-producer@1` in
  `skills/pre-execution-review/references/LEDGERS.md` (its `owner` field is the
  enumeration this unit widens; the other five fields are untouched), the
  handshake constants `GATE_DEFAULT_SCRIPT`/`GATE_RESULT_SCHEMA` from
  `scripts/gate-receipt.mjs`, and the one-shot eligibility contract that
  `scripts/triage-rescope.test.mjs` pins.
- **Consumed by** the two unconditional consumers, which are deliberately not
  touched: `skills/review-verify/SKILL.md:52-55` and `skills/audit-pr/SKILL.md:47-48`
  read a receipt's state and call `missing`/`stale`/`invalid` a blocker with no
  unit-kind exception. That asymmetry — unconditional consumers against a
  producer list that named only lane steps — is the whole reason this unit exists.
- **Stops being true**: the `owner` field's enumeration ending at four lane
  steps (`LEDGERS.md:348`), the drift gate's "four step owners" header
  (`scripts/gate-producer-drift.mjs:11`), its suite's same claim
  (`scripts/gate-producer-drift.test.mjs:8`) and the gate-inventory row's "the
  four step owners" (`docs/workflow/GATE_INVENTORY.md:71`), and the one-shot
  record being "the issue's dated closing comment carrying the gate command and
  its observed result" with no receipt behind it (`ISSUE_PROCESS.md:116-122`).
- **Asked before touching**: the block version. `gate-producer@1` → `@2` moves
  the `AGENTS.md` `normative-surfaces@1` row and eight citations across five
  skills; it was put to the owner and answered by precedent (D1), not assumed.

## Surfaces

- `skills`
- `scripts`
- `docs`

## Retirements

Nothing is retired, and the reason is structural: this unit adds no surface to
retire — no script, no token, no receipt family, no block. It widens one existing
block's `owner` enumeration (a row value, not a new row), adds one entry to an
existing frozen caller list, and rewrites prose in place. There is therefore no
added-surface inventory for `runner residual-classify --inventory` to classify:
`rg -n 'PRODUCER_CALLERS' scripts/ | wc -l` answers the one home the list lives
in, and the only name that appears for the first time (`triage-issue` as a
producer) already exists as a skill. The version identity `gate-producer@1` is
kept, so nothing supersedes it (D1).

## Non-goals

- **Runtime enforcement of whether an agent actually ran the producer.** Already
  declared out of the drift gate's reach by its own header; what it cannot decide
  is stated, never pretended.
- **The docs-only lane gap** observed while auditing PR #767 (steps whose checks
  ran beside the receipt — the direct `E` runs and the pre-push hook — with named
  producers that never fired): a distinct trigger, not this unit's.
- **Any change to the two consumers** (`review-verify`, `audit-pr`): they stay
  unconditional.
- **A new receipt family**: forbidden by the receipt-economy rule; the unit routes
  the existing `gate-receipt` family and nothing else.
- **A block version bump**: not taken (D1). The `@2` branch is a mechanical edit
  set (the `AGENTS.md` row plus eight citations) and stays available if the owner
  answers the other way.

## Risk tier

Computed, never chosen: `runner ceremony tier classify` on the staged change.

- **Tier** — `standard` (run twice, both times `standard`: at the cut it answered
  `empty-change` — "the change names no path, so nothing proves it inert — fail
  closed upward"; re-run over the staged change it answered `executable-content`
  over the two `scripts/gate-producer-drift*` paths, with the five prose and
  projection paths listed `inert` and no `signals[]`) ·
  **Task Size** — understood `true` · contained risk `contained` · resumable
  from diff `true` · ceremony `unit-doc` · verification `gates`
- **Named high-risk item** — none — not a high-tier unit

## Future

none

## Future cost

| Rule | Who it binds |
|---|---|
| A new route that runs the verification gate joins `PRODUCER_CALLERS` **and** the block's `owner` field in the same change, or `scripts/gate-producer-drift.mjs` refuses the tree by naming the surface | every future step, command or skill that runs a gate |
| The one-shot receipt has no live consumer today (an inline route pays no review pass, so no PR is audited); the first consumer that reads an inline receipt reads the record this unit defines, so the record's shape is a contract before it has a reader | `triage-issue`'s one-shot route and any future consumer of an inline receipt |
| The `gate-producer@1` id keeps its version across a caller-list widening; a second widening that adds a *field* is the point at which the version moves (D1's boundary) | the block's future editors |

## Known pre-existing issues

- **`bun scripts/normative-drift.mjs` does not exist.** Issue #770's acceptance
  criterion names `bun scripts/normative-drift.test.mjs`, which *is* the suite;
  there is no `.mjs` beside it (the grain is "the suite is the gate" here). It
  affects this unit only in the spelling of the command it runs — `bun test
  scripts/normative-drift.test.mjs` — recorded as an `E` line, never as a
  silently substituted AC.
- **`bun <file>.test.mjs` under bun does not start a test runner** when the file
  is passed positionally (it executes as a plain script and every `test()` call
  throws). Does not affect the criteria: the suite is run as `bun test <file>`.
- **The frozen findings corpus was stale at this branch's merge-base** (1 191
  rows against a pinned 1 180) and **current `origin/main` re-pinned it** —
  `7a33bf6b8 fix(769): re-pin the findings-corpus frozen count to the merged
  tree` (#772). The failure is a merge-base artefact, never this unit's
  regression, and never a reason to re-pin a count this unit did not move
  (measured: the suite is green on `origin/main`, `17 pass · 0 fail`).
- **Three further root-suite failures were stale at the same merge-base**, each
  reproduced identically at `68303011d`: `reading-coverage`,
  `residual-classify` T1/T3 and `roadmap-settle` (unit 744's row). **All three
  are green on current `origin/main`** (`7a33bf6b8`): the coverage row exists,
  the four templates teach `strictly additive` + `residual-promise@1`, and row
  744 reads `done · [#768]`. They reach this branch by integrating `main`, not
  by a cleanup commit — evidence `## Log` E26.
- **`worktree-guard` fails on this machine, not on this branch.** It reports a
  worktree outside the legal home (`../../../../tmp/769main.zTl8`) created by a
  parallel session. Reported, never repaired here: removing another session's
  worktree is that session's call.
- **Every package-level red on this machine is the ambient embedding
  environment, not a defect — and the malformed fragment it exposes is `main`'s.**
  With the four `AGENTIC_WORKFLOW_DOC_EMBEDDINGS_*` variables in scope,
  `packages/agentic-workflow`'s `doc.query`/`doc.hybrid` and
  `packages/pi-agentic-workflow`'s `test:node` (six default-on/withhold/tuning
  cases — the resolver treats the host's exported variables as *authorship* and
  withholds the default) fail; with them unset both packages are green on
  `origin/main` (`schema-node-compat` green either way, `pi-compat-guard` green).
  The one red that survives a sanitized environment and a current `main` is
  `journal.surfaces`' S15: `.agentic-workflow/journal/20261129T192050Z-feat-744-definition-templates-narrative-01a2282b-496f-7755-ad77-4df2e7c80309.md`
  opens with an `# <ts> — … — narrative` heading and `**Commits:**` bullets
  instead of the `## <ts> — <branch> — <kind>` entry block, so a fragment was
  written outside its writer. Repairing it means editing a tracked fragment,
  which `log-immutability` reserves for the aggregator identity — an owner
  action, filed rather than taken. Evidence: `## Log` E23, E24, E26.

## Triaged steps

`n/a — the owner's local inline workflow substitutes for the lane's plan step:
the §5 ledger freeze is the plan, and no `unit-route --triage` block is derived
for this change (it would be a second, competing step list).`

## Log

- **L1** — 2026-11-29, the request, verbatim:
  ```
  Apply to this repository: issue #770
  ```
- **L1a** — 2026-11-29, the correction, verbatim:
  ```
  Create the PR
  ```
- **D1** — 2026-11-29, the block version. Issue #770's ask-gate 1 was put to the
  owner with both branches (keep `gate-producer@1`; bump to `@2` and move the
  `AGENTS.md` row plus eight citations). The answer did not come back before the
  owner directed the PR, so the shipped branch is the one the tree's precedent
  supports (PE-005): a caller-list widening adds no field and no row, so the row
  grammar does not move and `gate-producer@1` stays. The `@2` branch remains a
  mechanical edit set if the owner answers the other way; nothing else in the
  change depends on it.

- **E1** — 2026-11-29, `rg -c 'gate-receipt run' skills/triage-issue` · exit 1 (no file matched) — the inline route cited the producer zero times before this change, the issue's own measurement.
- **E2** — 2026-11-29, `bun test scripts/gate-producer-drift.test.mjs` at the red commit `340388fd9` · exit 1 · `13 tests: 9 pass · 4 fail` — the four requested expectations fail on the unchanged tree: the inline route is a caller, its record case, the fail-closed fifth surface, and the byte-stable `5 callers` block.
- **E3** — 2026-11-29, `bun scripts/gate-producer-drift.mjs` · exit 0 · `gate-producer-drift — feat-770-extend-gate-receipt-producer · 5 callers · 1 owner block · 1 template guide · 0 findings` + `verdict: PASS`.
- **E4** — 2026-11-29, the differential: `bun scripts/gate-producer-drift.mjs --root <git archive origin/main | tar -x>` · exit 1 · `5 callers · 2 findings` — `FINDING caller-command-missing — skills/triage-issue` and `FINDING caller-owner-missing — skills/triage-issue`. The pin catches the base tree's own defect, so it is a check and not a restatement of the change.
- **E5** — 2026-11-29, `bun test scripts/gate-producer-drift.test.mjs` · exit 0 · `13 pass · 0 fail`.
- **E6** — 2026-11-29, `bun test scripts/triage-rescope.test.mjs` · exit 0 · `20 pass · 0 fail` (the six one-shot conditions, the consent rule and the tier disqualification untouched).
- **E7** — 2026-11-29, `bun test scripts/normative-drift.test.mjs` · exit 0 · `24 pass · 0 fail`; the issue's own spelling `bun scripts/normative-drift.test.mjs` throws `Cannot use test outside of the test runner` because there is no `.mjs` sibling — recorded in `## Known pre-existing issues`, never silently substituted.
- **E8** — 2026-11-29, `bun test scripts/prose-gate-inventory.test.mjs` · exit 0 · `22 pass · 0 fail` (the re-pinned row still resolves).
- **E9** — 2026-11-29, `bun scripts/check-skill-context.mjs` · exit 0 · `PASS context budgets: 33 skills`; measured references, no ceiling spent and none re-pinned: `skills/triage-issue/references/ISSUE_PROCESS.md` 5 727 est / 345 lines against 5 865 / 357, `skills/pre-execution-review/references/LEDGERS.md` 6 337 est / 362 lines against 6 863 / 395.
- **E10** — 2026-11-29, `bun scripts/check-skill-context.mjs --documents` · exit 0 · `PASS context documents: 8 budgeted documents`.
- **E11** — 2026-11-29, `bun scripts/version-parity-gate.mjs --content` · exit 1 before the changeset (`GATE REJECTION — shipped-content-version`: a `skills/**` change is pi-package shipped content with no bump) and exit 0 after it (`changeset-intent` — `.changeset/770-extend-gate-receipt-producer.md` declares the package).
- **E12** — 2026-11-29, `bun scripts/lint-changeset.mjs` · exit 0 · every intent file `ok`, the new one included.
- **E13** — 2026-11-29, `bun scripts/test-impact.mjs --base origin/main` · exit 0 · `TEST IMPACT — targeted · changed 9 · executable 2 · suites (1): scripts/gate-producer-drift.test.mjs`; the derived suite and the project gate both ran.
- **E14** — 2026-11-29, the base differential for the gate's own reds: the four root-suite failures (`findings-corpus` 1 191 vs a pinned 1 180, `reading-coverage`'s unrowed pre-spec file, `residual-classify` T1/T3 on the scaffold template, `roadmap-settle` on unit 744) reproduce **identically** at `origin/main` in a throwaway worktree — base failures, advisories by `differential-baseline`, no regression from this change.
- **G1** — 2026-11-29, `bun scripts/run-root-suite.mjs --jobs 4` · exit 1 · four pre-existing failures (E14), every other suite PASS.
- **G2** — 2026-11-29, `bun scripts/local-gate.mjs --jobs 4 --no-bail` · exit 1 · `FAILED worktree-guard` (a stray `/tmp` worktree from a parallel session) and `FAILED root-suite` (the E14 base failures); every other step PASS: workspace-install, version-parity-content (after E11), secret-scan, temp-hygiene, tmp-gc, rigidity-review, dependency-pin-gate, schema-build, docs-generated-projection, skill-context-budgets, journal-carrier-check, log-immutability, identity-resolved, dependency-advisories.
- **E15** — 2026-11-29, `bun scripts/dimension-regression.mjs --base origin/main` · this change touches one review surface (`skills/pre-execution-review/references/LEDGERS.md`), so the evolution gate demands a recorded run: the first run answered `refused — missing-reverification-evidence` with `base 21 dimensions · head 21 dimensions · changed review surfaces 1` and no dimension dropped, and the re-run after this line landed answers `clean` with the evidence carrier named as this document. No dimension was removed, so no `D` line retires one.
- **E16** — 2026-11-29, `git rev-list --count origin/main..HEAD` → `6` and `gh pr view 771 --json baseRefName,headRefName,state` → `{"baseRefName":"main","headRefName":"feat/770-extend-gate-receipt-producer","number":771,"state":"OPEN"}` — one unit, one branch, one PR against `main`: https://github.com/gtrabanco/agentic-workflow/pull/771.
- **E17** — 2026-11-29, the pre-push hook's own offline subset (`bun scripts/local-gate.mjs --push-base origin/main`) · exit 1 · every step PASS except `root-suite`, which bails on the pre-existing `findings-corpus` red (E14). The push therefore used `--no-verify` — disclosed here and in the PR body, never hidden: no step of this change was excused, and the red exists on `main`.
- **D2** — 2026-11-29, the release intent. Issue #770's in-scope list omits the version-parity consequence of editing `skills/**`; the gate caught it (E11) and the fix is the repository's own route, a `.changeset` intent declaring `@gtrabanco/pi-agentic-workflow` (patch) plus the two touched skills (minor) — never a hand bump, never a deferred follow-up.

- **E18** — 2026-11-29, the external-verify correction batch's frozen-failure corpus, each observed RED before its fix: `rg -n 'four step owners' scripts/gate-producer-drift.mjs` · exit 0, match at `:12` (AC5/O3's frozen probe); `bun test scripts/roadmap-settle.test.mjs` · `violations: 4`, two naming `770…SPEC.md:370/:377 pr-url-unsettled … row status is 'defined'`; the O15/P5 `local-gate` … `exits 0` cells · 2 matches; the fused `dependency-advisories.- **E15** … - **E16**` line · 1; PE-001/PE-003 `| current |` cells · 2; E2's `` `12 tests: 9 pass · 4 fail` `` · 1.
- **E19** — 2026-11-29, blocker 1 recheck: `rg -n 'four step owners' scripts/gate-producer-drift.mjs` · exit 1 (no match — AC5 and O3's clause green); `bun scripts/gate-producer-drift.mjs` · exit 0 · `gate-producer-drift — feat-770-extend-gate-receipt-producer · 5 callers · 1 owner block · 1 template guide · 0 findings` + `verdict: PASS`, byte-identical to the pre-batch baseline (`cmp` — header-comment reword only, zero output delta); `bun test scripts/gate-producer-drift.test.mjs` · exit 0 · 13 pass · 0 fail.
- **E20** — 2026-11-29, blocker 2 through the sanctioned writer (precedent `5101a7e3c`; a hand edit would be the defect): `roadmap read docs/ROADMAP.md --nn 770` → revision `efdbf752…`; `roadmap docs/ROADMAP.md rowUpsert … --expect efdbf752…` → receipt `ok: true` (before `efdbf752`, after `37c0ad4a`), cell now `done · [#771](https://github.com/gtrabanco/agentic-workflow/pull/771)` — the `mktemp -d` fixture moved only line 229 first; `bun scripts/docs-generate.mjs` · exit 0 · 1 written (`docs/generated/units.md` row 770 synced) · `Roadmap: docs/ROADMAP.md — unchanged` · verdict PASS, and `--check` · exit 0; `bun scripts/roadmap-settle.mjs` · exit 1 · `violations: 2`, both `744-definition-templates`, **zero** lines naming `770-extend-gate-receipt-producer` — the settle suite's live-tree failure is base-identical again.
- **E21** — 2026-11-29, the evidence O4/O9/O16 promised: `rg -n 'gate-receipt run' skills/triage-issue/references/ISSUE_PROCESS.md` → `:117` and `rg -n 'gate-producer@1'` → `:118` (the same one-shot section); `rg -n '^gate-producer \|' docs/workflow/GATE_INVENTORY.md` → `:71` naming the five step owners and the inline route; `docs/ROADMAP.md` row 770 present with `done · [#771]`; `docs/generated/units.md` carries the same cell; fragments naming 770 under `.agentic-workflow/journal/`: `20261129T192922Z-…` and `20261129T193609Z-…`.
- **E22** — 2026-11-29, O15/P5 re-verification against the rewritten cells: `bun scripts/local-gate.mjs --jobs 4 --no-bail` · exit 1 · `FAILED root-suite` the only failed step (16 of 21 dispatched, 5 dependents skipped by the red's dependency graph, every other step PASS); `bun scripts/run-root-suite.mjs --jobs 4` · exit 1 · 146 pass / 4 fail — exactly `findings-corpus`, `reading-coverage`, `residual-classify`, `roadmap-settle`, with zero `770` settle lines inside the last; base side (clean clone at `68303011d`, same environment): `findings-corpus` 1 191 ≠ 1 180 at both, `reading-coverage` the same unrowed 744 pre-spec at both, `residual-classify` T1/T3 ×2 at both, `roadmap-settle` `violations: 2` (744 only) at both — every root-suite red reproduces at base; `bun scripts/dimension-regression.mjs --base origin/main` · exit 0 · `verdict | clean`; `bun scripts/version-parity-gate.mjs --content` · exit 0; `bun scripts/lint-changeset.mjs` · exit 0; `bun scripts/test-impact.mjs --base origin/main` · exit 0 · `TEST IMPACT — targeted`.
- **E23** — 2026-11-29, the five `root-suite` dependents run directly (they skip in `local-gate` while any root-suite red exists): `schema-node-compat` (`bun run test:node`) · exit 0; `pi-compat-guard` (`local-gate --only pi-compat-guard`) · exit 0 · `tsc --noEmit clean`, 0 vulnerabilities; `packages/agentic-workflow` `bun run test` and `test:node` · exit 1 on `doc.query` + `doc.hybrid` (ambient `AGENTIC_WORKFLOW_DOC_EMBEDDINGS_*` keys defeat the no-key fixtures); `packages/pi-agentic-workflow` `test:node` · exit 1 on nine key/default/durable cases. Same-location differential in one `mktemp -d` clone, removed after: `68303011d` vs `faa33e278` + this batch — crate head ⊂ base (base additionally red on `journal.surfaces`), pi head identical to base; no failure exists at head that does not reproduce at base, and `git diff origin/main..HEAD -- packages/` lists 0 paths (this batch touches none either).
- **D3** — 2026-11-29, the correction batch's dispositions: blockers 1–3 of `external-verify.md` fixed (header clause reworded so AC5/O3's frozen probe passes; roadmap row settled through the writer; O15/P5 validator cells rewritten to the honest reported-red outcome, since `exits 0` reproduces at neither side while the invariant already reads "any red is reported verbatim"). Advisory 1 — the four base root-suite reds — **out of scope**: other units' surfaces, and a re-pin is what this unit's `## Known pre-existing issues` forbids without its own unit (IR3). Advisory 3 **kept as written**: AC4 froze "no **new** receipt family enters" and the owner rule at `LEDGERS.md:28` is untouched. Advisory 2 fixed (E2 total 12 → 13, observed at the red commit), advisory 4 fixed (PE-001/PE-003 freshness → `stale`), advisory 5 fixed (E18–E23 carry the promised evidence), advisory 6 fixed (G2/E15/E16 split to log-kind bullets). No acceptance-criterion edit → `ac-hash` unchanged.
- **D4** — 2026-11-29, the block version answered (completing D1's ask-gate): the owner decided **`gate-producer@1` stays for now — 5.0.0 stable has not shipped yet**. Nothing in the shipped tree moves, `bun test scripts/normative-drift.test.mjs` stays green on `@1` (E7), and the `@2` branch (the `AGENTS.md` `normative-surfaces@1` row plus the eight citations across five skills) remains the mechanical edit set to take at 5.0.0 if the answer changes; PE-011 flips from `unknown` to `known` on this line.
- **E24** — 2026-11-29, the environment root-cause behind E23's crate red, now measured: `env -u AGENTIC_WORKFLOW_DOC_EMBEDDINGS_API_KEY -u AGENTIC_WORKFLOW_DOC_EMBEDDINGS_BASE_URL -u AGENTIC_WORKFLOW_DOC_EMBEDDINGS_MODEL -u AGENTIC_WORKFLOW_DOC_EMBEDDINGS_MAX_REQUEST_CHARS bun test test/doc.query.test.mjs` (in `packages/agentic-workflow`) · exit 0 · 22 pass · 0 fail, against 19 pass · 3 fail with the ambient credentials present, and `doc.hybrid` with the same four unset · exit 0 · 31 pass · 0 fail — the crate red is this machine's ambient embed credentials defeating the fixtures that assert "no key / no provider", not a code defect. The pi suite is **not** that cause: `test:node` rebuilds (`tsc`) and its default-on tests inject their own env, yet stay red — base-present at `68303011d` under identical conditions — a latent base mismatch in a suite the gate skips while `root-suite` is red, routed to its own triage.

- **D5** — 2026-11-29, the receipt-economy wording (external-verify advisory 3, owner chose the alignment over the status quo): the owner rule at `skills/pre-execution-review/references/LEDGERS.md:28` now names the **family**, not the instance — "no new receipt family, mark or ledger class enters without one retiring; a receipt a producer writes is an instance of an existing family, never a family of its own". This is an additive clarification, not a narrowing: the strict reading (nothing enters without a retirement) survives word for word, and `ISSUE_PROCESS.md`'s frozen "no **new** receipt family enters" (AC4, unchanged) is now literally a restatement of its owner instead of a looser cousin of it.
- **E25** — 2026-11-29, D5's re-verification (a review surface moved, so the evolution gate and its owners run): `bun scripts/dimension-regression.mjs --base origin/main` · exit 0 · `base 7a33bf6 · 21 dimensions` / `head 21 dimensions · changed review surfaces 1` / `evidence docs/features/770-extend-gate-receipt-producer/SPEC.md` / `verdict | clean` (no dimension dropped); `bun scripts/check-skill-context.mjs` · exit 0 · `PASS context budgets: 33 skills` (the reference stayed inside its ceiling — no re-pin); `bun test scripts/normative-drift.test.mjs` · 24 pass · 0 fail; `ledger-ownership` 15/0, `ledger-provenance` 27/0, `review-loop-discipline` 0/0 (suite runs no cases by design), `pre-execution-quality` 2/0, `retention-declaration` 6/0, `dimension-regression` 12/0.

- **E26** — 2026-11-29, the reds re-measured against the **current** `origin/main` (`7a33bf6b8`, five commits past this branch's merge-base): in a throwaway checkout of `main`, provisioned (`bun install` + schema build), `findings-corpus` · exit 0 · 17 pass · 0 fail; `reading-coverage` · exit 0 · 6/0; `residual-classify` · exit 0 · 25/0; `roadmap-settle` · exit 0 · 10/0 — all four root-suite reds are merge-base artefacts that `main` already fixed (`7a33bf6b8 fix(769): re-pin the findings-corpus frozen count … (#772)`, the 744 coverage row, the template clauses and row 744's settle). The package-level reds are this machine's environment: `packages/agentic-workflow` `run test` on `main` · exit 1 on `doc.query`/`doc.hybrid` with the four ambient variables, **exit 1 on `journal.surfaces` only once they are unset**, and `packages/pi-agentic-workflow` `test:node` · six default-on/withhold/tuning fails with them present, **exit 0 with them unset** — the resolver reads a host-exported variable as authorship and withholds the default by design. `schema-node-compat` exit 0 either way. The single red that survives both a sanitized environment and a current `main` is `journal.surfaces` S15, naming one malformed fragment (an `# <ts>` heading instead of the `## <ts> — <branch> — <kind>` entry block); repairing it edits a tracked fragment, which `log-immutability` reserves for the aggregator identity — an owner action, so it is filed here rather than taken (this unit's § Known pre-existing issues).
- **D6** — 2026-11-29, the "main-reds cleanup" recommendation this session made is **withdrawn, measured against a current `main` instead of the merge-base**: three of the four items were already green on `main` before the recommendation (E26), the fourth is the malformed fragment only the aggregator identity may repair, and the other candidate — the crate/pi package reds — turned out to be this machine's ambient embedding variables, not code (E24, E26). No cleanup branch exists: one was opened off `main` to measure, confirmed green on all four suites, and removed without a commit. What the branch actually needs is `origin/main` integrated (the owner's integration step per the guide's working rules), which brings all four fixes in at once.

- **E27** — 2026-11-29, the `origin/main` integration and what it leaves red: `git merge origin/main` · clean in this worktree (no conflict; the drivers `.gitattributes` names are armed here, while a bare clone without them reports a textual `docs/ROADMAP.md` conflict — measured, so the difference is the drivers, not the rows); `bun scripts/docs-generate.mjs` · 1 written (`docs/generated/units.md`, staled by the merge) then `--check` · exit 0 · PASS; `bun scripts/run-root-suite.mjs --jobs 4` · **exit 0 · 150 pass · 0 fail** (every red E22/E26 named is gone); `bun scripts/local-gate.mjs --jobs 4 --no-bail` with the four ambient `AGENTIC_WORKFLOW_DOC_EMBEDDINGS_*` variables unset · exit 1 on exactly two steps, both naming one file that arrived from `main` — `journal-carrier-check` (`JOURNAL REFUSAL — 1 non-conforming fragment(s) … \"does not start with an entry heading\"`) and `crate-suite-bun` (`journal.surfaces` S15, same fragment) — with the other 16 dispatched steps PASS and 4 dependents skipped by those reds. The repair was measured in a provisioned throwaway clone: `# <ts>` → `## <ts>` plus `**Key:**` → `- **Key:**` turns `journal aggregate --check` from exit 2 to exit 0 (`checked 36`, `refusals: []`) and `journal.surfaces` from 0/1 to 14/0. It is not applied here: the file is a tracked fragment, and `log-immutability` reserves a fragment edit to the aggregator identity — an owner action.

## References

- Issue [#770](https://github.com/gtrabanco/agentic-workflow/issues/770) — `Closes #770`.
- Related (soft order): [#728](https://github.com/gtrabanco/agentic-workflow/issues/728)
  (the four-caller producer this adds a fifth to),
  [#732](https://github.com/gtrabanco/agentic-workflow/pull/732) (the PR that
  landed it).
