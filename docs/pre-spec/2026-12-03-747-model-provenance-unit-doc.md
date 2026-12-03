# Pre-spec — #747 model provenance in the unit doc

```text
pre-spec@1
id: 2026-12-03-747-model-provenance-unit-doc
request: "NEW FEATURE: model provenance in the unit doc — created_by (tool/model/effort) frontmatter, schema-owned, aggregate for doctor/journal" — tracked forge issue #747; its body is carried verbatim in docs/features/747-model-provenance-unit-doc/SPEC.md `## Log` L1
shape: feature
elicitor | glm5.3-flash
implementer | glm5.3-flash
same-family: solo-owner session — the lane runs design through review in one model family; the review pack's fresh-context coherence pass is the cross-check this workflow already owns, and no second family was available
questions: none — the issue body names the field set, the owner surface (packages/agentic-workflow-schema/src/doc-provenance.ts), the landing surfaces, the out-of-scope list and three measured acceptance criteria; the one genuinely open design call the issue itself flags (free strings vs two closed vocabularies for tool/reasoning_effort) is a design-step decision the issue explicitly routes there ("Open question for design", #747 body), not a pre-spec question
```

Filled from the request and the tree; nothing survived both fills as a pre-spec
question. The design-step question the issue flags explicitly is left where the
issue left it.

| field | value | provenance | receipt |
|---|---|---|---|
| user-scenario | Owners, doctor/journal consumers of unit docs: every unit doc answers who thought it (tool, model, reasoning effort) alongside what it is; observed by reading a freshly drafted unit doc's frontmatter and the doctor bundle's field | request | — |
| non-goals | No retro-fill; no cost metering, token accounting or provider APIs; no grammar change for consumers that don't write the field (absent = documented degrade, never a parse failure) | request | — |
| observation | Three validator-grade observations named in the issue's ACs: a freshly drafted unit doc carries created_by; the schema package's types + published json ship the field in the same train bump with probe/probe-sha256-paths and package suites green; the doctor bundle includes the field with normative-drift green on the updated rows | request | — |
| lane-collision | Soft order only: #744 (docs/features/744-definition-templates/) grows the same two templates with other fields, "land in any order, reconcile textually" — no blocker; #740 declared irrelevant to this field's surface by the issue | repository | rg -c '744-definition-templates' docs/ROADMAP.md |
| reversibility | Yes — a schema field addition, two template stubs, skill prose and docs are each undone by reverting their own diff | request | — |

## Open questions

none — the field set, owner surface, landing surfaces, out-of-scope list and
acceptance criteria are all stated by the request; the free-strings-vs-closed-vocabularies
call is recorded as a design-step obligation in the unit doc, exactly where the
issue routes it.
