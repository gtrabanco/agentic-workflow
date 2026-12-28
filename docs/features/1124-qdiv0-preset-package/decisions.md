# decisions — 1124-qdiv0-preset-package

Append-only open-questions ledger. The `open-questions@1` block is unfenced
(the reader skips fenced examples — the block must be raw pipe rows).

open-questions@1
id | date | type | question | blocks | search-receipt | options | route
Q1 | 2026-12-27 | open-question | Both-installed selection semantics: when `presetProfile` names only one provider (e.g. `["nan:balanced"]`) with both companions registered, does the seam append the other preset's default entry (today's behavior) or suppress it? | pins the both-installed suite in P1; wrong guess = AC1's exact-two-postures test contradicts the seam | packages/pi-core/src/config/merge.ts:183-203 (wholesale presetProfile merge); packages/pi-core/test/config-merge.test.ts (current fallback behavior); issue #1124 § Open questions | append default — today's behavior, issue's "deliberate fallback" reading; a selection minus one provider still resolves something usable \| suppress — a selection is exhaustive, unnamed providers contribute nothing; stricter provenance but a one-companion install resolves nothing for the other \| Decide for me \| Explain the options | design
Q2 | 2026-12-27 | open-question | Package name: confirm `@gtrabanco/pi-qdiv0-agentic-workflow` (the issue reads the chat request's `pi-qdiv0-nan-agentic-workflow` as a slip) | names the 13th member; wrong name = package rename after tests/CI ship | issue #1124 § Open questions; worktree name feat-1124-qdiv0-preset-package; owner Engram decision 2026-12-27 (pi-core embed → pi-nan/pi-qdiv0) | `@gtrabanco/pi-qdiv0-agentic-workflow` — recommended, mirrors nan, matches all three evidence sources \| `@gtrabanco/pi-qdiv0-nan-agentic-workflow` — the literal chat spelling \| Decide for me \| Explain the options | design
Q3 | 2026-12-27 | open-question | Free-profile name: `qdiv0:no-credits-continue-working` (mirror of nan's, recommended) vs a shorter `qdiv0:free` | the profile id is API surface (presetProfile selection + chain names) once tests pin it | issue #1124 § Open questions ("the mirror is recommended"); packages/pi-nan-agentic-workflow/src/preset.ts PROFILES | `qdiv0:no-credits-continue-working` — recommended, mirroring eases cross-provider reads \| `qdiv0:free` — shorter id, same posture \| Decide for me \| Explain the options | design
Q4 | 2026-12-27 | open-question | Execution route for this unit: Relay legs (packet at .agentic-workflow/relays/1124-qdiv0-preset-package, one phase per leg + fresh-context coherence review) or inline hand-off (`/execute-phase 1124-qdiv0-preset-package P1` turns)? | the triage's relay-seam is `ask` (relay.seam absent = relays) and the lane must not hand off before the owner answers | runner unit-route triage output 2026-12-27 (relay: bootstrap-needed; relay-seam: ask); docs/features/1124-qdiv0-preset-package/SPEC.md Triaged steps | relay legs — fresh context per phase, the triage's printed default; final leg owns push+PR+receipt \| inline — this session hands off one phase per turn, cheaper tokens, less isolation \| Decide for me \| Explain the options | unit-lane

D1 | 2026-12-27 | decision | Q1 | human-owner | pi-web ask form 5200ec6f (2026-12-27), transcribed here | product posture: pi-nan-agentic-workflow contributes exclusively nan models, pi-qdiv0-agentic-workflow exclusively qdiv0 models — the qdiv0 product default is qdiv0-only (append-default stays the seam's per-preset fallback behavior, but the owner's distinguishing point is provider purity of each preset's data); the owner's own local both-players mix is a LATER request, out of this unit | suppression variant discarded — the owner did not choose exhaustion semantics; a separate both-installed mixing feature is future work | project
D2 | 2026-12-27 | decision | Q2 | human-owner | pi-web ask form 5200ec6f (2026-12-27), transcribed here | `@gtrabanco/pi-qdiv0-agentic-workflow` confirmed (mirrors nan, matches all evidence) | the literal chat spelling pi-qdiv0-nan-agentic-workflow discarded (the issue's slip reading held) | project
D3 | 2026-12-27 | decision | Q3 | human-owner | pi-web ask form 5200ec6f (2026-12-27), transcribed here | `qdiv0:unlimited` — the owner named a new shorter id (not the mirror, not `qdiv0:free`); the zero-credit posture is unlimited:* models, so the name carries the fact | both the long mirror spelling and `qdiv0:free` discarded by the owner's own choice | project
D4 | 2026-12-27 | decision | Q4 | human-owner | pi-web ask form 5200ec6f (2026-12-27), transcribed here | relay legs — packet at .agentic-workflow/relays/1124-qdiv0-preset-package, 6 legs (5 phases + coherence review), final leg owns push+PR+receipt | inline hand-offs discarded for this unit | project
D5 | 2026-12-27 | decision | Q1 | human-owner | pi-web ask form 5200ec6f, owner prose: "Si hay alguna funcionalidad que falte en pi-core, hay que abrir una issue para integrarla antes de seguir con este paquete" | verified in this session: the decision-donation REGISTRY exists (unit 1109 S8) but NO CONSUMER reads `getDecisionProfiles()` — `signal run` resolves the provider only from operator config `decisions.provider` (signalone/templates.ts resolveDecisionProvider), unlike the embed analog whose chain is registry → console → materialization. The donation needs a consumer before Clef 2 preconfiguration works. Owner rule: open a pi-core issue for it BEFORE continuing this package | skip-the-gap assumed — refused; the gap is opened as a tracked pi-core issue | project

## Path-protection records (P3 — the qdiv0 companion suites)

```text
path-protection-records@1
kind | paths | phase | date | authority | justification
justification | packages/pi-qdiv0-agentic-workflow/test/registration.test.ts | P3 | 2026-12-27 | execute-phase | the new qdiv0 companion's both-registered/AC1 suite is the P3 deliverable (issue #1124 P3 — the mirror of the nan registration suite)
justification | packages/pi-qdiv0-agentic-workflow/test/tier-routing.test.ts | P3 | 2026-12-27 | execute-phase | the new qdiv0 companion's ladder-rule and AC4 suite is the P3 deliverable
justification | packages/pi-qdiv0-agentic-workflow/test/decision-donation.test.ts | P3 | 2026-12-27 | execute-phase | the new qdiv0 companion's Clef 2 decision-donation suite is the P3 deliverable (AC5)
justification | packages/pi-qdiv0-agentic-workflow/test/docs-parity.test.ts | P3 | 2026-12-27 | execute-phase | the new qdiv0 companion's README-parity suite is the P3 deliverable
justification | packages/pi-qdiv0-agentic-workflow/test/catalog-parity.test.ts | P3 | 2026-12-27 | execute-phase | the new qdiv0 companion's catalog-parity suite is the P3 deliverable (AC4)
justification | packages/pi-qdiv0-agentic-workflow/test/model-facts.test.ts | P3 | 2026-12-27 | execute-phase | the new qdiv0 companion's derived-capability-record suite is the P3 deliverable (S8)
justification | packages/pi-qdiv0-agentic-workflow/test/phase-batching.test.ts | P3 | 2026-12-27 | execute-phase | the new qdiv0 companion's phase-batching policy suite is the P3 deliverable (S8)
```

## Recorded facts (provenance — not questions)

- **pi-core is the edit site**: #1109 landed 2026-12-27 (PR merged, fast-forward
  53f8ba5f3), satisfying the issue's soft-order dependency; the seams are edited
  in `packages/pi-core/src/config/` directly, no later migration (IR6).
  Basis: `docs/workflow/PACKAGES.md:9-24`, planning-evidence E-4.
- **The namespace spelling is the colon** (`nan:balanced`, `qdiv0:balanced`) —
  the owner's ask in issue #1124 § Design; the dot form stays the recorded
  fallback only if the schema seam's evidence refuses the colon (issue: "If the
  colon is refused at design, the whole feature still holds with dots"). The
  bare-name rename supersedes in one change (IR6) with the migration note.
- **No `quality` posture for qdiv0, no embed/rerank donation, no premium rung** —
  issue § Design + § Non-negotiables, adopted verbatim as non-goals.
