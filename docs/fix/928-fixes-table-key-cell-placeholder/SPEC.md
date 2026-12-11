---
type: fix
scope: xs
ac-hash: e5f1ac3db36b3ee76338fdd80378086b7213491e3c0e20385c89c26785f824f2
roadmap_summary: a junk row whose `undefined` sits in the `## Fixes` key cell passes both entry points — the placeholder rule reads only the slug-like column.
---

# fix/928-fixes-table-key-cell-placeholder

> One-line: the issue-#916 table refusals locate the slug-like column by header
> word and read only it, so a junk row whose `undefined` sits in the `## Fixes`
> **key** cell is width-clean and topic-real and both entry points stay green.
> The checker gains a key-cell refusal over the located key column, and the
> closed `ROADMAP_CHECK_CODES` set grows by one; the writer's `fixrow` update
> arm stops silently moving the row's key link.

```text
doc-provenance@1
written_by: agentic-workflow@5.0.1
schema: @gtrabanco/agentic-workflow-schema@5.0.1
format: unit-doc@2
grammars: {"findings-table":1,"log-kind":1,"obligations":1,"unit-doc":1}
created_by: {"tool":"pi","model":{"name":"claude-sonnet-4-5","version":"claude-sonnet-4-5"},"reasoning_effort":"high"}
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

`#928` — tracked issue in the project's forge, label `bug`, triaged `fix-now`
(medium) 2026-12-11. Origin: the fix-#916 external-verify correction batch
(finding 1 of that receipt). The PR closes it via `Closes #928`.

## Specs

**S1 — a placeholder key cell is refused.**
> A key cell carrying the literal `undefined`, `null` or empty is refused — the same writer-bug class issue #916 owns (a template literal interpolating an unset variable), one column to the left of the surface that fix landed.

**S2 — the reported reproducer is refused from both entry points.**
> 1. Add `| undefined | real | done | filler |` beside a real row in a tree's `## Fixes` table.
> 2. `roadmap-settle --root <tree>` → exit 0, `verdict: PASS`.
> 3. `roadmap check <unit-doc>` → exit 0, `verdict: PASS`.

**S3 — the key column is located by the table's own header, never by position.**
> `checkIndexTable` (the issue-#916 table-wide refusals) locates the slug-like column by header word — `SLUG_HEADERS = ["slug", "topic", "summary", "title"]` (`packages/agentic-workflow/src/edit/Roadmap.mjs:372`) — and the `slug-placeholder` rule reads only that column.

**S4 — the fixrow update path stops overwriting the row's key link (the #925 cross-reference).**
> #925 — the same update-destroys-existing class in the writer: `fixRowUpsertEdits` composes the key cell from the caller's `url` (`src/edit/Roadmap.mjs:650`), so a notes-only `roadmap fixrow` silently replaces the row's `[#N](issues/N)` link (observed during that same batch, repaired in-session).

## Acceptance criteria

- **AC1 (S1, S3)** — a key cell reading `undefined`, `null` or empty is refused
  as `key-placeholder` on any table whose header names a key column
  (`KEY_HEADERS`), located by header word never by position; a table without a
  key column checks nothing it cannot locate.
- **AC2 (S1)** — the refusal is bounded like the slug rule: a placeholder key
  cell with no status cell is a stub row, not filler, and answers none.
- **AC3 (S2)** — the reported reproducer is refused from both entry points: the
  verbatim `| undefined | real | done | filler |` row makes `roadmap check <doc>`
  exit 1 and `roadmap-settle --root <tree>` exit 1 naming `key-placeholder`.
- **AC4 (S1)** — the closed vocabulary is the seven codes: the constant, the
  README list and the sibling suite's pin agree in the same change (the
  closed-vocabulary rule fix #916 landed).
- **AC5 (S4, D1)** — a `fixrow` update whose payload names **no `url`**
  preserves the row's own key cell: a notes- or status-only update never turns
  the row's `[#N](issues/N)` link into a bare number. An update with an
  explicit `url` is the caller declaring the key and writes as today — the
  ceremony's consumer-table normalization (issue #684's extension) keeps
  working. D1 records why the first cut's refusal was superseded.
- **AC6** — the live index stays green through the widened checker and the
  writer's new guard: `roadmap-settle` on this tree exits 0 and the crate's
  suites stay green on both runtimes.

## Impact

- `packages/agentic-workflow/src/edit/Roadmap.mjs` — `checkIndexTable` gains the
  key-cell refusal over the located key column; `ROADMAP_CHECK_CODES` grows by
  `key-placeholder`; the update arm of `fixRowUpsertEdits` preserves the row's
  own key cell when the caller names no `url` (D1).
- `packages/agentic-workflow/README.md` — the code list and the `roadmap`/`roadmap-settle` rows stop being true without the new codes.
- `.changeset/` — the patch intent for the shipped package.
- No skill, no schema package, no generated projection changes: the vocabulary
  lives in the crate (its owner) and the README cites it.

## Surfaces

- packages/agentic-workflow
- docs

## Integration surfaces

| Surface or consumer | Wiring this unit delivers | Status |
|---------------------|--------------------------|--------|
| `roadmap check` CLI | the key-cell refusal runs beside the other table refusals | `checkIndexTable` |
| `roadmap-settle` gate | the same refusal runs once per table | `src/roadmap-settle/index.mjs` (no change — it calls `checkIndexTable`) |
| the crate's published code vocabulary | `ROADMAP_CHECK_CODES` carries the two new codes; README lists them | `src/edit/Roadmap.mjs`, `README.md` |
| `roadmap fixrow` (the writer) | an update with no `url` preserves the row's own key cell | `fixRowUpsertEdits` |

## Non-functional requirements

| Requirement | Applies to | Status |
|-------------|-----------|--------|
| Fail-closed at the machine boundary | the checker half | covered — a table whose header names no key column checks nothing it cannot locate |
| Fail-closed at the machine boundary | the writer half | covered — a disagreeing update refuses with a named code, never a silent overwrite |
| No false positive on the live tree | both halves | covered — every live key cell is well-formed (0 non-`[#N]` fix keys probed 2026-12-11) and every live `fixrow` update carries the row's own URL |

## Retirements

Nothing is retired: the change is additive (one checker rule, two codes, one
writer guard).

## Non-goals

- No status-vocabulary work: #921 owns the fixes-table legend.
- No row-removal writer: #926 owns it.
- No `Notes`/`Topic`/`Status` bound-column change: #925 owns the update-preserves
  contract for those; this unit only closes the **key** column's face of that
  class (the link the row is keyed by), which #925's body does not cover.

## Risk tier

- **Tier** — `standard` · **Task Size** — `contained`
- No named high-risk surface: `src/edit/Roadmap.mjs` is the checker/writer crate
  module the unit extends; the bin is untouched this time (both entry points
  reach the refusals through `checkIndexTable`).

## Future

none

## Future cost

A new `ROADMAP_CHECK_CODES` member lands in the constant, the README list and
the sibling suite in the same change — the closed-vocabulary rule.

## Applicable tests

- `packages/agentic-workflow/test/roadmap-check.test.mjs` — the checker suite
  (the key-cell cases + the closed-vocabulary pin).
- `packages/agentic-workflow/test/edit.test.mjs` — the writer suite (the
  key-preserve guard).
- `scripts/roadmap-settle.test.mjs` — the gate over a fixture tree and the live
  tree.

## Known pre-existing issues

- The bun standalone 5s default vs spawn-heavy suites (the fix-916 receipt's
  postponed finding 3) — gate-only bounds cover it; unaffected here.

## Tasks

- P1 — Cut this unit doc and flip the fix row to `in-progress` (validator: `bun packages/agentic-workflow/bin/agentic-workflow.mjs phase-lint docs/fix/928-fixes-table-key-cell-placeholder/SPEC.md` prints `verdict PASS`)
  (Implements: S1, S2, S3, S4)
  - Relevant files: docs/fix/928-fixes-table-key-cell-placeholder/SPEC.md, docs/ROADMAP.md
- P2 — Land the refusal cases and the closed-vocabulary pin alone and observe them red (validator: `bun test packages/agentic-workflow/test/roadmap-check.test.mjs` exits 1 naming `key-placeholder`)
  (Implements: S1, S2, S3)
  - Relevant files: packages/agentic-workflow/test/roadmap-check.test.mjs, scripts/roadmap-settle.test.mjs
- P3 — Implement the key-cell refusal (the code, the codes constant) (validator: `bun test packages/agentic-workflow/test/roadmap-check.test.mjs` exits 0)
  (Implements: S1, S2, S3)
  - Relevant files: packages/agentic-workflow/src/edit/Roadmap.mjs
- P4 — Land the writer guard red-then-green: the key-preserve cases observed red, then the update-arm preserve (validator: `bun test packages/agentic-workflow/test/edit.test.mjs` exits 0 with the guard cases)
  (Implements: S4)
  - Relevant files: packages/agentic-workflow/src/edit/Roadmap.mjs, packages/agentic-workflow/test/edit.test.mjs
- P5 — Ship the published currency: README code list, changeset (validator: `rg -c 'key-placeholder' packages/agentic-workflow/README.md` matches 2 and `bun scripts/lint-changeset.mjs .changeset/fixes-table-key-cell-placeholder.md` exits 0)
  (Implements: S1, S4)
  - Relevant files: packages/agentic-workflow/README.md, .changeset/fixes-table-key-cell-placeholder.md
- P6 — Verify and settle: both runtimes, the gate, the projection, the row's status (validator: `bun scripts/local-gate.mjs --skip-network` prints PASS)
  (Implements: S2)
  - Relevant files: docs/ROADMAP.md, docs/generated/units.md

```text
task-spec-link@1
kind | shape | what it orders
link | (Implements: S<n>, S<m>, …) | the requirements this task delivers; metadata, never task text
```

### Planning evidence

| id | authority-kind | claim | source | freshness | affected-decision-or-obligation |
|---|---|---|---|---|---|
| PE-001 | repository | `checkIndexTable` locates the key column (`KEY_HEADERS`) but reads it only through `keyOf` for detail strings — no refusal judges it | `packages/agentic-workflow/src/edit/Roadmap.mjs:419,424` | current | O1 |
| PE-002 | measurement | the live fix table carries its rows with 0 placeholder key cells, all keyed `[#N](issues/N)` | probe over `roadmapTableRows(docs/ROADMAP.md, "fix")` (2026-12-11, the fix-916 batch) | current | O6 |
| PE-003 | repository | `fixRowUpsertEdits` composes `issueCell` from the caller's `url` on both create and update; the update arm never consults the row's existing key cell | `packages/agentic-workflow/src/edit/Roadmap.mjs:650-658` | current | O5 |
| PE-004 | repository | the closed code set is a published surface with the same three consumers fix #916 named; its own precedent (D2 there) shows the vocabulary pin is re-pinned, strengthened, in the same change | `packages/agentic-workflow/src/edit/Roadmap.mjs` `ROADMAP_CHECK_CODES`; fix-916 SPEC D2 | current | O4 |
| PE-005 | repository | the README's writer wording — "the link passed in explicitly — the writer never invents one" — already promises the create-arm contract; the guard extends it with never-moves-one | `packages/agentic-workflow/README.md:65` | current | O5 |

### Obligations

| obligation-id | authority-source | affected-use-case-or-invariant | phase | task | implementation-owner | validator | required-evidence | status |
|---|---|---|---|---|---|---|---|---|
| O1 | S1, S3 | a key cell reading `undefined`, `null` or empty beside a status cell is refused as `key-placeholder`, on any layout whose header names a key column | P3 | P3 | execute-phase | `bun test packages/agentic-workflow/test/roadmap-check.test.mjs` exits 0 with the key-placeholder cases passing | the suite readout in an E line | verified |
| O2 | AC2 | the bound carries over: a placeholder key cell with no status cell is not refused | P3 | P3 | execute-phase | `bun test packages/agentic-workflow/test/roadmap-check.test.mjs` exits 0 with the no-status control passing | the control case in an E line | verified |
| O3 | S2 | the reported reproducer is refused from both entry points naming `key-placeholder` | P4 | P4 | execute-phase | `bun test scripts/roadmap-settle.test.mjs` exits 0 with the key fixture case; the CLI case passes in the crate suite | both readouts in E lines | verified |
| O4 | AC4 | `ROADMAP_CHECK_CODES` holds seven codes; the README list and the suite's pin agree | P5 | P5 | execute-phase | `bun test packages/agentic-workflow/test/roadmap-check.test.mjs` exits 0 with the seven-code pin; `rg -c 'key-placeholder' packages/agentic-workflow/README.md` matches 2 | the pin and the README match in E lines | verified |
| O5 | S4 | a `fixrow` update with no `url` preserves the row's own key cell — the bare issue never replaces the link; an explicit `url` and a fresh create compose as today (D1) | P4 | P4 | execute-phase | `bun test packages/agentic-workflow/test/edit.test.mjs` exits 0 with the guard cases (red observed first) | the red and green readouts in E lines | verified |
| O6 | AC6 | the live index stays green: `roadmap-settle` on this tree exits 0, the crate suites stay green on both runtimes | P6 | P6 | execute-phase | `bun packages/agentic-workflow/bin/agentic-workflow.mjs roadmap-settle` exits 0; `bun run test` and `test:node` in the crate exit 0 | the readouts in E lines | verified |

## Triaged steps

> Verbatim from `bun packages/agentic-workflow/bin/agentic-workflow.mjs unit-route --triage 928-fixes-table-key-cell-placeholder` after the doc was cut:

```text
TRIAGE — 928-fixes-table-key-cell-placeholder (fix)
Steps: plan, implement, tests, evidence, review, docs
Tiers: plan: cheap, implement: cheap, tests: strong, evidence: strong, review: strong, docs: cheap
Skipped: research: trivial scope, design: trivial scope, release: not a feature
Budget: strong
relay: bootstrap-needed — no packet at .agentic-workflow/relays/928-fixes-table-key-cell-placeholder
relay-seam: ask (relay.seam; absent = ask) — the question stays open
relay-next: create .agentic-workflow/relays/928-fixes-table-key-cell-placeholder/ (charter → docs/fix/928-fixes-table-key-cell-placeholder/SPEC.md) · ASK the owner: relay legs, or inline `/execute-phase 928-fixes-table-key-cell-placeholder P1` · STOP for the answer · on "relay" set `State: Active` in .agentic-workflow/relays/928-fixes-table-key-cell-placeholder/status.md then dispatch_relay(packet: ".agentic-workflow/relays/928-fixes-table-key-cell-placeholder", leg: "1") as the final action · legs: 7 = 6 phases + 1 coherence review
```

## Findings

No OPEN row: this unit runs the owner's local inline apply workflow (no
`review-change`, no `audit-pr`); the owner is the external verifier.

| id | S# / file:line | axis | severity | impact | class | route |
|---|---|---|---|---|---|---|
| ADV-1 | S# external-verify advisory 1 · `packages/agentic-workflow/src/roadmap-settle/index.mjs:26-37` | sibling sweep | low | the `Codes (closed set…)` docblock named six of the seven codes — prose-only, the machine surfaces agreed; resolved in the same correction batch | documentation | folded: yes |

## Log

- **L1** — 2026-12-11, the issue, verbatim:
  ```
  ## What's broken

  `checkIndexTable` (the issue-#916 table-wide refusals) locates the slug-like column by header word — `SLUG_HEADERS = ["slug", "topic", "summary", "title"]` (`packages/agentic-workflow/src/edit/Roadmap.mjs:372`) — and the `slug-placeholder` rule reads only that column. In the `## Fixes` table the **key column** (`Issue`) is not a slug column, so a junk row whose `undefined` sits in the key cell is width-clean and topic-real and nothing fires:

  - `slug-placeholder` reads the `Topic` cell (real) — no.
  - `row-short` sees 4/4 cells — no.
  - `slug-duplicate` is features-only by design (D1 of fix #916) — no.

  Reproduced against the shipped binary (`@gtrabanco/agentic-workflow@5.0.1` plus the PR-#922 head, re-verified 2026-12-11 at `7254c6fd9`):

  1. Add `| undefined | real | done | filler |` beside a real row in a tree's `## Fixes` table.
  2. `roadmap-settle --root <tree>` → exit 0, `verdict: PASS`.
  3. `roadmap check <unit-doc>` → exit 0, `verdict: PASS`.

  ## Expected

  A key cell carrying the literal `undefined`, `null` or empty is refused — the same writer-bug class issue #916 owns (a template literal interpolating an unset variable), one column to the left of the surface that fix landed.
  ```
- **D1** — 2026-12-11, replan at the first crate-suite red (the same move fix #916's D2 made): the writer guard's first cut refused a `fixrow` update whose `url` disagreed with the row's key link (`key-moved`) — and that refusal broke the consumer-shaped-table contract `runner.ceremony-p1p2` pins for issue #684's extension, where the ceremony's `row-upsert` settle path deliberately normalizes a consumer's key link to the project's forge. The observable bug the issue names is the **lost link** (a payload with no `url` composed the key cell as a bare number), so the guard is refocused: on update, a payload naming no `url` preserves the row's own key cell; an explicit `url` is the caller declaring the key. `key-moved` leaves the vocabulary (it was never published beyond the working tree) and the red cases are re-pinned to the contract that survives both suites. The preserve case's red state is the same commit (`c0067b834`) observed `Missing expected exception` before the guard, because the pre-D1 writer composed the bare number exactly as the case asserts it must not.

- **E1** — 2026-12-11, the P2 red run · commit `1350af496` · `bun test packages/agentic-workflow/test/roadmap-check.test.mjs` · exit 1 · 37 pass / 4 fail — the three `key-placeholder` refusal cases and the strengthened vocabulary pin, exactly the rows P2 landed — justifies: a key cell carrying `undefined` beside a status must be refused by the checker, and the published code set must match the constant (contract).
- **E2** — 2026-12-11, `bun test packages/agentic-workflow/test/roadmap-check.test.mjs` · exit 0 · 42 pass / 0 fail (the key-placeholder cases, the no-status control, the header-located-key case and the seven-code pin) — justifies: the refusal fires on the reported shape and stays silent on a stub row (contract, boundary).
- **E3** — 2026-12-11, the P4 red run · commit `c0067b834` · `bun test packages/agentic-workflow/test/edit.test.mjs -t fixRowUpsert` · exit 1 · `Missing expected exception` — the pre-guard writer composed the bare number exactly as the preserve case asserts it must not; the matching-update and fresh-create cases passed at the red commit by construction — justifies: a notes-only update never destroys the row's key link (failure-path).
- **E4** — 2026-12-11, after the D1 refocus · `node --test packages/agentic-workflow/test/edit.test.mjs` · exit 0 · 42 pass / 0 fail (the documented fallback leg; the bun standalone leg races the 5s default on this suite's CLI cases — the known postponed class) — justifies: the preserve guard and the explicit-url path both hold (contract).
- **E5** — 2026-12-11, `bun test scripts/roadmap-settle.test.mjs` · exit 0 · 13 pass / 0 fail — including the new key fixture case, whose red state was observed at the P2 archive (`1350af496` in `mktemp -d`, case answered exit 0) before the checker landed — justifies: the gate refuses the reported junk row end to end (failure-path).
- **E6** — 2026-12-11, the published currency: `rg -c 'key-placeholder' packages/agentic-workflow/README.md` → 2; `bun scripts/lint-changeset.mjs .changeset/fixes-table-key-cell-placeholder.md` · exit 0 · `ok` — justifies: the closed vocabulary's consumers agree with the constant (distribution-contract).
- **E7** — 2026-12-11, O6's runtimes: `bun run --cwd packages/agentic-workflow test` · exit 0 · 102 suites PASS; `bun run --cwd packages/agentic-workflow test:node` · exit 0 · 102 suites PASS (one earlier attempt tripped `runner.ceremony-p1p2` at the shared 120s suite bound under box load 18 — base measured 115.1s and 70.9s on the same box, head 81.8s on rerun, so the trip is load, recorded not hidden).
- **E8** — 2026-12-11, the S2 reproducer from both entry points (fixture in `mktemp -d`, removed after): `roadmap-settle --root` · exit 1 · `docs/ROADMAP.md:14 key-placeholder`; `roadmap check <doc>` · exit 1 · the same code and line. Live tree: `roadmap-settle` · exit 0 · `verdict: PASS`; `docs-generate --check` · exit 0 · PASS after the emitter's re-render; `phase-lint` on this SPEC · `verdict PASS`; `scaffold-contract authoring` · `ACCEPTANCE MATCH`; `bun scripts/red-first.mjs` · `verdict: PASS` · 0 findings.
- **G1** — 2026-12-11, `bun scripts/local-gate.mjs --skip-network --jobs 4` · exit 0 · `local-gate: PASS — 18 step(s) in 1487s` — every step green on the loaded box (load 15–18): the earlier attempt tripped only `scripts/setup-env.test.mjs`'s 20s subprocess budget under load (base reproduces the same case's budget trips standalone; the gate runner's rerun passed at 25.3s wall), and the `unit-lineage` step demanded the pasted `## Triaged steps` block this line's P1 had deferred — both closed before this run.
- **E9** — 2026-12-11, the external verify's correction batch (advisory 1, the only finding): `packages/agentic-workflow/src/roadmap-settle/index.mjs` docblock gains the `key-placeholder` line; `bun test packages/agentic-workflow/test/roadmap-check.test.mjs` · exit 0 · 42/0; `roadmap-settle` on this tree · exit 0 — justifies: the prose list agrees with the closed set (sibling sweep, ADV-1 folded).

## Next

Owner external verification of this unit's PR (no merge, no self-approval).

## References

- Issue [#928](https://github.com/gtrabanco/agentic-workflow/issues/928) — `Closes #928`.
- Related: [#916](https://github.com/gtrabanco/agentic-workflow/issues/916) (the landed class), [#925](https://github.com/gtrabanco/agentic-workflow/issues/925) (the writer class), [#921](https://github.com/gtrabanco/agentic-workflow/issues/921) (the fixes-table column vocabulary).

## Branch

`fix/928-fixes-table-key-cell-placeholder`

## Depends on

PR [#922](https://github.com/gtrabanco/agentic-workflow/pull/922) — the `checkIndexTable` surface this unit extends lives on that branch; this unit's PR carries both until it merges.

## Regression scope

| Scenario | Verifying command |
|---|---|
| the six landed refusal codes keep their behaviour | `bun test packages/agentic-workflow/test/roadmap-check.test.mjs` exits 0 |
| the writer ops keep their receipts on matching URLs | `bun test packages/agentic-workflow/test/edit.test.mjs` exits 0 |
| the live index settles green | `bun packages/agentic-workflow/bin/agentic-workflow.mjs roadmap-settle` prints `verdict: PASS` |
