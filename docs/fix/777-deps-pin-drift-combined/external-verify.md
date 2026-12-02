# External verify — 777-deps-pin-drift-combined

2026-12-02 · first receipt for this unit (no prior `EXTERNAL VERIFY` block in this
unit dir → full verdict, once). State bound before verification: unit dir
`docs/fix/777-deps-pin-drift-combined/` (SPEC.md carries both ledgers), base
`origin/main` at session start `05e34e19e`, head `c5d6216e2` (== PR #789's
`headRefOid`). **During the run `origin/main` advanced to `94ed27d86`**
(units #783/#784/#786 landed; `merge-base(HEAD, origin/main)` stayed
`05e34e19e`, so every three-dot/base-dependent result above is unaffected; the
move surfaced A1 below).

```text
EXTERNAL VERIFY — base: 05e34e19ee5180d3f0b2584010e1d113c39063b3 · head: c5d6216e2a51e582563b9bc1c49c2b9912badd92
Blockers: 2 — B1 docs/fix/777-deps-pin-drift-combined/SPEC.md:285 (AC3) and :359 (O7, status `verified`): reproducer `git diff --stat origin/main...HEAD` → 13 paths, four outside the claimed set (`AGENTS.md`, `scripts/workflow-doctor.test.mjs`, `.pi-web/relays/758-flow-loop-semantics/log.md`, `.pi-web/relays/758-flow-loop-semantics/status.md`) while AC3 says "names exactly those paths" and O7 says "names only the four pins, `bun.lock`, the changeset and this unit's docs"; O7's required evidence ("the stat listed in the Log's P line") appears in no Log line. Base-vs-head: at base `05e34e19e` the three-dot stat is empty (vacuously satisfying) and the extra paths arrive only via branch commits `8b273be1c`, `348b9b3cb`, `10c68598b` (`git log origin/main..HEAD`) — change-caused, quiet without them; S6's substance still holds (`git log origin/main..HEAD -- packages/pi-agentic-workflow/package.json packages/pi-nan-agentic-workflow/package.json` → only `d5278181f`). Smallest action: amend AC3 and O7's validator in the unit doc to enumerate the real, disclosed path set (pins, lock, changeset, unit docs, plus the two disclosed pre-existing repairs) or split the unrelated `.pi-web` pair off the branch · B2 docs/fix/777-deps-pin-drift-combined/SPEC.md:242-252 (Known pre-existing issue 5): reproducer `rg '5\.0\.0' scripts/workflow-doctor.test.mjs` → 0 matches at head, yet the paragraph still asserts the literal stands at :458-459, that the repair "is a distinct unit", and that it "blocks the branch's green gate" — false: this branch's P4 (`10c68598b`) rewrote the assertions and the gate is green (local-gate PASS 21/21; G2/G3/G4), so the sibling section contradicts Log P4 in the same doc. Base-vs-head: `git show 05e34e19e:scripts/workflow-doctor.test.mjs | rg -c '5\.0\.0'` → 5 at base, 0 at head — the fix landed and this mention kept the pre-fix truth (F51/F53). Smallest action: update the issue-5 bullet to record the P4 resolution, mirroring issues 2/3/6's inline-resolution phrasing
Advisories: 2 — A1 PR #789 / `scripts/workflow-doctor.test.mjs:67`: `gh pr view 789 --json mergeable,mergeStateStatus` → `CONFLICTING`/`DIRTY` because `origin/main` advanced mid-run to `94ed27d86` and unit #786 (`7232a1dad`) independently repaired the same version literal with different bytes (main's tips for `.pi-web/`, the `main-narrative-01a2337d` fragment and `AGENTS.md` are now identical to head's) — not change-caused, merge-base unchanged; smallest action: owner-run integration of main into the branch per `AGENTS.md` § Integrating main into a branch · A2 `scripts/version-parity-gate.mjs --pins`: re-confirmed at head — `--pins --package packages/pi-agentic-workflow` → `exact pins checked: 4` (the exact `dependencies` only; `@types/node` and `yaml` invisible), `--package packages/pi-nan-agentic-workflow` → `exact pins checked: 1` — the pre-existing devDependency blind spot (PE-006, Known pre-existing issue 1), which `pin-watch` covers
Sibling sweep: B2 (SPEC.md:242-252 asserts the pre-P4 truth of a surface this branch rewrote); every other surviving old-value mention (`26.6.6`, `2.9.0`, `1.6.1`) is a frozen ledger of another unit (`docs/fix/370-…`, `docs/features/695-…`, `docs/features/752-…`), a historical journal/LOGS entry, a roadmap arrow-history row, or the by-design provenance stamp in `src/model-capabilities.generated.ts` (AC8/O13) — clean otherwise: no live surface (skills/, template/, README, docs/workflow, docs/generated, RUNNER.md, AGENTS.md row) asserts an old value as current
Completeness: S1–S10 resolved — each S# maps to P1–P5 with `(Implements: S#)` and every task validator re-runs green here (phase-lint PASS, frozen install + pin-watch exit 0, lint-changeset ok, version-parity content PASS, docs-generate PASS, roadmap-settle PASS); obligations O1–O6 and O8–O13 verified with green re-runs, O7 non-reproducing (B1) | open ids: none
Spot check: bun scripts/docs-generate.mjs --check → match (E22 reported `3 checked · 0 missing · 0 stale · 0 orphaned` + `verdict: PASS`; observed identical, exit 0)
Verdict: NEEDS-DECISION (B1, B2)
```

## Command: observed (this run)

| command | observed |
|---|---|
| `bun scripts/pin-watch.mjs --check` | exit 0 · `pins checked: 17` · `no drift … VERDICT: PASS`, no `drift:` line (E13 reproduced) |
| `npm view @types/node version` / `yaml` / `@gtrabanco/pi-nan-provider` | `26.6.11` / `2.9.1` / `1.7.2` — independent registry probe for S1–S4 |
| `rg -c` pin counts (2 manifests / lock / changeset) | manifests `@types/node 26.6.11` 1+1, `yaml 2.9.1` 1, provider `1.7.2` 1; lock 1/1/1; old `26.6.6` in `packages/` 0; changeset `26.6.11` 2, `resolve-flow-scalar\|Alias.js` 2, `model-facts\|http-attempts` 4 |
| `bun scripts/lint-changeset.mjs .changeset/777-deps-pin-drift.md` | exit 0 · `ok 777-deps-pin-drift.md` (E18 reproduced) |
| `bun scripts/version-parity-gate.mjs --content --base origin/main` | exit 0 · `VERDICT: PASS`, both packages `changeset-intent` — re-run after main advanced, still PASS |
| `bun install --frozen-lockfile` | exit 0 · `Checked 178 installs across 194 packages (no changes)` |
| `git diff --stat origin/main...HEAD` | 13 files, 646 insertions(+), 81 deletions(-) — B1 evidence |
| `bun packages/agentic-workflow/bin/agentic-workflow.mjs phase-lint docs/fix/777-deps-pin-drift-combined/SPEC.md` | P1–P5 PASS (6/6 each) · `verdict PASS` |
| `bun scripts/roadmap-settle.mjs` | `verdict: PASS`, `violations: 0` (305 unit docs — +1 vs E22's 304 because main's #783 doc merged in mid-run) |
| `bun scripts/release.mjs plan` | exit 0 · train `5.0.2`, both packages patch, `plan only — nothing written` (E19 reproduced) |
| `bun scripts/version-parity-gate.mjs --pins` (+ `--package` legs) | exit 0 · `VERDICT: PASS` · `exact pins checked: 4` / `1` (A2, E2b/E2c reproduced) |
| `cd packages/pi-nan-agentic-workflow && bun run check:model-facts` | exit 0 · `derive-model-facts: immaterial — src/model-capabilities.generated.ts matches @gtrabanco/pi-nan-provider@1.7.2.`; `git diff --exit-code` on the artifact → 0 (AC8/O13) |
| `bun test --timeout=10000 test/*.test.mjs` (pi pkg, env-scrubbed) | **1203 pass / 0 fail** across 99 files (O11 head half) |
| `bun run test` (nan pkg) | **93 pass / 0 fail** + `immaterial` (O11/O13) |
| `git branch --show-current` | `fix/777-combined` (AC7) |
| `gh pr list --head fix/777-combined --json number,headRefOid,state` | exactly one: `#789`, `headRefOid c5d6216e2…` == local HEAD, `OPEN` (AC7/O12) |
| `gh pr view 789 --json body` | four `Closes #<n>` footers (#777–#780) (AC6); `mergeable: CONFLICTING` (A1) |
| `bun scripts/local-gate.mjs --no-bail --jobs 4` (env-scrubbed) | **`local-gate: PASS — 21 step(s) in 476s`** — root-suite exit 0 (incl. `PASS scripts/workflow-doctor.test.mjs`, `PASS scripts/normative-drift.test.mjs`), both crate suites, journal-carrier, log-immutability green (G3 reproduced) |
| base proofs (B1/B2) | `git diff --stat origin/main...origin/main` → empty (B1 base vacuous); `git show 05e34e19e:scripts/workflow-doctor.test.mjs \| rg -c '5\.0\.0'` → 5 at base vs 0 at head (B2) |

Read-only declaration: no commit, no push, no branch, no forge mutation, no
tracked file edited. The only write is this receipt (§4 mandate); no mutating
mode of any change-introduced command was executed (the change introduces no
commands), and every live-tree command run is the repo's own check-only
verifier. Temp artifact `/tmp/ev777-gate.log` removed after extraction.
