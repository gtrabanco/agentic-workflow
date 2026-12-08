## 2026-12-07T17:25:41Z — fix/863-relay-leg-dispatch-reference — narrative


The 859 relay resolved both leg tiers and still dispatched legs 1 and 3 on the
conductor's model, because nothing carried the reference into the call. This unit
makes the reference reach the call mechanically and closes the three structural
causes the issue names.

### What landed

- `packages/agentic-workflow/src/relay/dispatch.mjs` — the one owner of "pending
  leg → concrete reference": the baton's phase cursor picks the leg kind, the
  catalog's `relay.legs`/`budget_tier` rows pick the tier, the existing
  fail-closed route chain yields the model. `relay tiers`, `relay check` and the
  router consume it; the router's private copy is gone and `RELAY_PACKET_ROOT`
  joins the module, so the packet path has one literal.
- `relay check` prints `dispatch:` — the line a restarted lane reads — as
  `relay-dispatch@1` (`node . · tier · model · thinking · source`), with
  `unresolved — <reason>` when the route holds no reference and the packet
  verdict untouched either way. `--global`/`--project` now apply to it; `budget`,
  `obligations` and `closeout` keep refusing them.
- `packages/pi-agentic-workflow` — a `tool_call` handler fills `model` and
  `thinkingLevel` on `dispatch_relay` before it runs, from the packet's own baton.
  Operator values win per field, a foreign packet and a baton that owes no leg
  are untouched, a workflow packet with no reference is refused with the JSON path
  and the repair, and pi-web's consent gate is never touched.
- `skills/unit-lane/references/RELAY.md` §Model routing binds the seam, names the
  pi-relay wording it supersedes and forbids the inheritance; the guide's machine
  region and the gate inventory carry the new grammar row.

### Gate

`bun scripts/local-gate.mjs --jobs 3` — PASS, 22 steps in 617s, root suite 153
suites green. Two repair rows ride with the unit and are recorded in its Log: the
corpus-delta sweep's per-test budget (84.9s measured against a 90s bound, so the
pool killed it) and the inventory's machine-table re-pin for the new row.

### Next

The owner reviews the diff: no `review-change`/`audit-pr` runs on this change by
instruction, and the merge is the owner's.
