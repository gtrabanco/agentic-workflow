# External verify — 874-typebox-pin-drift

2026-12-08 · first receipt for this unit (no prior `EXTERNAL VERIFY` block in this
unit dir → full verdict, once). State bound before verification: unit dir
`docs/fix/874-typebox-pin-drift/` (SPEC.md carries both ledgers), base
`origin/main` = `077310410`, head `e8a52460f` (branch tip, 4 commits, working
tree clean). The delivery itself reproduces green; every blocker below is a
unit-doc claim that does not match the observed bytes or commands.

```text
EXTERNAL VERIFY — base: 07731041073a33d16d3fbe17949f10f5b3e3293d · head: e8a52460f2db35c187fff48e6948875cbd876c9f
Blockers: 4 — B1 docs/fix/874-typebox-pin-drift/SPEC.md:162 (Applicable tests) and :311 (E6): the cited derivation command `bun scripts/test-impact.mjs --paths packages/agentic-workflow/package.json bun.lock` cannot run — `error: Module not found "scripts/test-impact.mjs"` (the shim was deleted by 419d58925, an ancestor of the cut 077310410, so E6 could not have run as written on this branch); base-vs-head: no surface at base cites this route for this unit (the doc arrives in e8bdc6af7) while the underlying deletion pre-exists — the change-caused defect is the new evidence line asserting the run; substance does reproduce through the sanctioned route `bun packages/agentic-workflow/bin/agentic-workflow.mjs test-impact --paths …` → `TEST IMPACT — targeted`, verdict targeted, the identical 10-suite list; smallest action: re-point both citations at the runner route, keeping the recorded result · B2 SPEC.md:240 (O6 validator) and :351 (regression row 1): "the base vs head crate suite differential reports the same pass/fail count" / "same pass/fail as the base run" does not reproduce — independent re-runs give base 1723 pass / 15 fail (738 tests, git-archive copy of 077310410, typebox 1.4.7 confirmed in the scratch store) vs head 1729 pass / 9 fail (typebox 1.4.8), exactly the doc's own E3/E9 numbers, i.e. the claim never matched its own evidence; base-vs-head: the delivery invariant does hold — zero head-only failures, same 1738-test total, every head failure ⊂ base failures, and E9's wording plus the journal fragment already state the subset truth; smallest action: reword O6's validator and regression row 1 to the subset criterion ("zero head-only failures, same test total") · B3 SPEC.md:237 (O3) and :242 (O8): required-evidence cells name Log P-line content that does not exist — no `git diff --stat` output appears in any Log line (rg `stat` over the doc finds only prose), and `Closes #874` appears only at lines 26/142/242 (Issue section, AC6, the O8 row itself), never in a P line, while `LEDGERS.md` §Obligations requires `verified`'s evidence recorded where `required-evidence` says; base-vs-head: the validators themselves re-run green here (stat = only the 7 declared paths; footer count 1 on 96c3a2011 and on HEAD) — the defect is the dangling evidence pointer, new with the doc; smallest action: record the stat and the footer quote in a Log P line, or re-point the two cells · B4 SPEC.md:356 (regression row 6): claims `bun scripts/pin-watch.mjs --check` and `bun scripts/version-parity-gate.mjs --pins` "both exit 0" — observed pin-watch exit 1 (`VERDICT: DRIFT`, the declared-out-of-scope #875 drift; E7 itself records exit 1, so the row contradicts the doc's own evidence) and the flagless gate exit 0 but checking only the Pi package (crate invisible); smallest action: reword the row to O1/O2's actual outcomes (gate `--pins --package packages/agentic-workflow` exits 0; pin-watch prints no `drift: @gtrabanco/agentic-workflow · typebox` line and exits 1 on #875)
Advisories: 3 — A1 scripts/version-parity-gate.mjs (disclosed at SPEC.md Non-goals / Known pre-existing issues): flagless `--pins` re-confirmed at head → `VERDICT: PASS`, `[@gtrabanco/pi-agentic-workflow] exact pins checked: 4`, crate unchecked — pre-existing gate gap, not change-caused; A2 retired route in frozen docs: `scripts/test-impact.mjs` is cited by other units' dated evidence and shipped-unit docs (docs/fix/679:332, 703:431, 818:212, 690:407, 645:430, 569, 534; docs/features/104:178, 539:167) — all present at base, historical/harness-side, only this unit's fresh citation is B1; A3 method note: the base run in a `git archive` scratch carries 6 environment-only failures absent at head (cwd/.git-dependent cases) — disclosed, non-head-only, so O6's substance stands either way
Sibling sweep: clean — no live surface (README, skills/, template/, docs/workflow, docs/generated, package manifests) asserts typebox 1.4.7 as current; every surviving `1.4.7` mention is this unit's own quoted issue/history, the never-rewritten frozen ledgers of #484/#588, a dated 2026-11-17 E line in docs/fix/615, or CHANGELOG history rows
Completeness: S1–S6 resolved (P1–P5, every task validator re-runs green here: phase-lint PASS, frozen install, lint-changeset ok, pin-watch no typebox line, version-parity pins+content PASS, docs-generate PASS, roadmap-settle PASS, release plan exit 0); obligations O1–O5, O7, O8 validators green, O6's stated outcome non-reproducing (B2), O3/O8 evidence pointers dangling (B3) | open ids: none beyond the blockers
Spot check: bun scripts/pin-watch.mjs --check → match (E7 reported exit 1, no `drift: @gtrabanco/agentic-workflow · typebox` line, only the #875 drift, `VERDICT: DRIFT`; observed identical, exit 1)
Verdict: NEEDS-DECISION (B1, B2, B3, B4)
```

## Command: observed (this run)

| command | observed |
|---|---|
| `bun packages/agentic-workflow/bin/agentic-workflow.mjs phase-lint docs/fix/874-typebox-pin-drift/SPEC.md` | exit 0 · P1–P5 all `PASS (6/6)` · `verdict PASS` |
| `bun scripts/pin-watch.mjs --check` | exit 1 · no `typebox` drift line · only `drift: @gtrabanco/pi-nan-agentic-workflow · @gtrabanco/pi-nan-provider 1.7.2 → 1.8.2` · `VERDICT: DRIFT` (E7 reproduced; O2 ✓) |
| `bun scripts/version-parity-gate.mjs --pins --package packages/agentic-workflow` | exit 0 · `exact pins checked: 3` · `VERDICT: PASS` (E8 reproduced; O1 ✓) |
| `bun scripts/version-parity-gate.mjs --pins` (flagless) | exit 0 · Pi package only, `exact pins checked: 4` — crate invisible (E2a / A1 reproduced) |
| `bun scripts/version-parity-gate.mjs --content --base origin/main` | exit 0 · `VERDICT: PASS` · crate `changeset-intent` (E10 reproduced; O7 ✓) |
| `bun scripts/lint-changeset.mjs .changeset/874-typebox-pin-bump.md` | exit 0 · `ok 874-typebox-pin-bump.md` (E12 reproduced; O4 ✓) |
| `bun install --frozen-lockfile` | exit 0 · `Checked 177 installs across 193 packages (no changes)` (E11 reproduced; O5 ✓) |
| `rg -c '"typebox": "1.4.8"' packages/agentic-workflow/package.json` / `rg -c 'typebox@1\.4\.8' bun.lock` | `1` / `1`; old value in both: 0 (AC5 ✓) |
| `git diff --name-only origin/main...HEAD` | exactly 7 paths — pin, `bun.lock`, changeset, SPEC.md, `docs/ROADMAP.md` row, `docs/generated/units.md`, this unit's journal fragment (AC3/O3 ✓) |
| `git log -1 --format=%B 96c3a2011 \| rg -c 'Closes #874'` (and at HEAD) | `1` / `1` (AC6/O8 validator ✓; the Log-line evidence pointer is B3) |
| `bun packages/agentic-workflow/bin/agentic-workflow.mjs docs-generate --check` | exit 0 · `3 checked · 0 missing · 0 stale · 0 orphaned` · `verdict: PASS` (P5 ✓) |
| `bun packages/agentic-workflow/bin/agentic-workflow.mjs roadmap-settle` | exit 0 · `327 unit docs checked` · `verdict: PASS` · `violations: 0` (P5 ✓) |
| `bun packages/agentic-workflow/bin/agentic-workflow.mjs test-impact --paths packages/agentic-workflow/package.json bun.lock` | exit 0 · `TEST IMPACT — targeted`, `suites (10)` — the identical list E6 records (E6's stated command itself: `Module not found` → B1) |
| `bun scripts/release.mjs plan` | exit 0 · lists `@gtrabanco/agentic-workflow: 5.0.1 → 5.1.0` · `plan only — nothing written` (regression row ✓) |
| crate suite, head: `bun test --timeout=30000 test/` in `packages/agentic-workflow` | 1729 pass / 9 fail, 1738 tests / 95 files (E9 reproduced) |
| crate suite, base: same command in `git archive 077310410` scratch (`mktemp -d`, removed) | 1723 pass / 15 fail; scratch store confirms `typebox@1.4.7` (E3 reproduced) · head failures ⊂ base failures → zero head-only (O6 substance ✓; the "same count" wording is B2) |
| the 10 derived suites (pin-watch, version-parity-gate, workspace-lock-policy, release, dependency-advisory-pass, differential-baseline, gate-receipt, normative-drift, schema gate-receipt, schema verification-gates, crate doc.section-locator) | all green — 69/53/2/68/22/10/10/24/21/12/29 pass, 0 fail |
| `npm view typebox version` | `1.4.8` — still the registry latest (PE-001 / AC1 holds) |
| npm tarball diff 1.4.7 vs 1.4.8 (two `npm pack` in `mktemp -d`, removed) | 1419 files both · 0 added · 0 removed · exactly `build/format/url.mjs` + `package.json` differ (PE-006 / AC4 reproduced) |
| `gh api repos/sinclairzx81/typebox/releases` | `[]` (length 0 — PE-007 reproduced) |
| `rg 'IsUrl\|Type\.Format\|"\$ref"\|\$dynamicRef'` over `packages/agentic-workflow/{src,test}` | 0 hits — the crate reaches none of the changed surface |

Corrections belong to `/aw-local-apply` — four doc-only fixes: re-point the two
test-impact citations (B1), reword O6's validator and regression row 1 to the
subset criterion (B2), record/re-point O3+O8's required evidence (B3), reword
regression row 6's exit codes (B4).

## Triage (2026-12-08, `/triage-issue` over this receipt's non-fixed findings)

- ↳ triaged 2026-12-08: **B1–B4 → folded** — fixed in `feb9efefc` + `e2e17b88f`, GREEN evidence at `SPEC.md` Log E14–E18 (the batch's own induced `n/a` defect is recorded at E18).
- ↳ triaged 2026-12-08: **A1 → fix-now**, issue [#881](https://github.com/gtrabanco/agentic-workflow/issues/881) opened with its Origin line and backlog sweep, dated verdict comment posted, severity medium → no urgency label, `## Surfaces` declared from `batch-scheduler --infer-surfaces` → `surface-unknown`, route `/unit-lane --fix 881`.
- ↳ triaged 2026-12-08: **A2 → wontfix** (bounded) — the dated `bun scripts/test-impact.mjs` citations in other units' Logs are immutable under `log-kind@1` (a correction appends, never edits), the two component mentions (`docs/features/104:178`, `docs/features/539:167`) describe shipped units' settled inventories, and every live consumer runs the crate entry — proven by this branch's own pre-push hook spending its push range through `test-impact` on 2026-12-08. No issue opened.
- ↳ triaged 2026-12-08: **A3 → wontfix** (bounded) — method note, not a defect: O6's validator now states the subset criterion ("zero head-only failures on the same 1738-test total"), which the scratch-environment class cannot break.

Related sweep rows handled outside this receipt's rows: the ambient-embeddings class is issue [#872](https://github.com/gtrabanco/agentic-workflow/issues/872) (fix-now re-confirmed 2026-12-08, dated comment); the sibling pin drift is issue [#875](https://github.com/gtrabanco/agentic-workflow/issues/875) (fix-now 2026-12-08, dated comment, `## Surfaces` appended); the pasted triage block's env-dependent relay lines are wontfix (recorded at `SPEC.md` E18 — outside `unit-lineage`'s three compared lines `Steps`/`Skipped`/`Budget`).
