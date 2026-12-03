# sources — 747-model-provenance-unit-doc

Ledger: one row per claim, each citing its source (owner: `skills/unit-lane/references/DESIGN.md` § Fixed output contract).

| id | claim | source | provenance | certainty |
|---|---|---|---|---|
| INV-001 | `doc-provenance@1`'s field set is closed in code (`DOC_PROVENANCE_FIELDS` = written_by, schema, format, grammars) and the parser refuses any other key — so `created_by` must enter that list to decode | `packages/agentic-workflow-schema/src/doc-provenance.ts:53`, `:264-269` | repository | confirmed |
| INV-002 | the doc-provenance stamp is written at unit-doc creation and at a re-cut only, never per edit; its version lines are never hand-edited — the same timing rule covers `created_by`'s write duty | `skills/unit-lane/SKILL.md` §1 (Provenance stamp paragraph); `runner unit-doc <slug> provenance` owns re-stamping | repository | confirmed |
| INV-003 | the train bump is owned by the release stamp, never a hand bump | `scripts/release.mjs` (the tree's release writer); issue #747 §In scope (owner answer) | repository | confirmed |
| INV-004 | the doctor bundle reader lives in the runner crate under `packages/agentic-workflow/src/doctor/` (`doctor.mjs`, `checks.mjs`) — S4's rendering change lands there | `packages/agentic-workflow/src/doctor/` tree listing, 2026-12-03 | repository | confirmed |
| INV-005 | headless journal entry kinds (`JOURNAL_ENTRY_KINDS`) are schema-exported in `packages/agentic-workflow-schema/src/journal.ts`; unit-id pass-through rides the entry grammar that already carries unit ids | normative-surfaces inventory (AGENTS.md, `journal-entry-contract` row); issue #747 §In scope | repository | confirmed |
| INV-006 | the must-name rule binds every value of an exported vocabulary to a surface that orders it — not exporting a `created_by` value vocabulary means no new inventory row is owed | AGENTS.md §Normative surfaces (normative-drift scope, `must-name` column) | repository | confirmed |
| INV-007 | the created_by field set is externally validated upstream (Codely `create-plan`: created_by {tool, model.name, model.version, reasoning_effort}, ISO 8601) — the landing shape is ours | issue #747 §Context (verified 2026-11-27, cites `.agents/skills/create-plan/SKILL.md`) | owner answer | confirmed |
| INV-008 | the pre-spec's elicitor/implementer families are declared at `docs/pre-spec/2026-12-03-747-model-provenance-unit-doc.md`; `created_by` is the durable counterpart the doctor/journal can aggregate | this unit folder's pre-spec; elicitation check PASS (E3) | repository | confirmed |
| INV-009 | charter headlight slots absent per the #743 read — the alignment question is skipped (n/a) and does not recur | `runner charter state --guide AGENTS.md --slots "Active objective,Standing requirements"` exit 1, 2026-12-03 | repository | confirmed |
