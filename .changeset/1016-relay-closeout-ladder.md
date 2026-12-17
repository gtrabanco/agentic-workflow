---
"@gtrabanco/agentic-workflow": minor
"@gtrabanco/pi-agentic-workflow": minor
"unit-lane": minor
---

fix(1016): wire the close-out ladder into the relay Complete transition

A relay could reach `State: Complete` with no open PR and no current review
receipt because `relay check` existed and nothing in the leg's execution path
invoked it. Three seams now carry the ladder: the `unit-route --triage`
`relay-next:` addendum names the final duty on the bootstrap/draft relay
branches, the `agentic_workflow_dispatch_relay` handover prompt repeats it, and
the Pi `tool_call` handler runs the same packet fault set over a write/edit
that would leave `.agentic-workflow/relays/<slug>/status.md` at
`State: Complete` — refusing with the existing fault wording and the repair
command while any fault remains.

The crate gains the `@gtrabanco/agentic-workflow/relay/complete` library
subpath (`completeTransitionFaults`) that `checkPacket` owns the fault set for;
`checkPacket` accepts the proposed baton text and returns its faults beside the
unchanged printed block. `skills/unit-lane/references/RELAY.md` §Receipt
boundary and §Bootstrap publish the final duty and the transition gate.
