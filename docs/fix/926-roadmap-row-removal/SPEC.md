---
type: fix
scope: xs
ac-hash: 0e02ba11215d0846c0336a1c1b9200ba74f6d05702cbc432e4d41e71240ba88d
roadmap_summary: the roadmap edit surface gains its removal writer and the composed `done · [#N](url)` status its checker demands.
---

# fix/926-roadmap-row-removal

> One-line: two faces of one gap in the roadmap edit surface — no writer can
> remove a roadmap row (the post-merge removal convention and the duplicate
> `#873` splice had no machine path), and the composed `done · [#N](url)` cell
> `roadmap-settle`'s `pr-url-unsettled` rule demands was unreachable through
> `ceremony roadmap row-upsert` because its status guard accepted only the bare
> closed tokens. The crate gains key-based `rowRemove`/`fixRowRemove` writers
> over the shared driver, the ceremony CLI gains `roadmap row-remove --slug`
> with CAS, and `row-upsert` accepts the well-formed composed done cell so one
> writer can express the state the checker demands (IR11).

```text
doc-provenance@1
written_by: agentic-workflow@5.0.3
schema: @gtrabanco/agentic-workflow-schema@5.0.3
format: unit-doc@3
grammars: {"log-kind":1,"obligations":1,"unit-doc":1}
created_by: {"tool":"pi","model":{"name":"deepseek-v4-flash","version":"deepseek-v4-flash"},"reasoning_effort":"high"}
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

`#926` — tracked issue in the project's forge, labels `bug` + `fix-next`,
triaged `fix-now` (medium) 2026-12-14. The PR closes it via `Closes #926`.

## Specs

**S1 — row removal has no writer.**
> **1. Row removal has no writer.** The house convention (AGENTS.md, `roadmap-settle`'s own output: "merged fixes leave the index by convention", the `row-missing` skip) says a merged fix's row leaves the Active table. `packages/agentic-workflow/src/edit/Roadmap.mjs` exposes `rowUpsert`, `fixRowUpsert`, `annotate`, `findRow`, `checkUnitDoc` — no remove/delete op anywhere (`rg removeRow|deleteRow|rowRemove|dropRow` → nothing). A merged unit's row can only leave by hand splice. Observed 2026-12-11: a byte-identical duplicate `#873` row (shipped by PR #914's conflict resolution) could only be removed by a disclosed hand edit — the correction batch on fix #885 did exactly that, because no writer expresses deletion.

**S2 — the `pr-url-unsettled` composed cell is unreachable through the writer.**
> **2. The `pr-url-unsettled` composed cell is unreachable through the writer.** `roadmap-settle` refuses a unit doc whose `## Next` carries its PR URL when the row does not read `done · [#N](<same url>)` (`src/roadmap-settle/index.mjs`, code `pr-url-unsettled`). But the composed cell `done · [#PR](url)` is only written by the `roadmap settle` op — which fires **only for rows whose status starts with `in-progress`** (`roadmap.mjs:45`). A row already at `done` (owner-merged without a PR, or settled through any other path) can never gain the PR-composed spelling via `row-upsert`: `roadmap.mjs:58` refuses any status outside `ROADMAP_STATUSES`. So a doc that truthfully names its PR forces either a hand-edited row cell or PR-less prose — observed on the 910 unit doc the same day.

**S3 — the expected removal writer.**
> - A removal writer (e.g. `ceremony roadmap row-remove --slug <unit>` keyed like the upserts, CAS-guarded), or the settle/retention flow owning the post-merge row removal end to end.

**S4 — the expected composed-cell writer.**
> - `row-upsert --status done` accepting (or a dedicated op for) the composed `done · [#N](url)` cell a `pr-url-unsettled` refusal asks for — one writer must be able to express the state the checker demands (IR11: the rule and its writer cannot disagree).

## Acceptance criteria

- **AC1 (S1, S3)** — `packages/agentic-workflow/src/edit/Roadmap.mjs` exports
  `rowRemove(table, { nn, expected })` for the Features table and
  `fixRowRemove(table, { issue, expected })` for the `## Fixes` table, both over
  `writeShared` with key-based splice deletion, duplicate-key rows removed as a
  unit, an absent key refused as `invalid-document` leaving the document
  byte-identical, and `expected` closing the CAS loop (`stale-read` refusal
  before mutation).
- **AC2 (S1, S3)** — `ceremony roadmap row-remove --slug <NN>-<topic>` resolves
  the unit type like `row-upsert`, removes the row(s) keyed by NN (feature arm)
  or by the table's own issue-key column (fix arm), accepts `--expect <sha>`
  (stale refuses, no byte moves), keeps every other byte untouched, answers
  `removed: true`, and refuses an absent row or unknown slug without writing.
- **AC3 (S2, S4)** — `ceremony roadmap row-upsert --status "done · [#N](url)"`
  is accepted on both the Features and Fixes arms, writes the composed cell so
  `checkUnitDoc`/`roadmap-settle` read it settled (`pr-url-unsettled` cleared),
  and a malformed composed cell still refuses `bad-status` before a byte moves;
  `--expect <sha>` is honoured on `row-upsert` too.
- **AC4 (S1, S2)** — documentation currency ships in the same change: the crate
  README documents `row-remove` and the composed status acceptance, and the
  stale "row removal has no writer" sentences in `skills/aw-apply/SKILL.md`,
  `skills/aw-review/SKILL.md`, `docs/workflow/LOCAL_MODE.md` and the two
  portable prompt templates are replaced with the writer route (issue #926);
  the changeset lints clean.
- **AC5 (S1, S2)** — no regression: every existing crate writer and ceremony
  test keeps its expectation, both crate runtimes and the root suite stay green,
  `roadmap-settle` on the live tree exits 0, `docs-generate --check` PASSes,
  and the local gate passes.

## Impact

- `packages/agentic-workflow/src/edit/Roadmap.mjs` — new `rowRemove` and
  `fixRowRemove` writers over `writeShared`; the removal splices delete only the
  keyed row lines and the shared `nnRowIndexes`/`fixTableShape` locators keep
  read and write agreed.
- `packages/agentic-workflow/src/runner/ceremony/roadmap.mjs` — new
  `row-remove` op; `row-upsert` accepts the well-formed composed done status
  cell (reusing the same status-token grammar the checker reads) and honours
  `--expect`; the unknown-op catalog names `row-remove`.
- `packages/agentic-workflow/README.md` — the `roadmap <op>` row states both
  new capabilities.
- `skills/aw-apply/SKILL.md`, `skills/aw-review/SKILL.md`,
  `docs/workflow/LOCAL_MODE.md`, `packages/pi-agentic-workflow/prompts/aw-apply.md`,
  `packages/pi-agentic-workflow/prompts/aw-review.md` — the superseded
  "row removal has no writer" sentences route through `row-remove` instead.
- `packages/agentic-workflow/test/edit.test.mjs`,
  `packages/agentic-workflow/test/runner.ceremony-p1p2.test.mjs`,
  `packages/pi-agentic-workflow/test/prompt-templates.test.mjs` — red cases
  first, then the green expectations.
- `docs/ROADMAP.md` — the unit's own `## Fixes` row written and settled through
  the ceremony writer (never by hand); `docs/generated/**` through
  `runner docs-generate`.
- `.changeset/roadmap-row-removal.md` — patch intent for both shipped packages.

## Surfaces

- packages/agentic-workflow
- packages/pi-agentic-workflow
- skills
- docs

## Integration surfaces

| Surface or consumer | Wiring this unit delivers | Status |
|---------------------|--------------------------|--------|
| `ceremony roadmap row-remove` | keyed removal by unit slug for both tables, CAS via `--expect` | `src/runner/ceremony/roadmap.mjs`, `src/edit/Roadmap.mjs` |
| `ceremony roadmap row-upsert` | accepts the composed `done · [#N](url)` status cell and `--expect` | `src/runner/ceremony/roadmap.mjs` |
| `roadmap-settle` / `checkUnitDoc` | the writer can now express the exact composed cell the checker demands | no checker change — the writer meets it |
| crate README + portable prompts | the published grammar and the superseded no-writer prose updated together | `README.md`, `skills/aw-*`, `docs/workflow/LOCAL_MODE.md`, `prompts/*.md` |

## Non-functional requirements

| Requirement | Applies to | Status |
|-------------|-----------|--------|
| Fail-closed at the machine boundary | the writers and ceremony ops | covered — an absent key, a malformed status cell or a stale read refuses before the first byte moves |
| No foreign-byte rewrite | the writers | covered — the driver splices only the declared row line ranges; the refusal path leaves the document byte-identical |
| Backward compatibility | existing writes and tests | n/a — the change is additive; existing statuses and ops keep their behavior (`IR6`) |

## Retirements

Nothing is retired: the change adds two writer functions, one ceremony op and
one accepted status-cell shape. The superseded documentation sentences that
said no removal writer exists are rewritten in the same change, not left as a
second truth.

## Non-goals

- No change to `roadmap-settle`'s checker codes or to `ROADMAP_CHECK_CODES`:
  the checker's demanded state is already stated; the writer now expresses it.
- No new status vocabulary token: the composed form is `done` plus the existing
  settle link decoration, not a new status.
- No automatic post-merge removal hook: the operation is the machine path the
  owner calls; wiring it into a release step is separate scope.
- No repair of the pre-existing `roadmap settle` op's other defects.

## Risk tier

Computed, never chosen — `bunx @gtrabanco/agentic-workflow@5.1.0-canary.20261214.1 ceremony tier classify --paths packages/agentic-workflow/src/edit/Roadmap.mjs packages/agentic-workflow/src/runner/ceremony/roadmap.mjs packages/agentic-workflow/test/edit.test.mjs packages/agentic-workflow/test/runner.ceremony-p1p2.test.mjs packages/agentic-workflow/README.md packages/pi-agentic-workflow/prompts/aw-apply.md packages/pi-agentic-workflow/prompts/aw-review.md packages/pi-agentic-workflow/test/prompt-templates.test.mjs skills/aw-apply/SKILL.md skills/aw-review/SKILL.md docs/workflow/LOCAL_MODE.md`:

```text
{
  "contract": "risk-tier-verdict@1",
  "tier": "standard",
  "reason": "1 path(s) carry executable content: packages/agentic-workflow/src/edit/Roadmap.mjs",
  "reason_kind": "executable-content",
  "task_size": {
    "understood": true,
    "contained_risk": "contained",
    "resumable_from_diff": true,
    "ceremony": "unit-doc",
    "verification": "gates"
  },
  "signals": [],
}
```

- **Tier** — `standard` · **Task Size** — `contained`
- **Named high-risk item** — none — not a high-tier unit (no `signals[]` entry).

## Future

none

## Future cost

- Every future roadmap write op reuses the shared `rowRemove`/`fixRowRemove`
  writers over `writeShared`, and keeps `row-upsert`'s accepted status cell in
  agreement with the checker's grammar.

## Known pre-existing issues

- `roadmap settle` calls the Features writer over mix rows and was already
  reported broken in #684 (`D3`/`D6`) — **does not affect this unit**: the
  settle route is not touched; `row-upsert` is the writer this issue names.

## Triaged steps

> Verbatim from `bun packages/agentic-workflow/bin/agentic-workflow.mjs unit-route --triage 926-roadmap-row-removal` after the doc was cut:

```text
TRIAGE — 926-roadmap-row-removal (fix)
Steps: plan, implement, tests, evidence, review, docs
Tiers: plan: cheap, implement: cheap, tests: strong, evidence: strong, review: strong, docs: cheap
Skipped: research: trivial scope, design: trivial scope, release: not a feature
Budget: strong
relay: bootstrap-needed — no packet at .agentic-workflow/relays/926-roadmap-row-removal
relay-seam: ask (relay.seam; absent = ask) — the question stays open
relay-next: create .agentic-workflow/relays/926-roadmap-row-removal/ (charter → docs/fix/926-roadmap-row-removal/SPEC.md) · ASK the owner: relay legs, or inline `/execute-phase 926-roadmap-row-removal P1` · STOP for the answer · on "relay" set `State: Active` in .agentic-workflow/relays/926-roadmap-row-removal/status.md then dispatch_relay(packet: ".agentic-workflow/relays/926-roadmap-row-removal", leg: "1") as the final action · legs: 6 = 5 phases + 1 coherence review
```

## Log

- **L1** — 2026-12-14, the issue, verbatim:
  ```
  ## What's broken (two faces of one gap in the roadmap edit surface)

  **1. Row removal has no writer.** The house convention (AGENTS.md, `roadmap-settle`'s own output: "merged fixes leave the index by convention", the `row-missing` skip) says a merged fix's row leaves the Active table. `packages/agentic-workflow/src/edit/Roadmap.mjs` exposes `rowUpsert`, `fixRowUpsert`, `annotate`, `findRow`, `checkUnitDoc` — no remove/delete op anywhere (`rg removeRow|deleteRow|rowRemove|dropRow` → nothing). A merged unit's row can only leave by hand splice. Observed 2026-12-11: a byte-identical duplicate `#873` row (shipped by PR #914's conflict resolution) could only be removed by a disclosed hand edit — the correction batch on fix #885 did exactly that, because no writer expresses deletion.

  **2. The `pr-url-unsettled` composed cell is unreachable through the writer.** `roadmap-settle` refuses a unit doc whose `## Next` carries its PR URL when the row does not read `done · [#N](<same url>)` (`src/roadmap-settle/index.mjs`, code `pr-url-unsettled`). But the composed cell `done · [#PR](url)` is only written by the `roadmap settle` op — which fires **only for rows whose status starts with `in-progress`** (`roadmap.mjs:45`). A row already at `done` (owner-merged without a PR, or settled through any other path) can never gain the PR-composed spelling via `row-upsert`: `roadmap.mjs:58` refuses any status outside `ROADMAP_STATUSES`. So a doc that truthfully names its PR forces either a hand-edited row cell or PR-less prose — observed on the 910 unit doc the same day.

  ## Expected

  - A removal writer (e.g. `ceremony roadmap row-remove --slug <unit>` keyed like the upserts, CAS-guarded), or the settle/retention flow owning the post-merge row removal end to end.
  - `row-upsert --status done` accepting (or a dedicated op for) the composed `done · [#N](url)` cell a `pr-url-unsettled` refusal asks for — one writer must be able to express the state the checker demands (IR11: the rule and its writer cannot disagree).

  ## Surfaces

  - `packages/agentic-workflow` (edit surface `src/edit/Roadmap.mjs`; ceremony `src/runner/ceremony/roadmap.mjs`; the settle flow `src/roadmap-settle/`)

  ## Found while

  The external-verify correction batch on `docs/fix/885-embed-e2e-env-isolation/` — the duplicate-row splice and the 910 `pr-url-unsettled` refusal are recorded in that unit's `external-verify.md` disposition section.
  ```
- **D1** — 2026-12-14, unit-only design decisions: `ceremony roadmap row-upsert` accepts the composed `done · [#N](url)` settle cell directly (the issue's first option) through one shared `isComposedDoneStatus` grammar beside the checker's `statusToken`, instead of a dedicated op; `ceremony roadmap row-remove --slug` keys the unit exactly like the upserts and removes **every** row keyed to it (a duplicate cannot survive its own removal), with optional `--expect <sha>` matching the writer-driver CAS loop.
- **P1** — 2026-12-14, unit doc cut with embedded planning evidence/obligations, computed risk tier and pasted triage block; fix row re-keyed to the folder topic and flipped `in-progress` through `roadmap fixrow` with CAS · `11469f695`.
- **P2** — 2026-12-14, frozen-failure cases landed alone (edit writer cases, ceremony row-remove/composed-status cases, prompt marker) and observed red · `e4654edb5`.
- **P3** — 2026-12-14, `rowRemove`/`fixRowRemove` writers, `ceremony roadmap row-remove`, composed status acceptance and `--expect` landed; the bad-status refusal kept byte-identical to the base · `fd3937431`, `11a43a3d3`.
- **P4** — 2026-12-14, documentation currency: crate README, aw-apply/aw-review skills, LOCAL_MODE, both portable prompts, changeset and the emitter projection · `9d67a4e13`.
- **E1** — 2026-12-14, P1 validators: `bun packages/agentic-workflow/bin/agentic-workflow.mjs phase-lint docs/fix/926-roadmap-row-removal/SPEC.md` · exit 0 · `verdict PASS` (5/5 phases); `unit-doc 926-roadmap-row-removal validate docs/fix/926-roadmap-row-removal/SPEC.md` · exit 0 · `{"ok":true,"violations":[]}`; `scaffold-contract authoring` · `ACCEPTANCE MATCH · SCAFFOLD OK`; `unit-lineage --unit 926-roadmap-row-removal --stage plan` · `LINEAGE OK — lane-era · obligations declared (5) · stage plan`.
- **E2** — 2026-12-14, P2 red run at `e4654edb5` (observed before implementation): `bun test packages/agentic-workflow/test/edit.test.mjs` · exit 1 · `SyntaxError: Export named 'rowRemove' not found`; `bun test packages/agentic-workflow/test/runner.ceremony-p1p2.test.mjs` · exit 1 · the five new ceremony cases failed (`row-remove` unknown-op, `bad-status`, `--expect` unknown-flag); `bun test packages/pi-agentic-workflow/test/prompt-templates.test.mjs` · exit 1 · `the apply contract lost the state-write marker "row-remove"` — justifies: each requested rule has a failing check before the code exists (failure-path).
- **E3** — 2026-12-14, P3 green: `bun test packages/agentic-workflow/test/edit.test.mjs -t "Roadmap removal writers"` · exit 0 · 6 pass / 0 fail; `node --test packages/agentic-workflow/test/edit.test.mjs` · exit 0 · 53 pass / 0 fail; `node --test packages/agentic-workflow/test/runner.ceremony-p1p2.test.mjs` · exit 0 · 28 pass / 0 fail; `bun run --cwd packages/agentic-workflow test` and `test:node` · exit 0 · every crate suite PASS — justifies: the writers, the ceremony route and every previous contract hold on both runtimes (contract, regression).
- **E4** — 2026-12-14, differential in `mktemp -d` (base `72d17a928` vs head, released after): six existing ceremonies (`roadmap read`, `list`, `row-upsert` bare status fix/feature, `row-upsert` bad-status refusal, `check --slug`) are stdout/stderr/exit **byte-identical (6/6)**; the asked differences are exactly `row-remove` answering `removed: true` and the composed `done · [#N](url)` cell answering `upserted: true` — justifies: no unrequested behaviour moved (difference-confined).
- **E5** — 2026-12-14, documentation currency and its checks: `bun test packages/pi-agentic-workflow/test/prompt-templates.test.mjs` · exit 0 · 13 pass / 0 fail; `bun scripts/lint-changeset.mjs .changeset/roadmap-row-removal.md` · exit 0 · `ok roadmap-row-removal.md`; `rg -c 'row-remove' packages/agentic-workflow/README.md` → `1`; `runner skill-context` · `PASS context budgets: 38 skills`; `docs-generate` then `docs-generate --check` · exit 0 · `verdict: PASS` — justifies: every superseded no-writer sentence is gone and the published surfaces agree (distribution-contract, sibling sweep).
- **E6** — 2026-12-14, live index and root gates: `node --test scripts/roadmap-settle.test.mjs` · exit 0 · 14 pass / 0 fail; `bun test scripts/index-document.test.mjs` · exit 0 · 10 pass / 0 fail; `bun packages/agentic-workflow/bin/agentic-workflow.mjs roadmap-settle` · exit 0 · 365 unit docs checked · 0 fix docs skipped · `verdict: PASS` · `violations: 0` — justifies: the live tree stays green through the new writers and docs (contract).
- **D2** — 2026-12-14, the base tree's reading-coverage gate was red on `docs/passive/2026-12-14-952-init-workspace-consent-round-grammar.md` (the #952 passive readback lacked its coverage row; reproduced at base `72d17a928`): repaired by adding the ledger row the same file prescribes for a new in-scope doc · `17fa05a9f`, never by changing the test.
- **G1** — 2026-12-14, `bun scripts/local-gate.mjs --skip-network --jobs 2` at `edcc1e90b` · exit 0 · `local-gate: PASS — 18 step(s) in 620s`.
- **G2** — 2026-12-14, pre-push offline gate on first push at `edcc1e90b` · exit 0 · `local-gate: PASS — 21 step(s) in 1091s`.
- **E7** — 2026-12-14, live settlement through the new writer: `roadmap read docs/ROADMAP.md --nn 926` revision `6dcd0452…` then `ceremony roadmap row-upsert --slug 926-roadmap-row-removal --status 'done · [#977](https://github.com/gtrabanco/agentic-workflow/pull/977)' --expect 6dcd0452…` · exit 0 · `upserted: true`; `docs-generate` · exit 0 · `verdict: PASS`; `docs-generate --check` · exit 0 · `verdict: PASS`; `roadmap-settle` · exit 0 · 365 unit docs checked · `verdict: PASS` · `violations: 0` — justifies: the composed done cell and CAS work on the live index and the projection stays current (use-case, contract).

## References

- Issue [#926](https://github.com/gtrabanco/agentic-workflow/issues/926) — `Closes #926`.
- PR: [#977](https://github.com/gtrabanco/agentic-workflow/pull/977) — opened for the unit; closes the tracked issue.
- Related: [#916](https://github.com/gtrabanco/agentic-workflow/issues/916), [#921](https://github.com/gtrabanco/agentic-workflow/issues/921), [#925](https://github.com/gtrabanco/agentic-workflow/issues/925), [#928](https://github.com/gtrabanco/agentic-workflow/issues/928), [#845](https://github.com/gtrabanco/agentic-workflow/issues/845).

## Branch

`fix/926-roadmap-row-removal`

## Depends on

none

## Regression scope

| Scenario | Verifying command |
|---|---|
| existing `rowUpsert`/`fixRowUpsert`/`annotate` receipts and preserves keep their expectations | `bun test packages/agentic-workflow/test/edit.test.mjs` exits 0 |
| existing ceremony `roadmap` ops keep their behavior and the closed unknown-op refusal stays | `bun test packages/agentic-workflow/test/runner.ceremony-p1p2.test.mjs` exits 0 |
| the live index stays green | `bun packages/agentic-workflow/bin/agentic-workflow.mjs roadmap-settle` prints `verdict: PASS` |
