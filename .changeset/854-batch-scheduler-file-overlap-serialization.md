---
"@gtrabanco/agentic-workflow": minor
"@gtrabanco/agentic-workflow-schema": minor
"@gtrabanco/pi-agentic-workflow": minor
"batch-scheduler": minor
---

fix(854): the batch planner serializes cross-lane file-overlap pairs instead of presenting them parallel

#449 required batches "with zero surface collisions"; #509's fix shipped
detection without prevention, so a plan could present two issues as parallel
lanes while a `file-overlap` finding beside them said they rewrite the same
file — a user following the plan got a merge conflict per pair.

- **`packages/agentic-workflow/src/batch-scheduler/index.mjs`** — batch
  assignment moves into `assignBatches()` (hard-blocker layering, then the
  hard-blocker and soft-dep fixpoints over gross batch numbers) driven by a
  `floors` map, and an overlap pass raises the higher-numbered member of every
  cross-lane same-batch colliding pair by one batch, re-deriving the whole
  assignment so a dependent of the moved issue follows it. The pass repeats to
  a fixpoint and leaves a pair it cannot settle as a finding rather than
  dropping it.
- **`file-overlap` joins `BATCH_REASON_KINDS`** — a deferred row says why it
  waits ("the file claims intersect #831 on `docs/workflow/SKILL_AUTHORING.md`")
  instead of claiming its inputs were satisfied. Vocabulary only: no field, so
  the document stays `batch-plan@4`; the JSON Schema projection publishes the
  same enum.
- **The finding survives where the planner cannot act** — a unit already in
  flight beside another (or beside batch 1) is work that is running, so those
  pairs are still reported as `file-overlap` and never moved.
- **`skills/batch-scheduler`** — PLAN.md's standing constraint 6, the reason-kind
  row and the `findings[]` meaning state serialization, and the skill's
  guardrail stops telling the consumer to serialize what the planner already
  serialized.
