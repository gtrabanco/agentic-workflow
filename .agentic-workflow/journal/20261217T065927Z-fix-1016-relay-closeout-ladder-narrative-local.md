## 2026-12-17T06:59:27Z — fix/1016-relay-closeout-ladder — 1016 relay closeout ladder
- **Commits:** 6 (`89e68467…e153f48e`)
- **Files:** 22 files
- **Summary:** Applied issue #1016: relay seeding and dispatch handover name the close-out final duty, and the Pi tool_call seam refuses a write/edit leaving a packet's status.md at State: Complete while any relay check fault remains.
- **Decisions:** D1 the Complete-transition gate reuses checkPacket's fault set through relay/complete.mjs; D2 the seeding names the coherence-review leg's close-out half; D3 the handover prompt carries the duty in one line; D4 the guard reads the proposed post-write text; D5 RELAY.md owns the final-duty wording.
- **Next:** Run the full deterministic gate and open the PR closing #1016.
