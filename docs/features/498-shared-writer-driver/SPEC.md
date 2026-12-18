---
type: feature
scope: medium
---

# 498 — shared-writer-driver

> One-line: a collision-safe write path for the repository's shared documents — a runtime writer driver (key-based splice, CAS, typed receipts) plus a file-class git merge-driver layer.

```text
doc-provenance@1
written_by: agentic-workflow@4.10.0
schema: @gtrabanco/agentic-workflow-schema@4.10.0
format: unit-doc@2
grammars: {"findings-table":1,"log-kind":1,"obligations":1,"unit-doc":1}
```

## Specs

Requirements, each numbered `S#` and quoting the requester's own words verbatim
between the quote markers. Cut one requirement per distinct ask, in the order the
issue states them. **A later correction is appended under its own id**
(`S1a`, `S2a`, …) and never rewrites the id it corrects.

**S1 — Goal: two layers, forge-agnostic (issue Goal, verbatim).**
> A collision-safe write path for the repository's shared documents — the ones several concurrent sessions and PRs write and overwrite: `docs/ROADMAP.md` (both tables), `docs/workflow/SKILL_CONTEXT_BUDGETS.json`, `docs/workflow/REPOSITORY_STATE.md`, and the residual case of `docs/generated/**`. Today `docs/LOGS.md` is already collision-safe (journal fragments + deterministic aggregate) and `docs/generated/**` has a git merge driver (#420), but `ROADMAP.md` writes are whole-file rewrites with no concurrency guard (`src/edit/Roadmap.mjs` — last-write-wins), the `## Fixes` rows have no writer at all (edited by hand, per `RELEASE.md`: "no `NN` column, so `rowUpsert` does not apply"), and the other shared files have neither layer.
>
> Deliver it as two layers, forge-agnostic by construction:
>
> 1. **Runtime writer driver** (in `packages/agentic-workflow`, shaped like `journal-driver-contract@1`): key-based splice instead of whole-file rewrite, CAS — a write refuses with a named `stale-read` rejection when the file changed since the writer's read —, typed receipts, shared conformance suite, predictable failure. Pure Node; no git, no network.
> 2. **Git merge-driver layer** (generalizing the #420 pattern by file class): mechanical union of independent edits (e.g. two branches each inserting a different roadmap row), and semantic conflicts (both branches flipping the same row's status cell) surfaced as a real merge conflict — never silently resolved. Plain git local mechanics: runs wherever a `git merge` runs, no GitHub or forge API involved. CI already validates the post-merge result.

**S2 — Business value (issue, verbatim).**
> Parallel sessions/lanes (the batch-scheduler direction) stop losing each other's writes on shared index documents; integrations of `main` into feature branches stop producing hand-merge work on rows no author actually touched; the CLI gains the missing writers so no shared file is edited by hand.

**S3 — In scope (issue, verbatim bullets).**
> - Writer-driver contract in `packages/agentic-workflow` + shared `runDriverConformance`-style suite; ROADMAP `rowUpsert`/`annotate` and a new `## Fixes`-row writer on top of it.
> - File-class git merge drivers: `docs/ROADMAP.md` (row union by key; status-cell conflict surfaced), `docs/workflow/SKILL_CONTEXT_BUDGETS.json` (structural merge or fail-closed refusal — decide at plan), `docs/workflow/REPOSITORY_STATE.md` (frozen facts — decide at plan), `docs/generated/**` residual aligned with the existing driver.
> - CLI surface in the `agentic-workflow` bin for the new write operations (receipts, `--json`).
> - Docs ownership: AGENTS.md ownership line, `docs/workflow/GATE_INVENTORY.md` rows, package README contract block, normative-surfaces table rows for any new vocabulary.

**S4 — Out of scope (issue, verbatim bullets).**
> - Forge-side merge machinery or any forge API (CI already validates post-merge; unchanged).
> - A lock service or daemon; `docs/LOGS.md` and changesets (already collision-safe).
> - New skills (writers are consumed through the existing skills' prose + the CLI).

**S5 — Acceptance criteria (issue, verbatim bullets).**
> - Two concurrent writers to the same `ROADMAP.md` in one checkout: the second write refuses with `stale-read` (CAS) instead of last-write-wins; the receipt names both revisions.
> - A `## Fixes` row is writable via the CLI (no hand edit).
> - Merge driver: two branches each inserting a different row merge mechanically into the union; two branches flipping the same row's status exit nonzero and leave a real conflict for the human/agent.
> - A driver that rewrites foreign bytes, drops lines, or accepts a stale read fails the shared conformance suite.
> - Red-first sibling suites (red commit then green), bun-first, context budgets within ceilings, no network in any layer.
> - Docs updated in the same PR (README, GATE_INVENTORY, AGENTS.md row).

**S6 — Dependencies (issue, verbatim).**
> None — nothing must merge first. Related (soft order, no blocker): #420 (`docs-generated` merge driver — this generalizes its pattern to file classes), and the journal driver contract in `packages/agentic-workflow/README.md` (the contract shape this driver mirrors).

**S8 — owner direction 2026-11-11 (correction, verbatim).**
> "Fix #2 and #3 in this unit; do not create new branches or new PRs. And: note it on 507 and on PR 513; set PR 513 as blocked by 512." (owner, translated from Spanish)

**S7 — Open questions / risks (issue, verbatim).**
> - Merge-driver config is per-checkout (`--install`), a git limitation already documented in #420 — the arming step must be documented beside `--install-hook`.
> - `REPOSITORY_STATE.md` is resolver-only: should the merge driver refuse non-resolver sides, or only union? (decide at plan)
> - `SKILL_CONTEXT_BUDGETS.json`: structural JSON merge vs fail-closed refusal. (decide at plan)
> - Size: at triage, consider splitting into two dependent units — runtime layer first, git layer second.

### Frozen request (verbatim, §1)

- **S1** — "Apply to this repository: issue #498" (the user's entire message; issue #498's body carries the requirements quoted above). The user message also carries the governing local workflow (intent resolution, frozen-failure corpus, fixtures-first, inline work, ledger freeze, test-first differential slices, docs-and-state-in-change, writer verification, correction bounds) — it is the process authority for this unit, not a requirement the deliverable implements.

**Interpretation decisions** (recorded, not silent):

- **D1 — unit home.** The workflow's §5 names `docs/fix/<issue>-<topic>/` as the ledger home; #498 is a feature (roadmap Features table, `feat/` branch, label `feature`), and the repo's routing reads feature unit docs from `docs/features/<n>-<topic>/` (precedent: inline-applied features #388, #427, #105). The unit is cut here, with the feature template. A feature unit doc in `docs/fix/` would break `roadmap check`'s path-based kind detection.
- **D2 — split decision (S7 bullet 4).** One unit, two ordered layers: P1–P3 build and gate the runtime layer before the git layer starts (P4–P5). The issue's split recommendation ("runtime layer first, git layer second") is preserved as intra-unit phase order; the inline application delivers one branch and one diff, so two dependent units would only duplicate the ledger ceremony without changing the merge order.
- **D3 — budgets class (S7 bullet 3).** `SKILL_CONTEXT_BUDGETS.json` gets a **structural merge**: recursive union keyed by JSON object key (per-skill/route keys are the common case), differing leaf scalars on the same key surface as a real conflict. Rationale: the file mixes owner-set ceilings with measured counts; two branches touching different skills is the common case, and two branches setting the same ceiling differently is a genuine decision conflict a union must never hide.
- **D4 — repository-state class (S7 bullet 2).** `REPOSITORY_STATE.md` is resolver-only, so the merge driver **fails closed always**: any concurrent side change to frozen facts is a conflict for the resolver, never unioned. A merge driver that silently unions two edits to frozen facts would fabricate a state neither side wrote.
- **D5 — CAS scope.** CAS (`stale-read`) is enforced when the caller supplies the revision it read (`expected`); without it, the write behavior is byte-identical to today (differential-pinned, O6). Existing CLI callers and skill prose are unchanged; new calls use `roadmap read` → `--expect <hash>`.

## Impact

- Consumers of `packages/agentic-workflow/src/edit/Roadmap.mjs`: the CLI (`roadmap rowUpsert`/`annotate`/`check`), the settle validators and sensors that read its receipts. Receipt shapes stay (`service/op/path/schema/before/after/ok`); the write path beneath them becomes splice + optional CAS.
- New consumers: the fixes-row writer (`roadmap fixrow`) for the release step that today hand-edits the Fixes table; the merge drivers at merge time (armed per checkout).
- `cli.surface.test.mjs` pins the README usage line to the bin's subcommand tokens — no new top-level subcommand is added (all new ops live under `roadmap`), so the usage line does not move; the README's roadmap prose gains the new operations.
- `.gitattributes` gains three file-class lines; unarmed checkouts degrade to git's textual merge (the same documented degradation #420 accepts), and `--install` arms the drivers.
- `docs/ROADMAP.md` edits (row settle) re-render the docs projection — via `bun scripts/docs-generate.mjs`, never hand-edited.
- Budgets: `AGENTS.md` grows the ownership line; measured at the change with `bun scripts/check-skill-context.mjs --documents`, ceilings re-pinned through the emitter only if a ceiling moves.

## Retirements

- The hand edit of `## Fixes` rows: `skills/unit-lane/references/RELEASE.md` states "no `NN` column, so `rowUpsert` does not apply" — replaced by the `roadmap fixrow` writer; replacement evidence: `rg -n 'rowUpsert does not apply' skills/ docs/ --glob '!docs/features/498-shared-writer-driver/**'` → 0 live matches after the change (the unscoped command matches only this unit's own citations of the retired phrase — recorded in O4). The settle instructions that implied the old world are repaired too (`execute-phase/SKILL.md`, `unit-lane/references/PLAN.md` — external-verify B3).
- Nothing else: #420's `scripts/docs-generated-merge.mjs` stays (this unit generalizes the pattern by class, it does not replace the projection driver); the whole-file `writeFileSync` in `Roadmap.mjs` is replaced by the driver's splice write.

## Non-goals

- No forge-side merge machinery or forge API (S4).
- No lock service or daemon; `docs/LOGS.md` and changesets untouched (S4).
- No new skills; no edits to existing skill prose (S4).
- No CAS retrofit of other writers (`Budgets.mjs`, `Changelog.mjs`, `Manifest.mjs`, `UnitDoc.mjs`) — the driver is the shared base those can adopt later; this unit lands the contract + the roadmap family, per S3 scope.

## Risk tier

Computed, never chosen — `node scripts/ceremony.mjs tier classify` over the change's paths (2026-11-10, recorded in the `## Log`):

- **Tier** — `high` · **Task Size** — `understood: true, contained_risk: named, resumable_from_diff: true` (`ceremony: unit-doc+review-change`, `verification: review-change`)
- **Named high-risk item** — `signals[0]`: `destructive` — `packages/agentic-workflow/bin/agentic-workflow.mjs` (the CLI writes files); `signals[1]`: `publish` — `skills/unit-lane/references/RELEASE.md`
- The high tier's `review-change` pass is **replaced by the owner's external verification** (the apply workflow's governing rule: the repo never runs its own review machinery on its own surgery; the ledger freeze + the owner's verdict are the ceremony actually paid). The live-tree guard bounds the destructive surface: every mutating path ran in scratch fixtures before any live-tree touch, and the one accidental live write (the budgets manifest, during P5 fixture debugging) was disclosed, reverted and re-guarded (see `## Log` P4).

## Future

- **2026-11-10 (owner, open)** — migrate the remaining writers (`Budgets.mjs`, `Changelog.mjs`, `Manifest.mjs`, `UnitDoc.mjs`) onto the shared driver. This unit never implements it.

## Future cost

- Every future writer over a shared document implements through `writer-driver-contract@1` and runs `runWriterConformance` before it ships (binds future contributors; owner: the package README contract block).
- A new file class (a new shared document) is registered in one place — the class map in `scripts/shared-doc-merge.mjs` — with its `.gitattributes` line and install entry; never a fourth ad-hoc driver (binds future units touching shared docs).

## Applicable tests

- `packages/agentic-workflow/test/writer.driver.test.mjs` (new — driver core, CAS, conformance harness catches violating writers)
- `packages/agentic-workflow/test/edit.test.mjs` (existing roadmap writer behavior holds; fixes-row writer; CAS refusal)
- `packages/agentic-workflow/test/cli.surface.test.mjs` (README usage parity — unchanged tokens)
- `scripts/shared-doc-merge.test.mjs` (new — fixture git merges: union, conflict, fail-closed classes, install)
- Root suite + `bun scripts/docs-generate.mjs --check` + `bun scripts/check-skill-context.mjs` (routes and documents)

## Known pre-existing issues

- **LOGS.md:2306 (unit 32 finding F19: "roadmap write clobbered by merge")** — affects: this unit exists to close that failure class; the runtime CAS half covers same-checkout writers, the merge-driver half covers branch integrations.
- **The features table is not number-sorted** (rows 99/104/100/101/…): does-not-affect — the union driver appends new rows deterministically at the end of the table block, it never re-sorts.
- **`scripts/roadmap-settle.test.mjs` red at head: `docs/features/494-telemetry-by-turn/SPEC.md:1 row-missing`** — the unit doc exists with no roadmap row for NN 494; verified present at the base commit `27275c94` too (`git show 27275c94:docs/ROADMAP.md` carries no `| 494 |` row), so this drift predates the unit and is **not** caused by it. does-not-affect: this unit's own row (498) settles green; the 494 row belongs to that unit's lane and the finding routes to the owner.

## Tasks

- P1 — Crate writer-driver core: `src/writer/driver.mjs` (`WRITER_REFUSAL_REASONS`, `WriterError`, `readShared`, `writeShared` with key-splice + CAS `stale-read` + atomic write + typed receipts) and `runWriterConformance` (`src/writer/conformance.mjs`); RED suite first (`test/writer.driver.test.mjs`) (validator: `bun test packages/agentic-workflow/test/writer.driver.test.mjs` exits 0)
  (Implements: S1, S5)
  Relevant files: packages/agentic-workflow/src/writer/driver.mjs, packages/agentic-workflow/src/writer/conformance.mjs, packages/agentic-workflow/test/writer.driver.test.mjs
- P2 — Roadmap writers re-based on the driver: `rowUpsert`/`annotate` write through `writeShared` (key-based splice; whole-file rewrite gone), optional `expected` CAS; new `fixRowUpsert` for the `## Fixes` table (keyed by issue number); existing receipt shapes preserved (validator: `bun test packages/agentic-workflow/test/edit.test.mjs` exits 0)
  (Implements: S1, S3, S5)
  Relevant files: packages/agentic-workflow/src/edit/Roadmap.mjs, packages/agentic-workflow/test/edit.test.mjs
- P3 — CLI surface: `roadmap read` (read-only revision receipt), `--expect` on `rowUpsert`/`annotate`/`fixrow`, `roadmap fixrow`; README roadmap prose gains the new operations (validator: `bun test packages/agentic-workflow/test/cli.surface.test.mjs` exits 0)
  (Implements: S2, S3, S5)
  Relevant files: packages/agentic-workflow/bin/agentic-workflow.mjs, packages/agentic-workflow/README.md
- P4 — Merge library in the crate: `src/writer/merges.mjs` — `unionTableRows` (row union by key within one table block; status-cell conflict surfaced) and `structuralJsonMerge` (recursive union, differing leaves conflict); RED tests first (validator: `bun test packages/agentic-workflow/test/writer.merge.test.mjs` exits 0)
  (Implements: S1, S5, S7)
  Relevant files: packages/agentic-workflow/src/writer/merges.mjs, packages/agentic-workflow/test/writer.merge.test.mjs
- P5 — Git merge-driver layer: `scripts/shared-doc-merge.mjs` (classes `roadmap`/`budgets`/`repo-state`, fail-closed refusal shape, `--install`, conflict-marker output + exit 1 on semantic conflict) + `.gitattributes` lines; RED sibling suite first in its own commit (validator: `bun test scripts/shared-doc-merge.test.mjs` exits 0)
  (Implements: S1, S5, S7)
  Relevant files: scripts/shared-doc-merge.mjs, scripts/shared-doc-merge.test.mjs, .gitattributes
- P6 — Docs ownership: package README `writer-driver-contract@1` block, AGENTS.md ownership line, `docs/workflow/GATE_INVENTORY.md` rows, normative-surfaces rows for the new vocabularies, RELEASE.md prose repair, `.changeset/` entry (validator: `bun test scripts/normative-drift.test.mjs` exits 0 and `bun test scripts/prose-gate-inventory.test.mjs` exits 0)
  (Implements: S3, S5)
  Relevant files: packages/agentic-workflow/README.md, AGENTS.md, docs/workflow/GATE_INVENTORY.md, skills/unit-lane/references/RELEASE.md, .changeset/
- P7 — Verification and state: differential against base, root gate, budgets, docs projection re-render, roadmap row settle through the new writer, LOGS entry, obligations closed (validator: `node scripts/run-root-suite.mjs` — exits 1 carrying only the pre-existing `roadmap-settle` 494 row-missing red verified at base `27275c94` (Known pre-existing issues; external-verify B2), every other suite green including `scripts/red-first.test.mjs`; companions re-run green: `bun scripts/docs-generate.mjs --check` exits 0, `bun scripts/check-skill-context.mjs` (+ `--documents`) exits 0)
  (Implements: S5, S6)
  Relevant files: docs/ROADMAP.md, docs/LOGS.md, docs/generated/

- P8 — resident findings, owner-directed (S8): finding 2 — budgets route-ceiling rebase targets the checker-read keys (`routeEstimateMax`/`routeLinesMax` honored, shrink-guarded, growth source recorded); the dead scalar pair against a route-key route refuses before mutation; finding 3 — O6/O11 wording swept to the reproducing state (validator: `bun test packages/agentic-workflow/test/budgets.route-ceilings.test.mjs` exits 0)
  (Implements: S8)
  Relevant files: packages/agentic-workflow/src/edit/Budgets.mjs, packages/agentic-workflow/test/budgets.route-ceilings.test.mjs, packages/agentic-workflow/bin/agentic-workflow.mjs, docs/features/498-shared-writer-driver/planning-obligations.md

## Triaged steps

> Not pasted: this unit is applied inline under the owner's local workflow (§4), which substitutes the ledger freeze for the lane's plan step and forbids running the repo's review machinery on its own surgery. `unit-route.mjs --triage` output is not available offline here; the Tasks section above is the phase cut.

## Findings

OPEN rows only: a row a review persisted as fix-now work and no fold has closed
yet. A folded row leaves this table and becomes a `## Log` line. Rows are appended
by `review-change` and `triage-issue`; this unit is reviewed by the owner (external
verifier), never by the repo's own machinery (§4).

```text
findings-table@1
column | shape | what it holds
id | F<n> | the stable finding id a fold and a log line cite
target | S<n> · <file>:<line> | the requirement or the location the finding names
axis | <axis> | the review axis that found it
severity | BLOCKER \| CRITICAL \| WARNING \| SUGGESTION | the published ladder
impact | blocking \| docs-only \| report-only | whether the finding affects behaviour
class | product \| plan \| source \| environment \| runtime | the owner that repairs it
route | fold \| replan-in-unit \| decision-required \| product owner — … \| <free prose> | where the row goes
```

| id | S# / file:line | axis | severity | impact | class | route |
|---|---|---|---|---|---|---|

## Log

Append-only. `L1` is the request verbatim; every later line carries one kind
token from the closed set in `log-kind@1`. Evidence and gate lines carry the
command and its exit code, so a reviewer re-runs a line instead of trusting a table.

```text
log-kind@1
kind | token | what the line records
L | L<n> | the request or a correction, quoting the requester verbatim
E | E<n> | an evidence run — the command, its exit code and its output
G | G<n> | a gate run — the command and its exit code
F | F<n> | a folded finding — the fold commit and what was verified
D | D<n> | an owner decision — the authority and what was decided
P | P<n> | a phase's progress — what was done and the commit
R | R<n> | a review run — `HEAD <sha>`, the verdict, the cycle and the gate exit
V | V<n> | a finding's verification — the row it signs, the recheck and its result
```

- **L1** — 2026-11-10, the request, verbatim:
  ```
  Apply to this repository: issue #498
  ```
- **P1** — 2026-11-10, unit doc + planning ledgers cut at base `27275c94`; frozen-failure corpus extracted (FF-1 last-write-wins clobber — LOGS.md:2306 unit-32 F19; FF-2 Fixes rows have no writer; FF-3/FF-4 merge union and status-conflict absent) · `489536e8`.
- **E1** — 2026-11-10, `bun test packages/agentic-workflow/test/writer.driver.test.mjs packages/agentic-workflow/test/writer.merge.test.mjs` · exit 1 · 0 pass / 2 errors — RED observed on the missing `src/writer/` modules (frozen-failure corpus, §2) · red commit `a859456d`.
- **P2** — 2026-11-10, driver core (`readShared`/`writeShared` splice+CAS, `WRITER_REFUSAL_REASONS`, `WriterError`), `runWriterConformance`, merge library (`unionTableRows`, `structuralJsonMerge`) — green 23/23 · `1fe29bf7`.
- **P3** — 2026-11-10, roadmap family through the driver: `rowUpsert`/`annotate` one-line splice + optional CAS (receipts byte-unchanged), `fixRowUpsert`, CLI `roadmap read`/`fixrow`/`--expect`; `fixRowUpsert` written RED first (import error observed, then green) · `b6721896`.
- **P4** — 2026-11-10, `scripts/shared-doc-merge.test.mjs` RED commit (10 fail on the missing script, observed) then green: `scripts/shared-doc-merge.mjs` (classes roadmap/budgets/repo-state, fail-closed refusals, `--install`, conflict markers into `%A`) + `.gitattributes` class lines. Fixture debugging touched the **live** `SKILL_CONTEXT_BUDGETS.json` once (the fixture helper wrote relative to the process cwd); disclosed, reverted with `git checkout --`, and every fixture path made absolute with a no-op-transform guard · red `2f97ad3f`, green `a16553e1`.
- **P5** — 2026-11-10, docs ownership: crate README `writer-driver-contract@1` block + commands rows, AGENTS.md ownership line + 4 normative-surfaces rows, GATE_INVENTORY `writer-driver-conformance` row, RELEASE.md fixes-row writer prose, changeset · `45d2506e`.
- **E2** — 2026-11-10, differential vs base `27275c94` (§6): `roadmap rowUpsert` (insert/update), `roadmap annotate` (hit/miss), `roadmap check` (missing doc), `roadmap rowUpsert` (bad table) — 6/6 identical stdout+exit+file bytes; scratch copies under mktemp, removed after.
- **E3** — 2026-11-10, network scan: `rg "require\(['\"](node:)?(http|https|net|dns|tls)|\bfetch\(" packages/agentic-workflow/src/writer scripts/shared-doc-merge.mjs` → 0 matches — no network in any layer; the writer layer spawns nothing, the merge driver's only child is git itself at merge time.
- **E4** — 2026-11-10, `git diff --name-only main -- skills/` → exactly `skills/unit-lane/references/RELEASE.md` (the planned Retirements wording repair; the ledger's O12 validator was cut broader than the SPEC's own scope — plan defect recorded, see **D2**).
- **D1** — 2026-11-10, computed risk tier (recorded in `## Risk tier`): `node scripts/ceremony.mjs tier classify` → tier `high`, `signals[0]` destructive (`bin/agentic-workflow.mjs`), `signals[1]` publish (`RELEASE.md`); the SPEC's planned `standard` was the planner's guess and is superseded by the computed verdict. The high-tier review pass is paid as the owner's external verification per the apply workflow.
- **D2** — 2026-11-10, plan defect owned: O12's validator (`git diff --name-only main -- skills/` → empty) contradicts the SPEC's own Retirements row (the RELEASE.md wording repair is planned work). The row is closed as an evidenced `n/a` with the narrower enforceable form (O4's scoped rg + the E4 output); the ledger freezes at cut except status, so the validator cell is not rewritten — the defect is recorded here instead.
- **E5** — 2026-11-10, roadmap row 498 settled through the new writer with CAS (`roadmap read` → `rowUpsert --expected`, before `4f0db3c4` / after `bba5f1bc`), then `bun scripts/docs-generate.mjs --check` · exit 0 · 3 checked, 0 stale.
- **G1** — 2026-11-10, `bun scripts/check-skill-context.mjs` · exit 0 · PASS 29 skills · HEAD `45d2506e`; `--documents` · exit 0 · PASS 4 budgeted documents after the manifest's own re-base arithmetic (AGENTS.md machineLines 124 → 128 exact re-pin; GATE_INVENTORY machineLines 62 → 63 and estimateMax 5,542 → 6,182 = ceil(5620 × 1.10), declared in the manifest's `sources`). The budgets CLI rebases only `routes.*` — the `documents` section has no emitter, so the re-pin follows the manifest's own precedent and is disclosed here.
- **G2** — 2026-11-10, `bun run test` in `packages/agentic-workflow` · exit 0 · 634 pass / 0 fail across 32 files · HEAD `45d2506e` (superseded by E7/E10's 640/0).
- **G3** — 2026-11-10, `node scripts/run-root-suite.mjs` · exit 1 · **101 PASS / 1 FAIL** (final head `f0b1887b`) — the one red is `scripts/roadmap-settle.test.mjs` on the **pre-existing** `494-telemetry-by-turn` row-missing drift (verified present at the base commit; recorded under Known pre-existing issues; routes to the owner, never folded into this unit).
- **E6** — 2026-11-10, `git merge` fixtures (armed driver): two branches inserting different roadmap rows → union exit 0; same-row status flips → exit 1 with `<<<<<<<` markers and `UU` status; budgets different keys → union exit 0; REPOSITORY_STATE → exit 1 conflict (resolver-only); unknown path / unreadable side / malformed side / non-checkout install → fail closed (exit 1/2). 10/10 in `bun test scripts/shared-doc-merge.test.mjs` · green `a16553e1`.
- **L2** — 2026-11-11, the correction request, verbatim:
  ```
  Apply to this repository: triage and fix those that deserve to fix but understand the context before fix and check you haven't broke another different thing, if you have done, start the loop again until you fixed full symbol/related stuff
  ```
- **E7** — 2026-11-11, the correction batch's foreground re-runs: `bun test packages/agentic-workflow/test/edit.test.mjs` · exit 0 · 27 pass (B1 corpus observed RED first at `fd47e89a`: 26 pass / 1 fail, green at `f4b4a3f7`); `node scripts/run-root-suite.mjs` · exit 1 · **101 PASS / 1 FAIL** at `9334551d` — the one red is `roadmap-settle`'s 494 `row-missing`, identical in a `git archive` copy of base `27275c94` (scratch); an intermediate run also flaked `unit-route #291 F7` (pool timing, standalone `node --test scripts/unit-route.test.mjs` exit 0 · 64 pass) and caught `check-skill-context.test` red on the batch's own route-ceiling fallout (see F2 — fixed, green); differential vs base `27275c94` (six flagless CLI invocations, same fixture path) · 6/6 stdout+exit+file bytes identical; `bun run test` (packages/agentic-workflow) · exit 0 · **635 pass / 0 fail** / 32 files; `bun run test` (packages/pi-agentic-workflow) · exit 0 · 805 pass / 0 fail / 74 files; `bun scripts/check-skill-context.mjs` (+ `--routes`, `--documents`) · exit 0 · PASS 29 skills / PASS 14 routes / PASS 4 documents; `bun scripts/docs-generate.mjs --check` · exit 0 · 3 checked 0 stale; `bun scripts/skill-lint.mjs` · PASS · 0 findings; normative-drift 21/0 · prose-gate-inventory 21/0 · shared-doc-merge 10/0 · index-document 9/0 · unit-doc-contract 21/0; scoped retirement rg → 0 live matches.
- **F1** — 2026-11-11, external-verify **B1** folded · red `fd47e89a` → green `f4b4a3f7`: one shared `expectFlag()` parses `--expect` for `rowUpsert`/`annotate`/`fixrow` and refuses a bare `--expect` as usage (exit 2); scratch probes — stale flag → `EDIT REFUSAL — stale-read` exit 2 on both ops with the file byte-identical after refusal, fresh flag → exit 0 with the write applied; README and the changeset state the uniform contract in the same commit (they already described `expected`-JSON on rowUpsert/fixrow and now understate nothing). E5's `--expected` spelling was never parsed by any branch — `--expect` is the canonical flag and now is honored everywhere the unit claims it; recorded here rather than by editing E6's history.
- **F2** — 2026-11-11, external-verify **B3** folded · `43773139` (+ its loop iteration `9334551d`): `skills/execute-phase/SKILL.md`'s close-out and `skills/unit-lane/references/PLAN.md`'s settle template now name `roadmap fixrow` for a fix unit's `## Fixes` row (the sibling surfaces agree with RELEASE.md again); skill-lint PASS, context budgets PASS. The +14 est growth dropped eight `execute-phase:*` routes under the relative-headroom floor (`--routes` exit 1, green pre-batch — the batch's own break, caught by the recheck loop and fixed in the same batch): each `routeEstimateMax` raised to its exact `ceil(measured × 1.10)` floor with the growth source named in that route's `sources`, fixture-first on a scratch manifest copy (PASS 14 routes) before the live write. Disclosed: the manifest write is a hand edit because no emitter owns `route*` keys (`ceilingRebase` writes `estimateMax`/`linesMax`, which the route checker does not read — pre-existing drift reported by units 201/260, same disclosed practice as LOGS F6's six-route re-basis). Re-sweep: no live surface left on the retired hand-edit path.
- **F3** — 2026-11-11, external-verify **B2 + advisories A3–A6** folded · `c9182692`: P7's validator restates the gate as it reproduces (exit 1 carrying only the base-attributed 494 red — base-archive proof in the external-verify receipt; every other suite green); O6/O11/O12 status cells record their verified halves and their evidenced gate n/a (validator cells frozen per D2); O2/O5/O7/O14 rows normalized to the 9-column contract (all 15 rows parse to 9 cells, backtick-aware); FF-1's test comment base-attributed (A3); the Retirements evidence command scoped with its live-match count (A4); RELEASE's fixrow example regained its missing `)` (A6). Re-runs: writer.driver 13/0 · unit-doc-contract 21/0 · phase-lint P1–P7 fingerprints unchanged (6/6 each).
- **D3** — 2026-11-11 (authority: L2's "triage and fix those that deserve to fix"), dispositions of the triaged advisories — **A1** not fixed: the `roadmap-settle` 494 red is another unit's roadmap state, base-proven, routes to its lane; **A2** not fixed: `unit-route #291 F7` is pool-timing environmental (green standalone); **A7** not fixed: `roadmap <path> read` path-first is loudly refused as usage — wiring a second argument order is unrequested surface; **A8** not fixed: `docs/fix/452`'s O26 "has no emitter" is a frozen record of another shipped unit. **Reported, not folded (§9 — goes to the owner):** `node scripts/phase-lint.mjs docs/features/498-shared-writer-driver/SPEC.md` → `spec-unlinked: S4 is implemented by no phase`, verdict BLOCKED — pre-existing at `f49149c1` and the repo-wide shape of feature docs (388 BLOCKED on S6/S7, 494 on no-phases, 495 on missing-plan); no gate consumes phase-lint for feature units, so S4 stays dispositioned via O12's evidenced n/a + D2.

- **L3** — 2026-11-11, owner direction, verbatim (correction to the delivered unit):
  ```
  "Fix #2 and #3 in this unit; do not create new branches or new PRs.
  Note it on 507 and on PR 513; set PR 513 as blocked by 512."
  ``` (owner, translated from Spanish)
- **D4** — 2026-11-11 (authority: L3), owner decision: the triage-routed resident findings land inside this unit (no new branches/PRs); #507 `blocked-by` #498 set natively (GraphQL `addBlockedBy`) + coordination comments on #507 and PR #513 — PR #513 rebases on this branch after merge and owns the arming/template residual. The triage homed the phase-lint x feature-docs finding on **#352** (the crate migration deletes `scripts/phase-lint.mjs`; the rule-semantics decision belongs there) — recorded, not implemented.
- **E8** — 2026-11-11, `node scripts/run-root-suite.mjs` at the integration head: exit 0, **103 PASS / 0 FAIL** — the base-attributed 494 red is cleared (main's registration survived the merge). Supersedes the previous exit-1 wording pinned by find F3 (stale in the good direction; O6/O11 cells swept, see O17).
- **E9** — 2026-11-11, route floors: the residue fix's +estimate re-red the eight `execute-phase:*` routes (the B3 batch pinned exact floors = zero headroom); each re-based to the checker's demanded floor with a declared growth source (commit `aa9b8af6`), then `bun scripts/check-skill-context.mjs --routes`: exit 0, PASS 14 routes.
- **E10** — 2026-11-11, finding 2 fixtures (`test/budgets.route-ceilings.test.mjs`, RED observed 4-fail before green): route-key rebase answers `ok: true` with `routeEstimateMax` moved and no dead key; the dead scalar pair against a route-key route refuses with exit 2 naming the route and the live keys; shrink-without-source refused before mutation; the legacy scalar shape unchanged.
- **P8** — 2026-11-11, findings 2+3 landed and verified (O16/O17 `verified`): `ceilingRebase` targets the keys its reader consumes and the dead-pair write refuses before mutation; `budgets --json` prints either JSON or the receipt block (the double print is gone); README budgets row + changeset state the contract.

## Next

Delivered and green: the B1–B3 delta recheck (E8–E10) and the owner-directed resident findings folded in-unit (S8, P8). Next: the owner flips `NEEDS-DECISION → PASS` on `external-verify.md` and merges PR #512 (CI aggregates the two pending journal fragments); PR #513 (#507) rebases on this branch after merge — blocked-by is set natively; the phase-lint × feature-docs finding rides #352; the `routes.*` checker-side emitter unit stays reported (units 201/260).

## References

- Issue [#498](https://github.com/gtrabanco/agentic-workflow/issues/498) · roadmap row 498.
- Soft-related: #420 (`docs-generated` merge driver — the generalized pattern), journal driver contract (`packages/agentic-workflow/README.md`).
- Governing workflow: the owner's local apply protocol (§0–§9 of the apply request).
