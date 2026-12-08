---
"@gtrabanco/agentic-workflow": patch
"@gtrabanco/pi-agentic-workflow": patch
---

fix(runner): the dimension-regression evidence leg names its state (issue #886)

The evolution-regression gate refused a review-surface change until a unit doc's
`## Log` recorded a run of the gate, and a `refused` receipt explained nothing:
an operator who wrote the line and re-ran still saw `evidence | none`, because
the evidence leg enumerated unit docs from the committed range
(`git diff --name-only <base>..HEAD`) — a receipt written into a unit doc whose
last commit predates the base was invisible, and one written into a doc inside
the range was silently counted even though the push would not publish it.

Three states now replace those two answers, and each names its own next step:

- `evidence | <path>` — a committed `E`/`G` line in a unit doc the range carries.
  The only state that answers `clean`, because it is the only one the push
  publishes.
- `evidence | uncommitted · <path>` — the line exists in the working tree only;
  the refusal says `commit the ## Log line, then re-run`.
- `evidence | none` — nothing anywhere; the refusal says to record the run, and
  names the committed-tree rule so the next run is not a surprise.

The unit-doc set is read from the range *and* the working tree
(`git status --porcelain`), and each doc carries its published text beside its
working text, so "the receipt is not written" and "the receipt is not committed"
are different findings. No consumer parses the block: the codes, the `evidence |`
line shape and the exit contract are this module's own, its sibling suite is the
carrier the gate inventory names, and the two pre-existing asymmetric reads (the
`D`-line leg and the head-side dimension table) are recorded, unchanged, under
the unit's Known pre-existing issues.

Behaviour delta, deliberate: an uncommitted line in a unit doc the range already
names used to render `clean`; it now refuses with the commit step, because a
clean verdict for a receipt the pushed commits do not carry is the same false
signal in the other direction.

Closes #886
