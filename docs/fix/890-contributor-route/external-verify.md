# External verify — fix/890-contributor-route

2026-12-09 · full verdict, once (no prior `EXTERNAL VERIFY` block existed in
this unit dir) · read-only run: no commit, no push, no branch, no forge
mutation, no edit to any file the change ships — this receipt is the only file
this run wrote, and it is left uncommitted (committing it belongs to the
implementer). Base-side reproducers ran against a `git archive c8dac7aa5`
export in `mktemp -d` scratch (removed after); the base archive was only read.
The declared gate (`bun scripts/local-gate.mjs`) is a pre-existing, unchanged
step (`--list` byte-identical to base) and ran against the live tree as
sanctioned; the four ambient `AGENTIC_WORKFLOW_DOC_EMBEDDINGS_*` variables were
unset for gate and test runs to match E16's declared condition, and issue #885's
pre-existing status was re-confirmed here (0-line delta on
`test/embed-profile-e2e.test.mjs` vs base; with the variables set →
`AssertionError: the profile resolved by default`, exit 1; unset → exit 0).

```text
EXTERNAL VERIFY — base: c8dac7aa56947f8db5531d92d4b877897bbf27fb · head: d0874716f6654d818fcaa2c18773598ec61cac74
Blockers: 2 — B1 `packages/pi-agentic-workflow/prompts/aw-local-review.md:3` (against `:12`), reproducer: the frontmatter advertises slot 1 `[unit dir or PR]` while the body substitutes only `${2:-…}` (line 12); pi's own `substituteArgs` (`dist/core/prompt-templates.js`) over the body with `["docs/fix/890-contributor-route", "#902"]` → the output contains no unit-dir string and the free-text slot renders `#902`, so `/aw-local-review <unit dir>` silently drops the declared argument and the prompt proceeds with success (unreferenced args are never inserted — source-proven, not inferred); base-vs-head: `packages/pi-agentic-workflow/prompts/` does not exist at `c8dac7aa5` (new surface, nothing to reproduce at base); stability: the same function over `aw-local-apply.md` keeps both args via `$ARGUMENTS` — the reproducer is quiet on the sibling template; the writer disclosed the drop in PR #902's notes but applied no fix and `decisions.md` D1–D6 record no disposition; smallest action: reference slot 1 once in the review body (e.g. `${1:-…}` in §0) in both the package copy and the owner's host copy (D3), or narrow the hint — one line → /aw-local-apply. B2 `docs/fix/890-contributor-route/planning-evidence.md:12` (PE-001), reproducer: the row is `sampled (reproduced)` and records `rg -l "aw-local" --glob '!**/sessions/**' --glob '!**/logs/**' .` → `0 files at the cut head`; run verbatim in a `git archive c8dac7aa5` scratch → 126 files (140 at head), the base ROADMAP's own #890 row and `docs/workflow/DOMAIN_SEPARATION.md:15` among them — the claim "no committed file … carries either command" and its recorded result are false as written at the declared cut head; base-vs-head: the row is added by this change (`planning-evidence.md` absent at base), and the row's operative core (the prompt files were never committed) is true — `git ls-tree -r c8dac7aa5 --name-only | rg 'prompts/aw-local'` → 0 — but the recorded command does not prove it and its recorded observation never existed; stability: the defect is the row's own assertion; the counter-evidence files are untouched adjacent code and no other evidence row fails its recorded command; smallest action: re-quote PE-001 to the intended claim with the `ls-tree` probe as its command, or reclassify the row `reported` → /aw-local-apply.
Advisories: 6 — A1 `packages/pi-agentic-workflow/test/alias-coverage.test.mjs:360`: the AC15 comment still says the pin asserts "the exact documented surface, catalogue plus doors" while the assertion now adds the two templates — why advisory: comment prose amended in place by the new comment at line 363 ("they join the exact set"), and both the assertion and its failure message state the current truth. A2 `template/docs/workflow/LOCAL_MODE.md:91`: the receipt block header reads `VERIFY — base:` while the shipped review template (`packages/pi-agentic-workflow/prompts/aw-local-review.md:43`), the reference page (`docs/workflow/LOCAL_MODE.md:86`) and every existing receipt use `EXTERNAL VERIFY — base:` — why advisory: label drift on new prose, no binding rule flipped and no old truth asserted; the command's own output is correct. A3 `docs/fix/890-contributor-route/SPEC.md:97` (AC5): the in-scope enumeration omits `.agentic-workflow/journal/` although two journal fragments are in the diff — why advisory: the AC's validator's `SCOPED_ROOTS` includes the journal root and passes, the mode's own §7 mandates the entry, and the operative claim "no fifth product root appears" holds. A4 `docs/fix/890-contributor-route/SPEC.md:186`: the `risk-tier-verdict@1` block claims computation "over this unit's touched set" but reproduces only over a hand-picked 4-path subset — the full touched set yields `6 path(s) carry executable content` (adds `docs/workflow/SKILL_CONTEXT_BUDGETS.json` and `packages/pi-agentic-workflow/test/runner-prose.test.mjs`) — why advisory: `tier`, `reason_kind` and `signals: []` reproduce unchanged (`standard`), the outcome is unaffected and no gate re-derives the block. A5 PR #902 body: `journal aggregate --check` reported `checked 77`; observed `checked 78` (head carries 79 journal files, base 77) — why advisory: a stale count in the PR body only; the verdict `ok · refusals []` matches and no unit-doc E-line claims the count. A6 `docs/workflow/LOCAL_MODE.md:137` says the scaffold page documents "the owner as the external verifier", but `template/docs/workflow/LOCAL_MODE.md` never names the owner as the verifier (it says "a reader who did not write the diff" at line 5 and "the verifier is independent") — why advisory: AC3/O8 — S3's frozen checks — do not require the phrase, the independence substance is present, only the cross-page wording overstates.
Sibling sweep: list — A1 and A2 above; `rg "two (native )code doors"` → none; the 890 status is consistent across `docs/ROADMAP.md:259,284` and `docs/generated/units.md:341`; every "host prompt directory"/"not shipped" mention is past-tense and accurate; 112 local cross-references across the seven new/changed pages resolve (0 broken); no surviving surface asserts a truth this change removed (PE-001, a new false row, is B2 above).
Completeness: S1–S6 resolved — P1 (S5), P2 (S1, S2, S3, S4, S5), P3 (S2), P4 (S1, S2, S4), P5 (S3), P6 (S1–S6) each carry `(Implements: …)`; validators re-ran green here: `contributor-route` 8 pass / 0 fail, `prompt-templates` 8/0, `alias-coverage` 17/0, `workflow-docs-index` 5/0, `domain-separation` 6/0, `phase-lint` verdict PASS, `roadmap check` violations 0, `local-gate` PASS 22 steps, package `bun run test` 1289 pass / 0 fail across 105 files; obligations O1–O17 all `verified` with their validators re-run green; two dated Future dispositions (#785, #891) | open ids: none (S-level)
Spot check: `bun scripts/local-gate.mjs` → reported `local-gate: PASS — 22 step(s) in 1574s`, observed `local-gate: PASS — 22 step(s) in 1047s` → match (verdict and step count; duration is load-dependent) — corroborated by the package suite re-run: 1289 pass / 0 fail / 105 files, exactly E14's reported head numbers
Verdict: NEEDS-DECISION (B1, B2)
```

## Evidence — command : observed result

All commands run at head `d0874716f` unless marked base-side; `bun` first
throughout, with the four `AGENTIC_WORKFLOW_DOC_EMBEDDINGS_*` variables unset
for test and gate runs (E16's declared condition).

| claim | command | observed |
|---|---|---|
| AC1 / O1 / O6 / O8 / O11 | `bun test scripts/contributor-route.test.mjs` | exit 0 · 8 pass / 0 fail (E3 match) |
| own probe — every S1 element (bun+node, `setup-env`, `.worktrees/`/IR8, conventional commits, English/IR9, one-PR, force-push/IR2, four owner rows, both links, one H1) | token assertion over `CONTRIBUTING.md` | PASS, H1 = 1 |
| AC2 / O2 / O3 / O4 | `bun test packages/pi-agentic-workflow/test/prompt-templates.test.mjs` | exit 0 · 8 pass / 0 fail (E1 match) |
| AC2 / O5 | `bun test packages/pi-agentic-workflow/test/alias-coverage.test.mjs` | exit 0 · 17 pass / 0 fail (E2 match) |
| AC2 installable (E15) | `npm pack --dry-run` in the package | exit 0 · `prompts/aw-local-apply.md` 10.2 kB, `prompts/aw-local-review.md` 6.0 kB in the tarball |
| AC2 / D3 verbatim | `diff ~/.pi/agent/prompts/<t>.md packages/pi-agentic-workflow/prompts/<t>.md` | both templates byte-identical |
| B1 reproducer (own probe, not the writer's test) | `substituteArgs` from pi's installed `dist/core/prompt-templates.js` over the review body with `["docs/fix/890-contributor-route", "#902"]` | unit dir absent from output; free-text slot renders `#902`; control: apply body keeps both args (`$ARGUMENTS`) |
| AC3 / O9 | `bun test scripts/domain-separation.test.mjs` | exit 0 · 6 pass / 0 fail (E5 match) |
| AC4 / O7 | `bun test scripts/workflow-docs-index.test.mjs` | exit 0 · 5 pass / 0 fail (E4 match) |
| AC5 | `git diff --name-only origin/main...HEAD` | 25 paths, all under the declared roots + `.agentic-workflow/journal/` (A3) |
| AC6 / O10 | `bun scripts/local-gate.mjs --list` head vs `git archive origin/main` scratch | 26 step ids each, byte-identical; `-- packages/agentic-workflow/src` → 0; `-- skills` → 0 (E6 match) |
| O12 | `bun test` argument-hint-frontmatter / runner-prose / bundle-lifecycle | exit 0 · 11/0 · 4/0 · 3/0 (E13 match) |
| O13 | `bun scripts/lint-changeset.mjs` · `bun scripts/version-parity-gate.mjs --content --base origin/main` | exit 0 `ok …` · exit 0 `VERDICT: PASS` (E8 match) |
| O14 | `runner phase-lint docs/fix/890-contributor-route/SPEC.md` · `runner roadmap check …` | exit 0 `verdict PASS` · exit 0 `violations: 0` (E9 match) |
| O15 | `runner docs-generate --check` | exit 0 · `3 checked · 0 missing · 0 stale · 0 orphaned · verdict: PASS` (E10 match) |
| O16 | `runner skill-context --documents` | exit 0 · `PASS context documents: 8 budgeted documents` (E11 match) |
| O17 | `runner unit-lineage --unit 890-contributor-route --stage plan` | exit 0 · `LINEAGE OK … obligations declared (17) · stage plan` (E12 match) |
| B2 reproducer (the row's own command) | `rg -l "aw-local" --glob '!**/sessions/**' --glob '!**/logs/**' .` in a `git archive c8dac7aa5` scratch → at head | 126 files at base vs the row's claimed 0; 140 at head; `git ls-tree -r c8dac7aa5 --name-only \| rg 'prompts/aw-local'` → 0 (the true core) |
| PE-013 | `runner ceremony tier classify --paths <touched set, comma-joined>` | `tier: standard`, `reason_kind: executable-content`, `signals: []` — matches; `reason` names 6 paths vs the SPEC block's 4 (A4) |
| E7 | `runner residual-classify --inventory --base origin/main` | exit 0; added symbols `used`/`live-consumer`, new test files `half-built`/`unmet-task` as reported |
| E14 (head half) | `bun run test` in `packages/pi-agentic-workflow` | exit 0 · 1289 pass / 0 fail across 105 files (exact match) |
| #885 pre-existing (Known pre-existing issues) | `node --test test/embed-profile-e2e.test.mjs` with ambient vars → then unset; file delta vs base | exit 1 `the profile resolved by default` → exit 0; `git diff --name-only origin/main…HEAD -- <file>` → 0 lines |
| E16 / spot check | `bun scripts/local-gate.mjs` | exit 0 · `local-gate: PASS — 22 step(s) in 1047s` vs reported `PASS — 22 step(s) in 1574s` → match |
