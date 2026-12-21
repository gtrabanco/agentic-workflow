---
"@gtrabanco/agentic-workflow": patch
"@gtrabanco/agentic-workflow-schema": patch
"@gtrabanco/pi-agentic-workflow": patch
---

fix(batch-scheduler): rehearse co-live lane branches with headless git merge-tree (issue #866)

The batch planner rehearses every pair of live lane branches with `git merge-tree --write-tree` and emits one additive `lane-probe` finding per conflict, naming both partner issues, the conflicting paths and the recommended merge order (the lower-numbered issue first). A clean pair is reported in the human summary, and a pair whose branch tip cannot be resolved, whose root is not a repository or whose merge call fails degrades by name (`unavailable-git-rehearsal-*`) instead of skipping silently. The finding code lands in the schema package's `BATCH_FINDING_CODES` and its JSON Schema twin; no field is added, so `batch-plan@4` stays. The probe is findings only: no branch written, no commit, no model.

The same findings pass stops reporting a `cycle` for a wait that only sits behind an in-flight unit: a direct or transitive in-flight wait is a blocked state, while a genuine loop and anything downstream of it stays reported.
