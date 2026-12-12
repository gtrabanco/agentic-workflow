---
"@gtrabanco/agentic-workflow": minor
"@gtrabanco/pi-agentic-workflow": minor
"unit-lane": minor
---

fix(863): a relay leg never dispatches on the conductor's model

The 859 relay resolved both leg tiers correctly and still dispatched legs 1 and
3 on the conductor's model (`nan/glm5.3-flash` + `high`), because the reference
reached the call only when the conductor copied it out of `relay tiers`' block:
one leg at bootstrap, one after a lane restart that never re-ran `tiers`. The
reference now reaches the call mechanically, through three surfaces that cannot
disagree.

**The crate.** `packages/agentic-workflow/src/relay/dispatch.mjs` is the one
owner of "pending leg → concrete reference": the baton's phase cursor names the
leg (`Phase: P<n>` is an execution leg, `Phase: done` is the coherence review,
`Complete`/`Needs help`/unreadable owes none), the catalog's `relay.legs` +
`budget_tier` rows name the tier, and the existing fail-closed route chain turns
it into a `provider/modelId`. `relay tiers`, `relay check` and the router consume
it instead of re-deriving it — the router's private copy is deleted and
`RELAY_PACKET_ROOT` joins the module, so the packet path has one literal instead
of two.

**`relay check`.** The packet block gains the pending leg's `dispatch:` line —
`leg <leg> · tier · model · thinking · source` — which is the restart path's
missing reference; an unresolvable route prints `unresolved — <reason>` and never
moves the packet verdict, because a broken route is not a broken packet. The
mode therefore accepts `--global`/`--project`, the pair `tiers` already takes,
and the flags stay refused for `budget`, `obligations` and `closeout`.

**The pi package.** A `tool_call` handler runs before `dispatch_relay` (pi-web's
own tool) and fills `model` — plus `thinkingLevel`, omitted when the tier reads
`inherit` — from the packet's own baton, so a leg needs nothing typed. The
operator wins per field; a packet outside `.agentic-workflow/relays/<slug>/`, a
baton that owes no leg and a missing baton all pass untouched; a workflow packet
whose route yields no reference is **refused** with the JSON path and the repair,
never left to inherit; pi-web's human-consent gate is untouched.

**The contract.** `skills/unit-lane/references/RELAY.md` §Model routing binds the
seam, names the pi-relay wording it supersedes ("omit `model` and `thinkingLevel`
to inherit them") and forbids the inheritance; the `relay-dispatch@1` block joins
the guide's registered normative surfaces.
