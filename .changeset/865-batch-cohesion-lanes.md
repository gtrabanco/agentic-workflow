---
"@gtrabanco/agentic-workflow": patch
"@gtrabanco/agentic-workflow-schema": patch
"@gtrabanco/pi-agentic-workflow": patch
---

feat(batch-scheduler): cohesion-aware lane refinement (issue #865)

The batch planner's lane group now splits into the collision-free sub-groups
its declared/diffed file claims prove out, instead of serializing a whole lane
whose occupants' tokens are disjoint:

- `cohesion-split` joins `BATCH_REASON_KINDS` (vocabulary only — no field, so
  `batch-plan@4` stays where it is); each split member's row carries the kind
  naming its sub-group, and a hub token claimed by three or more lane-mates
  keeps its claimants serialized in one sub-group with the hub named.
- A split lane carries the sub-group surface key (`docs#1`, `docs#2`); an
  unsplit lane keeps today's shape — strictly additive, no new wave is added.
- An issue with no file claims is held to its lane key, never dropped.
- Measured on the live plan: the 14-member `docs` lane splits 9 + 5 (the 5 hub
  claimants of `docs/workflow/GATE_INVENTORY.md`), batch-1 widest lane 14 → 12,
  wave count unchanged — recorded in `docs/workflow/TIER_COST.md`.
- The CANONICAL `batch-plan@4` fixture gains the file-token surface so its
  vectors exercise the split; the planner prose (PLAN.md, SKILL.md, README and
  SKILLS rows) names the new kind.
