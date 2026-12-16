# decisions.md — 963-relay-crate-ownership

Append-only. Questions asked of the owner, each with its resolution; owner
decisions and their authority. A correction appends a new row, never rewrites
one.

The eleven owner decisions below were **pre-registered in issue #963 itself**
(§Decisions recorded here, plus five owner review passes in the comments,
2026-12-14T16:48Z–18:30Z) so the design/plan steps face zero owner questions.
They are recorded here as their receipt carrier — the issue is the owner
answer's source, each row cites where in it the decision lives — never a
re-derivation. The scope cells are `unit-only` unless the row says otherwise:
D5 and D2 change shipped defaults and published contracts, recorded as such.

open-questions@1
id | date | type | question | blocks | search-receipt | options | route
none — no questions: every claim was settled by provenance (the tree reads in `sources.md`) or by an owner answer already on record (issue #963's body and its five owner review passes)

## The owner's pre-registered decisions (issue #963, 2026-12-14)

| id | date | kind | decision | authority | receipt | scope |
|---|---|---|---|---|---|---|
| D1 | 2026-12-14 | decision | Our tool is called `agentic_workflow_dispatch_relay` (the namespace's `agentic_workflow_*` convention, issue #274). It handles OUR Relay packets (the ones the workflow creates under `.agentic-workflow/relays/`). pi-relay's `dispatch_relay` keeps handling everyone else's packets; both coexist, nothing collides. | human-owner | issue #963 §Decisions D1 + comment 2026-12-14T16:56Z (naming decision) | unit-only |
| D2 | 2026-12-14 | decision | Session metadata: ONE namespace — `@jmfederico/pi-relay:workflow@1` (pi-web's namespace root + our `workflow@1` sub-namespace beneath it), carrying leg, kind, tier, model, thinking, transport, packet path. We never write pi-relay's v1 schema and never maintain their panel contract; discoverability rides their root, ownership stays ours. | human-owner | issue #963 §Decisions D2 + comment 2026-12-14T18:30Z (owner pass 3: namespace derivation) | unit-only |
| D3 | 2026-12-14 | decision | "Store" = where background subagent runs keep their records on disk (`~/.pi/agent/subagents/<runId>/`), owned by the already-installed subagents layer which allows exactly one manager per process. Our relay tool reuses that running layer (a shared handle from `subagents-entry.ts`), never creates its own; a leg is a subagent run whose record carries our identity fields. | human-owner | issue #963 §Decisions D3 + comment 2026-12-14T18:01Z (plain-terms rewrite) | unit-only |
| D4 | 2026-12-14 | decision | The `pi-agentic-workflow` extension file's per-command routes (`commands.execute-phase`, `commands.review-change`, …) decide each leg's model and thinking — exactly what the tier resolution does today. Only an explicit per-call argument overrides that (the escape hatch that already exists). | human-owner | issue #963 §Decisions D4 + comment 2026-12-14T18:01Z (owner pass 2 correction) | unit-only |
| D5 | 2026-12-14 | decision | `relay.seam` gains `relays` (new default) and `never`: decided values execute by code, no question; `ask`/`inline` keep the shipped #722 behavior. This finishes the part #722 scoped and did not build (its own non-goals line deferred it). No host-level consent is removed — whatever consent the host requires per dispatch still applies. | human-owner | issue #963 §Decisions D5 + comments 2026-12-14T17:01Z/17:04Z/18:01Z (three passes; final vocabulary `relays`) | unit-only |
| D6 | 2026-12-14 | decision | Transport resolution, exactly as the owner defined it: if the project has consented a transport extension, use it; otherwise if running inside pi-web, use pi-web's session dispatch; otherwise use subagents. That ordering IS `auto`, the default. Explicit `subagent`/`pi-web` values exist only to pin (and skip the probe). | human-owner | issue #963 §Decisions D6 + comment 2026-12-14T17:13Z + comment 2026-12-14T18:01Z (simplified to the owner's rule) | unit-only |
| D7 | 2026-12-14 | decision | A third-party transport is just another project extension (#859's contract: same folder, descriptor, consent switches, lifecycle). Nothing new to build for one to plug in; the only new code is the probe asking each registered transport "can you dispatch this?" and recording the answer. | human-owner | issue #963 §Decisions D7 + comments 2026-12-14T17:13Z/18:01Z | unit-only |
| D8 | 2026-12-14 | decision | The session name is composed and owned by us: `Leg <leg> (<kind> · <tier>) – Relay <name>`, built once in the crate, clipped to 60 characters, used as-is on whichever transport runs the leg. | human-owner | issue #963 §Decisions D8 | unit-only |
| D9 | 2026-12-14 | decision | The handover prompt stays short and pointer-shaped — goal, packet paths, one-line instructions; no running summary, no reconstructed history. Evidence: MSR/Salesforce ICLR 2026 multi-turn degradation (39%), lost-in-the-middle position bias, context-rot thresholds — the measured mitigations are exactly the Relay method (fresh context, state outside the conversation, compact pointer). Both transports carry the same composed prompt (suite-pinned). | human-owner | issue #963 §Decisions D9 + comment 2026-12-14T18:30Z (owner pass 3 evidence) | unit-only |
| D10 | 2026-12-14 | decision | Nothing changes in the receipts: unit doc evidence rows, gate marks, review receipts are identical inline or by legs. Only additions: one line in the packet log naming the transport, one field in the dispatch output. Relay changes who runs the phases, not the delivery contract. | human-owner | issue #963 §Decisions D10 + comment 2026-12-14T18:01Z | unit-only |
| D11 | 2026-12-14 | decision | Version discipline: schema vocab + config with parity-gate bump; pi changeset minor (the default move is the behavior change, in the release note); crate suite red-first (IR4). Same release path as every other package and skill — nothing special. | human-owner | issue #963 §Decisions D11 + comment 2026-12-14T18:01Z (simplified) | unit-only |

## Assumptions

- none — the pre-spec earned `questions: none`; no cheap default was taken.

## Planned-consumer promises

```text
residual-promise@1
surface | consumer | date | owner
`docs/ROADMAP.md § Features row 963` | unit:docs/features/963-relay-crate-ownership | 2026-12-16 | unit-lane plan P8 (release settle)
`@jmfederico/pi-relay:workflow@1` metadata namespace | unit:docs/features/963-relay-crate-ownership (relay check's identity reader, the conductor's leg reconciliation) | 2026-12-16 | unit-lane plan P4 (the metadata writer's first consumer is the tool's own resolution path)
```
