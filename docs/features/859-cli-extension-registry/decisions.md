# 859-cli-extension-registry — decisions

Append-only `open-questions@1` rows; a row never edits, it appends its
`decision`. Grammar owner: `skills/orchestration-envelope/references/TURN_CONTRACT.md`.

```text
open-questions@1
open-question | search-receipt | options | decision
```

| open-question | search-receipt | options | decision |
|---|---|---|---|
| Q1: How should the unit execute — Relay legs or inline `/execute-phase`? | `unit-route --triage 859` printed `relay: bootstrap-needed` + `relay-seam: ask` (E3, SPEC `## Triaged steps`) | relay legs · inline · relay delegated | **Relay legs** — owner's answer, 2026-12-07 (form `a19854af`). Packet `.agentic-workflow/relays/859-cli-extension-registry/`, legs 1–6 = P1–P6, leg 7 = coherence review |
| Q2: Where do extensions declare themselves? | `ls .agentic-workflow` — carriers live there; `docs/workflow/CONFIG.md` § Files and scopes owns the config mechanics (#427) | disk dir + config consent · config-only · disk-only incl. consent | **Disk dir + config consent** — `.agentic-workflow/extensions/<name>/` with the unified config base section holding enablement/consent. Owner's answer 2026-12-07 |
| Q3: Which package owns the versioned, typed contract? | `packages/agentic-workflow-schema/package.json` exports map + `dist/index.d.ts` observed; the crate ships no exports and no TS | schema package owns types · hand-maintained `.d.ts` in the crate | **Schema package owns the types** — descriptor contract, envelope types, validation; the crate re-exports typed. Owner's answer 2026-12-07 |
| Q4: Does this unit also widen the pi `agentic_workflow_run` tool surface? | issue #859 §Proposed shape 6 ("Compose with the platforms… #802's factory") | defer to #802 · include the pi tool now | **Deferred to #802's composition** — no second ad-hoc schema pass in this unit. Owner's answer 2026-12-07 |
| Q5: What ships as the first extension consumer? | issue GOs; issue §Proposed shape 1 ("a `command` — a new subcommand") | core only · core + one in-repo consumer | **Core + one in-repo consumer** — the demo extension plus one dogfooding consumer of the registry in this unit. Owner's answer 2026-12-07 |
