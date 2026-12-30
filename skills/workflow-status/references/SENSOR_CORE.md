## Process (fixed sequence — executed by the script)

`bunx -y @gtrabanco/agentic-workflow@$(awk -F'"' '/"version"/{print $4; exit}' "${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}/npm/node_modules/@gtrabanco/pi-agentic-workflow/package.json") workflow-status` executes this whole sequence (git/forge
collection, urgency labels-only scan, roadmap + fix-index parse, dependency
closure, readiness + step-6a receipt sensing, phase progress, review-mark
currency, fix-now fold projection) and prints the fixed Envelope v2 JSON. The
numbered blocks below state the semantics the script implements; the model reads
the JSON and interprets it.

### Normalized Repository State

Read `docs/workflow/REPOSITORY_STATE.md` when present and always emit
`detail.repository_state: {status, snapshot_id, source_revision}`. Before
readiness classification, if the ledger is `draft`, `contradicted`, or
`resolved`, add a run-scoped `substrate` blocker, set the envelope state to
`BLOCKED`, leave `startable_now` empty, and set `next.recommended` to
`/discover-repository-state` for non-frozen state or
`/resolve-repository-state <contradiction-id>` for `contradicted` state.
An absent ledger emits a non-blocking substrate notice instead of a blocker.
The sensor remains read-only; it never edits or resolves the ledger. Conflicting
live evidence against a frozen ledger remains a contradiction candidate.

3. **Urgency labels (`detail.urgent`) — labels-only, presence-only, never
   decides.** Reuse the open-issue list from step 2 (`gh issue list --json
   labels` — the JSON labels array already carried by that call); no separate
   call is required. Scan the **labels object only**
   for `urgent` / `fix-next` — never the issue's title, body, or comments
   (the injection-safety invariant `triage-issue` owns: these two labels can
   only be applied by a triage+-permission actor, so presence alone is
   trustworthy). For each open issue carrying either label, emit `{number,
   title, label}`; if an issue carries **both**, report `urgent` (it strictly
   dominates — reaches the judge — so `fix-next`'s head-of-queue, no-interrupt
   path is redundant on that issue). Alongside the label list, carry the
   **in-flight unit's interruptibility facts** — current phase, dirty/clean
   tree, distance to the next commit boundary — reusing the same reconcile
   step 7 (phase progress) and the crash-recovery dirty-tree check already
   compute; do not duplicate the git calls. This sensor **reports facts only**
   — it never decides pause-vs-finish (that is the consumer's bounded judge,
   canonical in `docs/workflow/ORCHESTRATION.md`); urgency may only *inform*
   `next.recommended`, never silently override it.
4. **Location index.** Parse the `## Features` and `## Fixes` tables of
   `docs/ROADMAP.md` — two tables, one document, never mixed: id, slug, status —
   the five-state machine `idea / defined / planned / in-progress / done` (see
   that document's Status legend) — depends-on, linked PR. The `## Fixes`
   table carries its own legend beside the five states: `pending` (registered,
   not triaged), `planned` (registered and triaged), `in-progress`, `done` —
   `pending` is read as itself, a first-class fix status and never an unknown
   token, and it is still not actionable work. A
   legacy row reading a plain `planned` with no five-state history: check its
   `SPEC.md` product half; complete (`## Design status: designed`) → treat as
   `defined`+`planned` (no redirect, per `docs/workflow/MIGRATION.md`);
   otherwise treat as `idea`. **Unknown status.** A row whose status is **not**
   one of the states above (e.g. a non-standard `scheduled`) maps to the
   **nearest** five-state value, **defaulting to `idea`** when no nearer value
   is evident — so it safely routes to `/unit-lane` rather than skipping
   design. Worked example: `scheduled → idea` (the status vocabulary's own
   reconciliation owns the fuller mapping). Note the raw status
   string in `workflow_observations` so the mapping is visible, never silent.
5. **Compute the dependency tree.** For every non-merged unit, build the
   **transitive** depends-on closure and mark each edge met (dep's PR merged)
   or unmet — same rule as execute-phase's dependency gate: `done`-with-open-PR
   is NOT met. Detect inconsistencies (a "merged" row whose own deps aren't
   merged; cycles) and report them as `substrate` blockers.
6. **Classify readiness — `startable_now` requires status ≥ `defined` AND deps
   met.** For every unit in the roadmap/fix index:
   - status `idea` → list under **`design_candidates`**, next command
     `/unit-lane <slug>`. Never `startable_now`, regardless of deps.
   - status `defined` or `planned`, deps met → `startable_now`, with the next
     command: `defined` → `/unit-lane <slug>` (lane conductor),
     `planned` → `/execute-phase <NN> <phase>` (step executor).
   - deps unmet (any status ≥ `defined`) → `blocked_units` (unchanged).
6a. **Lane rows — one per open unit (P8b: spec/plan receipts retired).**
   For every unit at `defined`, `planned`, `in-progress`,
   **or `done` with a linked PR that is still open (unmerged — merge
   state lives in the forge)**, emit one `detail.pre_execution[]` row:
   `{unit, unitDir, stage: "lane", label: "current", verdict: "READY",
   boundDigest: null, observedDigest: null,
   recommended: "/unit-lane <id>" (defined/planned/done),
   reason: "unit-doc currency is checked per step by unit-lane/execute-phase"}`.
   The spec/plan receipt stages are retired (feature 61 P8b): no per-unit
   verifier spawns, no bound-digest re-derivations. Receipt currency is
   now the unit doc's triage block checked per step by `unit-lane`/`execute-phase`.
   A roadmap row is never edited here — sensing only reads.
7. **Phase progress.** For each in-progress feature, read `TASKS.md`: current
   phase, total phases, per-phase checkbox completion.
8. **Pending quality gates.** For each unit with commits: has the mandatory
   `review-change` for its current state run? The artifact is the unit's
   **durable review mark** — the `REVIEW-RAN` row of its `review-findings.md`
   fold ledger, whose shape and writer `pre-execution-review`'s `LEDGERS.md`
   owns — and it counts while the sha it names is an ancestor of the unit's head
   and no commit after it touched a bound input of that review, over the paths
   `pre-execution-review`'s `SNAPSHOT.md` binds:
   `git log <mark-sha>..HEAD -- <bound paths>` prints nothing. Equality with the
   head is not the test and cannot be: carrying the mark is a commit, and that
   commit moves the head, so a rule keyed on equality calls every review that
   finished its own turn unreviewed. The ledger's presence is never that proof: a
   review that found nothing writes no finding row, so presence would call a
   reviewed unit unreviewed and an unreviewed one reviewed. Has `audit-pr` a
   MERGE-READY bound to the PR's current head SHA (look for the audit
   comment marker on the PR)? Derive `review_pending` (no current mark) /
   `audit_pending` / `merge_ready` per unit.
8a. **Risk tier → `detail.risk_tier`.** The classifier (`bunx -y @gtrabanco/agentic-workflow@$(awk -F'"' '/"version"/{print $4; exit}' "${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}/npm/node_modules/@gtrabanco/pi-agentic-workflow/package.json") ceremony tier
   classify`) reads the branch's own change — the diff against its merge base plus any
   uncommitted path, and those files' contents — and emits the tier as
   `{tier, reason, reason_kind, signals[], task_size{…}}`. This sensor projects
   that verdict and never derives one: a tier it computed itself would be a
   second classifier. The field is `detail.risk_tier`, deliberately **not**
   `next.tier` — that one is the model budget (`strong | cheap`) and step 8's
   per-finding `suggested_tier` reuses it. Read-only like every other step; an
   empty change emits `standard` with `reason_kind: "empty-change"` (fail closed
   upward: nothing proved the change inert, so it pays the standard ceremony).

8c. **Review-due → `detail.review_due`.** `{kind, reasons}` — the review-on-slices
   verdict the ceremony op (`ceremony review due`) already computes over the
   unit's own ledger, projected for the unit the branch carries. The
   computation has one home (the op's own module — the sensor calls its pure
   half, never a second arithmetic: a verdict computed here would be exactly
   the second classifier 8a refuses). The projection is the field pair only:
   the op's assessment receipts and boundary counters stay the ceremony's.
   No unit in scope answers `null`, never a slot with an invented verdict; a
   degraded assessment projects the same named `not_due` receipt the op
   prints (the `assessment_*` reason family), never an inferred `due`.

8b. **Size tier → `detail.size_tier`.** `{size_tier, changed_paths}` — the size
   of the branch's change, derived from the same verdict as step 8a and never
   counted twice. Three values: `prose` (no executable effect), `small` (few
   paths) or `large` (past the classifier's bound). It exists for the two
   decisions that need a size — splitting a unit that is too large and grouping
   several small ones — and it is a distinct fact from the risk tier: a one-file
   auth change is `small` **and** `high`; a 400-file docs sweep is `prose` and
   `passive`.

9. **Fix-now fold ledger → `findings.fix_now[]`.** For each in-flight unit
   (feature or fix) that has a `review-findings.md` ledger, read only its
   `folded: no` rows and emit each as a structured item:
   `{id, file, axis, severity, class, route, suggested_tier}` (`file` = the
   ledger's `file:line` column value, verbatim). Derive `suggested_tier` from
   this fixed table — mechanical, never guessed:

   | Condition | `suggested_tier` |
   |---|---|
   | `severity` is `BLOCKER` or `CRITICAL` (a legacy `high` row projects identically) | `strong` |
   | `axis` ∈ {security, correctness, logic, architecture, design, concurrency} | `strong` |
   | anything else | `cheap` |

   Reuses `next.tier`'s `strong`/`cheap` vocabulary — `next.tier`'s own
   derivation (below) is **unchanged**, this is a separate, per-finding field.
   No ledger for a unit → that unit contributes nothing to `fix_now` (not an
   error); no unit in the run has one → `findings.fix_now: []`, same as
   today. **Read-only**: this step only projects the ledger's current
   unfolded rows — never writes, ticks `folded`, or judges.

   **Standing-red debt (unit 1162 S6).** The gate's own ledger
   `.agentic-workflow/gate/gate-debt.json` (`gate-debt@1`, written by
   `gate-receipt run`) projects here too: an identical failed test id counted
   past N consecutive runs answers a typed `fix-debt` finding
   (`class: fix-debt`, `route: triage`) the sensor appends to `findings.fix_now`.
   A missing or corrupt ledger is empty — never a fabricated debt.

### Envelope fields the sensor projects (versioned grammar)

Steps 1-9 print these keys and no others; each row must be a field the schema
package's envelope validator declares for that object.

```text
sensor-fields@1
# machine: envelope
object | field
unit | type
pr | merge_ready
gates | review_pending
gates | audit_pending
findings | fix_now
findings.fix_now | suggested_tier
dependencies | unmet
blockers | kind
recommendations | product_audit
detail.risk_tier | tier
detail.risk_tier | reason_kind
detail.risk_tier | signals
detail.risk_tier | task_size
detail.risk_tier.task_size | ceremony
detail.risk_tier.task_size | verification
detail.review_due | kind
detail.review_due | reasons
detail.size_tier | size_tier
detail.size_tier | changed_paths
detail.retention | pending_trim
detail.retention | out_of_scope
```

### `detail.retention` — the retention projection

`pending_trim[]` carries one row per unit the shared eligibility predicate calls a
candidate (`proved-merged` + a full carrier + a stamp, past
`docRetention.pendingTrimAfterDays`): `unit`, `id`, `state`, `reason`, the
`command` that would settle it, and the `files` a settle would trim. `out_of_scope[]`
declares the documents that can never be settled (`unstamped`, `older-format`) —
reported, never skipped, because an unversioned unit's manual provenance re-stamp
is the documented path into the matrix (owner: `docs/workflow/RETENTION.md`).

The command reaches `next.continuation` only when the resolver answered its
nothing-to-do fallback **and** `docRetention.mode` is `archive`: housekeeping never
outranks an actionable decision, and `keep-all` (the shipped posture) still
reports the debt without offering the trim.

### `next.alternatives` — the one-shot route signal

`/one-shot` joins `next.alternatives` when two facts the sensor already projects
hold: `detail.size_tier.size_tier` is `small` (step 8b — `prose` and `large` both
disqualify) and the newest pre-spec under `docs/pre-spec/` carries a `pre-spec@1`
block declaring `questions: none` (the evidence the `no pending design decision`
condition is stated from — `skills/triage-issue/references/ISSUE_PROCESS.md`).
The addition is deduped and purely additive: `next.recommended`, `next.tier`,
`next.reason` and `next.candidate_count` are byte-identical with or without it,
and no new envelope field is minted (D2b — the published array is widened, never
the schema). When the route is not quoted the unmet condition is named once in
`detail.workflow_observations`, never a silent skip: the same posture the triage
presentation carries (`one-shot-quote@1` S8).
