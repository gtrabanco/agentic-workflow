---
id: 2026-12-26-fix-1037-guard-relay-packet-writes
request: "--from-issue #1037"
shape: fix
elicitor: zai-glm
implementer: zai-glm
same-family: this pi-web lane runs one model family on a solo-owner repository; the issue body is the owner's own approved verdict cycle (2026-12-17), so the design input is owner-authored, not model-elicited
questions: FIX-01, FIX-03
---

```text
pre-spec-row@1
field | value | provenance | receipt
reproducer | bash (`sed -i`, `>`, `>>`, `tee`, `truncate`, `cp`) can mutate a relay packet's documents bypassing the L1 write/edit guard delivered by PR #1034; a packet reaches `State: Complete` state text through the shell channel that L1 never sees | request | issue #1037 Summary + Layers table
expected-behaviour | three-layer verdict cycle (owner-approved 2026-12-17): L2 deterministic pre-filter on bash `tool_call` firing only on guarded paths and direct-write patterns, refusing consent-gated with the repair command; SystemOne judgment (#444 `signal run`) if and only if available, fail-open with reason recorded; L3 close-out sha audit over guarded paths at the settle boundary, with undo/retry derivation from the session's own accumulator, never bash re-parse | request | issue #1037 §The verdict cycle + §Layers + §Constraints
blast-radius | `packages/pi-agentic-workflow` (L2 filter + L3 auditor wiring), `packages/agentic-workflow` (guarded-path vocabulary owner, if a new row is needed), `skills/unit-lane/references/RELAY.md` (conduct rule beside §Receipt boundary); guarded-path exclusions already encoded by `path-protection-records@1` (#606 lesson) | repository | issue #1037 §Surfaces + §Constraints; `packages/agentic-workflow/src/path-policy.ts:46`
lane-collision | free — no other unit doc touches these files; fix 1016 (merged) owns the L1 write/edit carrier, feature 654 (merged) owns the guard-plugin seam | repository | `ls docs/fix docs/features` ; `tools.agentic_workflow_status` unit: none on this branch
reversibility | reversible by reverting its own diff — new guard modules + wiring + docs; no data migration | repository | issue #1037 scope table
```

## Open questions surfaced (resolved by the issue itself, recorded for the trail)

Both questions the checklist raises are answered by the issue body's own
tech-spec sections; none needs an owner turn. Recorded here because
`questions:` names them.

- **FIX-01 (reproducer)** — the issue names no single shell command; the
  reproducer class is stated by the cycle itself (direct-write patterns on
  guarded paths). The red tests at implement time construct exact commands
  (`sed -i` on a packet's `status.md`, `tee` on `charter.md`).
- **FIX-03 (blast-radius)** — settled by the issue's §Surfaces; confirmed in
  tree: `relayCompleteGuard` carries L1 at
  `packages/pi-core/src/guards/relay-complete.ts` and its wiring sits at
  `packages/pi-agentic-workflow/src/extension/index.ts:929`.

## Decision inputs the issue already fixed (never re-asked)

- The verdict cycle is owner-approved (2026-12-17) — designs must not re-derive
  it, only implement it.
- L2's trigger set is closed: bash only, guarded paths, direct-write patterns —
  **never a general bash parser** (#606 trap; #610 retirement stands).
- Fail-open on SystemOne unavailability with the reason recorded; verdict is
  signal, never authority.
- L3 sha audit cost: per-settle over guarded files only (O(100) hashes), never
  per-tool-call (#1021 cost lesson).
- Undo derives from the session's own tool record, never from a bash re-parse.
