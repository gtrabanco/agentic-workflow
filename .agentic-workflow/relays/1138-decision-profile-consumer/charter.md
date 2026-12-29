# Charter — 1138-decision-profile-consumer

Goal: deliver unit `docs/features/1138-decision-profile-consumer/SPEC.md` — the
consumer of the unit-1109 decision-profile donation seam: a fail-closed,
shadow-first materialization analog of the embed pair that routes a
donation-registered decision profile into `signal run`'s provider resolution
when operator config is absent and the credential is present.

The finish line is the unit doc's **Acceptance criteria** section (AC1–AC7),
hashed at triage
(`ac-hash: 2281345e20f3e66ca32a23877f466799253e0663cc135123fd6845d2fa1c30a0`
frontmatter): https://github.com/gtrabanco/agentic-workflow/issues/1138

Forge dependency note: this unblocks #1124's AC5 partial delivery — that issue's
`blocked-by` relation names #1138.

Scope boundaries, requirements, tasks, gates and evidence live in the unit doc
(`## Non-goals`, `## Tasks` P1–P4, `## Triaged steps`, `## Log`) — never here.
Owner decisions recorded so far: `docs/features/1138-decision-profile-consumer/decisions.md`
(D1–D9: env-channel transport and the `AGENTIC_WORKFLOW_SIGNAL_*` vocabulary,
pi-core planner reads the unified decisions section, qdiv0-only apply site, no
new degradation cause, one detail line per process, planner module
`decision-materialization.ts`, relay legs chosen 2026-12-28).
