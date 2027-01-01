---
type: fix
scope: standard
ac-hash: 0ea6524358a20828111f0edc733ce40668b993886a12e8064fcb08dc24adae6c
---

# fix/1187-unit-doc-setsection-fail-open

> `unit-doc`'s editing writers are fail-open: they land the write before the
> validation verdict is computed and the CLI then exits 0 on a `fail` receipt;
> and `setSection`'s byte-offset splice corrupts sibling sections when a
> neighbouring line carries no trailing newline. This unit closes both faces
> in the writer and the wiring, per the issue's root cause, with the narrow
> scope the owner confirmed (D1 in the unit folder's `decisions.md`).

<!-- The fenced block below is the document provenance stamp. Its optional line
     after `grammars:` is the thinking-provenance placeholder: the lane replaces
     it with the host's own stamp when the unit doc is drafted (omit any key the
     host did not report — an absent key degrades like an unset frontmatter
     key). The field set and its shape are owned by
     `packages/agentic-workflow-schema/src/doc-provenance.ts` (`doc-provenance@1`);
     cite that owner, never restate the shape here. -->

```text
doc-provenance@1
written_by: agentic-workflow@5.0.3
schema: @gtrabanco/agentic-workflow-schema@5.0.3
format: unit-doc@2
grammars: {"findings-table":1,"log-kind":1,"obligations":1,"unit-doc":1}
created_by: {"tool":"pi","model":{"name":"z.ai/glm-5.3-flash","version":"unlimited:z.ai/glm-5.3-flash"},"reasoning_effort":"maximum"}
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
adjudications.md | kept
```

## Issue

`#1187` — tracked issue in the project's forge (`bug`, label `bug`, opened by
the owner 2026-12-31 against
`@gtrabanco/agentic-workflow@5.1.0-canary.20261230.1`; reproduced this session
on 5.0.3 working-copy sources — same class, same two faces, E1/E2/E4). The PR
must close it via `Closes #1187` in the body.

## Specs

Requirements, each numbered `S#` and quoting the requester's own words verbatim
between the quote markers. Cut one requirement per distinct ask, in the order
the issue states them.

**S1 — validate before the write, refuse a body the shape rejects.**
> "`setSection` validates **before** the write and refuses (throw or receipt
> `ok:false` with a nonzero exit — the CLI wires exit by the verdict) when the
> resulting document breaks the unit-doc shape; never persists a body its own
> validator rejects."

**S2 — line-anchored splice windows (physical `## ` heading lines).**
> "The splice windows are computed from line-anchored indexes (physical `## `
> heading lines), never raw byte offsets that can land mid-line when a previous
> line lacks its trailing newline."

**S8 — wired exits: a fail receipt is never green.**
> "The degraded exit contract holds for every editing writer: a returned
> `ok:false` receipt refuses (exit nonzero), or the write refuses up front. No
> editing op may print `Receipt: fail` and exit 0."

**S4 — the splice family's narrower repair: section-locator over UnitDoc (the
already-published fix class).**
> "section-level reads and splices over the #407 locator… every byte outside
> the range is the source's own, and a selector resolving to nothing or to
> several sections is refused (`DOC REFUSAL — NO_MATCH|AMBIGUOUS_MATCH|BAD_SELECTOR`),
> exit 2, before any write" — `packages/agentic-workflow/README.md:91` (the
> `doc` CLI's primitive is the published family unit; the unit wires
> `setSection`'s editor to the same locator and refuses the same refusals; no
> new vocabulary is coined).

**S7 — pre-existing sibling seam writers: no cross-service escalation.**
> "you can keep focused scope. I was worried about it re-affirming this
> discrepancy...please keep focused scope" — the owner's reply to the SPEC
> this session (recorded verbatim in `decisions.md` D1): the face-set stays
> the four unit-doc editing ops; the `manifest`/`changelog` fail-receipt arms
> of the same defect family are **NOT** re-pointed (recorded pre-existing, not
> re-pointed this unit); the `section` service itself is untouched.

**S5 — the read half has one owner; the write half must reuse it, not
re-derive it.**
> "The defect this module exists for: a raw `indexOf("\\n## ")` heading scan
> matches `## `-like lines inside fenced code blocks, so it corrupts a section
> body that documents Markdown (the `UnitDoc.setSection` class). Here the
> document is parsed once with `mdast-util-from-markdown`, section bounds come
> from node positions, and the mutation is a slice of the original string —
> everything outside the reported range is carried through byte for byte." —
> `packages/agentic-workflow/src/doc/section-locator.ts:5-11` (issue #407's
> published contract header; the unit reuses its `locate`/`replace`, never
> re-derives a scanner).

## Acceptance criteria

Frozen at P0; the `ac-hash:` frontmatter line is this section's hash.
(Acceptance criteria are induced from the issue's own Expected section —
ask-dont-infer; the narrow-scope answer D1 resolved the face-set this section
names.)

1. **S2, S3 — the issue's Face 2 repro is repaired: line-anchored,
   fence-safe splices.** Starting from a stock `unit-doc create` skeleton
   with the last line's trailing newline stripped, the three-write sequence
   `setSection Next` → `setSection Log` → `setSection References` leaves the
   document with exactly one occurrence of each of `## Acceptance criteria`,
   `## Log`, `## Next`, `## References`, no jammed line, and
   `unit-doc <slug> validate` answers `"ok": true` — the doc the writer
   produced is one its own verifier accepts.
2. **S1, S2 — a fenced `## ` example inside a replaced body survives as
   fenced.** After `setSection "Tasks"` over a body carrying a fenced fake
   heading, the fake line stays inside its fence and `validate` answers
   `"ok": true` — the splice window never splits a fenced body.
3. **S1 — a shape-breaking body is never persisted.** `setSection
   "Acceptance criteria"` over a body that would break the unit-doc shape
   refuses: the writer answers the refused receipt (`ok:false`), the file
   keeps its previous bytes (before and after digests equal), and the CLI
   exits nonzero — in text and `--json` modes.
4. **S3 — a fail receipt is never green.** Every editing op that answers
   `ok:false` earns exit 1 (text and `--json`): the bad-body `setSection`, a
   `NO_MATCH` section name, and the same wiring over the `create`,
   `evidence` and `progress` arms — the sibling suite pins the row per op.
5. **A good body still writes (the seam's own regression boundary).** The
   committed `edit.test.ts` suite stays green, a clean-body `setSection`
   answers `Receipt: pass` with exit 0, and the receipts' stdout shapes stay
   byte-stable (`Schema: … · Receipt: …`, the `Before/After` line) — nothing
   a green caller reads changes shape.
6. **S4 — the locator is reused, never re-derived.** `rg -c 'indexOf\("\\n##
   "|indexOf\(heading' packages/agentic-workflow/src/edit/UnitDoc.ts`
   answers 0 and the splice helpers import from `section-locator.ts`/the
   fence-aware phases module, so a fenced body's window comes from one
   published scanner pair.

## Impact

The change touches the typed writers behind `unit-doc`'s editing ops and the
CLI's receipt-to-exit wiring:

- `packages/agentic-workflow/src/edit/UnitDoc.ts` — the coding seam
  (`create`/`createSpecByReference` write-then-validate;
  `setSection`'s byte-offset splice; `evidence_addRow` renders its row with a
  raw terminator split; `progress_logEntry` validates the timestamp only
  before writing);
- `packages/agentic-workflow/bin/agentic-workflow.ts` — the `unit-doc`
  op arms (`create` / `setSection` / `evidence` / `progress`) print the
  receipt and return 0 regardless of `receipt.ok` (only `validate` was wired,
  line 2056). The `create` arm's own arm does not wire (today's face
  confirmed by probe A1/A2/A3).

Consumers — none re-pointed: `test-budget`, `docs-generate --check`,
`index-document.test.ts` read the stdout **JSON** receipts, never the CLI
exit (byte-stable); the `ceremony` family's `files:files` consumer parses the
JSON, idempotent (E9); the `section` service's CLI (`SECTION REFUSAL —`
exit 2, issue #407) already answers its own contract; the field-corroborated
corruption already repaired in `docs/fix/17-…/SPEC.md`.

What stops being true: "a caller chaining writes by exit code takes a
red-backed write as green" — the two faces the issue names for the
`unit-doc` service. Narrow answer recorded in D1: the `manifest`
skillAdd/skillRemove arms of the same family stay as idempotently fail-open
they have always been; the road beyond them is a separate unit.

## Surfaces

- `packages/` — the crate whose typed writers close the seam and whose CLI
  carries the verdict.

## Integration surfaces

| Surface or consumer | Wiring this unit delivers | Status |
|---------------------|--------------------------|--------|
| `unit-doc`'s editing ops (`create`/`setSection`/`evidence`/`progress`) | validate-before-write on the **resulting document** (S1); line-anchored, fence-safe splice windows for `setSection` (S2); receipt `ok` wired to the exit code (S8) | P2/P3 validators (E2/E3) |
| `docs-generate --check`, `test-budget`, `index-document.test.ts` | verdicts byte-stable (they read stdout JSON, not exits) | P3's readback (E4) |
| `docs/fix/17-…/SPEC.md` | the field-corroborated corruption is already repaired in that carrier by hand; this unit re-opens nothing (E5) | `n/a — read-only readback at P3` |
| `manifest` skillAdd/skillRemove + `changelog rowAdd` arms | same family, NOT re-pointed (D1 narrow scope, S7) | `n/a — the narrow scope the owner confirmed (D1)`

## Non-functional requirements

| Requirement | Applies to | Status |
|-------------|-----------|--------|
| a11y | the unit-doc CLI receipt (plain-text + `--json`), no visual surface | `n/a — no user-facing visual surface` |
| security-by-default | the writers' inputs: a body file the CLI reads, then a section name | covered — the malformed-body faces are exactly what the fix closes (S1/S2/E2) |
| error states | the CLI's exit-by-verdict wiring + the writers' refuse-before-write | covered — E2/E3/D1 validators |
| observability | receipts keep their stdout shapes; exit codes now carry the verdict | covered — E4's byte-stability readback |
| i18n-and-copy | English-only, receipts stay byte-stable | covered — the docs currency gate at P4 |

## Retirements

`n/a` — nothing is removed: the fix adds a validator-first check to the four
editing writers and the exit wiring toward their receipts; no helper, no
narrative, no surface goes away. (A strictly-additive unit with no removal.)

## Non-goals

- **No cross-service escalation**: `manifest` skillAdd/skillRemove and
  `changelog rowAdd` print fail receipts and exit 0 today (siblings of the
  same defect family) — re-pointing them is a separate unit (D1's narrow
  scope, S7); the `section` service's own CLI contract is untouched.
- **No vocabulary**: no new refusal-code vocabulary is coined — a refused
  write throws `SectionLocatorError` (typed, existing code) and the CLI's
  refuse path prints `EDIT REFUSAL —` (existing binary grammar).
- **No template/section weight change**: the shape grammar, the receipts'
  stdout shapes, and the skeletons are byte-stable (E4).
- **No reader re-pointing**: every stdout-JSON consumer stays green (E4).

## Risk tier

Computed by the crate's own classifier, never memory: run at the cut over the
unit's confirmed path set; scope run on the working copy sources
(`AGENTIC_WORKFLOW_RUNNER` override, the authoring checkout's vehicle):

- **Tier**: `standard` · **Task Size**: `understood:true · contained_risk:
  contained · resumable_from_diff:true · ceremony:unit-doc · verification:gates`
- **Reason**: `2 path(s) carry executable content:
  packages/agentic-workflow/bin/agentic-workflow.ts,
  packages/agentic-workflow/src/edit/UnitDoc.ts` · **signals**: `[]`
- **Named high-risk item**: `none — not a high-tier unit`

## Future

`none` — nothing was deferred by the user, and the review pass reads an empty
section as answered (the lane's `## Future` protocol: every row is offered at
close).

## Future cost

`none` — no standing obligation: the suite pins the contract (IR4 red-first
through P1), and the writer contract's correctness is thereafter owned by the
confirmed reviewer at every future edit to the writer seam.

## Applicable tests

- `packages/agentic-workflow/test/unit-doc.setsection.test.ts` — the new
  sibling suite (red-first at P1, green at P2/P3; the ACs' validators).
- `packages/agentic-workflow/test/edit.test.ts` — the committed seam suite:
  every case must stay green (the fix refuses bad bodies and splices by
  line-anchor; a good body still writes, the suite's own cases never assert a
  fail-open behaviour — no assertion is weakened, skipped or deleted (IR3)).
- `packages/agentic-workflow/test/provenance.test.ts` — `setSection` is called
  for the stamp-survival contract; the splice keeps every preamble byte
  intact.
- `packages/agentic-workflow/test/section.cli.test.ts` — the `section`
  service's CLI suite — untouched by the fix (not this unit's surface; the
  locator's own CLI arm keeps its exit-2 contract).
- The derived set (`runner test-impact --base origin/main`) is computed at P2
  and recorded in Evidence with a `` (validator: `bunx -y
  @gtrabanco/agentic-workflow@5.0.3 test-impact --base origin/main
  --paths packages/agentic-workflow/src/edit/UnitDoc.ts,packages/agentic-workflow/bin/agentic-workflow.ts
  exits 0, carrying the derived suites)` — the gate's test-side passage.

## Known pre-existing issues

- The `manifest` skillAdd/skillRemove and `changelog rowAdd` arms print fail
  receipts and exit 0 — **affects? no**: D1 declares the narrow scope (S7); a
  separate unit can close them; this unit's suite is scoped to the four
  unit-doc ops.
- `docs/fix/17-…/SPEC.md` carries the same splice-family corruption repaired
  by hand — **does-not-affect** (a field corroboration already fixed in that
  carrier; E5 readback).
- Bun 1.5.1-canary.1 + working-copy bin (`bun packages/.../bin/…`) —
  **does-not-affect**: the probes ran at this pin on 5.0.3 sources and passed
  (E1/E2).

## Tasks

- P0 — cut the unit: this SPEC + the pre-spec + `decisions.md` + the triage
  paste + the stamp + frontmatter, observed green (validator:
  `unit-doc 1187-unit-doc-setsection-fail-open validate` prints `"ok": true`
  and `phase-lint docs/fix/1187-unit-doc-setsection-fail-open/SPEC.md` prints
  `verdict PASS`) — commit `docs(unit-doc): cut fix 1187 …`
  (Implements: S1, S2, S8)
  - Relevant files: docs/fix/1187-unit-doc-setsection-fail-open/SPEC.md,
    docs/pre-spec/2026-12-31-1187-unit-doc-setsection-fail-open.md,
    docs/fix/1187-unit-doc-setsection-fail-open/decisions.md
- P1 — the red commit: `unit-doc.setsection.test.ts` lands with the both-face
  suite observed failing on today's writer family (validator: `bun test
  packages/agentic-workflow/test/unit-doc.setsection.test.ts` exits 1 =
  RED on the contract cases, and `bun test
  packages/agentic-workflow/test/edit.test.ts` still exits 0) — commit
  `test(unit-doc): the both-face contract red …`
  (Implements: S1, S2, S8, S4, S7, S5)
  - Relevant files: packages/agentic-workflow/test/unit-doc.setsection.test.ts
- P2 — implement: validate-before-write on the resulting document (all four
  writers), the line-anchored fence-safe splice (sectionText/sectionBounds),
  the SectionLocatorError refusal for a `NO_MATCH`/`AMBIGUOUS_MATCH`,
  observed green (validator: `bun test
  packages/agentic-workflow/test/unit-doc.setsection.test.ts` exits 0 and
  `bun test packages/agentic-workflow/test/edit.test.ts` stays green) —
  commit `fix(unit-doc): close the fail-open seam — validate-before-write +
  line-anchored splice …`
  (Implements: S1, S2, S4)
  - Relevant files: packages/agentic-workflow/src/edit/UnitDoc.ts
- P3 — wire the exit: the `unit-doc` op arms print the receipt AND wire
  `exitCode = receipt.ok ? 0 : 1`; the refuse path (`EDIT REFUSAL`,
  `CliExit`) already exits 2 — observed green (validator: the ACs'
  command-verified rows, E3; `bun test
  packages/agentic-workflow/test/unit-doc.setsection.test.ts` exits 0) —
  commit `fix(unit-doc): wire the editing receipts' verdict to the exit …`
  (Implements: S1, S8)
  - Relevant files: packages/agentic-workflow/bin/agentic-workflow.ts
- P4 — the docs step: the `unit-doc` row in `packages/agentic-workflow/README.md:84`
  names validate-before-write and exit-by-verdict; `docs/workflow/LANE_FLOW.md:296,417,445`
  rows stay true; the byte-stability readback (validator:
  `` `bunx -y @gtrabanco/agentic-workflow@5.0.3 docs-generate --check --root $(pwd)` exits 0``) — commit `docs(unit-doc): README + LANE_FLOW rows …`
  (Implements: S1, S2, S8)
  - Relevant files: packages/agentic-workflow/README.md,
    docs/workflow/LANE_FLOW.md
- P5 — close-out ladder: review verdict (in-doc), decisions.md resolved, the
  release intent (`ChangesetRow`) and the content parity half of the
  parity gate (validator: `bun scripts/lint-changeset.ts
  .changeset/1187-unit-doc-setsection-fail-open.md` prints `ok`;
  `bun scripts/version-parity-gate.ts --content --base origin/main` exits 0)
  (Implements: S8)
  - Relevant files: .changeset/1187-unit-doc-setsection-fail-open.md

## Triaged steps

> Paste the `## Triaged steps` block from `runner unit-route --triage <unit>`
> here verbatim. This block is the machine's authoritative step list; the lane
> never re-derives, reorders, or invents steps (owner: `skills/unit-lane/SKILL.md`
> §Turn contract).

```text
TRIAGE — 1187-unit-doc-setsection-fail-open (fix)
Steps: plan, implement, tests, evidence, review, docs
Tiers: plan: cheap, implement: cheap, tests: strong, evidence: strong, review: strong, docs: cheap
Skipped: research: trivial scope, design: trivial scope, release: not a feature
Budget: strong
relay: active (leg 2)
```

### Obligations

Ledger: `docs/fix/1187-unit-doc-setsection-fail-open/planning-obligations.md`
(created at P0). Before the unit ships, every row is `verified` (or an
evidenced `n/a`).

## Findings

OPEN rows only: a row a review persisted as fix-now work and no fold has
closed yet. A folded row leaves this table and becomes a `## Log` line.

| id | S# / file:line | axis | severity | impact | class | route |
|---|---|---|---|---|---|---|

## Log

Append-only. `L1` is the request verbatim; every later line carries one kind
token — `L<n>` request or correction (a verbatim quote), `E<n>` evidence run,
`G<n>` gate run, `F<n>` a folded finding, `D<n>` an owner decision, `P<n>`
phase progress. A correction never edits an earlier line: it appends.

- **L1** — 2026-12-31, the issue, verbatim:
  ```
  BUG: unit-doc setSection is a fail-open writer — write lands before the validation verdict and the CLI exits 0 on a fail receipt; the byte-offset splice corrupts sibling sections
  ```
  The issue's Expected section (S1/S2/S8 above quote it in cut order); the
  reproduction steps (probes E1/E2/E4) and the narrow scope (D1 below) come
  from the session and the forge.
- **D1** — 2026-12-31, owner answer (session reply) on the SPEC cut this
  turn: "you can keep focused scope. I was worried about it re-affirming this
  discrepancy...please keep focused scope" — narrow scope: the face-set stays
  the four unit-doc editing ops + the CLI exit wiring; the `manifest`/
  `changelog` arms of the same family are pre-existing (known-issues) and stay
  out this unit.
- **E1** — 2026-12-31, probe A (Face 1) — `bun packages/agentic-workflow/bin/agentic-workflow.ts
  unit-doc probe-a setSection "Acceptance criteria" <malformed body>` in a toy
  repo (`/tmp/aw1187/pa`, deleted) · exit **0** · receipt
  `Schema: unit-doc-section@1 · Receipt: pass` but the file changed
  (`e142b033 → 217107c6`): the malformed body landed, and the prose case later
  printed `Receipt: fail` — exit 0 both ways (the fail-open face, confirmed).
- **E2** — 2026-12-31, probe B (fence-blind window) — `setSection "Tasks"
  <body with a fenced \`## Fake Heading\` example>` in `/tmp/aw1187/pb`
  (deleted) · exit **0** · the fenced example survived as a real heading
  (`fake_count=2`): the byte-offset splice split the body at the fenced line.
- **E4** — 2026-12-31, probe C (Face 2, the issue's three-write sequence) —
  EOF without trailing newline, then `setSection Next/Log/References` in
  `/tmp/aw1187/pc` (deleted) · exit **0 ×3** · the file carried
  `AC=2, Log=0, Next=2` (duplicate `## Acceptance criteria`, duplicate
  `## Next`, no `## Log`) and `validate` answered `"ok": false` — the corrupted
  doc the issue names.
- **P0** — 2026-12-31 — cut the unit: SPEC + pre-spec + decisions + the Fixes
  row (writer receipt 432f7e1f → a07119ac) + the stamp + frontmatter
  + `planning-obligations.md` + the triage block pasted verbatim → commit
  `882559e2e` (+ the spec-link repair commit) — next: P1's red-first suite.
- **P1** — 2026-12-31 — the red-first suite landed as
  `packages/agentic-workflow/test/unit-doc.setsection.test.ts`: both faces
  pinned at the SDK and CLI boundaries (the three-write splice sequence, the
  fenced fake heading, the shape-breaking body, the per-op fail-receipt exit,
  the locator's typed NO_MATCH/AMBIGUOUS_MATCH, the good-body regression, the
  no-raw-scan AC6) — commit `52e31a90c`, observed RED (`5 pass / 5 fail` on
  today's writer); `edit.test.ts` (56) green at the same head — next: P2.
- **E5** — 2026-12-31 — the suite's fixture correction `a4955831c`: the
  bad-body fixture carried a legitimate (fenced/titled) heading so the merged
  doc validated; the miss case named a section the closed list refuses before
  the locator runs. Both now exercise the real refusal paths — no assertion
  weakened (IR3).
- **P2** — 2026-12-31 — the seam in `src/edit/UnitDoc.ts`: `setSection`'s
  window comes from the #407 locator (`locate(content, { heading: name })`),
  line-anchored and fence-safe, with a separator gap so a no-trailing-newline
  window never fuses the body to the next heading; all four editing writers
  validate the resulting document before the atomic write and answer the
  refused receipt (`ok: false`, both digests the pre-write digest) — commit
  `3f3e0bf96` — next: P3.
- **P3** — 2026-12-31 — the exit wiring in `bin/agentic-workflow.ts`: the
  `unit-doc` `create`/`setSection`/`evidence`/`progress` arms set
  `exitCode = 1` on `receipt.ok === false` (text and `--json`), and a
  `SectionLocatorError` takes the `EDIT REFUSAL — <code> — <message>` exit-2
  path — commit `0b2242e2c` — next: P4.
- **P4** — 2026-12-31 — the docs step + the docs gate: `packages/agentic-workflow/README.md`'s
  `unit-doc` row now names validate-before-write, the locator's fence-safe
  window and the exit-by-verdict contract (issue #1187); `docs/workflow/LANE_FLOW.md`
  §4/§5 carry the same three facts on the SDK and receipt rows; the generated
  projection gained the unit's `docs/generated/units.md` row (`docs-generate
  --check` PASS after the regeneration); `setSection` additionally refuses a
  body that carries a second copy of the replaced `## <name>` heading with the
  locator's own `AMBIGUOUS_MATCH` (the window's end is the next root heading,
  so the duplicate would otherwise land never-addressable). Release intent
  `.changeset/1187-unit-doc-setsection-fail-open.md` (`@gtrabanco/agentic-workflow`
  patch), `lint-changeset` ok and `version-parity-gate --content` PASS — checks:
  `bun test packages/agentic-workflow/test/unit-doc.setsection.test.ts` 10/10,
  `edit.test.ts` 56/56, `docs-generate --check` PASS, `lint-changeset` ok,
  `version-parity-gate --content --base origin/main` PASS, `section-hash
  "Acceptance criteria"` = `0ea65243…` (unchanged) — commits `dd48c27ae`,
  `b350029a5` — next: the coherence-review leg.

- **R1** — 2027-01-01, the coherence review (the relay's final-review gate, fresh leg-3 context per `skills/unit-lane/references/RELAY.md` §Coherence review) at HEAD `9f2f7b5c351820d82fa7778f4dbcfb0ba2ab3b82`, cycle 1 of the 3-attempt budget · verdict PASS · item (a) log↔diff: every `P`/`E`/`D` line names work the branch diff carries (`origin/main..HEAD`, 16 commits incl. the relay packet, 15 content paths) and no substantive change is unrecorded; item (b) decisions↔plan↔ACs: D1 (the owner's four-op face-set) and D2 (fill-then-refuse + the diff-size exception) are consistent with the frozen plan and move no acceptance criterion — D1 is the scope AC1–AC6 already name, not an AC edit; item (c) evidence reproduced at the head: `unit-doc.setsection.test.ts` 10/10, `edit.test.ts` 56/56, `provenance.test.ts` 15/15, `index-document.test.ts` 11/11, `cli.seam.test.ts` 5/5, `typecheck` clean (493 files), `relay obligations` PASS (open 0), `docs-generate --check` PASS, `red-first` PASS (50 pairs), `invocation-drift` PASS, `version-parity-gate --content --base origin/main` PASS, `lint-changeset` ok, `unit-doc validate` `{"ok":true,"violations":[]}`, `phase-lint` PASS 6/6 (fingerprint `2e07f73dadd13043e5abb81b8a8998093f298f91e5c40b524cd2b579c1c5c142`), and the AC6 literal re-check `rg -c 'indexOf\("\\n## "|indexOf\(heading' packages/agentic-workflow/src/edit/UnitDoc.ts` exits 1 with 0 matches — the #407 locator is the one scanner, `import { locate, SectionLocatorError } from "../doc/section-locator.ts"`; item (d) `unit-doc … section-hash "Acceptance criteria"` = `0ea6524358a20828111f0edc733ce40668b993886a12e8064fcb08dc24adae6c` — unchanged from triage. 3 report-notes, none material: (i) the status baton's Checks row cites `unit-doc … verify` — not an op of the `unit-doc` service on this CLI (verify is the separate document-verifier service, `verify <unit-doc-path>`, which answers `{"ok":true}` here); (ii) `tests/bench-aot.test.ts` carries one red case at the head and two on a clean `origin/main` worktree (`bun test` there: 12 pass / 2 fail) — a pre-existing red suite riding the branch's records, not caused or worsened by this diff (root-suite territory per the baton's known check row, outside D1's four-op scope); (iii) `runner relay closeout` faults only on `state: Active` (the ladder runs at `Complete`), a state gate, not a defect.

## Next

`R1` verified. The coherence review is done — **P5's close-out ladder** completes the relay: push the branch, open the PR with `Closes #1187` and this unit doc as the verification record, post the `/review-change` receipt at the PR head (`review-receipt emit --scope-base main`), record `Review: receipt current at <40-hex>[ · pr <url>]` in the baton, run `relay check 1187-unit-doc-setsection-fail-open` to PASS, then `State: Complete`.

## REVIEW-VERDICT (2027-01-01)

Cycle 1, the coherence review per `RELAY.md` §Coherence review (the relay's pre-PR gate), fresh legs 2→3 boundary, full-branch diff against origin/main at `9f2f7b5c3`. Checklist: (a) log/Progress ↔ diff consistent; (b) decisions ↔ plan ↔ ACs consistent; (c) every Evidence row reproduced at the head (R1 above); (d) AC-section hash = the `ac-hash:` frontmatter line exactly. Skipped axes: design / a11y / SEO / brand — no UI, no public web surface, no product copy; `review-debt` n/a (the Findings table is empty — no rows to transform). The verdict is evidence, not the receipt (§Receipt boundary): the close-out ladder still owes the `/review-change` receipt at the PR head.

```
REVIEW-VERDICT: PASS
- Findings: 0 material, 3 report-notes
- Evidence reproduced: yes
- AC integrity: unchanged from triage
```

## References

- `#1187` (the tracked issue; `Closes #1187` in the PR body).
- `docs/workflow/LANE_FLOW.md:296` (`unit-doc setSection` SDK row),
  `:417` (`setSection` receipt row), `:445` (the SDK function list).
- `packages/agentic-workflow/README.md:84` (the `unit-doc` ops row),
  `:91` (the `doc` CLI row — the published family primitive this unit wires for).
- `packages/agentic-workflow/src/doc/section-locator.ts` (issue #407 — the
  published line-anchored, fence-safe locator this unit reuses; never
  re-derive it).
- `skills/execute-phase/references/TEST_IMPACT.md` (the derived test set).

## Branch

`fix/1187-unit-doc-setsection-fail-open`

## Depends on

`none` — independent of the in-flight `feat-1180` lane (apps/site only).
Runs on 5.0.3 working-copy sources at `afef23b07`.

## Regression scope

What previously-working behaviour must NOT break:

| Scenario | Test/command that verifies it |
|---|---|
| A good body still writes (`setSection Objective "…"` → `Receipt: pass`,
  exit 0) | `bun test packages/agentic-workflow/test/edit.test.ts` (committed
  case "setSection updates an existing section") |
| The receipts' stdout shapes byte-stable | P3/P4's stdout readback (E4) |
| `test-budget` / `docs-generate --check` / `index-document.test.ts` verdicts
  byte-stable | P3/P4's readback (E4) |
| The stamp block survives every edit (the preamble is source bytes) | `bun
  test packages/agentic-workflow/test/provenance.test.ts` (P2's readback) |
| `progress_logEntry` and `evidence_addRow`'s `--json`-only exit wiring — the
  committed seams' cases | `bun test
  packages/agentic-workflow/test/unit-doc.setsection.test.ts` (P1's new cases
  + the committed edit-suite cases) |
