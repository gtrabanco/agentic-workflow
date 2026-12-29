# Architecture

> Stub. Document **your** chosen architecture here. The workflow is
> architecture-agnostic — it respects whatever you write, it does not impose a
> pattern.

## Pattern

The distribution is a **host-neutral core with thin host adapters** (unit 1109).
`@gtrabanco/pi-core` carries everything that is the same in every host — routing,
the conductor, the guards, config, state flow, telemetry, and the `capabilities@1`
manifest. A host adapter (`@gtrabanco/pi-agentic-workflow` today; Pi Roam, CLI
and web planned) imports the core and adds only its own leaves. The arrow never
reverses.

## Modules / layers

| Module / layer | Responsibility | May depend on | Must NOT depend on |
|---|---|---|---|
| `packages/pi-core` | the host-neutral core: routing, conductor, guards, config, stateflow, telemetry, the `capabilities@1` manifest, the donation seams | `@gtrabanco/agentic-workflow-schema` (vocabularies), the crate's documented deep imports | any host (`@earendil-works/*`, `pi-tui`, a sibling adapter) |
| `packages/pi-agentic-workflow` | the Pi classic adapter: the extension entry, the pi-tui settings picker, the subagent wiring, the session-title factory, the prompt/skill bundle | `@gtrabanco/pi-core`, `@earendil-works/pi-coding-agent`, `@earendil-works/pi-tui` | (any host it declares as a peer) |
| `packages/agentic-workflow-schema` | the versioned machine contracts, the closed vocabularies, the JSON Schema projections (incl. `capabilities@1`) | — (dependency-free) | the core, the adapters |
| `packages/agentic-workflow` | the runner crate (the compiled CLI binary, the deterministic gates and sensors) | the schema package | the core, the adapters |
| `apps/site` | the documentation website at agwo.party (Astro + Starlight): a shipped *application* surface, not a package | the repo's doc sources, catalogs and `docs/assets/logo.svg` read at build time | `packages/*`'s runtime code — it reads the catalogs as data, never imports a package |

## Dependency rules (invariants)

The rules that must never be violated:

- the core layer (`@gtrabanco/pi-core`) never imports a host — machine-checked by
  `packages/pi-core/test/core-boundary.test.ts` (ARCHITECTURAL_INVARIANTS `AI-003`);
- a host adapter imports the core, never the reverse; a moved module is never
  copied (IR6);
- the schema package owns every closed vocabulary (`AI-001`); the manifest and
  the host matrix are its consumers (`docs/workflow/HOSTS.md`);
- a `template/` carrier never cites this repository's project-domain state
  (`AI-002`).
- the `./apps/` namespace is separate from `./packages/`: an app (`apps/site`) is
  a shipped surface, not a library — it reads the repo's sources as build inputs
  and never becomes a package or a dependency of one.

For long-lived constraints that apply beyond dependency direction, use the
optional companion `ARCHITECTURAL_INVARIANTS.md`. It records one checkable rule,
its repository evidence, and the authority required to change it.

## Document retention

A unit's carrier is part of the structure this document describes: `legacy`,
`spec-by-reference` and `settled` are the three accepted layouts, and a merged
unit may settle to the third. The procedure — what a settle keeps, the one
eligibility predicate, the byte-bound archive and its restore — is owned by
[`docs/workflow/RETENTION.md`](../workflow/RETENTION.md); this section only
records the rule that a structure change must respect: **a settle removes no
traceability**, so the `## Log` survives verbatim and the trimmable files are
restorable.

A unit written before the provenance stamp (#462) is out of scope for the trimmer
forever. The documented path to make it a candidate is a **provenance re-stamp**
(`agentic-workflow unit-doc <slug> provenance`, which writes the format the
carrier derives), never a synthesized stamp and never a forced settle.

## Diagram

```
<optional: a simple ASCII or mermaid diagram of the dependency direction>
```
