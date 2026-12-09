# Decisions — fix/890-contributor-route

Scope declares how far each decision travels (owner:
`skills/unit-lane/references/DESIGN.md` § Decision scope). `unit-only` stays
here; `cross-unit` would name the one permanent owner doc it was promoted to.

## D1 — carrier and roadmap registration — `unit-only`

The unit lives in `docs/fix/890-contributor-route/` (the local route's §5 home),
and the roadmap's Features row 890 becomes `in-progress · carried by fix #890` —
the shape the roadmap document itself declares for a unit that ran through the
fix lane, and the shape rows 727 and 858 already carry. The `## Fixes` row is
written by `runner ceremony roadmap row-upsert`; the Features **status** cell is
edited by hand because that document declares it owner-written and no emitter
writes it (`PE-015`). The hand edit is disclosed in the handoff, never hidden.

## D2 — the §2 frozen-failure corpus answers `empty` — `unit-only`

The local route's §2 asks for a reproducer per known failure. This unit repairs
none: the issue is a new-feature ask, and no failing check exists to extract
from the git history or the findings ledger. The two new suites are the
requested-rule pins the issue's own words require, nothing is padded in, and the
empty receipt is recorded here plus `## Log` D2 rather than invented.

## D3 — the templates ship verbatim — `unit-only`

The issue says “current content as the source”, so the shipped bytes are the
owner's host copies byte for byte. Rewording them to be “more generic” would
create the drift this unit exists to prevent — two copies of one method — and
would silently republish a contract the owner authored. The only package-level
additions are `pi.prompts`, the `files` entry and the release intent.

## D4 — `scope: medium`, so the ledgers are external — `unit-only`

`docs/fix/_TEMPLATE/SPEC.md` freezes planning evidence and obligations inside the
unit doc only for XS/S units. This one is M, so they live in
[`planning-evidence.md`](planning-evidence.md) and
[`planning-obligations.md`](planning-obligations.md) and the unit doc's two
sections point at them — never both homes.

## D5 — the README command pin is extended, never bypassed — `cross-unit` (candidate)

`packages/pi-agentic-workflow/test/alias-coverage.test.mjs`'s AC15 pin asserts
that the README lists exactly the commands that ship (catalogue + the four native
code doors). Prompt templates are a third documented command surface, so the pin's
expected set grows to include them and keeps exact equality; a counter-case proves
an undocumented template still fails. This is an expansion of the pin, never a
relaxation — the same move the pin's own comment records for the code doors.

**Promotion:** the rule it states (“the package's README names exactly the
command surfaces the package ships, and a new surface extends that pin in the
same change”) is `unit-only` today: one pin, one test file, no second reader.
If a second surface ever restates it, the owner doc is this suite.

## D6 — no new normative grammar — `unit-only`

No `normative-surfaces@1` row is added. The new pages carry no `block:` or
`fenced:` grammar, and the prompt templates' frontmatter is pinned by the package
suite against the manifest that declares it (`pi.prompts`), which is that
contract's machine — not a drift-gate grammar. `S6`'s “no new normative surface
beyond the documented commands themselves” therefore holds.

## Path protection records

Append-only escape records (owner: `skills/orchestration-envelope/references/TURN_CONTRACT.md`
§ block:path-protection@1 — this block cites that contract, it never restates it).

```text
path-protection-records@1
kind | paths | phase | date | authority | justification
justification | scripts/contributor-route.test.mjs | P6 | 2026-12-09 | execute-phase | The pre-push corpus pin (issue #799) mandates a delta file under .agentic-workflow/corpus-deltas/ whenever a batch records a review mark, so the S5 touched-set scope must admit the repository's own workflow-state root (.agentic-workflow/) beside the journal entries it already admits; every product root stays refused, the non-vacuity case is untouched, and no assertion is relaxed — the root generalizes the carrier class, not the input.
justification | packages/pi-agentic-workflow/test/alias-coverage.test.mjs | P6 | 2026-12-09 | execute-phase | AC15's README-command pin is extended to the third documented command surface (the two prompt templates) with its counter-case, and A1's comment alignment names the surface the pin now asserts — the pin's own expansion recorded in D5; every pre-existing case keeps its assertion and the expected set grows, never relaxes (the P3-phase edit and the P6 comment fold carry one label, the unit's last declared phase, per fold-path-checkpoint@1).
justification | packages/pi-agentic-workflow/test/runner-prose.test.mjs | P6 | 2026-12-09 | execute-phase | The scan's file list gains the new prompts/ root so a shipped prompt teaching a launcher is caught like any other package file — an additive walk-list entry; no assertion is touched (the P3-phase edit carries the checkpoint's label, the unit's last declared phase).
justification | packages/pi-agentic-workflow/test/prompt-templates.test.mjs | P6 | 2026-12-09 | execute-phase | The correction batch's red-first case (the hint-slot contract, external-verify B1) lands in the suite this unit created at P2; the assertion is new, never a relaxation, and the red commit precedes the fix.
justification | packages/pi-agentic-workflow/test/alias-coverage.test.mjs | P6 | 2026-12-09 | execute-phase | A1's comment alignment (the pin asserts catalogue + doors + templates) — comment prose only, the assertion untouched.
```
