# 784 — publish-cut-robustness · external verify receipt

Read-only verification of branch `fix/publish-release-robustness`, run 2026-12-02
against `origin/main`. Append-only carrier: the next run is a delta verdict
against this receipt.

**State note.** The head moved during this run: it was bound at `9ebc94dfc` and
re-bound at `4a5ed84a4` after two `docs(log)` commits (`d4f57d29f`, `4a5ed84a4`)
landed mid-session. Every verdict below is against `4a5ed84a4`; the three sibling
suites were re-run green there after the re-bind. One unit dir
(`docs/fix/784-publish-cut-robustness/`), one base (`origin/main`), no
contradiction — not a mismatch.

```text
EXTERNAL VERIFY — base: ade43d0dd · head: 4a5ed84a4
Blockers: 6 —
  B1 docs/workflow/FEATURE_WORKFLOW.md:184 + docs/features/40-versioned-skills-releases/SPEC.md:299-301 (AC-10) — the forced-version marker no longer reaches the release body, but both live surfaces still assert it does. Reproducer (head): `rg -n "forced by operator" .github/workflows/publish.yml` → one hit, line 270, appending to `$RUNNER_TEMP/release-pr-body.md` (the release PULL REQUEST body); the two release steps are `gh release create … --verify-tag --generate-notes` (publish.yml:337, 505) — no marker, no `--notes-file`, so `gh release view X.Y.Z` cannot show it. Mechanism: scripts/release.mjs:41 rewrote the contract sentence from "The stable release body is marked … (AC-10)" to "The plan is marked … (AC-10)" while AC-10 itself still reads "includes a note in the release body … (visible in `gh release view X.Y.Z`)". Base side (mktemp copy of ade43d0dd): `bun scripts/release.mjs release-notes --root <copy> --version 5.0.0 --channel stable` → exit 0, stdout contains `> Version forced by operator: 5.0.0.`; base publish.yml:304 and :476 pass `--notes-file release-notes.txt` → the marker reaches the GitHub body. Quiet at base. Smallest action: decide the carrier once — either compose the marker into the GitHub body, or amend AC-10, FEATURE_WORKFLOW.md:184 and the release.mjs:41 citation to name the release-PR body / plan output, dated as a decision.
  B2 docs/features/40-versioned-skills-releases/planning-obligations.md:35 (O12) — a `verified` row whose claim is false at head and whose named evidence test no longer exists. Reproducer: `rg -n "forced version is marked in the release body" scripts/` → no match at head; the surviving test is `a forced version is marked in the plan (AC-10)` (scripts/release.test.mjs:329). Base side: `git show origin/main:scripts/release.test.mjs` line 329 is `test("a forced version is marked in the release body (AC-10)")` and line 461 `test("release-notes marks a forced version")` — both deleted by this change (19 release.test names removed in total). Smallest action: reword O12's claim and evidence cell to the carrier that now holds the marker, or record a dated disposition.
  B3 docs/fix/375-release-notes-rendering/SPEC.md:64-65 (and :25-34) — a forward binding to identifiers this change deleted: "A new release-note section or a new bump level must be added to `NOTE_GROUPS`/`LEVEL_RANK` in `scripts/release.mjs` … Binds whoever extends the release pipeline." Reproducer: `rg -n "NOTE_GROUPS|LEVEL_RANK" -g '!.git/**' .` → the only hit in the tree is 375 SPEC:64; neither identifier exists in scripts/release.mjs at head. Base side: both exist (removed in 7376b8eed). Same file :25-28 — "`scripts/release.mjs release-notes` is called by both cut jobs of `.github/workflows/publish.yml` and its output is the GitHub Release body" — false at head (no `release-notes` call survives in publish.yml: `rg -n "release\.mjs|release-notes" .github/workflows/publish.yml` shows plan/apply/publish-plan/publish-stage only). Smallest action: rewrite those two places to the new rule that docs/workflow/PACKAGES.md:90 now owns ("The release body is GitHub's").
  B4 scripts/lint-changeset.test.mjs:140-142 — surviving sibling of the comment this change rewrote at scripts/lint-changeset.mjs:237. The test comment still reads "The body's first line becomes the release-note heading (scripts/release.mjs `release-notes`)" — that mode and that heading are gone; the source comment now reads "the change's summary line, in the changelog row `release.mjs apply` writes". Reproducer: the two comments, side by side at head. Base side: both comments identical and true at ade43d0dd. Smallest action: copy the rewritten source wording into the test comment (text only).
  B5 docs/fix/784-publish-cut-robustness/SPEC.md:179,182,186,190,193,196 — all six tasks cite `(Implements: S1…S6)` but the document defines no requirement id: no `## Specs`, no `**S# — …**` line, no `### Obligations` (while its own `doc-provenance@1` at :18 declares the `obligations` grammar), and no `## Impact` — the template section whose stated job is sweeping "the mentions that stop being true when it lands … it is not rediscovered at review" (docs/fix/_TEMPLATE/SPEC.md:85-92), which is exactly the surface B1-B4 came through. Reproducer: `rg -n '\bS[0-9]\b' docs/fix/784-publish-cut-robustness/SPEC.md` → hits only the `Implements:` lines; corpus check (fix SPECs with `Implements: S#` task links and no `**S#` definition) → 1 of 179, this unit (126/179 define `**S# —`, 125 have `## Specs`, 163/179 have `## Impact`). Base side: the file does not exist at ade43d0dd. Smallest action: add the `## Specs` block (S1-S6 = the six `### In scope` items), the `### Obligations` rows the provenance declares, and the `## Impact` sweep.
  B6 .agentic-workflow/journal/20261202T170000Z-fix-publish-release-robustness-narrative-01a23755-session.md (added on this branch by 4a5ed84a4; last byte is not `\n`) — the branch ships a malformed fragment into the carrier its own SPEC says it never touches (SPEC.md:156-157 "`does-not-affect` this unit (no file here touches the carrier)"). Reproducer (head): `bun packages/agentic-workflow/bin/agentic-workflow.mjs journal aggregate --check` → exit 2, "JOURNAL REFUSAL — 3 non-conforming fragment(s)", naming `20261202T170000Z-…01a23755-session.md`; crate `bun test test/journal.surfaces.test.mjs` → S15 fail whose text contains `20261202T170000Z`. Base side (mktemp copy of ade43d0dd): same command → exit 2 naming only the two `20261201T1953…` fragments, and the base S15 output contains no `20261202T170000Z`. Disclosed: the gate STEP is red at base too for the two older fragments (#783), so the step's red status is pre-existing — the third fragment and the now-false SPEC sentence are change-caused. Smallest action: newline-terminate that one fragment (or drop it).
Advisories: 4 —
  A1 scripts/npm-availability-wait.mjs:292-296 — the zero-package branch now keys only on `args.plan !== null`, so a readable plan whose rows parse to zero (non-TSV content, a row with an empty name/version) exits 0 with the same "lists no package" message as a genuinely empty one; at base that input exited 2 (base probe: `bun scripts/npm-availability-wait.mjs --plan <empty>` → exit 2 `no package@version to wait for`; head → exit 0). The SPEC's S4 wording still holds — an UNREADABLE plan exits 2 and a bare invocation exits 2 (both probed, exit 2) — so this is a narrowed, not a lost, failure surface, and the only producer (`release.mjs publish-plan | tee publish-plan.tsv`) writes TSV rows or nothing. Why advisory: low-reality input, no option ignored, no existing output changed for any realistic plan.
  A2 docs/features/40-versioned-skills-releases/planning-obligations.md:40 (O17) and :50 (O27) — declared evidence tests `release command uses --generate-notes` and `cut + latest applies the train…` do not exist at base either (probed against `git show origin/main:scripts/release-workflows.test.mjs` / `release.test.mjs`), so those cells were already unreproducible before this change; this change did delete the one still-alive name in O27 (`release-notes marks a forced version`). Why advisory: half of the drift is pre-existing, and O27's own claim (the `cut` mode opens the release and never publishes npm) is still true at head.
  A3 docs/features/40-versioned-skills-releases/SPEC.md:161,359 (+ decisions.md:29,64 and docs/fix/local-first-gate/decisions.md:85) — dated/other-unit records still call the CHANGELOG tables "the release-notes surface" and describe the renderer / `renderContributors()` in present tense. Why advisory: dated decision and evidence records of units that shipped that behaviour, not live rules — the substance (curated notes live in the changelogs) survives and PACKAGES.md:88-98 is now the declared owner of the release-body rule; docs/LOGS.md and docs/research/** hits are the same class and are excluded by the #668 dated-history boundary.
  A4 environment (no change file) — `node scripts/setup-env.mjs --check` → `VERDICT: FAIL` on `dogfooding-vehicle` (`AGENTIC_WORKFLOW_RUNNER` unset). Reproduces identically at base and at head; every declared gate command runs regardless. Environmental, not change-caused.
Sibling sweep: list — B1 (FEATURE_WORKFLOW.md:184, feature-40 SPEC AC-10:299), B2 (feature-40 O12:35), B3 (375 SPEC:64, :25-34), B4 (lint-changeset.test.mjs:140) are the surviving mentions of what this change removed or rewrote; A2/A3 are the accounted-for remainder (pre-existing or dated records). Clean on: `release-notes` as a mode/command outside historical docs (`rg -n "release\.mjs release-notes|release-notes mode" skills/ template/ packages/ docs/workflow/ README.md AGENTS.md .github/` → no hits), `--notes-file` (only four `doesNotMatch` assertions plus dated docs), `NOTE_GROUPS`/`LEVEL_RANK` outside 375, `hashFiles` (only the unit's own SPEC and the test that refuses it), the 125,000-char ceiling (only PACKAGES.md's new prose), and the old warn tail "release-note heading" (only 375:33 and the B4 comment).
Completeness: S1, S2, S3, S4, S5, S6 each resolve to tasks carrying `(Implements: S#)` whose validators re-ran green here — `bun test scripts/release.test.mjs` 68/0, `bun test scripts/release-workflows.test.mjs` 31/0, `bun test scripts/npm-availability-wait.test.mjs` 22/0, `bun scripts/check-skill-context.mjs --documents` PASS 8 documents, `bun scripts/check-skill-context.mjs` PASS 33 skills, `bun scripts/local-gate.mjs --no-bail` reproducing E5 exactly (red on journal-carrier-check and crate-suite-bun only, 4 dependents skipped) | open ids: S1-S6 are never defined in the unit doc (B5) — obligations closure n/a, the unit carries no `### Obligations` ledger and no planning-obligations.md (though its provenance declares the grammar)
Spot check: bun scripts/run-root-suite.mjs --jobs 4 → match (exit 0, every scripts/*.test.mjs PASS — equal to reported E4)
Verdict: NEEDS-DECISION (B1, B2, B3, B4, B5, B6)
```

## Verification run inventory (command: observed result)

All runs at head `4a5ed84a4`, 2026-12-02, read-only against the live tree.
`git status --porcelain` empty before and after; HEAD unchanged; no commit, no
push, no branch, no worktree, no stash, no forge call. Every scratch tree lived
under `mktemp -d` and was removed at the end.

| command | observed |
|---|---|
| `bun test scripts/release.test.mjs` | exit 0 · 68 pass / 0 fail (P3; run again after the re-bind, identical) |
| `bun test scripts/release-workflows.test.mjs` | exit 0 · 31 pass / 0 fail (P4) |
| `bun test scripts/npm-availability-wait.test.mjs` | exit 0 · 22 pass / 0 fail (P2) |
| `bun scripts/check-skill-context.mjs` | PASS — context budgets: 33 skills (P5/P6) |
| `bun scripts/check-skill-context.mjs --documents` | PASS — context documents: 8 budgeted (P5) |
| `bun scripts/local-gate.mjs --no-bail` | exit 1 · 22 steps · `FAILED journal-carrier-check`, `FAILED crate-suite-bun`, `skipped 4 dependent step(s)` — exactly E5's shape, every other step green |
| `bun scripts/run-root-suite.mjs --jobs 4` | exit 0 · every `scripts/*.test.mjs` PASS (E4 — the spot check) |
| `bun run --cwd packages/agentic-workflow-schema build && bun scripts/run-root-suite.mjs --dir packages/agentic-workflow/test --cwd packages/agentic-workflow --test-timeout 30` | exit 1 · FAIL only `doc.query.test.mjs`, `doc.hybrid.test.mjs`, `journal.surfaces.test.mjs` (the three recorded pre-existing reds) |
| base-vs-head crate suites, clean `XDG_DATA_HOME`, 2 runs each, base copy = `git archive origin/main` + `bun install --frozen-lockfile` + schema build | `doc.query` 3/19 both sides, failure sets diff-identical; `doc.hybrid` 12/25 both sides, failure sets diff-identical (a first head run showed 14 — flaky, settled identical); `journal.surfaces` 1/13 both sides, S15 failing both but naming the branch fragment only at head (B6) |
| head `bun packages/agentic-workflow/bin/agentic-workflow.mjs journal aggregate --check` | exit 2 · 3 non-conforming fragments incl. `20261202T170000Z-…01a23755-session.md` |
| base `… journal aggregate --check` | exit 2 · 2 non-conforming fragments, both `20261201T1953…` (B6 base side) |
| bash -n over all 22 `run:` blocks of `.github/workflows/publish.yml` (extracted to `mktemp -d`) | 22 scripts, 0 failed (E3) |
| `bun scripts/lint-changeset.mjs` (inside the gate) | exit 0 (P5 adjacent) |
| head `bun scripts/release.mjs release-notes --root <empty mktemp>` | exit 2 · `error: unknown argument: release-notes`, full usage on stderr — the removed mode refuses loudly, it does not fall back to `plan` (S5) |
| base `bun scripts/release.mjs release-notes --root <base copy> --version 5.0.0 --channel stable` | exit 0 · stdout contains `> Version forced by operator: 5.0.0.` (B1 base side) |
| head `bun scripts/npm-availability-wait.mjs` (bare) | exit 2 · `no package@version to wait for` (S4) |
| head `bun scripts/npm-availability-wait.mjs --plan <empty file>` | exit 0 · stderr `<file> lists no package — nothing to wait for` (S4 / run 46754848784 reproducer) |
| head `bun scripts/npm-availability-wait.mjs --plan <missing file>` | exit 2 · `cannot read the plan … ENOENT` (S4: absent ≠ empty) |
| head `bun scripts/npm-availability-wait.mjs --plan <non-TSV content>` | exit 0 (A1) |
| head workflow static checks: `rg -n "release\.mjs\|release-notes" .github/workflows/publish.yml` | plan (suggest), apply (cut), publish-plan, publish-stage (canary) only — no step after `apply` resolves the plan (S1) |
| head `rg -n "gh release create" .github/workflows/publish.yml` | :337 stable `--verify-tag --generate-notes`, :505 canary `--prerelease --verify-tag --generate-notes` (S1, S2) |
| head `rg -n "forced by operator" .github/workflows/publish.yml` | :270 only, `>> "$RUNNER_TEMP/release-pr-body.md"`, inside the Apply step before `release.mjs apply` runs (S3, B1) |
| `rg -n "previousReleaseTag\|contributorLines\|renderReleaseNotes\|renderContributors\|splitChange\|bumpRows\|installBlock\|changesetsAtTag\|RELEASE_BODY_MAX_CHARS" -g '!.git' .` | only docs/fix/375 and docs/fix/local-first-gate historical records (B3, A3) — no live consumer, no leftover export (S5: `rg -n "from ['\"].*release\.mjs" …` → no importer) |
| `rg -n "LEVEL_RANK\|compareStable\|stableTags\|parseCanaryTag\|canaryTags" scripts/release.mjs` | every surviving helper is still referenced — no dead code left behind by the removal |
| `bun scripts/docs-generate.mjs --check` (inside the gate) | PASS — `docs/generated/{code,units}.md` and the ROADMAP row are the emitter's projection, not hand-edits (S6) |
| corpus shape check over `docs/fix/*/SPEC.md` | 126/179 define `**S# —`, 125/179 `## Specs`, 163/179 `## Impact`, 123/179 `### Obligations`; 1/179 has `Implements: S#` links with no definition — this unit (B5) |
| `git status --porcelain` before and after | empty (the gate's `machine-ledger-commit` prelude printed `clean (nothing pending)`, exit 0 — no commit was made by any command run here) |

## Route

Open blockers B1-B6 go to `/aw-local-apply` under its correction bounds: one
batch (B1 carrier decision + AC-10 surfaces, B2 O12 cell, B3 375 future-cost
lines, B4 test comment, B5 `## Specs`/`## Obligations`/`## Impact`, B6 the
fragment newline — plus the four advisories if confirmed), one blockers-only
recheck, a second only if the same blocker persists. This receipt makes no fix
suggestion beyond naming each blocker and its smallest action.

## 2026-12-02 — correction batch addendum (§9)

One batch on this receipt's 6 blockers and 4 advisories, applied inline (§4: no
`review-change`, no `audit-pr`, no fold cycle — the ledger freeze is the plan).

- **Folded — `f7c10ca58` … `7e47db91d`:**
  **B1** the forced-operator marker is back in the GitHub release body on both
  channels as one line `gh` prepends (`--notes` gated on the operator's
  `version`, `--generate-notes` untouched, no step resolves a plan), so
  feature 40's AC-10, `FEATURE_WORKFLOW.md` §Force-version and O12's claim are
  true again — carrier decision `D2`, evidence `PE-001`;
  **B2** feature-40 O12's evidence cell names tests that exist (O17 and O27
  too — advisory A2);
  **B3** 375's shipped-behaviour paragraph is past tense with a dated
  retirement and its future-cost bullet — which bound future work to two
  identifiers this change deleted — is retired;
  **B4** the linter's test comment now says what its source twin says;
  **B5** the unit doc carries `## Specs` (`S1`–`S6`), `## Impact`,
  `## Acceptance criteria` (AC1–AC7), the embedded `### Planning evidence` and
  `### Obligations` ledgers, an empty `## Findings`, every `(Implements: …)` on
  its own line, and a P6 validator that states its outcome —
  `scaffold-contract authoring` `SCAFFOLD DEFECT` → `SCAFFOLD OK`,
  `phase-lint` `BLOCKED` → `verdict PASS` (it had also been reporting
  `spec-section-missing` and box-8 on P6);
  **A1** a plan that was read but whose non-blank content declares no row exits
  2 again, while the empty and blank plans keep run 46754848784's no-op;
  **F2** a pre-existing force-version clause found while reading B1's context,
  folded with the sentence B1 touched.
- **Not folded, with reason:**
  **B6 — still open.** The receipt's own "newline-terminate that one fragment"
  was wrong: `log-immutability` (issue #468) refuses every non-aggregator
  commit that edits or deletes a tracked fragment, and `journal`'s only ops
  (`aggregate`, `write`, `headless`, `name`) create them. The legal fixes are
  an owner-authorized rewrite of the **unpushed** log commit `4a5ed84a4` or
  issue #783's own pass. The invariant is neither satisfied nor declared `n/a`;
  `S7`/`AC8`/`P12`/`O9` were withdrawn with the reason in `## Log` **D5**, and
  `## Known pre-existing issues` now states three fragments at head against two
  at base. **A3** — dated/other-unit records still describing the retired
  renderer (#668 "dated records are not rewritten"), half of them stale before
  this change. **A4** — the environment's `setup-env` miss.
- **Loop (S2):** the batch's own defect was caught by the gate, not by me:
  `local-gate --no-bail` returned `log-immutability: FAILED —
  fragment-hand-edited … edited by non-aggregator commit 6db8c1467`. Rewound by
  resetting **only this branch's own unpushed commits** (published history
  untouched, nothing pushed, no force spelling), the withdrawal above applied,
  gate green again. Never hidden, never doubled.
- **Disclosed interference (`D4`):** a parallel process stashed the batch's
  uncommitted implementation edits and checked out `main` mid-run; the three
  files came back from `stash@{0}` and were re-verified (`E7`/`E8`).
- **Evidence at head `7e47db91d`:** red-first `53 pass / 2 fail` → green
  `55 / 0`; differential `origin/main` → `4a5ed84a4` → head over
  `npm-availability-wait` — bare 2·2·2, empty 2·0·0, malformed 2·0·**2**,
  blank 2·0·0, unreadable 2·2·2 — and `release.mjs` delta vs `4a5ed84a4` is the
  3-line doc comment only; `bun scripts/run-root-suite.mjs --jobs 4` exit 0;
  `bun scripts/local-gate.mjs --no-bail` exit 1 with exactly
  `journal-carrier-check` and `crate-suite-bun` failed and 4 dependents skipped
  (P6's stated outcome); `phase-lint` `verdict PASS`; `scaffold-contract`
  `SCAFFOLD OK`; `log-immutability` 0 violations; `docs-generate --check`
  `verdict: PASS`; `check-skill-context` both PASS; `bash -n` 22/22 run blocks;
  every one of the 8 surviving obligation rows `verified` with its validator
  run in the foreground (`E9`).
- **Open blockers after the batch: 1 — B6.** Awaiting the owner's recheck
  verdict; this receipt does not self-approve.

### 2026-12-02 — B6 closed, and the push (second addendum)

- **B6 closed at `210be8cf2`.** D5 ("the repository forbids this fix") was
  wrong: it read `log-immutability` alone. The repository carries the sanctioned
  route for exactly this repair — issue #783's `O10`/`PE-004`, already merged to
  `main` — an approved-identity terminator-only commit (numstat `1 1`), the
  transient `fragment-hand-edited` red disclosed, the push under the hook's
  documented `AGENTIC_WORKFLOW_SKIP_LOCAL_GATE=1`, the red resolving on
  publication. `journal aggregate --check` now answers `exit 0`,
  `ok:true, checked:33, refusals:[]`. `S7`/`AC8`/`P12`/`O9` are restored and
  `O9` is `verified` with that receipt; `## Log` D6 supersedes D5 and F1 folds
  B6. **Open blockers after the batch: 0.**
- **Integration:** `origin/main` had advanced (#783 + the weekly aggregation)
  and the owner had already merged `main` into this branch
  (`c4a10a86c`), so the branch merged `origin/fix/publish-release-robustness`
  — **no rebase, no history rewrite, zero conflicts**, both `#783`/`#784`
  ROADMAP and `docs/generated/units.md` rows present (row order re-emitted by
  `docs-generate`, never hand-written).
- **Push disclosure (recorded for the PR body):** the pre-push hook's command
  `local-gate --skip-network --remote origin --push-base c4a10a86c` exits 1 at
  `crate-suite-bun` — `doc.query` + `doc.hybrid`, the degradation-drift pair
  proven byte-identical at `origin/main` (E5) and recorded as `does-not-affect`
  — after `schema-build` 0 and `root-suite` 0, with `journal.surfaces` now
  passing. The push therefore uses the documented
  `AGENTIC_WORKFLOW_SKIP_LOCAL_GATE=1`; the identity check runs before the hatch
  and answered `ok: 11 commit(s)`.
