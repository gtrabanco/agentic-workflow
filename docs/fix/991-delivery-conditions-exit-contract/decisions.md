# 991-delivery-conditions-exit-contract — decisions

Append-only. Questions and their resolutions live here; a correction never
rewrites a line.

## Path-protection records

```text
path-protection-records@1
kind | paths | phase | date | authority | justification
justification | tests/capability-inventory.test.mjs | P1 | 2026-12-19 | execute-phase | the suite's A6 integer pin (subsystems.length 12) predates feature 995's inventory repair (db0d369a3) that landed on main through the merge; the repair updates the count to 16 with the four rows named in the message — the deleted-rows and added-rows assertions that decide the invariant are untouched, so this is a stale-count re-pin, never a weakened assertion (IR3)
```
