---
"@gtrabanco/agentic-workflow": patch
---

fix(runner): the dimension-regression head side is the committed head (issue #893)

`dimension-regression` compared the dimension table between two different
things: the base table came from `git show <base>:…`, while the head table came
from the filesystem. An uncommitted edit of the carrier therefore moved the
measured head set, and the verdict stopped being a function of what the push
publishes:

- a range whose commits **drop** a dimension answered `verdict | clean` while
  the working tree still carried the row — a published drop hidden by an
  uncommitted restore;
- a range that publishes **no** drop refused `dimension-dropped` while the
  working tree had the row removed — a finding for something the push never
  publishes.

Both sides are now read at their commit — the base revision and `HEAD` — and the
carrier's presence (the `#717` scope restriction) is read from the same head
commit, so the report cannot claim a carrier the head does not carry nor hide
one it does. That presence read is the only behaviour delta beyond the two
directions above: a working tree that deletes a carrier its head commit carries
no longer answers `carrier-missing`; it reports the head's own state.

The `#886` three-state evidence leg is untouched: naming a receipt that exists
but is not committed is that leg's contract, and it is the only place where the
working tree is the subject.

Closes #893
