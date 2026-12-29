## Pre-execution receipt sensing (step 6a)

> **Legacy (feature 61 P8b):** the spec/plan pre-execution receipt stages are
> retired — the sensor now senses the unit doc's single triage block
> (`stage: lane`, see `ENVELOPE_FIELDS.md`). This reference is retained for
> units that still carry those receipts; the live sensing is the `lane` stage.

Roadmap status says what exists; only a receipt bound to the current bytes says
whether the unit may be executed. Sense it like every other signal — read the file,
recompute the digest, never trust the prose sitting around the block.

### What is read

For every unit whose resolved status is `defined`, `planned` or `in-progress`:

1. The newest `## Pre-execution review receipt v1 — spec` and `… — plan` block in the
   unit's `progress.md` (no `progress.md`, or no block for that stage → `missing`).
2. The `snapshot` line — the `sha256:` digest the receipt binds — and each bound
   artifact's current bytes: re-derive the digest with the recipe owner's verify
   mode — `bunx -y @gtrabanco/agentic-workflow@$(awk -F'"' '/"version"/{print $4; exit}' "${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}/npm/node_modules/@gtrabanco/pi-agentic-workflow/package.json") pre-execution-snapshot verify --stage <spec|plan> --unit
   <id> [--parent <64-hex>]` (`pre-execution-review` owns the recipe; a feature plan
   check needs the Product digest it descended from, a fix check binds no parent).
   Read `structural.reasonCode` and `structural.changedPaths` out of the JSON — they
   name the dimension that stopped being true, which is what the sensor labels
   `stale`. A snapshot digest is a canonical
   SHA-256 over the snapshot object, so `git hash-object` is never a substitute: it
   stays correct only for the frozen acceptance artifact: `ACCEPTANCE.md` (legacy (pre-feature 61)) or the
   unit doc's `## Acceptance criteria` section (post-feature 61).
3. The verdict, the reviewed `unit`, the stage, and the author fields
   (`reviewer` and `authorId` — the receipt's `Reviewer:` / `Author:` lines — and
   `authorExclusion`).

### What proves a review ran (step 8)

One artifact later, the same discipline: step 8's `review_pending` keys on the
unit's **durable review mark** — the `REVIEW-RAN` row of its `review-findings.md`
ledger, whose shape and writer `pre-execution-review`'s `LEDGERS.md` owns — and
judges it by step 8's currency rule in `SENSOR_CORE.md`, never by a keying
invented here. A findings ledger with rows and no mark leaves the unit
review-pending: its rows prove findings were folded against
some state, which is a different fact from *this* state being reviewed, so the
sensor reports a missing gate, never a verdict that no review ever happened.

### One label per stage, and the command it recommends

| Label | Evidence | Recommended |
|---|---|---|
| `current` | stage PASS verdict **and** recomputed digest = bound digest | spec: `/plan-feature <slug>` · plan: `/execute-phase <NN>` |
| `missing` | no receipt block for the stage | `defined` → `/review-spec <slug>` · planned/in-progress → `/review-plan <NN>` |
| `stale` | bound digest differs, or a bound context row moved | re-run **that stage's** review — quote the emitted planning-gate re-run continuation (`next.continuation`, `rendering` for display), never author exact tokens |
| `wrong-stage` | the only PASS belongs to the other stage | the stage that is missing — never the stage that passed |
| `substitute` | prose verdict, legacy block, or internal attestation stands where a receipt should be | that stage's review, and report the substitute as a blocker detail |
| `self-approved` | the author of the artifact recorded the PASS | that stage's review in a clean context |
| `author-readiness` | an authoring readiness result sits where a verdict should be | that stage's review — readiness never licenses execution |
| `legacy` | `planned`/`in-progress` unit with no ledgers and no receipt (predates feature 28) | the adoption route below |
| `impossible-timeline` | `structural.fresh: false`, `structural.reasonCode: impossible-timeline` — digest and revision match by construction; a receipt's own recorded timeline is physically impossible (finish predating source revision's commit date beyond the published skew); a legacy receipt with no parsable Started/finished: line, or a source revision git cannot resolve, stays unflagged (fail-open) | that stage's review — the timeline is self-refuting, not a stale source |

A stale receipt re-runs the **review**, not the authoring skill: the artifacts may be
exactly right and simply need re-judging in a clean context. The command to re-run is
the **emitted** `next.continuation` (`rendering` for display) — quoted as-is, never
authored as fresh command prose. A missing verdict block, or a verdict outside the
stage's fixed set, is `missing` with the reason recorded — never a guess in the
recommended direction.

### Envelope projection

- A unit that is otherwise startable but lacks a current PASS for the stage it is
  about to enter becomes a `gate` blocker (`scope: unit`, detail names stage +
  label). `startable_now` keeps only units whose next command is genuinely runnable,
  so `next.recommended` never points a human at `execute-phase` on an unreviewed plan.
- `detail.pre_execution[]` gains one row per sensed unit: `{unit, stage, label,
  verdict, boundDigest, observedDigest, recommended, reason}` — `verdict`/`reason`
  are `null` when absent, `observedDigest` is always the digest computed **now**.
  `detail` is opaque to the envelope schema, so no field outside it changes.
- Nothing is inferred from the *absence* of a block: an unreadable artifact is
  `missing` with the failure in `reason`, never a carried-forward claim from the
  receipt itself.

### Legacy units

A `planned`/`in-progress` unit with no ledgers and no receipt predates the gate; it
reports as `legacy`, which is a different fact from `missing` ("never reviewed") and
routes the human differently. `pre-execution-review` owns the adoption rule —
construct the ledgers, never coerce old evidence, keep frozen acceptance and every
past commit byte-identical, and resume only on a current `PLAN-REVIEW-PASS`. This
sensor only reports the label and the command; it never edits a unit to make the
label disappear, and it files nothing.
