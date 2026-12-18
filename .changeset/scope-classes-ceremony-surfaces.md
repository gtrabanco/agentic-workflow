---
"@gtrabanco/agentic-workflow": patch
---

fix(merge,scope-manifest): a duplicated base row unions through the sides; the ceremony surfaces join the non-affecting class

Two defects the #1048 audit surfaced:

1. `blockMap` refused `invalid-document` when any unpoisoned side carried a
   duplicated row key — but a merge-base can be malformed at source (the dup
   1045 row ROADMAP.md carried), and the union still has a deterministic
   answer. A duplicate is ambiguity now, on every side: the sides' agreement
   decides, a real disagreement still conflicts.
2. `NON_AFFECTING_DIRS` gains the session-log fragment carrier
   (`.agentic-workflow/journal/`) and the relay packet home
   (`.agentic-workflow/relays/`) — a log-session push between a review and
   its audit no longer voids the review's receipt. Non-named
   `.agentic-workflow` subdirs stay fail-closed.
