# research — 747-model-provenance-unit-doc

Cheapest tier (triage `research: cheap`): the gap under research is the carrier
decision the issue explicitly routes to design; the field set itself is
externally validated (INV-007). Options and trade-offs:

1. **Added key inside `doc-provenance@1`** (chosen — D2): one carrier, one
   reader; the stamp's creation-only timing rule already covers who writes `created_by`
   and when; optional key gives old docs the native degrade (issue non-negotiable 2).
   Trade-off: document-format and thinking provenance share one block — accepted,
   the block IS the provenance block.
2. **Sibling block (`created-by@1`)**: full separation, but a new grammar
   family, new normative-surfaces rows, two readers for one fact, and a second
   writer-timing rule to invent. Trade-off rejected: separation buys nothing the
   key line does not.
3. **YAML frontmatter (`created_by: {...}`)**: rejects on carrier mismatch —
   `doc-provenance@1` lives in a ```text block today, and a frontmatter sibling
   would make the facestamp two-surface; the issue's "frontmatter" wording is
   the field-set concern, not a carrier demand.

Upstream receipt: Codely `create-plan` field set — `created_by: {tool,
model.name, model.version, reasoning_effort}` (issue #747 §Context, verified
2026-11-27). Landing shape: our stamp's text-block grammar, values free
structural data (D3).

Exit: no external research fetch owed — the question is settling on carrier and
shape, both settled by repository evidence (INV-001, INV-002, INV-006).
