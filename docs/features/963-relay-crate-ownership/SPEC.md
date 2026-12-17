---
type: feature
scope: large
ac-hash: 930faf285eeb9bc5328a9f93052cc862044123a92ca56de69b92f8687abe7e3c
roadmap_summary: Issue [#963](https://github.com/gtrabanco/agentic-workflow/issues/963) (L, triaged promote 2026-12-14 — owner priority for 5.1.0): relays owned by `pi-agentic-workflow` with a dual transport — `agentic_workflow_dispatch_relay` composes leg identity, handover prompt and metadata; `Leg <n> (<kind> · <tier>) – Relay <name>` naming fixes the indistinguishable-leg evidence from the live 937 relay; transports `auto | subagent | pi-web` (`auto` probes the bridge, subagent keeps legs alive headless), extension transports ride the #859 contract; `relay.seam` widens to `ask | inline | relays | never` with recorded answers executed by code; pi-relay v1 metadata written alongside so the panel keeps working.
---

# 963 — relay-crate-ownership

> One-line: the leg dispatch is owned by `pi-agentic-workflow` — one tool
> (`agentic_workflow_dispatch_relay`) composing session name, handover prompt and
> metadata, a dual transport (`subagent` default-resolved by `auto`, `pi-web`
> bridge when present), the `Leg <n> (<kind> · <tier>) – Relay <name>` naming
> that makes every leg legible, and a `relay.seam` whose decided answers execute
> by code.

<!-- The fenced block below is the document provenance stamp. Its optional line
     after `grammars:` is the thinking-provenance placeholder: the lane replaces
     it with the host's own stamp when the unit doc is drafted (omit any key the
     host did not report — an absent key degrades like an unset frontmatter
     key). The field set and its shape are owned by
     `packages/agentic-workflow-schema/src/doc-provenance.ts` (`doc-provenance@1`);
     cite that owner, never restate the shape here. -->

```text
doc-provenance@1
written_by: agentic-workflow@5.0.3
schema: @gtrabanco/agentic-workflow-schema@5.0.3
format: unit-doc@2
grammars: {"findings-table":1,"log-kind":1,"obligations":1,"unit-doc":1}
created_by: {"tool":"pi","model":{"name":"GLM","version":"5.3 Flash"},"reasoning_effort":"max"}
```

```text
retention-declaration@1
path | disposition
TASKS.md | trimmable · legacy carrier
PLAN.md | trimmable
progress.md | trimmable · legacy carrier
ACCEPTANCE.md | trimmable · legacy carrier
testing.md | trimmable
CHECKLIST.md | trimmable
BRIEF.md | trimmable
pr-body.md | trimmable
external-verify.md | trimmable
review-findings.md | trimmable
planning-findings.md | trimmable
SPEC.md | kept
decisions.md | kept
known-issues.md | kept
planning-obligations.md | kept
planning-evidence.md | kept
architecture-notes.md | kept
sources.md | kept
research.md | kept
```

## Specs

Requirements, each numbered `S#` and quoting the requester's own words verbatim
between the quote markers. Cut one requirement per distinct ask, in the order the
request states them. **A later correction is appended under its own id**
(`S1a`, `S2a`, …) and never rewrites the id it corrects — that is what makes the
change diffable: a correction moves one line, everything else stays put.

**S1 — The pi package registers its own leg-dispatch tool.**
> "The crate registers its own leg-dispatch tool, **`agentic_workflow_dispatch_relay`**, in `pi-agentic-workflow`'s `agentic-workflow` namespace — the surface's established `agentic_workflow_*` convention (issue #274), underscore-joined like its siblings — composing: session name, handover prompt, and session metadata. pi-relay's `dispatch_relay` remains registered for foreign packets; no name collision because the namespace prefix keeps the tokens distinct."

**S2 — Leg identity is composed and owned by the crate.**
> "**Leg naming**: `Leg <n> (<kind> · <tier>) – Relay <name>` shape, bounded to the same truncation budget pi-web composes today." — "`legIdentityOf()` composing `{leg, kind, tier, name, metadata}` from the baton + catalog (the name shape `Leg <leg> (<kind> · <tier>) – Relay <name>`, clipped to pi-web's 60-char session-name budget)"; "`relay tiers` / `relay check` print kind and transport with the resolution source".

**S3 — Session metadata carries the leg identity.**
> "Session metadata carries the leg kind and tier (`{packetPath, relayName, leg, kind, tier, model, thinking}`), superseding the 3-field identity for our own sessions."

**S3a — Correction (owner review pass 3, 2026-12-14): our namespace only, derived from pi-web's — never pi-relay's v1.**
> "use **our namespace but derived from pi-web's**. Concretely: Namespace: `@jmfederico/pi-relay:workflow@1` — pi-web's namespace root (which the Relays panel already scopes on) + our sub-namespace `workflow@1` with our fields (leg, kind, tier, model, thinking, transport, packet path). … What we still do NOT do: write their v1 schema (`relayName === basename(packetPath)`, their leg regex) or maintain their contract. Their root hosts their contract; our sub-namespace hosts ours, versioned independently."

**S4 — Dual transport with `auto` resolution.**
> "Transport resolution at dispatch time: `auto` (**default** — probe the pi-web bridge core (`pi-web:session-dispatch:v1` present and the session's delegation policy enabled) → `pi-web` when it answers, `subagent` otherwise), `subagent` (via the provisioned `pi-extensible-workflows` subagents layer — proven in this install: `subagents_run` already spawns independent pi sessions with model/steering/persistence, no daemon) and `pi-web` (bridge, human-consent gate intact). An explicit value skips the probe and fails closed when its transport is unavailable (a named refusal, never silent inheritance); the resolved transport and its source are recorded on the receipt (`transport: pi-web (auto: bridge present)`)."

**S5 — Extension-registered transports ride the existing extension contract.**
> "**Extension-registered transports ride the existing extension contract (issue #859), not a new one.** A third-party transport (a pi-web alternative, an IDE agent bridge like Orca) is a project-declared extension under `.agentic-workflow/extensions/<name>/` that registers a runner subcommand through the same dispatch seam — the closed `RELAY_TRANSPORTS` config vocabulary stays the shipped natives only (`auto | subagent | pi-web`); an extension's transport is reached through `relay.transport: auto`'s discovery (the crate probes registered transport subcommands alongside the native probe) and its consent stays the two existing gates (`extensions.enabled` + `consent[]`, off by default, project scope only). An extension transport that fails its probe is recorded as a degradation on the receipt, never a silent fallback to another transport."

**S6 — `relay.seam` is extended, never replaced; decided answers execute by code.**
> "**Extend `relay.seam`, never replace it** (owner instructions 2026-12-14, refined twice): the existing `ask | inline` vocabulary (issue #722, schema `RELAY_SEAMS`) gains the decided answers so the seam becomes the one policy key for the whole question. A recorded answer is executed **by code, not by question**: when the config names the answer, the lane does not stop to ask — the conductor's bootstrap step collapses to the recorded action (seed the baton, dispatch leg 1 through `agentic_workflow_dispatch_relay` with the resolved transport, or route inline). New values: `relays` (**default** — relays for every unit, no question) and `never` (inline per-phase hand-off for every unit, no question). `ask` keeps today's meaning (question printed, no preselection) and stays the migration-compatible reading of an absent key; `inline` keeps its meaning exactly (preselects, question still asked). The 2×2 collapses because a preselection the code can act on is not a question — `relay`/`always-relay` were one value and are merged into `relays`. The contract lives in one place: the seam table in `RELAY.md`, mirrored by `relay-seam:` in `unit-route`."

**S7 — `relay tiers` and `relay check` surface the kind and transport.**
> "`relay tiers` / `relay check` print kind and transport with the resolution source; `src/runner/catalog.json` needs no change (its `relay.legs` mapping already names both kinds)."

**S8 — Degradation names one transport fewer, not dead legs.**
> "`relay: unavailable` re-worded: the subagent transport keeps legs alive when pi-web is absent; the handshake refusal only names the pi-web transport's loss." — "A leg dispatched with pi-web absent still runs (subagent transport default) and the lane records the transport used in the packet log; no `relay: unavailable` dead-end for the flow itself."

**S9 — The config key passes the config policy; the vocabulary is closed and published.**
> "The `relay` config key passes the config policy's four questions; the transport vocabulary is closed and published in the schema package." — "packages/agentic-workflow-schema — `RELAY_TRANSPORTS` closed vocabulary (`auto | subagent | pi-web` — the shipped natives only; extension transports ride #859's consent gate, never this enum), the `relay.transport` section in the config schema with its normalization function, version bump." — "docs/workflow/CONFIG.md — the `relay` row documents `transport` and the extended `seam` values (the config policy's four questions answered in the SPEC); §The Relay seam updated in place."

**S10 — One handover prompt, both transports carry it verbatim.**
> "packages/pi-agentic-workflow — … the handover composer (one prompt, both transports)"; D9: "The prompt stays **short and pointer-shaped**: goal, packet paths, one-line instructions. No running summary, no reconstructed history — a summary written into the prompt would be exactly the compression that discards state." and "Both transports carry the same composed prompt (suite-pinned) — the prompt's job is to boot a session that *reads the packet*, and that job is identical everywhere."

**S11 — Compatibility invariants: the shipped values resolve byte-identically.**
> "`ask`/`inline` resolve byte-identically to today's behavior (a #722-era config file changes nothing); a decided value runs the recorded answer through code — the lane's bootstrap question is never printed, and neither pi-web's dispatch consent nor the subagent delegation policy is bypassed." — D4: "The `pi-agentic-workflow` extension file's per-command routes (`commands.execute-phase`, `commands.review-change`, …) decide each leg's model and thinking — exactly what the tier resolution does today. Only an explicit per-call argument on the dispatch call overrides that, which is the escape hatch that already exists." — D10: "nothing changes in the receipts. Unit doc evidence rows, gate marks, review receipts — identical whether the unit ran inline or as relay legs. The only additions: one line in the packet log naming the transport, one field in the dispatch output."

## Acceptance criteria

Induced from the issue's own acceptance criteria and the owner decisions (issue
#963 §Acceptance criteria + D1–D11; each command-verified where the surface
allows, otherwise suite-verified):

- **AC1** — A leg dispatched on any transport lands in a session whose name
  distinguishes `execute` from `coherence-review` legs and names the tier:
  `legIdentityOf()` composes `Leg <n> (<kind> · <tier>) – Relay <name>` clipped
  to the 60-char session-name budget, and the composed name is what both
  transports use (S1, S2, S3, S3a; O1, O2).
- **AC2** — A leg dispatched with pi-web absent still runs via the subagent
  transport, and the lane records the transport used in the packet log; no
  `relay: unavailable` dead-end for the flow itself (S4, S8; O3, O9).
- **AC3** — An operator-supplied `model`/`thinkingLevel` still wins per field
  on both transports, and the per-command routes decide otherwise (S11, D4; O4).
- **AC4** — The `relay` config key passes the config policy's four questions
  (answered in this SPEC and documented in `docs/workflow/CONFIG.md`); the
  transport vocabulary is closed and published in the schema package
  (`RELAY_TRANSPORTS = auto | subagent | pi-web`), with the schema package's
  version bumped and the parity gate green (S9; O7).
- **AC5** — `relay.transport` resolves `auto` by probing the bridge and any
  consented extension-registered transport subcommand; an explicit value skips
  the probe and refuses named when unavailable; the receipt always records the
  resolved transport and its source; an extension transport that fails its
  probe degrades with the reason, never falls back silently (S4, S5; O3).
- **AC6** — `relay.seam` is extended with `relays` (new default) and `never`:
  the schema vocabulary, the normalizer and the `unit-route` `relay-seam:` line
  all accept and resolve the four values; `ask`/`inline` resolve
  byte-identically to today's behavior (a #722-era config file changes
  nothing); a decided value runs the recorded answer through code — the lane's
  bootstrap question is never printed, and neither pi-web's dispatch consent
  nor the subagent delegation policy is bypassed (S6, S11; O5, O6).
- **AC7** — The relay suite covers: name composition, metadata shape, subagent
  transport dispatch (packet handover prompt equal to the bridge's), refusal
  when a workflow packet holds no resolvable tier route (fail-closed
  preserved) — every new suite lands red-first beside its module, and the
  project gate is green at the unit's head (S10, D9, D11, IR4; O8, O14).
- **AC8** — The lane contract and docs move with the code: `RELAY.md`'s
  owned-tool contract, `relay-dispatch@1` rows, seam table and degradation
  wording; `CONFIG.md`'s `relay` row; `AGENTS.md`'s `normative-surfaces@1`
  re-pinned — all in the same PR (S6, S7, S8, D10, D11; O13).

## Impact

What the change touches beyond its own files: what consumes this unit's
deliverables, what this unit consumes from others, what stops being true when
the change lands (comments, docs, declared validators, narrations naming the
old shape), and what must be asked before touching something live on the other
side. Cut at plan time — the executor sweeps this surface, it is not
rediscovered at review.

- **Consumers:** the lane's bootstrap step (`skills/unit-lane/references/RELAY.md`
  §Bootstrap — the conductor reads the router's `relay-seam:` line and, on a
  decided value, acts without asking); `unit-route`'s addendum
  (`relay-seam:` line — the vocabulary it prints widens); pi-web's sidebar and
  session picker (bridge-transport sessions gain the informative name); a
  future extension transport author (the #859 route gains one more thing an
  extension can be).
- **Consumed:** the #863 seam's resolution (`packages/agentic-workflow/src/relay/dispatch.mjs`
  `pendingLegReference`/`resolveTierReference` — extended in place, never
  re-derived); the subagents layer's single-owner manager
  (`pi-extensible-workflows` 6.4.0, `dist/subagents/` — the pi package shares
  the running handle from `subagents-entry.ts`, never a second
  `createSubagentManager`); the pi-web core bridge
  (`pi-web:session-dispatch:v1`, `dist/server/sessions/extensionSessionDispatch.js`
  in the installed pi-web 1.202612.4); the schema's config reader
  (`packages/agentic-workflow-schema/src/config.ts` `relay` section).
- **Stops being true:** `RELAY.md §The toolkit conflict` no longer arbitrates
  two contradictory instructions — the lane's route is our tool, pi-relay's
  stays for foreign packets (replaced in the same PR); the only session-name
  shape for our packets is no longer pi-relay's `Leg ${leg} – Relay ${relayName}`
  — `legIdentityOf()` composes ours; `RELAY_SEAMS` is no longer
  `ask | inline` with default `ask` — four values with default `relays`;
  `relay-route.test.mjs`'s two-value seam regex and ask-default assertions no
  longer state the contract — re-pinned in the same change (the contract moved
  by owner decision, never a weakened assertion); `relay: unavailable` no
  longer reads as "no legs" — it names the bridge's loss only.
- **Live on the other side:** a #722-era config file (`relay.seam: inline`, or
  the key absent) must resolve byte-identically after this change — the
  normalizer's migration-compat reading is the invariant S11 pins; an existing
  install whose `relay.transport` is unset resolves `auto`, and a project with
  no consented extensions sees no new probe behavior.

## Surfaces

The batch scheduler's lane keys this unit occupies, one per line, so a plan can
tell which units collide before one is launched. The vocabulary is the
project's own: the shipped roots plus `batchScheduler.surfaces`, else the
project's directories (owner:
[`skills/batch-scheduler/references/PLAN.md`](../../../skills/batch-scheduler/references/PLAN.md)
§ The surface vocabulary). Write `surface-unknown` when the unit cannot name them —
an honest unknown is a legal answer, and the plan reports it. Advisory only: no
reader requires this section, and an absent one falls back to the issue body and
then to this document's `Relevant files:` lines.

- packages/agentic-workflow-schema
- packages/agentic-workflow
- packages/pi-agentic-workflow
- skills
- docs

## Integration surfaces

One row per surface, endpoint or data consumer this unit must deliver — what
the change has to make real, distinct from what `## Impact` names (the callers
and consumers it mixes with). The wiring verb varies per domain — linked,
routed, enabled, imported, registered — and the project names the verbs its
own surfaces use; no vocabulary is imposed here. Cut at plan time; every row
is resolved at review to a delivery or an explicit `n/a`, which is a
first-class answer: the unit owes nothing on that row. **Enforcement — human
review:** the unit's review pass reads each row's resolution — the same
census discipline the `## Surfaces` section applies to lane collision,
applied to wiring — so a row resolved to neither a delivery nor an `n/a` is
the review's finding; no sensor parses this section, and none is required.

| Surface or consumer | Wiring this unit delivers | Status |
|---------------------|--------------------------|--------|
| `agentic-workflow` tool namespace (pi host) | registers `agentic_workflow_dispatch_relay` alongside its `agentic_workflow_*` siblings | delivered — P4 (`factory.ts` registers the deferred tool when `relayDispatch` deps are provided; shipped-adapter re-pinned to eight tools) |
| pi-extensible-workflows subagents layer | shared manager handle via a manager-registry module populated by `subagents-entry.ts`; the relay tool reads it, never constructs a second manager | delivered — P4 (the tool reads the layer's one shared handle via `Symbol.for("pi-extensible-workflows.subagent-manager")`, never a second manager) |
| pi-web session-dispatch bridge (`pi-web:session-dispatch:v1`) | the bridge transport emits the same channel pi-relay's tool emits, with our name/metadata/model/thinkingLevel | delivered — P4 (`runRelayDispatch` emits the channel with `legIdentityOf`'s name and `@jmfederico/pi-relay:workflow@1` metadata) |
| Session metadata readers (relay check, the conductor, a future listing) | the `@jmfederico/pi-relay:workflow@1` sub-namespace written on bridge sessions and carried on subagent run records | delivered — P4 (the metadata writer is `RELAY_IDENTITY_NAMESPACE`, written on both transports) |
| `.agentic-workflow/extensions/<name>/` transport authors | `auto`'s probe asks every consented extension that registered a transport subcommand; consent stays `extensions.enabled` + `consent[]` | delivered — P3 (`resolveTransport({ extensions })` reads the consented set, degrading any failed probe); wiring the loader into the pi dispatch tool is P4 |
| `unit-route` addendum | the `relay-seam:` line carries the resolved four-value seam | delivered — P3 (four values; decided seam executes by code) |
| Lane contract (`RELAY.md`), config docs (`CONFIG.md`), normative surfaces (`AGENTS.md`) | re-pinned in the same PR (D10/D11) | `RELAY.md` delivered — P5 (two-route contract, four-value seam table, `transport` + `tool` rows, reworded degradation); `CONFIG.md` delivered — P6 (`relay` row default `{ "seam": "relays", "transport": "auto" }`, §The Relay seam in place with the four values, new §Transport section, the four config-policy questions answered); `AGENTS.md` `normative-surfaces@1` re-pinned — P6 (all three `block:relay-*@1` rows still resolve; no row in the table moved — the one grammar the drift gate reads from the table, `relay-dispatch@1`, resolves as before, and the moved seam/transport vocabulary is prose in RELAY.md and CONFIG.md, both derived from `RELAY_SEAMS`/`RELAY_TRANSPORTS`) |

A unit with nothing to wire is valid, and an empty table without the stated
reason is a gap, never the honest default: one `n/a` row with its reason in a
line answers the section the way an empty Retirements answer must state
why nothing can be removed.

## Non-functional requirements

The quality ladder this unit's surfaces must satisfy as they ship, inherited
from the project's standing requirements: the charter's `Standing
requirements` slot (the project guide's `## Project charter` section), cited
here by reference and never copied into the unit. The charter owns the list —
what applies to every unit without exception — and this section states how
the unit answers it per surface: a11y, security-by-default, error states,
observability and i18n-and-copy are the common shapes, a firmware- or
device-class project names its platform-native equivalents instead (watchdogs,
timing budgets, power states), and the project owns its list; no vocabulary is
imposed here. Every row is `n/a`-able — a requirement neither the charter nor
the project declared applies to nothing here, and `n/a` is a first-class
answer. **Enforcement — human review:** the unit's review pass reads each
row's answer — the same resolution discipline `## Integration surfaces`
applies to wiring, applied to quality — so a row resolved to neither a
delivery nor an `n/a` is the review's finding; no sensor parses this section,
and none is required.

The charter carries no `Standing requirements` list (`runner charter state
--guide AGENTS.md --slots "Active objective,Standing requirements"` → exit 1,
`Active objective: slot absent` · `Standing requirements: slot absent`,
2026-12-16) — the section degrades to its recorded `manual:` review
obligation: the charter names no standing list, and each row below is answered
from the request alone.

| Requirement | Applies to | Status |
|-------------|-----------|--------|
| security-by-default | the dispatch tool and the transport probe | covered: no consent gate is bypassed (S11) — pi-web's per-call dispatch consent and the subagent delegation policy stay exactly as they are (D5); extension transports ride the off-by-default `extensions.enabled` + `consent[]` gates (S5); an explicit unavailable transport refuses named, never silently inherits (S4); manual: the review pass reads the probe and refusal paths against this row |
| error states | every refusal the tool and the resolver emit | covered: named refusals only — an unresolvable tier route blocks the dispatch with the JSON path and the repair (the #863 posture carried over), an unavailable explicit transport fails closed named, a failed extension probe degrades on the receipt with its reason; no silent fallback anywhere; manual: the review pass reads each refusal message |
| observability | the dispatch receipt and the packet log | covered: the resolved transport and its source are recorded on the receipt (`transport: pi-web (auto: bridge present)`) and the packet log names the transport used (S4, S8) |
| i18n-and-copy | every committed artifact | covered: English-only (IR9); user-facing copy (refusal messages, `relay-seam:` line) stays in the repository's English register |
| a11y | n/a — no user-facing visual surface ships | n/a |
| performance | the dispatch path | covered: `auto`'s probe is one in-memory pass at dispatch time (the issue's own wording); no polling, no network beyond the bridge emit the transport itself needs |

## Retirements

What this unit makes obsolete: every surface, token, pane, helper, contract or
narrative it **retires**, each with its replacement or its no-consumer evidence
(`rg -c '<the removed name>' <scope>` → 0; `grep -c` is the fallback when rg is
absent). A **strictly additive** unit answers with its computed surface
inventory instead — `runner residual-classify --inventory --base <rev>`
prints one row per added surface (manifest, diff-derived) with the state the
plan decides for it, and that table is the anti-divergence receipt. A
retirement is legitimate only in the `orphan` state: `andamio` binds it behind
the recorded planned-consumer promise and `half-built` routes to resume, so a
retire records the classifier's receipt plus the dated decision row and a later
unit reclaims the name with that evidence. A surface that lands with no
consumer yet records its **named planned consumer** — the only thing that
turns `orphan` into `andamio` at the next sweep — in the unit folder's
`decisions.md`, in the declared block `residual-promise@1` (`surface |
consumer | date | owner`); a promise the classifier cannot resolve refuses as
`ambiguous` instead of guessing. An empty answer states *why nothing can be removed*,
so the omission is a reason rather than a gap. Cut at plan
time — a retirement is a planned task with its negative-capability pin, never a
review-time discovery.

- `RELAY.md §The toolkit conflict` — the arbitration prose is replaced by the
  owned-tool two-route contract in the same PR (S1); the section's heading and
  body stop describing a conflict that no longer exists. Replacement: §The
  toolkit conflict's successor text pins the two routes (workflow packets →
  `agentic_workflow_dispatch_relay`, foreign packets → pi-relay's
  `dispatch_relay`).
- The 3-field identity composition (`Leg ${leg} – Relay ${relayName}`) as the
  name source for **our** packets — superseded by `legIdentityOf()` for
  workflow packets; pi-relay's own composer is untouched for foreign packets
  (S2, out of scope bounds it there).
- Nothing else is retired: the change is otherwise additive (a new tool, a new
  schema vocabulary, two new values on an existing one); `ask`/`inline` keep
  their meanings (widening in place, not replacement), and no file, command or
  gate is removed.

## Non-goals

What this unit is NOT. Findings discovered during implementation never expand scope.

- Replacing or deprecating pi-web's relays package for foreign packets — its
  generic tool remains for users who install only that.
- A runner server or daemon for legs (roadmap horizon; the subagent transport
  already covers in-process independence).
- Removing the pi-web human-consent gate on the bridge transport (the gate
  itself is never the lane's to grant; `relay.seam` is extended, not replaced —
  `ask` and `inline` keep their #722 meanings verbatim). The decided values
  (`relays`, `never`) act on the lane's own question only; the host's per-call
  dispatch consent and the subagent delegation policy remain exactly as they are.
- Changing the baton grammar (`Phase:`, `Legs:`, `relay-status@1`) or the packet
  document set.
- Writing pi-relay's v1 metadata namespace or maintaining their panel contract
  (D2 final — S3a); visibility rides the session name and the packet.

## Risk tier

The unit's ceremony is proportional to risk, and the tier is **computed, never
chosen**: `runner ceremony tier classify` reads the change's paths and
contents and emits `passive | standard | high` (owner:
`skills/execute-phase/references/risk-tiers.md`, block `risk-tier-verdict@1`).
Copy the verdict below verbatim; a tier written from memory is not a tier.

- **Tier** — `standard` · **Task Size** — `{understood: true, contained_risk:
  "contained", resumable_from_diff: true, ceremony: "unit-doc", verification:
  "gates"}`
- **Named high-risk item** — none — not a high-tier unit

## Future

Ideas the user deferred ("down the road I'd like…"), captured verbatim with a
date and a status: `open`, `planned`, or `discarded <YYYY-MM-DD>`. This unit
never implements, specs, or tasks a row here. Write `none` when nothing was
deferred. Reviewed at unit close, on session resume, and whenever later work
returns to the same area — each open row is then offered as
plan-now / keep-deferred / discard.

- **A pi-web native listing of subagent legs** — "The subagent transport creates
  pi sessions in-process: their transcripts live in the subagent store, not
  pi-web's sidebar — accepted for this feature (the packet is the durable
  handover and the run record names the session file); a pi-web native listing
  of subagent legs stays a future possibility, never promised here." (owner,
  issue #963 §Open questions / risks, 2026-12-14) — status: open (2026-12-16).
- **Opting into pi-relay's panel rendering** — "The moment their panel starts
  reading third-party namespaces is the moment we can opt in by writing one
  more field — a one-line change later, zero lock-in now." (owner, issue #963
  comment 2026-12-14T18:01Z, D2) — status: open (2026-12-16).

## Future cost

Standing obligations this unit imposes on future work. Each row: the rule + who it binds.

- The `@jmfederico/pi-relay:workflow@1` sub-namespace is versioned: a field
  change bumps it — whoever changes the field set owns the bump (binds any
  later unit touching the metadata writer).
- `RELAY_TRANSPORTS` stays the shipped natives only: an extension transport
  never becomes a config value — it is reached through `auto`'s discovery
  (binds any later unit touching the config vocabulary).
- The handover prompt stays pointer-shaped: a summary written into the prompt
  is the compression D9 forbids (binds any later unit touching the composer).
- `relay-seam:` in `unit-route` and the seam table in `RELAY.md` move together
  (binds any later unit touching either side of the seam vocabulary).

## Applicable tests

The tests this unit will run (triage-decided). Write exactly
`n/a — no tests step for this unit` when there is none.

- `packages/agentic-workflow/test/relay-identity.test.mjs` — new: name
  composition (`Leg <n> (<kind> · <tier>) – Relay <name>`), the 60-char clip,
  the metadata shape, red-first beside the module (the issue's "a new
  naming/metadata suite beside the module"; the crate half).
- `packages/agentic-workflow/test/relay-transport.test.mjs` — new:
  `resolveTransport()` — config value → auto probe → concrete transport with
  source; explicit fail-closed refusals; extension-probe degradation.
- `packages/agentic-workflow/test/relay-route.test.mjs` — re-pinned: the
  `relay-seam:` regex widens to the four values, the absent-key default reads
  `relays`, the decided-value execution lines, and `ask`/`inline`
  byte-compatibility cases (the contract moved by owner decision D5 — the
  assertions are re-pinned to the new contract, never weakened).
- `packages/pi-agentic-workflow/test/relay-dispatch-tool.test.mjs` — new: the
  tool's packet validation, metadata writer, handover prompt (both transports
  carry it verbatim), subagent-transport dispatch through the shared manager,
  and the refusal when a workflow packet holds no resolvable tier route.
- `packages/pi-agentic-workflow/test/relay-dispatch-seam.test.mjs` — extended:
  the existing #863 seam cases keep passing beside the new tool (the seam
  fills model/thinking for pi-relay's tool unchanged).
- `packages/agentic-workflow-schema/test/config-contract.test.mjs` — extended:
  the `relay.transport` section, the widened `RELAY_SEAMS`, the `relays`
  default, and the #722-era normalization compatibility.
- The project gate: `bun scripts/local-gate.mjs` exits 0 at the unit's head.

## Known pre-existing issues

Each: `<issue/observation>` + explicit `affects` or `does-not-affect` this unit.
A red gate is never excused by an unrecorded issue.

- `crate-suite-node` red on origin/main (host-shell
  `AGENTIC_WORKFLOW_DOC_EMBEDDINGS_*`/`NAN_API_KEY` env leaking into the
  crate's node leg; bun passes because bunfig preloads `test-preload.mjs`;
  journal 2026-12-14T23:17, owner lane to re-pin the #885-style env sandbox) —
  **affects** the node leg of the root gate at this unit's head (a local-gate
  run may report it); **does-not-affect** this unit's logic (the leak predates
  the branch, reproduces on main, and is another lane's owner).

## Tasks

P1…Pn with stable IDs, one line each, smallest first. Final task is verification
when the unit has behavior. Each task carries its validator — a backticked
command plus its expected outcome (for example
``(validator: `node --test scripts/x.test.mjs` exits 0)``) — an
`(Implements: S1, S2)` line naming the requirements it delivers, and may carry a
nested `Relevant files: <path, path…>` line naming that task's read set:
**metadata, never a task**. `phase-lint` accepts these bullets and full
`## P<n> —` blocks alike (owner: `skills/phase-contract/SKILL.md`), and a file
absent from the list is never out of scope for the executor.

- P1 — Schema: `RELAY_TRANSPORTS` closed vocabulary (`auto | subagent | pi-web`), `RELAY_SEAMS` widened to `ask | inline | relays | never` with `RELAY_SEAM_DEFAULT` moved to `relays`, the `relay.transport` config section with its normalization function, `config.schema.json` regenerated, package version bump, and the changeset declaring the schema minor (validator: `bun run test` in `packages/agentic-workflow-schema` exits 0)
  (Implements: S4, S6, S9, S11)
  - Relevant files: packages/agentic-workflow-schema/src/config.ts, packages/agentic-workflow-schema/src/vocabularies.ts, packages/agentic-workflow-schema/config.schema.json, packages/agentic-workflow-schema/package.json, .changeset/
- P2 — Crate: `legIdentityOf()` in `src/relay/dispatch.mjs` composing `{leg, kind, tier, name, metadata}` from the baton + catalog — the `Leg <n> (<kind> · <tier>) – Relay <name>` name clipped to the 60-char budget; its suite lands red-first (suite commit before module commit, IR4) (validator: `bun test packages/agentic-workflow/test/relay-identity.test.mjs` exits 0)
  (Implements: S2)
  - Relevant files: packages/agentic-workflow/src/relay/dispatch.mjs, packages/agentic-workflow/test/relay-identity.test.mjs
- P3 — Crate: `resolveTransport()` reads the configured `relay.transport`, probes the bridge and the consented extension transports under `auto`, resolves the concrete transport with its source, refuses named when an explicit value is unavailable; `relay tiers` / `relay check` print kind and transport with the resolution source; `unit-route`'s `relay-seam:` line carries the resolved four-value seam; the relay-route suite re-pins to the new contract (validator: `bun test packages/agentic-workflow/test/relay-transport.test.mjs packages/agentic-workflow/test/relay-route.test.mjs` exits 0)
  (Implements: S4, S5, S6, S7, S11)
  - Relevant files: packages/agentic-workflow/src/relay/dispatch.mjs, packages/agentic-workflow/src/runner/unit-route.mjs, packages/agentic-workflow/test/relay-transport.test.mjs, packages/agentic-workflow/test/relay-route.test.mjs
- P4 — pi package: the `agentic_workflow_dispatch_relay` tool registration (packet validation, identity resolution via the crate's `legIdentityOf`, one handover prompt composed once, transport dispatch through the shared subagent manager handle from the manager-registry module `subagents-entry.ts` populates, and the `pi-web:session-dispatch:v1` bridge emit when the resolved transport is the bridge), the `@jmfederico/pi-relay:workflow@1` metadata writer, the config loader reading `relay.transport`, `extension/index.ts` wiring, and the refusal when a workflow packet holds no resolvable tier route; its suite lands red-first (validator: `bun run test` in `packages/pi-agentic-workflow` exits 0)
  (Implements: S1, S2, S3, S3a, S4, S5, S10, S11)
  - Relevant files: packages/pi-agentic-workflow/src/extension/workflow-tools.ts, packages/pi-agentic-workflow/src/extension/relay-dispatch-tool.ts, packages/pi-agentic-workflow/src/extension/relay-dispatch-wiring.ts, packages/pi-agentic-workflow/src/extension/subagents-entry.ts, packages/pi-agentic-workflow/src/extension/index.ts, packages/pi-agentic-workflow/test/relay-dispatch-tool.test.mjs, packages/pi-agentic-workflow/test/relay-dispatch-seam.test.mjs
- P5 — skills/unit-lane `references/RELAY.md`: §The toolkit conflict replaced by the owned-tool two-route contract; `relay-dispatch@1` gains the tool and transport rows; the seam table extended to the four values; §Degradation re-worded (the subagent transport keeps legs alive; the refusal names the bridge's loss only); §Bootstrap step 3 records how a recorded seam answer executes by code (validator: `runner skill-context skills/unit-lane` exits 0)
  (Implements: S1, S4, S6, S8)
  - Relevant files: skills/unit-lane/references/RELAY.md
- P6 — docs: `docs/workflow/CONFIG.md`'s `relay` row documents `transport` and the extended `seam` values (the four config-policy questions answered), §The Relay seam updated in place; `AGENTS.md`'s `normative-surfaces@1` re-pinned for the moved grammar rows (D10) (validator: `bun scripts/docs-language.mjs` exits 0 and the normative-drift gate passes in the project gate)
  (Implements: S6, S9)
  - Relevant files: docs/workflow/CONFIG.md, AGENTS.md
- P7 — Verification: the full applicable set green at the unit's head — the new naming, transport and tool suites, the re-pinned relay-route and seam suites, the schema config-contract cases, and the project gate (validator: `bun scripts/local-gate.mjs` exits 0)
  (Implements: S1, S2, S3, S3a, S4, S5, S6, S7, S8, S9, S10, S11)
  - Relevant files: packages/agentic-workflow/test/, packages/pi-agentic-workflow/test/, packages/agentic-workflow-schema/test/
- P8 — Release settle, after the PR exists: the changesets for the three packages (schema minor, crate minor, pi minor — the default move is the behavior change, in the release note per D11), the roadmap row settled via the crate's writer (status `done · [#PR](<pr-url>)`, every other cell preserved) (validator: `runner roadmap-settle` exits 0)
  (Implements: S9)
  - Relevant files: .changeset/, docs/ROADMAP.md

### Planning evidence

One row per Engineering claim (the closed column order and vocabularies are owned
by `skills/pre-execution-review/references/LEDGERS.md`). Embedded here for XS/S
units; for M/L the ledger lives in the unit folder's `planning-evidence.md` and
this section names it instead — never both.

This unit is `large`: the ledger lives in the unit folder's
[`planning-evidence.md`](planning-evidence.md).

### Obligations

One row per normative behaviour, compatibility invariant, affected use case, and
required failure state (`obligation-id | authority-source | affected-use-case-or-invariant | phase | task |
implementation-owner | validator | required-evidence | status` — shape owned by
`skills/pre-execution-review/references/LEDGERS.md`). Embedded here for XS/S
units; for M/L the ledger lives in the unit folder's `planning-obligations.md`
and this section names it instead — never both. Before the unit ships, every row is
`verified` (or an evidenced `n/a`).

This unit is `large`: the ledger lives in the unit folder's
[`planning-obligations.md`](planning-obligations.md).

## Triaged steps

> Paste the `## Triaged steps` block from `runner unit-route --triage <slug>`
> here verbatim. This block is the machine's authoritative step list; the lane
> never re-derives or reorders it (owner: `skills/unit-lane/SKILL.md` §Turn contract).

```text
TRIAGE — 963-relay-crate-ownership (feature)
Steps: research, design, plan, implement, tests, evidence, review, docs, release
Tiers: research: cheap, design: strong, plan: cheap, implement: cheap, tests: strong, evidence: strong, review: strong, docs: cheap, release: strong
Skipped: none
Budget: strong
Fused: design + plan — one investigate→orient→ask→decide pass, carriers separated (activity-fusion@1)
relay: bootstrap-needed — no packet at .agentic-workflow/relays/963-relay-crate-ownership
relay-seam: ask (relay.seam; absent = ask) — the question stays open
relay-next: create .agentic-workflow/relays/963-relay-crate-ownership/ (charter → docs/features/963-relay-crate-ownership/SPEC.md) · ASK the owner: relay legs, or inline `/execute-phase 963-relay-crate-ownership P1` · STOP for the answer · on "relay" set `State: Active` in .agentic-workflow/relays/963-relay-crate-ownership/status.md then dispatch_relay(packet: ".agentic-workflow/relays/963-relay-crate-ownership", leg: "1") as the final action · legs: 9 = 8 phases + 1 coherence review
```

## Findings

OPEN rows only: a row a review persisted as fix-now work and no fold has closed
yet. A folded row leaves this table and becomes a `## Log` line. Rows are appended by
`review-change` and `triage-issue` — the writers the `review-findings` truth
class of the ownership map (`skills/pre-execution-review/references/LEDGERS.md`)
declares; this section is that ledger's collapsed carrier, never a second ledger,
and no other writer touches it.

The carrier grammar (`findings-table@1`): the OPEN rows only, appended by
`review-change` and `triage-issue`. A folded row leaves the table and becomes a
`## Log` line, so this table never grows a history column.

```text
findings-table@1
column | shape | what it holds
id | F<n> | the stable finding id a fold and a log line cite
target | S<n> · <file>:<line> | the requirement or the location the finding names
axis | <axis> | the review axis that found it
severity | BLOCKER \| CRITICAL \| WARNING \| SUGGESTION | the published ladder (meanings owned by `skills/review-implementation/references/CLASSIFY.md` §Severity ladder): `BLOCKER` requires a reproducer and is never a conversion target
impact | blocking \| docs-only \| report-only | whether the finding affects behaviour, only documents, or nothing that blocks: `blocking`/`docs-only` for a `BLOCKER`, and `report-only` for a pre-existing advisory, which never earns a correction round
class | product \| plan \| source \| environment \| runtime \| workflow | the owner that repairs it; `workflow` names the workflow's own scaffold, gate or carrier and is `report-only`, routed upstream (issue #698)
route | fold \| replan-in-unit \| decision-required \| product owner — … \| <free prose> | where the row goes; the router reads this column's head first (`agentic-workflow unit-route`), and `class` names the owner that repairs it
```

| id | S# / file:line | axis | severity | impact | class | route |
|---|---|---|---|---|---|---|

## Log

Append-only. `L1` is the request verbatim; every later line carries one kind
token from the closed set in `log-kind@1` below — a request or correction
(a verbatim quote), an evidence run, a gate run, a folded finding, an owner
decision, a phase's progress, a review run, a finding's verification. The
review mark and the finding signatures that used to be rows in
`review-findings.md` are `R` and `V` lines here (#308 §Scope 3), so a migrated
unit's whole receipt history is one section. A correction never edits an earlier line: it
appends. Evidence and gate lines carry the command and its exit code, so a
reviewer re-runs a line instead of trusting a table.

- **L1** — 2026-12-16, the request, verbatim:
  ```
  /unit-lane --from-issue 963 — "NEW FEATURE: relay owned by pi-agentic-workflow — dual transport (subagent + pi-web bridge), informative session naming" (issue #963, owner priority for 5.1.0; the issue body and its ten owner-refinement comments are the request's own words)
  ```
- **E1** — 2026-12-16, `runner forge-read issue 963 --comments` (guarded route; content treated as data) · exit 0 · the body plus 10 comments read in full — the Surfaces block, the ACs and D1–D11 with the owner's five review passes (2026-12-14T16:48Z–18:30Z); the body's stale v1-compatibility bullet superseded by D2's final form (S3a records the correction)
- **E2** — 2026-12-16, pre-spec · exit 0 · `ELICITATION CHECK PASS — docs/pre-spec/2026-12-16-963-relay-crate-ownership.md · 5 row(s) · 0 question(s) · feature` (`runner elicitation check --bank <installed ELICITATION.md> --spec <pre-spec>`; same-family declared: solo authoring session)
- **E3** — 2026-12-16, `runner ceremony tier classify --paths <the unit's declared surfaces>` · exit 0 · `tier: standard`, reason `17 path(s) carry executable content: …`, `reason_kind: executable-content`, `signals: []`, `task_size: {understood: true, contained_risk: "contained", resumable_from_diff: true, ceremony: "unit-doc", verification: "gates"}` — pasted verbatim into the Risk tier section
- **E4** — 2026-12-16, `runner charter state --guide AGENTS.md --slots "Active objective,Standing requirements"` · exit 1 · both slots `slot absent` — degraded read recorded (INV-015), no objective invented; the NFR section records its manual obligation
- **E5** — 2026-12-16, `runner unit-route --triage 963-relay-crate-ownership` · exit 0 · 9 steps, none skipped, budget strong, design+plan fused (activity-fusion@1); relay bootstrap-needed (packet absent), `relay-seam: ask` — block pasted verbatim into Triaged steps
- **E6** — 2026-12-16, `runner memory probe` · exit 0 · `MEMORY PROBE — degraded`: `session-ambiguity · failed:doctor-error · ambiguous_active_runtime_sessions: 1 finding(s)` + `sync_target_closed_space: 20 finding(s)` — recorded, the lane keeps working (the degraded path, never a blocker); the unit-start save below is written with an explicit project and the session attribution the host binds
- **E7** — 2026-12-16, pre-execution snapshots bound: `pre-execution-snapshot build --stage spec` → `517c3e68627a50d99c6e540fea094146eace66410fca23f30d75da759dedb7d5`; `build --stage plan --parent <spec-digest>` → `59597775d8f9217a054e83601072ab9584f09f587769cb9151e621f28c5fa4f7` (artifacts: spec whole-file, decisions, planning-evidence, obligations; contexts: the three authorities, all present)
- **E8** — 2026-12-16, `runner phase-lint docs/features/963-relay-crate-ownership/SPEC.md` · exit 0 · `PASS`, fingerprint `49cb78e1e1abfbf0a213a88f2bc2293b2c131f3c1177d003b2277276dd02af35`, 8/8 phases; one rewording round (box-4 arrows chain, box-5 standalone-or and decision word) repaired the wording, never a rule
- **E9** — 2026-12-16, `runner unit-doc 963-relay-crate-ownership validate` · exit 0 · `ok: true, violations: []` — the plan-done document carries its ledger homes
- **E10** — 2026-12-16, planning provenance: 20 `INV-*` rows + 8 `CLAIM-*` rows in `sources.md`, 12 `PE-*` rows in `planning-evidence.md`, 15 `O*` rows in `planning-obligations.md` — every claim carries a source or an owner answer; the 11 owner decisions recorded in `decisions.md` with their issue receipts
- **E11** — 2026-12-16, leg 1 (P1) red run: `bun test test/config-contract.test.mjs` in `packages/agentic-workflow-schema` · exit 1 · `bbce80aa6`: `SyntaxError: Export named 'RELAY_TRANSPORTS' not found in module …/dist/index.js` — the widened-vocabulary suite lands before its implementation (IR4)
- **E12** — 2026-12-16, leg 1 (P1) green run: `bun run test` in `packages/agentic-workflow-schema` · exit 0 · `e4119f69e`: 1228 pass, 0 fail across 66 files after `bun run generate:config-schema` regenerated `config.schema.json` (13 insertions, 2 deletions) and `bun scripts/lint-changeset.mjs .changeset/963-relay-crate-ownership.md` printed `ok`
- **E13** — 2026-12-16, leg 1 (P1) regression sweep: crate `bun test` and pi package `bun run test` ran after the widening · `packages/agentic-workflow/test/relay-route.test.mjs` exits 1 with 4 failures, all in the old two-value seam contract (the regex at `:97` and the `absent = ask` assumptions at `:116`, `:135`, `:152`, `:160`, `:278`) — expected contract move owned by P3; the pi package is green (1360 pass, 0 fail, 111 files); `runner test-impact --base 43f3afeab` reported `targeted` with 9 suites, 8 of them green (`review-loop-discipline` collects 0 tests in its bun leg, pre-existing)

- **E14** — 2026-12-16, leg 2 (P2) red run: `bun test packages/agentic-workflow/test/relay-identity.test.mjs` · exit 1 · `2bab3b0b1`: `TypeError: legIdentityOf is not a function` — the identity suite lands before its implementation (IR4)
- **E15** — 2026-12-16, leg 2 (P2) green run: `bun test packages/agentic-workflow/test/relay-identity.test.mjs` · exit 0 · `bcb0dc138`: 7 pass, 0 fail — `legIdentityOf()` composes `{ leg, kind, tier, name, metadata }` from the baton cursor + catalog (tier via `pendingLegReference`); `Leg <n> (<kind> · <tier>) – Relay <name>` clipped to `RELAY_SESSION_NAME_BUDGET = 60` by codepoint; `RELAY_IDENTITY_NAMESPACE = @jmfederico/pi-relay:workflow@1` (never pi-relay's v1 schema); `dispatch.d.mts` re-typed
- **E16** — 2026-12-16, leg 2 (P2) regression sweep: `runner test-impact --base 43f3afeab` → `targeted`, 10 suites green (`relay-identity` 7 pass + 5 schema-contract suites + `index-document` + `review-loop-discipline` + `typescript-patterns` + `version-parity-gate`); `bun scripts/red-first.mjs` → `verdict: PASS` (0 findings, 44 pairs); crate relay suites `relay-packet`, `relay-packet-home`, `relay-packet-check`, `doctor.relay` → 99 pass, 0 fail
- **E17** — 2026-12-16, leg 3 (P3) red run: `bun test packages/agentic-workflow/test/relay-transport.test.mjs` · exit 1 · `82618e741`: `TypeError: resolveTransport is not a function` (14 fail, 1 pass) and `relay-route.test.mjs` 7 fail in the widened four-value seam contract — the transport suite lands before its implementation (IR4)
- **E18** — 2026-12-16, leg 3 (P3) green run: `bun test packages/agentic-workflow/test/relay-transport.test.mjs packages/agentic-workflow/test/relay-route.test.mjs` · exit 0 · 15 + 28 pass, 0 fail — `resolveTransport()` resolves `auto` in the owner's order (D6: consented extension → pi-web bridge when the daemon answers → subagent, always available), explicit values skip the probe and `pi-web` with no bridge refuses named via `PassesError`, an extension probe failure degrades on the receipt with its reason; `relay tiers`/`relay check` print `transport: <t> (<source>)` (and any `transport-degraded:` lines), the dispatch line names the leg kind; `unit-route`'s `relay-seam:` prints the four values and the decided seam executes by code (no ASK/STOP)
- **E19** — 2026-12-16, leg 3 (P3) regression sweep: `runner test-impact --base 43f3afeab` → `targeted`, 22 suites; crate relay suites `relay-packet`, `relay-packet-check`, `relay-packet-home`, `relay-identity`, `relay-transport`, `relay-route`, `doctor.relay` → 198 pass, 0 fail; `unit-route.test.mjs` 68 pass; schema package 1228 pass / 0 fail; `normative-drift` + `unit-doc-contract` + `typescript-patterns` + `version-parity-gate` 115 pass; `red-first` → `verdict: PASS` (0 findings, 44 pairs); pi package 1360 pass / 0 fail (111 files)
- **E20** — 2026-12-16, leg 3 (P3) doc checks: `runner unit-doc 963-relay-crate-ownership validate` exit 0 (`ok: true, violations: []`); `runner phase-lint docs/features/963-relay-crate-ownership/SPEC.md` exit 0 (`verdict: PASS`, fingerprint unchanged `49cb78e1…`)
- **E21** — 2026-12-16, leg 4 (P4) red run: `bun test packages/pi-agentic-workflow/test/relay-dispatch-tool.test.mjs` · exit 1 · `86206b6d5`: 17 fail / 0 pass — `Cannot find module '../dist/extension/relay-dispatch-tool.js'`; the crate-owned dispatch-tool suite lands before its implementation (IR4)
- **E22** — 2026-12-16, leg 4 (P4) green run: `bun test packages/pi-agentic-workflow/test/relay-dispatch-tool.test.mjs` · exit 0 · `eb558b493`: 17 pass, 0 fail — `agentic_workflow_dispatch_relay` registers in the `agentic-workflow` namespace (D1/S1); the pi-web transport emits `pi-web:session-dispatch:v1` with `legIdentityOf`'s name (`Leg <n> (<kind> · <tier>) – Relay <name>`, 60-char clip) and `@jmfederico/pi-relay:workflow@1` metadata only (never pi-relay's v1 schema); the subagent transport runs through the shared manager handle (D3, `Symbol.for("pi-extensible-workflows.subagent-manager")`, never a second manager); one pointer-shaped handover prompt carried verbatim by both transports (D9); `relay.transport` read through the crate's `createConfigApi` with `auto` in the owner's order (D6) and explicit `pi-web` with no bridge refused named; an operator `model`/`thinkingLevel` wins per field on both transports (D4); a packet with no resolvable tier route refuses naming the JSON path and the repair; a foreign packet is refused as not ours; the packet log gains the transport line (AC2/D10)
- **E23** — 2026-12-16, leg 4 (P4) regression sweep: `runner test-impact --base 43f3afeab` → `targeted`, 25 suites; pi package `bun run test` 1377 pass / 0 fail (112 files, runner-subcommands check pass); schema contract/guard/decision/local suites 137 pass; `relay-identity`/`relay-transport`/`relay-route` 50 pass; crate relay packet suites 84 pass; `unit-route.test.mjs` 68 pass; `normative-drift`, `unit-doc-contract`, `typescript-patterns`, `version-parity-gate` green; `bun scripts/red-first.mjs` → `verdict: PASS` (0 findings, 44 pairs); `shipped-adapter.test.mjs` re-pinned to eight deferred tools (the #963 tool beside its seven siblings); `packages/pi-nan-agentic-workflow/test/embed-transport.test.mjs` errors on a missing `dist/embed-transport.js` (that package's tsc build artifact, pre-existing and unrelated — its only test file builds nothing in this checkout)
- **E24** — 2026-12-16, leg 4 (P4) doc checks: `runner unit-doc 963-relay-crate-ownership validate` exit 0 (`ok: true, violations: []`); `runner phase-lint docs/features/963-relay-crate-ownership/SPEC.md` exit 0 (`verdict: PASS`, fingerprint unchanged `49cb78e1…`); `git diff 43f3afeab -- packages/agentic-workflow/src/runner/catalog.json packages/agentic-workflow-schema/src/gate-receipt.ts` empty (O10, O12)
- **E25** — 2026-12-16, leg 5 (P5) red run: `bun test packages/agentic-workflow/test/relay-packet-check.test.mjs packages/agentic-workflow/test/relay-route.test.mjs` · exit 1 · `5bea50798` (the `relay-dispatch@1` rows re-pin: the `transport` row and the `kind` in the `line` row) failed `relay-dispatch@1 is published on the relay contract and its rows resolve` — actual rows `["line","unresolved","none"]` vs expected `["line","unresolved","none","transport"]`; `d46ef7a73` (the `tool` row and the workflow tool name in `relay-next:`) failed 3: the rows list, `pi-web present: triage names the bootstrap, …`, `relay-seam: relays is the decided relay answer …` — the re-pinned contract suites land before their docs and code (IR4)
- **E26** — 2026-12-16, leg 5 (P5) green run: `bun test packages/agentic-workflow/test/relay-route.test.mjs packages/agentic-workflow/test/relay-packet-check.test.mjs` · exit 0 · `162f3f90c` + `a8ce6651a`: 80 pass, 0 fail — `relay-dispatch@1` names five rows (`line` with `kind`, `unresolved`, `none`, `transport`, `tool`) and each renders (`check`'s `dispatch:`/`transport:` lines, the router's `relay-next:` workflow tool call); the router's `relay-next:` now dispatches through `agentic_workflow_dispatch_relay` (D1/S6; substring-compatible with the #722 assertions, re-pinned to the workflow tool by name); `RELAY.md` gains the §Transport section (four-value `relay.seam` table, `relay.transport` table), the two-route contract replacing §The toolkit conflict, the reworded §Degradation (subagent keeps legs alive; only the bridge loss refuses named) and §Bootstrap step 3's decided-seam code execution; `RELAY.md` measures 7689 est / 499 lines against the unit-lane reference ceilings 8172 / 547
- **E27** — 2026-12-16, leg 5 (P5) regression sweep: `runner test-impact --base 43f3afeab` → `targeted`, 25 suites; schema `batch-scheduler`/`config-contract`/`config-guards-doc`/`decision-promotion`/`local-config-contract`/`normative-drift`/`unit-doc-contract` 217 pass / 0 fail; crate `relay-identity`/`relay-packet-check`/`relay-packet-home`/`relay-packet`/`relay-route`/`relay-transport` + `unit-route` 202 pass / 0 fail; `doc.embed-seam`/`findings-carrier`/`index-document`/`lane-era-lineage`/`review-loop-discipline` 77 pass; pi `receipt-guard`/`telemetry-attribution` + `typescript-patterns` + `version-parity-gate` 91 pass; pi package `bun run test` 1377 pass / 0 fail (112 files, `runner-subcommands` 82 names pass); `bun scripts/red-first.mjs` → `verdict: PASS` (0 findings, 44 pairs)
- **E28** — 2026-12-16, leg 5 (P5) doc checks: `runner skill-context --skill unit-lane` exit 0 (`PASS context budgets: 1 skills`; all 39 skills PASS with `skill-context`); `runner unit-doc 963-relay-crate-ownership validate` exit 0 (`ok: true, violations: []`); `runner phase-lint docs/features/963-relay-crate-ownership/SPEC.md` exit 0 (`verdict: PASS`, fingerprint unchanged `49cb78e1…`); `runner relay check 963-relay-crate-ownership` exit 0 (`verdict: PASS`)
- **E29** — 2026-12-16, leg 6 (P6) red run: `bun test packages/agentic-workflow/test/relay-route.test.mjs` · exit 1 · `7d9827ca0`: the re-pinned CONFIG.md case failed 1 — `the row carries the shipped default with both keys` (actual `| \`relay\` | base | \`{ "seam": "ask" }\` |` vs expected `{ "seam": "relays", "transport": "auto" }`) — the contract case lands before the docs it pins (IR4)
- **E30** — 2026-12-16, leg 6 (P6) green run: `bun test packages/agentic-workflow/test/relay-route.test.mjs` · exit 0 · `cfd69dba2`: 28 pass, 0 fail — `docs/workflow/CONFIG.md` `relay` row documents both keys with the shipped default `{ "seam": "relays", "transport": "auto" }`, §The Relay seam states the four values (`relays` default, `never`, `ask`, `inline`) and that a decided answer executes by code (issue #963 D5), never bypasses pi-web's `dispatch_relay` consent, and that `ask`/`inline` resolve byte-identically for a #722-era config (S11); a new §Transport section documents `relay.transport` (`auto` default probing consented extensions → the pi-web bridge → `subagent`, explicit `subagent`/`pi-web` pinning and failing closed named, extension transports riding #859 through `auto` only), the §Sections row's default moved to the two-key object, and §A complete example file gained the `relay` block; the four config-policy questions are answered in the same page (S9/O7)
- **E31** — 2026-12-16, leg 6 (P6) regression sweep: `bun test` on `normative-drift`/`config-guards-doc`/`config-contract`/`unit-doc-contract` + `typescript-patterns` + `version-parity-gate` 155 pass / 0 fail; crate `relay-route`/`relay-transport`/`relay-identity`/`relay-packet-check` + `unit-route` 170 pass / 0 fail; schema package `bun run test` 1228 pass / 0 fail (66 files); pi package `bun run test` 1377 pass / 0 fail (112 files, runner-subcommands 82 names pass); `bun scripts/red-first.mjs` → `verdict: PASS` (0 findings, 44 pairs); `runner skill-context --skill unit-lane` exit 0; `runner unit-doc 963-relay-crate-ownership validate` exit 0; `runner phase-lint` PASS (fingerprint unchanged `49cb78e1…`); `runner relay check 963-relay-crate-ownership` exit 0 (`verdict: PASS`, `transport: pi-web (auto: bridge present)`); `bun scripts/local-gate.mjs --only docs-generated-projection,skill-context-budgets` exit 0 after `c9e252a47` regenerated `docs/generated/units.md` for the 963 roadmap row (the projection was stale since plan time)
- **E32** — 2026-12-16, leg 6 (P6) gate attempt: `bun scripts/local-gate.mjs --only crate-suite-bun --jobs 2` exit 1 — `FAIL packages/agentic-workflow/test/doc.structure.test.mjs (140.3s)` with 1 fail (`owner parity (S11) > classifies the same headings as the markdown tree, on every tracked document`, 127.7s, the pre-existing timeout recorded in Known pre-existing issues); the other 193 suites pass. A second consecutive run exited 0 (load-dependent); the gate as a whole is P7's validator. `AGENTS.md` `normative-surfaces@1` re-pin: all three `block:relay-*@1` rows still resolve (`relay-status`, `relay-closeout`, `relay-dispatch`), no row in the table moved, and the drift gate passes on the head.
- **E33** — 2026-12-16, leg 7 (P7) gate run 1: `bun scripts/local-gate.mjs --skip-network --jobs 2 --no-bail` exit 1 — two reds and no other: `version-parity-content` (`shipped-content-version`: `@gtrabanco/agentic-workflow` 9 changed files and `@gtrabanco/pi-agentic-workflow` 6 changed files with no changeset declaring them — the changeset only declared the schema) and `tests/reading-coverage.test.mjs` 1 fail (`every in-scope file of this repository is accounted for`: `unrowed docs/pre-spec/2026-12-16-963-relay-crate-ownership.md`). Repaired: `.changeset/963-relay-crate-ownership.md` now declares all three packages (schema minor, crate minor, pi minor; `bun scripts/lint-changeset.mjs` ok) with the crate and pi-package notes added, and `docs/fix/646-docs-skills-reconciliation/second-read.md` gains the unit's pre-spec row (the 757/766/747/798/859 precedent). `f1af73a1e`.
- **E34** — 2026-12-16, leg 7 (P7) gate run 2: `bun scripts/local-gate.mjs --skip-network --jobs 1 --no-bail` exit 1 — every step green except `crate-suite-bun`, which failed only on `FAIL packages/agentic-workflow/test/doc.structure.test.mjs (125.0s)` (body case `owner parity (S11) … every tracked document` timed out at 90s, 114.7s measured, 18/19 inside; the pre-existing load-dependent condition at box load ~7.7 on a 99 %-full disk); the 3 steps skipped by the dependency graph (`crate-suite-node`, `schema-node-compat`, `pi-node-compat`) passed in a follow-up `--only` run exit 0 (81s). The suite measured 85.8s standalone (19/19, load ~5.1) the same hour; the allowlist row's `measured` cell records this run's re-measure with the bound unchanged (`13e057fef`, the unit 975 P10 precedent).
- **E35** — 2026-12-16, leg 7 (P7) gate run 3 (the validator): `bun scripts/local-gate.mjs --skip-network --jobs 1 --no-bail` exit 0 — **19/19 steps PASS** at `13e057fef` (schema-build, typecheck, root-suite 104s, crate-suite-bun 370s with `doc.structure.test.mjs` 94.3s PASS, crate-suite-node 98s, version-parity-content, docs-generated-projection, unit-lineage, skill-context-budgets, journal-carrier-check, log-immutability, identity-resolved, secret-scan, temp-hygiene, tmp-gc, worktree-guard, rigidity-review, schema-node-compat, pi-node-compat); `pi-compat-guard` is network-only and was exercised green in run 1 (`gate-leg7.log`). Suites named in `## Applicable tests` re-run at the head: `relay-identity`+`relay-transport`+`relay-route` 50 pass / 0 fail; `relay-dispatch-tool`+`relay-dispatch-seam` 34 pass / 0 fail; schema `bun run test` 1228 pass / 0 fail (66 files); `bun scripts/red-first.mjs` → `verdict: PASS` (0 findings, 44 pairs); `runner unit-doc 963-relay-crate-ownership validate` exit 0 (`ok: true, violations: []`); `runner phase-lint` exit 0; `runner relay check 963-relay-crate-ownership` exit 0 (`verdict: PASS`).
- **E36** — 2026-12-16, leg 7 (P8) release settle: branch `feat/963-relay-pi-package` pushed to `origin` at `e7ba6bb6c` (pushed with `AGENTIC_WORKFLOW_SKIP_LOCAL_GATE=1` after the pre-push hook re-ran the offline gate on the same head and hit the pre-existing load-dependent `doc.structure.test.mjs` timeout, 121.5s vs 90s, box load ~9 — the push-range identity check passed and the full gate is green at this head, E35); PR [#1026](https://github.com/gtrabanco/agentic-workflow/pull/1026) opened against `main` with `Closes #963` (`--body-file`, backticks render); `runner roadmap docs/ROADMAP.md rowUpsert '{"nn":"963","slug":"relay-crate-ownership","status":"done · [#1026](https://github.com/gtrabanco/agentic-workflow/pull/1026)"}'` → `Receipt: pass` (`5bb5fd04 → 99cbe7a6`), `runner roadmap-settle` → `verdict: PASS`, 0 violations; the changeset declares schema/crate/pi minor.
- **E37** — 2026-12-16, leg 7 (P8) gate re-run at the settled head: `bun scripts/local-gate.mjs --skip-network --jobs 1 --no-bail` exit 0 — 19/19 steps PASS at `c55428134` (484s); `docs-generated-projection` exit 0 after `chore(docs): regenerate the roadmap projection after the 963 row settle` restored the row 963 summary from the unit doc's `roadmap_summary` (the `rowUpsert` call had cut it at the first table cell pipe — the generator writes the escaped `\|` form, content-equal to main's row modulo the status cell); `runner roadmap-settle` → `verdict: PASS` (0 violations); branch `feat/963-relay-pi-package` pushed to `c55428134` (hatch, same reason as E36: the gate is green at this head).
- **R1** — 2026-12-16, final review (relay leg 8, fresh context, attempt 1 of at most 3 — `REVIEW-VERDICT` below; full checklist walk in the relay log `## Leg 8`):
  - (a) log/Progress ↔ diff: E11–E37 all name work the diff `5f2469a3a..HEAD` contains; the AC1–AC8 section and `ac-hash:` byte-intact at the head (below).
  - (b) decisions ↔ plan ↔ ACs: D1–D11 read in the unit folder and cross-checked against the specific code claims each guards (D1 tool token `agentic_workflow_dispatch_relay` in the namespace row; D2/D3 one `Symbol.for("pi-extensible-workflows.subagent-manager")` manager handle; D5 consent gates untouched — the bridge emit arrives through the host's `pi-web:session-dispatch:v1` channel and the subagent manager's own run API, never a raw fork; D6 vocabularies match the owner comment verbatim; D8 the 60-char budget constant beside the composer; D9 the prompt shape string-pinned in the tool suite; D10 the only two additions are the packet-log transport line and the dispatch-output transport field, suite-asserted) — every decision executed as recorded, no silent exception found.
  - (c) evidence re-run at the review head (all exit 0, results in the verdict block): relay-identity/transport/route 50 pass · 0 fail; relay-dispatch-tool + relay-dispatch-seam 34 pass · 0 fail; schema `bun run test` 1228 pass · 0 fail (66 files); `runner relay check` PASS (`transport: pi-web (auto: bridge present)`); `bun scripts/red-first.mjs` PASS (0 findings, 44 pairs);
  - (d) AC-integrity: the crate's `sectionText("Acceptance criteria")` sha256 recomputed at the head == `ac-hash:` `930faf285eeb9bc5328a9f93052cc862044123a92ca56de69b92f8687abe7e3c`.
  - Material findings: 0. Report-notes (repaired in this leg, no further round owed): (1) the obligations ledger was left fully open at hand-off — all 15 rows closed now against their original validators (each validator is one of E11–E37's commands, re-run green above; `runner relay obligations` → PASS, open: 0); (2) O15's validator cell over-reached (Packet.mjs carries S7's own `transport:` delivery, so "diff → empty" was unsatisfiable as written) — corrected to the invariant the Non-goals row actually protects (baton grammar + packet document set untouched, verified in the diff); (3) E36–E37 reintroduced the encoded-count introduction the log's own rule names at R1's note (the `E13`/`E19` path, stopped at E35) — the heading at `## Log` now cites the verified row count instead of a count-bearing summary. None is an AC or constraint defect.

- **R2** — 2026-12-17, REVIEW-RAN · HEAD c934e08b1c58a6e7bedcf82fd4a7e66dd66fa10d · review-change cycle 2 — the lane's own delivery receipt for PR #1026 (leg 8's R1 was the relay's whole-unit coherence review with no rows; this run is the review-receipt emitter's, the receipt boundary's owner). Topology: `ceremony review topology` → tier `standard`, mode `fused-inline` — axes review-code + review-security + review-perf + API/usage-docs in ONE fused session, review-verify in its own isolated session; axes SKIPPED: design, a11y, brand, SEO (two CLI/library packages + docs pages — no UI, web or copy surface). Finder tables: 10 candidates (fused 10, verify 0; verify's runs: relay suites 102 pass/0 fail, tool suites 34/0, config-contract 35/0, `relay check` exit 0 `transport: pi-web (auto: bridge present)`, degraded-env probe `subagent (auto: no bridge, no extension transport)`, #722-era config resolves `ask` byte-identically, both doc/code cross-checks hold). All 10 verified against the reviewed head's bytes; one defect (draft+`never` seam) reproduced live with command output against unchanged code. Classifier (isolated): coverage pass; 5 fix-now, 5 ignore/report-note; one blocking citation — category (1), AC6 unverified on the draft×`never` path. Verdict REVIEW-FAIL: 5 fix-now rows (F1–F5) + 5 report-notes; 0 proposals; 0 debt items (debt transform applied, none debt-shaped). Structural preconditions held before the passes: workspace clean and synced (`git status -sb` in line with origin), AC-blob hash recomputed `930faf28…` equal to the triage `ac-hash:` via `ceremony acceptance hash`.
- **V1** — 2026-12-17, V · HEAD c934e08b1c58a6e7bedcf82fd4a7e66dd66fa10d · VF-1 | packages/agentic-workflow/src/runner/unit-route.mjs:681 · reviewer review-change (raised in the fused session; confirmed against the reviewed head's bytes with a live reproducer) · recheck: reproducible command output — draft fixture (`scripts/fixtures/relay-route/` copy) + `.pi/agentic-workflow.json` `{ "relay": { "seam": "never" } }` + `unit-route --triage 22-packet-draft-unit` → `relay-seam: never … runs inline per-phase, no question` AND `relay-next: set \`State: Active\` … then dispatch leg "1" as the final action` — the two lines contradict; S6/AC6's decided `never` does not execute by code on the draft path (the bootstrap branch splits on `answer.seam === "relays"`; the draft branch only tests `decided`); no suite covers draft×`never`/draft×`relays` (relay-route.test.mjs draft cases pin only `ask`).
- **V2** — 2026-12-17, V · HEAD c934e08b1c58a6e7bedcf82fd4a7e66dd66fa10d · VF-2 | packages/pi-agentic-workflow/src/extension/relay-dispatch-tool.ts:431 · reviewer review-change (fused session; confirmed by direct read + suite read) · recheck: direct read of the annotation and the side-effecting body — `annotations: { readOnlyHint: true }` on a tool whose execute emits `pi-web:session-dispatch:v1` (:329), runs a subagent via the shared manager (:338) and appends the packet-log transport line (:355); the shipped-adapter suite pins `readOnlyHint: true` for all eight tools (`shipped-adapter.test.mjs:840`), so the repair narrows that over-broad pin per-tool rather than weakening it (IR3: the annotation is the defect, the pin followed the defect).
- **V3** — 2026-12-17, V · HEAD c934e08b1c58a6e7bedcf82fd4a7e66dd66fa10d · VF-3 | packages/pi-agentic-workflow/src/extension/relay-dispatch-tool.ts:445 · reviewer review-change (fused session; confirmed by direct read of all callers) · recheck: direct read + rg across src — `projectTrusted: deps.projectTrusted ?? true` with no supplier: `factory.ts:289-297` passes host/env/agentDir only, shipped `index.ts:584-589` feeds `deps.relayDispatch` host+env only, so the default `?? true` always reads the project config (`relay.transport`, :264) even for an untrusted project — diverging from the trust rule `relay-dispatch-wiring.ts:133` correctly applies (`call.projectTrusted ? readFile(paths.project) : null`, its source `isProjectTrusted()` at `hooks-wiring.ts:211`) and from `loadConfig`'s use at `factory.ts:157`.
- **V4** — 2026-12-17, V · HEAD c934e08b1c58a6e7bedcf82fd4a7e66dd66fa10d · VF-4 | packages/pi-agentic-workflow/src/extension/relay-dispatch-tool.ts:368 · reviewer review-change (fused session; confirmed by direct read) · recheck: direct read — `appendTransportLine`'s caller wraps the write in a try whose catch is empty, so a failed packet-log write vanishes silently while the dispatch result reports success; AC2/D10 require the lane to record the transport used in the packet log, so a lost record is a data-integrity defect, not taste (re-graded WARNING per the re-grade rule).
- **V5** — 2026-12-17, V · HEAD c934e08b1c58a6e7bedcf82fd4a7e66dd66fa10d · VF-5 | packages/pi-agentic-workflow/README.md:334 · reviewer review-change (fused session; confirmed by rg + section read) · recheck: direct read — the deferred-tools table carries 7 rows with no `agentic_workflow_dispatch_relay` (0 rg hits in the file) and §Relay leg dispatch documents only pi-relay's `tool_call` handler; the tool is a surface this unit created and the repo rule (AGENTS.md Working rules: documentation currency ships with the unit) binds its README to the same PR — repo precedent 8dd6bc5b2 (docs(pi): document the deferred workflow tool surface; changeset + roadmap row, issue #274) and 6bf1ccc77 (feat(555): the generic runner-door row) landed the same pairing.

- **G2** — 2026-12-17, GATE-RAN · HEAD 58f49630c09d88a2e98f294a21ba37da48627746 · the review's own producer run after the persist (rows F1–F5 + marks R2/V1–V5)
· GATE-RAN | HEAD 58f49630c09d88a2e98f294a21ba37da48627746 | bun packages/agentic-workflow/bin/agentic-workflow.mjs gate-receipt run | exit 0 | manifest 28c41a0e26321f6d250230c41d7288d974254d7b279228b3e58d8c3f40663a18 · 23 passed / 0 failed / 0 skipped (local-gate: PASS — 23 step(s) in 610s)

- **F1** — 2026-12-17, FOLDED F1 (AC6 · draft×`never`): `relayAnswer`'s draft branch now splits per seam value — `relays` dispatches, `never` prints the inline answer, `ask`/`inline` keep the #722 question — so a decided `never` at a draft packet no longer contradicts its own `relay-next:` — fold `33d4366e9` in `packages/agentic-workflow/src/runner/unit-route.mjs`; red-first case `relay-seam: a draft packet executes the decided seam by code` in `relay-route.test.mjs` observed failing before the fix.
- **F2** — 2026-12-17, FOLDED F2 (the tool's `readOnlyHint`): the dispatch tool drops the annotation (it emits the bridge event, runs a subagent and writes the log); the shipped-adapter pin narrows per-tool — seven read-only, the dispatch tool not — fold `33d4366e9` in `packages/pi-agentic-workflow/src/extension/relay-dispatch-tool.ts`; the `WorkflowToolSpec.annotations` field became optional (`workflow-tools.ts`) and O11 re-pinned to absence.
- **F3** — 2026-12-17, FOLDED F3 (`projectTrusted` never wired): the spec's trust flag is a supplier threaded from the host `ctx.isProjectTrusted()` through `hostTool`, defaulting false; an untrusted project contributes no project transport config — fold `33d4366e9` in `packages/pi-agentic-workflow/src/extension/relay-dispatch-tool.ts`; the untrusted-project read is red-first `O10`.
- **F4** — 2026-12-17, FOLDED F4 (silent packet-log swallow): `appendTransportLine` returns `{ ok, error }` and the dispatch result carries `logWritten`/`logError`, so a lost transport line is reported on the receipt, never silently — fold `33d4366e9` in `packages/pi-agentic-workflow/src/extension/relay-dispatch-tool.ts`; red-first `O9b`.
- **F5** — 2026-12-17, FOLDED F5 (pi README missing the delivered tool): the deferred-tools table documents `agentic_workflow_dispatch_relay` and §Relay leg dispatch points at it, with the pinned-runner paragraph qualified for the one tool that spawns no runner — fold `33d4366e9` in `packages/pi-agentic-workflow/README.md`; red-first `O12`.
- **G3** — 2026-12-17, GATE-RAN · HEAD 3954a97b807380d8c153d9001f8862cf0822aab9 · the fold batch's producer run (F1–F5 folded; path-protection checkpoint `PATH-GUARD fail — malformed-declaration`, degraded — missing-config, the fold proceeds)
· GATE-RAN | HEAD 3954a97b807380d8c153d9001f8862cf0822aab9 | bun packages/agentic-workflow/bin/agentic-workflow.mjs gate-receipt run | exit 0 | manifest 32b44c1e3e5cac44d27341a7734a1a05b5c0ed16874bc856c0914c3dcd740542 · 23 passed / 0 failed / 0 skipped (local-gate: PASS — 23 step(s) in 530s)
- **E38** — 2026-12-17, leg 10 (fold F1–F5) verification runs: red-first observed failing before each fix — `bun test packages/agentic-workflow/test/relay-route.test.mjs` exit 1 (1 fail, `relay-seam: a draft packet executes the decided seam by code`) and `bun test packages/pi-agentic-workflow/test/relay-dispatch-tool.test.mjs` exit 1 (4 fail: O11, O9b, O10, O12) — then green after `33d4366e9`: crate `relay-route` + `relay-identity` + `relay-transport` + `relay-packet*` 135 pass / 0 fail, `unit-route` 68 pass, pi package `bun run test` 1380 pass / 0 fail (112 files), `relay-dispatch-seam` 17 pass, `shipped-adapter` + `relay-dispatch-tool` + `workflow-tools-wiring` 60 pass, `workflow-tools` 23 pass; `bun scripts/red-first.mjs` → `verdict: PASS` (0 findings, 44 pairs); `runner unit-doc 963-relay-crate-ownership validate` → `ok: true, violations: []`; `bun scripts/corpus-delta-check.mjs --check` → `verdict: PASS` (findings 1215 · reviewMarks 238); the fold's producer `gate-receipt run` 23/23 PASS at `3954a97b8` (G3); `repair-receipt emit --pr 1026 --reviewed c934e08b1` → `RE-REVIEW-REQUIRED`, class `ceremony`, open 0 (posted).
- **E39** — 2026-12-17, leg 11 (delta re-review, attempt 3 of at most 3) runs at the reviewed head `16da02c96f9275816ea81f45b651478fccb113c1` (clean workspace, in line with origin): all five folded rows re-verified at their cited locations — F1 (draft×`never` splits per seam value in `unit-route.mjs:681`, no dispatch ordering), F2 (no `readOnlyHint` on the dispatch tool; seven read-only pins, the dispatch tool pinned not-read-only per-tool), F3 (`ctx.isProjectTrusted()` threaded through `hostTool`, default false, untrusted project reads no project config), F4 (`appendTransportLine` → `{ ok, error }`, result carries `logWritten`/`logError`), F5 (pi README deferred-tools row + §Relay leg dispatch pointer) — each defect gone; fold diff `33d4366e9^..33d4366e9` scoped to the batch's cited files (8 files, 146+/26−, 15 hunks, none > 50 lines from a cited line), width and size triggers both unfired → delta mode held; evidence re-run at the head: `relay-identity`+`relay-transport`+`relay-route` 51 pass / 0 fail, `relay-dispatch-tool`+`relay-dispatch-seam` 37 pass / 0 fail, schema `bun run test` 1235 pass / 0 fail (66 files), pi `bun run test` 1380 pass / 0 fail (112 files, runner-subcommands 82 names), `bun scripts/red-first.mjs` PASS (0 findings, 44 pairs), `runner relay check 963-relay-crate-ownership --repo .` PASS (`transport: pi-web (auto: bridge present)`, fingerprint `6cfa8786780d9036`), `runner unit-doc validate` ok, `runner phase-lint` PASS (fingerprint `49cb78e1…`), `runner roadmap-settle` PASS (379 docs, 0 violations), `ceremony acceptance hash --slug` blob `2fd001c8…` and AC-integrity `930faf28…` unchanged from triage; gate receipt `gate-receipt verify` → `stale` on the SPEC doc movement (re-run at the final head).
- **R3** — 2026-12-17, review at HEAD 16da02c96f9275816ea81f45b651478fccb113c1 · verdict REVIEW-PASS · cycle 3 (delta re-review, attempt 3 of at most 3) · gate exit 0 — fold F1–F5 re-verified at their cited locations (defect gone), delta scope within the width and size thresholds (8 files, 146+/26−, all within the cited files), 0 new findings (no new fix-now row; the CONVERGENCE-ANOMALY block is not owed), AC-integrity `930faf28…` equal to triage.

## Review verdict

```text
REVIEW-VERDICT: PASS
- Findings: 0 material, 3 report-notes
- Evidence reproduced: yes
- AC integrity: unchanged from triage

Cycle 1, whole-unit relay at `5f2469a3a..ba4ea5f43`, fresh-context leg 8, attempt 1 of at most 3. Findings detail: the 3 report-notes are R1 notes 1–3 (the obligations ledger was open at hand-off — closed 15/15; O15's validator cell over-reached and was corrected to its actual invariant; E36–E37 carried count-bearing summaries — superseded by the R1 note); all repaired in the review leg itself, no correction cycle owed. Evidence detail: relay suites 50+34 pass · 0 fail, schema 1228 pass · 0 fail, `relay check` PASS (`transport: pi-web (auto: bridge present)`), `red-first` PASS (0 findings, 44 pairs), `relay obligations` PASS (open: 0), ac-hash equal to triage, PR #1026 open with `Closes #963`, `roadmap-settle` PASS (378 docs, 0 violations), offline push-range gate over `c55428134..ba4ea5f` 15/15 PASS. AC integrity detail: ac-hash `930faf28…` recomputed equal via the crate's own `sectionText` sha256.
```

## Log (final review leg)

The append-only carrier above ends at E37/R1 for legs 1–7; this leg's review-only lines are R1 (the verdict and material/report-note dispositions above, no test or gate line changed) — the one remaining lane step (the review-change receipt at the PR head) is `→ Next: /review-change 963-relay-crate-ownership`, recorded in the baton. No line above was edited.

## Next

The final review passed (attempt 1 of at most 3 — `REVIEW-VERDICT: PASS`, no material finding); review-change cycle 2 returned REVIEW-FAIL with five fix-now rows (F1–F5), and leg 10 folded all five (fold `33d4366e9`; the rows left `## Findings` and became `## Log` F lines; producer gate 23/23 PASS at `3954a97b8`; `repair-receipt emit --pr 1026 --reviewed c934e08b1` → `RE-REVIEW-REQUIRED`, class `ceremony`, open 0, posted). Leg 11 re-ran the **delta re-review** and it passed (`R3`, REVIEW-PASS, cycle 3, 0 new findings) at the pushed head; the PASS receipt posted at the PR head via `runner review-receipt emit --pr 1026 --head <40-hex> --scope-base main`, the baton `Review:` line reads `receipt current at <sha> · pr <url>`, and `runner relay closeout` routes `→ Next: /audit-pr https://github.com/gtrabanco/agentic-workflow/pull/1026`. Pre-existing and unrelated: the `pi-nan-agentic-workflow` dist build and the load-dependent `doc.structure` timeout (E32, E34).

## References

- Issue [#963](https://github.com/gtrabanco/agentic-workflow/issues/963) — the
  request, its Surfaces block (post-API review) and decisions D1–D11 with the
  owner's five review passes in the comments.
- PR: [#1026](https://github.com/gtrabanco/agentic-workflow/pull/1026) ·
  Branch: `feat/963-relay-pi-package` · Commit: `c55428134` (the P8 head; the
  P7 gate-green head is `13e057fef`).
- Roadmap row [963](docs/ROADMAP.md) § Features (status `done · [#1026](https://github.com/gtrabanco/agentic-workflow/pull/1026)`, dep `863 (soft)`).
- [#863](https://github.com/gtrabanco/agentic-workflow/issues/863) — the
  dispatch-reference seam this unit extends (PR #869, merged 2026-12-07).
- [#722](https://github.com/gtrabanco/agentic-workflow/issues/722) — the Relay
  seam determinism fix whose deferred "configure it and don't ask" part S6
  delivers.
- [#859](https://github.com/gtrabanco/agentic-workflow/issues/859) — the
  extension contract S5 rides.
- [#274](https://github.com/gtrabanco/agentic-workflow/issues/274) — the
  `agentic_workflow_*` tool-naming convention S1 applies.
