# Charter — 865-batch-cohesion-lanes

## Goal

Execute unit `docs/features/865-batch-cohesion-lanes/SPEC.md` (issue #865) to its
acceptance criteria — the authoritative finish line, hashed at triage in the unit
doc's frontmatter (`ac-hash: ca3d9922ff0981810c3c91fea873c17a299d64a7b901af3f157063e7f9dfb351`).

The unit: the batch planner (issue #865) gains cohesion-aware lane refinement —
split a lane whose batched issues' declared/diffed file tokens are disjoint into
collision-free sub-groups (`cohesion-split` reason rows), hub carriers (tokens
claimed by ≥3 lane-mates) staying serialized; hub isolation stays measured,
default-off. Read the unit doc for the Specs (S1–S4), the Tasks (P1–P6), the
Obligations (OB1–OB4) and the evidence carrier. Scope boundaries are the unit
doc's `## Non-goals`, referenced, not restated here.
