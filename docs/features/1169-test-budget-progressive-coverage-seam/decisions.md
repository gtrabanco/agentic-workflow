# decisions — 1169-test-budget-progressive-coverage-seam

Append-only open-questions ledger. The `open-questions@1` block is unfenced
(the reader skips fenced examples — the block must be raw pipe rows).

open-questions@1
id | date | type | question | blocks | search-receipt | options | route
D1 | 2026-12-30 | decision | Q1 (relay-seam ask, pi-web form 9040f6cc) — how should the six execution phases run: relay legs or inline hand-offs? | the triage's `relay-seam: ask` stops the lane for this answer; on relay the packet activates and leg 1 dispatches | triage block (`relay: bootstrap-needed`, `relay-seam: ask`); #1040 precedent (its decisions recorded relay legs too) | relay legs — packet at .agentic-workflow/relays/1169-test-budget-progressive-coverage-seam; legs = 6 phases + 1 coherence review; the final leg owns push, PR (`Closes #1169`), the review receipt and `relay check` PASS | inline — this session would hand off one phase per turn, packet parked | human-owner | project
D2 | 2026-12-30 | decision | Q1 | human-owner | pi-web ask form 9040f6cc (2026-12-30), transcribed here | relay legs chosen — the owner's recorded answer; inline discarded for this unit | project
