---
"@gtrabanco/agentic-workflow-schema": minor
"@gtrabanco/agentic-workflow": minor
"@gtrabanco/pi-agentic-workflow": minor
---

feat(747): `created_by` joins `doc-provenance@1` — the unit doc stamps who thought it

Every unit doc records the thinking provenance beside the document provenance:
`created_by` as the stamp's one optional key

```text
created_by: {"tool": "pi", "model": {"name": "…", "version": "…"}, "reasoning_effort": "…"}
```

- **Schema package** — `DOC_PROVENANCE_FIELDS` grows the key and
  `DOC_PROVENANCE_REQUIRED_FIELDS` is published as the required prefix, so a
  pre-747 stamp still decodes (absence is the documented degrade, never a
  refusal) while a malformed shape refuses typed (`malformed-created-by`).
  Values are free structural data — no value vocabulary, no privileged provider
  name (issue non-negotiables 3+4). Types, the draft-07 projection and the
  package README mirror the same shape in the same train bump.
- **Runner crate** — the stamp mirror parses, validates, serializes and
  preserves the key: a re-cut of a drafted document replaces the block but
  never silently drops the thinking provenance written at draft.
- **The train bump itself stays release-stamp-owned** — this changeset declares
  the intent only; `scripts/release.mjs` owns the version stamps.

Consumers this change does not touch yet: the doctor bundle and the headless
journal read the field in their own unit slice (issue #747's consumer task).
