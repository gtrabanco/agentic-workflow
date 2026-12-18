---
type: fix
scope: small
---

# fix/790-docs-generate-slug-collision

> One-line: two same-kind unit folders that share a bare stem collide on one map
> key in `docs-generate`, so the later folder rewrites the earlier row's
> hand-owned summary and the consolidated index hands the earlier unit's PR to
> the open one — row identity becomes the NN column the tables already carry.

```text
doc-provenance@1
written_by: agentic-workflow@5.0.1
schema: @gtrabanco/agentic-workflow-schema@5.0.1
format: unit-doc@2
grammars: {"findings-table":1,"log-kind":1,"obligations":1,"unit-doc":1}
```

## Issue

`#790` — [BUG: docs-generate slug collision — two same-kind folders sharing a
stem rewrite the earlier row's hand-owned summary and inherit its
PR](https://github.com/gtrabanco/agentic-workflow/issues/790).
The PR closes it via `Closes #790`.

Triage: the issue carries its own root cause and its own fix direction, and the
owner's order applies it as one unit, so no `triage-issue` pass reclassifies it.
The issue's trailing automated-writing sign is elided below (`[…]`) — the
repository's committed artifacts are English-only and carry no such line
(`IR9`).

## Specs

The issue's own words, one requirement per distinct ask, in issue order. The
root cause and the fix direction are frozen as the issue states them — this unit
implements `S6`, not a re-derivation of it.

**S1 — The collision and what it corrupts.**
> `scripts/docs-generate.mjs` (the crate's `docs-generate` emitter) keys unit folders by a **slug with the numeric prefix stripped** (`slugOf = id.replace(/^\d+-/, "")`, `packages/agentic-workflow/src/docs-generate/index.mjs:248`), and the roadmap sync + the consolidated index resolve rows with that same stripped slug. Two feature folders that share the stem therefore collide on one map key, and the later one silently wins: the earlier unit's **hand-owned Worklist summary cell is rewritten** by the other unit's `roadmap_summary`, the earlier unit's row stops being touched at all, and the consolidated index (`docs/generated/units.md`) inherits the earlier row's status (a done PR link) for the open unit.

**S2 — The four-step reproducer.**
> Reproduced today on the 758/766 pair, which share the stem `flow-loop-semantics`:
>
> 1. Checkout at a tree with `docs/features/758-flow-loop-semantics/` (closed decision unit, row `758 · flow-loop-semantics · done · #767`) and create `docs/features/766-flow-loop-semantics/` (open follow-up unit).
> 2. Run `bun scripts/docs-generate.mjs`.
> 3. Observe in the emitted `docs/ROADMAP.md` Features table: row `758` now carries **766's** `roadmap_summary` instead of 758's ("DECISION: /flow loop semantics — …"), and **no 766 row is appended** (the missing-rows loop counts 766 as "seen" on 758's row).
> 4. `docs/generated/units.md` gains a `766-flow-loop-semantics` row whose status cell is `done · [#767]` — 758's PR, attributed to the open 766 unit.

**S3 — No gate catches it: `--check` is blind, the fixed point *is* the corruption.**
> The collision is invisible to `docs-generate --check` (the fixed point is the corrupted state), so no gate catches it: the summary cell is hand-owned prose the emitter is supposed to pass through untouched (the sync's own contract, fix #507), and the corruption ships silently.

**S4 — The shared stem is the workflow's normal case, not a naming accident.**
> #758 is the decision unit and #766 is its follow-up implementation unit the decision spawned — the pairing is the workflow's own design, so the stem collision is a *normal* case the emitter must survive, not a naming accident.

**S5 — Root cause.**
> - `collectSources` derives `unit.slug = slugOf(entry.id)` (numeric prefix stripped) and keys `bySlug` by it (`index.mjs:278,286`).
> - The Features-table sync resolves each row by `cells[1]` (the bare slug cell) against `bySlug` (`index.mjs:476-494`).
> - `statusBySlug` does the same for the status cells (`index.mjs:250-258`).
> - The row's authoritative key is the NN column (`cells[0]`), which is already how the crate's typed writer resolves rows — `rowUpsert` matches `| <nn> |` exactly (`packages/agentic-workflow/src/edit/Roadmap.mjs`, `nnRowIndexes`). The emitter never uses it.

**S6 — Fix direction.**
> Match rows by the NN column the table already carries (or key everything by the full folder id `NN-slug`), emit rows whose slug cell keeps whatever the table historically held, and pin both: a second folder with the same bare stem (same kind) must produce two rows — the earlier one untouched, the later one appended. A test with a decision-unit + follow-up-unit pair (the 758/766 shape) pins the hand-owned cell pass-through.

**S7 — Reproduction evidence.**
> Reproduction evidence: run `bun scripts/docs-generate.mjs` on the tree that carries `docs/features/766-flow-loop-semantics` at its branch; `git diff docs/ROADMAP.md` shows the `758` row rewritten.
>
> […]
> Automated written using an AI — "Written automatically using an AI." (owner, translated from Spanish)

## Impact

| Surface | Why it changes | Its consumers |
|---|---|---|
| `packages/agentic-workflow/src/docs-generate/index.mjs` | S5/S6: row identity moves from the stripped slug to the NN column — `collectSources` gains the unit's `nn`, `statusBySlug` becomes `statusByNn`, and `syncTable`'s `bySlug`/`seen` become NN-keyed | every consumer below |
| `docs/ROADMAP.md` (Features + Fixes tables) | S6: a row is matched by its NN, so its NN and status cells are never re-derived from a sibling, and its hand-owned slug cell is never rewritten | the roadmap's readers, `unit-route`, `batch-scheduler`, `workflow-status` |
| `docs/generated/units.md` | S2 step 4: the status cell now resolves from the unit's own NN row instead of the first row that happens to share its stem | `docs-generate --check`, the docs site |
| `scripts/docs-generate.test.mjs` | S6: the same-stem pair becomes a pinned case in both directions (features and fixes) | the root gate's `root-suite` step |
| `scripts/local-gate.mjs`'s `docs-generated-projection` step | unchanged — it runs `docs-generate --check`, which now reads the fixed key | the pre-push hook, CI |

Sweep at cut: `rg -n 'statusBySlug|bySlug|slugOf' packages scripts skills` names
this module and its sibling suite, plus an unrelated local `bySlug` unit finder in
`runner/sensors/workflow-status.mjs` that reads its own units, never this emitter's
key; `rg -n 'cells\[1\]|slugOfRow'` matched this module's slug-keyed row matcher at
cut and matches nothing in it at head — the row matcher is
`nnOf(tableCells(line)[0])`. No second reader of the emitter's slug key exists — the
crate's typed writer (`edit/Roadmap.mjs`) already keys by NN, and the other
slug-keyed row lookups (`residual-classify/index.mjs:302`,
`runner/ceremony/unit.mjs:147`) read their own tables, not this emitter's map, so
they are outside this unit's boundary and are recorded in
`## Known pre-existing issues`.

## Surfaces

- `packages`
- `scripts`
- `docs`

## Integration surfaces

| Surface or consumer | Wiring this unit delivers | Status |
|---------------------|--------------------------|--------|
| The roadmap sync's row matcher | rows resolve by the NN column through one helper, `nnOf`, which also backs the unit's own key | `src/docs-generate/index.mjs` |
| The units page's status column | `statusByNn` replaces `statusBySlug`; the page reads the unit's own row | `src/docs-generate/index.mjs` |
| The same-stem pair in both kinds | new pinned cases beside the fix-#507 corpus | `scripts/docs-generate.test.mjs` |
| `docs/ROADMAP.md` `## Fixes` row | written through `roadmap fixrow`, never by hand | a table row |

## Non-functional requirements

The charter declares no `Standing requirements` list for a repo with no running
service, so each row is answered from the request and `n/a` is legal.

| Requirement | Applies to | Status |
|-------------|-----------|--------|
| error states | the emitter | covered — the emitter's failure surfaces are unchanged: an unrecognised format still exits 2 with its `DOCS GENERATE REFUSAL —` line, and `--check` still names every drift row and exits 1 |
| observability | the emitter | covered — the fixed block's `Sources:`/`Files:`/`Roadmap:` lines keep their tokens; this unit adds no line and removes none |
| security-by-default | every surface | n/a — a read-only projection over committed files; no network, no secret, no new write path |
| a11y | every surface | n/a — no user-facing surface; the generated pages are markdown tables |
| i18n-and-copy | every surface | n/a — no committed artifact is user copy; artifacts stay English (`IR9`) |

## Retirements

Nothing is retired, with one computed reason: the unit is **strictly additive**
apart from replacing two private helpers in one module. `statusBySlug` becomes
`statusByNn` and is not exported, so no consumer outside the module can observe
the rename — `rg -n 'statusBySlug' packages scripts skills docs` matches this
unit's own carrier only (this SPEC's S5 quote, rename narrative, sweep line and
cut-time PE row, plus its `external-verify.md` receipt): no code surface and no
sibling doc names the removed helper. The
`retention-declaration` block the template ships is not copied: the unit writes
no `TASKS.md`/`PLAN.md`/`progress.md` carrier, so the matrix has nothing to
trim.

## Non-goals

- **No new config key, flag or subcommand** (S6 names none). The emitter's
  argument surface is unchanged.
- **No change to the fix-kind append contract.** Fix rows stay owner-managed:
  S6's "later one appended" is the Features table's invariant, and this unit does
  not start appending fix rows (the Fixes lifecycle removes a row after merge, so
  a folder cannot distinguish a merged fix from an unregistered one).
- **No duplicate-NN resolution policy.** Two rows carrying the same NN keep the
  reader's existing first-wins behaviour in the status map and the sync's
  skip-the-header contract; S5/S6 name the key, not a tie-break. Aligning this
  reader with the typed writer's documented last-wins is a separate unit.
- **No re-keying of the other slug-shaped row lookups** —
  `residual-classify/index.mjs:302` and `runner/ceremony/unit.mjs:147` read their
  own tables and are recorded under `## Known pre-existing issues`.
- **No roadmap or projection hand-edit.** The `## Fixes` row lands through
  `roadmap fixrow` and the projection through the emitter.

## Risk tier

- **Tier** — `standard` · **Task Size** — understood / contained / resumable-from-diff
- **Named high-risk item** — none — not a high-tier unit
- **Reason** — `executable-content`: `2 path(s) carry executable content:
  packages/agentic-workflow/src/docs-generate/index.mjs,
  scripts/docs-generate.test.mjs`

The tier is copied from `runner ceremony tier classify --paths
"packages/agentic-workflow/src/docs-generate/index.mjs,scripts/docs-generate.test.mjs,docs/fix/790-docs-generate-slug-collision/SPEC.md"`
at cut.

## Future

none

## Future cost

- **The NN is now the roadmap's row identity in two writers.** The crate's typed
  writer (`edit/Roadmap.mjs`'s `nnRowIndexes`) and this emitter resolve the same
  key; a future table shape that changes the number column binds both. Whoever
  moves it must move `nnOf` and `nnRowIndexes` in one change.
- **A `docs/features/NN-*` and `docs/features/0NN-*` pair is one unit, not two.**
  The key is padding-normalized, deliberately: a second folder for the same issue
  number is a defect the emitter will not paper over with a duplicate row.

## Applicable tests

- `bun test scripts/docs-generate.test.mjs`
- `bun scripts/docs-generate.mjs --check`

## Known pre-existing issues

- **Two other slug-keyed row lookups exist outside this unit** —
  `packages/agentic-workflow/src/residual-classify/index.mjs:302`
  (`stripTicks(cells[1]) === unit.slug`) and
  `packages/agentic-workflow/src/runner/ceremony/unit.mjs:147`
  (`statuses.get(u.slug)`) — **do not affect** this unit: each reads its own
  table, and #790's fix direction scopes the emitter. They are the same *class*
  of key and are recorded here rather than widened into this unit's diff.
- **A duplicate NN legitimately exists in the live Fixes table** —
  `deps-pin-drift-combined` occupies rows 777–780 and only `777-` has a folder —
  **does not affect** this unit: fix rows are never appended and `777`'s doc
  declares no `roadmap_summary:`, so no cell moves (measured: zero status deltas,
  PE-004).
- **The Features table carries two stems twice** — `227`/`53`
  (`deterministic-artifact-emitters`) and `174`/`41` (`pi-state-flow-lifecycle`)
  — **does not affect** this unit: the folder-bearing row of each pair precedes
  its rowless sibling, so today's first-wins slug read answers the same status
  the NN read does; after the change the answer is guaranteed rather than
  order-dependent.
- **Nine crate `doc.*` cases are red at `origin/main` on this host** —
  `test/doc.query.test.mjs` (3) and `test/doc.hybrid.test.mjs` (6): the keyword
  fallback, the offline-with-no-key arm and the embedding-degradation rows —
  **does not affect** this unit: both files answer the byte-identical red set on a
  base export of `3de556e7a` (19 pass / 3 fail and 25 pass / 6 fail on both
  sides). They are the embeddings subsystem's, not this emitter's.
- **Six `@gtrabanco/pi-agentic-workflow` cases are red at `origin/main` on this
  host** — `test/embed-profile-default-on.test.mjs`: the provider-profile
  default-on and withhold arms — **does not affect** this unit: the same file
  answers 21 pass / 6 fail on the base export. No `packages/pi-*` path is touched
  by this change (`git diff --name-only` names none).

## Acceptance criteria

- **AC1 (S1)** — two feature folders sharing a bare stem produce two rows: the
  earlier row is untouched and the later one is appended. Check:
  `bun test scripts/docs-generate.test.mjs` exits 0, the case
  `roadmap: two folders sharing a bare stem get their own rows` green.
- **AC2 (S2)** — the issue's four steps hold on the 758/766 shape: step 3 leaves
  758's summary cell byte-identical and appends 766's row; step 4 gives
  `766-flow-loop-semantics` its own status, never `done · [#767]`. Check: the
  cases `roadmap: …` and `units: a follow-up unit never inherits …` green in the
  same suite.
- **AC3 (S3)** — the corrupted fixed point is no longer reachable, and a table
  missing the same-stem row is named drift instead of passing. Check: the case
  `check: the same-stem collision is drift, never a silent fixed point` green —
  `--check` exits 1 with `docs/ROADMAP.md: stale`, then regenerating repairs it.
- **AC4 (S4)** — a decision-unit + follow-up-unit pair pins the hand-owned cell
  pass-through. Check: the same case asserts 758's summary string survives
  byte-for-byte after the 766 run.
- **AC5 (S5)** — row identity is the NN column, in both write arms: a row whose
  slug cell is stale is still the unit's row (summary reaches it, no duplicate
  appended), and the unit's own key is the NN. Check: the case
  `roadmap: row identity is the NN column, never the slug cell` green.
- **AC6 (S6)** — both pin directions: same bare stem, same kind → "the earlier
  one untouched, the later one appended"; the fix kind keeps its no-append
  contract while each row keeps its own Notes cell. Check: the cases
  `roadmap: two folders sharing a bare stem …` and
  `roadmap: two fix folders sharing a topic stem keep their own Notes cells`
  green.
- **AC7 (S7)** — the live tree is unchanged by the re-keying: identical stdout,
  identical table, identical projection against a base export. Check: the
  differential run recorded as an `E` line prints no diff, and
  `bun scripts/docs-generate.mjs --check` exits 0.

## Tasks

- P1 — freeze the unit doc and its two embedded ledgers at cut (validator: `bun test scripts/pre-execution-quality.test.mjs` exits 0 — the `planning-ledger-shape` carrier of `docs/workflow/GATE_INVENTORY.md:92`)
  (Implements: S1, S2, S3, S4, S5, S6, S7)
  - Relevant files: docs/fix/790-docs-generate-slug-collision/SPEC.md
- P2 — the RED suite: the S2 reproducer and both same-stem pins fail on the current emitter (validator: `bun test scripts/docs-generate.test.mjs` exits 1 at the red commit, the new cases naming the collision, and exits 0 after P3)
  (Implements: S1, S2, S3, S5, S6)
  - Relevant files: scripts/docs-generate.test.mjs
- P3 — NN-keyed row identity: `nnOf`, the unit's own key, `statusByNn`, and the sync's `byNn`/`seen` (validator: `bun test scripts/docs-generate.test.mjs` exits 0)
  (Implements: S1, S2, S4, S5, S6)
  - Relevant files: packages/agentic-workflow/src/docs-generate/index.mjs
- P4 — the differential against a base export: the live tree's stdout, tables and projection are byte-identical (validator: `diff -r <base-run>/docs <head-run>/docs` is empty and the two `DOCS GENERATE` blocks compare equal)
  (Implements: S3, S7)
- P5 — the `## Fixes` row through `roadmap fixrow` and the re-emitted projection (validator: `bun scripts/docs-generate.mjs --check` exits 0)
  (Implements: S6)
  - Relevant files: docs/ROADMAP.md, docs/generated/units.md, docs/generated/code.md, .changeset/790-docs-generate-slug-collision.md
- P6 — verification: every obligation validator run in the foreground and the gate run (validator: `bun scripts/local-gate.mjs --no-bail` reports exactly one red step, `crate-suite-bun`, its nine `doc.*` cases byte-identical at the base export — O9's shape; the full gate cannot exit 0 over another unit's base-red set)
  (Implements: S1, S2, S3, S4, S5, S6, S7)

### Planning evidence

Embedded ledger for this S unit (owner: `skills/pre-execution-review/references/LEDGERS.md`).

| id | authority-kind | claim | source | freshness | affected-decision-or-obligation |
|---|---|---|---|---|---|
| PE-001 | file-read | `collectSources` keys units by `slugOf(entry.id)` (the numeric prefix stripped), and both the sync and the status map resolve rows from that same map — one key shared by two folders is the whole defect | `packages/agentic-workflow/src/docs-generate/index.mjs:248` (`slugOf`), `:278` (`statusBySlug`), `:286` (`collectSources`), `:476-494` (`syncTable`) | verified 2026-12-03 | O1, O2, O3 |
| PE-002 | file-read | the crate's typed writer already resolves a roadmap row by the NN column — `nnRowIndexes` matches `^\| (\d+) \|` and `startsWith("\| <nn> \|")` — so NN is the table's established identity and S6 aligns the emitter with it | `packages/agentic-workflow/src/edit/Roadmap.mjs:97-104`, `:124`, `:168-177` | verified 2026-12-03 | O3, O5 |
| PE-003 | file-read | `roadmapTableRows` returns the header row as a data row, and a fix row's first cell is a markdown link (`[#780](…)`), so the row key must take the leading digit run of the cell rather than parse the cell as an integer | `packages/agentic-workflow/src/index-document.mjs:263-279`; `docs/ROADMAP.md:24-26`, `:252-257` | verified 2026-12-03 | O1, O4 |
| PE-004 | measured | the live tree carries zero status deltas under the re-keying: all 127 feature folders match a row by both NN and slug with the same slug, the three shared-stem slug groups (227/53, 174/41, 777–780) answer the same status either way, and no feature folder is slug-only or NN-only | an audit over `docs/ROADMAP.md` + `docs/features/**` + `docs/fix/**` at `3de556e7a` (cut): 0 `SLUG-ONLY`, 0 `NN-ONLY`, 0 `NN-ROW-SLUG-MISMATCH`, 0 status deltas; the differential run in `## Log` `E4` re-proves it as bytes | verified 2026-12-03 | O6, O7, O9 |
| PE-005 | file-read | `docs-generate --check` is a root-gate step (`docs-generated-projection`) that runs this very module, so the suite plus the gate cover the change without a second check | `scripts/local-gate.mjs:246-249`, `:459` | verified 2026-12-03 | O8, O9 |
| PE-006 | file-read | the units page's status cell is the unit's `status` field, which is filled from the same slug-keyed map — so the map's key is what makes step 4 of S2 wrong today and right after the change | `packages/agentic-workflow/src/docs-generate/index.mjs:288-296`; `:508-514` (`buildPages`, `units`) | verified 2026-12-03 | O2 |

### Obligations

Embedded ledger for this S unit (shape owner:
`skills/pre-execution-review/references/LEDGERS.md`).

| obligation-id | authority-source | affected-use-case-or-invariant | phase | task | implementation-owner | validator | required-evidence | status |
|---|---|---|---|---|---|---|---|---|
| O1 | S1, S6 | two feature folders sharing a bare stem produce two rows: the earlier row is untouched and the later one is appended, so neither unit's row stops being touched | P2 | P2, P3 | execute-phase | `bun test scripts/docs-generate.test.mjs` exits 0 | the case `roadmap: two folders sharing a bare stem get their own rows` green — the 758 summary byte-identical and a `\| 766 \|` row present exactly once | verified |
| O2 | S2, S5 | the consolidated index resolves a unit's status from its own row, never from a sibling that shares its stem | P2 | P2, P3 | execute-phase | `bun test scripts/docs-generate.test.mjs` exits 0 | the case `units: a follow-up unit never inherits its decision unit's status` green — `766-flow-loop-semantics` carries its own status and `done · [#767]` is absent from its row | verified |
| O3 | S5, S6 | row identity is the NN column: a row whose slug cell is stale is still that unit's row, its hand-owned slug cell is never rewritten, and no duplicate row is appended for it | P2 | P2, P3 | execute-phase | `bun test scripts/docs-generate.test.mjs` exits 0 | the case `roadmap: row identity is the NN column, never the slug cell` green — the summary reaches the stale-slug row and the NN appears once | verified |
| O4 | S6, S4 | the same-stem rule holds in both kinds: a fix folder pair keeps its own Notes cells, and the fix table still gains no appended row | P2 | P2, P3 | execute-phase | `bun test scripts/docs-generate.test.mjs` exits 0 | the case `roadmap: two fix folders sharing a topic stem keep their own Notes cells` green — 710's cell uncrossed and no 712 row appended | verified |
| O5 | S6, S3 | a table missing the same-stem row is named drift, never a silent fixed point | P2 | P2, P3 | execute-phase | `bun test scripts/docs-generate.test.mjs` exits 0 | the case `check: the same-stem collision is drift, never a silent fixed point` green — `--check` exits 1 with `docs/ROADMAP.md: stale`, then regenerating clears it | verified |
| O6 | S7, S3 | the re-keying changes nothing on the live tree: identical stdout, identical roadmap bytes, identical projection against a base export | P4 | P4 | execute-phase | `diff -r <base-run>/docs <head-run>/docs` prints nothing and the two `DOCS GENERATE` blocks compare equal, on both the base-commit input tree and the head input tree | E3 and E4's empty diffs, plus E5's identical `--check`/`--dry-run` output and the clean `git status` after them | verified |
| O7 | S7 | every case the suite already carried still passes — the fix-#507 corpus, the check-mode corpus and the live-tree case included | P3 | P3 | execute-phase | `bun test scripts/docs-generate.test.mjs` exits 0 | the suite's whole case count green, the pre-existing cases unchanged in name and assertion | verified |
| O8 | S6 | the unit is registered where the readers look: a `## Fixes` row written through the writer and a current generated projection | P5 | P5 | execute-phase | `bun scripts/docs-generate.mjs --check` exits 0 | the `--check` PASS line and `roadmap fixrow`'s receipt | verified |
| O9 | S7 | the change clears the repository's own gate, and the only red it leaves is the base-proved set other units own | P6 | P6 | execute-phase | `bun scripts/local-gate.mjs --no-bail` reports exactly one red step, `crate-suite-bun`, whose nine `doc.*` cases are byte-identical at the base export (E8) | G2's 22-step summary (21 exit 0, one red), E8's base-identical red sets, and the four bail-skipped dependents run individually — same nine crate cases, zero schema cases, the same six pi cases, `pi-compat-guard` exit 0 | verified |

## Triaged steps

No `runner unit-route --triage` block exists for this issue: #790 carries its own
root cause and its own fix direction, and the owner's order applies that
direction as one unit. The `## Tasks` order above is that direction cut into
commits, so the lane re-derives nothing.

## Findings

| id | S# / file:line | axis | severity | impact | class | route |
|---|---|---|---|---|---|---|

## Log

- **L1** — 2026-12-03, the request, verbatim: `Apply to this repository: issue #790`
  under the owner's local, unpublished workflow (work inline, no review machinery
  on the repository's own surgery, the owner is the external verifier). The issue
  text is quoted in `## Specs` S1–S7.
- **D1** — 2026-12-03, at cut the issue's own text is the authority on both the
  root cause and the fix direction, so neither is re-derived: S6's first branch
  ("match rows by the NN column the table already carries") is implemented, and
  `PE-002` is why — the crate's typed writer already resolves rows that way, so
  this unit aligns the emitter with the identity the table has rather than
  introducing a second one.
- **D2** — 2026-12-03, the second branch S6 offers (key everything by the full
  folder id `NN-slug`) is not taken: a row's slug cell is owner-written history
  that may never have carried the folder's stem (S6: "emit rows whose slug cell
  keeps whatever the table historically held"), so the full id is not derivable
  from the table. The NN is.
- **D3** — 2026-12-03, a deviation from the ledger contract, recorded rather than
  hidden: the cut froze the obligations ledger with every row already
  `verified` instead of `planned`, and the shape gate
  (`pre-execution-quality`) cannot see a status value, so it passed. The rows are
  set back to `planned` in this commit and flip to `verified` below only against
  the foreground runs recorded in this section's `E`/`G` lines — the red→green is
  then visible in git rather than implied.
- **D4** — 2026-12-03, the owner's word `Create the PR` (accepted against the
  handoff's proposal "say the word and I push and open the PR with `Closes #790`")
  authorizes the push, and the push runs under the documented
  `AGENTIC_WORKFLOW_SKIP_LOCAL_GATE=1` hatch — the reason recorded here, per the
  rule that the hatch never runs silently. Plain `git push -u origin
  fix/790-docs-generate-slug-collision` was tried first and **refused by the
  installed hook** at `crate-suite-bun` (the nine `doc.*` cases of E8); that set
  is byte-identical on a base export of `3de556e7a`, so the push cannot make the
  tree worse than `main` already is. The hatch is not a blanket skip: it still
  runs `push-identity-check` (issue #763 S2), so authorship stays verified, and
  the full gate was already run at the head (`G2`, and `run-root-suite.mjs` exit
  0 with 151 suites). Precedent: `docs/fix/539-push-identity-range/decisions.md`
  D6, unit 783's D1.
- **L2** — 2026-12-03, the intent resolution reported before any action: `proceed`
  — the branch carried no commits, no unit dir and no prior verdict, so the
  request was a fresh cut and not a continue/fix/re-verify. No file was touched
  before the ledgers were frozen.
- **E1** — 2026-12-03, the S2 reproducer against the pre-fix emitter, in scratch
  (`mktemp -d`, removed): the 758/766 pair with a `roadmap_summary:` on 766 leaves
  `758`'s summary cell reading `the FOLLOW-UP unit's line` and appends no `766`
  row (`Roadmap: docs/ROADMAP.md — unchanged`), while `units.md` gives
  `766-flow-loop-semantics` the cell `done · [#767](…/pull/767)` — 758's PR. Then
  the same five shapes at the RED commit `66a934fb2` · `bun test
  scripts/docs-generate.test.mjs` · 31 pass, 5 fail, each failure naming a
  collision arm: `the earlier unit's hand-owned summary cell survives the later
  unit's roadmap_summary`, `the open unit carries its own status`,
  `regenerating appends the row the check named`, `the row is the unit's own by
  NN: …`, `the 710 row takes its own unit's line, never its same-stem sibling's`.
- **E2** — 2026-12-03, `bun test scripts/docs-generate.test.mjs` at `348a6963d` ·
  exit 0 · 36 pass, 0 fail (the 31 pre-existing cases unchanged in name and
  assertion, the 5 new ones green). The justification clauses for the five tests
  this unit authored, one per test:
  - `two folders sharing a bare stem get their own rows` — justifies: two folders
    of one kind that share a stem resolve to two rows (state: a decision unit
    plus its follow-up → two rows, the earlier untouched, the later appended),
    the contract S1/S6 orders and the one a stem-keyed map could never hold.
  - `a follow-up unit never inherits its decision unit's status` — justifies: the
    consolidated index's status cell is a function of the unit's own row (state:
    an open follow-up sharing a stem → its own status, never the sibling's merged
    PR link), the S2 step 4 observation.
  - `the same-stem collision is drift, never a silent fixed point` — justifies:
    the required failure path (state: a table missing the same-stem row →
    `--check` exits 1 naming `docs/ROADMAP.md: stale`), the property that makes
    the corruption detectable at all.
  - `row identity is the NN column, never the slug cell` — justifies: the row's
    identity is its NN (state: a row whose slug cell is stale → it is still that
    unit's row, its hand-owned cells pass through, no duplicate is appended).
  - `two fix folders sharing a topic stem keep their own Notes cells` —
    justifies: the same key holds in the fix table (state: two folders sharing a
    topic → each row keeps its own Notes cell, and the fix table still gains no
    appended row).
- **E3** — 2026-12-03, differential 1 · the base-commit input tree (306 units,
  `git archive 3de556e7a` into `mktemp -d`, node_modules and the schema `dist`
  copied, removed after): base module vs head module on two identical copies →
  `diff` on stdout, on stderr and `diff -r docs` all print nothing; both exited
  0.
- **E4** — 2026-12-03, differential 2 · the head input tree (307 units, 790
  registered), same method: stdout identical, `diff -r docs` identical, both exit
  0, `Files: 0 written · 0 deleted · 3 unchanged` on both sides — the re-keying
  moves no byte of the live projection (PE-004).
- **E5** — 2026-12-03, differential 3 · the read-only invocations the gate runs,
  on the live tree: `docs-generate --check` and `--dry-run`, base module vs head
  module → byte-identical output, exit 0 on both sides for both modes; `git
  status` clean afterwards (the read-only modes wrote nothing).
- **E6** — 2026-12-03, `bun scripts/docs-generate.mjs --check` at the head · exit
  0 · `Files: 3 checked · 0 missing · 0 stale · 0 orphaned` · `Roadmap:
  docs/ROADMAP.md — unchanged` · `verdict: PASS`.
- **E7** — 2026-12-03, the ledger's own readers: `bun test
  scripts/pre-execution-quality.test.mjs` · 2 pass, 1 skip, 0 fail (the
  `planning-ledger-shape` carrier); `agentic-workflow verify
  docs/fix/790-docs-generate-slug-collision/SPEC.md` at `aa8e7c02f` ·
  `VERIFY REFUSAL — 9 violation(s)`, one `obligations-open` per row — the red this
  section's `E`/`G` lines close, recorded before the flip (D3).
- **E8** — 2026-12-03, the base-red proof, run on the base export of `3de556e7a`
  beside the head: `test/doc.query.test.mjs` 19 pass / 3 fail and
  `test/doc.hybrid.test.mjs` 25 pass / 6 fail **on both sides**;
  `packages/pi-agentic-workflow/test/embed-profile-default-on.test.mjs` 21 pass /
  6 fail **on both sides**. Nine crate cases and six pi cases, byte-identical
  red sets — other units' surfaces (`## Known pre-existing issues`).
- **E9** — 2026-12-03, the release intent: `bun scripts/changeset-create.mjs
  --level patch --name 790-docs-generate-slug-collision --pr 790` · created
  `.changeset/790-docs-generate-slug-collision.md` declaring
  `@gtrabanco/agentic-workflow: patch`; `bun scripts/lint-changeset.mjs` · exit 0;
  `bun scripts/version-parity-gate.mjs --content` · `VERDICT: PASS` (it was
  `GATE REJECTION — shipped-content-version` before the changeset existed, which
  is the gate doing its job).
- **E10** — 2026-12-03, `agentic-workflow roadmap fixrow docs/ROADMAP.md
  '{…"issue":"790"…}'` · `Receipt: pass · Before: 75394e6d · After: a2c01c5f`;
  the row landed as the first row of `### Active` and the emitter then re-wrote
  one page (`Files: 1 written · 0 deleted · 2 unchanged`).
- **P1** — 2026-12-03, the unit doc and its two embedded ledgers frozen at cut ·
  `62997a045`.
- **P2** — 2026-12-03, the RED corpus (five cases, 31 pre-existing cases green)
  plus the projection re-emitted for the new unit · `66a934fb2`.
- **P3** — 2026-12-03, the emitter's NN-keyed row identity · `348a6963d`.
- **P5** — 2026-12-03, the `## Fixes` row through the writer and the re-emitted
  projection · `d1524e9a0`; the release intent · `5f4d5fa12`; the base-red set
  recorded and the ledger re-opened · `aa8e7c02f`.
- **P6** — 2026-12-03, the ledger closed against the runs above; the session
  fragment written through `journal write --kind narrative` (the carrier is
  `local`, and `journal aggregate --check` answers `{"ok":true,"checked":11,
  "refusals":[]}` — this unit's own entry plus the journal fragments of the
  units beside it).
- **G1** — 2026-12-03, `bun scripts/local-gate.mjs` HEAD
  5f4d5fa12b512017802d3ca6eca4b6e5ce866481 · FAILED at `crate-suite-bun` (bail;
  17 steps had passed, `docs-generated-projection`, `version-parity-content` and
  `root-suite` among them).
- **G2** — 2026-12-03, `bun scripts/local-gate.mjs --no-bail` HEAD
  5f4d5fa12b512017802d3ca6eca4b6e5ce866481 · 22 steps · exactly one red:
  `crate-suite-bun` (the nine `doc.*` cases of E8); `root-suite` exit 0 in 169s,
  `version-parity-content` exit 0, `dependency-pin-gate`, `dependency-advisories`,
  `secret-scan`, `tmp-gc`, `worktree-guard`, `rigidity-review`,
  `journal-carrier-check`, `log-immutability`, `identity-resolved`,
  `machine-ledger-commit`, `temp-hygiene`, `workspace-install`, `schema-build`,
  `skill-context-budgets` — all exit 0. The four dependents bail skipped were run
  individually: `crate-suite-node` exit 1 with the same nine `doc.*` cases,
  `schema-node-compat` exit 0 (969 pass / 0 fail), `pi-node-compat` exit 1 with
  the six `embed-profile-default-on` cases of E8, `pi-compat-guard` exit 0 (both
  peer legs `tsc --noEmit` clean).
- **D5** — 2026-12-03, correction batch against the `EXTERNAL VERIFY` receipt
  (`external-verify.md`, verdict `NEEDS-DECISION`), one batch per the owner's
  "triage and fix those that deserve to fix": B1's two sibling citations and this
  doc's Retirements sweep claim corrected to the actual `rg` match set, A1's
  cut-sweep claims reworded to what the commands actually name, A3's P6 validator
  amended to the `--no-bail` shape that ran (G1/G2 — the full gate never exited 0
  over the base-red set), A4's dropped irregular-row pass-through qualifier
  restored in the sync comment, and E8's pi split superseded by E11's errata. A5
  and A6 stand dispositioned in `## Known pre-existing issues` — pre-existing at
  base and outside this unit's boundary (its Non-goals), not repaired here. No
  behaviour changed; O1–O9 stand on their re-run validators (E12).
- **E11** — 2026-12-03, errata to E8: the pi split did not re-run as recorded — at
  the same SHAs both runtimes answer `embed-profile-default-on.test.mjs` 22 pass /
  5 fail and `embed-profile-e2e.test.mjs` 2 pass / 1 fail, with byte-identical
  failing names on the base export and on the head; the six-case total and the
  base-identical red set hold. Observed by the external verify of 2026-12-03 (A2).
- **E12** — 2026-12-03, the correction batch's foreground recheck (D5, limited to
  the blocker and the touched rows): `bun test scripts/docs-generate.test.mjs` ·
  exit 0 · 36 pass / 0 fail; `bun scripts/docs-generate.mjs --check` · exit 0 ·
  `Files: 3 checked · 0 missing · 0 stale · 0 orphaned` · `verdict: PASS`;
  `bun scripts/docs-generate.mjs --dry-run` · exit 0 · `Roadmap: docs/ROADMAP.md —
  in sync` · `verdict: PASS`, `git status` free of writes; `bun test
  scripts/pre-execution-quality.test.mjs` · exit 0 · 2 pass / 1 skip; `bun
  scripts/check-skill-context.mjs --documents` · exit 0 · `PASS context documents:
  8 budgeted documents`; the B1 reproducer `rg -n 'statusBySlug' packages scripts
  skills docs` · matches only this unit's own two carriers — no code surface, no
  sibling doc; O6's differential re-run · base module vs head module on identical
  copies of the post-batch tree · stdout, stderr and `diff -r docs` all empty,
  both exit 0.
- **D6** — 2026-12-03, the correction-batch push: plain `git push` was refused by
  the installed pre-push hook at `crate-suite-bun` (the offline gate over
  `5f0f2f3..HEAD`: `local-gate: FAILED at crate-suite-bun`, push aborted). That
  red is the base-identical nine `doc.*` cases of E8/E12 — re-proved on this very
  head by the batch's own `--no-bail` gate run (exactly one red, failing names
  byte-identical at the base export of `3de556e7a`), so the push cannot make the
  tree worse than `main` already is. Under the owner's push order the push runs
  with the documented `AGENTIC_WORKFLOW_SKIP_LOCAL_GATE=1` hatch, the reason
  recorded here per the rule that the hatch never runs silently (precedent D4);
  the hatch still runs `push-identity-check`, so authorship stays verified.

## Next

PR [#792](https://github.com/gtrabanco/agentic-workflow/pull/792) is open against
`main` with `Closes #790`; the owner's external verdict is the remaining gate.
Nothing on this branch is pending.

## References

- Issue [#790](https://github.com/gtrabanco/agentic-workflow/issues/790)
- PR [#792](https://github.com/gtrabanco/agentic-workflow/pull/792) — `Closes #790`
- Siblings: fix [#507](https://github.com/gtrabanco/agentic-workflow/issues/507)
  (the roadmap sync's contract — passed-through hand cells),
  [#396](https://github.com/gtrabanco/agentic-workflow/issues/396)
  (the projection), [#498](https://github.com/gtrabanco/agentic-workflow/issues/498)
  (the writer driver whose NN key `rowUpsert` already uses),
  [#319](https://github.com/gtrabanco/agentic-workflow/issues/319)
  (the consolidated index)

## Branch

`fix/790-docs-generate-slug-collision`

## Depends on

none — the issue declares no blocker.

## Regression scope

| Scenario | Verifies |
|---|---|
| A feature folder the table never listed still gains exactly one derived row | `bun test scripts/docs-generate.test.mjs` |
| A hand row whose summary carries unescaped pipes is still seen and never duplicated | same suite |
| A fix-kind `roadmap_summary:` still reaches its Notes cell, and fix rows are still never appended | same suite |
| `--check` still names missing, stale and orphaned pages and exits 1, and a clean tree exits 0 | same suite |
| The live tree's projection still matches its sources | `bun scripts/docs-generate.mjs --check` |
| The re-keying moves no live byte | the P4 differential (`O6`) |
