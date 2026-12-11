# planning-correction-924-verify-advisories.md — external-verify correction batch (2026-12-11)

One correction batch on the EXTERNAL VERIFY (2026-12-11, `external-verify.md`):
`VERIFIED` with 0 blockers and three advisories. Triage per the owner's ask —
"triage and fix those that deserve to fix but understand the context before fix":

- **Advisory 1 (duplicate `[#873]` Fixes rows)** — **fixes here.** The dup is a
  merge artifact born at `c58121749` (the 910 merge re-inserted what
  `ff747a68a` had settled; `efe56e3a8` removed it on `main` later the same
  evening, but this branch forked from `a91802bb6`, which still carried both
  rows). It reds `scripts/index-document.test.mjs` at every head of this
  branch — the same red E8/E10 disclosed and hatched around. Removing the
  trailing duplicate is the collapsed state the readers already keep
  (`Roadmap.mjs` keys by issue, last wins; the rows are byte-identical, so the
  deletion cannot change any reader's answer). No writer can express it:
  `rowUpsert` collapses only `## Features` NN dups and `fixRowUpsert` updates
  the first match it scans — neither deletes a Fixes-table duplicate — so the
  repo's "no hand edit" rule defers to the correction-ledger hand edit
  `dbe220e54` already established for this identical row pair (precedent
  CE-003 there). The sibling fix/915 branch carries the same one-row repair.
- **Advisory 2 (the "350 vs 352 folders" count)** — **dissolves; recorded, not
  repaired.** Re-measure: `f3f51ba32` carries 348 digit-prefixed unit folders
  with a `SPEC.md` + 2 `local-*` folders = **350 non-template unit folders** —
  E5's count is exact as written. The 352 the receipt measured swept the two
  `_TEMPLATE` folders too, which are not unit folders. The loose framing lives
  in the verification's own receipt, and this row is its correction: the
  receipt's evidence paragraph gains the precise decomposition. E5/O8 need no
  edit; the unit doc's numbers stand.
- **Advisory 3 (LANE_FLOW + GATE_INVENTORY currency)** — **fixes here.** The
  unit updated the crate README's `verify`/`unit-doc` rows but left the two
  tutorial rows that describe `unit-doc validate` stale: `docs/workflow/
  LANE_FLOW.md:299` and the `unit-lineage` row of `docs/workflow/GATE_INVENTORY.md:93`.
  Precedent `aa8bf9e40` (fix 842's documentation-currency commit) updated the
  same LANE_FLOW row when that unit added the obligations verdict — the
  tutorial row is the doc-currency surface for the op. Both edits stay
  one-line extensions inside the existing budget ceilings
  (`GATE_INVENTORY.md`: 199/10766 against 207/11083).

## Obligations (correction rows)

| obligation-id | authority-source | affected-use-case-or-invariant | phase | task | implementation-owner | validator | required-evidence | status |
|---|---|---|---|---|---|---|---|---|
| C1 | external-verify.md 2026-12-11, advisory 1 | `docs/ROADMAP.md` carries exactly one `## Fixes` row keyed `#873` and `scripts/index-document.test.mjs` is green at this head — the frozen-failure reproducer passes | P1 | P1 | execute-phase | `bun test scripts/index-document.test.mjs` exits 0 (10 pass / 0 fail) | E1: `bun test scripts/index-document.test.mjs` → 10 pass / 0 fail (2026-12-11) | verified |
| C2 | IR9/IR6-adjacent prose rule (no stale sibling) | no other committed doc or prose asserts two `#873` rows exist or that the table is otherwise fine | P1 | P1 | execute-phase | `rg -n 'nan-fleet-billing-recut' docs/ROADMAP.md` matches 1 line | E2: `rg -n "nan-fleet-billing-recut" docs/ROADMAP.md` → 1 line (`:302`, 2026-12-11) | verified |
| C3 | correction-bounds (§9) | the batch touches exactly the surfaces its rows name: the ROADMAP row deletion, the two tutorial-row extensions, the correction ledger itself, and the receipt's amended evidence paragraph — the unit doc's SPEC.md byte-unchanged — nothing else | P1 | P1 | execute-phase | `git diff --stat c312351f6` names exactly `docs/ROADMAP.md`, `docs/workflow/GATE_INVENTORY.md`, `docs/workflow/LANE_FLOW.md` (+ the two new unit-dir files untracked) | E3: `git diff --stat c312351f6` → 3 files, 2 insertions / 3 deletions; untracked: the ledger + the receipt (2026-12-11) | verified |
| C4 | external-verify.md 2026-12-11, advisory 3 | the two tutorial rows state the consumed-fence sweep beside the obligations verdict, without asserting anything false about the other | P1 | P1 | execute-phase | `rg -c 'unbalanced-fence|nested-opener' docs/workflow/LANE_FLOW.md` and `rg -c 'consumed-fence' docs/workflow/GATE_INVENTORY.md` each match 1 (LANE_FLOW names the two codes, GATE_INVENTORY names the check) | E4: both counts → 1 (2026-12-11) | verified |
| C5 | documentation budgets (documents section, no emitter) | the budgeted `GATE_INVENTORY.md` edit stays inside its ceilings (207 lines / 11,083 est) | P1 | P1 | execute-phase | `bun packages/agentic-workflow/bin/agentic-workflow.mjs skill-context --documents` prints `PASS context documents: 8 budgeted documents` | E5: PASS · `GATE_INVENTORY.md` 199 lines / 10,791 est, inside 207 / 11,083 (2026-12-11) | verified |
| C6 | external-verify.md 2026-12-11, advisory 2 | the receipt's evidence paragraph carries the folder-count decomposition (350 non-template at the cut; 352 swept included the two `_TEMPLATE` folders) and no row of this unit doc changes | P1 | P1 | execute-phase | `rg -c 'non-template unit folders' docs/fix/917-unit-doc-strict-fence-parse/external-verify.md` matches 1 | E6: count → 1; `git diff c312351f6..HEAD -- docs/fix/917-unit-doc-strict-fence-parse/SPEC.md` empty (2026-12-11) | verified |

## Planning evidence

| id | authority-kind | claim | source | freshness | affected-decision-or-obligation |
|----|----------------|-------|--------|-----------|---------------------------------|
| CE-001 | repository | the two `[#873]` rows are byte-identical (diff of lines 302 and 321 answers nothing), so deleting the trailing one cannot change any reader's answer | `diff <(sed -n 302p docs/ROADMAP.md) <(sed -n 321p docs/ROADMAP.md)` | current | C1 |
| CE-002 | repository | no writer can express the deletion: `rowUpsert` collapses only `## Features` NN dups (`src/edit/Roadmap.mjs` duplicate-NN corpus) and `fixRowUpsertEdits` updates the first issue-keyed match it scans — neither splices a Fixes-table duplicate | `packages/agentic-workflow/src/edit/Roadmap.mjs` (`rowUpsertEdits`, `fixRowUpsertEdits`) | current | C1 |
| CE-003 | repository | precedent for this exact repair: `dbe220e54` on `fix/915-config-validation-fail-fast` removed the same trailing duplicate as a one-row hand edit recorded by its own correction ledger (`docs/fix/915-config-validation-fail-fast/planning-correction-873-dup-rows.md`), and `efe56e3a8` did the same on `main` — this branch forked from `a91802bb6`, which predates both | `git show dbe220e54 --stat`; `git show efe56e3a8 -- docs/ROADMAP.md` | current | C1 |
| CE-004 | repository | the tutorial row is the doc-currency surface for the op: fix 842's currency commit (`aa8bf9e40`) extended the same `docs/workflow/LANE_FLOW.md` row when it added the obligations verdict | `git show aa8bf9e40 -- docs/workflow/LANE_FLOW.md` | current | C4 |
| CE-005 | measurement | `GATE_INVENTORY.md` measures 199 lines / 10,766 est against ceilings 207 / 11,083 — a one-line extension fits without a re-base | `runner skill-context --documents` read 2026-12-11 | current | C5 |
| CE-006 | measurement | the folder counts behind advisory 2: `f3f51ba32` = 348 digit-prefixed + 2 `local-*` = 350 non-template unit folders (E5 exact); the verification's 352 added the two `_TEMPLATE` folders, which are not unit folders | `find docs/features docs/fix -mindepth 2 -maxdepth 2 -name SPEC.md` decomposed by prefix at both revisions | current | C6 |
