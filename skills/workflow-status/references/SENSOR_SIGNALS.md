## Conditional sensor signals

10. **Per-unit review signals (`detail.*.review`).** For each in-flight
    feature/fix, compute:
    - `last_checkpoint_sha` — feature-mode units only: read `progress.md`'s
      `Last reviewed: <sha>` header line (`execute-phase`'s per-phase
      checkpoint cadence, "Last-reviewed marker"). Fix/single-pass
      units have no phase checkpoints — the cadence section is scoped
      "(feature mode)" only — so this is always `null` for them, not an
      error.
    - `unreviewed_diff: {lines, files}` — `git diff --stat <baseline>..HEAD`
      where `<baseline>` is `last_checkpoint_sha` if present, else
      `git merge-base <default-branch> HEAD` — the identical fallback
      `execute-phase`'s cadence triggers define; never a new rule.
    - `terminal_done` — **reused, not recomputed**: `= !review_pending` (step
      8's existing computation) for any unit at or past `done`/PR-open status. Before that,
      `false` by contract — `execute-phase` always opens the PR **before**
      the mandatory review hand-off (see its *Workflows* close-out order), so
      a `done` status alone never implies the terminal review already ran.
    - `adversarial: {ran, n}` — **best-effort, evidence-gated; never
      guessed.** No skill persists an adversarial-mode marker anywhere this
      sensor can read: `review-change`'s report (including its `Reviewers
      n/N` column, `skills/review-change/SKILL.md`) prints to chat only, and
      the fold ledger's fixed schema
      (`| id | file:line | axis | severity | class | route | folded |`)
      carries no reviewer-count field. Emit `{ran: null, n: null}` with a
      `workflow_observations` note ("adversarial mode unverifiable — no
      persisted marker") — never infer `true`/`false` from
      absence of evidence.
11. **Per-unit closure state (`detail.*.closure`).** `{state}` ∈
    `present | absent-legacy | blocked` — reuse `audit-pr`'s own check
    verbatim (`skills/audit-pr/SKILL.md`, "Closure integrity"): grep the SPEC
    for a `Capability closure` heading.
    Fix-governed unit → `n/a` (fix SPECs carry no closure block by design,
    same carve-out `audit-pr` applies). Feature SPEC, block absent →
    `absent-legacy`. Feature SPEC, block present with any blank row or a
    resolved non-`n/a` row unmapped to an acceptance criterion → `blocked`.
    Feature SPEC, block present and every row filled or `n/a`-justified and
    mapped → `present`. Single-sourced: never re-derive it — re-run
    `audit-pr`'s grep.
12. **Per-unit descope provenance (`detail.*.issues_born`).**
    `{n, with_descope_amendment}` — reuse `audit-pr`'s scope-bleed gate
    detection verbatim (`skills/audit-pr/SKILL.md` "Scope integrity
    (descope) — fixed output" step 1, widened to also match
    an issue **linked from** an `## Amendments` row, not only a slug/number
    text match): enumerate issues born since branch divergence that
    reference this unit. `n` = that count; `with_descope_amendment` = the
    subset carrying a matching, dated, user-approved `## Amendments` row.
    Evidence is labels, the `## Amendments` log, and the mechanical
    slug/number text match `audit-pr` itself defines — **never** an issue's
    free-text body beyond that defined match (injection-safety, mirrors
    `detail.urgent`'s labels-only discipline).

*Steps 10–12's fields are **not yet emitted** — see `ENVELOPE_CORE.md` §Not yet
mechanized.*
13. **`next.suggested[]` — single-sourced trigger surface.** One entry per
    **fired** trigger the driver can act on now, `{command, trigger,
    source_skill}` — the `trigger` string **quotes**, never paraphrases, the
    owning skill's own condition:
    - a review checkpoint trigger fired (layer boundary / accumulation /
      sensitivity — step 10's `unreviewed_diff` plus the unit's declared
      phase layers) → `{command: "/review-change", trigger: "<the fired
      trigger's name and evidence, quoting execute-phase's own wording>",
      source_skill: "execute-phase"}`.
    - `review.terminal_done: false` on a unit at/past `done` AND
      `review-change`'s own adversarial recommendation checklist fires
      (reuse that checklist verbatim, never re-derive it) →
      `{command: "/review-change --adversarial 2", trigger: "<which
      checklist box fired>", source_skill: "review-change"}`.
    - `closure.state: "absent-legacy"` on a unit about to receive new
      planned work → `{command: "/unit-lane <slug>", trigger: "closure
      absent, SPEC predates the rule — retrofit trigger (design-feature absorbed by lane)", source_skill:
      "audit-pr"}`.
    - a unit's `review-findings.md` ledger carries an open row whose frozen
      route is the plan owner → `{command: "/unit-lane <id>", trigger: "an open finding's frozen route is the plan
      owner — replan-in-unit (<ids>)", source_skill: "unit-lane"}`
      (P8b: plan-feature/plan-fix absorbed into lane);
    - a unit's `review-findings.md` ledger carries any other open row →
      `{command: "/fold-findings", trigger: "unfolded fix-now finding(s) on
      the ledger", source_skill: "fold-findings"}`.

    A row is **open** under the router's own predicate (`bunx -y @gtrabanco/agentic-workflow@$(awk -F'"' '/"version"/{print $4; exit}' "${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}/npm/node_modules/@gtrabanco/pi-agentic-workflow/package.json") unit-route`
    `isOpen`), never a re-derived one: `folded: yes`, `—`, `-`, `n/a` and an empty
    cell all close it. The id shapes `VF-<n>` (a finding's verification mark),
    `REVIEW-RAN` (a review mark) and `GATE-RAN` (a gate-run mark) are **never**
    findings — a ledger pads a mark row
    with empty cells, so it reaches the row parser looking like an open finding and
    would otherwise project a suggestion for a merged unit. A **decision-required**
    open row contributes **nothing**: it outranks the fold in the route table (which
    is first-match) and its work stops for the user, so it is not a driver command —
    the unit must not be sent to the fold on the strength of a co-resident plain row.
    The plan-entry ids ride the same 160-char cell bound (`CELL_MAX`) as every other
    echoed ledger cell.

    No trigger fired for a unit → it contributes nothing (not an error, same
    convention as `findings.fix_now`). **Additive advisory only**:
    `next.recommended`/`next.tier` (step 6/turn contract) are computed
    exactly as before — `next.suggested` never replaces or reorders them.
14. **Findings awaiting a destination.** Scan the in-flight folders'
    `known-issues.md` for entries with no linked issue, and open issues labeled
    or titled as postponed findings. Count + list them.
15. **Untriaged open-issue backlog (`detail.untriaged_issues`) — distinct from
    step 14's `pending_triage`.** Cross-reference the open-issue list already
    fetched in step 2 (`gh issue list --state open`) against triage
    disposition. The **authoritative** triaged signal is a `wontfix` /
    `postponed` / `promoted` disposition label — `triage-issue` is the sole
    owner/writer of that vocabulary (`skills/triage-issue/SKILL.md` →
    *Disposition label vocabulary*) and label mutation is triage+-permission-
    gated, so its presence cannot be forged by comment text. A dated
    `triage-issue` `VERDICT:` comment (the fixed-format block —
    `skills/triage-issue/references/ISSUE_PROCESS.md`, `triage-verdict-block@1`)
    is honored too, as a **legacy
    fallback** for issues triaged before disposition labels existed — kept for
    backward compatibility, not because it is as trustworthy as the label.
    **Accepted residual:** because the comment-text fallback stays active, a
    hand-authored `VERDICT:` string on an issue that was never actually
    triaged can still cause it to be excluded here — an under-count, not a
    privilege or content-injection issue (`detail.urgent` is unaffected).
    Revisit this residual only if exploitation evidence surfaces.
    An issue is **untriaged** iff it carries **neither** signal. Count the
    untriaged subset and list its oldest entries (cap: 5) by issue number.
    Emit the result as
    `detail.untriaged_issues: {count, oldest_open: [numbers]}` — kept
    separate from `pending_triage` (findings-derived, step 14) and
    `findings.untriaged` (review-finding routing); never merge the three. A
    non-zero `count` may surface a concrete, non-bare `/triage-issue
    <numbers>` in `next.recommended`/`alternatives` (ties the backlog into the
    routing decision from step 6/the turn contract) — it never silently
    replaces the resolved recommendation.
16. **Product-audit recommendation — a mechanical two-condition checklist, no
    exception clause.** Set `recommendations.product_audit: true` with a stated
    `reason` when **either** condition holds — this is a count, not a judgment
    call. **No exception clause exists**: a "wait for a natural pause" or
    "wait for a bigger milestone" rationale is not defined anywhere in this
    checklist and must never be invented to skip a fired trigger:
    - ✓ `merged_count >= 3` — features/fixes merged since the last
      `SHIP_REPORT`/product-audit artifact (a literal count from the forge's
      merged-PR list in step 2)
    - ✓ the same drift kind recurs in **≥2** units' docs
    Otherwise `recommendations.product_audit: false`, `reason: null`. A fired
    trigger may additionally surface `/product-audit` as `next.recommended` or
    an `alternatives` entry (backlog/audit over net-new feature work) — never
    run it.
17. **Crash recovery (run every invocation — cheap, see the section below).**
    Classify whether an interrupted turn is in evidence and append the fixed
    `CRASH RECOVERY` sub-block to the report.
18. **Report.** Print a short human summary (table: unit | status | deps unmet |
    PR | next gate) plus a **design candidates** line (`idea` units and their
    `/unit-lane` next command) plus the `CRASH RECOVERY` sub-block, then
    the envelope. With `--json-only`, envelope only.
19. **Repair-receipt continuation (merge-gate currency → `next.alternatives`).**
    For a unit at the merge gate (`done` with its linked PR open), the sensor
    observes the fold's `REPAIR-RECEIPT` marker (**content-free** — feature
    38's A:7 invariant keeps every forge read on an explicit `--json` field
    list that never requests `body`/`comment`, so no third-party text enters
    the sensor): one head read (`pr view <N> --json headRefOid`), then one
    forge search per currency route (`pr list --state open --search
    "sha=<head> route=<route> open=0 in:comments" --json number`). The marker
    is the closed-format single comment `fold-findings` posted, so the search
    proves its attribute tokens sit in the PR's comments with the high-entropy
    head SHA narrowing the match to a marker at *this* head. When such a
    marker is proved, `/review-change` first — the recorded owner order D2
    (`/review-change` stays the ceremony-preferable default) — and
    `/audit-pr` the explicitly cited alternative join `next.alternatives`
    (deduped; `recommended`, `tier`, `reason` and `candidate_count` are
    unchanged), and one `workflow_observations` line names the PR, the route
    and the fact. Any forge read failure degrades by name
    (`unavailable-forge-*` codes in `detail.degradations`) and publishes
    nothing; the sensor exits 0 all cases. **Presence semantics:** the search
    proves a currency-granting marker *at the head*, not that it is the
    newest marker in comment order — contradictory markers at one head are a
    fold-path defect the merge gate's own re-derivation (`judgeRepair`,
    `audit-pr`'s step 1) rejects; the signal publishes an advisory
    alternative, never a verdict. `RE-REVIEW-REQUIRED` / `REPLAN-ROUTE` /
    `PRODUCT-ROUTE` / `PATH-PROTECTION-ROUTE` never join the alternatives.

20. **One-shot route (`next.alternatives`, S9).** `/one-shot`
    joins `next.alternatives` when the two facts the sensor already projects
    hold: `detail.size_tier.size_tier` is `small` (step 8b — `prose` and `large`
    both disqualify) and the newest pre-spec under `docs/pre-spec/` carries a
    `pre-spec@1` block declaring `questions: none` (the evidence the
    `no pending design decision` condition is stated from —
    `skills/triage-issue/references/ISSUE_PROCESS.md`). Additive and deduped:
    `recommended`, `tier`, `reason` and `candidate_count` are byte-identical
    with or without it, and no new envelope field is minted (D2b — the
    published array is widened, never the schema). When the route is not
    quoted the unmet condition is named once in
    `detail.workflow_observations`, never a silent skip.
