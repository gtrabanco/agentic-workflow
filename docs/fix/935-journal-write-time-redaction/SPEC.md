---
type: fix
scope: small
roadmap_summary: the journal writer redacts credential shapes before any byte lands — the reported `ADMIN_PASSWORD=` leak never reaches disk, and the policy is documented.
---

# fix/935-journal-write-time-redaction

> One-line: the journal write path composed whatever prose it was handed, so the
> reported fragment carried a live password value that only the push-time
> secret-scan caught. Both block seams the writers share — the narrative
> composer (`renderEntryBlock`) and the fragment byte owner (`writeFragment`) —
> now redact the credential shapes the push gate enforces (plus the shorter
> values its floors tolerate) before a byte lands, the receipt names every
> redaction, and the `/log-session` skill and both carrier documents state the
> policy. A public repository never quotes the live value the issue carries.

```text
doc-provenance@1
written_by: agentic-workflow@5.0.1
schema: @gtrabanco/agentic-workflow-schema@5.0.1
format: unit-doc@2
grammars: {"findings-table":1,"log-kind":1,"obligations":1,"unit-doc":1}
created_by: {"tool":"pi","model":{"name":"deepseek-v4-flash","version":"deepseek-v4-flash"},"reasoning_effort":"medium"}
```

```text
retention-declaration@1
path | disposition
TASKS.md | trimmable · legacy carrier
PLAN.md | trimmable
progress.md | trimmable · legacy carrier
ACCEPTANCE.md | trimmable · legacy carrier
testing.md | trimmable
CHECKLIST.md | trimmable
BRIEF.md | trimmable
pr-body.md | trimmable
external-verify.md | trimmable
review-findings.md | trimmable
planning-findings.md | trimmable
SPEC.md | kept
decisions.md | kept
known-issues.md | kept
planning-obligations.md | kept
planning-evidence.md | kept
architecture-notes.md | kept
sources.md | kept
research.md | kept
```

## Issue

`#935` — tracked issue in the project's forge, label `bug`, triaged `fix-now`
(medium) 2026-12-11 by the owner's local inline apply workflow. The PR closes it
via `Closes #935`.

## Specs

**S1 — the journal write path cannot record a literal credential.**
> The `/log-session` narrative writer (and the journal fragment carrier) can record literal credential values in session logs. In this project, a journal fragment captured `ADMIN_PASSWORD=<elided: a live value>` in its Summary field, which the pre-push secret-scan correctly flagged as a `credential-assignment` finding and blocked the push.

**S2 — the write path has no filter.**
> **No redaction at write time.** The `/log-session` skill (or the pi extension's `logSession: mechanical` mode) writes whatever the agent puts in the Summary/Decisions fields. There is no filter that strips or redacts `PASSWORD=value`, `TOKEN=value`, `SECRET=value` patterns before the fragment is written.

**S3 — the documentation gives no guidance.**
> **No guidance against it.** Neither `.agentic-workflow/journal.md` nor the `/log-session` skill documentation warns agents not to include literal credential values in journal entries. An agent reconstructing a debug session naturally quotes the commands it ran — including ones with inline env vars.

**S4 — write-time redaction (option A).**
> **Option A (write-time redaction):** The fragment writer applies a regex pass over Summary/Decisions/Next fields before writing, replacing `(?i)(password|token|secret|key)\s*=\s*\S+` with `$1=[redacted]`. The original value never touches disk.

**S5 — trigger, template and refusal (option B's lint is the shipped push gate).**
> **Option B (documentation + lint):** Add a warning to the journal carrier docs and `/log-session` skill; add a post-write lint that scans the fragment for credential shapes and refuses/warns.

**S6 — the manual repair is the defect.**
> The secret-scan caught it (good), but the fix was manual: amend the commit, edit the fragment by hand. The write path should prevent this class of leak.

**S7 — reproduction is ordinary usage.**
> Any session that runs `/log-session` after executing a command with an inline credential (`FOO=bar command`) will capture the literal value if the agent includes the command in its narrative. No special conditions needed.

**S8 — the recommendation is both halves.**
> **Option C (both):** Redaction at write time as defense-in-depth, plus documentation so agents know the policy.

## Acceptance criteria

- **AC1 (S1, S4)** — a narrative entry whose Summary, Decisions or Next cell
  carries a credential-shaped value lands **without** that value: the redacted
  bytes carry `[redacted]` (an assignment keeps its key name) or
  `[redacted:<kind>]` (a provider-shaped token), and the value never reaches
  disk. Proven by the suite's shape corpus over both seams.
- **AC2 (S4, S6, S7)** — the reported reproducer is closed end to end: a
  `journal write --kind narrative --summary "<…> ADMIN_PASSWORD=<value> …"`
  exits 0, lands one conforming fragment, and neither the fragment's bytes nor
  the receipt echoes the value; the receipt names the redaction. Proven by the
  suite's incident case (`journal write` → read the fragment back).
- **AC3 (S4)** — every byte-producing route is covered, not only the field
  renderer: a supplied `--content` block (the long-prose stdin route and the
  headless `--block` route) is redacted by the same byte owner, and the
  no-carrier `session-close render` route (which prints the block for the
  sanctioned writer to append) is redacted by the same composer.
- **AC4 (S2, S4)** — the write path is at least as strict as the push gate it
  backs up: for every fixture the shipped `secret-scan` flags as
  `credential-assignment`, `connection-string`, a provider token or a
  private-key header, the redacted text is clean under `scanLine`. The suite
  imports the shipped scanner and asserts it, so the transposition cannot drift
  into a gap.
- **AC5 (S2, S7)** — the floors are the writer's own, not the scanner's: a
  short value the scanner's 12-character floor tolerates (`PASSWORD=hunter2`,
  `SECRET=abc123`) is still redacted, while a documented placeholder, an
  interpolation and a benign `key=value` pair stay byte-identical. Proven by
  the benign-control case.
- **AC6 (S3, S5, S8)** — the policy is documented where an agent reads it: the
  writer's contract (`journal-write-grammar@1`) and the fragment grammar
  (`journal-fragment-grammar@1`) carry a `redaction` row, the `/log-session`
  skill's guardrails warn against pasting a literal credential, and **both**
  carrier documents (`.agentic-workflow/journal.md` here and
  `template/.agentic-workflow/journal.md` for target projects) state it.
- **AC7 (S5)** — S5's "post-write lint" is already the shipped pre-push
  `secret-scan` (the issue says so: "The secret-scan caught it (good)"); no
  second scanner is added, because a second credential vocabulary is the
  divergence the one-owner rule forbids. The write path is the new barrier and
  the scanner stays the post-write one. Recorded as D2.

## Impact

- `packages/agentic-workflow/src/credential-shapes/index.mjs` — **new**: the
  one owner of the write path's credential shapes (`redactCredentials`,
  `CREDENTIAL_SHAPE_KINDS`). A transposition of the shipped scanner's shapes,
  not an import (the crate ships no scanner — the same fact
  `src/workflow-doctor/redact.mjs` records as its `PE-012`), pinned to it by
  AC4's parity case. It sits outside `src/journal/` because the journal is
  forge-free by contract — a suite pins that no journal module names a provider
  — and a credential shape *is* a provider prefix (D1).
- `packages/agentic-workflow/src/journal/block.mjs` — `renderEntryBlock`
  redacts the label and the three prose cells; `renderEntryBlockReceipt`
  returns `{ block, redactions }` so a caller with a receipt can name them.
  Every composed narrative block (session-close's render, the markdown driver,
  `journal write`'s field route, the headless declaration) goes through it.
- `packages/agentic-workflow/src/journal/fragment.mjs` — `writeFragment`
  redacts a narrative `content` **before** the shape and identity predicates
  run, so a redaction that broke the block is refused rather than written; the
  receipt gains `redactions`. The mechanical kind is untouched (its bytes are
  `renderEntry`'s and its facts carry no free prose).
- `packages/agentic-workflow/src/journal/write.mjs` — the field route renders
  through the receipt composer and merges both count sets into the write's
  receipt.
- `packages/agentic-workflow/src/journal/headless.mjs` — the declaration route
  reports the composer's redactions in its receipt.
- `packages/agentic-workflow/src/session-close/index.mjs` — `render` prints the
  redaction note on **stderr** (the block stays the machine answer; IR12).
- `packages/agentic-workflow/src/journal/fragment.d.mts` — the receipt type
  gains `redactions`.
- `packages/agentic-workflow/README.md` — a `redaction` row in
  `journal-write-grammar@1` and one in `journal-fragment-grammar@1`.
- `skills/log-session/SKILL.md` — the guardrail and step 4's writer note.
- `.agentic-workflow/journal.md`, `template/.agentic-workflow/journal.md` —
  the policy where the carrier is documented (this repo and the shipped
  scaffold).
- `.changeset/935-journal-credential-redaction.md` — the patch intent.
- Consumers that must not drift: the mechanical entry (`log/render.mjs`,
  `log/publish.mjs`) keeps its bytes; the carrier lint
  (`fragmentFault`/`assertFragment`) keeps accepting what the writer lands; the
  aggregator keeps reading the same block shape.

## Surfaces

- packages/agentic-workflow
- skills
- template
- docs

## Integration surfaces

| Surface or consumer | Wiring this unit delivers | Status |
|---------------------|--------------------------|--------|
| `journal write` (narrative fields) | the block is composed by the redacting composer; the receipt names the redactions | `src/journal/write.mjs` → `block.mjs` |
| `journal write --content` (long prose / stdin) | the byte owner redacts the supplied block before the shape predicate | `src/journal/fragment.mjs` |
| `journal headless --summary/--block` | the declaration route redacts; its receipt carries the count | `src/journal/headless.mjs` |
| the pi extension's `logSession: mechanical` | unchanged bytes (its facts carry no prose) but its fragment write shares the byte owner | `src/journal/fragment.mjs` via `log/publish.mjs` |
| `session-close render` (the no-carrier `/log-session` route) | the printed block is redacted; a stderr note names the count | `src/session-close/index.mjs` |
| the markdown store driver (`append`, `render`) | composed blocks are redacted through the one composer | `src/journal/block.mjs` |
| the push-time `secret-scan` | stays the post-write barrier; the suite pins that the writer never lands what the scanner would flag | `template/.agentic-workflow/hooks/secret-scan.mjs` (imported by the suite only) |

## Non-functional requirements

| Requirement | Applies to | Status |
|-------------|-----------|--------|
| security-by-default | the write path | covered — a credential-shaped value cannot reach the fragment bytes through any shipped writer |
| error states | the redaction itself | covered — the transform never throws; a refusal still comes from the unchanged shape/identity predicates after redaction |
| observability | the receipts | covered — `redactions` rides the writer's receipt; the no-carrier render prints a stderr note |
| a11y, i18n-and-copy | — | `n/a` — no user-facing surface, committed artifacts stay English |

## Retirements

Nothing is retired: the change is additive (one new module, two seams, one
receipt field, documentation). No surface gains a second credential vocabulary:
the shapes are a documented transposition pinned by a parity case (D2).

## Non-goals

- No second credential scanner and no `journal aggregate --check` extension:
  the shipped pre-push `secret-scan` stays the post-write barrier (D2).
- No retrofit of fragments already committed: the journal is append-only, so a
  stale fragment is corrected with `--supersedes`, never edited.
- No redaction of the *mechanical* entry: its bytes are `renderEntry`'s and its
  frozen `log-facts@1` payload carries no prose.
- No secret *detection* beyond the shapes: an unbiased `FOO=bar` env prefix is
  not a credential and is not redacted (the issue's own S7 names the shape the
  key names carry).

## Risk tier

```json
{
  "contract": "risk-tier-verdict@1",
  "tier": "high",
  "reason": "1 path(s) touch a named high-risk surface: auth (packages/agentic-workflow/src/credential-shapes/index.mjs)",
  "reason_kind": "named-high-risk",
  "task_size": {
    "understood": true,
    "contained_risk": "named",
    "resumable_from_diff": true,
    "ceremony": "unit-doc+review-change",
    "verification": "review-change"
  },
  "signals": [
    {
      "path": "packages/agentic-workflow/src/credential-shapes/index.mjs",
      "signal": "auth"
    }
  ],
  "paths": {
    "changed": [
      "packages/agentic-workflow/src/credential-shapes/index.mjs",
      "packages/agentic-workflow/src/journal/block.mjs",
      "packages/agentic-workflow/src/journal/fragment.mjs",
      "packages/agentic-workflow/src/journal/write.mjs",
      "packages/agentic-workflow/src/journal/headless.mjs",
      "packages/agentic-workflow/src/journal/fragment.d.mts",
      "packages/agentic-workflow/src/session-close/index.mjs",
      "packages/agentic-workflow/test/journal.redact.test.mjs",
      "packages/agentic-workflow/README.md",
      "skills/log-session/SKILL.md",
      ".agentic-workflow/journal.md",
      "template/.agentic-workflow/journal.md",
      ".changeset/935-journal-credential-redaction.md",
      "docs/fix/935-journal-write-time-redaction/SPEC.md",
      "docs/ROADMAP.md"
    ],
    "escalating": [
      "packages/agentic-workflow/src/credential-shapes/index.mjs"
    ],
    "inert": [
      ".agentic-workflow/journal.md",
      ".changeset/935-journal-credential-redaction.md",
      "docs/ROADMAP.md",
      "docs/fix/935-journal-write-time-redaction/SPEC.md",
      "packages/agentic-workflow/README.md",
      "skills/log-session/SKILL.md",
      "template/.agentic-workflow/journal.md"
    ]
  }
}
```

- **Tier** — `high` · **Task Size** — `named`
- **Named high-risk item** — `packages/agentic-workflow/src/credential-shapes/index.mjs`
  carries the `auth` signal (`/credentials?/` in the path): this unit changes
  how credential values are handled, so the classifier's escalation is the
  honest one.
- **The review leg this tier owes** — the owner runs this unit through the local
  inline apply workflow, which substitutes the `review-change` leg with the
  owner's own external verification (D1). The tier stays as computed: the
  owner, not the agent, is the reviewer here.

## Future

none

## Future cost

A caller that adds a writer composing narrative blocks must route the prose
through `renderEntryBlock` (or hand the block to `writeFragment`), never write
fragment bytes itself; a new credential shape belongs in the shipped scanner
**and** the journal transposition, with a parity fixture in the same change.

## Applicable tests

- `packages/agentic-workflow/test/journal.redact.test.mjs` — **new**: the shape
  corpus, the benign controls, the parity leg against the shipped scanner, the
  incident reproducer through `journal write`, the `--content` and
  `session-close render` routes, and the receipt's `redactions` row.
- `packages/agentic-workflow/test/journal.write.test.mjs`,
  `journal.headless.test.mjs`, `journal.test.mjs`,
  `journal.surfaces.test.mjs` — the regression legs: existing bytes, refusals
  and receipts still hold.
- `scripts/secret-scan.test.mjs` — untouched; the suite that owns the scanner
  stays the authority the parity leg cites.
- `bun scripts/local-gate.mjs --skip-network` — the repository gate.

## Known pre-existing issues

- The push-time scan's `credential-assignment` floor (12 chars, entropy) is
  looser in the other direction: `PASSWORD=hunter2` passes it. That is why this
  unit's writer floors are its own (`≥3` non-placeholder characters) and AC5
  pins the difference — `affects` this unit by design.
- `scripts/journal-carrier-ci.test.mjs` and the crate's `journal.*` suites read
  rendered bytes; the redaction must keep every existing fixture byte-identical
  or the suites answer the drift loudly — `does-not-affect` (verified by the
  existing fixtures carrying no credential shape).

## Tasks

- P1 — Cut this unit doc with the frozen ledgers and register the `## Fixes` row (validator: `bun packages/agentic-workflow/bin/agentic-workflow.mjs unit-doc 935-journal-write-time-redaction validate` answers `"ok": true`, and `phase-lint` prints `verdict PASS`)
  (Implements: S1, S2, S3, S4, S5, S6, S7, S8)
  - Relevant files: docs/fix/935-journal-write-time-redaction/SPEC.md, docs/ROADMAP.md
- P2 — Land the frozen-failure corpus red: the shape parity against the shipped scanner, the incident reproducer, the benign controls and the two non-field routes, observed failing before the module exists (validator: `bun test packages/agentic-workflow/test/journal.redact.test.mjs` exits non-zero naming the missing redaction)
  (Implements: S1, S2, S4, S6, S7)
  - Relevant files: packages/agentic-workflow/test/journal.redact.test.mjs
- P3 — Implement the one redaction owner and wire both seams: `renderEntryBlock`/`renderEntryBlockReceipt`, `writeFragment` before the predicates, the `write`/`headless` receipts, the `session-close render` stderr note (validator: `bun test packages/agentic-workflow/test/journal.redact.test.mjs` exits 0)
  (Implements: S1, S2, S4, S6, S7)
  - Relevant files: packages/agentic-workflow/src/credential-shapes/index.mjs, packages/agentic-workflow/src/journal/block.mjs, packages/agentic-workflow/src/journal/fragment.mjs, packages/agentic-workflow/src/journal/write.mjs, packages/agentic-workflow/src/journal/headless.mjs, packages/agentic-workflow/src/session-close/index.mjs
- P4 — Ship the documentation and the release intent: the two grammar rows, the skill guardrail, both carrier documents, the changeset (validator: `rg -c '^redaction \|' packages/agentic-workflow/README.md` matches 2, `rg -c 'redact' skills/log-session/SKILL.md` matches ≥1, `rg -c 'redact' .agentic-workflow/journal.md template/.agentic-workflow/journal.md` matches ≥1 each, and `bun scripts/lint-changeset.mjs .changeset/935-journal-credential-redaction.md` exits 0)
  (Implements: S3, S5, S8)
  - Relevant files: packages/agentic-workflow/README.md, skills/log-session/SKILL.md, .agentic-workflow/journal.md, template/.agentic-workflow/journal.md, .changeset/935-journal-credential-redaction.md
- P5 — Verify at the head: the crate's suites on both runtimes, the touched journal suites and the repository gate (validator: `bun scripts/local-gate.mjs --skip-network` prints `PASS`)
  (Implements: S1, S4, S8)
  - Relevant files: packages/agentic-workflow/test/journal.redact.test.mjs, docs/fix/935-journal-write-time-redaction/SPEC.md

```text
task-spec-link@1
kind | shape | what it orders
link | (Implements: S<n>, S<m>, …) | the requirements this task delivers; metadata, never task text
```

### Planning evidence

| id | authority-kind | claim | source | freshness | affected-decision-or-obligation |
|---|---|---|---|---|---|
| PE-001 | repository | `writeFragment` is the one byte owner of a fragment: the mechanical kind's bytes are `renderEntry(facts)`, the narrative kind's are the caller's block after the shape/identity predicates — so a redaction that lands before those predicates cannot be bypassed by a fragment writer | `packages/agentic-workflow/src/journal/fragment.mjs:250-300` | current | O1, O3 |
| PE-002 | repository | `renderEntryBlock` is the one composer of the narrative prose cells; every composed route (`journal write` fields, headless declaration, `session-close render`, the store drivers) reaches it, while `--content` bypasses it | `packages/agentic-workflow/src/journal/block.mjs:37-56`; callers at `write.mjs:296`, `headless.mjs:374`, `session-close/index.mjs:66`, `drivers/markdown.mjs:184` | current | O1, O4, O5 |
| PE-003 | repository | the crate ships no secret scanner: the shipped scan is `template/.agentic-workflow/hooks/secret-scan.mjs` (repository-and-scaffold only), so the journal redaction is a transposition and needs a parity test to stay aligned | `template/.agentic-workflow/hooks/secret-scan.mjs:1-90`; `packages/agentic-workflow/src/workflow-doctor/redact.mjs:17-20` | current | O6 |
| PE-004 | measurement | the scanner's `credential-assignment` floor tolerates a short real value: `scanLine("PASSWORD=hunter2")`, `"secret=abc123"` and `"token=abc"` answer no finding, while `"ADMIN_PASSWORD=<the reported value>"` answers `credential-assignment` (probe run 2026-12-11 over the shipped module) | probe against `template/.agentic-workflow/hooks/secret-scan.mjs` | current | O2, O7 |
| PE-005 | repository | the mechanical entry carries no free prose: its frozen payload is the closed `log-facts@1` key set (`timestamp`, `branch`, `reason`, `commits`, `files`), so the leak surface is the narrative prose cells only | `packages/agentic-workflow/src/log/render.mjs:35-199` | current | O8 |
| PE-006 | repository | the block's own predicates run on the composed text (`fragmentFault` → `checkedContent` → `checkedIdentity`), so redacting before them keeps the refusal surface intact instead of writing a broken block | `packages/agentic-workflow/src/journal/fragment.mjs:145-180,250-300` | current | O1 |
| PE-007 | unknown | whether a host model reliably avoids pasting a credential it just used — treated as `unknown`, owner: the write-time filter, never the model's discipline | `docs/fix/935-journal-write-time-redaction/SPEC.md` S2/S7 | unknown | O1 |

### Obligations

| obligation-id | authority-source | affected-use-case-or-invariant | phase | task | implementation-owner | validator | required-evidence | status |
|---|---|---|---|---|---|---|---|---|
| O1 | S1, S4, AC1 | a narrative fragment's prose cells never carry a credential-shaped value: an assignment keeps its key name and yields `[redacted]`, a provider token yields `[redacted:<kind>]`, and the value is absent from the bytes | P3 | P3 | execute-phase | `bun test packages/agentic-workflow/test/journal.redact.test.mjs` exits 0 with the shape corpus | the suite readout in an E line | verified |
| O2 | S4, S6, S7, AC2 | the reported reproducer is closed: `journal write --kind narrative --summary "<…>ADMIN_PASSWORD=<value>…"` exits 0, lands one conforming fragment, and neither the bytes nor the receipt echo the value | P3 | P3 | execute-phase | `bun test packages/agentic-workflow/test/journal.redact.test.mjs` exits 0 with the incident case | the suite readout in an E line | verified |
| O3 | S4, AC3 | the supplied-block route is covered by the same byte owner: `--content` (long prose / stdin) and `headless --block` are redacted before the shape and identity predicates | P3 | P3 | execute-phase | `bun test packages/agentic-workflow/test/journal.redact.test.mjs` exits 0 with the content-block cases | the suite readout in an E line | verified |
| O4 | S1, AC3 | the no-carrier route is covered: `session-close render` prints a redacted block and names the count on stderr (the block stays stdout) | P3 | P3 | execute-phase | `bun test packages/agentic-workflow/test/journal.redact.test.mjs` exits 0 with the render case | the suite readout in an E line | verified |
| O5 | S2, S4, AC4 | the writer is at least as strict as the gate: every fixture the shipped scanner flags is clean after redaction (parity re-derived by importing the scanner, never restated) | P2 | P2 | execute-phase | `bun test packages/agentic-workflow/test/journal.redact.test.mjs` exits 0 with the parity case | the suite readout in an E line | verified |
| O6 | S6, AC2 | the redaction is disclosed, never silent: the write's receipt carries a `redactions` row naming each kind and count | P3 | P3 | execute-phase | `bun test packages/agentic-workflow/test/journal.redact.test.mjs` exits 0 with the receipt case | the suite readout in an E line | verified |
| O7 | S2, S7, AC5 | the write path's own floor is at least the short-value class: `PASSWORD=hunter2`, `SECRET=abc123`, `TOKEN=abc` are redacted while a documented placeholder, an interpolation and the benign `key=value` pair stay byte-identical | P2 | P2 | execute-phase | `bun test packages/agentic-workflow/test/journal.redact.test.mjs` exits 0 with the benign-control case | the suite readout in an E line | verified |
| O8 | S5, PE-005, AC7 | the mechanical entry's bytes are untouched: the frozen `log-facts@1` payload carries no prose, so no redaction can alter it | P3 | P3 | execute-phase | `bun test packages/agentic-workflow/test/journal.write.test.mjs` exits 0 (the mechanical cases) | the suite readout in an E line | verified |
| O9 | S3, S5, S8, AC6 | the policy is documented where an agent reads it: `journal-write-grammar@1` and `journal-fragment-grammar@1` carry a `redaction` row, `/log-session` warns, both carrier documents state it | P4 | P4 | execute-phase | `rg -c '^redaction \|' packages/agentic-workflow/README.md` matches 2; `rg -c 'redact' skills/log-session/SKILL.md` matches ≥1; `rg -c 'redact' .agentic-workflow/journal.md template/.agentic-workflow/journal.md` matches ≥1 each | the command readouts in an E line | verified |
| O10 | AC7, D2 | no second credential vocabulary enters the tree: the shipped scanner stays the post-write barrier and no new scan step is added | P4 | P4 | execute-phase | `rg -n 'id: "secret-scan"' scripts/local-gate.mjs` matches 1 line and `git diff --stat -- template/.agentic-workflow/hooks/secret-scan.mjs` is empty | the diff readout in an E line | verified |
| O11 | regression | existing journal behaviour is byte-identical for credential-free prose and for every refusal: the crate's journal suites keep their counts | P5 | P5 | execute-phase | `bun test packages/agentic-workflow/test/journal.write.test.mjs packages/agentic-workflow/test/journal.headless.test.mjs packages/agentic-workflow/test/journal.test.mjs` exits 0 | the suite readout in an E line | verified |

## Triaged steps

> Verbatim from `bunx @gtrabanco/agentic-workflow@<pin> unit-route --triage 935-journal-write-time-redaction` after the doc was cut:

```text
TRIAGE — 935-journal-write-time-redaction (fix)
Steps: plan, implement, tests, evidence, review, docs
Tiers: plan: cheap, implement: cheap, tests: strong, evidence: strong, review: strong, docs: cheap
Skipped: research: trivial scope, design: trivial scope, release: not a feature
Budget: strong
relay: bootstrap-needed — no packet at .agentic-workflow/relays/935-journal-write-time-redaction
relay-seam: ask (relay.seam; absent = ask) — the question stays open
relay-next: create .agentic-workflow/relays/935-journal-write-time-redaction/ (charter → docs/fix/935-journal-write-time-redaction/SPEC.md) · ASK the owner: relay legs, or inline `/execute-phase 935-journal-write-time-redaction P1` · STOP for the answer · on "relay" set `State: Active` in .agentic-workflow/relays/935-journal-write-time-redaction/status.md then dispatch_relay(packet: ".agentic-workflow/relays/935-journal-write-time-redaction", leg: "1") as the final action · legs: 6 = 5 phases + 1 coherence review
```

> The owner runs this unit through the local inline apply workflow (no relay,
> no `/execute-phase` hand-off): the relay line above is the sensor's standing
> answer, recorded verbatim, not the route this session takes.

## Findings

No OPEN row: this unit runs the owner's local inline apply workflow (no
`review-change`, no `audit-pr`); the owner is the external verifier.

| id | S# / file:line | axis | severity | impact | class | route |
|---|---|---|---|---|---|---|

## Log

- **E12** — 2026-12-11, the external-verify correction batch (AV1+AV2, owner-directed, applied through the local
  inline workflow): the two advisories the verification receipt recorded — a payload trailing past `;` left clear
  text in `password=z;w` (AV1), and the bare `key` name kept the scanner's 8-char + entropy bar so `key=abc123`
  stayed in clear text (AV2) — are repaired in the CLI's one redaction owner. Red-first in two commits: the
  corpus pins the failures (commit `58e5e10a3`, observed 34 pass / 3 fail), the repair lands the grammar fix
  (commit `eb7d92fb9`, observed 37 pass / 0 fail). The shape table is now a documented **divergence** from the
  scanner for both repaired behaviors (payload-through-`;`, bare-key mixed floor), declared in the module header, the
  README's `redaction` rows and both carrier documents, with the parity case still green because the divergences
  only widen the redaction (never let a flagged fixture stay flagged). Validators re-run at `eb7d92fb9`:
  `journal.redact.test.mjs` 37/0; the five journal regression suites 158/0; the crate suite 104 suite PASS;
  `bun scripts/local-gate.mjs --skip-network --jobs 2` · exit 0 · `local-gate: PASS — 18 step(s) in 518s`.

- **L1** — 2026-12-11, the issue, verbatim (one marked elision: the issue quotes
  the live administrator password value, and a public repository must not
  reproduce it — the reproducer composes the shape at runtime instead):
  ```
  ## Summary

  The `/log-session` narrative writer (and the journal fragment carrier) can record literal credential values in session logs. In this project, a journal fragment captured `ADMIN_PASSWORD=<elided: a live value>` in its Summary field, which the pre-push secret-scan correctly flagged as a `credential-assignment` finding and blocked the push.

  ## What happened

  1. A session ran `/log-session` to record debugging work on a D1 SQLITE_CANTOPEN error.
  2. The narrative included the literal command used: `ADMIN_PASSWORD=<elided: a live value>` (the actual admin password value).
  3. The fragment was committed under `.agentic-workflow/journal/`.
  4. `git push` triggered the pre-push hook → `secret-scan.mjs` → verdict FAIL, push refused.

  ## Why this is a defect (not just user error)

  The journal fragment carrier's purpose is to record *what was done and why* — decisions, discoveries, next steps. It should never carry literal secrets. Two gaps:

  1. **No redaction at write time.** The `/log-session` skill (or the pi extension's `logSession: mechanical` mode) writes whatever the agent puts in the Summary/Decisions fields. There is no filter that strips or redacts `PASSWORD=value`, `TOKEN=value`, `SECRET=value` patterns before the fragment is written.

  2. **No guidance against it.** Neither `.agentic-workflow/journal.md` nor the `/log-session` skill documentation warns agents not to include literal credential values in journal entries. An agent reconstructing a debug session naturally quotes the commands it ran — including ones with inline env vars.

  The secret-scan caught it (good), but the fix was manual: amend the commit, edit the fragment by hand. The write path should prevent this class of leak.

  ## Suggested fix

  - **Option A (write-time redaction):** The fragment writer applies a regex pass over Summary/Decisions/Next fields before writing, replacing `(?i)(password|token|secret|key)\s*=\s*\S+` with `$1=[redacted]`. The original value never touches disk.
  - **Option B (documentation + lint):** Add a warning to the journal carrier docs and `/log-session` skill; add a post-write lint that scans the fragment for credential shapes and refuses/warns.
  - **Option C (both):** Redaction at write time as defense-in-depth, plus documentation so agents know the policy.

  ## Environment

  - Project: montra-hr (private/internal HR system)
  - Workflow version: agentic-workflow scaffold installed 2026-12-09
  - Host: pi (PI WEB)
  - Journal carrier: opted in (`.agentic-workflow/journal/` present)
  - Secret-scan: `.agentic-workflow/hooks/secret-scan.mjs` (issue #552 runner)

  ## Reproduction

  Any session that runs `/log-session` after executing a command with an inline credential (`FOO=bar command`) will capture the literal value if the agent includes the command in its narrative. No special conditions needed.
  ```


- **D1** — 2026-12-11, the redaction module's home, re-cut at the first crate-suite
  red: the first cut put the shape table at `src/journal/redact.mjs`, and
  `journal.surfaces.test.mjs` refused it — "the crate module never names a
  forge" (`/github|gitlab|forge/iu` over every `.mjs` under `src/journal/`), a
  case the journal has carried since feature 405 because the journal is a file
  and CI concept, never a forge client. Mirroring the push gate's provider
  shapes *requires* their provider prefixes, so the honest repair is the
  module's home, not the case's text: the shape table moved to
  `src/credential-shapes/index.mjs` (it mirrors a scanner, it is not a journal
  concept) and the journal imports the transform only, naming no provider. The
  case is unchanged and still reads every journal module. The move escalated the
  computed risk tier `standard` → `high` — `/credentials?/` in the new path
  carries the classifier's `auth` signal — and that verdict is kept as computed:
  the unit does change how credential values are handled. The owner's local
  inline workflow substitutes the tier's `review-change` leg with the owner's
  own external verification, so the reviewer is the owner and the agent does not
  self-approve.
- **E1** — 2026-12-11, the P2 red run · commit `7614572fa` · `bun test packages/agentic-workflow/test/journal.redact.test.mjs` · exit 1 · `Cannot find module '../src/journal/redact.mjs'` (0 pass / 1 fail) — justifies: the corpus is the frozen failure and it was observed red before the implementation (S1, S4).
- **E2** — 2026-12-11, the P3 green run · `bun test packages/agentic-workflow/test/journal.redact.test.mjs` · exit 0 · 32 pass / 0 fail (19 shapes, 10 benign controls, idempotence, the kind-set pin, both parity legs, the composer, the four routes) — justifies: the value never touches disk through any shipped writer (S1, S2, S4, S6, S7).
- **E3** — 2026-12-11, the regression legs at the head: `bun test packages/agentic-workflow/test/journal.write.test.mjs` · 38/0; `journal.headless.test.mjs` · 34/0; `journal.test.mjs` · 48/0; `journal.driver.test.mjs` · 24/0; `journal.surfaces.test.mjs` · 14/0 (the forge-free case included, unchanged) — justifies: existing bytes, refusals and carrier predicates still hold (O11).
- **E4** — 2026-12-11, the crate suite: `bun run --cwd packages/agentic-workflow test` · exit 0 · 104 suites PASS — justifies: the seam change is inert for every consumer the crate ships.


- **E5** — 2026-12-11, the documentation currency: `rg -c '^redaction \|' packages/agentic-workflow/README.md` → 2 (one row in `journal-fragment-grammar@1`, one in `journal-write-grammar@1`); `rg -c 'redact' skills/log-session/SKILL.md` → 4 lines; `rg -c 'redact' .agentic-workflow/journal.md template/.agentic-workflow/journal.md` → 3 each; `bun scripts/lint-changeset.mjs .changeset/935-journal-credential-redaction.md` · exit 0 · `ok` — justifies: the policy is where an agent reads it, and the release intent is valid (S3, S5, S8).
- **E6** — 2026-12-11, the skill budget the added rule spends: `runner skill-context` was `log-session: main lines 249 > 240` (the file sat exactly on the flat default), so the guardrail was compressed to four lines and the measured 244 lines re-based the skill's own `mainLinesMax` through the manifest's arithmetic — ceil(244 × 1.10) = 269, `mainEstimateMax` (3452) unchanged — with the growth source recorded in `docs/workflow/SKILL_CONTEXT_BUDGETS.json`; `runner skill-context` · `PASS context budgets: 35 skills` — justifies: a required policy line fits the declared ceiling instead of evicting loader content.


- **D2** — 2026-12-11, the obligations ledger's lifecycle corrected and recorded:
  the doc was cut with every row already reading `verified`, before a validator
  ran — a mechanical error against the ledger's own rule (every row is `planned`
  at cut and flips only on a foreground validator). The rows are set back to
  `planned` here, and the verification commit that follows flips each one with
  the run that earned it. Nothing else in the frozen ledger moves.
- **E7** — 2026-12-11, the differential against the base commit (`2f0eb2165`,
  materialized in `mktemp -d`, removed after): `session-close render` ·
  credential-free prose · **byte-identical** except the wall-clock heading
  second; `journal write --kind narrative` · the fragment bytes and the
  aggregate's `--check` verdict **identical**, the receipt's only new field is
  the additive `redactions: []`; `journal name` unchanged. The one intended
  difference: the same write whose summary carries the reported shape lands
  `ADMIN_PASSWORD=[redacted]` on this head and `ADMIN_PASSWORD=<value>` on the
  base (the base fragment matched the value once, the head zero times) —
  justifies: no unasked-for behaviour change, and the reported class is closed
  (S1, S4, S6).
- **E8** — 2026-12-11, three suites that are not this unit's, measured rather
  than assumed: the first gate attempt (`--jobs 4`) failed at `crate-suite-node`
  with `cli.help`, `flow` and `runner.ceremony-p1p2` killed at the shared 120s
  suite bound under a box at load 15 (other sessions' suites running). Each was
  then run standalone with node under the same load: `cli.help` · exit 0 ·
  78.5s; `flow` · exit 0 · 71.4s; `runner.ceremony-p1p2` · exit 0 · 40.5s — the
  bound, not the change, is what they crossed.
- **G1** — 2026-12-11, `bun scripts/local-gate.mjs --skip-network --jobs 2` ·
  exit 0 · `local-gate: PASS — 18 step(s) in 964s`; the first attempt at
  `--jobs 4` is disclosed in E8 (three foreign spawn-bound suites timed out, not
  a step of this change), and an earlier push-range scan of this branch flagged
  the corpus's literal PEM headers, repaired by composing the marker at runtime
  (`secret-scan` then answered 0 findings over the range).

- **E9** — 2026-12-11, the validators re-run at the final code head before the
  ledger closes: `bun test packages/agentic-workflow/test/journal.redact.test.mjs`
  · exit 0 · 32 pass / 0 fail; `bun test …/journal.write.test.mjs
  …/journal.headless.test.mjs …/journal.test.mjs` · exit 0 · 120 pass / 0 fail;
  `rg -c '^redaction \|' packages/agentic-workflow/README.md` → 2; `rg -c
  'redact' skills/log-session/SKILL.md .agentic-workflow/journal.md
  template/.agentic-workflow/journal.md` → 1 / 3 / 3 lines; `rg -n 'id:
  "secret-scan"' scripts/local-gate.mjs` → 1 line, `git diff --stat --
  template/.agentic-workflow/hooks/secret-scan.mjs` → empty; `unit-doc validate`
  · `"ok": true` · 0 violations; `phase-lint` · `verdict PASS`;
  `docs-generate --check` · `verdict: PASS`; `skill-context` · `PASS context
  budgets: 35 skills`; `journal aggregate --check` · `{"ok":true,…}`
  — justifies: every obligation's validator reproduces at the head its ledger
  claims (O1–O11).

- **E10** — 2026-12-11, the push-time gate's first refusal, repaired and
  disclosed: `version-parity-content` answered `GATE REJECTION —
  shipped-content-version` for `@gtrabanco/pi-agentic-workflow` — the
  `/log-session` skill is that package's content source, so a skills-only change
  owes its patch in the changeset the release reads. The unit's changeset now
  declares both packages; `bun scripts/lint-changeset.mjs
  .changeset/935-journal-credential-redaction.md` · exit 0 · `ok`; `bun
  scripts/version-parity-gate.mjs --content` · `VERDICT: PASS` — justifies: the
  release intent matches the content the unit ships (O10).

- **E11** — 2026-12-11, the branch published and the pull request opened: the
  pre-push gate ran the offline subset over the push range (`TEST IMPACT —
  targeted`) and answered `local-gate: PASS — 21 step(s) in 585s`; the push
  landed `fix/935-journal-write-time-redaction` and PR **#936** was created
  against `main`. The `## Fixes` row is deliberately left `in-progress`: the
  owner is the external verifier, so the `done` flip (`done · [#936](…)`, the
  legend's own "PR open, awaiting merge") and the row's removal after the merge
  are the owner's acts, not this session's — justifies: the published state is
  recorded without a self-approval (O11).

## Next

Owner external verification of this unit's PR (no merge, no self-approval).

## References

- Issue [#935](https://github.com/gtrabanco/agentic-workflow/issues/935) — `Closes #935`.
- The shipped scanner this unit is pinned to: `template/.agentic-workflow/hooks/secret-scan.mjs` (issue [#487](https://github.com/gtrabanco/agentic-workflow/issues/487), moved to the template by issue [#552](https://github.com/gtrabanco/agentic-workflow/issues/552)).
- The fragment writer and its grammar: `journal-fragment-grammar@1` / `journal-write-grammar@1` in `packages/agentic-workflow/README.md` (issues [#405](https://github.com/gtrabanco/agentic-workflow/issues/405), [#452](https://github.com/gtrabanco/agentic-workflow/issues/452)).
- The transposition precedent: `packages/agentic-workflow/src/workflow-doctor/redact.mjs` (issue [#703](https://github.com/gtrabanco/agentic-workflow/issues/703), its `PE-012`).

## Branch

`fix/935-journal-write-time-redaction`

## Depends on

none

## Regression scope

| Scenario | Verifying command |
|---|---|
| a credential-free narrative entry renders and lands byte-identically | `bun test packages/agentic-workflow/test/journal.write.test.mjs packages/agentic-workflow/test/journal.headless.test.mjs` exits 0 |
| the mechanical entry's bytes are untouched | `bun test packages/agentic-workflow/test/journal.write.test.mjs` exits 0 |
| every existing writer refusal still fires (collision, already-registered, errata, carrier-absent) | `bun test packages/agentic-workflow/test/journal.write.test.mjs packages/agentic-workflow/test/journal.headless.test.mjs` exits 0 |
| the carrier lint and the aggregator keep accepting a landed fragment | `bun test packages/agentic-workflow/test/journal.test.mjs` exits 0; `bun scripts/journal-carrier-ci.test.mjs` exits 0 |
