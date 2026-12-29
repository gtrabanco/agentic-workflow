## Process

1. **Build the queue.** Take every `folded: no` fix-now row, or the explicit ID
   subset, in severity/id order. `replan-in-unit` rows emit `REPLAN`; they stay
   on the same SPEC/branch/PR and never become issues. **Empty batch:** an
   empty queue (zero findings taken) prints a REPAIR-RECEIPT with batch class `none`
   and nothing folded — a receipt only, no flips, no commits.
2. **Form the fewest atomic correction groups.** Findings may share one group
   only when all boxes pass:

   - one root cause or one homogeneous mechanical correction owns them;
   - one validator set proves every member fixed;
   - they can ship and roll back together without partial correctness;
   - no member needs a separate product/architecture decision or stronger
     release sequence;
   - the combined diff remains reviewable and inside the current unit.

   Shared files are neither required nor sufficient. A cross-file auth repair
   may group; two unrelated nits in one file may not. Record each group's IDs,
   shared cause, validators, and rollback boundary before editing.
3. **Repair one group at a time.** Diagnose the shared cause, implement the
   smallest complete correction, and add/update regression coverage for every
   behavioral member. Use the strongest tier required by the most subtle member.
4. **Verify.** Run the group's validators plus the project gate (owner:
   `LEDGERS.md` §gate-ran@1). Red →
   continue repairing only this group. Same failure with no diff twice →
   `BLOCKED NO-PROGRESS`; never commit red or weaken a check.
5. **Path-protection checkpoint.** Before a single row is flipped or committed,
   run the Tier 1 gate over the batch: the group's working tree plus the batch's
   committed range. It is the fold's own step — nothing else in the fold's list
   reads the protected matrix — and it has exactly one phase meaning. The
   executable spelling is the preflight's (the `path-guard` sibling binary
   `@gtrabanco/agentic-workflow` ships, owner:
   [`PREFLIGHT.md`](../../execute-phase/references/PREFLIGHT.md)); the
   grammar it takes is this block:

   ```text
   fold-path-checkpoint@1
   # checkpoint: path-guard --unit <unit-dir> --phase <P<n>> --base <batch base>
   # phase: <P<n>> is the unit doc's last declared phase — the highest P<n> its Tasks section declares
   # degraded: malformed-declaration
   reason | batch
   clean | pass
   justified | pass
   approved | pass
   missing-config | pass · the DEGRADED line is quoted
   malformed-config | pass · the DEGRADED line is quoted
   protected-modification | frozen (path guard fail) → PATH-PROTECTION-ROUTE
   approval-required | frozen (path guard fail) → PATH-PROTECTION-ROUTE
   undeclared-test | frozen (path guard fail) → PATH-PROTECTION-ROUTE
   unmatched-record | frozen (path guard fail) → PATH-PROTECTION-ROUTE
   malformed-declaration | degraded — the verdict is quoted and the fold proceeds
   ```

   `<batch base>` is the head the review judged — the ref
   `bunx -y @gtrabanco/agentic-workflow@$(awk -F'"' '/"version"/{print $4; exit}' "${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}/npm/node_modules/@gtrabanco/pi-agentic-workflow/package.json") repair-receipt emit --reviewed` takes — never the group's own first
   commit, so the checkpoint reads the whole batch. `<P<n>>` is the **unit doc's
   last declared phase**: a fold repairs a plan that already declared its steps,
   so the batch belongs to the plan's last phase, that is the label a record
   written here carries, and `emit` re-derives the same one.

   A `pass` proceeds. A `fail` on any row but the degraded one **stops the group
   before its flip** — the clamp table's `frozen (path guard fail)` class — and
   prints:

   ```text
   GATE REJECTION — path-protection
   Reason: <the gate's `PATH-GUARD fail — <reason>` line>
   Return route: the batch's records — a `justification` row per protected path,
     and for an `approval` requirement the human owner's row, never the fold's
   ```

   The fold writes the `justification` rows itself: one append-only
   `path-protection-records@1` row per protected path in the unit's
   `decisions.md`, appended to the unit's **existing**
   `path-protection-records@1` block — creating that block (header row
   included) only when the unit has none, because the record set is one ledger
   and the guard's reader unions every `path-protection-records@1` block it
   finds (a row in a second block answers the checkpoint too) —
   with `authority` `execute-phase`, the grammar's only legal
   value for that kind. It **never** writes an `approval` row: that authority is
   `human-owner` and the grammar validates it, so it asks instead of claiming
   (`IR10`). A `post-freeze` modification therefore answers
   `protected-modification` until the fold's row exists, then
   `approval-required` until the owner answers — and a repair that only
   *strengthens* an assertion needs the same record, because the fold judges no
   intent. `malformed-declaration` is the one degraded row: the fold did not
   write the plan and cannot author the declaration a freeze needs, so the
   verdict and the missing declaration are quoted and the fold proceeds.
6. **Persist atomically.** Flip every group row `folded: no → yes`; stage the
   group diff + ledger. The commit that closes the batch is step 8's, once the
   producer has run over these exact staged bytes:

   ```text
   fix(<scope>): fold <F1+F2+…> — <shared correction>
   ```

   If the PR is open, push immediately after the commit. Emit one `FOLDED <same-sha>` line per
   member so no finding disappears inside the batch. The fold line stays
   recomputable after the write (unit 819): cite the commit that carries the
   repair with the `fold <sha> in `<repo-relative path>`` citation, name the
   finding's actual surface, and keep any recital or count on the line
   re-runnable — the `fold-citation@1` grammar (owner: `execute-phase`'s
   `references/FOLDING.md`) recomputes every token a `**F<n>**` line broadcasts,
   and a claim the machine cannot recompute fails closed by name instead of
   passing (S3).
7. **Continue groups.** A blocked/disputed group does not prevent independent
   groups from folding. Leave its rows `no` and emit individual outcomes.
   **Failed gate:** if the group's gate is red, do not fold the group — the
   receipt records the observed gate exit codes and nothing is folded for it;
   never silence the receipt and never commit red.
8. **Produce, then commit.** The group's gate run is the receipt's run, and it is
   the batch's **last signed-byte write**: run it as `bunx -y @gtrabanco/agentic-workflow@$(awk -F'"' '/"version"/{print $4; exit}' "${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}/npm/node_modules/@gtrabanco/pi-agentic-workflow/package.json") gate-receipt run`
   over step 6's staged bytes, then commit those same bytes unchanged — staging
   nothing after the run (owner: `LEDGERS.md` §The producer, `gate-producer@1`,
   `ordering`). A receipt produced earlier — as fix-288 shipped — is stale at
   once. A project with no handshake gate runs its declared gate command directly
   and records the declared absence instead (owner block's `absent` field).
9. **Batch classification.** The batch class derives from the taken queue's
   frozen rows and the checkpoint's verdict, and the fold never reclassifies:

   | Condition over the taken batch | Batch class | Fold behavior |
   |---|---|---|
   | ≥ 1 row with frozen class `replan-in-unit` or `decision-required` | `frozen (replan present)` | **freeze-batch** — nothing folds, no `folded: yes` flips, no commits; the receipt records the REPLAN-ROUTE and every retained (unfolded) row id; the loop stops; the consumer is the conclusion printed by `bunx -y @gtrabanco/agentic-workflow@$(awk -F'"' '/"version"/{print $4; exit}' "${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}/npm/node_modules/@gtrabanco/pi-agentic-workflow/package.json") unit-route <unit>` (discovery step the fold already ran), where `<unit>` is the bare folder number or the full slug (both resolve): on `route: replan` the planner command the router printed — `/unit-lane <slug>` (feature) or `/unit-lane --fix <n>` (fix) — the lane appends the phases and its `review` step gates, then `/execute-phase` on this unit; on `route: decision` stop and surface the decision to the user, never a planner |
   | ≥ 1 row with frozen class `fix-now` whose `Route` cell begins `product owner`, `product-owned` or `owned by product` (head-anchored, identical to `bunx -y @gtrabanco/agentic-workflow@$(awk -F'"' '/"version"/{print $4; exit}' "${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}/npm/node_modules/@gtrabanco/pi-agentic-workflow/package.json") unit-route`'s `PRODUCT_ROUTE` regex: `/^(?:product[- ]owner\|product[- ]owned\|owned by product)\b/i`) | `frozen (product owner present)` | **freeze-batch** — nothing folds, no `folded: yes` flips, no commits; the receipt records the PRODUCT-ROUTE and every retained (unfolded) row id; the loop stops; the consumer is the conclusion printed by `bunx -y @gtrabanco/agentic-workflow@$(awk -F'"' '/"version"/{print $4; exit}' "${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}/npm/node_modules/@gtrabanco/pi-agentic-workflow/package.json") unit-route <unit>`: `route: product` and the lane hand-off — `/unit-lane <slug>` (feature) or `/unit-lane --fix <n>` (fix) — the lane repairs the half, its `review` step re-judges it, then `/execute-phase` on this unit |
   | the checkpoint answered `PATH-GUARD fail` on a reason outside the degraded row (`protected-modification`, `approval-required`, `undeclared-test`, `unmatched-record`) | `frozen (path guard fail)` | **freeze-batch** — nothing folds, no `folded: yes` flips, no commits; the receipt quotes the `PATH-GUARD` block and records the PATH-PROTECTION-ROUTE plus every retained row id; the loop stops; the consumer is the human who can author the `approval` row (or the plan's missing declaration) — the fold writes the `justification` rows and asks for the rest |
   | all taken rows foldable, none replan-class, and the checkpoint answered `pass` or `fail — malformed-declaration` (degraded) | `all-repair-in-place` | fold as today (group → fix → gate → checkpoint → flip → produce → commit); the degraded verdict is quoted in the receipt |
   | empty queue (zero findings taken) | `none` | receipt only |

   The batch-class vocabulary references only `review-implementation`'s closed
   class set (`CLASSIFY.md`); the receipt invents no parallel vocabulary.

   The emitted branch follows the closing-block decision inputs in the skill:
   a freeze-batch selects `REPLAN-ROUTE` for a `frozen (replan present)` batch
   and `PRODUCT-ROUTE` for a `frozen (product owner present)` batch, and `PATH-PROTECTION-ROUTE`
   for a `frozen (path guard fail)` batch; otherwise
   the docs-only file-set test (E-D3) and the frozen-severity-`high` override (E-D2) select
   `RE-REVIEW-OPTIONAL` vs `RE-REVIEW-REQUIRED (delta)`.
10. **Disputes.** Non-reproducible/already-fixed/wrong findings become
   `DISPUTED <evidence → user decision>`; never edit classification or create an
   issue.
11. **Replan.** If the smallest correct group exceeds a reviewable correction,
   run `bunx -y @gtrabanco/agentic-workflow@$(awk -F'"' '/"version"/{print $4; exit}' "${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}/npm/node_modules/@gtrabanco/pi-agentic-workflow/package.json") unit-route <unit>` — its `route: replan` line prints the
   planner command (`/unit-lane <slug>` for a feature, `/unit-lane --fix <n>` for
   a fix) that appends the proposed
   phases to the unit's SPEC. The `<unit>` argument accepts the bare folder number
   or the full slug (both resolve). After the user confirms and the lane's
   `review` step passes, `/execute-phase <unit>` completes them and ticks
   the rows. When the router concludes `route: decision` instead — a
   `decision-required` row with no replan row — stop and surface the decision to
   the user; no planner runs until the user decides.

The closing-block `· ` sub-bullets are exactly one physical line — never
hard-wrapped across several lines, never joined into one prose line.

## REPAIR-RECEIPT — fixed printed block (verbatim copy)

Printed after the per-finding table and tally, as part of the ABSOLUTE-last
output together with the branching `→ Next:` block. Eight fields, always
present:

```text
## REPAIR-RECEIPT
- Repaired: <F-ids with (VF-<n>) refs, joined ` + `, or `none`>
- Refuted/open: <F-ids joined ` + `, or `none`>
- Gate: <command> → exit <n> at head <40-hex sha> · n/a when nothing was folded
- Path guard: <the gate's `PATH-GUARD <pass|fail> — <reason>` line, quoted> at <P<n>> · freeze-after <P<m>|none|n/a> · n/a when the unit declares no phase
- Batch class: <all-repair-in-place | frozen (replan present) | frozen (product owner present) | frozen (path guard fail) | none>
- Closure: <complete | open(n)> · open names the blocker ids
- Fold diff: <shortstat from a real `git diff` run> · none when nothing was folded
- Branch: <RE-REVIEW-REQUIRED (delta) | RE-REVIEW-OPTIONAL | RE-REVIEW-SKIPPED | REPLAN-ROUTE | PRODUCT-ROUTE | PATH-PROTECTION-ROUTE>
```

The claim-evidence table the fold prints before this block (owner:
[`FOLD_CLAIMS.md`](FOLD_CLAIMS.md)) is what makes `Closure:` a receipt rather
than a claim: a row with `status: ✗` means the fold is not closed, and
`Closure: complete` is only printable once every row reads ✓.

## Findings carrier (Step 0 schema detail)

Each carrier has **its own** schema, owned by `review-change`/`audit-pr` and
stated for both shapes in `pre-execution-review/references/LEDGERS.md`:

- legacy (7 cols): `| id | file:line | axis | severity | class | route | folded |`
  — closing a row flips `folded: no → yes`, and this skill is that flip's sole writer
- migrated (7 cols, `findings-table@1`): `| id | S# / file:line | axis | severity |
  impact | class | route |` — every row it holds is OPEN; closing one **deletes the row** and
  appends a `## Log` `F` line naming the fold commit. There is no `folded` column to
  flip, and `class` here is the repairing owner (`product`/`plan`/`source`/
  `environment`/`runtime`), not a disposition.

Never write one carrier's row into the other's grammar. After `VERDICT: BLOCKED`
with `fail`-outcome blockers, append missing rows in the carrier's own schema (next free `Fn`, dedupe
`file:line`+axis; legacy `class: fix-now`, `folded: no`), commit as
`docs(<unit>): reconstruct fold ledger from audit-pr blockers`, then fold; never
report “no findings”.

## Guardrail procedure

**Re-review skip default inversion (S9, feature 30).** The `RE-REVIEW-OPTIONAL/SKIPPED`
branch shipped in feature 30 was never exercised once (11 cycles on docs-only
changes). Fix: for docs-only batches with a green sweep declaration
, **skip becomes the machine-decided default** — re-review
requires recorded justification. Why safe *now*: the residual risk the default
hedged (stale survivors) becomes a pre-commit failure once the sweep kind
exists. The decision moves from human inertia (always yes) to machine rule
(batch class + sweep green ⇒ skip).

**Net narration diff ≤ 0 (S10 1).** Each fold must strictly decrease the defect
surface. Add a computed check: the net narration diff per fold must be ≤ 0 —
lines deleted, not moved. Measured by `git diff --numstat` over the fold's
commit. This is the arithmetic that makes "deterministic gates converge"
possible.

**Defect identity: mechanism, not file:line (S4).** Defect identity in the ledger
moves from `file:line` to the *mechanism* (the site stays as evidence). When
folding, group by mechanism+axis, not by file:line+axis. The same bug surfacing
as F49, then F50, then F51 costs a full review cycle each time when grouped by
file:line; grouped by mechanism, one class escalation fixes all three.

**Per-file review state (S10 6, shipped as S16).** `review-state.json`
per unit, single writer = `bunx -y @gtrabanco/agentic-workflow@$(awk -F'"' '/"version"/{print $4; exit}' "${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}/npm/node_modules/@gtrabanco/pi-agentic-workflow/package.json") review-state`, model passes read-only: each
file in the affecting-path inventory ends a cycle `reviewed@<sha>` or
`skipped@<sha>` with a concrete reason; skips auto-invalidate when a later diff
touches the file; coverage closure `inventory − reviewed − skipped = 0` is a
mechanical receipt check. Run `bunx -y @gtrabanco/agentic-workflow@$(awk -F'"' '/"version"/{print $4; exit}' "${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}/npm/node_modules/@gtrabanco/pi-agentic-workflow/package.json") review-state check --unit <slug>`
and paste the block — `closure: complete` exits 0, `closure: open(n)` exits 1 and
is a blocker, never a note.

**The block is machine-emitted.** `bunx -y @gtrabanco/agentic-workflow@$(awk -F'"' '/"version"/{print $4; exit}' "${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}/npm/node_modules/@gtrabanco/pi-agentic-workflow/package.json") repair-receipt emit --pr <N> --unit
<NN-slug> --reviewed <the reviewed head>` derives every fact the block claims
(delta class, scope digest, acceptance hash, gate evidence, open
`BLOCKER`/`CRITICAL` count) and prints/posts the typed `fold-findings:repair`
marker with the route the facts support. `Branch:` prints that
route verbatim — a hand-picked `RE-REVIEW-SKIPPED` has no marker, so no consumer
accepts it. The emission order is bookkeeping commits first and the repair
receipt last; the gate evidence that receipt reads is the producer's own run,
which `gate-producer@1`'s `ordering` signs over the closing
commit's exact bytes, and `emit` commits nothing.
