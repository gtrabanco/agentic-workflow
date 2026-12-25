# pre-spec@1 — tla-ts model checking dogfooding (from tracked issue #1053)

```text
pre-spec@1
id: 2026-12-24-tla-ts-model-checking-dogfooding
request: "--from-issue #1053"
shape: feature
elicitor: qdiv0-unlimited-glm (unlimited:z.ai/glm-5.3-flash)
implementer: nan-deepseek (relay execute legs resolve nan/deepseek-v4-flash; coherence-review resolves qdiv0/unlimited:z.ai/glm-5.3-flash)
questions: none — the consolidated issue body, its folded children (#1070, #1054) and the owner's runtime-finding comment (2026-12-20) name the actor, the two models, the scratch-prefix runtime recipe and both pre-declared exits; the CI isolation, annotations and ATTRIBUTION rows are execution sibling #1070's own ACs, so nothing design-owned stays open here
```

| field | value | provenance | receipt |
|---|---|---|---|
| user-scenario | The repository owner runs the pilot, reads the rendered verdict with data in the unit doc, and triages any invariant-violation trace as usual ladder evidence; both exits (violation → triaged, nothing → archived as research) are pre-declared | request | issue #1053 "Expected unit shape": "run npx tla … and render the verdict with data in the unit doc" |
| non-goals | No skill, template, gate, gate-inventory row or distributed contract changes; no runtime dependency in any published package; never a gate; the #1054 runner-server pattern stays out; no scaling claims from the bounded domains | request | issue #1053 "Scope (explicitly bounded)" + "Known limits recorded up front" |
| observation | The two models run through the verifier once as evidence runs (a violation → its step trace; a clean run → its state count); the verdict is rendered with data in the unit doc's Evidence section; nothing is wired into any gate | request | issue #1053 "Expected unit shape" (render the verdict with data in the unit doc) |
| lane-collision | none — the pilot ships new files only (the unit folder, the two model files beside the crate code, a research note), imports the crate read-only and writes no shared crate surface; the batch plan's surface-conflict row naming #1053 collides only on the issue key | repository | docs/ROADMAP.md:328 — row 1053 (tla-ts-model-checking-dogfooding) has no active sibling on the unit's new paths (all new files; imports crate read-only) |
| reversibility | Reversible — undone by reverting its own diff: new files plus docs; no dependency enters the workspace lockfile or any package's dependencies, no lockfile change lands | repository | docs/ROADMAP.md:328 (row 1053 scope line) + issue #1053 "Scope (explicitly bounded)": models live as separate files beside crate code as evidence, never a gate or dependency |

## Bounded gaps carried, never asked

- CR modifier hygiene: the models read crate modules whose exports the crate already pins; no crate surface changes.
- The verifier version is pinned by the issue itself (`tla@0.0.23`, MIT); one-off install, never a workspace dependency.
