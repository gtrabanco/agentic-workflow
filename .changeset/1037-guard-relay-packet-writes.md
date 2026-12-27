---
"@gtrabanco/agentic-workflow": minor
"@gtrabanco/pi-core": minor
"@gtrabanco/pi-agentic-workflow": minor
"unit-lane": minor
---

fix(1037): guard bash writes to relay packets — L2 pre-filter + L3 settle audit + the wired #444 judgment

The Complete-transition packet gate (issue #1016) reads the write/edit channel
only; a shell call reached the same packet document with nothing in front of
it. The protection is a three-layer cycle over one invariant — a relay packet's
documents cannot reach a state a legitimate writer would refuse, whatever tool
wrote it.

`@gtrabanco/pi-core` gains `guards/relay-bash-guard`: a closed direct-write
pattern set (`sed -i`, `>`, `>>`, `tee`, `truncate`, `cp`) aimed at a guarded
packet document refuses the bash `tool_call` with the consent-gated wording
naming `runner relay check <slug>`, its written question, the options and the
answer route; no shell grammar is parsed beyond that set and the #606/#654
exclusions (device sinks, embedded and out-of-project paths) never reach the
filter. `guards/relay-settle-audit` is the net under the filter: once per
settle the guarded documents are hashed before and after, a change with a
legitimate writer's record is permitted and left written, and a change with no
legitimate writer is a finding with the derived undo/retry — never a block.
The #444 SystemOne judgment rides along as a signal, never authority, and fails
open with the unavailability reason recorded.

The Pi extension wires the bash branch beside the L1 write/edit guard (order
untouched) and audits at the settle boundary with the session's own tool
record. `skills/unit-lane/references/RELAY.md` documents the cycle and the
conduct rule beside §Receipt boundary; `docs/workflow/CONFIG.md` publishes the
closed pattern vocabulary.
