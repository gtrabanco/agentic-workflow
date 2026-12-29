# Programmatic orchestration

Skills are text-first instructions. An external driver may run them headlessly
without turning every skill into a large JSON prompt: it asks for a small
machine result at the invocation boundary and combines it with facts compiled
from the repository documents.

> **Feature 61 P8 purge:** `review-spec` and `review-plan` are retired (absorbed
> into the lane). The transition table in the schema package no longer has rows
> for these skills; the `WorkflowIntent` union still lists them for backward
> compat but they are not callable from a unit-lane context. The pre-execution
> evidence contracts (`PreExecutionArtifactSnapshot`, `PreExecutionReviewReceipt`)
> remain as schema exports for the lane's review step to consume.

```
  selected docs + repository facts ──► WorkflowSnapshot v1
                                         │
  one skill turn ──► parseTurn ──► SkillOutcome v1 / Envelope v2
                                         │
                                         ▼
                              driver policy and next invocation
```

The driver owns sessions, file reads, Git/forge commands, retries, persistence,
and authorization. The package owns portable contracts and pure parsing:
[`@gtrabanco/agentic-workflow-schema`](../../packages/agentic-workflow-schema/).

## Contracts and ownership

| Result | Producer | What it contains | What it must not replace |
| --- | --- | --- | --- |
| Envelope v2 | `workflow-status` | Full read-only sensor state; stable legacy contract. | Driver state or authorization. |
| SkillOutcome v1 | A driven working skill | Outcome, next intent/targets, blockers, questions, discoveries, evidence references. | Repository facts inferred from prose. |
| WorkflowSnapshot v1 | Driver + package | Selected document facts, phase state, provenance, unknowns, contradictions. | Filesystem, Git, or forge access in the package. |

Envelope v2 remains the `workflow-status` contract. `detail` is required and
all sensor-specific extensions, including `design_candidates`, live under it.
The package validates new v2 results strictly; `parseEnvelope()` remains for
existing legacy consumers.

The envelope has a **deterministic producer**: the read-only sensor, invoked as
`bunx -y @gtrabanco/agentic-workflow@$(awk -F'"' '/"version"/{print $4; exit}' "${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}/npm/node_modules/@gtrabanco/pi-agentic-workflow/package.json") workflow-status [--json-only] [--last-envelope <json|path>] [--compact]`
(the symbolic form, launcher and pin are the
[runner contract](../../skills/runner-contract/references/RUNNER.md)'s);
it executes the published `SENSOR_CORE` sequence, self-validates the result, and
prints one Envelope v2 JSON document on stdout. `--compact` emits the same
envelope with repository history dropped (proved-merged units out of
`detail.features`, the findings' evidence memos fingerprinted) — the field set and
the decision fields are unchanged, so a poll loop can use it and a consumer can
switch modes per read (`skills/workflow-status/references/ENVELOPE_FIELDS.md`).
Declared
`unavailable-<source>-<cause>` degradations live in `detail`, while diagnostics go
to **stderr**: a `validateEnvelope` mismatch prints `envelope self-check failed: …`
and still exits 0, and an unexpected failure exits non-zero naming itself as
`workflow-status failed: …`. An invalid invocation is the deliberate fatal exit
(status 1 with a usage diagnostic). A driver consumes that JSON directly — the
`workflow-status` skill is the human/interpreter surface over the same script,
and neither assembles the envelope by hand.

Compliance for the canonical turn contract's boxes 1–5 is machine-checked: the
profile in `skills/orchestration-envelope/references/TURN_CONTRACT.md`
demonstrates them by pasting the verifier's one-line receipt beside the git/forge
evidence instead of reciting them.

## Drive one turn

Use the profile inventory and generated instruction instead of maintaining a
second prompt copy in every skill:

```ts
import {
  parseTurn,
  renderOutputInstruction,
  WORKFLOW_SKILL_PROFILES,
} from "@gtrabanco/agentic-workflow-schema";

async function runTurn(skill: string, prompt: string, session: Session) {
  const profile = WORKFLOW_SKILL_PROFILES.find((item) => item.skill === skill);
  if (profile === undefined) throw new Error(`Unsupported skill: ${skill}`);

  let text = await session.invoke(prompt, {
    systemAppend: renderOutputInstruction(skill),
  });
  let parsed = parseTurn({ skill, text, context: { unitId: session.unitId } });

  if (!parsed.ok) {
    text = await session.invoke("Emit only the machine result for the turn above.");
    parsed = parseTurn({ skill, text, context: { unitId: session.unitId } });
  }
  if (!parsed.ok) throw new DriverFailure(skill, parsed.errors);

  journal.append({ skill, source: parsed.source, diagnostics: parsed.diagnostics, outcome: parsed.outcome });
  return parsed;
}
```

The repair bound is exactly one re-invocation of the same session. A second
failure is a driver-level `FAILED`; do not retry indefinitely and never parse
arbitrary prose as a route. When a provider supports strict structured output,
use the selected JSON Schema on the small final-result or repair turn, not on a
working turn that still needs prose or tool use.

`parseTurn` accepts, in order: SkillOutcome v1, strict Envelope v2, named
legacy envelope repairs, then the one remaining fixed native verdict format,
`audit-pr`. No other prose fallback exists.

## Compile the snapshot before deciding

Compile the project facts from the exact documents and repository state already
read by the driver. The package does no I/O, making the output reproducible and
safe to cache by source revision.

```ts
import { compileWorkflowSnapshot } from "@gtrabanco/agentic-workflow-schema";

const result = compileWorkflowSnapshot({
  sourceRevision: repository.headSha,
  repository,
  documents: await readWorkflowDocuments(repository),
});
if (!result.ok) throw new DriverFailure("snapshot", result.errors);

const snapshot = result.snapshot;
if (snapshot.contradictions.length > 0) {
  await runTurn("resolve-repository-state", "Resolve the declared repository-state contradiction.", session);
}
```

`WorkflowSnapshot v1` exposes the active feature or fix, phase identifiers and
names, document provenance, explicit unknowns, and declared repository-state
contradictions. It does not invent a current phase if progress is ambiguous.
Read richer project-specific state only from the `workflow-status` Envelope v2
`detail` payload, with its own documented shape.

## Routing and safety floor

The driver may route on `outcome.status` and `outcome.next`, but it must retain
the skills' safeguards:

- `blocked`, `needs-input`, and `failed` stop normal advancement and surface
  canonical blockers or questions.
- A discovery outside the current unit is a proposal: it must not silently
  create an issue or expand the acceptance boundary.
- A `workflow-status` run-scoped blocker or `HALT` state stops the whole run.
- Never skip a review or audit gate; merge only after a fresh, current-head
  `MERGE_READY` result and the driver's explicit merge authorization.
- Treat `snapshot.unknowns` as missing evidence, not permission to guess.

The driver should persist each parsed outcome, its source/diagnostics, the
source revision, and the compiled snapshot append-only. On restart, recompute
the snapshot and poll `workflow-status`; the journal is a hypothesis, not
ground truth.

## Compatibility is a migration aid, not a policy engine

The package can repair only facts it can prove: missing `detail`, legacy root
`design_candidates`, a matching trusted unit id, a zero issue count, and the
reported native `audit-pr` blocker rows. It rejects a nonzero count without
issue identities and any unmatched or invented value. Keep the diagnostics in
the journal so an upgrade can quantify and then remove legacy emissions.

## Cost and performance

- Keep the static system prefix and selected skill stable to retain provider
  prompt-cache hits.
- Compile only the documents needed for the active decision and cache the
  snapshot by revision; invalidate it after a repository-changing turn.
- Pass structured outcomes and snapshots between contexts, not raw transcripts.
- Use the cheapest capable model for mechanical work, but keep planning,
  review, and audit at the project's required quality bar.

This protocol is portable across interactive agents, CLIs, API sessions, and
CI jobs. Agents without session resumption may perform the one repair in a
fresh invocation containing the prior turn, but must still keep the one-repair
bound and record that weaker recovery mode.

## pi-native conductor (`advance`)

Feature 62 ships `advance` as a native pi package command from
`@gtrabanco/pi-agentic-workflow`, replacing the retired `ship-roadmap` skill's
orchestration role (feature 61 P9, PR #251). The conductor is deterministic
code, not model-held procedure: sensor → decide → invoke, one iteration at a
time.

Each iteration runs the repo's sensor (`bunx -y @gtrabanco/agentic-workflow@$(awk -F'"' '/"version"/{print $4; exit}' "${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}/npm/node_modules/@gtrabanco/pi-agentic-workflow/package.json") workflow-status` via
`runnerBin`, the fixed `bun` runtime — unit 1011), validates the Envelope v2 JSON, maps it to a `WorkflowSnapshot`,
and feeds both to `decideWorkflowAction()`. On an `invoke` verdict the
conductor sends the printed continuation verbatim — `/skill:<verb> <args>` —
through the existing pi router; the `argv` of `next.continuation` is never
mutated. A display-only rendering may be printed. Unattended runs append
`--adversarial 2` for L/sensitive units and `--adversarial 3` for security/auth
units.

The deterministic urgency judge drives pause-vs-finish without a model call:
`fix-next` queues head-of-line without interrupting; `urgent` + clean boundary
(`interruptibility.dirty == false`) triggers `INTERRUPT_NOW` (in-flight unit
parked); `tasks_from_boundary <= 1` or ambiguous → `FINISH_FIRST` (fail-safe).

Between iterations a closeout gate checks `git status --porcelain` and branch
push status. Three consecutive partials on the same unit park it. Refusals are
the closed `CONTINUATION_REFUSALS` set; stop codes are the schema's closed
`stop-*` set; the iteration cap defaults to 12 (configurable).

The conductor never merges — when the envelope reports a merge-ready PR, the
loop stops with `stop-needs-input` naming `/audit-pr` and human merge. Terminal
banners are exactly `ADVANCE: COMPLETE`, `ADVANCE: BLOCKED` (with unblock map),
`ADVANCE: STOPPED`, or `ADVANCE: CONTINUE` — the default wiring advances one
stage per invocation (the invoked skill must settle before the next sensor run
can observe its effect); `--continue` runs the bounded full loop and
`--fullauto`/`--unattended` enable the unattended adversarial floor. This
replaces the `ship-roadmap` stage loop retired in feature 61 and fulfils issue
#233's pi-command route.
