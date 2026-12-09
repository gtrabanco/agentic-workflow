---
"@gtrabanco/agentic-workflow": patch
"@gtrabanco/pi-agentic-workflow": patch
---

fix(dimension-regression): a `## Log` receipt is an entry, not a physical line

The evolution-regression gate's evidence predicate read one physical line per
`## Log` entry: the entry's id opened the line and the `runner
dimension-regression` mention had to be on that same line. An operator who
wrapped the receipt — the shape the unit-doc grammar itself declares, since an
`L` quote rides a fenced block below its bullet — wrote and committed a run the
gate could not see, and the report answered `evidence | none` with `verdict |
refused`. The same shape is in this repository's own corpus.

The reader now judges the entry: a bullet opens it and its body runs to the next
entry bullet, the next heading, or a blank line it cannot continue through — a
blank line continues it only when an indented line follows, which is the
loose-list form markdown keeps in the same item. Both predicates read that body,
so a wrapped `E`/`G` receipt counts and a wrapped `D` decision still names the
dimension it retires, and the two can no longer disagree about what one entry
says. An entry never borrows the next one's text.

Behaviour delta, measured by a 13-state differential over the base reader and
the change: the three wrapped receipt shapes (the reported two-line form, the
loose-list form, a command split mid-token) go from `evidence | none` /
`refused` to `evidence | <path>` / `clean`; an uncommitted wrapped receipt is
now the `uncommitted` state issue #886 named instead of collapsing into `none`;
and a wrapped `D` line now clears `dimension-dropped`. Every other state — the
unwrapped receipt, the missing receipt, the boundary entry, a mention inside an
`L` quote, an unwrapped decision, a decisionless drop, `not-applicable`, the
absent carrier — is byte-identical to the base output.

Closes #892
