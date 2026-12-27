# decisions — 1124-qdiv0-preset-package

Append-only open-questions ledger. The `open-questions@1` block is unfenced
(the reader skips fenced examples — the block must be raw pipe rows).

open-questions@1
id | date | type | question | blocks | search-receipt | options | route
Q1 | 2026-12-27 | open-question | Both-installed selection semantics: when `presetProfile` names only one provider (e.g. `["nan:balanced"]`) with both companions registered, does the seam append the other preset's default entry (today's behavior) or suppress it? | pins the both-installed suite in P1; wrong guess = AC1's exact-two-postures test contradicts the seam | packages/pi-core/src/config/merge.ts:183-203 (wholesale presetProfile merge); packages/pi-core/test/config-merge.test.ts (current fallback behavior); issue #1124 § Open questions | append default — today's behavior, issue's "deliberate fallback" reading; a selection minus one provider still resolves something usable \| suppress — a selection is exhaustive, unnamed providers contribute nothing; stricter provenance but a one-companion install resolves nothing for the other \| Decide for me \| Explain the options | design
Q2 | 2026-12-27 | open-question | Package name: confirm `@gtrabanco/pi-qdiv0-agentic-workflow` (the issue reads the chat request's `pi-qdiv0-nan-agentic-workflow` as a slip) | names the 13th member; wrong name = package rename after tests/CI ship | issue #1124 § Open questions; worktree name feat-1124-qdiv0-preset-package; owner Engram decision 2026-12-27 (pi-core embed → pi-nan/pi-qdiv0) | `@gtrabanco/pi-qdiv0-agentic-workflow` — recommended, mirrors nan, matches all three evidence sources \| `@gtrabanco/pi-qdiv0-nan-agentic-workflow` — the literal chat spelling \| Decide for me \| Explain the options | design
Q3 | 2026-12-27 | open-question | Free-profile name: `qdiv0:no-credits-continue-working` (mirror of nan's, recommended) vs a shorter `qdiv0:free` | the profile id is API surface (presetProfile selection + chain names) once tests pin it | issue #1124 § Open questions ("the mirror is recommended"); packages/pi-nan-agentic-workflow/src/preset.ts PROFILES | `qdiv0:no-credits-continue-working` — recommended, mirroring eases cross-provider reads \| `qdiv0:free` — shorter id, same posture \| Decide for me \| Explain the options | design
Q4 | 2026-12-27 | open-question | Execution route for this unit: Relay legs (packet at .agentic-workflow/relays/1124-qdiv0-preset-package, one phase per leg + fresh-context coherence review) or inline hand-off (`/execute-phase 1124-qdiv0-preset-package P1` turns)? | the triage's relay-seam is `ask` (relay.seam absent = relays) and the lane must not hand off before the owner answers | runner unit-route triage output 2026-12-27 (relay: bootstrap-needed; relay-seam: ask); docs/features/1124-qdiv0-preset-package/SPEC.md Triaged steps | relay legs — fresh context per phase, the triage's printed default; final leg owns push+PR+receipt \| inline — this session hands off one phase per turn, cheaper tokens, less isolation \| Decide for me \| Explain the options | unit-lane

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
