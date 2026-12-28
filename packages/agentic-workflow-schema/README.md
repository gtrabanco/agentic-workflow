# @gtrabanco/agentic-workflow-schema

> The reader-facing documentation — install guides, journey walkthroughs,
> reference and release notes — lives on the site: [agwo.party](https://agwo.party).
> This README stays development-facing: the package surface and how to work on it.

Zero-runtime-dependency machine contracts for
[agentic-workflow](https://github.com/gtrabanco/agentic-workflow). Version 3
keeps the established `workflow-status` envelope while giving headless drivers
a smaller result for working skills and deterministic state compiled from
documents.

That claim has an exact shape, and it is the shipped shape: `package.json`
declares no `dependencies`, and no module under `src/` carries a static built-in
specifier (`from "node:…"`) — so the same code loads in Node, Bun and a browser.
The package still takes the host's own SHA-256 when the host happens to offer
one, opportunistically and per call: see "Canonical form and vectors".

## Install

```sh
npm install @gtrabanco/agentic-workflow-schema
```

## Three contracts, distinct owners

| Contract | Owner | Use |
| --- | --- | --- |
| Envelope v2 | `workflow-status` | Full read-only sensor result and existing consumers. |
| SkillOutcome v1 | A driven skill turn | Small model-owned outcome, route, blockers, questions, discoveries, and evidence references. |
| WorkflowSnapshot v1 | The driver | Deterministic repository and document facts, with provenance, unknowns, and contradictions. |

All JSON Schemas are strict: undeclared keys are rejected. `detail` is required
on Envelope v2 (use `null` when empty); skill-specific extensions belong inside
it. The schemas are exported at `./envelope.schema.json`,
`./skill-outcome.schema.json`, and `./workflow-snapshot.schema.json`.

## Unified config contract (issue #427)

The unified config's machine surface lives here so the CLI and the extension
cannot disagree about a key, its type or its shipped default:

- `BASE_CONFIG_SECTIONS` — the cross-tool feature sections and their JSON
  Schema fragments: `logSession`, `memory`, `telemetry`, `guard`, `gitIdentity`,
  `advance`, `pathProtection`, `contentGuard`. `GUARD_MODES` (`allow`/`deny`/`ask`)
  and `GUARD_NAMES` are the one publisher of the guard disposition vocabulary
  (issue #626): `normalizeGuard` resolves `guard.default` plus each per-guard
  override, and a value the schema refuses falls back to the shipped `ask`.
- `CONFIG_EXTENSION_CONTRACT` (`config-extension@1`) — the descriptor a package
  ships to publish its own section and file. `validateConfigExtension` refuses
  a malformed descriptor or one that redefines a base section.
- `resolveConfigDocuments` — project over global, then shipped defaults for
  keys the operator left undefined, then strict validation. `pathProtection`
  merges tighter-only (globs union, requirements take the higher rank), and so
  does `contentGuard` (`mergeContentGuardOverrides`: the trusted roles
  intersect, the allow/deny login lists union).
- `parseJsonc` — dependency-free JSON5 (comments, trailing commas, identifier
  keys, single quotes and the ES5 escapes, hex and leading/trailing-dot numbers,
  `Infinity`/`NaN`, BOM) with a line and column on every error and a strict
  end-of-input check.
- `composeConfigSchema` — one object schema naming every section.

The committed [`config.schema.json`](./config.schema.json) is generated from
the same descriptors (`bun run generate:config-schema`; `--check` is the drift
gate). The human guide is `docs/workflow/CONFIG.md`; the operator CLI is
`@gtrabanco/agentic-workflow config`.

## Content guard contract (issue #470)

Third-party forge text — issue and PR titles, bodies and comments — is untrusted
by construction. This package owns the vocabularies a guard decision speaks and
the config section that gates the author policy; the enforcement lives in
`@gtrabanco/agentic-workflow`'s `src/content-guard.ts`, which is the only module
that returns third-party text.

- `src/content-guard.ts` — `CONTENT_GUARD_CONTRACT`, the decision reasons
  (`CONTENT_GUARD_REASONS`, registered in the repository's
  `normative-surfaces@1` inventory as a `schema-export:` surface), the ingestion
  kinds, GitHub's author-association enum and the hidden-content kinds. The
  source is the single home of each set: prose that repeats the values is a
  defect, the export is the machine.
- The `contentGuard` base section — `trustedRoles`, `allowLogins`,
  `denyLogins`, with the shipped strictest default and no bypass switch. There
  is deliberately no `enabled` key: an unconfigured project must run the
  strictest policy, never nothing.

## Content-bound review receipts (v1)

Two new versioned contracts prove exactly which diff a review evaluated:

- **CandidateSnapshot v1** — `baseCommit`, `candidateCommit`, `baseTree`,
  `candidateTree`, ordered `changedPaths` manifest, and `acceptanceFingerprint`.
  Strict validators reject undeclared fields, mixed hash algorithms, path
  injection, and unsupported statuses.
- **ReviewReceipt v1** — opaque `id`, `candidateSnapshotDigest`, closed `kind`
  vocabulary (10 values), `verdict`, structured `findings`, and
  `policyVersion`.

### Hashing and fingerprinting

```ts
import {
  digestCandidateSnapshot,
  digestReviewReceipt,
  computeAcceptanceFingerprint,
  canonicalizeCandidateSnapshot,
  canonicalizeReviewReceipt,
} from "@gtrabanco/agentic-workflow-schema";

const digest = await digestCandidateSnapshot(snapshot);
const fingerprint = await computeAcceptanceFingerprint([{ id: "AC-001", blobSha256: "..." }]);
```

### Freshness predicate

```ts
import { compareReceiptToCurrentSnapshot } from "@gtrabanco/agentic-workflow-schema";

const result = await compareReceiptToCurrentSnapshot(
  receipt, currentSnapshot, currentAcceptanceInputs, policyVersion
);
// { fresh: true } | { fresh: false, reasonCode: "stale-base-tree" | "stale-candidate-tree" | "stale-manifest" | "stale-acceptance-fingerprint" | "stale-review-policy" }
```

> ⚠️ **Schema validity ≠ review correctness.** A valid schema proves the
> structure was preserved, not that the review was accurate. Content binding
> is mandatory — never trust a receipt that is not content-bound to the current
> candidate snapshot and acceptance boundary.

## Parse a driven turn

Use the profile metadata to select the required result, append the generated
instruction only to a headless invocation, then parse the final reply.

```ts
import {
  parseTurn,
  renderOutputInstruction,
  WORKFLOW_SKILL_PROFILES,
} from "@gtrabanco/agentic-workflow-schema";

const skill = "audit-pr";
const profile = WORKFLOW_SKILL_PROFILES.find((entry) => entry.skill === skill);
if (profile === undefined) throw new Error(`Unknown workflow skill: ${skill}`);

const output = await invokeAgent({
  prompt: "Follow the installed skill for /audit-pr.",
  systemAppend: renderOutputInstruction(skill),
});

const result = parseTurn({ skill, text: output, context: { unitId: "12-machine-contract" } });
if (!result.ok) throw new Error(result.errors.join("; "));

// result.outcome is SkillOutcome v1; result.envelope is non-null only for v2.
route(result.outcome.next.intent, result.outcome.next.targets);
```

On a malformed result, re-invoke the *same session once* with `Emit only the
machine result for the turn above.` and parse again. A second failure is a
driver-level failure. Do not promote arbitrary prose to structured facts.

`workflow-status` keeps its native Envelope v2 result. Existing consumers may
continue to use `parseEnvelope(text)`; new consumers use
`parseEnvelopeV2Strict(text)` or the uniform `parseTurn({skill, text})`.

## Capability profiles

Every built-in profile in `WORKFLOW_SKILL_PROFILES` carries an optional,
immutable `capabilities` object: role, reasoning class, **maximum effects**,
context sources, and required evidence, all from the exported closed
vocabularies (`SKILL_ROLES`, `SKILL_EFFECTS`, `SKILL_REASONING`,
`SKILL_CONTEXT_SOURCES`, `SKILL_REQUIRED_EVIDENCE`).

Capability semantics:

- **Repository evidence is authoritative.** `effects`, `contextSources` and
  `requiredEvidence` document the reviewed maximum capabilities from the
  workflow's own documents (`docs/`); they never promise anything about a
  model or provider runtime.
- **Context is advisory.** `semantic-context` and `episodic-memory` describe
  context that *may* help; they never change what a skill may do.
- **Exports are immutable.** Vocabulary arrays and every profile are frozen at
  runtime (`Object.isFrozen`); widening a profile at runtime is unsupported.
  Any vocabulary or profile change is a reviewed package release.

`capabilities` is optional for source compatibility. A capability-aware
consumer must **fail closed** when it is absent — never infer a skill's role
or effects from its name.

## Compile deterministic state

The package never reads the filesystem, Git, or a forge. The caller supplies
the exact documents and repository facts it has already read, so snapshots are
reproducible and safe to cache by `sourceRevision`.

```ts
import { compileWorkflowSnapshot } from "@gtrabanco/agentic-workflow-schema";

const result = compileWorkflowSnapshot({
  sourceRevision: headSha,
  repository: { branch, headSha, dirty },
  documents: [
    { path: "docs/workflow/REPOSITORY_STATE.md", content: repositoryState },
    { path: "docs/ROADMAP.md", content: roadmap },
    { path: "docs/features/29-bounded-implementation-discovery/SPEC.md", content: spec },
    { path: "docs/features/29-bounded-implementation-discovery/decisions.md", content: decisions },
  ],
});
if (!result.ok) throw new Error(result.errors.join("; "));

const { snapshot } = result;
// snapshot.unit, snapshot.phase, snapshot.provenance,
// snapshot.unknowns, and snapshot.contradictions are deterministic.
```

The compiler deliberately reports an unknown current phase instead of guessing
from ambiguous progress prose. A declared `Status: contradicted` is retained in
`snapshot.contradictions`; route it to repository-state resolution rather than
overwriting it.

## Validate or use another language

The public contract validators are `validateEnvelopeV2Strict`,
`validateSkillOutcomeV1`, `validateWorkflowSnapshotV1`,
`validateCandidateSnapshotV1`, and `validateReviewReceiptV1`; the staged
verification contracts add exactly the two authoritative entries named above,
`validateVerificationPlanV1` and `validateVerificationReceiptAgainstPlan`. Import a
JSON Schema when a non-TypeScript consumer needs the same structural boundary:

```ts
import schema from "@gtrabanco/agentic-workflow-schema/skill-outcome.schema.json" with { type: "json" };
```

For Node versions without JSON import attributes, load the schema with
`createRequire`. The package supports Node 18 and later.

## Compatibility and versioning

`parseTurn` accepts strict v2 first, then only these named legacy repairs:

- a missing `detail` becomes `null`;
- legacy root `design_candidates` moves to `detail.design_candidates`;
- the known `audit-pr` form may map a numeric unit id from matching trusted
  driver context, zero issue count to `[]`, and a native gate row to a canonical
  blocker.

It refuses a nonzero issue count without identities, an unmatched unit id, and
unstructured prose. The compatibility diagnostics make every repair visible to
the driver.

### Additive guarantee — `next.continuation` (feature 59, 4.2.0)

Envelope v2's `next` gains an **optional** `continuation` object:
`{ argv, rendering?, preconditions, evidence?, convergence }`. `argv` is the
command of record; `rendering` is display-only and derivable from `argv` per
platform family; `preconditions` carry the emitter's at-emit evaluation;
`evidence` is a receiver-verifiable `{ artifact, digest }` token; `convergence`
names the envelope/state field the command advances.

**Envelopes without `next.continuation` stay valid** — the field is additive,
so every 4.1.x consumer keeps validating and reading the same documents, and no
release here is a major bump. Omission is the absence semantics: the field is
never `null` and never defaulted. The public surface is `emitContinuation`
(pure, fail-closed), `CONTINUATION_REFUSALS` (the closed four-code refusal
vocabulary), `deriveContinuationRendering`, `parseContinuationArgv`,
`validateContinuation`, `canonicalizeContinuation`,
`verifyContinuationEvidence`, and the frozen `CONTINUATION_CANONICAL_VECTORS`.
Nothing is persisted by any of them.

## Workflow transition decider

Export `decideWorkflowAction(input)` — a pure, deterministic function that
combines a `WorkflowSnapshot v1`, the last validated `SkillOutcome v1`, and a
caller-provided `WorkflowDecisionPolicy` to decide whether a headless driver
may invoke the next skill, must refresh with `workflow-status`, or must stop.

```ts
function decideWorkflowAction(input: WorkflowDecisionInput): WorkflowActionDecision
```

- **Safe elision:** when the snapshot is frozen and the last skill → next intent
  is proven by the frozen `WORKFLOW_TRANSITION_TABLE`, the driver invokes
  directly without calling `workflow-status`.
- **Mandatory fallback:** on missing evidence, stale revision, blocked status,
  contradictions, unauthorized effects, or any unrecognized transition, the
  function returns `sense` (call `workflow-status`) or `stop` (terminate).

**Mandatory sensor points:** initial run (no outcome), recovered run (stale
revision), snapshot state unknown or contradicted, unrecognized next intent,
and any transition not in the closed table.

See [SPEC](../../docs/features/24-workflow-transition-decider/SPEC.md) for the full
design, transition tables, and reason-code vocabulary.

Package major versions signal a breaking change to any published contract.
Additive contract fields are minor; parser, documentation, or implementation
fixes are patch releases. See
[programmatic orchestration](../../docs/workflow/ORCHESTRATION.md) for the
driver protocol.

## Evidence-Grounded Pre-Execution Review (feature 28)

Two versioned wire contracts that let a reviewer prove *which bytes* it judged,
before any code exists:

- `PreExecutionArtifactSnapshot v1`
  (`agentic-workflow/pre-execution-artifact-snapshot@1`) — the exact artifact set
  and authoritative contexts a review was allowed to rely on, at one source
  revision and one causal artifact revision.
- `PreExecutionReviewReceipt v1` (`agentic-workflow/pre-execution-review-receipt@1`)
  — one reviewer's verdict over one snapshot, with structured findings, opaque
  author identity, and an optional parent topology.

These are **pre-execution** contracts. They are distinct from
`CandidateSnapshotV1`/`ReviewReceiptV1` (which bind a built candidate) and from
`VerificationPlanV1`/`VerificationReceiptV1` (which bind command execution). No
contract in this family substitutes for another: a candidate or verification
receipt never validates as a pre-execution receipt, and no approval survives a
change in what was approved.

### Public entries

| Entry | Contract |
| --- | --- |
| `validatePreExecutionArtifactSnapshotV1(value)` | `{ ok, snapshot?, diagnostics, truncated }` |
| `validatePreExecutionReviewReceiptV1(value)` | `{ ok, receipt?, diagnostics, truncated }` |
| `validatePreExecutionReceiptAgainstSnapshot(receipt, snapshot, policyVersion)` | the only PASS authority |
| `buildPreExecutionArtifactSnapshot(input)` | stage-aware set builder over caller-supplied bytes |
| `selectSpecProduct(text)` | deterministic `spec-product-v1` projection |
| `canonicalizePreExecutionArtifactSnapshot(snapshot)` | canonical JSON string |
| `digestPreExecutionArtifactSnapshot(snapshot)` | lowercase SHA-256 hex |
| `canonicalizePreExecutionReviewReceipt(receipt)` / `digestPreExecutionReviewReceipt(receipt)` | same pair for receipts |
| `comparePreExecutionReceiptToSnapshot(receipt, reviewed, current, policyVersion)` | freshness decision |
| `isImpossibleReceiptTimeline({ finishedAt, sourceCommitDate, skewMs })` | pure predicate — returns true when a receipt's finish predates its source revision's commit date beyond the published skew; false when honest; null on unparsable input (fail-open) |
| `VERDICTS_BY_STAGE` | per-stage verdict map: spec, plan narrowings — the flat PRE_EXECUTION_VERDICTS keeps all values |

Every entry accepts `unknown`, never throws on hostile input, and answers the
closed, redacted diagnostic vocabulary `PRE_EXECUTION_DIAGNOSTIC_CODES` — codes
and field pointers only, never a submitted value.

### Contract identifiers

The two `contract` discriminators are exported as
`PRE_EXECUTION_SNAPSHOT_CONTRACT_ID` and
`PRE_EXECUTION_RECEIPT_CONTRACT_ID`; the SPEC-stage Product projection name is
`PRE_EXECUTION_SNAPSHOT_SELECTOR` (`spec-product-v1`). Compare them by string
equality — a snapshot or receipt whose `contract` is anything else is refused with
`invalid-value`, which is what keeps a candidate, verification, or future-version
document from being mistaken for one of these.

### Closed vocabularies

Every value below is exported as a frozen array; nothing outside them validates.
`PRE_EXECUTION_RUNTIME_RULES` publishes the same split the prose describes —
`{ snapshot: [...], receipt: [...] }`, each row `{ id, claim }` — so a driver can
display the guarantees the schema cannot state.

| Export | Values and meaning |
| --- | --- |
| `PRE_EXECUTION_STAGES` | `spec` · `plan` — The two review stages. Drives the required artifact set and the verdict matrix. |
| `PRE_EXECUTION_UNIT_KINDS` | `feature` · `fix` — `fix` has no Product half, so it has no SPEC-stage snapshot. |
| `PRE_EXECUTION_POLICY_VERSION` | `v1` — The review-policy version a receipt is bound to. A policy bump rotates the `stale-policy` axis, so a receipt reviewed under a different version no longer blesses a verdict. The one authority the snapshot CLI reads instead of a hardcoded literal. |
| `PRE_EXECUTION_ARTIFACT_KINDS` | `spec` · `acceptance` · `plan` · `tasks` · `testing` · `decisions` · `architecture-notes` · `planning-evidence` · `obligations` — Roles a bound document may play. |
| `PRE_EXECUTION_SELECTORS` | `whole-file` · `spec-product-v1` — How bound bytes were chosen out of a file. |
| `PRE_EXECUTION_CONTEXT_KINDS` | `roadmap-row` · `governing-issue` · `normalized-repository-state` · `architectural-invariants` · `dependency-unit` · `project-guide` — Authorities a reviewer was allowed to rely on. |
| `PRE_EXECUTION_CONTEXT_PRESENCE` | `present` · `absent` — `absent` is a recorded fact, never a skipped field. |
| `PRE_EXECUTION_VERDICTS` | `spec-review-pass` · `spec-review-fail` · `plan-review-pass` · `plan-review-fail` · `needs-design` — Each verdict names the stage it is legal on. |
| `PRE_EXECUTION_FINDING_SEVERITIES` | `info` · `low` · `medium` · `high` · `critical` — material = `medium` and above; `low` is a persisted report-note and `info` is immaterial, so neither blocks a PASS on its own merits. |
| `PRE_EXECUTION_FINDING_CLASSES` | `product` · `plan` · `source` · `environment` · `runtime` · `workflow` — Which contract layer the finding is about; `workflow` names the workflow's own scaffold, gate or carrier, and its finding routes upstream as `report-only` (issue #698). |
| `PRE_EXECUTION_FINDING_VERIFICATION` | `verified` · `unverified` — Only `verified` material findings can support a PASS. |
| `PRE_EXECUTION_FINDING_RESOLUTIONS` | `open` · `resolved` · `dismissed` — `dismissed` requires recorded counter-evidence. |
| `PRE_EXECUTION_REVIEW_ROLES` | `reviewer` · `critic` · `synthesizer` · `arbiter` — What this receipt is in the topology. |
| `PRE_EXECUTION_PARENT_ROLES` | `critic` · `synthesis` · `arbitration` — What a parent receipt was — there is no quorum over them. |
| `PRE_EXECUTION_AUTHOR_EXCLUSIONS` | `enforced` · `not-enforceable` — Whether the runtime can prove the reviewer did not author the artifact set. |
| `PRE_EXECUTION_MODEL_DIVERSITY` | `same-model` · `cross-model` · `not-applicable` — A truthful label, never a threshold. |
| `PRE_EXECUTION_FRESHNESS_CODES` | `invalid-stage` · `invalid-unit` · `stale-policy` · `impossible-timeline` · `stale-context` · `stale-source-revision` · `stale-parent` · `stale-artifact-revision` · `stale-artifact-content` · `missing-receipt-snapshot` — Ordered precedence: see Freshness. |
| `PRE_EXECUTION_RECEIPT_TIMELINE_SKEW_MS` | `300000` — The published clock-drift tolerance (±5 min) for the `impossible-timeline` check, so the git-backed sensor cannot drift from the contract. |
| `PRE_EXECUTION_DIAGNOSTIC_CODES` | `invalid-type` · `missing-field` · `unknown-field` · `invalid-value` · `limit-exceeded` · `duplicate-id` · `unknown-command` · `invalid-order` · `invalid-stage` · `invalid-exit-state` · `invalid-evidence` · `invalid-skip` · `invalid-fail-fast` · `digest-mismatch` · `verdict-mismatch` · `budget-exceeded` · `missing-artifact-kind` · `invalid-artifact-set` · `invalid-selector` · `invalid-author` · `invalid-context` · `invalid-topology` · `stale-snapshot` · `stale-policy` — Redacted: codes and pointers only, never a submitted value. |

### What the snapshot binds

`contract`, `stage` (`spec | plan`), `unitKind` (`feature | fix`), `unitId`,
`sourceRevision` (40- or 64-hex git object id), `artifactRevisionId` (the causal
revision — a deliberate rotation even when content reverts), `artifacts[]`,
`contexts[]`, and `parentSpecSnapshotDigest` (null iff `stage === "spec"`).

Each artifact row is `{ kind, path, selector, byteLength, digest }`:

- `kind` ∈ `PRE_EXECUTION_ARTIFACT_KINDS` (`spec`, `acceptance`, `plan`, `tasks`,
  `testing`, `decisions`, `architecture-notes`, `planning-evidence`,
  `obligations`).
- `path` is normalized repository-relative — absolute, drive-letter, backslash,
  `.`/`..` segments, trailing separators, and empty segments are refused.
- `selector` ∈ `whole-file | spec-product-v1`. The SPEC stage binds its SPEC row
  with `spec-product-v1` and nothing else; the Plan stage binds whole files.
- `byteLength`/`digest` describe the **selection**, not the file.

Required sets are stage-driven: SPEC = exactly the projected `spec` row;
Plan = `spec` + `acceptance`, plus whichever of `plan`, `tasks`, `testing`,
`decisions`, `architecture-notes`, `planning-evidence`, `obligations` exist for
that unit size. A `fix` unit has no Product half, so it has no SPEC-stage
snapshot — Plan review is its pre-execution gate.

Each context row is `{ kind, identifier, presence, digest }` with `kind` ∈
`roadmap-row | governing-issue | normalized-repository-state |
architectural-invariants | dependency-unit | project-guide`. `presence` is
`present | absent`; a present authority carries its 64-hex digest, an absent one
binds exactly `null`. Absence is a recorded fact, never a skipped field.

Rows are canonically ordered — artifacts by UTF-8 path bytes, contexts by kind
then identifier — and identities are unique within each list.

### Collection rules live in the runtime, not the schema

The published projections
([`pre-execution-artifact-snapshot.schema.json`](./pre-execution-artifact-snapshot.schema.json),
[`pre-execution-review-receipt.schema.json`](./pre-execution-review-receipt.schema.json))
are rendered from the same internal definition the runtime enforces, so they can
never contradict it. Draft 07 has no form for properties **of a collection**
(path-byte ordering, per-kind/per-path uniqueness, the stage↔selector matrix,
context identity uniqueness), so those five-plus rules —
`artifact-rows-ordered`, `artifact-kinds-unique`, `artifact-paths-unique`,
`context-rows-ordered`, `context-identities-unique`,
`spec-artifact-uses-product-selector`, `stage-selector-matrix` — are enforced by
this package only. Validate them here; do not trust a third-party draft-07
validator to refuse an unordered snapshot.

### Verdicts, findings, and the PASS authority

`verdict` ∈ `spec-review-pass | spec-review-fail | plan-review-pass |
plan-review-fail | needs-design`, and the verdict must match the snapshot stage.
A finding is `{ id, severity, class, claim, evidenceRefs, verification,
resolution, resolutionEvidence, reproducer? }` with `severity` ∈ `info | low | medium | high
| critical`, `class` ∈ `product | plan | source | environment | runtime |
workflow`,
`verification` ∈ `verified | unverified`, and `resolution` ∈ `open | resolved |
dismissed`. Every finding carries at least one evidence reference, and a
dismissal requires recorded counter-evidence.

`validatePreExecutionReceiptAgainstSnapshot` is the only entry that can bless a
PASS. It refuses a PASS while any material finding is open or unverified
(material = `medium` and above; `low`/`info` report-notes never block on their
own merits), while the receipt
binds a different snapshot, while the policy version differs, when the claimed
author exclusion is violated under `enforced`, or when the reviewer's own
identity authored the artifact set (`invalid-author`). Parent receipts model a
bounded critic/synthesis/arbitration topology (`role` ∈ `critic | synthesis |
arbitration`, unique `receiptDigest`) — there is **no quorum**: votes never erase
an unresolved material finding, and `modelDiversity` is a truthful label
(`same-model | cross-model | not-applicable`), never a threshold.

### Freshness

`comparePreExecutionReceiptToSnapshot` answers `{ fresh: true }` or
`{ fresh: false, reasonCode }` from the closed `PRE_EXECUTION_FRESHNESS_CODES`,
in this fixed precedence: `stale-policy` → [`impossible-timeline` — the
receipt's own recorded finish/commit timeline is judgeable only by a git-backed
caller; the pure comparator leaves it un-evaluated (fail-open)] →
`stale-context` → `stale-source-revision` → `stale-parent` →
`stale-artifact-content` → `stale-artifact-revision` →
`missing-receipt-snapshot`, with `invalid-stage` and `invalid-unit` refused
before any comparison. Because a revert that rotates `artifactRevisionId`
still changes the snapshot digest, an old PASS cannot be resurrected by editing
a document back to its previous bytes.

### Published limits

`PRE_EXECUTION_LIMITS` (all exact ceilings, one diagnostic sink shared with the
other families):

```
artifacts 32 · contexts 16 · findings 64 · evidencePerFinding 8
parentReceipts 8 · receiptDiagnostics 8 · diagnostics 50
unitIdChars 128 · revisionIdChars 128 · idChars 128 · identifierChars 160
pathChars 1024 · claimChars 2048 · reproducerChars 1024 · evidenceChars 1024
resolutionEvidenceChars 2048 · policyChars 64 · diagnosticChars 512
artifactBytes 4194304 · snapshotBytes 32768 · receiptBytes 65536
```

### Canonical form and vectors

Canonicalization sorts object keys, preserves declared array order, emits UTF-8
with no whitespace, and refuses leaves outside the JSON data model. Digests are
lowercase SHA-256 over those canonical bytes. Four payloads are published in
`PRE_EXECUTION_CANONICAL_VECTORS` (both stages × both contracts); the suite
reproduces every digest from its fixture independently through `node:crypto`, so
a serializer change breaks a test instead of silently moving a consumer's lineage.

The synchronous digest (`sha256HexSync`, used by the artifact builder) answers
from the host's native SHA-256 wherever the host exposes one through
`globalThis.process?.getBuiltinModule?.("crypto")` — Node v22.3.0 and v20.16.0
and later, and Bun; browsers expose no such binding — and from this package's
pure-JS FIPS 180-4 core everywhere else. The binding is looked up on every call
and never cached, so a bundle that moves between hosts cannot strand a stale
verdict, and a digest never throws because a host builtin did. Both paths return
one identical lowercase 64-hex digest for identical bytes; the three-path case in
`test/pre-execution-canonical.test.mjs` pins native, pure JS and async WebCrypto
against each other, and `npm run probe:sha256-paths` prints the digests and the
per-path cost of each on your host (check-only: it writes nothing).

```bash
npm run gate:pre-execution   # tests + schema drift + package checks + pack
```

### Consumer example

```ts
import {
  buildPreExecutionArtifactSnapshot,
  comparePreExecutionReceiptToSnapshot,
  digestPreExecutionArtifactSnapshot,
  selectSpecProduct,
  validatePreExecutionReceiptAgainstSnapshot,
} from "@gtrabanco/agentic-workflow-schema";

const POLICY_VERSION = "2026-08-30";

// The caller reads the documents: this package never touches Git or the filesystem.
const spec = [
  "# Toy feature", "", "## Objective", "", "Ship one usable slice.", "",
  "## Why", "", "The customer needs it.", "",
  "## User outcome", "", "Users can do X.", "",
  "## Acceptance criteria", "", "- [x] S1 done.", "",
  "## Impact", "", "`selectSpecProduct` and the snapshot builder read it.", "",
  "## Non-goals", "", "- Not S2.", "",
  "## Future cost", "", "None known.", "",
  "## Applicable tests", "", "- Unit tests.", "",
  "## Known pre-existing issues", "", "None.", "",
  "## Tasks", "", "- [x] Implement S1.", "",
  "## Evidence", "", "No external evidence.", "",
  "## Progress log", "", "- P1 done.", "",
  "## Next", "", "Ship it.", "",
  "## References", "", "[Link](https://example.com)", "",
].join("\n");

/** 1. Freeze the exact bytes a reviewer may rely on, at one causal revision. */
async function freeze(artifactRevisionId: string) {
  const built = buildPreExecutionArtifactSnapshot({
    stage: "spec",
    unitKind: "feature",
    unitId: "toy",
    sourceRevision: "8ab22ea6c1d2e3f4a5b6c7d8e9f0a1b2c3d4e5f6",
    artifactRevisionId,
    files: [{ kind: "spec", path: "docs/features/toy/SPEC.md", content: spec }],
    contexts: [{ kind: "governing-issue", identifier: "#146", content: "the issue body" }],
  });
  const snapshot = built.ok ? built.snapshot : undefined;
  if (!snapshot) throw new Error(JSON.stringify(built.diagnostics));
  return snapshot;
}

const snapshot = await freeze("rev-0001");

// 2. A reviewer records a verdict bound to that digest, never to the mutable file.
const receipt = {
  contract: "agentic-workflow/pre-execution-review-receipt@1",
  id: "review-0001",
  stage: snapshot.stage,
  snapshotDigest: digestPreExecutionArtifactSnapshot(snapshot),
  verdict: "spec-review-pass",
  findings: [],
  reviewer: "reviewer-7",
  sessionId: "session-7",
  reviewerRole: "reviewer",
  authorId: "author-3",
  authorExclusion: "enforced",
  contextClean: true,
  modelDiversity: "cross-model",
  policyVersion: POLICY_VERSION,
  startedAt: "2026-08-30T00:00:00Z",
  finishedAt: "2026-08-30T00:04:00Z",
  parentReceipts: [],
  diagnostics: [],
};

// 3. Only this entry can bless a PASS; it answers with codes, never submitted values.
const blessed = validatePreExecutionReceiptAgainstSnapshot(receipt, snapshot, POLICY_VERSION);
if (!blessed.ok) throw new Error(JSON.stringify(blessed.diagnostics));

// 4. Before executing, freeze again: unchanged authority stays fresh.
const fresh = comparePreExecutionReceiptToSnapshot(
  receipt, snapshot, await freeze("rev-0001"), POLICY_VERSION,
);
if (fresh.fresh !== true) throw new Error(JSON.stringify(fresh));

// 5. Edit, revert, and rotate the revision anyway and the PASS is void: a stale
//    approval can never be resurrected by restoring the previous bytes.
const stale = comparePreExecutionReceiptToSnapshot(
  receipt, snapshot, await freeze("rev-0002"), POLICY_VERSION,
);
if (stale.fresh === true || stale.reasonCode !== "stale-artifact-revision") {
  throw new Error(JSON.stringify(stale));
}

// 6. The projection is why a plan-side write cannot erase Product lineage: the
//    selector never saw anything outside the named Product headings.
const projection = selectSpecProduct(`${spec}\n## Engineering half\n\n### Phases\n\n- P1\n`);
if (projection.ok !== true) throw new Error(JSON.stringify(projection.errors));
if (projection.content.includes("Engineering half")) throw new Error("the projection leaked");

console.log("review bound", projection.byteLength, receipt.snapshotDigest.slice(0, 12), fresh, stale);
```

## Staged Verification Contracts (feature 26)

Two versioned wire contracts for staged verification:

- `VerificationPlan v1` (`agentic-workflow/verification-plan@1`) — an ordered,
  non-empty command list where each command carries a stable `id`,
  `stage: fast | full` (the closed `VERIFICATION_STAGES` vocabulary), an
  `executable` and ordered `args` (never a shell
  string), a working-directory policy (`candidate-root` or `relative-path` with
  validated relative path), a positive `timeoutMs`, `stopOnFailure`, and a
  cost class (`VERIFICATION_COST_CLASSES`). The validated relative path is an **opaque** string: resolve it
  under the candidate root exactly as submitted, and never percent-decode it
  before resolution — decoding can turn a path the validator rejected into one
  that escapes the root.

- `VerificationReceipt v1` (`agentic-workflow/verification-receipt@1`) — a receipt that
  binds to the plan digest, candidate-snapshot digest, and acceptance
  fingerprint, carrying per-command results with status (`passed | failed |
  timed-out | skipped | infrastructure-error`), exit-code/signal per the D4
  matrix, bounded evidence references, and an explicit skip reason. The
  overall verdict (`pass | fail | incomplete`) is derived from the receipt
  content.

**Validation authority.** Exactly two public authoritative entries decide runtime
validity: `validateVerificationPlanV1(value)` for a plan, and
`await validateVerificationReceiptAgainstPlan(receipt, plan)` for a receipt, which
performs the structural check and every plan-bound rule in one call. No standalone
receipt validator is exported — a receipt is only meaningful against the plan it
binds to. Both accept unknown input and both return a **normalized** own-property
DTO on success rather than the object you handed them, so digests and downstream
semantics never depend on inherited, duplicated or undeclared properties.

**Failure diagnostics.** A rejection is `{ ok: false, diagnostics, truncated }`.
`diagnostics` holds at most 50 frozen `{ code, path }` rows in document order and
`truncated` says whether that ceiling dropped any. A row is never a message: no
prose and no submitted value is ever returned. `code` comes from the closed
`VERIFICATION_DIAGNOSTIC_CODES` vocabulary and `path` is an RFC 6901 JSON Pointer
built only from declared property names and array indices — `/commands/3/id`,
`/results/1/commandId`, or `""` for the payload as a whole. An undeclared key is
reported as `unknown-field` on its **container**, because the key name is itself
submitted data. Recover from diagnostics using only each stable `code` and `path`,
without copying submitted values into logs, errors, or telemetry.

| Diagnostic code | What it answers for | Caller recovery |
| --- | --- | --- |
| `invalid-type` | a field holds a value of the wrong JSON type | Supply the declared JSON type at `path`. |
| `missing-field` | a declared field is absent | Add the required field at `path`. |
| `unknown-field` | the object carries an undeclared property | Remove undeclared keys from the container at `path`. |
| `invalid-value` | a value breaks its own rule (vocabulary, pattern, NUL) | Replace it with an allowed vocabulary member or format-valid, NUL-free value. |
| `limit-exceeded` | a cardinality or length ceiling is crossed | Reduce the indicated collection or string to `VERIFICATION_LIMITS`. |
| `duplicate-id` | the same command id appears twice | Assign unique command ids, then update their result references. |
| `unknown-command` | a result or skip reason names no declared command | Reference an id declared by the bound plan. |
| `invalid-order` | results do not follow the plan's declared order | Reorder result rows to match plan order. |
| `invalid-stage` | a receipt carries a row outside its requested stage | Remove out-of-stage rows or request the stage that includes them. |
| `invalid-exit-state` | exit code and signal break the D4 matrix | Align `exitCode` and `signal` with the row's status matrix. |
| `invalid-evidence` | an evidence reference is malformed (D5 content rules) | Provide a bounded `ref`, non-negative byte count, and lowercase SHA-256. |
| `invalid-skip` | a skip reason is not justified by a failed predecessor | Use `null` when unattributed, or name an earlier actual non-pass trigger. |
| `invalid-fail-fast` | `stopOnFailure` sequencing is broken | Mark rows after the trigger skipped and attribute them to that trigger. |
| `digest-mismatch` | the receipt's `planDigest` is not the bound plan's | Recompute it from the validated, normalized bound plan. |
| `verdict-mismatch` | the stored verdict differs from the derived one | Store the result of `deriveVerificationVerdict`. |
| `budget-exceeded` | a stage's declared timeouts exceed its aggregate budget | Reduce command timeouts until the stage sum is within `VERIFICATION_LIMITS`. |

**JSON Schema status.** `verification-plan.schema.json` and
`verification-receipt.schema.json` are generated, **non-authoritative structural
projections** of the package's canonical contract definition. They exist for editors
and transport checks; a Draft-07 match is not contract validity, and semantic rules
(`unique-command-ids`, both aggregate stage budgets, both canonical byte budgets) are
enforced only by the two runtime entries above — each projection discloses them in
its `$comment`. The projections are generated rather than hand-edited. In a source
checkout, maintainers change the canonical definition; the only writer is
`node scripts/generate-verification-schemas.ts`, and the source-only drift check
rebuilds before comparing bytes.

**Source-checkout-only commands.** The published tarball intentionally omits the
repository's `scripts/`, `test/`, source, and TypeScript configuration. These
manifest commands are maintainer checks for a source checkout, not commands an
installed-package consumer can run:

| Source-checkout-only command | Purpose |
| --- | --- |
| `npm run check:verification-schemas` | rebuild and byte-check generated projections |
| `npm run check:verification-package` | inspect the package tarball contract |
| `npm run bench:verification -- --commands 128` | run the AC10 warm-process benchmark |
| `npm run test:verification-docs` | run the executable documentation suite |
| `npm run gate:verification` | compose all verification release checks |

**Two-stage model:** requesting `fast` executes only fast commands; requesting
`full` executes every fast and full command. The freshness predicate returns
one of the stable `VERIFICATION_FRESHNESS_CODES` reason codes (`stale-plan | stale-candidate-snapshot |
stale-acceptance-fingerprint | incomplete-missing-results |
incomplete-unjustified-skip | incomplete-stage-coverage`) or `{ fresh: true }`.

**Delivery-gate rule:** a delivery verification gate is satisfied ONLY by a
receipt that is fresh, requests `full`, and has verdict `pass`.

**No-execution boundary:** the package validates, canonicalizes, digests,
derives, and compares — it does not execute commands. The caller owns execution.

### Public verification API inventory

The complete runtime surface for these contracts is:

| Runtime group | Exports |
| --- | --- |
| Contract and vocabulary values | `VERIFICATION_PLAN_CONTRACT_ID`, `VERIFICATION_RECEIPT_CONTRACT_ID`, `VERIFICATION_STAGES`, `VERIFICATION_COST_CLASSES`, `VERIFICATION_COMMAND_STATUSES`, `VERIFICATION_VERDICTS`, `VERIFICATION_DIAGNOSTIC_CODES`, `VERIFICATION_FRESHNESS_CODES`, `VERIFICATION_LIMITS`, `VERIFICATION_CANONICAL_VECTORS` |
| Validation and semantics | `validateVerificationPlanV1`, `validateVerificationReceiptAgainstPlan`, `deriveVerificationVerdict`, `compareVerificationReceiptToCurrent` |
| Canonicalization and digests | `canonicalizeVerificationPlan`, `canonicalizeVerificationReceipt`, `digestVerificationPlan`, `digestVerificationReceipt` |

TypeScript also publishes these type-only names:

| Type group | Exports |
| --- | --- |
| Plan | `VerificationStage`, `VerificationCostClass`, `WorkingDirectoryPolicy`, `VerificationCommandV1`, `VerificationPlanV1`, `VerificationPlanValidationResult` |
| Receipt | `VerificationCommandStatus`, `VerificationVerdict`, `VerificationStageRequest`, `EvidenceReferenceV1`, `VerificationResultV1`, `VerificationReceiptV1`, `VerificationReceiptValidationResult` |
| Diagnostics and freshness | `VerificationDiagnosticCode`, `VerificationDiagnosticV1`, `VerificationFreshnessReasonCode`, `VerificationFreshnessResult` |

### Usability limits

Every v1 ceiling is published once, as the frozen `VERIFICATION_LIMITS` object, and
is enforced by the two authoritative entries: an over-limit plan or receipt is
rejected, never silently truncated.

| Limit | Value | Applies to |
| --- | --- | --- |
| `commands` | 128 | commands declared in one plan |
| `results` | 128 | result rows in one receipt |
| `argsPerCommand` | 64 | arguments in one command |
| `idChars` | 128 | a command `id` or result `commandId` |
| `pathChars` | 1024 | `executable` and `workingDirectory` |
| `argChars` | 4096 | a single argument string |
| `skipReasonChars` | 1024 | a `skipReason` |
| `evidenceRefChars` | 1024 | an evidence `ref` |
| `planBytes` | 262144 | canonical plan size (256 KiB) |
| `receiptBytes` | 524288 | canonical receipt size (512 KiB) |
| `fastCommandTimeoutMs` | 600000 | one fast command's timeout (10 min) |
| `fastStageTimeoutMs` | 900000 | every fast command's timeouts summed (15 min) |
| `fullCommandTimeoutMs` | 3600000 | one full command's timeout (60 min) |
| `fullStageTimeoutMs` | 7200000 | every full command's timeouts summed (2 h, i.e. 120 min) |
| `diagnostics` | 50 | rows in one failure result |

The canonical byte budget is measured before a payload is examined, so an oversized
document is refused by the budget alone. The time ceilings are deliberately
asymmetric: one maximum-length fast command leaves 5 minutes for the rest of the
fast stage. `npm run bench:verification -- --commands 128` is a
source-checkout-only maintainer command: run it from a source checkout, never
from the installed tarball, and it proves the declared performance bound — a warm
128-command plan+receipt validate → canonicalize → digest cycle at p95 ≤ 100 ms —
and exits non-zero when it is not met. Cross-implementation
interoperability is pinned by `VERIFICATION_CANONICAL_VECTORS`, the frozen
`{ contract, digest, description }` fixtures whose digests any correct
canonicalizer must reproduce — the package's own digest tests consume exactly
these payloads.

### Consumer example

```ts
import {
  compareVerificationReceiptToCurrent,
  deriveVerificationVerdict,
  digestVerificationPlan,
  validateVerificationPlanV1,
  validateVerificationReceiptAgainstPlan,
  VERIFICATION_PLAN_CONTRACT_ID,
  VERIFICATION_RECEIPT_CONTRACT_ID,
} from "@gtrabanco/agentic-workflow-schema";

const candidateDigest = "3f2a9c1e5b7d4f8a0c2e5b7d9f1a3c5e7b9d1f3a5c7e9b1d3f5a7c9e1b3d5f7a";
const acceptanceDigest = "9c4e7b1d3f5a8c2e4b6d0f2a4c6e8b0d2f4a6c8e0b2d4f6a8c0e2b4d6f8a0c24";

// 1. Declare the plan: a fast lint that stops the stage, then a full test run.
const plan = {
  contract: VERIFICATION_PLAN_CONTRACT_ID,
  commands: [
    { id: "lint", stage: "fast" as const, executable: "npm", args: ["run", "lint"],
      workingDirectoryPolicy: "candidate-root" as const, workingDirectory: null,
      timeoutMs: 30_000, stopOnFailure: true, costClass: "cheap" as const },
    { id: "test", stage: "full" as const, executable: "npm", args: ["test"],
      workingDirectoryPolicy: "candidate-root" as const, workingDirectory: null,
      timeoutMs: 120_000, stopOnFailure: false, costClass: "moderate" as const },
  ],
} as const;

const pv = validateVerificationPlanV1(plan);
if (!pv.ok) throw new Error(`plan rejected: ${JSON.stringify(pv.diagnostics)}`);

// 2. Bind the receipt to one candidate and one acceptance manifest. In a real
//    gate `candidateDigest` comes from `digestCandidateSnapshot(snapshot)` and
//    `acceptanceDigest` comes from `computeAcceptanceFingerprint(rows)`, which
//    hashes the ordered `{ id, blobSha256 }` acceptance rows — not the raw
//    `ACCEPTANCE.md` blob itself.
const planDigest = await digestVerificationPlan(pv.plan);
const receipt = {
  contract: VERIFICATION_RECEIPT_CONTRACT_ID,
  planDigest,
  candidateSnapshotDigest: candidateDigest,
  acceptanceFingerprint: acceptanceDigest,
  stageRequested: "full" as const,
  results: [
    { commandId: "lint", status: "passed" as const, exitCode: 0, signal: null,
      startedAt: "2026-08-27T09:00:00Z", endedAt: "2026-08-27T09:00:12Z",
      stdout: null, stderr: null, skipReason: null },
    { commandId: "test", status: "passed" as const, exitCode: 0, signal: null,
      startedAt: "2026-08-27T09:00:12Z", endedAt: "2026-08-27T09:02:00Z",
      stdout: { ref: "evidence/test/stdout.log", bytes: 18213,
        sha256: "6b1f4d8a2c5e7b0d3f6a9c2e5b8d1f4a7c0e3b6d9f2a5c8e1b4d7f0a3c6e9b2d" },
      stderr: null, skipReason: null },
  ],
  verdict: "pass" as const,
} as const;

// 3. One call proves receipt structure and plan binding.
const rv = await validateVerificationReceiptAgainstPlan(receipt, plan);
if (!rv.ok) throw new Error(`receipt rejected: ${JSON.stringify(rv.diagnostics)}`);

// 4. A row that ran longer than its command's declared timeout is incoherent.
for (const result of rv.receipt.results) {
  const declared = pv.plan.commands.find((command) => command.id === result.commandId);
  if (declared === undefined || Date.parse(result.endedAt) - Date.parse(result.startedAt) > declared.timeoutMs) {
    throw new Error(`${result.commandId} outran the timeout its command declared`);
  }
}

// 5. The verdict is derived from content; the payload's copy is never trusted.
const derived = deriveVerificationVerdict(rv.receipt, pv.plan); // => "pass"

// 6. Freshness compares the digests the receipt was bound to with the current ones.
const freshness = await compareVerificationReceiptToCurrent(
  rv.receipt, pv.plan, candidateDigest, acceptanceDigest,
);

// 7. The delivery gate needs all three conditions at once.
if (freshness.fresh === true && rv.receipt.stageRequested === "full" && derived === "pass") {
  console.log("Delivery verified");
}
```

### Consumer boundary

An AWL dialect, runner or adapter that emits plans and executes them is **not part
of this package**, and no issue tracks it: this schema owns the contracts, the
canonical forms and the digests only. It becomes independent future work once AWL
consumes the released package.

## The workflow-projection contract (issue #406)

The pi bundle is a *projection* of the standalone skills: the same source, minus
the prose a deterministic command already enforces, plus the results a command
would have been asked to compute. This package owns that contract's types and
vocabularies so the four consumers — the bundle stripper, the in-process guards,
the seam-hooks dispatcher and the prereq injection — consume one grammar instead
of each renegotiating it. It is types and validation only: no transform, no hook,
no projection runs here.

### Projection manifest

`projection-manifest@1` is a rule list. A rule names an operation, the repo-relative
source it reads, a selector, the command that enforces the removed prose, and a
digest of the exact bytes it removes. The selector is the JSON object form of the
shipped section locator's selector (`packages/agentic-workflow/src/doc/section-locator.ts`,
issue #407), so a rule is handed to the locator as data: `heading`, `path`
(depth-aware), `headingRegex`, or `line` (a whole line, exact or regex, optionally
scoped with `within` — the line-in-scope form). A `remove` rule may carry an
`except` keep-list of child heading paths.

```text
projection-manifest@1
field | presence | shape | meaning
contract | required | const:agentic-workflow/projection-manifest | the contract identity this rule list carries
version | required | 1 | the manifest grammar version
rules | required | array, possibly empty | the declared projections; an empty list is the legal no-op
id | required | kebab-case, unique in the manifest | the rule's stable identity
op | required | one projection operation | what the projection does with the matched bytes
source | required | repo-relative path | the standalone document the rule reads
selector | required | exactly one locator form | which section or line range the rule matches
except | remove only | non-empty array of heading paths | child sections kept when their parent is removed
enforcingCommand | required | non-empty command | the command a pointer names, and the command a prereq pre-runs
contentHash | required | sha256 over the removed UTF-8 bytes | binds the rule to the bytes it projected
```

Structural validity is `validateProjectionManifestV1` and the shipped
`projection-manifest.schema.json`. Two questions are deliberately not schema
questions: a selector resolving to zero or to several sections is the locator's
runtime answer (callers choose the policy), and a digest matching the bytes is the
stripper's check.

### Guard verdict

`guard-verdict@1` is the fail-closed answer a guard returns. `allow` means the
guarded rule holds; `block` means it is violated — or that the guard could not
prove it holds, because a guard that fails to load or throws blocks by default;
`degrade` is the declared fallback for the one case a hard block would be wrong,
and it names that fallback instead of passing silently.

```text
guard-verdict@1
field | presence | shape | meaning
contract | required | const:agentic-workflow/guard-verdict | the contract identity this verdict carries
version | required | 1 | the verdict grammar version
guard | required | kebab-case | which guard answered
verdict | required | one guard verdict | allow, block or degrade
reason | block and degrade | one rejection reason | rule-violation, guard-unavailable, guard-error or config-invalid
requirement | block | non-empty text | the rule being enforced, restated at the point of failure
enforcingCommand | block | non-empty command | the command that enforces the rule
message | block and degrade | non-empty text | the teaching message; for a degrade, the declared fallback
```

### Public entries

| Entry | Contract |
| --- | --- |
| `validateProjectionManifestV1(value)` | `{ ok, manifest?, errors }` — structural validation of `projection-manifest@1` |
| `validateGuardVerdictV1(value)` | `{ ok, verdict?, errors }` — the fail-closed message contract |
| `isProjectionSeam(value)` | type guard over the closed seam vocabulary |
| `PROJECTION_MANIFEST_CONTRACT_ID`, `PROJECTION_MANIFEST_VERSION` | the manifest contract identity and version |
| `GUARD_VERDICT_CONTRACT_ID`, `GUARD_VERDICT_VERSION` | the verdict contract identity and version |
| `PROJECTION_CONTENT_HASH_PATTERN` | `sha256:<64 lowercase hex>`, derived from the published algorithm set |

### Closed vocabularies

Every set is published by `src/vocabularies.ts` and registered in
`normative-surfaces@1`; growing one is a schema-const change plus an inventory row
in the same PR, never a prose edit. The table below is pinned to the consts by
`test/projection.test.mjs`, so the two cannot drift.

| Export | Values | Meaning |
| --- | --- | --- |
| `PROJECTION_SEAMS` | `session:start` · `session:end` · `unit:start` · `unit:end` · `phase:start` · `phase:end` · `pre:commit` · `post:commit` · `pre:push` | The workflow seams a project hook or a projected rule may attach to |
| `PROJECTION_OPS` | `remove` · `pointerize` · `prereq` | What a manifest rule does with the matched bytes |
| `PROJECTION_SELECTOR_KINDS` | `heading` · `path` · `headingRegex` · `line` | The locator's selector forms, carried as data |
| `PROJECTION_HASH_ALGORITHMS` | `sha256` | The digest algorithm a rule's content hash uses |
| `GUARD_VERDICTS` | `allow` · `block` · `degrade` | The fail-closed guard answers |
| `GUARD_REJECTION_REASONS` | `rule-violation` · `guard-unavailable` · `guard-error` · `config-invalid` | Why a guard blocked or degraded |

## Review-pass routing vocabularies (issue #201)

The spawned review passes an operator may route by name. The set is the one
machine owner; the pi package's config validator and the runner crate both
import it (owner: `vocabulary-residency@1`, issue #643). Growing it is a
schema-const change plus the inventory row in `AGENTS.md`'s
`normative-surfaces@1`, in the same PR.

| Export | Values | Meaning |
| --- | --- | --- |
| `PASS_NAMES` | `review-code` · `review-security` · `review-verify` · `review-design` · `review-a11y` · `review-brand` · `review-perf` · `review-seo` · `verify` · `classify` · `debt` | The spawned review passes; `passes.default` is the config-layer escape for unlisted passes, never a member |

## Machine gate receipts (issue #409)

The project's verification gate writes one bounded document instead of a wall of
conversation text, and the consumers (`review-verify`, `audit-pr`) read it rather
than re-running the gate. The **content manifest is the validity criterion**: the
HEAD sha under `provenance` records where the run happened and is never a test of
whether the evidence still holds, so an unrelated commit cannot invalidate a
receipt and a single mutated signed byte cannot leave it "valid". Freshness is a
pure local hash comparison (`compareGateReceiptToCurrent`) — no gate re-run.

```text
gate-receipt@1
field | presence | shape | meaning
contract | required | const:agentic-workflow/gate-receipt | the contract identity this receipt carries
version | required | 1 | the receipt grammar version
schema | required | const:gate-receipt@1 | the schema token consumers switch on
verdict | required | one receipt verdict | pass, fail or degraded — never inferred from a missing check
degraded | required | array of degradation tokens, empty unless degraded | why the run could not be judged in its native shape
provenance | required | head_sha, generated_at, gate_command | where and when the run happened; records about the run, never its validity
manifest | required | digest plus path-ordered entries | the declared closure the claim covers; the digest is the validity criterion
gate | required | exit_code, duration_ms, log_ref | the whole-run result and the full log's on-disk reference (never inlined)
checks | required | array of check rows | one row per gate step, with only bounded failing fragments inlined
```

`manifest.entries` rows are `{path, sha256}` and `manifest.digest` is
`digestGateManifest(entries)` — the canonical SHA-256 over the path-sorted rows —
so the two cannot disagree. `duration_ms` and `generated_at` are provenance: they
describe one run and freshness never compares them.

### Public entries

| Entry | Contract |
| --- | --- |
| `validateGateReceipt(value)` | `{ ok, receipt?, errors }` — the sole validation authority for `gate-receipt@1` |
| `compareGateReceiptToCurrent(receipt, entries)` | `{ fresh: true }` or `{ fresh: false, reasonCode, changedPaths }` — the content-freshness predicate |
| `digestGateManifest(entries)` / `digestGateReceipt(receipt)` | the manifest digest and the whole-document digest |
| `GATE_MANIFEST_PATTERNS` | the declared, minimal closure a gate claim covers |
| `GATE_RECEIPT_LIMITS` | the published bounds (64 checks, 8 fragments of 240 chars, 16,384 manifest entries, 1 MiB canonical bytes) |

### Closed vocabularies

| Export | Values | Meaning |
| --- | --- | --- |
| `GATE_RECEIPT_VERDICTS` | `pass` · `fail` · `degraded` | What the run's evidence says; `pass` requires every check to have passed |
| `GATE_CHECK_STATUSES` | `passed` · `failed` · `skipped` · `unevaluatable` | One gate step's terminal state: `unevaluatable` is a check the environment made unreadable (ambiguous `HEAD`, an unprovable merge-base, an unreachable forge) — never a pass, never a content failure |
| `GATE_RECEIPT_FRESHNESS_CODES` | `current` · `missing` · `invalid` · `stale-manifest` | What a consumer routes on when it reads a receipt |

## Document provenance stamps (issue #462)

Every machine-read document the workflow writes can declare its **provenance**:
which grammar and carrier layout it speaks, and which tool and schema version
wrote it. A reader dispatches the right parser from that declaration instead of
guessing the grammar generation from artifact presence (a `TASKS.md` beside the
SPEC used to mean "legacy carrier").

**Three axes, never merged.** One merged version number is the defect this
contract removes: the content grammar, the carrier layout and the writer's
identity move for different reasons and at different times.

- `grammars` — which vocabulary the **content** speaks (requirement ids,
  task-link grammar, the findings table, the log kinds, the obligations ledger).
- `format` — which **carrier layout** the document was written under: a
  `unit-doc@<generation>` token. Generation 1 is the legacy 14-section carrier;
  generation 2 is the `spec-by-reference` re-cut (#308). A major re-cut rewrites
  this axis wholesale.
- `written_by` / `schema` — the **forensic** half, so a breakage is reproducible
  and bisectable across the train (D-40-14's single train version is what makes
  the pair deterministic).
- `created_by` (issue #747) — the **thinking** provenance: which tool, model and
  reasoning effort produced the design/plan. The field set's one optional key:
  an older document without it decodes exactly like the unset `type`/`scope`
  keys beside it, and a malformed shape refuses typed (`malformed-created-by`).
  Values are free structural data — no value vocabulary is published, so no
  provider name is privileged.

The carried form is one fenced block in the document's preamble, the four
required `key: value` lines under the `doc-provenance@1` marker plus the
optional `created_by` line the lane stamps at draft (the table below is the
shape; `src/doc-provenance.ts` documents the spelling).

**Reader semantics.** A reader answers `current | degrade | refuse` against its
*own* published contract: an older generation degrades inside the declared
compatibility window, a newer one refuses typed, an unknown family refuses, a
newer grammar generation refuses. A silent misparse is never an answer. An
**absent stamp** is a declared degradation — the generation is derived from the
carrier the document actually carries — so a document written before this
contract stays readable and is never backstamped.

```text
doc-provenance@1
field | presence | shape | what it orders
written_by | required | <tool>@<semver> | the writer's identity; the tool comes from the published writer set
schema | required | @gtrabanco/agentic-workflow-schema@<semver> | the schema package version whose grammar table the writer spoke
format | required | one published `unit-doc@<generation>` token | the carrier layout generation the document was written under
grammars | required | a non-empty object of published family keys to integer generations | the content vocabularies the document declares, so a reader picks the right parser for each
created_by | optional | an object: `tool` string; `model` object with `name`/`version` strings when the host reports it; optional `reasoning_effort` string | the thinking provenance — which tool, model and reasoning effort produced the design/plan; values are free structural data, shape-refused when malformed, never enumerated
```

| Verdict | Reasons | What the reader does |
| --- | --- | --- |
| `current` | `stamp-current` | read it with its own parsers |
| `degrade` | `absent-stamp` · `format-older-compatible` · `grammar-older-compatible` | read it, declaring the degraded dimension (`derived_format` for an absent stamp) |
| `refuse` | `format-newer-than-reader` · `format-too-old` · `format-unknown-to-reader` · `grammar-newer-than-reader` · `grammar-unknown-to-reader` · `stamp-invalid` | refuse with the typed reason, never misparse; `format-too-old` carries the `MIGRATION.md` note |

### Public entries

| Entry | Contract |
| --- | --- |
| `validateDocProvenance(value, contract?)` | `{ valid, errors }` — structural validity plus the published generations the contract names |
| `parseDocProvenance(text)` | `{ value, errors }` — the document's carried block; an absent block is `{ value: null, errors: [] }` |
| `serializeDocProvenance(value)` | the canonical fenced block text (grammar keys sorted, so two writers agree byte for byte) |
| `readDocProvenance(text, reader?)` | `{ verdict, reason, stamp, derived_format?, note? }` — the semver dispatch |
| `deriveFormat(headings)` | the carrier format a heading set satisfies, or `null` |
| `formatFamilyOf` · `formatGenerationOf` | `unit-doc@2` → `unit-doc` / `2` |
| `CURRENT_READER` | this package's own reader contract |

### Closed vocabularies

| Export | Values | Meaning |
| --- | --- | --- |
| `DOC_PROVENANCE_FORMATS` | `unit-doc@1` · `unit-doc@2` | The carrier layouts a document may declare |
| `DOC_GRAMMAR_FAMILIES` | `findings-table` · `log-kind` · `obligations` · `unit-doc` | The content vocabularies a stamp may declare |
| `DOC_GRAMMAR_VERSIONS` | `1` per family | The generation this package publishes for each family |
| `DOC_PROVENANCE_TOOLS` | `agentic-workflow` | The writers allowed to stamp a document |

The runner crate imports these sets from this package (owner:
`vocabulary-residency@1`, issue #643), and `packages/agentic-workflow-schema/test/unit-doc-contract.test.mjs`
pins its re-exports against the published lists — a re-export that drifts from
this package is the defect, never a second copy.


## The ceremony profile (issue #436)

One versioned grammar the **project charter owns**: which ceremony pieces the
project pays. The dispatch/catalog path reads it in code before emitting its
next step — a step whose piece the profile discards is skipped with a recorded
receipt, never emitted as a hand-off, never an error. Anti-gaming is code: the
vocabularies are closed and the reader refuses instead of reading optimistically,
so a profile can only *narrow* ceremony relative to the catalog default. An
**absent block is a declared degradation** — no profile declared, every
applicable piece keeps the catalog default; the full-ceremony adopter is exactly
the no-profile behavior.

The carried form is one fenced block in the guide's `## Project charter`
section (the caller scopes the read; the parser itself is scope-free), first
match winning, under the `ceremony-profile@1` marker (`src/ceremony-profile.ts`
documents the spelling):

```text
ceremony-profile@1
piece | value | what it orders
docs-step | paid · discarded | the docs step (catalog step `docs`)
captures | paid · discarded | execute-time capture prose; no catalog step
review-passes | a comma list of published review surfaces, or `none` | the review-pack surfaces the project pays; unlisted surfaces are discarded; the `review` step itself is never discardable
publish-gate | paid · discarded | the release/publish gate (catalog step `release`)
test-policy | paid · discarded | the tests step (catalog step `tests`)
compressed-lane | paid · discarded | the `size_tier:small` compressed-lane modulation; `paid` opts the charter in, `discarded` or an undeclared slot keeps the full `standard` ceremony (slice 2, #827 S6)
model-capability | one `model-capability` class | the executing model's capability class; a class below a role floor declines that role's ceremony, an unknown class keeps the full ceremony (slice 10)
executor-capability | a comma list of `model-capability` classes | the classes the executor role pays for, overriding its floor
reviewer-capability | a comma list of `model-capability` classes | the classes the reviewer role pays for, overriding its floor
```

An undeclared piece keeps the catalog default, so a partial profile narrows
only what it names. A present-but-wrong block is a typed refusal
(`bad-contract-id`, `malformed-line`, `unknown-piece`, `duplicate-piece`,
`unknown-adoption`, `unknown-review-surface`, `empty-review-passes`,
`unknown-capability`, `empty-capability`) — never a
silent misparse.

### Public entries

| Entry | Contract |
| --- | --- |
| `readCeremonyProfile(text)` | `null` (absent) · `{ ok, profile }` · `{ ok: false, refusals }` — the sole reading authority for `ceremony-profile@1` |
| `serializeCeremonyProfile(profile)` | the canonical body lines (closed piece order; surfaces in the closed surface order; `none` for empty passes) — round-trips through `readCeremonyProfile` |

### Closed vocabularies

| Export | Values | Meaning |
| --- | --- | --- |
| `CEREMONY_PROFILE_PIECES` | `docs-step` · `captures` · `review-passes` · `publish-gate` · `test-policy` · `compressed-lane` | The ceremony elements a charter may pay or discard |
| `CEREMONY_PROFILE_ADOPTIONS` | `paid` · `discarded` | What the charter declares per scalar piece |
| `CEREMONY_REVIEW_SURFACES` | derived from `PASS_NAMES` (minus `classify`) | The surfaces `review-passes` may name; the derivation is pinned, so adding a review pass is a schema-const change in one PR |
| `CEREMONY_PROFILE_REFUSALS` | the refusal set above | Every way a present-but-wrong block can fail, typed |
| `MODEL_CAPABILITIES` | `floor` · `mid` · `frontier` | The closed `model-capability` class vocabulary the role×capability matrix keys on (slice 10) |
| `MODEL_CAPABILITY_ROLE_FLOORS` | `{ executor: floor, reviewer: mid }` | The cheapest class each ceremony role accepts; the profile's explicit role lists override them |

## Staleness attribution (issue #1107)

When a review or gate receipt goes stale, the crate's attribution module explains
each changed path's origin (`main` vs `branch`), introducing commit, merge
resolution and closed class. The class vocabulary is published here; the classes
themselves stay owned by the scope-manifest matchers (`NON_AFFECTING_*`,
`CEREMONY_BOOKKEEPING_*`, fail-closed affecting) and are never re-stated.

```text
staleness-attribution@1
kind | token | what it orders
class | non-affecting | a path the closed non-affecting matchers name (session log, toolstate dirs)
class | ceremony-bookkeeping | a path the closed ceremony matchers name (unit carriers, roadmap, generated)
class | affecting | every other path — fail-closed, the class a path matching no named class belongs to
```

| Export | Values | Meaning |
| --- | --- | --- |
| `STALENESS_ATTRIBUTION_CLASSES` | `non-affecting` · `ceremony-bookkeeping` · `affecting` | The closed class names a stale receipt's attribution reports; every consumer reads this constant, never a local string |

## Decision-model wire contract (issue #444)

The `decisions` config section (issue #444, unit `444-decision-substrate`) and the
crate's `signal` producer speak one published contract; this package is its one
home (`packages/agentic-workflow-schema/src/decision-model.ts`, owner:
`vocabulary-residency@1`). No consumer restates these sets.

```text
decision-model@1
kind | token | what it orders
question-kind | noul | a yes / no ternary question — yes, no or null
question-kind | choice | one of a closed, ordered option set the template declares
question-kind | score | a bounded numeric score inside the template's range
degradation-cause | timeout | the request did not settle inside the client's timeout
degradation-cause | unreachable | the endpoint refused, errored or is not a URL
degradation-cause | malformed-response | a body that is not the SystemOne answer shape
degradation-cause | below-threshold | a well-formed answer whose confidence is under the template's threshold
fallback | deterministic-fallback | the consumer's own deterministic path, unchanged by the adapter
fallback | human-question | an explicit question to the operator, never a silent proceed
consumer-switch | on | the consumer asks the endpoint
consumer-switch | off | the consumer asks nothing (the default)
consumer-switch | shadow | the consumer records a recommendation it does not enforce
escalation-target | human-question | a below-threshold or degraded answer goes to a person
escalation-target | deterministic-fallback | a below-threshold or degraded answer goes to the deterministic path
escalation-target | llm-path | a below-threshold or degraded answer goes to the consumer's own model path
```

| Export | Values | Meaning |
| --- | --- | --- |
| `DECISION_QUESTION_KINDS` | `noul` · `choice` · `score` | The closed question kinds a `decision-template@1` document may ask |
| `DECISION_DEGRADATION_CAUSES` | `timeout` · `unreachable` · `malformed-response` · `below-threshold` | The closed degradation matrix — total, each cause on its published fallback |
| `DECISION_DEGRADATION_FALLBACKS` | per cause: `deterministic-fallback` (three wire causes) · `human-question` (`below-threshold`) | Every cause's one declared fallback |
| `DECISION_CONSUMER_SWITCHES` | `on` · `off` · `shadow` | The per-consumer enable switch vocabulary (default off) |
| `DECISION_CONSUMERS` | `triage-issue` · `route-triage` · `ask-vs-assume` · `command-risk` · `test-surplus` · `batch-order` | The closed consumer names a `consumers.<name>` entry may carry |
| `DECISION_ESCALATION_TARGETS` | `human-question` · `deterministic-fallback` · `llm-path` | Where a below-threshold or degraded answer goes |
| `DECISION_PROVIDER_FIELDS` | `base_url` · `model` · `auth_env_var` | The one provider formula — auth is an env-var NAME, never a secret value |
| `DECISION_REQUEST_LIMITS` | `maxQuestions` 64 · `maxStateTokens` 16000 · `maxInFlight` 1 · `timeoutMs` 50000 · `retryAfter429Ms` 1000 | The request limits the adapter honors (ND3) |
| `DECISION_TEMPLATE_CONTRACT_ID` · `DECISION_TEMPLATE_SCHEMA` · `DECISION_TEMPLATE_VERSION` | `agentic-workflow/decision-template` · `decision-template@1` · `1` | The contract id, schema token and version a template file declares |
