---
type: fix
scope: xs
ac-hash: e6425e5e3a4a940a05df98554968c9e908fb964ea875108836d8a916d6ce8940
roadmap_summary: a status-only `row-upsert` update composes the cells the caller never spoke about — the Notes cell half landed with #921, the row's own key link still moved; the update arm now preserves it and refuses a differing caller url, while a create composes it.
---

# fix/925-roadmap-upsert-notes-preservation

> One-line: the two roadmap writers compose every writer-bound column from the
> caller's arguments and write it on an update too, so a status-only write
> destroys a cell its caller never spoke about. The bound `Notes` cell was
> repaired by the class fix #921 landed (`197d78dd2`); what stayed broken at HEAD
> was the **key** column — the ceremony route derived an issue url on every call
> and the writer accepted it as a declaration, so an existing row's own link was
> silently repointed. The route now declares a base for the create arm only, and
> the writer refuses an update whose caller url disagrees with the row's identity.

```text
doc-provenance@1
written_by: agentic-workflow@5.0.2
schema: @gtrabanco/agentic-workflow-schema@5.0.2
format: unit-doc@2
grammars: {"findings-table":1,"log-kind":1,"obligations":1,"unit-doc":1}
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

`#925` — tracked issue in the project's forge, labels `bug` + `fix-next`,
triaged `fix-now` (medium) 2026-12-11. The PR closes it via `Closes #925`.

**State at cut (measured, not assumed).** The issue's body names the bound
`Notes` column destroyed by a status-only `row-upsert`; that half is **already
delivered** at HEAD by the same class fix #921 landed (`197d78dd2`, "A cell the
caller did not speak about keeps the row's own value … (issue #921, the same
class #925 reported)"), and `runner.ceremony-p1p2` pins it. The issue's own
second comment folds the **key** column into this unit — "The fix this issue
asks for … should cover the key column too" — and that half is still live at
HEAD (probes E1: a fixture row keyed `[#916](…/pull/922)` has its key cell
rewritten to `…/issues/916` by a status-only `row-upsert`, and the domestic
`runner.ceremony-p1p2` consumer case pins that rewrite as the expectation).
This unit closes the key column, pins the Notes half at the ceremony route, and
records why the rewrite it removes was pinned at all (D1, superseding #928's
D1).

## Specs

**S1 — an update that omits a bound argument keeps that cell's existing value.**
> ## Expected
>
> An update that omits a bound argument keeps that cell's existing value (upsert = insert-or-update; the insert arm may leave it empty, the update arm must preserve). Or, minimally, `row-upsert` refuses a status-only update whose omitted `--summary` would destroy a non-empty Notes cell (fail-closed), forcing the caller to pass it.

**S2 — the key column is a writer-bound value too, and an update must not move the row's identity.**
> **Finding** — the key column is a fourth writer-bound value, composed not preserved: `fixRowUpsertEdits` builds `issueCell = url ? `[#${issue}](${url})` : String(issue)` (`src/edit/Roadmap.mjs:650`) and writes it on **update** too, so a notes/status-only `roadmap fixrow` call silently replaces the row's existing `[#N](issues/N)` key link with whatever URL the caller carried. Observed live during that batch: a payload carrying the PR URL flipped the key cell from `issues/916` to `pull/922` and the mangled row still passed `roadmap-settle` — the checker pins neither the issues-vs-pull shape of the key link nor its stability across updates. Only a cell-by-cell diff against the base row caught it.

**S3 — the observed reproducer, verbatim.**
> ## Observed (2026-12-11, correction batch on fix #885)
>
> Fixture rehearsal on a toy repo copy, `packages/agentic-workflow@5.0.1` writer:
>
> - `row-upsert --slug 885-embed-e2e-env-isolation --status done` → the row's fourth cell became `|  |` (empty) — the summary lost.
> - Same call **with** `--summary <frontmatter roadmap_summary verbatim>` → the cell survives verbatim.

**S4 — the fix's own scope sentence: preserve on update, compose on insert.**
> **The fix this issue asks for (update arm preserves the existing cell; insert arm may compose) should cover the key column too** — with the one nuance that on **insert** the composed cell is the point, while on **update** the existing `issues/N` link is the row's identity and a differing caller URL is a conflict to refuse (CAS-style), not a silent overwrite.

## Acceptance criteria

- **AC1 (S1, S3)** — a status-only `row-upsert` (no `--summary`) on a fix row
  with a non-empty `Notes` cell keeps that cell verbatim and answers
  `upserted: true`; the same write against a table whose `Notes` cell is empty
  writes an empty cell (the boundary the preserve rule must not cross).
- **AC2 (S2, S4)** — an update whose payload names no `url` preserves the row's
  own key cell for every shape the writer keys by: the canonical
  `[#N](…/issues/N)` link, a foreign link, and a bare issue number. The bare
  case never gains a link, and the foreign case never gains this project's.
- **AC3 (S2, S4, D3)** — an update whose explicit `url` composes a key cell that
  differs from the row's own refuses as `key-moved` (the `WriterError`'s
  published `reason`), names both cells in its message and on the CLI's stderr,
  exits non-zero through the CLI, and leaves the document byte-identical; an
  update whose `url` composes the row's own cell writes as today.
- **AC4 (S4)** — a create still composes `[#N](<base>/N)`: the ceremony route
  declares the base (`keyLinkBase`) for the insert arm and never hands the
  writer a url it derived, so a real fix row added through
  `ceremony roadmap row-upsert` carries its issue link in the same change that
  registers it.
- **AC5 (S2)** — the closed `WRITER_REFUSAL_REASONS` set grows by `key-moved` in
  the schema constant, the crate README's `writer-driver-contract@1` vocabulary
  row and the writer suite's pin, all in this change (the closed-vocabulary
  rule: one owner, consumers import it).
- **AC6 (S1)** — the four crate suites this unit touches stay green on both
  runtimes, and the live index stays green: `roadmap-settle` exits 0,
  `docs-generate --check` PASSes after the emitter's re-render.

## Impact

- `packages/agentic-workflow/src/edit/Roadmap.mjs` — `fixRowUpsertEdits`' update
  arm refuses a key cell the caller's `url` would move; its create arm composes
  the key link from the new `keyLinkBase` option (`<base>/<issue>`) when no url
  is given. `fixRowUpsert`'s docblock and the `fixTableShape` prose that cites
  the contract move with it.
- `packages/agentic-workflow/src/runner/ceremony/roadmap.mjs` — the fix arm of
  `row-upsert` passes `keyLinkBase` instead of a composed `url`; the derived url
  it used to hand the writer was the caller declaration that repointed rows.
- `packages/agentic-workflow-schema/src/vocabularies.ts` — `WRITER_REFUSAL_REASONS`
  gains `key-moved` (the refusal is published, so the driver's own vocabulary
  owns it, never a stray applier string).
- `packages/agentic-workflow/README.md` — the `roadmap <op>` row states the
  key-cell contract; the `writer-driver-contract@1` vocabulary row lists the
  fifth reason.
- `packages/agentic-workflow/test/edit.test.mjs`,
  `packages/agentic-workflow/test/runner.ceremony-p1p2.test.mjs`,
  `packages/agentic-workflow/test/writer.driver.test.mjs` — the red cases and
  the two re-pinned expectations (D1).
- `docs/ROADMAP.md` — the unit's own `## Fixes` row, written through
  `ceremony roadmap row-upsert` (never by hand).
- `.changeset/` — the patch intent for both packages.
- No skill, no generated projection authored by hand: `docs-generate` renders
  whatever the row and this doc carry.

## Surfaces

- packages/agentic-workflow
- packages/agentic-workflow-schema
- docs

## Integration surfaces

| Surface or consumer | Wiring this unit delivers | Status |
|---------------------|--------------------------|--------|
| `ceremony roadmap row-upsert` (fix arm) | declares `keyLinkBase` for the create arm and no url for the update arm | `src/runner/ceremony/roadmap.mjs:107-125` |
| `roadmap fixrow` (the crate CLI writer) | an update whose caller url disagrees refuses `key-moved`; no url preserves | `bin/agentic-workflow.mjs:1923` (unchanged — it forwards the payload) |
| the published writer vocabulary | `WRITER_REFUSAL_REASONS` carries the fifth reason; the crate README cites it | `packages/agentic-workflow-schema/src/vocabularies.ts:369`, `README.md:714` |
| `docs-generate` roadmap sync | reads the row it did not write; a preserved `Notes` cell keeps the emitter's digest stable | `runner docs-generate --check` |

## Non-functional requirements

| Requirement | Applies to | Status |
|-------------|-----------|--------|
| Fail-closed at the machine boundary | the writer | covered — a disagreement is a named, published refusal before the first byte moves; no silent overwrite, no silent no-op |
| No foreign-byte rewrite | both writers | covered — the write stays the driver's one-line splice; the refusal path leaves the document byte-identical (asserted) |
| No stack or project leak into the product | the crate | n/a — the composed link base stays a caller argument; this unit adds none, and the pre-existing one is recorded in `## Known pre-existing issues` |
| Backward compatibility | the published vocabulary | n/a — `key-moved` is additive to the closed set (the set is read as a set, never by index); no surface is kept alive for an older consumer (`IR6`) |

## Retirements

Nothing is retired: the change is additive (one refusal reason, one writer
option, one route argument). The behaviour it removes — an update composing a
key cell the caller did not mean — is a defect, not a surface.

**Recorded deferral, not a task here.** The `key-moved` reason replaces the
inline applier string the first cut of #928 used and then dropped (its D1); the
name is re-introduced through the published constant, so no vocabulary member is
revived from an unpublished state.

## Non-goals

- No `Notes`/`Topic`/`Status` bound-column change: fix #921 landed the
  update-preserves contract for those (`197d78dd2`) and this unit only pins the
  ceremony route's face of it.
- No checker code for the key link's shape: #928 owns `ROADMAP_CHECK_CODES`, and
  a shape rule would force one forge's URL grammar on every consumer project.
  The writer is the mechanism; the checker keeps judging structure.
- No row-removal writer: #926 owns it.
- No normalization of the composed insert base against the project's git remote:
  the pre-existing constant is recorded under `## Known pre-existing issues` and
  is not this unit's surface.

## Risk tier

Computed, never chosen — `bunx @gtrabanco/agentic-workflow@5.1.0-canary.20261211.1 ceremony tier classify --paths packages/agentic-workflow/src/edit/Roadmap.mjs packages/agentic-workflow/src/runner/ceremony/roadmap.mjs packages/agentic-workflow/test/edit.test.mjs packages/agentic-workflow/test/runner.ceremony-p1p2.test.mjs packages/agentic-workflow/README.md`:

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

- A fifth `WRITER_REFUSAL_REASONS` member binds every future writer: a new
  applier-level refusal is published in the constant and the crate README, or it
  does not ship.
- The ceremony route binds every future roadmap command: a url it derives from a
  unit number is an insert-time composition, never an update declaration.

## Applicable tests

- `packages/agentic-workflow/test/edit.test.mjs` — the writer suite (the preserve
  boundary, the `key-moved` refusal, the `keyLinkBase` create).
- `packages/agentic-workflow/test/runner.ceremony-p1p2.test.mjs` — the ceremony
  route over a throwaway repo (the re-pinned consumer case, the bare-key case,
  the create arm).
- `packages/agentic-workflow/test/writer.driver.test.mjs` — the published
  refusal vocabulary's pin.
- `scripts/roadmap-settle.test.mjs` — the gate over the live index.

## Known pre-existing issues

- The root gate's `scripts/corpus-delta-check.test.mjs` real-tree case is
  load-fragile at its own 30000ms bound: the first `--jobs 4` run on this box
  (load average 13.65 beside other sessions) killed it there while the suite
  went green standalone in 32.4s the same minute. **Does not affect this
  unit**: the same gate passes at `--jobs 2` (G1), no assertion failed, and
  the allowlist row's own `measured` cell records the class.
- `src/runner/ceremony/roadmap.mjs:111` composes the insert link from the
  literal `https://github.com/gtrabanco/agentic-workflow/issues` — a
  project-specific constant in a distributable crate. **Does not affect this
  unit**: the update arm no longer touches the constant (it preserves), so a
  consumer project's existing key links are safe; only a *new* row composes the
  literal, which is this project's own behaviour today and out of the issue's
  scope.
- `roadmap settle` calls the features writer (`rowUpsert`) over fix rows too,
  which the fixes table's shape cannot satisfy (`| NN |` header). **Does not
  affect this unit**: no test and no live path reaches it (every settled row in
  this repository is settled by `row-upsert`), and repairing it is its own unit.

## Tasks

- P1 — Cut this unit doc, register the fix row and paste the triage block (validator: `bun packages/agentic-workflow/bin/agentic-workflow.mjs phase-lint docs/fix/925-roadmap-upsert-notes-preservation/SPEC.md` prints `verdict PASS`)
  (Implements: S1, S2, S3, S4)
  - Relevant files: docs/fix/925-roadmap-upsert-notes-preservation/SPEC.md, docs/ROADMAP.md
- P2 — Land the red cases alone and observe them failing (validator: `bun test packages/agentic-workflow/test/edit.test.mjs packages/agentic-workflow/test/runner.ceremony-p1p2.test.mjs packages/agentic-workflow/test/writer.driver.test.mjs` exits 1 naming the preserve, `key-moved`, `keyLinkBase` and vocabulary cases)
  (Implements: S1, S2, S4)
  - Relevant files: packages/agentic-workflow/test/edit.test.mjs, packages/agentic-workflow/test/runner.ceremony-p1p2.test.mjs, packages/agentic-workflow/test/writer.driver.test.mjs
- P3 — Publish the refusal reason and implement the writer's two arms (validator: `bun test packages/agentic-workflow/test/edit.test.mjs packages/agentic-workflow/test/writer.driver.test.mjs` exits 0)
  (Implements: S1, S2, S4)
  - Relevant files: packages/agentic-workflow-schema/src/vocabularies.ts, packages/agentic-workflow/src/edit/Roadmap.mjs
- P4 — Stop the ceremony route from deriving an update declaration (validator: `bun test packages/agentic-workflow/test/runner.ceremony-p1p2.test.mjs` exits 0)
  (Implements: S4)
  - Relevant files: packages/agentic-workflow/src/runner/ceremony/roadmap.mjs
- P5 — Ship the published currency: the README rows and the changeset (validator: `rg -c 'key-moved' packages/agentic-workflow/README.md` matches 2 and `bun scripts/lint-changeset.mjs .changeset/roadmap-upsert-key-cell-preservation.md` exits 0)
  (Implements: S1, S2)
  - Relevant files: packages/agentic-workflow/README.md, .changeset/roadmap-upsert-key-cell-preservation.md
- P6 — Verify and settle: both crate runtimes, the live index, the projection, the gate (validator: `bun scripts/local-gate.mjs --skip-network --jobs 4` prints PASS)
  (Implements: S1, S2, S3, S4)
  - Relevant files: docs/ROADMAP.md, docs/generated/units.md

```text
task-spec-link@1
kind | shape | what it orders
link | (Implements: S<n>, S<m>, …) | the requirements this task delivers; metadata, never task text
```

### Planning evidence

| id | authority-kind | claim | source | freshness | affected-decision-or-obligation |
|---|---|---|---|---|---|
| PE-001 | measurement | a status-only `row-upsert` on a fix row keyed `[#916](…/pull/922)` writes the key cell as `[#916](…/issues/916)` at HEAD, and `checkIndexTable` still answers `ok: true` | scratch probe against `HEAD 3f7bf4335` (`/tmp/aw925-probe`, removed) | current | O2, O3 |
| PE-002 | measurement | the bound `Notes`/`Topic` columns already preserve an omitted argument at HEAD, and `runner.ceremony-p1p2` pins it | `packages/agentic-workflow/src/edit/Roadmap.mjs:692`; commit `197d78dd2`; `test/runner.ceremony-p1p2.test.mjs:362` | current | O1 |
| PE-003 | repository | the ceremony fix arm hands `fixRowUpsert` a url it derived from the issue number on **every** call, so `explicitKey` is always true there and the writer's preserve arm is unreachable from that route | `packages/agentic-workflow/src/runner/ceremony/roadmap.mjs:111,122` | current | O2, O4 |
| PE-004 | repository | `runner.ceremony-p1p2` pins the key rewrite as an expectation for a consumer-shaped table (`example.invalid/issues/77` → this project's forge), the "normalization" #928's D1 recorded | `packages/agentic-workflow/test/runner.ceremony-p1p2.test.mjs:415-417` | current | O2, D1 |
| PE-005 | repository | the driver's refusal vocabulary is the published `WRITER_REFUSAL_REASONS` (four members) and the applier's own `reason` passes through unvalidated, so an unpublished applier string escapes the closed set | `packages/agentic-workflow-schema/src/vocabularies.ts:369-374`; `packages/agentic-workflow/src/writer/driver.mjs:128` | current | O5 |
| PE-006 | repository | the crate README's `writer-driver-contract@1` `vocabulary` row is the surface that publishes the reason list, and no suite pins its exact membership | `packages/agentic-workflow/README.md:714`; `packages/agentic-workflow/test/writer.driver.test.mjs:69` | current | O5 |
| PE-007 | repository | the update arm already refuses nothing; `fixRowUpsert` shapes a create's cell as `url ? [link] : String(issue)`, so a route that stops passing a url would insert bare numbers | `packages/agentic-workflow/src/edit/Roadmap.mjs:706` | current | O4 |

### Obligations

| obligation-id | authority-source | affected-use-case-or-invariant | phase | task | implementation-owner | validator | required-evidence | status |
|---|---|---|---|---|---|---|---|---|
| O1 | S1, S3 | a status-only update keeps a non-empty `Notes` cell verbatim, and an empty one stays empty | P6 | P6 | execute-phase | `bun test packages/agentic-workflow/test/runner.ceremony-p1p2.test.mjs` exits 0 with the ceremony Notes case and its empty-cell control | the suite readout in an E line | verified |
| O2 | S2, S4 | an update naming no `url` preserves the row's key cell for the canonical, foreign and bare shapes; a bare key never gains a link | P4 | P4 | execute-phase | `bun test packages/agentic-workflow/test/runner.ceremony-p1p2.test.mjs` exits 0 with the three preserve cases | the readout in an E line | verified |
| O3 | S2, S4 | an update whose explicit `url` composes a different key cell refuses `key-moved` naming both, before any byte moves; a matching `url` writes | P3 | P3 | execute-phase | `bun test packages/agentic-workflow/test/edit.test.mjs` exits 0 with the refusal case and the byte-identical assertion | the readout in an E line | verified |
| O4 | S4, AC4 | a create composes `[#N](<base>/N)` from the declared `keyLinkBase`, an explicit `url` wins over it, and the ceremony route registers a new fix row with its link | P4 | P4 | execute-phase | `bun test packages/agentic-workflow/test/edit.test.mjs packages/agentic-workflow/test/runner.ceremony-p1p2.test.mjs` exits 0 with the create cases | the readout in an E line | verified |
| O5 | S2, AC5 | `WRITER_REFUSAL_REASONS` holds five members including `key-moved`, the crate README's `writer-driver-contract@1` vocabulary row lists it, and the writer suite pins it | P5 | P5 | execute-phase | `bun test packages/agentic-workflow/test/writer.driver.test.mjs` exits 0 with the five-member pin and `rg -c 'key-moved' packages/agentic-workflow/README.md` matches 2 | the pin, the README match and the changeset lint in an E line | verified |
| O6 | AC6 | the live index and the projection stay green through the change | P6 | P6 | execute-phase | `bun packages/agentic-workflow/bin/agentic-workflow.mjs roadmap-settle` exits 0 and `... docs-generate --check` exits 0 after the re-render | both readouts in an E line | verified |
| O7 | AC6 | both crate runtimes stay green with the re-pinned expectations | P6 | P6 | execute-phase | `bun run --cwd packages/agentic-workflow test` and `bun run --cwd packages/agentic-workflow test:node` exit 0 | the two readouts in an E line | verified |

## Triaged steps

> Verbatim from `bun packages/agentic-workflow/bin/agentic-workflow.mjs unit-route --triage 925-roadmap-upsert-notes-preservation` after this doc was cut:

```text
TRIAGE — 925-roadmap-upsert-notes-preservation (fix)
Steps: plan, implement, tests, evidence, review, docs
Tiers: plan: cheap, implement: cheap, tests: strong, evidence: strong, review: strong, docs: cheap
Skipped: research: trivial scope, design: trivial scope, release: not a feature
Budget: strong
relay: bootstrap-needed — no packet at .agentic-workflow/relays/925-roadmap-upsert-notes-preservation
relay-seam: ask (relay.seam; absent = ask) — the question stays open
relay-next: create .agentic-workflow/relays/925-roadmap-upsert-notes-preservation/ (charter → docs/fix/925-roadmap-upsert-notes-preservation/SPEC.md) · ASK the owner: relay legs, or inline `/execute-phase 925-roadmap-upsert-notes-preservation P1` · STOP for the answer · on "relay" set `State: Active` in .agentic-workflow/relays/925-roadmap-upsert-notes-preservation/status.md then dispatch_relay(packet: ".agentic-workflow/relays/925-roadmap-upsert-notes-preservation", leg: "1") as the final action · legs: 7 = 6 phases + 1 coherence review
```

The relay seam is answered `inline` by the request that ordered this unit (the
owner's local apply path — `skills/aw-apply/SKILL.md` §Process: no relay is
created, no lane is dispatched); the steps above are executed here, in order.

## Findings

No OPEN row: this unit runs the owner's local inline apply workflow (no
`review-change`, no `audit-pr`); the owner is the external verifier.

| id | S# / file:line | axis | severity | impact | class | route |
|---|---|---|---|---|---|---|

## Log

- **L1** — 2026-12-11, the issue, verbatim:
  ```
  ## What's broken

  `ceremony roadmap row-upsert --slug <unit> --status <status>` **without** `--summary` replaces an existing fix row's Notes cell with an empty cell — the emitter-owned summary (the SPEC frontmatter's `roadmap_summary`, which `runner docs-generate` copies into the row) is destroyed by the very writer that owns the table.

  ## Observed (2026-12-11, correction batch on fix #885)

  Fixture rehearsal on a toy repo copy, `packages/agentic-workflow@5.0.1` writer:

  - `row-upsert --slug 885-embed-e2e-env-isolation --status done` → the row's fourth cell became `|  |` (empty) — the summary lost.
  - Same call **with** `--summary <frontmatter roadmap_summary verbatim>` → the cell survives verbatim.

  ## Root cause

  `packages/agentic-workflow/src/edit/Roadmap.mjs:524-537` — `fixRowUpsertEdits` builds the row with `values[bound] ?? ""` for every writer-bound column (`Topic`, `Status`, `Notes`). On an **update** (the row exists), an argument the caller omitted is written as `""` instead of keeping the row's own cell — the exact opposite of the unbound columns' contract (`existing[i] ?? ""`, the comment at :519-522: "a value the writer was never given is never invented").

  ## Expected

  An update that omits a bound argument keeps that cell's existing value (upsert = insert-or-update; the insert arm may leave it empty, the update arm must preserve). Or, minimally, `row-upsert` refuses a status-only update whose omitted `--summary` would destroy a non-empty Notes cell (fail-closed), forcing the caller to pass it.
  ```
- **L2** — 2026-12-11, the issue's own second comment (owner), verbatim — the key column joins this unit:
  ```
  Same class, one column over — found during fix #916's external-verify correction batch (2026-12-11), recorded here because this issue owns the update-destroys-existing class in `fixRowUpsertEdits`.

  **Finding** — the key column is a fourth writer-bound value, composed not preserved: `fixRowUpsertEdits` builds `issueCell = url ? `[#${issue}](${url})` : String(issue)` (`src/edit/Roadmap.mjs:650`) and writes it on **update** too, so a notes/status-only `roadmap fixrow` call silently replaces the row's existing `[#N](issues/N)` key link with whatever URL the caller carried. Observed live during that batch: a payload carrying the PR URL flipped the key cell from `issues/916` to `pull/922` and the mangled row still passed `roadmap-settle` — the checker pins neither the issues-vs-pull shape of the key link nor its stability across updates. Only a cell-by-cell diff against the base row caught it.

  **Why it fits this issue's root cause** — your analysis names the defect as *bound columns written from `values[bound] ?? ""` instead of keeping the row's own cell on update*. The key cell is the same shape with the polarity inverted: the caller's value always wins, the row's own key is never consulted. The fix this issue asks for (update arm preserves the existing cell; insert arm may compose) should cover the key column too — with the one nuance that on **insert** the composed cell is the point, while on **update** the existing `issues/N` link is the row's identity and a differing caller URL is a conflict to refuse (CAS-style), not a silent overwrite.
  ```
- **L3** — 2026-12-11, the requester's order for this session, verbatim:
  ```
  Apply to this repository: issue #925 create the PR when finish the implementation
  ```
- **D1** — 2026-12-11, supersedes #928's D1 (`docs/fix/928-fixes-table-key-cell-placeholder/SPEC.md` Log D1): that decision kept an explicit caller `url` as "the caller declaring the key" so the ceremony's consumer-table normalization could keep rewriting a foreign key link. #925's second comment names that same rewrite the defect ("silently replaces the row's existing `[#N](issues/N)` key link with whatever URL the caller carried") and orders the CAS-style refusal instead. Both halves now hold at once because the two faces are different callers: the **ceremony route** derives its url and therefore declares nothing (it passes `keyLinkBase` for the create arm), while a **direct writer/CLI caller** that carries a url for an existing row is declaring the key — a disagreement refuses `key-moved`, never a silent move. The consequence is accepted deliberately: `runner.ceremony-p1p2`'s consumer case pins a rewrite no caller asks for, and its expectation is re-pinned to the preserve (test line, with this decision id).
- **D2** — 2026-12-11, `key-moved` enters the published `WRITER_REFUSAL_REASONS` rather than staying an applier string (#928's first cut shipped it unpublished and then dropped it). The driver's contract publishes a closed refusal set and passes an applier's `reason` through unvalidated (`src/writer/driver.mjs:128`), so an unpublished reason escapes the one owner the closed-vocabulary rule names. Cost: one schema-package member + the README block's list, both in this change.
- **E1** — 2026-12-11, the pre-cut probe (scratch `/tmp/aw925-probe`, removed) against `HEAD 3f7bf4335`: `fixRowUpsert` on a fixture row keyed `[#916](…/pull/922)` with `{issue: 916, url: '…/issues/916', status: 'done'}` → `ok: true`, row rewritten to `[#916](…/issues/916)`, `checkIndexTable` → `{ok: true, violations: []}`; the same call on a bare `916` key → `[#916](…/issues/916)`; the `Notes` cell survived in both (the #921 half). Exit 0.
- **D3** — 2026-12-11, AC3 re-pinned to the crate's refusal convention (found while closing O3): `throwRefusal` sets the message to the applier's `detail` and keeps the reason on `WriterError.reason`, so the CLI prints `EDIT REFUSAL — <detail>` — the code is the machine field, not the human line. AC3 now states exactly what the suite proves: `.reason === "key-moved"` (the published member), both cells named in the message and the CLI stderr, exit 2, no byte written. No behaviour changed — the criterion stopped claiming a line shape the crate never emits.
- **P1** — 2026-12-11, the unit doc cut, the ledgers frozen, the risk tier computed, the row registered through `ceremony roadmap row-upsert` · `dba70c979`.
- **P2** — 2026-12-11, the red cases landed alone · `5a575e7c4` · `bun test packages/agentic-workflow/test/edit.test.mjs` exit 1 (45 pass / 2 fail — the missing `key-moved` refusal and the ignored `keyLinkBase`), `runner.ceremony-p1p2.test.mjs` exit 1 (the re-pinned consumer expectation and the bare-key preserve), `writer.driver.test.mjs` exit 1 (the fifth reason) — justifies: an update must not move the row's key link, a create must compose it, and the set is closed (contract, failure-path).
- **E2** — 2026-12-11, the green run after P3/P4 · `85eb6028f` · `bun test packages/agentic-workflow/test/edit.test.mjs packages/agentic-workflow/test/writer.driver.test.mjs` exit 0 · 60 pass / 0 fail; `bun test packages/agentic-workflow/test/runner.ceremony-p1p2.test.mjs` exit 0 · 23 pass / 0 fail (the three new ceremony cases and the O20 flag contract included) — justifies: preserve, refuse and compose all hold with the earlier contracts intact (contract).
- **E3** — 2026-12-11, the differential against the base commit (`git archive 3f7bf4335` plus the working tree in `mktemp -d`, both bins over identical fixture repos, removed after): `canonical`, `create`, `feature` and `fixrowmatch` answer byte-identical stdout, stderr and roadmap bytes; `foreign` and `bare` differ only in the preserved key cell; `fixrowdiff` answers exit 2 with no byte written where the base rewrote the row to the PR link — justifies: no unrequested behaviour moved (difference-confined).
- **E4** — 2026-12-11, `bun run --cwd packages/agentic-workflow-schema test` exit 0 · 994 pass / 0 fail across 58 files — justifies: the published vocabulary's own suite accepts the fifth member (contract).
- **E5** — 2026-12-11, the live index and the projection: `roadmap-settle` exit 0 · `359 unit docs checked · verdict: PASS · violations: 0`; `docs-generate` wrote the projection (`1 written · 0 deleted · 2 unchanged`) and `docs-generate --check` exit 0 · `verdict: PASS` — justifies: registering the row kept the index and the generated surface truthful (contract).
- **E6** — 2026-12-11, the published currency: `rg -c 'key-moved' packages/agentic-workflow/README.md` → 2; `bun scripts/lint-changeset.mjs .changeset/roadmap-upsert-key-cell-preservation.md` exit 0 · `ok` — justifies: the closed vocabulary's consumers agree with the constant (distribution-contract).
- **E7** — 2026-12-11, the two crate legs: `bun run --cwd packages/agentic-workflow test` exit 0 · 108 suites PASS; `bun run --cwd packages/agentic-workflow test:node` exit 0 · 108 suites PASS — justifies: the re-pinned expectations and the new cases hold on both runtimes (contract).
- **G1** — 2026-12-11, `bun scripts/local-gate.mjs --skip-network --jobs 2` · exit 0 · `local-gate: PASS — 18 step(s) in 1082s`, and the push hook's own offline subset on this branch (`pre-push` with the branch's range, `AGENTIC_WORKFLOW_GATE_JOBS=2`) · exit 0 · `local-gate: PASS — 21 step(s) in 1143s` (4 network steps declared skipped). Two attempts before them tripped load, both on the same class and neither on a change of this unit: the `--jobs 4` gate and the push hook's first `--jobs auto` run killed spawn-heavy suites at their own bounds under load average 13.65 on this 6-CPU box (the `corpus-delta-check` real-tree case green standalone in 32.4s the same minute; see `## Known pre-existing issues`).
- **E8** — 2026-12-11, the live status-only update (the issue's own reproducer, run against this repository): `ceremony roadmap row-upsert --slug 925-roadmap-upsert-notes-preservation --status done` → `upserted: true`, the row's `Notes` cell unchanged byte for byte (the `roadmap_summary` stays) and its key link still `[#925](https://github.com/gtrabanco/agentic-workflow/issues/925)`; `docs-generate --check` exit 0 · `verdict: PASS` — justifies: the reported data-loss path is closed on the live tree, not only in fixtures (failure-path).
- **E9** — 2026-12-11, the row's settle after the PR opened: `roadmap fixrow` (the crate writer that owns the `## Fixes` table) wrote the status cell `done · [#958](…/pull/958)` with the row's own issue url and no notes — `ok: true`, the `Notes` cell and the key link byte-identical again; `roadmap fixrow` was the route because `ceremony roadmap settle` composes that same cell through the features writer, a pre-existing defect this unit records rather than repairs. `roadmap-settle` exit 0 · `violations: 0`; `docs-generate` re-rendered and `--check` exit 0 · `verdict: PASS`.

## Next

External verification by the owner of the PR this unit opens (no merge, no
self-approval).

```text
EXTERNAL VERIFY — base: a58c625423d6164ff2d6ae59830ad9792ae4573c · head: 624a16eb450bcf45d8dea220400e222edee94f7d
Blockers: 0
Advisories: 0
Known: 1 — docs/fix/925-roadmap-upsert-notes-preservation/SPEC.md:331 (## Known pre-existing issues, bullet 2) → the insert-arm literal forge base is recorded in the unit doc itself (owner-scope decision, out of #925); docs/LOGS.md 2026-12-13 22:06 fragment → `ceremony roadmap settle` reads fix rows with feature-column positions (settled 0 on every probed shape; recorded, not this unit's surface)
Sibling sweep: clean — no surface asserts the retired caller-url-wins contract; the retired assertion survives only in a test comment naming its own retirement and in the #928/#916 records (historical, dated)
Completeness: S1–S4 resolved — every task P1–P6 carries its (Implements: S#) and its validator re-ran green here; Obligations O1–O7 all verified, each validator reproduced in this session
Spot check: bun test packages/agentic-workflow/test/edit.test.mjs → 47 pass / 0 fail, match (E2 recorded 60 pass across edit+driver; edit alone re-derived 47 — consistent)
Verdict: VERIFIED
Verified 2026-12-14 by an external aw-review session (no overlap with the apply session's ids; read-only throughout, scratch copies removed)
```

## References

- Issue [#925](https://github.com/gtrabanco/agentic-workflow/issues/925) — `Closes #925`.
  PR [#958](https://github.com/gtrabanco/agentic-workflow/pull/958) carries this unit.
- Related: [#921](https://github.com/gtrabanco/agentic-workflow/pull/955) (the
  bound-column class, delivered at `197d78dd2`), [#928](https://github.com/gtrabanco/agentic-workflow/pull/931)
  (the key column's checker refusal + the writer's preserve arm),
  [#684](https://github.com/gtrabanco/agentic-workflow/issues/684) (the
  consumer-shaped Fixes table), [#926](https://github.com/gtrabanco/agentic-workflow/issues/926)
  (row removal, no writer).

## Branch

`fix/925-roadmap-upsert-notes-preservation`

## Depends on

None — the surfaces this unit extends (`fixRowUpsertEdits`, the ceremony fix
arm, `WRITER_REFUSAL_REASONS`) are all on `main` at `3f7bf4335`.

## Regression scope

| Scenario | Verifying command |
|---|---|
| the features writer keeps preserving every omitted cell | `bun test packages/agentic-workflow/test/edit.test.mjs` exits 0 |
| the fixes writer keeps every unbound column of a consumer-shaped table | `bun test packages/agentic-workflow/test/runner.ceremony-p1p2.test.mjs` exits 0 |
| a create still composes `[#N](issues/N)` in this repository's Fixes table | `bun packages/agentic-workflow/bin/agentic-workflow.mjs roadmap read` shows the new row's link |
| the live index and the projection stay green | `bun packages/agentic-workflow/bin/agentic-workflow.mjs roadmap-settle` and `docs-generate --check` exit 0 |
| the driver's refusal vocabulary stays frozen and closed | `bun test packages/agentic-workflow/test/writer.driver.test.mjs` exits 0 |
