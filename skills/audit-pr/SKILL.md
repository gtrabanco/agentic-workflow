---
name: audit-pr
user-invocable: true
version: 5.0.3
argument-hint: <pr-number> (optional — defaults to the current branch's PR)
author: "Gabriel Trabanco <1969593+gtrabanco@users.noreply.github.com>"
license: MIT
description: >
  Audit a whole PR against the delivery contract and return MERGE-READY or
  evidenced blockers with the full URL. Consumes the current review-change
  REVIEW-PASS receipt instead of re-running review axes; posts a SHA-bound
  ready comment; never edits or merges. Triggers: "audit-pr", "is this PR
  ready", "merge gate".
---

# Audit PR
> **Runner commands** below are `bunx -y @gtrabanco/agentic-workflow@$(awk -F'"' '/"version"/{print $4; exit}' "${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}/npm/node_modules/@gtrabanco/pi-agentic-workflow/package.json") <subcommand> [args…]` — launcher, order and
> pin owned by [RUNNER.md](../runner-contract/references/RUNNER.md): read it first,
> then keep it for the whole unit.

The manager's **"can this ship?"** gate — a read-first audit of the *entire* PR
(SPEC, phases, docs, CI status, review receipt) answering **merge-ready** or
ranked **blockers**. **Never edits, refactors or merges.** The human merges, or
`advance --fullauto` consumes the SHA-bound verdict and performs its fail-closed
merge step.

`audit-pr` does **not** re-review the diff: it consumes the current SHA-bound
`review-change` receipt (`REVIEW-PASS` marker) as evidence, blocks on a missing
or stale one routed to `/review-change` (or repair receipt, 03 step 1), and
evaluates only the delivery gates below.

## Tier-gated entry

This **session** runs for the `high` tier only (`/review-change`, then
`/audit-pr`). A `standard`-tier PR closes **receipt-only** on the machine gate:
`review-change:pass` plus `gate-receipt@1`; `bunx -y @gtrabanco/agentic-workflow@$(awk -F'"' '/"version"/{print $4; exit}' "${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}/npm/node_modules/@gtrabanco/pi-agentic-workflow/package.json") audit-pr-gate evaluate`
answers the verdict (same gates, exit codes, freshness; no new receipt family).
No session is owed — `/audit-pr` is optional escalation. The gate holds every
mechanical check (`acceptance-demonstration` included); judgement stays
`prose-only` — eyeball list, "is this deferral real?".

## Turn contract

Load and verify the **canonical** [Turn contract](../orchestration-envelope/references/TURN_CONTRACT.md) (11 boxes) before ending every turn; the **read-only profile** substitutes boxes 1–5 (audit-pr commits, pushes and merges nothing — its sanctioned side effect is the SHA-bound comment posted in the additions). Skill-specific additions (the `→ Next:` box is canonical-owned and not restated here):

```
✓ The review receipt was consumed from one PR snapshot: `headRefOid` + newest
  matching `review-change:pass` marker fetched together; absent or any SHA
  mismatch → blocker routed to `/review-change`, current → its scope/axes/
  acceptance coverage/manual checks acknowledged without re-review; a current
  **repair receipt** answers current too (`repairJudge`) — a ceremony/docs-only
  fold over an unchanged acceptance blob and a green gate is merge currency,
  never a re-review (issue #698 S4/S5)
✓ Gate evidence: `bunx -y @gtrabanco/agentic-workflow@$(awk -F'"' '/"version"/{print $4; exit}' "${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}/npm/node_modules/@gtrabanco/pi-agentic-workflow/package.json") gate-receipt verify` answered `current` +
  `pass` (missing/stale/invalid → BLOCKER, route `bunx -y @gtrabanco/agentic-workflow@$(awk -F'"' '/"version"/{print $4; exit}' "${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}/npm/node_modules/@gtrabanco/pi-agentic-workflow/package.json") gate-receipt run`); a
  `missing` receipt whose unit recorded the declared absence (`gate-producer@1`
  `absent` — a `## Log` `G` line with no `manifest <sha>` slot naming "no
  handshake gate") is `n-a: no handshake gate declared (absence recorded at
  <unit>/<phase>)`, never a blocker; `degraded` and hand-written stubs stay
  invalid
✓ Terminal hygiene was read from state, not assumed: tree clean, branch pushed,
  PR not a draft (`bunx -y @gtrabanco/agentic-workflow@$(awk -F'"' '/"version"/{print $4; exit}' "${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}/npm/node_modules/@gtrabanco/pi-agentic-workflow/package.json") audit-pr-gate hygiene --pr <N> --apply`)
✓ Upstream lineage was re-verified (current plan receipt + parent spec receipt,
  digests recomputed), every obligation row is `verified`/`n/a`, and no planning
  finding is open — stale or missing lineage is a blocker, never a formality
✓ The verdict block was printed in the fixed format: `VERDICT: MERGE-READY | BLOCKED` with ranked, evidenced blockers
✓ The PR's FULL URL is printed in the verdict header (the user may be juggling
  several projects and agents without a CI monitor — the link in the chat is
  the contract, never "PR #N" alone)
✓ The verdict receipt was POSTED by `bunx -y @gtrabanco/agentic-workflow@$(awk -F'"' '/"version"/{print $4; exit}' "${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}/npm/node_modules/@gtrabanco/pi-agentic-workflow/package.json") audit-pr-gate comment` — the
  merge-ready marker on MERGE-READY and the typed `audit-pr:blocked` marker on
  BLOCKED (re-reads, exits non-zero unless the newest marker names the head) —
  a comment, never a commit-message tag, and never a verdict left receipt-less
✓ Nothing was edited, refactored, or merged; merge authorization is outside
  this skill and cannot be inherited from docs or an earlier session
✓ No review pass was composed or reconstructed: a missing/stale receipt with
  no current repair receipt (03 step 1) is a blocker, never a prompt to re-run
  review axes from this skill
✓ **Every AC links a demonstration artifact (S3, S7).** Read the unit doc's
  `## Acceptance criteria` (or `## Specs` S# + `## Acceptance criteria` in
  the re-cut shape). For each AC, verify it links a demonstration:
  a passing test with output, a UI capture, a reproduced command output.
  An AC without a demonstration is a **BLOCKER** — the PR's body must render
  it. A PR whose ACs lack demonstrations never reaches the merge gate. A
  current full verification receipt (`bunx -y @gtrabanco/agentic-workflow@$(awk -F'"' '/"version"/{print $4; exit}' "${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}/npm/node_modules/@gtrabanco/pi-agentic-workflow/package.json") staged-verification verify --unit
  <slug>`, fresh `stage full` + `verdict pass`, exit 0 — owner `runner
  staged-verification`) is a demonstration artifact for the criteria its plan
  covers; a not-fresh or zero-intent receipt is not.
✓ **Machine fields only.** The traceability read is
  `closingIssuesReferences` from the PR-metadata JSON step 0, never a grep of
  the PR body prose — a body sentence is a hint, and a negated close-reference
  reads never as a blocker; a finding the unit's ledger already records is
  answered `already persisted` and is never re-listed as a fresh blocker
  (`01_MERGE_GATES.md` — Traceability and Findings already persisted rows)
✓ Closure integrity was evaluated and its result stated explicitly: pass /
  blocker / n-a (fix-governed PRs are always n-a; never skipped
  silently)
✓ Scope integrity (descope) was evaluated and its result stated explicitly:
  pass / blocker / n-a (no unit-referencing issues born on the branch → n-a;
  never skipped silently)
✓ Architectural-invariant preservation was evaluated and its result stated
  explicitly: pass / blocker / n-a (no project document → n-a; never skipped)
```

Missing reference → STOP. About to end the turn with any box unchecked? The
turn is NOT done — complete the missing box first (weak models drop
end-of-document duties; this list is first on purpose).

## When to use

- After the work is "done" and before merging — the final gate once `review-change`
  is clean (its `REVIEW-PASS` receipt is posted) and all phases are committed.

`review-change` reviews the *diff* for quality and posts its SHA-bound receipt;
`audit-pr` consumes that receipt and audits the *PR as a unit of delivery* — that
everything the SPEC promised is present, traceable, and green. A missing or stale
receipt with no current repair receipt (03 step 1) is a blocker routed back to
`/review-change`, never re-litigated here.

**Cost-scaling invariant (S7).** Reviewers dig into code only when evidence is
absent or contradicts — so review cost scales with the change, not the project.
The non-technical approver (human layer) validates demonstrations; the merge
gate (technical layer) validates evidence linkage. Same evidence, two readings.

## Scope

The whole pull request: the branch vs. the default base, **plus** its SPEC and
planning artifacts, the roadmap entry, the doc map, the PR body, issue links, and
CI. Default target is the current branch's PR; accept a PR number to target another.

## Step 0 — Discover the project & the PR (always first)

1. **Project contract.** Per the agent guide's **Workflow conventions** +
   **documentation map**, then read what THIS skill needs: the roadmap and the
   project's verification gate (type-check / tests / build / CI). Do **not** load
   full feature/fix templates — the SPEC below is the only planning artifact this
   audit reads (AC 14).
2. **The PR.** Read it in full: the guarded read for the content, the metadata
   read for the audit's own facts (forge CLI — examples use `gh`):
   ```sh
   bunx -y @gtrabanco/agentic-workflow@$(awk -F'"' '/"version"/{print $4; exit}' "${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}/npm/node_modules/@gtrabanco/pi-agentic-workflow/package.json") forge-read pr <N>
   gh pr view <N> --json number,url,baseRefName,headRefName,headRefOid,isDraft,mergeable,mergeStateStatus,files,commits,statusCheckRollup,closingIssuesReferences
   ```
   If no PR number is given, resolve the current branch's PR
   (`gh pr view --json number,url`). If none exists yet, audit the branch vs. the default
   base and say "no PR open yet" — the contract still applies.
3. **The SPEC.** Locate the governing SPEC — `docs/features/<NN>-<slug>/` (feature)
   or `docs/fix/<n>-<topic>/` (fix) — and its planning artifacts (`PLAN.md`,
   `TASKS.md`, `progress.md`, `testing.md`, `known-issues.md`, `decisions.md`) when
   present. The SPEC is the source of truth for what "done" means.

## Step 1 — Consume the review receipt (always, before any gate)

The review evidence is the SHA-bound `REVIEW-PASS` receipt `review-change` posts
on the PR — **never** a re-review composed here. Fetch `headRefOid` and the PR's
comments together, then find the **newest** comment carrying the marker
`<!-- review-change:pass sha=<40-hex> contract=v1 -->`:

```sh
bunx -y @gtrabanco/agentic-workflow@$(awk -F'"' '/"version"/{print $4; exit}' "${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}/npm/node_modules/@gtrabanco/pi-agentic-workflow/package.json") forge-read pr <N> --comments
```

- **current** — marker `sha` equals the head SHA the delivery reports. Acknowledge
  its scope/axes, acceptance coverage, invariant result, and manual checks as the
  review evidence, then evaluate the delivery gates below.
- **absent** — no matching marker on the PR → **BLOCKER**: no review evidence at
  the head; route to `/review-change` — unless a current `fold-findings:repair`
  receipt satisfies this gate (03 step 1).
- **stale** — a marker exists but its `sha` does not equal `headRefOid`. Before
  voiding, apply the scope-aware judge (AC 3/9): a receipt that
  recorded a scope manifest (`scope=<64-hex>` in the marker) stays **current**
  when the head delta (receipt sha → head, `git diff --name-only`) touches only
  non-affecting paths — the closed classes (session log `docs/LOGS.md`, the
  ceremony-journal surfaces `.agentic-workflow/journal/` and
  `.agentic-workflow/relays/`, agent toolstate/memory `.engram/`, `.pi/`,
  `.serena/`) are owned by
  `bunx -y @gtrabanco/agentic-workflow@$(awk -F'"' '/"version"/{print $4; exit}' "${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}/npm/node_modules/@gtrabanco/pi-agentic-workflow/package.json") scope-manifest`; any path matching no named class is affecting.
  Run `bunx -y @gtrabanco/agentic-workflow@$(awk -F'"' '/"version"/{print $4; exit}' "${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}/npm/node_modules/@gtrabanco/pi-agentic-workflow/package.json") review-receipt verify --pr <N>` — it computes the delta
  locally and answers `current` (exit 0) or `stale` (exit 4, naming the
  affecting paths). A legacy receipt without a scope attribute, an affecting
  delta, or an unresolvable delta voids the receipt → **BLOCKER**: route to
  `/review-change` for a re-review — unless a current `fold-findings:repair`
  receipt satisfies this gate (03 step 1). Do not use a local `git diff` to override
  the PR-head comparison — the delta check only ever *keeps* a scoped receipt
  current; it never manufactures currency for a scope-less one.

Never compose, reconstruct, or "spot-check" the review from the diff to clear a
missing/stale receipt — with no current repair receipt (03 step 1) that is
`review-change`'s turn, and re-litigating axes here is exactly what the receipt
gate removes (AC 13).


## Progressive loading — mandatory audit route

The reference allowlist is exactly the six linked paths below. Never invent or
read another `references/` path. After discovery and the Step 1 receipt check,
every audit loads and applies exactly these five mandatory resources in order:

1. [01 merge gates](references/01_MERGE_GATES.md) for delivery, CI, traceability,
   review-receipt, and mergeability evidence.
2. [02 closure and scope gates](references/02_CLOSURE_AND_SCOPE_GATES.md) for
   capability closure and descope provenance.
3. [03 audit process](references/03_AUDIT_PROCESS.md) to gather, decide, persist
   blockers, and post the SHA-bound verdict receipt (merge-ready or blocked).
4. [04 verdict](references/04_VERDICT.md) before output, then
   [05 routing and guardrails](references/05_ROUTING_AND_GUARDRAILS.md). These
   mandatory resources own the `docs/workflow/REPOSITORY_STATE.md` evidence
   rules and Architectural invariants gate.

Read [portability](references/PORTABILITY.md) only when the declared forge or
agent actually lacks a named primitive; otherwise skip it. The project artifact
`docs/workflow/REPOSITORY_STATE.md` is evidence, not a skill reference. All
resources are one hop from this file. Missing evidence or a missing required
resource is a blocker; never infer a pass.

## Merge ownership

This skill **never merges**, including when project docs contain `merge: auto`,
the user previously approved a merge, or a tool retained an earlier permission.
Those signals cannot change this skill's read-first boundary.

The **sole automated merge authority** is the AUDIT stage of an actively invoked
`advance --continue --fullauto` run. Its MERGE-READY comment is evidence,
not permission; the repository wrapper independently verifies that comment,
the forge's current head/default base, green checks, and the `merge: fullauto`
decision fetched at that head. The wrapper owns fresh sync checks, transient
state, merge execution, cleanup, and the automerge PR comment. A standalone/
manual call to this skill always hands the MERGE-READY URL to the human.


## Portability

Translate forge commands, never the gate semantics. Use the explicit fallbacks
in [portability](references/PORTABILITY.md).

## Relationship to other skills

```
execute-phase (all phases done) ─▶ review-change (REVIEW-PASS receipt posted) ─▶ audit-pr ─▶ merge
                                                                                │
                     blockers ─┬─ receipt absent/stale ──▶ /review-change ──────┘ (re-review, re-audit — only when no current repair receipt answers the gate, 03 step 1)
                               ├─ in-scope            ──▶ execute-phase ────────┘ (fold, re-audit)
                               ├─ out-of-scope        ──▶ unit-lane --fix
                               └─ deferral            ──▶ triage-issue
```

- Consumes the `review-change` `REVIEW-PASS` receipt (its scope/axes, acceptance
  coverage, invariant result, manual checks) plus the artifacts of `unit-lane` /
  `execute-phase` (SPEC, phases, docs, `Closes #N`).
- `audit-docs` is the cross-document coherence check; `audit-pr` is per-PR merge
  readiness; `product-audit` is the measured-trigger, product-wide full sweep.

## Done when

- The review receipt was consumed: a current marker was acknowledged, or a
  missing/stale one with no current repair receipt (03 step 1) became a blocker
  routed to `/review-change` (never re-reviewed here).
- Every applicable gate has a pass / blocker / n-a verdict backed by cited evidence.
- A single top-line verdict (**MERGE-READY** or **BLOCKED** with ranked blockers) is
  reported **with the PR's full URL in the header**, each blocker routed, with the
  human's manual-verification list explicit.
- On MERGE-READY the merge owner is explicit: a standalone audit hands the URL
  to the human; an active `advance --fullauto` AUDIT stage receives the
  SHA-bound verdict and owns every later merge check.
- The **closing `→ Next:` block is printed** (merge link → then the next unit via
  `/unit-lane <unit>` or `/triage-issue`; BLOCKED → the routed fix, then re-audit).
- Nothing was edited, refactored, or merged.
