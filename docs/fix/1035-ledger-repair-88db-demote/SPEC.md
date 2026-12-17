---
type: fix
scope: small
roadmap_summary: 88db8ccf0/2d23e10a4 reopened 336 folded rows across eight legacy review ledgers with dead fold citations; the repair re-points the reachable twins, re-proves the rest against the current tree, and bounds `roadmap fixrow` against a placeholder key cell.
---

# fix/1035-ledger-repair-88db-demote

> One-line: the annotate sweep demoted 336 folded findings across the eight
> legacy ledgers to `folded: no` with dead `fold <sha>` citations. The 74 rows
> with a subject-matched reachable main twin were re-pointed first (6757f3614);
> this unit closes the remaining 262 rows — subject-matched twins where one
> exists, the current-tree re-proof recorded in `reproof-evidence.md` where none
> does — and fixes the `roadmap fixrow` writer bound that emitted
> `[#undefined](url)` with a passing exit.

```text
doc-provenance@1
written_by: agentic-workflow@5.0.3
schema: @gtrabanco/agentic-workflow-schema@5.0.3
format: unit-doc@2
grammars: {"findings-table":1,"log-kind":1,"obligations":1,"unit-doc":1}
created_by: {"tool":"pi","model":{"name":"deepseek-v4-flash","version":"deepseek-v4-flash"},"reasoning_effort":"medium"}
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
SPEC.md | kept
decisions.md | kept
known-issues.md | kept
planning-obligations.md | kept
planning-evidence.md | kept
architecture-notes.md | kept
sources.md | kept
research.md | kept
```

## Issue

`#1035` — tracked issue in the project's forge, label `bug`, triaged `fix-now`
(S/M) 2026-12-17. The PR closes it via `Closes #1035`. The two dead
`[#undefined]` rows this issue's triage turn wrote were already removed by the
owner-directed inline batch 81717ddc3; the writer bound that would have refused
them is this unit's S3.

## Specs

**S1 — the demoted-ledger corruption and its eight-unit scope.**
> Commit `88db8ccf0` (2026-12-12, PR #939's ledger sweep) demoted folded findings rows from `folded: yes` to `folded: no` + appended `REOPENED — provenance unproven: <dead-sha>` in eight review ledgers, contrary to its own commit message (which claims the rows were re-pointed at main-history twins and `--check` green). Affected: units 20 (7→50 REOPENED), 36 (9→81), 79 (0→48), 65 (50), 28 (71), 69 (27), 73 (6), 76 (3). Every demoted row now carries a `fold <sha>` citation whose commit exists only on the abandoned `feat/agwo` lineage (never an ancestor of `main` or `HEAD`), so `ledger-provenance` buckets them open and the recount's annotate path cannot self-repair them (strip-then-rewrite loop, F58 class).

**S2 — the repair dispositions and their writers.**
> New repair unit off `main`: per row, either (a) re-point `fold <dead-sha>` at the subject-matched reachable main twin, restore `folded: yes`, strip the contradictory note (the ~48–60 twin rows, mechanically derivable), or (b) re-prove against the current tree and cite the repair commit that actually owns the fix, or (c) record the honest open state with a corrected note for the remainder. State writes only through the ledger's owning writers; `foldAnnotated` corpus pin moves with narration (the #769 precedent).

**S3 — the fixrow writer must refuse a placeholder key cell.**
> Writer defect found while registering this issue in `docs/ROADMAP.md` (triage turn, 2026-12-17):
>
> - `runner roadmap fixrow` accepted a payload with `url` but no `issue` and wrote a key cell `[#undefined](url)` with `Receipt: pass` — twice (2 reloads) — leaving 2 dead rows keyed `#undefined` that neither `fixrow` (issueKeyInCell reads `[#NNN]` or bare `NNN`) nor `roadmap row-remove` (nn matcher needs a numeric first cell) can address. The writer should refuse a `fixrow` payload whose key cell resolves to `#undefined` (`key-placeholder` refuses this shape for the Features table — the Fixes half lacks the same bound).

**S4 — the repair unit still owes both halves.**
> Still owed by this issue's repair unit: the writer-side key-placeholder bound for `fixrow` (the `[#undefined]`-with-PASS-receipt defect, reproducer in the earlier comment) and the 336-row re-point/re-proof repair itself (`/unit-lane --fix 1035`).

## Acceptance criteria

- **AC1 (S1, S2)** — all eight ledgers carry no `REOPENED — provenance unproven`
  note and every folded row cites a reachable commit whose subject claims its
  id: `bun packages/agentic-workflow/bin/agentic-workflow.mjs ledger-provenance
  <ledger> --check` exits 0 with `CHECK PASS` on units 20, 28, 36, 65, 69, 73,
  76 and 79.
- **AC2 (S2)** — every row still open after the 74 twin repairs is closed either
  against a reachable subject-matched fold commit (206 rows) or against the
  repair commit `60c020d27` whose `reproof-evidence.md` records the current-tree
  check for each of the 56 remaining rows; `git merge-base --is-ancestor 60c020d27
  HEAD` exits 0 and the markdown table has 56 evidence rows (57 `| `-rows with
  the header). `60c020d27` carried the table under the branch-slug path
  `docs/fix/1035-annotate-ledger-repair/reproof-evidence.md`, renamed unchanged
  into the unit dir by `3d7c8e2f1`.
- **AC3 (S2)** — the `foldAnnotated` structural pin follows the measured tree
  with narration: `bun test packages/agentic-workflow/test/findings-corpus.test.mjs`
  exits 0 with 479 annotated rows (234 + 245 restored fold markers).
- **AC4 (S3, S4)** — the reported `roadmap fixrow` reproducer is refused before
  a byte moves: `bun test packages/agentic-workflow/test/edit.test.mjs` exits 0
  with the `key-placeholder` refusal cases and the CLI reproducer exits 2.
- **AC5 (S1, S2)** — no row in the eight ledgers cites a dead fold marker:
  `git diff e3ebbdc19 -- docs/features/20-.../review-findings.md` shows only the
  repaired cells and `rg -n 'REOPENED — provenance unproven' docs/features/20-.../review-findings.md ...` matches 0.
- **AC6** — the declared verification commands run green at the final head:
  `bun test packages/agentic-workflow/test/edit.test.mjs`,
  `bun test packages/agentic-workflow/test/findings-corpus.test.mjs`,
  `bun packages/agentic-workflow/bin/agentic-workflow.mjs roadmap check
  docs/fix/1035-ledger-repair-88db-demote/SPEC.md` and `bun scripts/local-gate.mjs`
  pass.

## Impact

- `docs/features/{20,28,36,65,69,73,76,79}-*/review-findings.md` — 262 rows
  restored to `folded: yes`, dead/contradictory markers stripped, each row
  citing either its reachable subject-matched fold commit or the unit's
  re-proof commit `60c020d27`.
- `packages/agentic-workflow/src/edit/Roadmap.mjs` — `fixRowUpsertEdits`
  validates the issue key before composing a row and refuses `key-placeholder`
  over `invalid-document`; no write happens on refusal.
- `packages/agentic-workflow/README.md` — the roadmap row states the bound.
- `packages/agentic-workflow/test/edit.test.mjs` — red-first cases pin the SDK
  and CLI refusals (commit `1fd3d1e68` red, `20216777a` green).
- `packages/agentic-workflow/test/findings-corpus.test.mjs` — the structural
  `foldAnnotated` pin moves 234 → 479 with its narrated provenance.
- `.changeset/fixrow-key-placeholder.md` — patch intent for the crate.
- `docs/fix/1035-ledger-repair-88db-demote/reproof-evidence.md` — the 56-row
  current-tree re-proof table carried by commit `60c020d27` (which staged it
  under the branch-slug path `docs/fix/1035-annotate-ledger-repair/`; `3d7c8e2f1`
  renamed it into the unit dir, content unchanged).
- `docs/features/55-executable-golden-fixture/review-findings.md` and
  `docs/features/60-path-protection-guards/review-findings.md` — the 30
  `REOPENED` rows the same annotate class demoted (not covered by 88db8ccf0's
  six-ledger sweep) re-pointed at their reachable subject-matched fold twins;
  `folded: yes` restored; both ledgers `--check` green.

## Surfaces

- docs
- packages/agentic-workflow

## Integration surfaces

| Surface or consumer | Wiring this unit delivers | Status |
|---------------------|--------------------------|--------|
| legacy review ledgers (8) | rows closed with reachable subject-claimed fold commit or repair commit `60c020d27` | `docs/features/*/review-findings.md` |
| `ledger-provenance --check` | reads the restored markers as proven-cited on all eight files | verified in E3 |
| `workflow-status` sensor | the eight ledgers stop projecting fix-now rows | `fix_now` 345 → 96 measured (E4) |
| `roadmap fixrow` writer | refuses missing/placeholder issue before write, exit 2 with `EDIT REFUSAL — key-placeholder` | `src/edit/Roadmap.mjs` |
| `findings-corpus` structural pin | measured `foldAnnotated` 479 pinned with narration | `test/findings-corpus.test.mjs` |

## Non-functional requirements

| Requirement | Applies to | Status |
|-------------|-----------|--------|
| error states | `fixRowUpsertEdits` | covered — invalid issue returns typed refusal, leaves bytes unchanged |
| observability | hex key/CLI output | covered — refusal names `key-placeholder` and the received value on stderr; stdout stays empty on refusal |
| a11y, i18n-and-copy, security | docs/ledger rows | `n/a` — no UI or secret-bearing surface |

## Retirements

Nothing is retired: the change restores row states in place (the ledger's own
schema) and adds one writer validation. No vocabulary member is retired.

## Non-goals

- No migration of legacy side ledgers to `## Findings`/`## Log` (LEDGERS.md:
  a legacy unit is never rewritten to migrate it).
- No change to `ledger-provenance`'s proof contract: a marker must still name a
  reachable commit whose subject claims the row.
- ~~No backfill or rewrite of rows in ledgers outside the eight affected units~~
  superseded 2026-12-17 (owner directive in-session): the 30 `REOPENED` rows in
  the `55` and `60` ledgers — the same demote class this unit repairs, not
  covered by 88db8ccf0's sweep — are re-pointed at their reachable
  subject-matched fold twins (disposition (a), mechanically derivable); the rest
  of the upstream ledgers (`214`, `286`, `166`) stay untouched.
- No second solution writer for the roadmap table: the bound rides the existing
  `fixRowUpsertEdits` refusal path.

## Risk tier

```json
{
  "contract": "risk-tier-verdict@1",
  "tier": "high",
  "reason": "1 path(s) touch a named high-risk surface: destructive (packages/agentic-workflow/test/edit.test.mjs · node:fs · rmSync)",
  "reason_kind": "named-high-risk",
  "task_size": {
    "understood": true,
    "contained_risk": "named",
    "resumable_from_diff": true,
    "ceremony": "unit-doc+review-change",
    "verification": "review-change"
  },
  "signals": [
    {
      "path": "packages/agentic-workflow/test/edit.test.mjs",
      "signal": "destructive"
    }
  ],
  "paths": {
    "changed": [
      "packages/agentic-workflow/src/edit/Roadmap.mjs",
      "packages/agentic-workflow/test/edit.test.mjs",
      "packages/agentic-workflow/README.md",
      ".changeset/fixrow-key-placeholder.md",
      "packages/agentic-workflow/test/findings-corpus.test.mjs",
      "docs/features/20-runtime-guardrails-progressive-skills/review-findings.md",
      "docs/features/28-evidence-grounded-spec-plan-review/review-findings.md",
      "docs/features/36-verification-contract-hygiene/review-findings.md",
      "docs/features/65-doc-toolchain/review-findings.md",
      "docs/features/69-review-conformance/review-findings.md",
      "docs/features/73-lane-closeout-handoffs/review-findings.md",
      "docs/features/76-lane-product-route/review-findings.md",
      "docs/features/79-spec-by-reference/review-findings.md",
      "docs/fix/1035-ledger-repair-88db-demote/SPEC.md",
      "docs/fix/1035-ledger-repair-88db-demote/reproof-evidence.md",
      "docs/ROADMAP.md"
    ],
    "escalating": [
      "packages/agentic-workflow/test/edit.test.mjs"
    ]
  }
}
```

- **Tier** — `high` · **Task Size** — `named`
- **Named high-risk item** — `packages/agentic-workflow/test/edit.test.mjs`
  carries the classifier's `destructive` signal (`node:fs` · `rmSync`), the
  existing fixture-cleanup pattern in the crate suite; no production delete
  surface is added.
- **Review leg** — this unit runs the owner's local inline apply workflow; the
  owner is the external verifier (D1).

## Future

none

## Future cost

A future ledger sweep that changes a fold cell must run `ledger-provenance
--annotate` and keep the `foldAnnotated` pin narrated; a new writer path for
`## Fixes` rows must validate its issue key with the same `key-placeholder`
bound instead of composing a template-literal placeholder.

## Applicable tests

- `packages/agentic-workflow/test/edit.test.mjs` — 3 new cases (SDK
  missing-issue, nullable placeholders, CLI reported reproducer) plus existing
  roadmap writer regressions.
- `packages/agentic-workflow/test/findings-corpus.test.mjs` — the measured
  `foldAnnotated` pin 479.
- `bun packages/agentic-workflow/bin/agentic-workflow.mjs ledger-provenance
  <ledger> --check` on the eight repaired ledgers.
- `bun scripts/local-gate.mjs --skip-network` — the repository gate.

## Known pre-existing issues

- `ledger-provenance --annotate` still re-opens an unproven marker rather than
  inferring a twin; this unit resolves the corpus with per-row proof, not by
  changing that tool (`does-not-affect`: `--check` is green and `--annotate`
  is idempotent on the repaired files).
- Non-`REOPENED` open rows remain in some of the eight legacy ledgers from
  earlier upstream state (`does-not-affect`: this unit's scope is the 336 rows
  demoted by the sweeps, not retroactive closure of unrelated rows).

## Tasks

- P1 — Land the red-first `roadmap fixrow` refusal cases at commit `1fd3d1e68`, observed 53 pass / 3 fail (validator: `bun test packages/agentic-workflow/test/edit.test.mjs` exits 1 naming the three key-placeholder cases)
  (Implements: S3, S4)
  - Relevant files: packages/agentic-workflow/test/edit.test.mjs
- P2 — Implement the `key-placeholder` bound in `fixRowUpsertEdits` and state it in the README + changeset at commit `20216777a`, observed 56 pass / 0 fail (validator: `bun test packages/agentic-workflow/test/edit.test.mjs` exits 0)
  (Implements: S3, S4)
  - Relevant files: packages/agentic-workflow/src/edit/Roadmap.mjs, packages/agentic-workflow/README.md, .changeset/fixrow-key-placeholder.md
- P3 — Record the current-tree re-proof for the 56 unrecoverable rows (table staged at `60c020d27` under the branch-slug path `docs/fix/1035-annotate-ledger-repair/reproof-evidence.md`, renamed into the unit dir by `3d7c8e2f1`), repair the 262 rows across the eight ledgers, and re-pin `foldAnnotated` with narration at commits `60c020d27` and `e7dcfa4c1` (validator: `bun packages/agentic-workflow/bin/agentic-workflow.mjs ledger-provenance docs/features/20-runtime-guardrails-progressive-skills/review-findings.md --check` exits 0 and `bun test packages/agentic-workflow/test/findings-corpus.test.mjs` exits 0)
  (Implements: S1, S2)
  - Relevant files: docs/fix/1035-ledger-repair-88db-demote/reproof-evidence.md, docs/features/20-runtime-guardrails-progressive-skills/review-findings.md, docs/features/28-evidence-grounded-spec-plan-review/review-findings.md, docs/features/36-verification-contract-hygiene/review-findings.md, docs/features/65-doc-toolchain/review-findings.md, docs/features/69-review-conformance/review-findings.md, docs/features/73-lane-closeout-handoffs/review-findings.md, docs/features/76-lane-product-route/review-findings.md, docs/features/79-spec-by-reference/review-findings.md, packages/agentic-workflow/test/findings-corpus.test.mjs
- P4 — Run the declared verification at head and close the ledger states (validator: `bun packages/agentic-workflow/bin/agentic-workflow.mjs unit-doc 1035-ledger-repair-88db-demote validate` answers ok true and `bun scripts/local-gate.mjs --skip-network` exits 0)
  (Implements: S1, S2, S3, S4)
  - Relevant files: docs/fix/1035-ledger-repair-88db-demote/SPEC.md, docs/ROADMAP.md

```text
task-spec-link@1
kind | shape | what it orders
link | (Implements: S<n>, S<m>, …) | the requirements this task delivers; metadata, never task text
```

### Planning evidence

| id | authority-kind | claim | source | freshness | affected-decision-or-obligation |
|---|---|---|---|---|---|
| PE-001 | repository | 88db8ccf0 demoted rows in six ledgers and 2d23e10a4 reopened the remaining upstream rows; the current tree holds 262 rows carrying `REOPENED — provenance unproven` across the eight reconfirmed ledgers | `git show 88db8ccf0`, `git show 2d23e10a4`, measured `rg -c REOPENED` at base `c9e83e0f3` | current | O1, O2 |
| PE-002 | repository | `ledger-provenance --check` proves a closed row only when its marker names a commit reachable from HEAD whose subject claims the row id; open rows pay no proof | `packages/agentic-workflow/src/runner/sensors/ledger-provenance.mjs` marker/proof branches | current | O1, O2 |
| PE-003 | repository | 206 of the 262 rows have a reachable subject-matched twin (history markers from the pre-demote ledger); the remaining 56 have no reachable twin whose subject claims the id | `git log --format=%H%x1f%s` and per-file ledger history walk at `c9e83e0f3`; re-proof table in `reproof-evidence.md` | measured 2026-12-17 | O1, O2 |
| PE-004 | repository | `fixRowUpsertEdits` composes its create key from `issue` without validation, so `roadmap fixrow` with a `url` and no `issue` writes `[#undefined](url)` and exits 0 with `ok:false` | `packages/agentic-workflow/src/edit/Roadmap.mjs:746-812`; reproducer at base | current | O4, O5 |
| PE-005 | repository | `findings-corpus` counts fold annotations from the route cell and the measured tree moves 234 -> 479 after the repair; findings/reviewMarks stay 1215/242 | `bun packages/agentic-workflow/bin/agentic-workflow.mjs findings-corpus --json` at this head | current | O3 |

### Obligations

| obligation-id | authority-source | affected-use-case-or-invariant | phase | task | implementation-owner | validator | required-evidence | status |
|---|---|---|---|---|---|---|---|---|
| O1 | S1, S2, AC1 | each of the 262 demoted rows in the eight ledgers is restored to `folded: yes` with a reachable subject-claimed marker and no REOPENED note | P3 | P3 | execute-phase | `bun packages/agentic-workflow/bin/agentic-workflow.mjs ledger-provenance <ledger> --check` exits 0 on all eight ledgers | the per-ledger readouts in E3 | verified |
| O2 | S2, AC2 | every row without a reachable subject-matched twin is re-proved against the current tree and carried by repair commit `60c020d27` with per-row evidence | P3 | P3 | execute-phase | `test "$(rg -c '^\\| ' docs/fix/1035-ledger-repair-88db-demote/reproof-evidence.md)" -eq 57` exits 0 (56 evidence rows + the header row; the file is 73 lines) | the file and commits `60c020d27` + `3d7c8e2f1` in E3 — `60c020d27` carried the table under the branch-slug path `docs/fix/1035-annotate-ledger-repair/reproof-evidence.md`, which `3d7c8e2f1` renamed into the unit dir unchanged | verified |
| O3 | S2, AC3 | the `foldAnnotated` structural pin carries the measured value with narration | P3 | P3 | execute-phase | `bun test packages/agentic-workflow/test/findings-corpus.test.mjs` exits 0 | the suite readout in E4 | verified |
| O4 | S3, S4, AC4 | a `roadmap fixrow` payload without a numeric `issue` refuses `key-placeholder` before writing any byte and exits 2 | P2 | P2 | execute-phase | `bun test packages/agentic-workflow/test/edit.test.mjs` exits 0 | the suite readout in E2 | verified |
| O5 | S3, AC4 | the reported CLI reproducer leaves the Fixes table byte-identical and emits no `[#undefined]` row | P2 | P2 | execute-phase | `bun test packages/agentic-workflow/test/edit.test.mjs` exits 0 with the CLI reproducer case and `! rg -q '\[#undefined\]' docs/ROADMAP.md` exits 0 | the suite readout in E2 | verified |
| O6 | AC5, AC6 | no dead or contradictory REOPENED note survives in the eight ledgers and the declared verification runs green at head | P4 | P4 | execute-phase | `bun packages/agentic-workflow/bin/agentic-workflow.mjs unit-doc 1035-ledger-repair-88db-demote validate` exits 0 and `rg -n 'REOPENED — provenance unproven' docs/features/20-runtime-guardrails-progressive-skills/review-findings.md docs/features/28-evidence-grounded-spec-plan-review/review-findings.md docs/features/36-verification-contract-hygiene/review-findings.md docs/features/65-doc-toolchain/review-findings.md docs/features/69-review-conformance/review-findings.md docs/features/73-lane-closeout-handoffs/review-findings.md docs/features/76-lane-product-route/review-findings.md docs/features/79-spec-by-reference/review-findings.md` matches 0 | the command readouts in E5 | verified |

## Triaged steps

> Verbatim from `bun packages/agentic-workflow/bin/agentic-workflow.mjs unit-route --triage 1035-ledger-repair-88db-demote` at this cut:

```text
TRIAGE — 1035-ledger-repair-88db-demote (fix)
Steps: plan, implement, tests, evidence, review, docs
Tiers: plan: cheap, implement: cheap, tests: strong, evidence: strong, review: strong, docs: cheap
Skipped: research: trivial scope, design: trivial scope, release: not a feature
Budget: strong
relay: bootstrap-needed — no packet at .agentic-workflow/relays/1035-ledger-repair-88db-demote
relay-seam: ask (relay.seam; absent = relays) — the question stays open
relay-next: create .agentic-workflow/relays/1035-ledger-repair-88db-demote/ (charter → docs/fix/1035-ledger-repair-88db-demote/SPEC.md) · ASK the owner: relay legs, or inline `/execute-phase 1035-ledger-repair-88db-demote P1` · STOP for the answer
```

> The owner runs this unit through the local inline apply workflow (no relay,
> no `/execute-phase` hand-off): the relay line above is the sensor's standing
> answer, recorded verbatim, not the route this session takes.

## Findings

| id | S# / file:line | axis | severity | impact | class | route |
|---|---|---|---|---|---|---|

## Log

- **L1** — 2026-12-17, the issue, verbatim from the tracked body and triage
  comments: issue `#1035` body quoted in S1/S2 above; the writer defect comment
  quoted in S3; the follow-up quote in S4.
- **E1** — 2026-12-17, red-first `bun test packages/agentic-workflow/test/edit.test.mjs` at commit `1fd3d1e68` · exit 1 · 53 pass / 3 fail, the three `key-placeholder` cases.
- **E2** — 2026-12-17, `bun test packages/agentic-workflow/test/edit.test.mjs` at commit `20216777a` · exit 0 · 56 pass / 0 fail (the fixrow bound, CLI reproducer exit 2, and existing writer cases).
- **E3** — 2026-12-17, `ledger-provenance --check` on the eight repaired ledgers at commit `e7dcfa4c1` · exit 0 · `CHECK PASS` on each; re-proof commit `60c020d27` carries the 56-row current-tree table.
- **E4** — 2026-12-17, `bun packages/agentic-workflow/bin/agentic-workflow.mjs findings-corpus --json` · exit 0 · `findings 1215 · reviewMarks 242 · legacyLedgers 56 · foldAnnotated 479 · units 391`; `bun test packages/agentic-workflow/test/findings-corpus.test.mjs` · exit 0 · 18 pass / 0 fail.
- **E5** — 2026-12-17, final evidence at the head: `bun scripts/local-gate.mjs --skip-network` · exit 0 · `local-gate: PASS — 19 step(s) in 353s` (crate bun 258s, crate node 46s, docs-generated projection, corpus delta, secret scan, red-first all PASS).
- **D1** — 2026-12-17, owner's local inline apply route (`aw-apply`): the computed tier is high because the touched test suite carries the classifier's `destructive` signal, but the owner is the external verifier; no `review-change` / `audit-pr` leg runs on this unit's own surgery.
- **E6** — 2026-12-17, EXTERNAL VERIFY receipt at `external-verify.md` (base `c9e83e0f3`, head `a85e23f48`) named 1 blocker: the O2 validator literal (`wc -l -eq 58`) never reproduced green on this branch — the evidence file is 73 lines / 57 `| `-rows (56 evidence rows + header), and commit `60c020d27` staged the table under the branch-slug path `docs/fix/1035-annotate-ledger-repair/reproof-evidence.md`, renamed unchanged into the unit dir by `3d7c8e2f1`. Correction batch 1: O2's validator re-cut to the file's own row count (`rg -c '^\\| '` = 57), with AC2, the Impact entry and task P3 naming the real staging path; validator run green in-session. Obligations statuses stay `verified` (O2's substance always reproduced; only the validator literal was wrong).
- **E7** — 2026-12-17, scope extension (owner directive; disposition (a) of S2): the 30 `REOPENED` rows in the ledgers of units 55 (4 rows: F1–F3, F5) and 60 (26 rows: F1–F29 except F4/F9/F11/F12/F14/F15, which carry other routes) re-pointed at their reachable subject-matched fold twins — every dead token had exactly one reachable twin with a byte-identical subject (55: `c32525c→40205d208`, `9547f97→a7b770bb8`, `d0623bd→382f99ca7`; 60: `62b544f→11a99fbeb`, `77e2289→bf9e38951`, `b3f91b0→60b29dfc5`, `4f2e8be→67d7cea09`, `e153934→49d7844c0`, `fd4e16a→9709c89cb`, `20e3b88→f47c99802`, `777c4f1→7e60372c7`, `293875d→40644bc6f`, `7352186→525d8d3fb`); contradictory notes stripped, `folded: yes` restored. `ledger-provenance --check` exits 0 on both (55: 4 proven-cited / 1 open by route, CHECK PASS; 60: 26/26 proven-cited, CHECK PASS); the `workflow-status` fix-now census drops 96 → 66 with zero residual REOPENED; the `foldAnnotated` pin moves 479 → 509 with narration (+30).

## Next

Owner external verification of the branch (diff, obligations, gate receipt).

## References

Issue `#1035`; predecessor repair wave `6757f3614`; upstream corruption commits `88db8ccf0`, `2d23e10a4`, `e3ebbdc19`; twin precedent `#769` (findings corpus re-pin); `docs/fix/1035-ledger-repair-88db-demote/reproof-evidence.md`.

## Branch

`fix/1035-annotate-ledger-repair`

## Depends on

none

## Regression scope

- `roadmap fixrow` with a valid issue and no url still creates a bare issue
  key or preserves an existing row's key link; `roadmap rowUpsert`, `roadmap
  remove`, and the checker suite behave unchanged (`bun test
  packages/agentic-workflow/test/edit.test.mjs` exits 0).
- `ledger-provenance --check` stays green on the eight repaired ledgers and
  its `--annotate` pass is a no-op on them.
- `findings-corpus` keeps findings/reviewMarks at 1215/242 while the structural
  `foldAnnotated` pin moves 234 → 479.
