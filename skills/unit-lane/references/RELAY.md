# Relay legs

The lane composes with **pi-web Relay**: a delivery unit's triaged phases run as
**Relay legs**, each in a fresh session, with the unit doc as the durable plan
and this lane as the conductor. This file owns the leg contract — the packet the
lane bootstraps, what a leg does, and the coherence review that replaces the
lane's inline pre-PR review when pi-web is present.

Relay packets under `.agentic-workflow/relays/` are **ours**: the
`agentic-workflow` namespace registers `agentic_workflow_dispatch_relay`, which
composes the leg's session name, handover prompt and metadata and dispatches it
on the resolved transport. `@jmfederico/pi-relay`'s `relay` and `relay-runner`
skills still own the method and the packet grammar, and pi-relay's
`dispatch_relay` still handles every packet that is not ours (D1 — two routes,
no collision: the namespace prefix keeps the two tool tokens distinct). Read
them when a leg runs; this file says what the *lane* requires on top of them.

## When this applies

- A code unit (feature or fix) with at least one execution phase, in a session
  where the pi host can dispatch `agentic_workflow_dispatch_relay` (pi-web's
  session present, or the subagent transport available — the transport
  resolves, §Transport).
- Without pi-web the lane still runs legs: `relay.transport` resolves to the
  `subagent` transport, which keeps every leg alive with no daemon (§Degradation;
  AC2). Only an explicit `relay.transport: pi-web` with no bridge
  refuses, and the refusal names the bridge's loss alone.
- Whether pi-web, its session daemon and the Relay package are actually there is
  the tool doctor's `relay` row, never a local guess: `bunx -y @gtrabanco/agentic-workflow@$(awk -F'"' '/"version"/{print $4; exit}' "${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}/npm/node_modules/@gtrabanco/pi-agentic-workflow/package.json") doctor --check relay`
  prints that one row, whose status is the answer (`ok`, `unreachable`, `missing`,
  `not-applicable`) and whose advisory names the missing half and the route below.

## Ownership

agentic-workflow owns the **plan**; Relay owns the **continuity**. Nothing else
divides it:

| Owner | Artifact | Carries |
|---|---|---|
| the unit doc | `docs/features/<NN>-<slug>/SPEC.md` | requirements, acceptance criteria, tasks, the findings table, the append-only log, the review verdict |
| the charter | `.agentic-workflow/relays/<slug>/charter.md` | the goal: a pointer to the unit doc and its acceptance criteria |
| the baton | `.agentic-workflow/relays/<slug>/status.md` | the position: state, leg cursor, phase cursor, evidence pointers, gaps, checks, blockers |
| the log | `.agentic-workflow/relays/<slug>/log.md` | the history: one entry per leg, and the one dispatch-transport line per dispatch |
| the decisions | `.agentic-workflow/relays/<slug>/decisions.md` | optional consequential decisions and rejected approaches from execution |
| the dispatch tool | `agentic_workflow_dispatch_relay` (pi package) | the leg's session name, one handover prompt, the metadata and the resolved transport — every packet under this relay root is dispatched through it |

The packet home is **product state**, beside the journal carrier and the corpus
deltas: it describes the unit, so it lives where the unit lives
and outlives any one agent host's view. The host supplies the dispatch seam
(`pi-web.mjs`: the session marker and the daemon endpoint) and may display the
packet through a symlink; it never owns the path.

The unit doc stays authoritative. A packet never becomes the second home of a
requirement, a step, a gate or an evidence row.

## Packet

`bunx -y @gtrabanco/agentic-workflow@$(awk -F'"' '/"version"/{print $4; exit}' "${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}/npm/node_modules/@gtrabanco/pi-agentic-workflow/package.json") relay check <unit>` validates what follows; the mode is
read-only and names the fault it found. pi-web validates the same three
documents on dispatch with its own bounds (a non-empty UTF-8 regular file of at
most 262,144 bytes each), so a packet the checker passes is a packet the tool can
read.

The checker has one owner — the crate's `bunx -y @gtrabanco/agentic-workflow@$(awk -F'"' '/"version"/{print $4; exit}' "${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}/npm/node_modules/@gtrabanco/pi-agentic-workflow/package.json") relay` service —
and two entry points that print the identical block: the workspace's script
(`bunx -y @gtrabanco/agentic-workflow@$(awk -F'"' '/"version"/{print $4; exit}' "${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}/npm/node_modules/@gtrabanco/pi-agentic-workflow/package.json") relay …`, present in a project that adopted the
workflow) and the crate (`bunx -y @gtrabanco/agentic-workflow@$(awk -F'"' '/"version"/{print $4; exit}' "${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}/npm/node_modules/@gtrabanco/pi-agentic-workflow/package.json") relay …`, present wherever
`@gtrabanco/agentic-workflow` is installed). A project carrying only the crate
runs the same five modes and needs no `scripts/` at all.

### Charter — a pointer, never a copy

The charter names `docs/features/<NN>-<slug>/SPEC.md` (a named unit doc must
exist) and points at its acceptance criteria; that section, hashed at triage, is
the finish line. It carries no `P<n> —` task bullet, no `(validator: …)` span
and no plan, gates, steps or evidence heading. Scope boundaries are the unit
doc's non-goals, referenced, not restated.

### Baton — position, not content

```
# Baton — <slug>

State: Active
Legs: 1 → 2 · dispatched (session <id> · transport <t>)
Phase: P2
Location: branch `feat/<NN>-<slug>` @ <40-hex>
Progress: <one line: what the last leg finished and left>
Evidence: `<unit dir>/SPEC.md` · its `## Log` `E` lines, never copied here
Gaps: <what remains until the finish line>
Checks: `<command>` · exit <code>
Review: pending | attempted <n> — <result> | receipt current at <40-hex>[ · pr <url>] | receipt stale at <40-hex>
Blockers: none | <the human-dependent blocker>
```

The state is one of `Draft — awaiting approval` (not dispatched), `Active`,
`Complete`, `Needs help`. `Legs:` carries pi-web leg identities on both sides
(`1 → 2`, `none → 1`); `Phase:` carries the `P<n>` this leg starts, or `done`.
`Legs:` also carries the **dispatch span** the dispatch seam writes at dispatch
time — `· dispatched (session <id> · transport <t>)` behind the arrow — the
baton's answer to "is this leg already running, and who holds it?". The bare
cursor stays valid (dual-shape reading), and a re-dispatch
over a live span is a typed refusal unless the owner's `--force` override
replaces it and records the decision. The baton **points**: it never carries an
evidence table (`| AC |` row) or a plan or evidence heading — the checker
refuses a duplicate.

**Single-writer-per-checkout.** One checked-out tree has at most one holder
leg at a time, and the dispatch span is that holder's claim: a second conductor
pollling the packet sees `dispatched (session …)` and refuses instead of
dispatching a duplicate leg (the audit's two-sessions-one-checkout defect,
Fst-R1/Fst-R2). A claim older than the **stale-lease TTL** (`relay.leaseTtl` in
the unified config, default `900` seconds) reads as abandoned and may be
reclaimed — the claim's holder is then named in the reclaim's decision row.
The lease is the baton's `Claims:` row (`Claims: <session> holds leg <leg> ·
claimed <YYYY-MM-DDTHH:MM:SSZ>`, published in `relay-status@1` below): the
checker prints its readback on `claim:` and its age against the TTL on `lease:`
(`live` or `stale`), and refuses a malformed claim by name.
Before any slice is selected the leg probes reality (`relay check`'s `reality:`
line — HEAD, branch, upstream relation), so a baton that lies about the tree is
caught before work starts.

The machine reads the shape (`relay-status@1`):

```text
relay-status@1
line | shape | what it orders
State | State: <Draft — awaiting approval; not dispatched | Active | Complete | Needs help> | pi-web relay-runner's closed state set; the head is the value
Legs | Legs: <leg> → <leg>[ · dispatched (session <id> · transport <t>)] | the last completed leg and the next one; `none` before leg 1; the optional dispatch span (issue #1161 S1) names the holder session and the transport the leg runs on — a packet without the span still reads (dual-shape)
Phase | Phase: P<n> | done | the lane's phase cursor: this leg's phase, or the unit has none left
Review | Review: receipt current at <40-hex>[ · pr <url>] | the receipt boundary's only input: `current` binds the PR head, `receipt stale at`/`pending`/`attempted <n> — <result>`/absent never does
Evidence | Evidence: <path> · <section> | a pointer to the unit doc's evidence carrier, never a copy
Claims | Claims: <session> holds leg <leg> · claimed <YYYY-MM-DDTHH:MM:SSZ> | the checkout lease (issue #1161 S5): the holder session and leg the claim binds, and the UTC instant it was taken; a claim older than the stale-lease TTL (`relay.leaseTtl`, default 900 s) reads as stale and may be reclaimed — the packet without a claim still reads (`none`)
```

### Log and decisions

`log.md` appends one `## Leg <id>` entry per leg: what changed, the commit, the
checks with their real results, and the handoff or stop. `decisions.md` is
**optional** and stays minimal: consequential decisions and rejected approaches
from execution worth remembering beyond the unit doc's own `D1`, `D2` rows. It is
never required, never a checklist item, and never a second plan.

## Bootstrap — after the plan, before the first leg

The plan step is unchanged (`/unit-lane --from-issue <N>` or `/unit-lane
<NN-slug>`): the triaged unit doc with its phases, acceptance criteria, evidence
carrier and gates. Then:

1. Create `.agentic-workflow/relays/<slug>/` with the three documents. The charter is the
   pointer above; the baton is `State: Draft — awaiting approval`, `Legs: none →
   1`, `Phase: P<n>` for the first unfinished phase; the log carries the
   bootstrap entry.
2. Validate it: `bunx -y @gtrabanco/agentic-workflow@$(awk -F'"' '/"version"/{print $4; exit}' "${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}/npm/node_modules/@gtrabanco/pi-agentic-workflow/package.json") relay check <unit>` exits 0 (and
   `budget <unit>` for the handover ceiling).
3. **Ask the owner unless the seam decides it by code.** With a host able to
   dispatch and the packet `bootstrap-needed` or `draft`, the router prints a
   `relay-seam:` line naming the resolved `relay.seam` value. Under `ask` or
   `inline` — the values that preselect nothing or preselect the inline
   answer — the turn's next action is one question with exactly two answers —
   **relay legs** (dispatch leg 1) or **inline** (`/execute-phase <NN-slug>
   P<k>`) — then **ASK the owner** and **STOP for the answer**: the turn ends
   there, and the question states the owner's recorded default (relay.seam, §The
   seam's default); the default preselects the answer and never replaces it.
   Under the decided values `relays` and `never` (the shipped default) the
   recorded answer **executes by code**: no question is printed and the lane
   does not stop for it — `relays` seeds the baton and dispatches, `never`
   takes the inline per-phase hand-off. This step is required: a session that
   has read `relay: bootstrap-needed` or `relay: draft` and stops without
   asking under `ask`/`inline` has skipped the contract, and one that hands off
   inline without the answer has invented a state this file does not define.
4. On the answer: **relay** moves the baton to `State: Active`, seeds leg 1 and
   makes `agentic_workflow_dispatch_relay(packet: "<packet>", leg: "1")` the
   turn's final operational action (the tool resolves the transport itself —
   §Transport); **inline** is a recorded owner choice, after which the
   per-phase hand-off is the turn. Under the decided values this step runs
   without the question: `relays` seeds and dispatches, `never` hands off
   inline per phase.
The router prints the same instruction at the hand-off (`relay: bootstrap-needed`
or `relay: draft`, plus a `relay-seam:` line carrying the resolved default and a
`relay-next:` line). The bootstrap line names the packet path, the unit doc, both
answers, the stop and leg `"1"`; the draft line names the answers, the stop and
the approval step that precedes leg `"1"`. On the relay branches both lines also
name the **final duty** the coherence-review leg's close-out half owes before
writing `State: Complete`: push the branch, open the PR with `Closes #N` and the
unit doc as verification record, post the `/review-change` receipt at the PR
head, record `Review: receipt current at <40-hex>[ · pr <url>]`, and run
`bunx -y @gtrabanco/agentic-workflow@$(awk -F'"' '/"version"/{print $4; exit}' "${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}/npm/node_modules/@gtrabanco/pi-agentic-workflow/package.json") relay check <unit>` to PASS.

## The seam's default — `relay.seam`

The owner records which answer the lane acts on at the seam. One key, in the
unified config (`bunx -y @gtrabanco/agentic-workflow@$(awk -F'"' '/"version"/{print $4; exit}' "${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}/npm/node_modules/@gtrabanco/pi-agentic-workflow/package.json") config get relay.seam`), with four values (the
vocabulary is `RELAY_SEAMS` in the schema package):

| Value | What it does | What it never does |
|---|---|---|
| `relays` (shipped default, and what an absent key means) | the decided answer: every unit seeds its baton and dispatches every leg — no question | skip the per-leg consent the host still requires |
| `never` | the decided answer: every unit runs inline per-phase — no question | dispatch anything |
| `ask` | the question is printed with no preselection | preselect or act on its own |
| `inline` | the question is printed with the inline per-phase answer preselected | skip the question, dispatch anything, or bypass pi-web's own `dispatch_relay` human-consent gate |

**The inline routes keep the model discipline.** `never`/`inline` and the degraded hand-off keep the session for continuity (the plan and the implementation), never for the review: the review step still runs on a model **distinct from the implementer's** at the author's tier or stronger — the review-authority rule and the model-distinctness floor, owned by [`ORCHESTRATE.md`](ORCHESTRATE.md), cited here and never re-worded. A same-model review survives only with the honest `same-model` label and the owner's recorded exception (`POLICY.md` §Independence owns the label), never silence.

A decided value executes **by code, not by question**: the lane reads the
`relay-seam:` line the router prints and acts on it, never prints the bootstrap
question. `ask` and `inline` keep their behavior byte-identically — a
legacy config file that names `inline` still asks, and one with the key absent
reads the moved default and dispatches. Neither value is an `auto` that invented
a dispatch: the host's per-call dispatch consent and the subagent delegation
policy stay exactly as they are; only the lane's own question is collapsed. The
router is the key's reader (`relay-seam:` in its addendum); the lane reads that
line, never the config file.

## Transport — `relay.transport`

The dispatch tool resolves which transport carries a leg. One key, unified
config (`bunx -y @gtrabanco/agentic-workflow@$(awk -F'"' '/"version"/{print $4; exit}' "${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}/npm/node_modules/@gtrabanco/pi-agentic-workflow/package.json") config get relay.transport`), vocabulary `RELAY_TRANSPORTS` in
the schema package:

| Value | What it does | What it never does |
|---|---|---|
| `auto` (shipped default, and what an absent key means) | probes in the owner's order (D6): a consented extension transport first, then pi-web's `pi-web:session-dispatch:v1` bridge when the daemon answers, then `subagent` — which is always available | fall back silently — a failed probe degrades on the receipt with its reason |
| `subagent` | the `pi-extensible-workflows` shared manager runs the leg (D3, never a second manager); keeps legs alive with no pi-web | bypass the subagent delegation policy |
| `pi-web` | the bridge emits `pi-web:session-dispatch:v1` with our name and metadata | dispatch with no bridge — an explicit unavailable value refuses named, never silently inherits `subagent` |

A third-party transport is a project extension under
`.agentic-workflow/extensions/<name>/` (S5) reached through `auto`'s
discovery — it is never a value of this enum; its consent stays the two existing
gates (`extensions.enabled` + `consent[]`, off by default). The resolved
transport and the source that decided it are always recorded: `relay check` and
`relay tiers` print `transport: <transport> (<source>)` (plus any
`transport-degraded:` lines), the dispatch receipt carries the same field, and
the packet log gains one line naming the transport used (D10 — the only two
additions; the delivery receipts do not change).

## A leg

A leg reads `charter.md` and `status.md`, then the workflow skills it needs
(`unit-lane` for planning and close-out; `execute-phase` for the phase), and runs
**one** triaged phase under the executor's own contract — gate → commit →
evidence row → progress line. It never runs a second phase in the same session:
one leg is one phase, exactly the boundary `/execute-phase <NN> P<k>` already
holds.

Then, in this order: commit the phase, record the evidence row and the progress
line in the unit doc, refresh the baton, append the log entry, and hand off with
`leg: <k+1>` as the session's **final operational action**. Nothing follows a
dispatch but a short summary.

**Leg count = execution phases + coherence-review legs; no open-ended chain.**
The review is bounded (§Coherence review), so the chain terminates: the last
phase's leg hands off the review leg, and the review leg either completes the
unit or stops with `Needs help`.

## Coherence review — the pre-PR gate

When a leg finishes substantive work, the final review does **not** pass through
it. It hands off to a fresh leg, and a fresh leg performs the review instead of
passing it on again. The reviewer cannot trust what is not written down, which
is the property this gate exists for: the author's context is gone.

The checklist is positive verification — it confirms the criteria hold, it does
not hunt for faults:

- **(a) log/Progress entries ↔ actual diff** — every entry the unit doc records
  names work the diff contains, and no substantive change is unrecorded.
- **(b) decisions ↔ plan ↔ ACs** — the decisions taken are consistent with the
  frozen plan and do not silently move an acceptance criterion.
- **(c) re-run each Evidence row** — every `E` line reproduces at the head: the
  command, its exit code, its output. A row that does not reproduce is the
  finding.
- **(d) AC-section hash unchanged from triage** — the acceptance-criteria
  section's hash still matches the `ac-hash:` frontmatter line the design step
  recorded at triage (owner: `DESIGN.md` §Fixed output contract). A changed AC
  is a plan repair, never a review edit.

Output is the **existing** `REVIEW-VERDICT` block in the unit doc, whose grammar
and meaning are owned by [`REVIEW.md`](REVIEW.md) — this file never restates the
block. Findings are classified material or report-note there too.

Attempts are bounded by `relay-runner`: the initial review plus at most two
post-correction reviews. If the third attempt still has blockers, the baton
records `Needs help` and the chain stops — no further review or correction leg.

### Receipt boundary — the leg that ends the relay owes the ladder

The coherence verdict is evidence, not a receipt: it **emits no receipt**,
because a receipt binds an open PR's head and the lane gate runs before the PR
exists. A `REVIEW-VERDICT: PASS` never satisfies `bunx -y @gtrabanco/agentic-workflow@$(awk -F'"' '/"version"/{print $4; exit}' "${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}/npm/node_modules/@gtrabanco/pi-agentic-workflow/package.json") review-receipt verify
--pr <N>`, and a `## Final review receipt` heading written into the unit doc is
not a receipt either — it is prose about one.

So the review-receipt lane needs an owner after the lane session has ended, and
that owner is **the relay's last leg** (or the leg that opens the PR): it ends by
running the lane's close-out ladder, and never records "awaiting owner decision"
in place of it. Coherence PASS is a *state of the evidence*; a receipt current at
the PR head is a *state of the receipt*. Two states, two names, never one word
for both.

That final duty is carried where the leg executes: the `relay-next:` seeding
names it, the dispatch tool's one handover prompt repeats it, and the Complete transition
itself runs the packet gate — a `write`/`edit` leaving the packet's
`status.md` at `State: Complete` while any `relay check` fault remains is
refused with the existing fault wording and the repair command, so a faulting
packet cannot reach `State: Complete` and wait for a later audit. The duty is:
push the branch, open the PR with `Closes #N` and the unit doc as verification
record, post the `/review-change` receipt at the PR head, record
`Review: receipt current at <40-hex>[ · pr <url>]`, and run
`bunx -y @gtrabanco/agentic-workflow@$(awk -F'"' '/"version"/{print $4; exit}' "${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}/npm/node_modules/@gtrabanco/pi-agentic-workflow/package.json") relay check <unit>` to PASS before writing `State: Complete`.

```sh
bunx -y @gtrabanco/agentic-workflow@$(awk -F'"' '/"version"/{print $4; exit}' "${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}/npm/node_modules/@gtrabanco/pi-agentic-workflow/package.json") relay closeout <unit>   # the ladder: the receipt verdict + the → Next: block
```

The mode is read-only and offline — it reads the baton, never the forge — and its
block is the machine shape below:

```text
relay-closeout@1
# produced-by: `bunx -y @gtrabanco/agentic-workflow@$(awk -F'"' '/"version"/{print $4; exit}' "${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}/npm/node_modules/@gtrabanco/pi-agentic-workflow/package.json") relay closeout <unit>` (the same command the crate's own bin dispatches)
# input: the packet's status.md — `State:` and `Review:`
field | shape | what it orders
receipt | current | stale | not-current | absent | the receipt's state, read from the `Review:` line; `stale` names another head, `not-current` records no receipt, `absent` means the line is missing; a `Review:` field wrapped onto an indented continuation line normalizes before the read, so the wrapped form reads as the same receipt
precondition | a current review-change receipt at the PR head | none — the review receipt is missing or stale | none — the Review line records no PR url | what the merge gate rests on, stated before the gate is named
next | → Next: /review-change <NN-slug> | → Next: /audit-pr <PR-url> | the one closing block: the receipt's owner while the gate's precondition is unmet (receipt not current, or its line records no PR url), the merge gate only once it is
```

Rules the block encodes:

- A `Complete` baton **must** carry a current receipt or `relay check` refuses it
  (`status.md: a Complete verdict carries no current review receipt`). Silence is
  never current: a missing `Review:` line is a fault, not a default. A receipt
  whose line wrapped onto an indented continuation line is read as the same
  receipt (the wrapped form the templates emit) — never the trailing-space
  `not-current`.
- `/audit-pr` is never printed before its precondition exists. The `→ Next:` line
  carries `/review-change` alone while the receipt is missing, stale or
  unrecorded, and `/audit-pr <PR-url>` only when the receipt verifies current —
  the PR url comes from the same `Review:` line the leg recorded. A receipt that
  verifies current but records no url is not routable either: the block states
  `precondition: none — the Review line records no PR url` and still routes to
  `/review-change`.
- The ladder runs when the relay is `Complete`. Before that a leg still owes its
  phase, so the mode refuses rather than routing one.
- The receipt itself is `/review-change`'s to post at the PR head; this boundary
  reads the state it recorded, and never posts, edits or clears a receipt.

### The packet-write cycle — three layers over the same invariant

The Complete-transition packet gate (§Receipt boundary) is the write/edit
channel only. A shell call reaches the same packet document with nothing in
front of it, so the protection is a three-layer cycle over one invariant: **a
relay packet's documents cannot reach a state a legitimate writer would refuse,
whatever tool wrote it.**

| layer | where | what it does |
|---|---|---|
| L1 — the write/edit gate | every `write`/`edit` | a write that leaves `status.md` at `State: Complete` while `bunx -y @gtrabanco/agentic-workflow@$(awk -F'"' '/"version"/{print $4; exit}' "${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}/npm/node_modules/@gtrabanco/pi-agentic-workflow/package.json") relay check <unit>` reports a fault is refused with the existing fault wording and the repair command |
| L2 — the bash pre-filter | every bash `tool_call` | fires only on the published closed direct-write pattern set (`sed -i`, `>`, `>>`, `tee`, `truncate`, `cp`) aimed at a guarded packet document; the refusal is consent-gated and names `bunx -y @gtrabanco/agentic-workflow@$(awk -F'"' '/"version"/{print $4; exit}' "${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}/npm/node_modules/@gtrabanco/pi-agentic-workflow/package.json") relay check <slug>` and the repair |
| L3 — the settle audit | once per settle | hashes the guarded packet documents before vs after; a change with no legitimate writer's record is a finding with the derived undo/retry — never a block |

**The conduct rule (S5).** A guard keeps doing its job whenever it can; it
asks the user only when it can no longer continue and needs a decision. When it
must ask, it **writes the question down first** — where it will ask and what the
question is, with all context and the options — so an answer can arrive
**asynchronously without the work stopping**. The L2 refusal carries the written
question, its options (`allow` / `decline`) and the answer route
(`.agentic-workflow/relays/<slug>/decisions.md`); the L3 finding carries the
`undo` and `retry` evidence the owning writer must rebuild from.

**The exclusions stay the host's.** A device sink, a session file,
an embedded path and an out-of-project path never reach the L2 filter: the
relay-packet filter owns one invariant only — a packet document cannot reach the
state a legitimate writer would refuse regardless of the tool used. `rm -rf /`
and out-of-project writes remain the host permission layer's territory.

**The SystemOne judgment is a signal, never authority (S2).** Where the #444
decision substrate is configured for the `command-risk` consumer, its verdict
rides along as a recorded signal; when it is unavailable for any reason (absent,
unconfigured, timeout, out of credits) the execution proceeds (fail-open) with
the unavailability reason recorded — never a silent, never a fail-closed block.
The cycle is inert until an operator enables `decisions.consumers`.

**Growing the pattern set is an owner decision.** `RELAY_BASH_WRITE_PATTERNS` is
the closed vocabulary; a new direct-write class lands with its row in the owner
doc (`docs/workflow/CONFIG.md` § guard reference), never as a code-only edit
(S6).

## Model routing

The leg's tier comes from the catalog — one source — and resolves to a concrete
model reference through the fail-closed chain, so a leg dispatches on its own
tier's model instead of the conductor's:

```sh
bunx -y @gtrabanco/agentic-workflow@$(awk -F'"' '/"version"/{print $4; exit}' "${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}/npm/node_modules/@gtrabanco/pi-agentic-workflow/package.json") relay tiers <unit> --global <file> --project <file>   # one line per leg
```

The tiers are not declared on this page: they are the **catalog's**, read for the
unit's `implement` and `review` steps from the catalog (`bunx -y @gtrabanco/agentic-workflow@$(awk -F'"' '/"version"/{print $4; exit}' "${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}/npm/node_modules/@gtrabanco/pi-agentic-workflow/package.json") ceremony tier classify`) by the command above — the
same source `unit-lane` names. Each line carries the leg's tier, the resolved
`model`, its `thinking` and the `source:` route it resolved from; `--global` and
`--project` take the two `pi-agentic-workflow` config files the pi host resolves
itself, and a route that is absent, `inherit`-valued or malformed is a
`RELAY REFUSAL —` exit 2 naming the JSON path — the block never prints a model
the dispatch cannot use, and never falls back to the conductor's own. Beside
the tier lines both blocks print the resolved transport with its source
(`transport: <transport> (<source>)`, §Transport), so `relay tiers` and
`relay check` name both the leg's tier and the transport the dispatch
will use; `relay check`'s `dispatch:` line also names the leg `kind`
(§The reference reaches the call).

Mechanical phases are the cheap tier by decision; the coherence review and any
adversarial pass are the strong tier, and the review-authority rule (never weaker
than the author, with the stated inline degrade as its only escape) is
[`ORCHESTRATE.md`](ORCHESTRATE.md)'s — cited here, never re-worded.

### The reference reaches the call — remembered is not a mechanism

Copying that line into the dispatch by hand is what failed: on the 859 relay the
tiers resolved correctly and legs 1 and 3 still ran the conductor's model, one at
bootstrap and one after a lane restart that never re-ran `relay tiers`. So the
reference reaches the call **where the call is made**, and the lane owes the
copy only as a courtesy:

- **Our tool carries it.** `agentic_workflow_dispatch_relay` composes the leg's
  identity (name, metadata) and its dispatch reference from the packet's own
  baton cursor before any transport runs — the same crate owners `relay tiers`
  and `relay check` read (`legIdentityOf`, `pendingLegReference`), so the two
  surfaces cannot disagree. No second composition exists.
- **The pi host seam fills pi-relay's tool.** For a packet dispatched through
  pi-relay's `dispatch_relay` — the foreign route — `pi-agentic-workflow`
  registers a `tool_call` handler that runs before `dispatch_relay` executes,
  mutable input and all, and fills `model` — and `thinkingLevel`, omitted when
  the tier reads `thinking inherit` — from the packet's own baton cursor.
  Nothing is typed, and a leg dispatched without the reference still runs its
  tier's model.
- **The pending leg is the baton's.** `Phase: P<n>` is an execution leg,
  `Phase: done` is the coherence review, and `Complete`, `Needs help` or an
  unreadable cursor owes no leg: the packet's own position decides, so a restart
  needs no re-run of `tiers`.
- **The operator wins, per field.** A `model` the human named is never
  overwritten, and an omitted `thinkingLevel` still comes from the tier — one
  instruction moves one field. On both transports the dispatch tool forwards
  an explicit `model`/`thinkingLevel` and the per-command routes decide
  otherwise (D4).
- **A workflow packet with no reference is refused.** An absent route, an
  `inherit` model or a malformed reference blocks the dispatch with the JSON path
  and the repair: the alternative is the inheritance this section removes. The
  operator's own `model`/`thinkingLevel` stays the escape hatch, and pi-web's own
  human-consent gate is never touched — this seam fills two fields, nothing else.
- **A foreign Relay is untouched.** A packet outside the relay root, or one whose
  baton owes no leg, dispatches exactly as composed through pi-relay's
  `dispatch_relay`.

`relay check` prints the same reference at the restart moment that never re-runs
`tiers`, so the printed half exists too — it never moves the packet verdict, and
an unresolvable route shows there as `unresolved`:

```text
relay-dispatch@1
field | shape | what it orders
line | dispatch: leg <leg> · kind <kind> · tier <tier> · model <provider/modelId> · thinking <level|inherit> · source <route> | the reference for the leg the baton's cursor names, resolved from the catalog and the two files `--global`/`--project` carry; `kind` distinguishes `execute` from `coherence-review` legs, `thinking inherit` is the field the dispatch omits
unresolved | dispatch: unresolved — <reason> | the tier's route holds no reference to dispatch with; the packet verdict is unchanged, because a broken route is not a broken packet, and the host seam is what refuses that dispatch
model-discipline | + model-discipline: <one advisory line> | printed by `relay tiers` and `relay check` when both leg kinds resolve the same model reference, beside the resolved lines: advisory only — the verdict and exit never move, and the line names the floor (`ORCHESTRATE.md`) and the recorded-exception door (the same-model review stays behind the owner's recorded exception, never silent)
none | dispatch: none — no pending leg | every baton state that owes no leg: `Complete`, `Needs help`, an unreadable state, or no baton at all
transport | transport: <transport> (<source>) | the transport the pending leg dispatches on and the source that resolved it (issue #963); any degraded probe follows on a `transport-degraded: <reason>` line, and `transport: unresolved — <reason>` never moves the packet verdict
tool | agentic_workflow_dispatch_relay(packet: "<packet>", leg: "<leg>") | the one dispatch call a workflow packet uses — the router prints it on its `relay-next:` line, and pi-relay's `dispatch_relay` is never the tool for this relay root (D1, §Two dispatch routes)
```

### Two dispatch routes — this page wins for our packets

A Relay packet has two possible dispatch tools, and the difference is who owns
the packet:

| Packet | Tool | Who composes the leg |
|---|---|---|
| ours — one directory below `.agentic-workflow/relays/` | `agentic_workflow_dispatch_relay` (this lane's tool) | this crate: `legIdentityOf()` composes the name and metadata, the handover prompt is composed once, the transport resolves from `relay.transport` |
| foreign — anywhere else | pi-relay's `dispatch_relay` | pi-relay, untouched |

The two tool tokens never collide because the namespace prefix keeps them
distinct (the `agentic_workflow_*` convention), and each tool
refuses the other's packets. This page wins for our packets: `dispatch_relay`
only handles packets outside the workflow's relay root.

pi-relay's own `relay`/`relay-runner` skills and the `dispatch_relay` tool
description both instruct the opposite: *omit `model` and `thinkingLevel` to inherit
them unless the human instructed otherwise*. That wording is right for a
generic dispatcher and wrong for a leg — read literally it commands exactly the
inheritance this section forbids, and a lane reading both resolves toward
omitting. Here is the resolution, so no session has to arbitrate it again: **a
leg never dispatches on the dispatcher's own model**, and the "otherwise omit to
inherit" default is superseded for a workflow Relay packet by the seam above. A
leg that must run at the orchestrator's model says so — the operator passes
`model` explicitly; silence never means inherit.

## Post-PR

Unchanged, in this order: `/review-change` (isolated passes, receipt) → `/audit-pr`
(merge gate). Relay replaces the lane's inline pre-PR review only; the formal
review and the merge gate keep their close-out ordering and their receipt.

## Degradation

`relay: unavailable` is the **only** degradation this contract defines, and it
names the pi-web bridge's loss alone — not dead legs. The subagent transport
keeps legs alive with no pi-web any session can reach: `relay.transport`
resolves `auto` to `subagent` when no bridge answers (D6), and the leg still
runs, its session record naming the transport. Only an explicit
`relay.transport: pi-web` with no bridge refuses, and that refusal is named —
`relay.transport: pi-web is unavailable — PI WEB's session dispatch bridge is not
present in this session` — never a silent fallback. The lane keeps the per-phase
hand-off printed for the `relay: unavailable` case:

```
→ Next: /execute-phase <NN-slug> P<k> (tier: <tier>)
```

A packet in `bootstrap-needed` or `draft` is **not a degradation**: that state is
§Bootstrap step 3's question (or the decided seam executing by code, §The seam's
default), and the answer is the owner's. The per-phase hand-off above is a
response to `relay: unavailable` — never a fallback a conductor invents while
the relay is present and unapproved.

The router says why (`relay: unavailable — …`) and keeps the per-phase command
printed. Relay is an enhancement of the seam, never a hard dependency: nothing in
this repository requires a pi-web session, and every packet is inspected by a
read-only checker rather than by a dispatcher. The degraded per-phase hand-off
keeps the session for plan and implementation continuity; the review step still
runs on a model distinct from the implementer's, at the author's tier or stronger
(§Model routing, and [`ORCHESTRATE.md`](ORCHESTRATE.md)'s floor).
A leg's transport, and the
source that resolved it, are always on the receipt: the packet log gains one
line naming the transport used (AC2/D10), the dispatch output carries it as a
field, and `relay check`/`relay tiers` print `transport: <transport> (<source>)`
plus any `transport-degraded: <reason>` line a failed probe recorded.

Two readings answer "is Relay available here" without a packet: the router's
`relay:` line for this unit's session, and the doctor's `relay` row for the
environment. `bunx -y @gtrabanco/agentic-workflow@$(awk -F'"' '/"version"/{print $4; exit}' "${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}/npm/node_modules/@gtrabanco/pi-agentic-workflow/package.json") doctor --check relay` prints that row — the session marker,
the daemon endpoint PI WEB itself resolves, and the installed `@jmfederico/pi-relay`
with its two skills — and it reports the session-dispatch bridge as the host's own
question (`observable: false`) rather than as a probed fact. It never dispatches,
so reading it costs nothing and decides nothing about consent.

## Relationship to other units

| Unit | Relationship |
|---|---|
| the relay seam's decisions | closed structurally: this seam is the decided set; the ordered `/audit-pr` rule is untouched |
| the subagent layer | complementary: it puts atomic *work* on cheap free-context subagents inside a leg; a leg puts *phases* on fresh contexts across sessions |
| the spawned passes | a different layer: the `passes` table governs passes spawned inside a leg, the leg's own `model` governs the leg |
| the state-flow episodes | equivalence, not dependency: a leg with a maintained baton is a state-flow episode whose state is materialized on disk (inspectable in pi-web's Relays panel) |
| this unit | the relay leg contract itself |

## Checks

| What | Command | Outcome |
|---|---|---|
| packet valid, charter a pointer, baton a position | `bunx -y @gtrabanco/agentic-workflow@$(awk -F'"' '/"version"/{print $4; exit}' "${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}/npm/node_modules/@gtrabanco/pi-agentic-workflow/package.json") relay check <unit>` | exit 0, `verdict: PASS` |
| handover within the ceiling | `bunx -y @gtrabanco/agentic-workflow@$(awk -F'"' '/"version"/{print $4; exit}' "${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}/npm/node_modules/@gtrabanco/pi-agentic-workflow/package.json") relay budget <unit>` | exit 0, `measured` under `ceiling` |
| each leg's dispatch reference | `bunx -y @gtrabanco/agentic-workflow@$(awk -F'"' '/"version"/{print $4; exit}' "${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}/npm/node_modules/@gtrabanco/pi-agentic-workflow/package.json") relay tiers <unit> --global <file> --project <file>` | exit 0, one `tier`/`model`/`thinking`/`source` line per leg |
| the pending leg's reference, at the restart that never re-runs `tiers` | `bunx -y @gtrabanco/agentic-workflow@$(awk -F'"' '/"version"/{print $4; exit}' "${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}/npm/node_modules/@gtrabanco/pi-agentic-workflow/package.json") relay check <unit> --global <file> --project <file>` | exit 0, one `dispatch:` line and one `transport:` line (the `relay-dispatch@1` block), plus the `+ model-discipline:` advisory when both leg kinds resolve one model — the verdict never moves |
| the transport a leg dispatches on, and why | `bunx -y @gtrabanco/agentic-workflow@$(awk -F'"' '/"version"/{print $4; exit}' "${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}/npm/node_modules/@gtrabanco/pi-agentic-workflow/package.json") relay check <unit> --global <file> --project <file>` | exit 0, `transport: <transport> (<source>)` with any `transport-degraded:` lines |
| obligations closed before handoff | `bunx -y @gtrabanco/agentic-workflow@$(awk -F'"' '/"version"/{print $4; exit}' "${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}/npm/node_modules/@gtrabanco/pi-agentic-workflow/package.json") relay obligations <unit>` | exit 0, `open: 0` |
| the close-out ladder, and the receipt the merge gate rests on | `bunx -y @gtrabanco/agentic-workflow@$(awk -F'"' '/"version"/{print $4; exit}' "${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}/npm/node_modules/@gtrabanco/pi-agentic-workflow/package.json") relay closeout <unit>` | exit 0, one `→ Next:` line and its `precondition` |
| the handover ceiling is measured, not picked | `bunx -y @gtrabanco/agentic-workflow@$(awk -F'"' '/"version"/{print $4; exit}' "${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}/npm/node_modules/@gtrabanco/pi-agentic-workflow/package.json") relay budget <unit>` | `measured`/`ceilings` graded against the manifest's `relays.legHandoverEstimateMax` (calibrated from a measured handover corpus; `advisory: manifest-missing` graded against the seeded default when the manifest is absent) |
| the lane's context stays inside its budgets | `bunx -y @gtrabanco/agentic-workflow@$(awk -F'"' '/"version"/{print $4; exit}' "${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}/npm/node_modules/@gtrabanco/pi-agentic-workflow/package.json") skill-context` | exit 0 |

## Forbidden

- Never dispatch without the human's approval of the goal and boundaries.
- Never hand off inline while the packet is `bootstrap-needed` or `draft` under
  the `ask`/`inline` seam without the owner's answer: that state is §Bootstrap
  step 3, and only `relay: unavailable` degrades. Under the decided `relays`
  and `never` values the recorded answer executes by code — no question is
  printed and no session stops for one.
- Never restate the plan, a gate, an evidence row or an acceptance criterion in
  the packet — the unit doc is the only copy.
- Never dispatch a leg on the dispatcher's own model: the tier's reference is what
  the call carries, and silence never means inherit (§Model routing).
- Never dispatch a workflow packet through pi-relay's `dispatch_relay` — that
  tool handles packets outside this relay root (D1; §Two dispatch routes).
- Never chain legs past the bounded review (no open-ended Relay).
- Never treat the coherence verdict as the merge gate's receipt.
- Never run a second phase in the leg that already ran one.
- Never write a packet field pi-web does not read: the three anchors and
  `decisions.md` are the whole shape.
