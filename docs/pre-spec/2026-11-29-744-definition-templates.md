# Pre-spec — 2026-11-29-744-definition-templates

The pre-spec for the `unit-lane --from-issue 744` invocation: the checklist
answers what the issue, the roadmap row and the tree already say, and nothing
survives to become a question. Owner, bank and grammar:
`skills/unit-lane/references/ELICITATION.md`.

```text
pre-spec@1
id: 2026-11-29-744-definition-templates
request: "NEW FEATURE: definition templates — optional objectives/phases in the ROADMAP template, Integration-surfaces and NFR-ladder sections in the SPEC templates"
shape: feature
elicitor: nan
implementer: nan
same-family: the owner's single NaN account routes every session (`PI_PROVIDER=nan`, `PI_MODEL=glm5.3-flash`), so one family both ran the checklist and will execute the phases; the issue itself is fully specified (goal, context, scope, non-goals, non-negotiables, acceptance criteria), so no open question survived and no cross-model gap could hide inside one
questions: none — the issue names the three deliverable shapes, their models (lazylan, webs, sosfelinosbasti), the enforcement rule (each section names an existing check or a `manual:` row), the in-scope surfaces, the out-of-scope list and four acceptance criteria; the one sequencing nicety (charter seeding, #743) is declared soft, so nothing is asked
```

| field | value | provenance | receipt |
|---|---|---|---|
| user-scenario | a project bootstrapped from the template ships unit docs whose wiring obligations (`Integration surfaces`) and per-surface quality inheritance (`Non-functional requirements`) are answered or explicitly `n/a` — never silently omitted — and whose roadmap can state an arc without imposing one | request | — |
| non-goals | bounded by the issue: no per-project ladder content (the charter slot owns it), no skill-prose behavior change (#743's successor unit), no new carrier document, no retro-migration of in-flight units, no enforcement script invented where the census discipline already reads | request | — |
| observation | `runner scaffold-contract check` answers `MATCH` for both exported templates at the base; the section contract reads only the 11 required `spec-by-reference` sections, so non-required additions are tolerated extras (precedent: `## Surfaces`, `## Risk tier`) | repository | `packages/agentic-workflow/src/runner/sensors/scaffold-contract.mjs` (`TEMPLATE_SURFACES`, the section loop); `packages/agentic-workflow-schema/src/pre-execution.ts` (`UNIT_DOC_SPEC_REF_SECTIONS`) |
| lane-collision | #763 (identity guard, `scripts/` + hook surfaces) and the open template-named units share no file with `template/docs/**`; `docs/ROADMAP.md` merges textually and the emitter owns the row | repository | `docs/ROADMAP.md:251` · `rg -l "template/docs" docs/features/*/SPEC.md` (no open unit names a `template/docs/**` surface this unit touches) |
| reversibility | reversible — reverting the branch's diff removes three template blocks and one upgrade sentence; no sensor parses the new sections yet, so nothing downstream holds a byte of them | request | — |
