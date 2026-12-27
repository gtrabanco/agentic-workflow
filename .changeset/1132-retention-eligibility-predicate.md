---
"@gtrabanco/agentic-workflow": patch
"@gtrabanco/agentic-workflow-schema": patch
---

fix(retention): the eligibility predicate never answers eligible for a unit the write path refuses (#1132)

Two write-path refusals become typed non-candidate states in the
`RETENTION_STATES` closed vocabulary: `no-trail` (an empty trim list — the same
folder fact the write path proves before `stageArchive`) and
`carrier-incomplete` (a SPEC missing the settled sections its carrier shape
requires). `assessUnit` feeds both facts into `classifyUnitRetention`, so the
predicate and the write path can no longer disagree about candidacy and the
dry run, the sensor projection and the write path name the same non-candidate
set.

A partial sweep's refusal line now states what actually happened: once any
unit was archived it renders `archived=<n> · refused=<m> (first reason:
<code>)`, and "the write path refused before any byte moved" appears only when
nothing was archived. Exit contract (0/2) and skip-and-continue semantics are
unchanged.

`docs/workflow/RETENTION.md`'s eligibility table and exit wording ship the two
new states and the partial-sweep rendering in the same PR.

Closes #1132
