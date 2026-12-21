---
"@gtrabanco/agentic-workflow": patch
"@gtrabanco/agentic-workflow-schema": patch
---

fix(fix/1107): receipt staleness attribution

When a review receipt, a gate receipt or audit-pr-gate's BLOCKED verdict goes
stale, the judge already holds the changed delta — it now explains it. A new
`review-receipt/attribution.ts` module answers, per changed path, its origin
(`main`-integrated vs `branch`), its introducing commit (short sha + subject),
whether a merge resolved it against both parents (`conflict-resolved`) and its
closed class (`non-affecting` / `ceremony-bookkeeping` / `affecting`, read from
the existing scope-manifest matchers), rendered as one grouped line
(`main-integrated: N paths · bookkeeping: M · branch-substantive: K`) beside the
flat path list. Attribution explains, it never exempts: every verdict, exit code
and marker stays byte-identical, and an unresolvable delta omits attribution
(`attribution: n/a`) instead of inventing one.

`STALENESS_ATTRIBUTION_CLASSES` is published from the schema package's
`vocabularies.ts` and read by the crate; the schema README carries the
`staleness-attribution@1` block. The branch's `relay/config-text.ts` reader is
also made Promise-typed and its suite moves to `node:test`, which repairs the
package build the previous branch commit left red.
