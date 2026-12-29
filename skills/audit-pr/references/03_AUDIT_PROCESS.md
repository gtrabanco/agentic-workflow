## Process

1. **Gather** — Step 0: project contract, PR, SPEC + artifacts, CI status.
2. **Consume the review receipt** — Step 1: run the receipt verifier, which
   fetches `headRefOid` + comments and applies the currency rule itself:
   `bunx -y @gtrabanco/agentic-workflow@$(awk -F'"' '/"version"/{print $4; exit}' "${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}/npm/node_modules/@gtrabanco/pi-agentic-workflow/package.json") review-receipt verify --pr <N>` — exit `0` current, `3`
   absent, `4` stale. Its `headRefOid` is the current head SHA: a marker for any
   other SHA is stale, never preserved from a local diff.
   - **current (0)** → acknowledge scope/axes, acceptance coverage, invariant
     result, manual checks; continue to the gates. A repaired head may be
     current **by repair receipt** (`repairJudge` in the report): the fold
     proved a ceremony/docs-only delta, an unchanged acceptance blob, zero open
     `BLOCKER`/`CRITICAL` rows and a green gate, so the head is merge currency
     and no re-review is due.
   - **absent / stale** → **BLOCKER** (no review evidence at the head), routed to
     `/review-change`; never re-review from here. Before that route, the
     `fold-findings:repair` marker that `verify` rejected is named with its own
     route (`RE-REVIEW-REQUIRED`/`REPLAN-ROUTE`/`PRODUCT-ROUTE`), so the
     blocker says which continuation the facts support; a
     `RE-REVIEW-SKIPPED`/`OPTIONAL` receipt is never a blocker.
3. **Walk the contract** — evaluate every gate above against evidence, recording
   pass / blocker / n-a with the artifact that proves it. The three
   terminal-hygiene gates (`tree-clean`, `branch-pushed`, `pr-ready`) are **read
   from state, never asserted** — hygiene previously had no owner at merge time:
   `bunx -y @gtrabanco/agentic-workflow@$(awk -F'"' '/"version"/{print $4; exit}' "${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}/npm/node_modules/@gtrabanco/pi-agentic-workflow/package.json") audit-pr-gate hygiene --pr <N> --apply` (exit `0` clean, `2`
   blocked). `--apply` performs the only mechanical repair there is (`gh pr
   ready`, so a draft is flipped rather than reported); a dirty tree names its
   paths and an unpushed branch its commit count — those stay the author's to fix.
   Fold the three results into the gate map you decide on in step 5.
4. **Confirm deferrals are real** — for anything postponed (an unchecked task, a
   review finding, a known issue), verify a tracked issue + trigger exists. A
   deferral with no destination is a blocker, not a pass.
5. **Decide** — one verdict:
   - **MERGE-READY** — every applicable gate passes (including a current receipt);
     list the few things the human should still eyeball (the manual-verification
     items the receipt surfaced).
   - **BLOCKED** — one or more gates do not pass; output the ranked blocker list.
     Each blocker names the outcome the gate actually holds:
     `gate <name> failed` (the gate read a content failure), `gate <name>
     skipped` (the run did not execute it), or `gate <name> unevaluatable:
     <why>` (the environment — an ambiguous `HEAD`, an unprovable merge-base, a
     forge this checkout cannot reach — made it unreadable). A gate you never
     supplied is `unevaluatable: not-evaluated`: report it as a route to the
     checkout that can read it, never as a content failure nobody observed.
6. **Persist blockers to the fold ledger (BLOCKED verdict only).** Every blocker
   on a **BLOCKED** verdict **whose outcome is `fail`** is, by definition,
   fix-now — merge is gated on it. An `unevaluatable` blocker is not a finding
   about the change: it routes to the environment (re-run the gate where it can
   be read, then re-audit) and persists nothing to the ledger.
   Append each to the unit's fix-now fold ledger — its `## Findings` section for
   a migrated unit, `review-findings.md` for a legacy one; probe the
   doc first and write to exactly one carrier, in that carrier's own schema
   (`findings-table@1`'s `| id | S# / file:line | axis | severity | impact |
   class | route |` for a migrated unit, or the legacy
   `| id | file:line | axis | severity | class | route | folded |` as
   `review-change`'s persist step states it) — the **same ledger**, not a separate one
   (D4: the fold cycle consumes one list). **Merged unit → no write** — check
   `gh pr view --json state`; `MERGED` skips the persist step entirely. For
   each blocker: `file:line` = the cited evidence location (the gate name
   when no single line applies); `axis` = the gate name (e.g. `Review
   receipt`, `Docs`, `Traceability`); `severity` = `BLOCKER` (a blocker gates
   the merge by definition) with `impact` = `blocking`, or `docs-only` when the
   gate is a documentation gate; `class` = the carrier's own cell (`fix-now` on
   a legacy row, the repairing owner on a `findings-table@1` row); `route` = the
   routing this skill's own Routing section assigns to that kind of blocker;
   `folded` starts `no` on a legacy row.
   Re-runs **dedupe by `file:line` + axis**, identical to `review-change`'s
   rule — a blocker already on the ledger at that `file:line`+axis is not
   re-appended; a genuinely new blocker gets the next `Fn` id.
7. **Post the verdict receipt on the PR (both verdicts).** The verdict must be
   visible on the PR itself — as a **comment**, never in a commit message. Run
   `bunx -y @gtrabanco/agentic-workflow@$(awk -F'"' '/"version"/{print $4; exit}' "${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}/npm/node_modules/@gtrabanco/pi-agentic-workflow/package.json") audit-pr-gate comment --pr <N> --head <head
   SHA> --gates-json <gate map>`: it builds the fixed body for the verdict it
   derived — the `audit-pr:merge-ready` marker on MERGE-READY and
   the `audit-pr:blocked` marker on BLOCKED (S7) — posts once, re-reads, and **exits non-zero unless the newest marker
   names the head**. **Idempotent by marker** — same SHA skips, an older SHA
   re-posts (newest wins). A BLOCKED verdict never leaves the page green: its
   receipt carries the blockers and the route, so the failure survives the
   session.
8. **Report** — the verdict block below, always headed by the PR's full URL.
   In an active `advance --fullauto` AUDIT stage, return the verdict to the
   conductor; never run its merge wrapper from this skill.
