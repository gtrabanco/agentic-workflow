---
type: feature
scope: small
roadmap_summary: gh-pr-edit-doctor-check — the doctor's `gh` check evaluates a version floor (2.73.0, the first release where `gh pr edit` no longer dies on the Projects-classic `projectCards` GraphQL field) so a host carrying a broken gh is named before a session rediscovers it live; the REST PATCH fallback stays the documented repair (forge.md friction 1).
---

# 905b — gh-pr-edit-doctor-check (annexed to unit 905)

> Owner dispensation (D1 below): the NN=issue convention is dispensed for this
> unit — it rides 905's branch and PR as `905b` because the owner chose
> local-minimal inline over filing a new issue (consent this turn, 2026-12-12).

```text
doc-provenance@1
written_by: agentic-workflow@5.0.1
schema: @gtrabanco/agentic-workflow-schema@5.0.1
format: unit-doc@2
grammars: {"findings-table":1,"log-kind":1,"obligations":1,"unit-doc":1}
created_by: {"tool":"pi-coding-agent","model":{"name":"glm-5.3-flash","version":"glm-5.3-flash"},"reasoning_effort":"high"}
```

## Specs

**S1 — the gh-pr-edit floor check in the doctor.**
> "How do we apply the gh check fix to the doctor (floor 2.73.0 detects the broken `gh pr edit`)?" (owner, translated from Spanish) — answered: selected local-minimal

The doctor's existing `gh` check captures the CLI's version (`checks.mjs:214`)
but never evaluates it. Add the floor evaluation: `GH_PR_EDIT_FLOOR = "2.73.0"`
via `versionAtLeast` (the Node check's own pattern, `checks.mjs:131`) → status
`mismatch` naming the symptom and the REST repair, `instruction` naming the
upgrade. No new vocabulary (DOCTOR_CHECK_STATUSES already carries `mismatch`);
no schema change. Observable criteria, each with its check: (a) a new case in
`packages/agentic-workflow/test/doctor.checks.test.mjs` answers `mismatch` for
gh 2.46.0 (the Debian trixie build) with an advisory naming `gh pr edit` and
the REST fallback, and `ok` for 2.73.0 — observed failing before the check
changes, the case landing in its own commit; (b) the healthy fixture
(`healthyOps()` gh 2.46.0) is re-pinned to 2.73.0 and every existing doctor
case stays green (the re-pin is the new floor, never a relaxed assertion);
(c) the live doctor answers `ok` on this host (gh 2.107.0) for the `gh` row;
(d) the full gate is green at the head.

**S2 — the host upgrade, owner-side.**
> "I already updated it myself" (owner, translated from Spanish)

This host no longer reproduces the defect (gh 2.107.0 verified on PATH, `gh pr
edit` green); the check serves every other host a clone runs on. Criteria:
the docs record the measured boundary so the next host is diagnosed without a
live rediscovery — `docs/workflow/SETUP.md`'s toolchain section names the
2.73.0 floor and the REST PATCH fallback, and
`skills/self-documenting-cli/references/forge.md` friction 1 records the
measured boundary and the exact failing field (read-back:
`rg -n "2\.73\.0" docs/workflow/SETUP.md skills/self-documenting-cli/references/forge.md` exits 0 with ≥2 matching lines).

**S4 — the annex-unit convention (the owner's scope decision when the ride-905 collision surfaced).**
> "selected fix-emitter"

The docs-generate emitter derives a unit's NN from the leading digit run of the
directory id (`nnOf`), so an annex dir `905b-…` collapses onto row 905 and any
regeneration silently rewrites row 905's summary with 905b's (observed live and
reverted). `roadmap-settle` misreads the same dir the same way (`slug-mismatch`
against the parent's row). Define the **annex-unit convention** in both readers:
an id matching `^(\d+)[a-z]+-(.+)$` carries the parent's NN with its own slug;
the emitter syncs a row only when exactly one unit holds the NN (an ambiguous NN
is disclosed on stderr and left verbatim, and annex units never derive a
missing row); `roadmap-settle` exempts annex dirs from the doc↔row comparison
(their receipts ride the parent's PR; the unit-doc schema and phase-lint still
validate them). Criteria: (a) RED cases in both suites observed failing first —
`docs-generate` rewriting row 905's summary in the presence of an annex dir,
and settle's `slug-mismatch` on the annex dir; (b) GREEN: the emitter leaves
row 905 verbatim with both units present, appends no 905b row, and settle
reports no violation for the annex dir while row 905 still binds unit 905; (c)
the emitter discloses the ambiguity (stderr, exit unchanged).

## Impact

- The `gh` row of every `runner doctor` run names a broken-for-`pr edit` gh
  (status `mismatch`, the upgrade instruction) instead of answering `ok` while
  the forge-edit half of the workflow dies on the Projects-classic field.
- The measured boundary (2.72.0 broken → 2.73.0 fixed) and the REST fallback
  are recorded where the next session looks (SETUP.md, forge.md).
- No shipped skill, package manifest or peer floor changes.

## Surfaces

- packages/agentic-workflow (doctor check)
- docs/workflow (SETUP.md)
- skills/self-documenting-cli (forge.md)

## Non-goals

- No new doctor check id, no vocabulary or schema change (the `mismatch`
  status exists; this is one evaluate branch in the existing `gh` check).
- No host toolchain mutation from this repo (the owner upgraded this host
  out-of-band; the repo cannot pin an operator's gh).
- No change to the REST-fallback doctrine — forge.md friction 1 stays the
  repair when the floor cannot be met.

## Risk tier

- **Mode** — local-minimal via `aw-local-apply` (owner ordered inline this turn)
- **Computed** — `standard` / `executable-content` (ceremony tier classify over `packages/agentic-workflow/src/doctor/checks.mjs` + the two docs, 2026-12-12)
- **Named high-risk item** — `none — not a high-tier unit`

## Future cost

- Every future gh-adjacent friction lands in forge.md's recorded list; the
  floor constant moves only when a new gh defect gives the check a new job.

## Applicable tests

- `packages/agentic-workflow/test/doctor.checks.test.mjs` — the floor case (new) plus every existing case (the fixture re-pin must regress nothing).

## Known pre-existing issues

- Debian trixie ships gh 2.46.0-3, inside the broken range (< 2.73.0); a fresh
  clone on such a host will answer `mismatch` on the `gh` row until the
  operator upgrades — that is the check doing its job, not a defect.
- `gh issue create/comment` run over REST and never failed; only the
  `pull`-family edits carried the GraphQL `projectCards` lookup.

## Tasks

- P1 — RED: the floor case lands in its own commit, observed failing on the missing floor evaluation (validator:
  `bun test packages/agentic-workflow/test/doctor.checks.test.mjs` answers `fail` on the new case and `pass` on the rest)
  (Implements: S1)
  - Relevant files: packages/agentic-workflow/test/doctor.checks.test.mjs
- P2 — GREEN: the `gh` check evaluates `GH_PR_EDIT_FLOOR` via `versionAtLeast` → `mismatch` (advisory + instruction), the healthy fixture re-pinned to 2.73.0 (validator:
  `bun test packages/agentic-workflow/test/doctor.checks.test.mjs` exits 0)
  (Implements: S1, S2)
  - Relevant files: packages/agentic-workflow/src/doctor/checks.mjs, packages/agentic-workflow/test/doctor.checks.test.mjs
- P3 — docs: SETUP.md's toolchain section + forge.md friction 1 carry the measured floor and the REST fallback (validator:
  `rg -n "2\.73\.0" docs/workflow/SETUP.md skills/self-documenting-cli/references/forge.md` exits 0 with ≥2 matching lines)
  (Implements: S1, S2)
  - Relevant files: docs/workflow/SETUP.md, skills/self-documenting-cli/references/forge.md
- P5 — RED then GREEN, the annex-unit convention: the two suites' new cases land red-first (one commit), then the emitter's ambiguity rule + settle's annex exemption (validator:
  `bun test packages/agentic-workflow/test/docs-generate.test.mjs` exits 0 and `bun test scripts/roadmap-settle.test.mjs` exits 0)
  (Implements: S4)
  - Relevant files: packages/agentic-workflow/src/docs-generate/index.mjs, packages/agentic-workflow/src/roadmap-settle/index.mjs, packages/agentic-workflow/test/docs-generate.test.mjs, scripts/roadmap-settle.test.mjs
- P6 — the full gate at the head (validator:
  `bun scripts/local-gate.mjs --jobs 4` exits 0 with `local-gate: PASS`)
  (Implements: S1, S4)
  - Relevant files: packages/agentic-workflow/src/doctor/checks.mjs, packages/agentic-workflow/src/docs-generate/index.mjs

### Obligations

| obligation-id | authority-source | affected-use-case-or-invariant | phase | task | implementation-owner | validator | required-evidence | status |
|---|---|---|---|---|---|---|---|---|
| OB1 | S1 (a) | the floor answer is pinned: 2.46.0 → `mismatch`, 2.73.0 → `ok` | P1 | P1 | session | `bun test packages/agentic-workflow/test/doctor.checks.test.mjs` exits 0 with the new case green | §Log E-line | verified |
| OB2 | S1 (b) | no existing doctor case regressed by the floor re-pin | P2 | P2 | session | `bun test packages/agentic-workflow/test/doctor.checks.test.mjs` exits 0 | §Log E-line | verified |
| OB3 | S1 (c) | the live host answers `ok` on the `gh` row | P2 | P2 | session | the doctor CLI prints the `gh` row `ok` on this host | §Log E-line | verified |
| OB4 | S2 | the docs carry the measured floor and the fallback | P3 | P3 | session | `rg -n "2\.73\.0" docs/workflow/SETUP.md skills/self-documenting-cli/references/forge.md` exits 0 with ≥2 matching lines | §Log E-line | verified |
| OB5 | S1 (d) | the full gate is green at the head | P6 | P6 | session | `bun scripts/local-gate.mjs --jobs 4` exits 0 with `local-gate: PASS` | §Log G-line | verified |
| OB6 | S4 (a,b) | the emitter leaves an ambiguous NN's row verbatim and derives no annex row; settle exempts the annex dir | P5 | P5 | session | `bun test packages/agentic-workflow/test/docs-generate.test.mjs` exits 0 · `bun test scripts/roadmap-settle.test.mjs` exits 0 · `runner roadmap-settle` reports no `905b` violation | §Log E-line | verified |
| OB7 | S4 (c) | the emitter discloses an ambiguous NN on stderr without failing | P5 | P5 | session | the docs-generate run prints the disclosure line for `905` (read-back in §Log) | §Log E-line | verified |

### Planning evidence

| id | claim | evidence | freshness | source |
|---|---|---|---|---|
| PE-001 | `gh pr edit` dies before applying any edit on gh 2.46.0 (Debian trixie, `2.46.0-3`): the GraphQL field `repository.pullRequest.projectCards` answers the Projects-classic deprecation error for `--title`, `--body` and `--add-label` alike | reproduced 2026-12-12 against PR #939 (three subcommand forms, identical error) | 2026-12-12 | local run |
| PE-002 | the empirical boundary is 2.72.0 (broken) → **2.73.0 (fixed)**: bisected over official release binaries in scratch — 2.69/2.70/2.71/2.72 fail, 2.73.0 succeeds; corroborated by 2.73.0's own changelog ("Feature detect v1 projects on pr view / pr create", cli/cli #10821, #10909, #10911, #10915). 2.107.0 verified green | scratch bisect 2026-12-12, binaries deleted after; no host toolchain was touched by the bisect | 2026-12-12 | local run |
| PE-003 | the REST PATCH fallback works on every gh: `gh api repos/.../pulls/N -X PATCH` (and `gh issue create/comment`, which run REST and never failed) | the repo's own record: `skills/self-documenting-cli/references/forge.md` friction 1 + three LOGS.md entries | 2026-12-12 | tree + forge |
| PE-004 | the doctor check `gh` already probes `version` but never evaluates it — the gap this unit closes is one evaluate branch, not a new check | `packages/agentic-workflow/src/doctor/checks.mjs:214` (probe) vs `:215-232` (evaluate reads only path+auth) | 2026-12-12 | tree read |
| PE-005 | the fixture `healthyOps()` pins gh 2.46.0 as the healthy case (`doctor.checks.test.mjs:77`) — the floor re-pin moves it to 2.73.0 with every assertion kept | tree read 2026-12-12 | 2026-12-12 | tree read |

## Findings

| id | target | axis | severity | suggested_tier | class | route | status |
|---|---|---|---|---|---|---|---|

## Log

Append-only. One line per event, kind from `log-kind@1`.

- **D1** — 2026-12-12, owner consent chain: route = local-minimal inline ("selected local-minimal", this turn's ask); ledger home = `docs/features/905b-gh-pr-edit-doctor-check/` ("selected ride-905"), dispensing the NN=issue convention — the dispensation is this decision, dated and owner-granted. Host gh upgraded by the owner out-of-band ("I already updated it myself", translated from Spanish).
- **D2** — 2026-12-12, owner scope decision ("selected fix-emitter"): the emitter collision is repaired inside this unit — the annex-unit convention lands in both `docs-generate` and `roadmap-settle` (S4), keeping the ride-905 ledger home the owner chose in D1; the scope grew from one evaluate branch to two readers, tier stays `standard`.

- E1 — 2026-12-12 · P1 · OB1 · red-first: `00f4f8ae9` adds the 2.46.0→mismatch / 2.73.0→ok cases, observed 1 fail / 26 pass before any implementation (`E`, red commit)
- E2 — 2026-12-12 · P2 · OB1/OB2/OB3 · green: `a6590c398` implements `GH_PR_EDIT_FLOOR = "2.73.0"` in the gh check's evaluate; `bun test packages/agentic-workflow/test/doctor.checks.test.mjs` 27 pass / 0 fail; the working-tree bin's `doctor --check gh` answers `ok` for gh 2.107.0 (`E`)
- E3 — 2026-12-12 · P3 · OB4 · docs: `5e05f5b46` + `03fc01023` land the SETUP.md gh row (floor + pointer to forge.md friction 1) and the friction-1 measured boundary; `rg -n "2\.73\.0" docs/workflow/SETUP.md skills/self-documenting-cli/references/forge.md` exits 0 with 3 matching lines; `forge-read-drift` 9 pass / 0 fail after the row was reworded to cite the owner instead of restating the transport (`E`)
- E4 — 2026-12-12 · P5 · OB6/OB7 · red-then-green, the annex convention: emitter red `742f0c05f` (2 fail / 43 pass: row 905 rewritten, annex row derived), green `c0a1db29a` (45 pass / 0 fail); settle red `4b16a6ffd` (4 fail incl. the counting and live-tree cases recovering unedited later), green `9ca272ffe` (14 pass / 0 fail); live `docs-generate` leaves `docs/ROADMAP.md` unchanged, discloses `NN 905 is ambiguous` on stderr, and `roadmap-settle` reports 0 violations with the annex row on the units page (`E`)
- E5 — 2026-12-12 · P6 · OB5 · `bun scripts/local-gate.mjs --jobs 4` exits 0 — `local-gate: PASS — 22 step(s) in 531s` at head `03fc01023` (`E`)
- G1 — 2026-12-12 · local-gate PASS · prior head `369fd7bc2` (origin tip; this unit's work sits on top) · 22 steps (`G`)
- E6 — 2026-12-12, correction batch (owner's aw-local-apply order folding the verify receipt's two advisories): the obligations ledger OB1–OB7 flipped `planned` → `verified` with every validator re-run in the foreground at head `d6fdd79d0`+1 — doctor.checks 27 pass / 0 fail; live `doctor --check gh` → ok (2.107.0); `rg -n "2\.73\.0" SETUP.md forge.md` → 3 lines; docs-generate 36 pass / 0 fail; settle 14 pass / 0 fail + live `roadmap-settle` 0 violations with no `905b` line; `docs-generate` discloses `NN 905 is ambiguous` on stderr and writes nothing (0 written · 3 unchanged); §Next reworded from the stale "Implement P1→P4" (P4 was never declared) to the delivered state (`E`)

## Next

Delivered on this branch — P1→P6 with the ledgers closed (E1–E5, G1); the diff rides PR #939 beside 905's for the owner's external-verifier verdict.

## References

- The measured diagnosis: `packages/agentic-workflow/src/doctor/checks.mjs:214` (probe) and `skills/self-documenting-cli/references/forge.md` §friction 1 (the recorded fallback).
- Sibling unit: [905](../905-pi-host-delta-skill/SPEC.md) — this unit rides its branch and PR.
