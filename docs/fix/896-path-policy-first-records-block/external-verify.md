# External verify — fix/896-path-policy-first-records-block

2026-12-09 · full verdict, once (no prior `EXTERNAL VERIFY` block existed in
this unit dir) · read-only run: no commit, no push, no branch, no forge
mutation; every reproducer ran in `mktemp -d` scratch (`/tmp/aw896-verify-*`,
removed after) or against the live tree with read-only commands. The branch
gained one docs-only commit during the run (`a76de8891`, a journal fragment on
top of `da5e3f99d`); every behavioral claim below was re-checked at
`a76de8891` (journal-carrier, log-immutability and the spot check re-ran
green there), and `git diff da5e3f99d a76de8891` is that one fragment only.

```text
EXTERNAL VERIFY — base: 3370b765064e3713eb8569b895ba2e86a45ca6a5 · head: a76de8891956f3cac707f48d9f2a18d337f6295c
Blockers: 2 — B1 `docs/fix/896-path-policy-first-records-block/SPEC.md:283` (O8), reproducer `rg -c 'readFileSync' packages/agentic-workflow/src/path-guard.mjs` → `5`, the row states `matches 1 on the decisions read` and its required `E` line with the count does not exist in `## Log`; base-vs-head: `path-guard.mjs` is untouched by this diff (0-line delta vs base, 5 matches at base too), so the defect is the new ledger row itself, absent at base — the row's substance does hold (exactly one `readFileSync` call reads `decisionsFile`, `path-guard.mjs:276`; engine/run suites 244 ms / 617 ms inside budget); smallest action: scope the validator cell (e.g. `rg -c 'readFileSync\(decisionsFile' …` → 1) or restate it, and append the missing `E` line — text-only → /aw-local-apply. B2 `docs/fix/896-path-policy-first-records-block/SPEC.md:285` (O10), reproducer `bun scripts/version-parity-gate.mjs` → exit 2 (usage: `--content [--base <ref>] | --pins [--package <dir>]`), the row states `exits 0`; base-vs-head: the script is untouched by this diff and the row is new — the row's substance reproduces through the command `## Log` E6 records (`--content --base origin/main` → exit 0 `VERDICT: PASS`, `lint-changeset` → `ok`); smallest action: name E6's exact invocation in the validator cell → /aw-local-apply.
Advisories: 2 — A1 `docs/fix/896-path-policy-first-records-block/SPEC.md:446` (E8) and its restatement in `.agentic-workflow/journal/20261209T020003Z-…-narrative-…md:4`: E8 claims the corpus-suite red "reproduced identically at 3370b7650", but `bun test scripts/corpus-delta-check.test.mjs` → 31 pass / 0 fail, exit 0 at base (scratch clone) and at head on an idle box (real-tree case 19.2 s / 21.8 s, inside its 30 s budget), and in this run's full gate the root suite was green (exit 0, 155 suites, corpus suite 33.6 s) — the recorded red is wall-clock/load conditioned (gate worker pool), so why advisory: the row's substance (no change-caused red) holds and strengthens; only E8's unconditional base-repro wording does not reproduce idle. A2 `packages/pi-agentic-workflow/test/embed-profile-e2e.test.mjs` — this run's `local-gate` red at step 21 `pi-node-compat`: 6 failures with ambient `NAN_API_KEY`/`AGENTIC_WORKFLOW_DOC_EMBEDDINGS_*` set, exactly `## Log` E9's issue #885 signature; why advisory: present at base (`git diff origin/main...HEAD -- packages/pi-agentic-workflow` → 0 lines), environmental, recorded — `env -u NAN_API_KEY -u AGENTIC_WORKFLOW_DOC_EMBEDDINGS_* bun run test:node` in the pi package → exit 0 (1279 pass), as E9 reported.
Sibling sweep: clean — `rg` for `extractFencedBlock\b`, `the guard reads the first`, `first … block` / `second block` over `skills/ docs/ template/ packages/ scripts/ README.md AGENTS.md` found only the change's own surfaces (the new negative pin `scripts/review-loop-discipline.test.mjs:363`, the SPEC's verbatim issue quotes and retirement notes, the rewritten step-5 clause and docblocks) and dated append-only history excluded as records, not contract (`docs/fix/880-fold-path-guard/external-verify.md` A5, `docs/fix/880-fold-path-guard/SPEC.md` E11, `docs/fix/258-harden-needs-input-contracts/review-findings.md` VF-65 + its fixture copy, the new journal fragment which restates the new truth correctly); no surviving surface asserts the first-only read.
Completeness: S1–S5 and A1 resolve to P1–P6, each carrying `(Implements: S#)`; validators re-ran green here — P1 `phase-lint` `verdict PASS` + `roadmap check` exit 0, P3/P4 engine 21 pass / 0 fail + run 12 pass / 0 fail, P5 `lint-changeset` exit 0 + `docs-generate --check` `verdict: PASS`, P2's RED-first ordering pinned green by `scripts/red-first.test.mjs` (PASS in the gate's root suite), P6 disposition = O12 `n/a` with E8/E9 (gate exit 1 here on A2's #885 red only); obligations O1–O7, O9, O11 verified green with the validators as written, O12 evidenced `n/a` — **O8 and O10 are the two blockers above** | open ids: none (S-level)
Spot check: `bun test packages/agentic-workflow/test/path-guard.engine.test.mjs` → 21 pass / 0 fail, exit 0 → match (PR #899 evidence pack reports `exit 0 · 21 pass / 0 fail`)
Verdict: NEEDS-DECISION (B1, B2)
```

## Evidence — command : observed result

All commands run at head `a76de8891` (code bytes identical to `da5e3f99d`
from `356ad8aa3` onward) unless marked base-side.

| claim | command | observed |
|---|---|---|
| S1/S2 every block read, file order (own probe, not the writer's test) | `parseRecords` over two-block text, head vs base module | head `ok:true · 2 rows [justification/P7, approval/P7]`; base `ok:true · 1 row` — defect at base, fix at head |
| S3 two-block config answers like merged (own end-to-end probe) | `bun <cli> --unit docs/fix/toy --phase P7 --base <u1>` in `mktemp` repos, both module copies | split: head `pass — approved` exit 0 / base `fail — approval-required` exit 1 (issue step 3 at base); merged: both `pass — approved` exit 0 (step 4); split vs merged at head byte-identical |
| S4 fail-closed per block (own probes) | `parseRecords` with headerless / wrong-authority / 5-cell later block | head `ok:false` with `missing its header row`, `must have authority "human-owner"`, `needs 6 cells, got 5`; base `ok:true` (ignored the block) |
| S4 second plan declaration refuses (own probes) | `parsePlanDeclaration` over two plan blocks + end-to-end repo E | head `ok:false · the plan declaration appears in 2 blocks; exactly one is legal` → CLI `fail — malformed-declaration` exit 1; base obeys first → `pass — approved` exit 0 (the fail-open closed) |
| stability — reproducer quiet on untouched configs | repos B (single block both rows), D (single justification), F (no records), head vs base | all three byte-identical, exit codes equal |
| S5 single-block reader retired | `rg -c 'extractFencedBlock\b' packages/agentic-workflow/src packages/agentic-workflow/test` · `rg -c 'lines.findIndex' packages/agentic-workflow/src/path-policy.mjs` | `0` · `0` (base exports the singular, head the plural — probed) |
| S5 both consumers unchanged | `git diff origin/main...HEAD -- packages/agentic-workflow/src/path-guard.mjs packages/agentic-workflow/src/repair-receipt/` | empty — no call-site edit |
| AC1 / O2 / O3 / O4 | `bun test packages/agentic-workflow/test/path-guard.engine.test.mjs` | exit 0 · 21 pass / 0 fail |
| AC2 / O1 / A1 | `bun test packages/agentic-workflow/test/path-guard.run.test.mjs` | exit 0 · 12 pass / 0 fail |
| O5 | `bun test scripts/path-protection.test.mjs` · `bun test scripts/repair-receipt.test.mjs` | exit 0 · 24 pass / 0 fail · exit 0 · 16 pass / 0 fail |
| AC5 / O9 | `bun test scripts/review-loop-discipline.test.mjs` · `rg -c 'the guard reads the first' skills/fold-findings/references/FOLD_PROCESS.md` | exit 0 · `PASS` (assert-script, 0 counted tests by design) · `0` |
| O7 leg 1 (full — every tracked `decisions.md` carrying the marker, `--base HEAD`, each first-block phase, head vs base CLI) | scratch differential script | **131 units · 259 runs · 0 differences** (stdout + exit) |
| O7 leg 2 (real committed changes, real single-block units 441 + 505) | head vs base CLI in scratch repos | 4 runs · 4 identical |
| O7 leg 3 (the one multi-block ledger, `docs/fix/384-capability-risk-detection`, declaration injected `freeze-after: P1`, all 5 recorded paths modified) | head vs base CLI at P1/P2/P3/P5 | P1/P3 identical; P2 and P5 `protected-modification` → `approval-required`, exit 1 both sides — exactly D4's declared delta, no other delta |
| O10 | `bun scripts/lint-changeset.mjs .changeset/896-path-policy-first-records-block.md` · `bun scripts/version-parity-gate.mjs --content --base origin/main` | exit 0 `ok …` · exit 0 `VERDICT: PASS` (bare invocation → exit 2, see B2) |
| O11 | `bun packages/agentic-workflow/bin/agentic-workflow.mjs docs-generate --check` | exit 0 · `0 missing · 0 stale · 0 orphaned` · `verdict: PASS` |
| P1 | `… phase-lint docs/fix/896-…/SPEC.md` · `… roadmap check docs/fix/896-…/SPEC.md` | `verdict PASS (6/6)` · `verdict: PASS · violations: 0` |
| O8 | `rg -c 'readFileSync' packages/agentic-workflow/src/path-guard.mjs` | `5` — stated `matches 1` (B1) |
| P6 / O12 (this run) | `bun scripts/local-gate.mjs` | exit 1 · 23 steps · steps 1–20 green including root-suite `exit 0 in 285s` (155 suites, corpus 33.6 s) and `crate-suite-bun`/`crate-suite-node`/`schema-node-compat` green; red at step 21 `pi-node-compat` = A2 (#885 ambient keys); step 22 `pi-compat-guard` finished `exit 0` (floor + latest legs `tsc --noEmit clean`) |
| E8 recheck (base side) | `bun test scripts/corpus-delta-check.test.mjs` in a scratch clone at `3370b7650`, and at head in the live tree | base `31 pass / 0 fail` exit 0 (real-tree case 19.2 s) · head `31 pass / 0 fail` exit 0 (21.8 s) — A1 |
| E9 recheck | `bun run test` in `packages/agentic-workflow` · pi `bun run test:node` with the ambient keys cleared | exit 0 · exit 0 (`RUNNER-SUBCOMMANDS — pass: 80 names`) |
| contract-text qualifier check (diff touches `FOLD_PROCESS.md`, the review-loop comment, `path-policy.mjs` docblocks, the changeset) | sentence-by-sentence vs base | no binding qualifier lost — `only when the unit has none`, `It **never** writes an `approval` row`, `the grammar's only legal value` all survive; the single modality flip (`never answers the checkpoint` → `answers the checkpoint too`) is S2's requested fix itself; no conditional↔absolute flip on a binding rule; `null` → `[]` on marker absence is declared in the docblock and probed |
| IR3 (no weakened assertion) | `git diff origin/main...HEAD` over the three touched test files, removed lines | only the old first-block comment; zero assertions removed or relaxed |
| merge state vs `origin/main` (`d11ea9033`) | `git merge-tree --write-tree HEAD origin/main` | exit 0 — clean merge |

## Close

Two blockers, both in this unit's own obligations ledger: a validator cell whose
stated outcome does not reproduce when run as written (B1: count `5` vs
stated `1`, plus the missing `E` line; B2: exit `2` vs stated `0`). Neither
implicates the code: every S#-level behavior, the differential and the gate's
substance reproduce green here. Corrections belong to `/aw-local-apply` under
its correction bounds; this receipt is the delta baseline for the next run.

The receipt is written uncommitted (read-only mandate — no `git commit`).
