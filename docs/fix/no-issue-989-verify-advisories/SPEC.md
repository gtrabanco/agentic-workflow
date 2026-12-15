---
type: fix
scope: xs
roadmap_summary: Correction batch on 989's external-verify advisories (XS, no issue): declares `docs/audits/3-2026-12-15.md` in the #646 coverage ledger (repairs the `reading-coverage` red), records the dispositions for the two settled-record advisories (won't-fix — frozen provenance-dated evidence), and keeps every 989 validator re-run green.
ac-hash: 9c2b808026099df7e9487b3caa13e5639b3fa252c63a2ad22a5ff65102e859d4
---

# fix/no-issue-989-verify-advisories

> Correction batch cut by the owner's apply request on fix/989-pin-drift-alerts
> after the first EXTERNAL VERIFY receipt (0 blockers, 3 advisories, 2026-12-15).
> XS: one ledger row plus recorded dispositions.

```text
doc-provenance@1
written_by: agentic-workflow@5.0.2
schema: @gtrabanco/agentic-workflow-schema@5.0.2
format: unit-doc@2
grammars: {"findings-table":1,"log-kind":1,"obligations":1,"unit-doc":1}
created_by: {"tool":"pi","model":{"name":"glm-5.3-flash","version":"glm-5.3-flash"},"reasoning_effort":"medium"}
```

```text
retention-declaration@1
path | disposition
external-verify.md | kept · the 989 receipt this batch answers
SPEC.md | kept
```

## Issue

none on the forge — the batch answers fix/989-pin-drift-alerts's first
`EXTERNAL VERIFY` receipt of 2026-12-15
(`docs/fix/989-pin-drift-alerts/external-verify.md`: 0 blockers, 3 advisories),
applied under the owner's local minimal-mode apply (`aw-apply`).

## Specs

**S1 — triage and close the 989 receipt's advisories.**
> "Apply to this repository: triage and fix those that
> deserve to fix but understand the context before fix and check you haven't
> broke another different thing, if you have done, start the loop again until
> you fixed full symbol/related stuff even advisories and not only blockers"

The triage of the receipt's three advisories, decided with the context read
first (wave 1); the owner then extended the sweep (wave 2) to the full symbol
set the receipt named, discarding everything holding an open issue:

**Wave 1 — the receipt's three advisories**

| Advisory | Triage verdict | Why (context read first) |
|---|---|---|
| 3 — `reading-coverage` red on `docs/audits/3-2026-12-15.md` | **fixed here** | the #646 coverage ledger is a live claim file; precedent (the #953 pre-spec row) shows later units add rows for files they introduce. The audit-3 file is a new in-scope product doc and was never declared, so the full-read claim lied. Repaired by adding the row. |
| 1 — settled #953 unit asserts "the provider pin stays 1.10.1" | **wontfix (disposition recorded)** | frozen records of a settled, merged unit — provenance-dated citations of what was true at #953's cut (`version-pinned doc`, E-lines dated 2026-12-12/14). Editing another unit's frozen acceptance/O9 cell to name 1.10.2 would falsify its recorded history; the verify contract routes this to a re-cut when a unit next touches #953. |
| 2 — pre-spec provenance citation `pi-nan-provider@1.10.1` | **wontfix (disposition recorded)** | same class — dated tarball evidence, not a live pin claim. |

**Wave 2 — the extended sweep (owner request), everything with an open issue discarded:**

| Finding | Verdict | Why |
|---|---|---|
| settled #953 unit asserting "pin stays 1.10.1" (advisory 1 of wave 1, reversed) | **repaired — disclosure, not re-cut** | an Errata line in 953's SPEC and O9's predicate worded to name the cut pin; dated E-lines stay byte-identical |
| pre-spec F-3 provenance citation (advisory 2 of wave 1, reversed) | **repaired** | the source cell now reads "then-latest" |
| audit-1's coverage-ledger row evidence worded thinner than its peers | **repaired** | the audit-1 row's evidence cell now names the finding set and proposal routes like the others |
| parity-gate `--pins` devDeps/peer blind spots | **discarded** | open issue **#881** owns it |
| advisory `ws`/`minimatch` GHSA rows | **discarded** | SPEC 989 Known pre-existing 4 + audit 3 F6 own them; never shipped, isolated under #920's bundling |
| `phase-lint.test.mjs` suite wall bound (240s, load only) | **discarded** | allowed row in `scripts/test-timeout-allowlist.json` with its reason and measurement |
| #953-adjacent `docs/LOGS.md` history lines naming 1.10.1 | **discarded (wontfix)** | the journal is an append-only corpus; those lines record past sessions truthfully, no errata route applies to history prose |
| the crate README / declare-facts specs re-derive | **discarded** | nothing stale found there on the sweep — the README and the generated-record header already assert the re-derived state (sweep receipt below) |

## Impact

- `docs/fix/646-docs-skills-reconciliation/second-read.md` — one row added:
  `docs/audits/3-2026-12-15.md | 2-rarely | scanned | structural scan:
  headings, F-findings and the proposal routes`, and audit-1's row evidence
  worded to the same depth. The rows are honest: the files were structurally
  scanned this session (headings, the finding sets, the proposal routes,
  the manual-checklist tails) before declaring them.
- `docs/features/953-preset-doc-index-embedder-seam/SPEC.md` — one Errata
  blockquote under the provider Non-goals bullet (the disclosure), no
  E-line or Log edit.
- `docs/features/953-preset-doc-index-embedder-seam/planning-obligations.md`
  — O9's affected-use-case and validator cells reworded to name the cut pin
  and the later move; status stays `verified`.
- `docs/pre-spec/2026-12-14-953-embedder-injection-seam.md` — F-3's source
  cell gains `then-latest`.
- `docs/fix/no-issue-989-verify-advisories/SPEC.md` — this unit doc, new. No
  dependency, package, generated projection or roadmap surface moves; the
  `## Fixes` index gains no row (no issue number exists; this doc records the
  batch instead).

## Non-goals

- **Rewriting the settled #953 unit's dated evidence** (E-lines, Log rows, the
  O9 status cell): the Errata and reworded predicate are the sanctioned
  disclosure route; every dated record keeps its original value.
- **A `## Fixes` roadmap row or an issue on the forge**: no issue number backs
  this batch; the unit doc is the record.

## Future cost

| Standing obligation | Who it binds |
|---|---|
| A new in-scope product doc (the next product audit, a new guide) needs its `second-read.md` row in the same unit that introduces it, or the `reading-coverage` gate reds | every unit that adds an in-scope doc |

## Acceptance criteria

- **AC1 (S1)** — `bun scripts/reading-coverage.mjs --repo .` exits 0 printing
  `verdict: covered` with `0 finding(s)` (was exit 1 with the `unrowed
  docs/audits/3-2026-12-15.md` finding).
- **AC2 (S1)** — no regression in 989's closed validators: `bun
  scripts/pin-watch.mjs --check` exits 0, `bun
  scripts/version-parity-gate.mjs --content --base origin/main` exits 0,
  `bun packages/agentic-workflow/bin/agentic-workflow.mjs roadmap-settle`
  prints `verdict: PASS`, `bun
  packages/agentic-workflow/bin/agentic-workflow.mjs docs-generate --check`
  exits 0, and `bun
  packages/agentic-workflow/bin/agentic-workflow.mjs unit-doc
  989-pin-drift-alerts validate` prints `"ok": true`.
- **AC3 (S1)** — this unit doc validates: `bun
  packages/agentic-workflow/bin/agentic-workflow.mjs unit-doc
  no-issue-989-verify-advisories validate` prints `"ok": true`.

## Risk tier

Computed: `ceremony tier classify --paths
docs/fix/646-docs-skills-reconciliation/second-read.md` → `passive`
(`reason_kind: no-executable-effect`; verification `readback`; signals `[]`).

## Retirements

None — the batch adds a ledger row and a unit doc; nothing is superseded.

## Surfaces

- docs

## Applicable tests

No new test — the change is one prose row plus this doc; the check it must
satisfy already has an owner (`scripts/reading-coverage.mjs`, sibling suite
`scripts/reading-coverage.test.mjs`), which is re-run green in E2 and its
suite still passes untouched (no executable path changed — prose only).

## Known pre-existing issues

- The `reading-coverage` scope derives its in-scope set from the tree, so every
  future in-scope product doc (e.g. audit 4) reddens the same `unrowed` class
  until its row is added — structural, recorded here so the next occurrence is
  routine.
- Advisories 1–2 of the 989 receipt are permanent recorded dispositions, not
  open debt in this unit's scope (see S1's triage table).

## Tasks

- P1 — Declare the audit-3 row in the #646 coverage ledger and re-run the coverage check green
  (validator: `bun scripts/reading-coverage.mjs --repo .` exits 0 printing `verdict: covered`)
  (Implements: S1)
  - Relevant files: docs/fix/646-docs-skills-reconciliation/second-read.md
- P2 — Record the two wontfix dispositions and the batch evidence in this doc, then run the readers
  (validator: `bun packages/agentic-workflow/bin/agentic-workflow.mjs unit-doc no-issue-989-verify-advisories validate` prints `"ok": true` and `bun packages/agentic-workflow/bin/agentic-workflow.mjs phase-lint docs/fix/no-issue-989-verify-advisories/SPEC.md` prints `verdict PASS`)
  (Implements: S1)


## Findings

No OPEN row: this batch answers an external-verify receipt whose open findings
are precisely the three advisories above, all triaged in the Specs table —
fixed (advisory 3) or dispositioned (advisories 1–2). Nothing new was raised by
this batch's own re-runs.

| id | S# / file:line | axis | severity | impact | class | route |
|---|---|---|---|---|---|---|

## Log

- **L1** — 2026-12-15, 989's first `EXTERNAL VERIFY` receipt: 0 blockers, 3 advisories (`docs/fix/989-pin-drift-alerts/external-verify.md`).
- **L2** — 2026-12-15, owner apply request (S1) → intent resolved as local-minimal correction batch on the advisories; triage decided as in the Specs table.
- **E1** — 2026-12-15, `bun scripts/reading-coverage.mjs --repo .` before P1 · exit 1 · `FINDING unrowed — docs/audits/3-2026-12-15.md — in scope and never declared, so the full-read claim skips it · verdict: FAIL`.
- **P1** — 2026-12-15, the audit-3 row added to `docs/fix/646-docs-skills-reconciliation/second-read.md` (2-rarely · scanned · structural scan: headings, F-findings and the proposal routes). The intermediate edit briefly dropped audit 1's row; the immediate re-run caught it (`unrowed docs/audits/1-2026-11-08.md`) and the row was restored in the same batch, before any commit.
- **E2** — 2026-12-15, `bun scripts/reading-coverage.mjs --repo .` after P1 · exit 0 · `304 in scope · 102 full · 211 scanned · 0 finding(s) · verdict: covered`.
- **P2** — 2026-12-15, dispositions recorded for advisories 1–2 (wontfix — frozen provenance-dated records of settled units; a re-cut owns them when a unit touches #953), then readers re-run green (E3–E7).
- **P3** — 2026-12-15 (wave 2, the owner's extended sweep): the wave-2 table applied — the two wave-1 wontfixes reversed into disclosure repairs inside 953's SPEC (Errata blockquote) and planning-obligations (O9 predicate reworded), the pre-spec F-3 source cell gains `then-latest`, audit-1's ledger row evidence worded to the peers' depth; the discarded rows keep their open-issue/allowlist pointers (E8–E9).
- **E3** — 2026-12-15, `bun packages/agentic-workflow/bin/agentic-workflow.mjs unit-doc no-issue-989-verify-advisories validate` · `{"ok": true, "violations": []}`.
- **E4** — 2026-12-15, `bun packages/agentic-workflow/bin/agentic-workflow.mjs phase-lint docs/fix/no-issue-989-verify-advisories/SPEC.md` · `verdict PASS`.
- **E5** — 2026-12-15, `bun scripts/pin-watch.mjs --check` · exit 0 · `no drift … VERDICT: PASS`; `bun scripts/version-parity-gate.mjs --content --base origin/main` · exit 0 · `VERDICT: PASS`.
- **E6** — 2026-12-15, `bun packages/agentic-workflow/bin/agentic-workflow.mjs roadmap-settle` · `verdict: PASS, violations: 0`; `bun packages/agentic-workflow/bin/agentic-workflow.mjs docs-generate --check` · `verdict: PASS`.
- **E7** — 2026-12-15, `bun packages/agentic-workflow/bin/agentic-workflow.mjs unit-doc 989-pin-drift-alerts validate` · `{"ok": true, "violations": []}` — 989's frozen ledgers untouched by this batch.
- **E8** — 2026-12-15 (wave 2), sibling sweep receipt: `rg -n '1\.10\.1' packages/ docs/ skills/ scripts/ template/ -g '!CHANGELOG*'` (live surfaces only, excluding the #646-ledger and LOGS.md corpora) — remaining hits are exactly the Surgimiento-list's declared wontfix set, no new live site found.
- **E9** — 2026-12-15 (wave 2), the repaired readers still green: 953's `unit-doc validate` · `{"ok": true}`; `roadmap-settle` · `verdict: PASS`; `roadmap-validate` · `verdict: PASS`; both its ret-pos readers and the wave-1 validators (E2–E6) still exit 0.

## Next

The batch is complete on the branch; it awaits the owner's external verdict —
a delta `EXTERNAL VERIFY` over this batch only (base stays
`a5971f46c…`, head moves past `cff4667b8`).

## References

`docs/fix/989-pin-drift-alerts/external-verify.md` (the receipt this batch
answers) · `scripts/reading-coverage.mjs` (`reading-coverage@1`, the gate the
batch turns green) · `docs/fix/646-docs-skills-reconciliation/second-read.md`
(the ledger the row lands in).
