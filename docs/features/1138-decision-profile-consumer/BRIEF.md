# BRIEF — 1138-decision-profile-consumer

The reviewer brief the design step owns (owner:
`skills/unit-lane/references/DESIGN.md` § Fixed output contract) — restates the
questions and their resolutions so a reviewer never re-derives them.

## Asked

| Asked | Resolution |
|---|---|
| (no owner questions — the pre-spec recorded `questions: none`) | The issue was a design-ready brief; every claim settled at tier-0 provenance (sources.md INV-001…INV-017) |
| D1 (Decide for me) — donation transport | The embed analog's env channel: the runner process cannot read the Pi host's `Symbol.for` registry (INV-006); the embed donation ships its data over env (INV-007). Registry-IPC and resolved-layer merge both hit the same process hole |
| D2 (Decide for me) — env vocabulary names | `AGENTIC_WORKFLOW_SIGNAL_{BASE_URL,MODEL,API_KEY}` — collision-free in the tree (rg receipt in decisions.md), mirrors the `AGENTIC_WORKFLOW_DOC_EMBEDDINGS_*` family, named nearest the consumer. Owner-correctable assumption |
| D3 (Decide for me) — operator-config precedence check location | pi-core's planner reads the unified config's `decisions` section via pi-core's `loadConfig`-shaped read (INV-009/010) — no host import, no new dep direction |
| D4 (Decide for me) — apply-site shape | qdiv0-only apply site (the sole registered donation); no nan decision donation — no product ask, and adding one is a scope grow the issue forbids |
| D5 (Decide for me) — both-absent behavior | Unchanged UNCONFIGURED degradation; the UNCONFIGURED detail line names which source answered; no new cause coined (IR6) |
| D6 (Decide for me) — operator-facing copy | One detail line per process (the embed analog's mirror); the settings-console decision-donation rows are `## Future` |
| D7 (plan, decide-for-me) — planner module home | New `packages/pi-core/src/config/decision-materialization.ts` mirroring `embed-profile.ts`'s module granularity; the barrel re-exports it; the crate reader imports only the env names |

## Standing constraints the review reads

- S6 is cited, never re-implemented: registration refusal is unit 1109's shipped surface; O5 is the regression check (`n/a` with evidence).
- The donation path is additive: `resolveDecisionProvider` keeps its contract; the consumer-switch path is untouched; no `decisions.consumers.*` default changes.
- No vendor identity in pi-core (the byte-scan gate grows a `qdiv0` row); the donated data stays in the companion.
- Precedence order everywhere: operator config > donation (env fallback, credential-gated) > absent.
