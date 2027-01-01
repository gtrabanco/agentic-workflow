## Process

1. **Route selection.** No flag → the default single-reviewer review. With
   `--adversarial N` → run the **adversarial multi-reviewer mode** below
   instead (N reviewers FIND, per the *Session topology* rule — the adversarial
   route is isolated at every tier, whatever the topology receipt says). With
   `--synthesize` → skip straight to that mode's fusion step (N findings tables
   pasted in, per the synthesis contract). Either way, everything from step 2
   onward runs once, over the fused table.
   **Read the session topology before the finder stage.** When the change
   belongs to a unit, `bunx -y @gtrabanco/agentic-workflow@$(awk -F'"' '/"version"/{print $4; exit}' "${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}/npm/node_modules/@gtrabanco/pi-agentic-workflow/package.json") ceremony review topology <unit>` answers the
   `review-topology@1` receipt the *Session topology* rule owns: `mode`,
   `fused_session`, `isolated_axes` and `adversarial_mode`. Step 4 runs the
   finders in whatever that receipt declares. A change with no unit carries no
   tier, so no receipt — and today's isolated passes stand.
   **Freeze the reviewed commit before any pass:** after the clean/remote-current
   check, run `git rev-parse HEAD` once and retain its 40-hex output as the
   **reviewed head SHA**. The final PR receipt may be written only for that exact
   commit; a PR whose head changes during the review requires a fresh review.
   **Read the unit's fold ledger (`review-findings.md`) before any pass — it is
   the review's memory — and state the cycle number** in the report (`Cycle: <n>`,
   completed `REVIEW-RAN` marks + 1). From cycle 2 on, **every `folded: yes` row
   is re-verified at its cited location** before anything else: defect gone →
   pass; defect still present → one new row marked `regression of <id>` (that is
   the only legitimate bypass of the `file:line`+axis dedupe, and it is folded
   with the same evidence bar as any finding); reviewer disagreement with a
   user-approved amendment → `DISPUTED`, never a fresh row re-litigating the
   same location. A cycle ≥ 2 that produces any new fix-now row appends the
   `CONVERGENCE-ANOMALY` block (`pre-execution-review/references/POLICY.md` §4)
   to the report.

   **Delta mode (default on a post-fold re-review).** When the preceding fold
   receipt's branch is `RE-REVIEW-REQUIRED (delta)` — or `RE-REVIEW-OPTIONAL`
   acted on with the re-review decision — the review runs **delta mode**:

   1. Re-verify every `folded: yes` row at the `file:line` cited in its
      `review-findings.md` row (the existing cycle-≥2 rule above);
   2. Review the **fold diff only** (`git diff <pre-batch HEAD>..<batch HEAD>`
      over the commits this turn's batch produced) **plus the whole-surface
      pass below** — a delta cycle never drops the whole-surface read;
   3. Require the **gate green at the reviewed head** and the sibling
      acceptance-manifest (step-2 artifact) blob recomputed to an **exact match**
      — the step-2 structural precondition, unchanged and still mandatory.
   4. Append the normal `review-mark@1` `REVIEW-RAN` mark — delta cycles count
      toward the two-cycle cap from the unchanged source (marks + forge
      receipts), never a fresh reset;
   5. Admit a candidate only when **genuinely new**: a same-`file:line`+axis
      re-report inside the delta scope is admitted only as
      `regression of <id>` or `DISPUTED`, never a plain new row (extending the
      cycle-2 rule to the whole delta scope);
   6. A clean delta pass posts the normal SHA-bound `REVIEW-PASS`.

   **The whole-surface pass — unconditional in the review budget.** Every
   review cycle — cycle 1, every later cycle, and every delta cycle alike —
   carries **one** full-scope read of the reviewed head's whole surface,
   never a delta-only read. It runs **inside** the two-cycle cap above; it is
   not a third cycle. The ladder is:

   - **The delta cycle's own scope** — the fold diff of the batch that closed
     the last cycle, re-reading every `folded: yes` row at its cited line — is
     the first half of the cycle and never replaces the whole-surface pass.
   - **The whole-surface pass** reads the whole reviewed surface — the branch
     diff against the merge base plus the read set the unit doc's per-phase
     `Relevant files:` lists name (`relevant-files <unit> --phase all`, the
     same read set `Scope` names) — and is never scoped to the delta alone. A
     regression outside the delta scope is this pass's finding exactly as a
     delta-scope one is.
   - **The extension trigger.** When the whole-surface pass produces an
     in-scope `fix-now` or `decision-required` finding, the review budget is
     **extended**: the finding is folded, and the cycle that returns from that
     fold re-reads the whole surface again (`folded: yes` rows at their cited
     lines, then the whole-surface pass) — one whole-surface pass per cycle,
     never skipped because a delta was reviewed. A cycle with no finding does
     not extend the budget. The cap still counts cycles from the ledger
     (`REVIEW-RAN` marks + forge receipts), so an extended cycle is a cycle the
     cap counts, never a free one.

   **Escalation to a full pass.** Either trigger escalates a delta review to a
   full pass, and the escalation **states which trigger fired and the observed
   numbers**:

   - **Width** — any changed file outside the union of the batch's cited files
     (the folded rows' `file:line`), or any changed line in a cited file more
     than **50 lines** from every cited line in that file (changed-line starts
     read from `git diff --unified=0` hunk headers);
   - **Size** — added+deleted changed lines **> 200**, or changed files
     **> 15** (`git diff --numstat`).
2. **Gate-citation step (every review — replaces the two retired passes).**
   The `workflow-discipline` and `spec-drift` LLM passes are retired. Their
   checks are cited, not re-derived: run
   `bunx -y @gtrabanco/agentic-workflow@$(awk -F'"' '/"version"/{print $4; exit}' "${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}/npm/node_modules/@gtrabanco/pi-agentic-workflow/package.json") ceremony review cite <unit>` and fold its `rows` into the
   synthesized table — a `pass` row carries the `gate-receipt@1` receipt's
   `manifest.digest` as its evidence, a `prose-only` row names its owner (the
   honest declaration for a judgment no machine can decide), and a `rerun` row
   is a re-run finding, never a silent pass (a missing, invalid or
   `stale-manifest` receipt, or a current receipt that is not `pass`). The class
   set is the gate inventory's own `prose-gate-inventory@1` block
   (`docs/workflow/GATE_INVENTORY.md`), never a second list here: a
   `script`/`cli` carrier cites the receipt, a `prose` carrier is `prose-only`.
   The citation contract is `review-citation@1` (owned by the crate's
   `runner review-citation` service).

   Two structural checks that are **not** the retired axes still run here:
   - **Frozen acceptance (structural).** Locate the acceptance artifact — legacy
     (pre-feature 61) `ACCEPTANCE.md` or the unit doc's `## Acceptance criteria`
     section (post-feature 61) — recompute its blob, and require an exact match
     with the execution receipt before assessing the candidate.
     Missing/mismatch is a `workflow` fix-now finding and no passing receipt may
     be posted. Legacy units use the verification contract's committed
     SPEC-blob fallback. Build the **per-criterion coverage table** — one row per
     acceptance criterion, no free-form comparison:

     ```
     | criterion | evidence (file:line or command run) | met | unmet | untouched |
     ```

     Cross-check manifest IDs against the governing SPEC so neither silently
     omits a criterion, then map each diff hunk to a criterion — or to `none`.
     Catching a `none`-mapped hunk (silent scope excess) and a criterion marked
     `unmet`/`untouched` the unit claims delivered is this review's finding
     (the mechanical half stays here); the residual judgment surface (AC
     wording vs. what shipped) is `review-verify`'s to carry (§ S2).
     (No SPEC found → note it and skip.)
   - **Workspace state is a precondition, not a finding.** Run
     `git status --porcelain`, and when the branch has an open PR `git fetch` +
     `git status -sb`. Any tracked modification, or being ahead of/behind the
     remote, stops the review **before any pass runs** — no findings table, no
     ledger write, no verdict, and never a `workflow` finding persisted for it
     (a review that filed its own dirty tree would hand the next review the
     same finding, forever):

     ```text
     REVIEW BLOCKED — workspace state
     - `git status --porcelain`: <lines, or `clean`>
     - `git status -sb`: <line, or n/a: no open PR>
     → Next: commit or stash the listed files, then re-run /review-change.
       Untracked, non-ignored harness/toolstate nobody authored for this unit
       (.engram/, .pi/, .serena/, session files) is committed once or added to
       .gitignore — named here, never reviewed. A verdict on a workspace whose
       state the forge cannot see is withheld, not filed. A machine-owned ledger row
       (`machine-ledger-commit@1`, `LEDGERS.md`) never stops the review: box 5
       exempts it, never "fix" or revert one.
     ```

     Run the greps/`git log`/`git status` — don't infer compliance.
3. **Phase-label and per-phase-doc checks (mechanical, cited where a gate owns
   them).** The `workflow-discipline` checks that a machine gate now owns are
   cited through step 2's inventory rows (`commit-format`, `docs-language`,
   `phase-lint-rules`, `normalizer-order`, …); the retired pass is named by
   nothing else. What remains a judgment — a commit landed on the default
   branch, a phase label in prose not `P1, P2, …` — stays under axis `workflow`
   and is filed as a finding after the same `git log` / diff read step 2's
   workspace check already ran.
3b. **Pre-review lint (the mechanical seam review reads first).** Run
   `bunx -y @gtrabanco/agentic-workflow@$(awk -F'"' '/"version"/{print $4; exit}' "${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}/npm/node_modules/@gtrabanco/pi-agentic-workflow/package.json") review lint`
   over the reviewed workspace and fold its `review-lint@1` block in as rows that
   settle **before** any finder runs: each hit already names its class, its row
   route and its subject — an `es-mirror` or `changeset-fragment` hit settles on
   the lint row, a `fmt-drift` or `findings-dedupe` hit on a report-note — so a
   mechanical finding class never consumes a review cycle. A candidate finding
   the unit's findings table already records is answered `already persisted` and
   never re-listed; pass it with `--candidates <json>` and
   `--findings-table <unit doc>`.
4. **Applicable pack passes (the finders).** For each axis the matrix +
   footprint mark as relevant, run the workflow's own internal skill for it
   (`review-code`, `review-security`, `review-verify`, `review-design`,
   `review-a11y`, `review-brand`, `review-perf`, `review-seo`) — **context-clean
   and session-composed per the `review-topology@1` receipt read in step 1**,
   each returning ONLY its fixed-format findings table + `PASS|FAIL`.
   Concretely: `fused_session: false` spawns one session per pass (`mode:
   isolated`, today's behaviour); `fused_session: true` runs the applicable pass
   list **sequentially in one session** — each pass still emits its own separate
   table and never reads another pass's output — while every pass named in
   `isolated_axes` takes its own session beside it. `mode: none` runs no finder
   at all and says so. The fusion changes which sessions exist, never what a
   pass checks or what it returns. **Skip the rest** and say which you skipped
   and why. The pack ships with the workflow, so an applicable pass can never be
   "missing". Passes **FIND** only — none of them classifies.

   **The finder session's gate.** Every finder session
   spawns behind the crate's sharp binary gate, never a prose brief:
   `review-finder brief --env <json>` (`review-finder-brief@1`) is the contract.
   The gate strips the declared `SECRET_ENV_DENY_LIST` from the inherited
   environment (idempotent — a second pass moves nothing) and refuses a
   network-capable shell command (`network-shell-denied`). A refused gate
   starts no session: exit 1 names its code on stderr, and no axis falls back
   inline. An orphaned finder run is reclaimed or explicitly re-dispatched —
   the silent-degrade fall-through is retired (S1·B): `review-finder recover
   --runs <json>` (`review-finder-run@1`) answers the ladder over the axis set
   and exits 1, naming the axis on stderr, only when the axis degraded inline.
   The printed brief is a closed grammar a consumer reads (`verdict:`,
   `stripped:`, `network: denied`) rather than prose to interpret.
5. **Optional extras.** If the project recorded additional platform review skills
   (stack-specific linters, framework skills) and they are installed, run them
   **in addition** — their findings merge into the same table. Never treat an
   absent extra as a gap; the pack already covered the axis.
6. **Verify, then synthesize.** Before fusing anything, every candidate finding
   is **verified in an isolated context against the reviewed head's bytes** (the
   SHA frozen in step 1) and marked `confirmed` or `refuted`. The recheck method
   follows the finding's axis:
   - a **code / behavioral** claim confirms only with a **failing reproducer** —
     a red test written first and run against **unchanged code**, or
     **reproducible command output**;
   - a **documentation / wording** claim confirms by **direct read** of the
     cited text (typos and wording are corrected without ceremony, no test);
   - a **missing-documentation** claim confirms the named user path is
     undocumented.
   Only **confirmed** candidates flow to synthesis; a **refuted** candidate is
   reported with its counter-evidence in the same report and never becomes a
   row, a fold task, or a re-review trigger. The per-finding durable mark is
   `finding-mark@1` (contract in `pre-execution-review/references/LEDGERS.md`).

7. **Synthesize.** Fuse all findings into **one** findings table, deduped by
   `file:line` + axis, per the synthesis contract (the same fusion rules apply
   in the default single-reviewer case). Columns: `# | Finding | Axis | Sev |
   Evidence | Suggested fix` — **unclassified**. Overlapping signals on the same
   defect collapse into one row. Add a **`Reviewers n/N`** column when running
   in `--adversarial N` mode (omitted entirely in the default single-reviewer
   case).
8. **Classify (once).** Run `review-implementation` over the synthesized table
   **isolated** — the classifier is not an axis finder: the *Session topology*
   rule composes the finder stage only and never moves it — the single
   classification engine (D5). It verifies axis coverage (every applicable axis represented; a
   missing axis is a `coverage` finding) and applies the current-unit contract:
   `ignore` first, then fix-now / replan-in-unit / decision-required for
   current-unit work, `proposal` for genuinely independent future capabilities
   → the **classified decision table** (Sev, Class, WHY, impl risk, long-term
   impact, premature-opt?, Route). No per-pass or per-reviewer classification,
   no re-litigation.
9. **Debt transform.** Run `review-debt` over the classified table — it
   transforms debt-shaped findings into explicit TRIGGER-carrying debt items;
   it does not rescan the diff (SPEC contract).
10. **Manual-verification checklist.** List what automated review **cannot** confirm
   and a human must check — visual correctness, real-device/locale behavior, UX
   feel, perf under load, anything marked *verify*. Be explicit so the dev has zero
   doubt about what to eyeball.
11. **Route the outcomes.** fix-now findings are routed to the unit's fold cycle (a separate `/fold-findings` invocation, never run by this review), or gain
    user-confirmed phases via replan-in-unit; decision-required stops for the
    user's decision; genuinely independent future capabilities become
    **non-blocking proposals** — batched in the report with a trigger, and
    **never** sent to `triage-issue` automatically (D3). `review-change` creates
    no backlog work. No non-fix-now finding may end without a destination — none
    silently lost.

## Two-cycle cap

The review→fold loop runs at most **two** review→fold cycles per unit, counted
unit-level and family-agnostic from the ledger's `REVIEW-RAN` marks and forge
receipts — new finding families do not reset the count. **Delta cycles count
from the same unchanged source** (the `review-mark@1` marks + forge receipts), so
a delta-scoped re-review does not escape or reset the two-cycle bound. After two
cycles without convergence, the review prints

```text
LOOP CAP REACHED — <unit>
- Finding ids: <every open id>
- Cycles: 2 (REVIEW-RAN marks + forge receipts)
- Expected diff: <per finding: files cited and whether it hits a normative surface>
- Decision: the owner decides — no route is auto-selected
```

A **third cycle never starts** unless the user explicitly instructs it — it is
the user's escape, never a reviewer election. The cap **stops and hands the
decision back**, emitting no route of its own: this is the moment with the least
evidence about the findings, and an auto-selected escape is how a fix escapes
its own gate (F34).

**`missing-review-receipt` at `State: Complete` is a hard blocker.** The
relay's observed state is a delivery state, so the receipt boundary binds it:
a baton at `State: Complete` whose `Review:` line records no current receipt —
`Review: receipt current at <40-hex>`, an optional ` · pr <url>` suffix after
it — **is a hard blocker**. `bunx -y @gtrabanco/agentic-workflow@$(awk -F'"' '/"version"/{print $4; exit}' "${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}/npm/node_modules/@gtrabanco/pi-agentic-workflow/package.json") relay check` refuses the complete
transition (`status.md: a Complete verdict carries no current review
receipt`), and the `relayCompleteGuard` blocks the write that would leave it
there. The **only** waiver is a recorded owner decision row: a `## Log` `D`
line (or its `decisions.md` open-questions entry) that names the owner, the
date and the waiver's scope, in the owner's words. A review verdict, a
coherence verdict or a bare `Review: received — awaiting owner decision` baton
line is **evidence, never a waiver**, and never current: a complete relay
carrying no rendered waiver stays a blocker, and the repair is one command
(`bunx -y @gtrabanco/agentic-workflow@$(awk -F'"' '/"version"/{print $4; exit}' "${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}/npm/node_modules/@gtrabanco/pi-agentic-workflow/package.json") review-receipt verify --pr <N>`, then record the current line), never
a re-review here.

**`--prioritize-now` is an escape, never the default.** The owner may force
`/triage-issue --prioritize-now <unit> F<k>` for an **in-scope** finding whose
expected diff is small: at most two files, no `normative-surfaces@1` surface, no
published contract or package version. Size is the only gate — a `security` or
`package` row is never "too expensive to fold now".
Re-runs are **separate review invocations** and not in-session steps:
`/review-change` is invoked by the user in a fresh turn.

## Judge immunity — the self-supervising diff (`self-supervising-diff@1`)

The rules, vocabularies and scripts that **judge** a change must be read from a
revision the change cannot modify. The set of *supervisory surfaces* is declared
in code (`bunx -y @gtrabanco/agentic-workflow@$(awk -F'"' '/"version"/{print $4; exit}' "${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}/npm/node_modules/@gtrabanco/pi-agentic-workflow/package.json") self-supervising-diff`) and is
self-verifying — a stale path or an empty glob fails the check — so it can never
rot silently. This section is the contract's prose home; the list itself lives in
code, never here (IR11).

Before the finders run, run the detector over the reviewed range:

```text
bunx -y @gtrabanco/agentic-workflow@$(awk -F'"' '/"version"/{print $4; exit}' "${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}/npm/node_modules/@gtrabanco/pi-agentic-workflow/package.json") self-supervising-diff --base <merge-base> --head <reviewed-sha> [--json]
```

A diff touching a declared supervisory surface emits the **mandatory typed
finding** itself — `axis: self-supervising-diff`, `CRITICAL · blocking · source`,
routed `decision-required` — deterministically, from the changed bytes. Emit,
don't render: the model is never asked to produce it, and the finding is never
folded, dismissed, or reclassified by the review; the **owner** decides whether
the change to the yardsticks stands. Exit 0 (clean) / 1 (a finding, or a stale
surface) / 2 (usage).
