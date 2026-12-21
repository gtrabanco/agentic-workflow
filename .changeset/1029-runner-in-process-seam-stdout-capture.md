---
"@gtrabanco/agentic-workflow": patch
---

fix(1029): pin the in-process seam's foreign-write capture rule as its own unit

The AsyncLocalStorage guard from 7eb737dec (landed unshielded riding #807's
PR) becomes the seam contract's own named rule: a write issued outside the
seam run's async context — the host's stdout traffic, `node --test` reporter
frames included — passes to the real stdout untouched and is never captured
into the machine receipt, the same bytes a spawned run answers. The F36 case
in the workflow-status sensor suite pins both directions red-first; the
workflow docs and the scaffold's test-economy template carry the rule where
seam consumers read it. No product byte changes: the guard already shipped.
