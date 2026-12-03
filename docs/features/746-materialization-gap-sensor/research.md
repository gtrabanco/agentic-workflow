# Research — 746-materialization-gap-sensor

The issue carried its own research (verified by the owner, 2026-11-27): the
context and the upstream precedent are consumed here, not re-derived.

**Upstream concept, verified against its own history.**
[CodelyTV/agent-harness `/deterministify`](https://github.com/CodelyTV/agent-harness/blob/main/.agents/skills/deterministify/SKILL.md)
(born 2026-11-17) — statement as the unit, written-vs-mined evidence, a
mechanism ladder ending in the project's own tools, a baseline that only
shrinks with a proven red/green per rule, one ask with cards then zero
questions. Its churn teaches the negative half: the per-mode alias skills
(`docs-to-rules`, `code-conventions-to-rules`) lived **3 days**
([issue #11](https://github.com/CodelyTV/agent-harness/issues/11)) — a skill
per mode is surface, never adopted here. Adopted for this unit: the
**exact-or-skip** admission rule (Sadowski 2018 — a rule that guesses dies at
~10%) and the sensor + lane split (the converter is never a new shipped skill).

**Theory the design cites, already vetted by the issue.**
Sadowski et al., *Lessons from Building Static Analysis Tools at Google*
(CACM 2018) — exact-or-skip as the admission criterion. Anthropic guidance —
prose is advisory, deterministic carriers are not. Distefano 2019 — diff-time
70% fix rate vs batch 0% governs **where candidates land** (the lane, at the
finding, not a bulk sweep), not how they are found.

**Repo-side confirmation (the gap is real).**
`AUDIT_DIMENSIONS.md`'s dimension table names no skill-candidate camera and no
unmaterialized-convention camera (INV-003); `DESIGN.md` carries no emission
rule (INV-008); `journal-corpus@1` and the `finding-route@1` machinery are in
place to build on (INV-004, INV-005). No further external research is owed —
the options below are recorded in `decisions.md` and the design's batched ask,
per `RESEARCH.md`'s cheap-tier shape.
