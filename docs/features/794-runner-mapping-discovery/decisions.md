# Decisions — 794 runner-mapping-discovery

Append-only conversation for this unit. Open questions are `open-questions@1`
rows; each records its provenance search before it was asked and its resolution
when the owner answers.

## Open questions

`questions: none` — the request (tracked issue #794) names the reproducer, the
expected behaviour, both root causes with file:line, the approach decision
(C1 + C2 chosen by the owner, C3 rejected, C4 out of scope), the surfaces, the
four acceptance criteria, the blast radius, a rollback strategy and an explicit
deference list. The pre-spec carries the receipts
([docs/pre-spec/2026-12-03-794-runner-mapping-discovery.md](../../pre-spec/2026-12-03-794-runner-mapping-discovery.md)).

## Owner decisions carried into the unit

- **D1 (owner, issue #794 §Considered fixes)** — C1 + C2 is the fix: C1
  enumerates every registry subcommand in `agentic_workflow_run`'s description
  behind a parity test; C2 rewrites the `discovery` row so the by-name codemode
  call is the primary route and the search fallback is described honestly.
  C3 (typed tools per subcommand) is rejected; C4 (upstream pi change) is out
  of scope.
- **D2 (owner, issue #794 §Depends on)** — no dependencies; the residual
  deltas (a) and (c) are tracked separately and must not merge into this fix.

## Plan-stage decisions (2026-12-03)

- **D3 — the enumeration is derived, not hand-listed (scope: unit-only).**
  The description's full subcommand enumeration is built at runtime from the
  paired crate's published registry: `createRequire` resolves the sibling
  `@gtrabanco/agentic-workflow` dependency, and `HELP_REGISTRY`'s keys — the
  superset covering both halves (79 names, every `RUNNER_COMMANDS` key
  included) — render the enumeration line. The dependency is pin-paired, so
  runtime parity holds by construction; the workspace parity suite
  re-asserts it at test time against the same tree, so a subcommand added
  without a paired cut goes red twice (test-time and, on a stale paired
  crate, no — runtime names the older pinned crate: the pairing rule, not
  the description, keeps the two trains together). Failure to resolve the
  dependency degrades to the current families-only description instead of
  breaking tool registration. Alternatives discarded: a static list with a
  test-only parity gate (drift-prone between cut and publish windows), and
  C3 typed tools (rejected by the owner, D1). Scope is unit-only because it
  is one string's construction inside one spec function.

## Open questions (open-questions@1)

One plan-owned fact remains; it is batched with the execution hand-off's
relay/inline ask in the same form-turn. Routed `unit-lane` (plan-owned
proprietary): the close-out's verification route depends on the answer, the
implementation does not.

```text
open-questions@1
id | date | type | question | blocks | search-receipt | options | route
Q1 | 2026-12-03 | open-question | S3/S4's live-canary legs — does the owner cut + publish a canary from this unit (npm publish, owner credential act), or do the legs stay recorded as pending-owner verification on the PR? | nothing proceeds differently during implementation; the answer decides the close-out's verification route | scripts/canary-tag.test.mjs:2-60 (the cut is scripted); AGENTS.md authoring-checkout vehicle paragraph (dogfooding without publish exists); release step skipped by triage ("not a feature"); version-parity gates guard the pairing | A — cut + publish at close-out: the ACs' live leg runs this session (needs npm rights) | B — record pending-owner verification: the PR carries the legs as dated manual rows, the owner cuts the canary when convenient | Decide for me | unit-lane
```

## Gaps with no question

`none — no questions: every claim was settled by provenance or research` for
the plan-stage ask; Q1's answer arrived with the execution hand-off (below).

## Execution decisions (2026-12-03)

- **D6 (leg 3, unit-only scope) — the protection freeze boundary re-positioned
  from P2 to P3.** P3's own phase gate reached its real change set and failed:
  the shipped matrix judges a modify of a pre-existing test file post-freeze as
  needing an approval record (author `human-owner`). The
  `path-protection-plan@1` block had `freeze-after: P2` — set when it declared
  only the created parity suite; the fingerprint-stamped plan's P3 box always
  named the injection suite as a relevant file, i.e. the last test-file edit
  of the unit happens at P3. The boundary belongs after it: P1–P3 stay
  pre-freeze, and from P4 on any test-file edit still needs an approval
  record — no protection is dropped, it is positioned where the tasks put the
  last edit. Precedent: leg 1's G3 (same block, same repair kind). Recorded
  as G8; the tasks fingerprint is unchanged (the block sits outside
  `## Tasks`).

## Fold decisions (2026-12-03)

- **D8 — the enumeration is a build-time projection, not a runtime read
  (scope: unit-only).** Supersedes D3's mechanism; D3's conclusion — the names
  come from the paired crate's published registry, never a hand-maintained list
  — stands. F1 showed what D3 could not: reading `HELP_NAMES` by importing
  `help.mjs` at extension registration pulls ~30 modules (19 `ceremony/*`) into
  every pi session to learn a list the description needs only when a deferred
  search runs (43.6–52.8 ms cold under bun, 87–110 ms under node). The read
  moved to build time: `scripts/runner-subcommands.mjs` imports the pinned
  crate's `HELP_NAMES` once and writes the committed leaf
  `src/extension/runner-subcommands.generated.ts`, which `workflow-tools.ts`
  imports statically (0.8–0.9 ms, no top-level await, no module graph). The
  committed leaf is why the gate's peer-floor leg still type-checks `src/`
  alone. Drift is never silent: `test/runner-subcommands.test.mjs` compares the
  leaf to the live registry (names), to the generator's rendering (bytes) and to
  a sorted-unique order, and the built extension may not name `runner/help.mjs`.
  The families-only fallback text is gone with the runtime resolve it existed
  for — a broken install now degrades where it always did, at the spawn
  (`runner-unavailable`), not in the retrieval document. Rejected: a source-text
  parse of `help.mjs` (a hand parser becomes runtime risk where the registry is
  executable), lazy registration from a `tool_call` handler (the door must be
  findable by the *first* search, so the cost would only move and a load-order
  dependency would be added), and a crate-side lazy ceremony import (the crate
  is not in `## Surfaces`; recorded in `## Future` for its own triage). C1's
  duplicate preamble folded into the same edit: one description constant, since
  C1's recorded trigger was the next wording edit of that preamble.

## Escape records (path-protection-records@1)

```text
path-protection-records@1
kind | paths | phase | date | authority | justification
justification | packages/pi-agentic-workflow/test/runner-description-parity.test.mjs | P4 | 2026-12-03 | execute-phase | P4's whole-gate node-compat leg exposed a latent defect of the P1 first-cut suite that its bun-only red/green runs could not see: the `test` identifier resolved through bun's ambient global, so `node --test` failed with `test is not defined`. The repair is the canonical `import { test } from "node:test"` the package's 99 sibling suites carry; no assertion moved, weakened or narrowed (IR3 clean — the node leg then runs the same green assertions the bun leg already held). Post-freeze under D6's `freeze-after: P3` because the unit's last test-file edit was scheduled at P3.
approval | packages/pi-agentic-workflow/test/runner-description-parity.test.mjs | P4 | 2026-12-03 | human-owner | Owner approved 2026-12-03 (ask 1c64b045, option `approve`): the one-line import repair to the unit's own red-first suite is authorized as an execution defect of P1's first cut, not a scope change — the parity assertions are exactly those P1 committed.
```

## Owner answers (decide stage, 2026-12-03, newest last)
- **D4 (hand-off route, owner)** — **relay legs**: the execution phases
  P1–P4 run one per fresh Relay leg from the packet
  `.pi-web/relays/794-runner-mapping-discovery/`, plus one coherence-review
  leg (5 legs total, per the triage block); the close-out ladder runs in the
  last leg. The inline `/execute-phase` hand-off is not taken.
- **D5 (Q1 → option B, owner)** — **pending-owner verification**: the
  live-canary legs (S3/S4's published-train half) are recorded as dated
  manual rows on the PR; the in-session evidence covers the built surface
  (P4's probes) and the owner cuts + publishes the canary when convenient,
  after which AC3/AC4's live rows complete. `Decide for me` was not needed —
  the owner picked B directly.
