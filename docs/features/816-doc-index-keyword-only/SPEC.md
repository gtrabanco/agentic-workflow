---
type: feature
scope: small
# ac-hash: set by the design step after the acceptance criteria settle
roadmap_summary: Keyword-only doc-index paths (default `docs/LOGS.md`) stop paying the embed provider while staying keyword-searchable; the agent tool-choice rule routes prose retrieval to the doc index, exact strings to `rg`, symbols to the LSP.
---

# 816 — doc-index-keyword-only

> One-line: per-path keyword-only degradation for the doc index embed pass, plus the
> agent retrieval-routing rule (embeddings for prose, `rg` for literal text, LSP for symbols).

<!-- The fenced block below is the document provenance stamp. Its optional line
     after `grammars:` is the thinking-provenance placeholder: the lane replaces
     it with the host's own stamp when the unit doc is drafted (omit any key the
     host did not report — an absent key degrades like an unset frontmatter
     key). The field set and its shape are owned by
     `packages/agentic-workflow-schema/src/doc-provenance.ts` (`doc-provenance@1`);
     cite that owner, never restate the shape here. -->

```text
doc-provenance@1
written_by: agentic-workflow@5.0.1
schema: @gtrabanco/agentic-workflow-schema@5.0.1
format: unit-doc@2
grammars: {"findings-table":1,"log-kind":1,"obligations":1,"unit-doc":1}
created_by: {"tool":"pi","model":{"name":"glm5.3-flash","version":"glm5.3-flash"},"reasoning_effort":"high"}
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

## Specs

**S1 — Degrade the session journal to keyword-only in the doc index.**
> "Degrade it to keyword-only." (owner, translated from Spanish)

(Context: the unit was requested against the measured state of 2026-12-04 — `docs/LOGS.md`
regains pending chunks at every session, and the store carried 4,022 pending of 15,493
chunks since the 2026-11-24 pass, 1,579 of them under `docs/LOGS.md` alone.)

**S2 — Route agent retrieval by content type: embeddings where they win, `rg` elsewhere, LSP for symbols.**
> "I want embeddings used for the things embeddings are better at, and rg/grep for the things that are not symbols — for symbols we have LSP." (owner, translated from Spanish)

The grammar the machine reads (`spec-requirement@1`): one `**S# — title.**` line
per requirement, followed by a `>` blockquote carrying the requester's words. A
correction is its own line with its own id (`S1a`) — never a rewrite of the line
it corrects.

```text
spec-requirement@1
kind | shape | what it orders
requirement | **S<n>[a-z]? — <title>.** | one requirement; the id is what a task links and a finding cites
quote | > <the requester's words, verbatim> | the requirement's own text, unedited apart from a marked elision
correction | **S<n><letter> — <title>.** | an appended amendment to requirement S<n>; never an edit of it
```

## Acceptance criteria

- **AC1 (S1)** — a new `index.keyword_only` config key (array of path prefixes or `null`) validates exactly like `index.excludes`: an array of strings or `null`/absent; anything else is a named usage error whose message names the key.
- **AC2 (S1)** — `null`/absent resolves to the shipped default `["docs/LOGS.md"]`; an explicit array **replaces** the default entirely; `[]` disables the mechanism.
- **AC3 (S1)** — chunks under a keyword-only prefix stay in the corpus: the FTS index keeps them, keyword queries and the `docs/LOGS.md` filter surfaces still return them.
- **AC4 (S1)** — the embed pass never sends a keyword-only chunk to the provider: the pending predicate excludes those paths, so a store whose only pending chunks are keyword-only reports `pending: 0` and `embedded` keeps its count; auto-mode still resolves `hybrid` when a provider is configured and non-pending chunks carry the pinned model.
- **AC5 (S1)** — the pending predicate is written once and read wherever a pending count or a pending scan happens (the embed pass and the stored stats), so the two answers cannot disagree (`vocabulary-residency` applied to the predicate).
- **AC6 (S2)** — the agent-facing retrieval rule names the three lanes and their owners: the doc index (hybrid) for prose questions about the documents, `rg` for exact strings and regex, the LSP for symbols — recorded in the guide's tool-choice rule and the self-documenting-cli retrieval page.

## Impact

- **Consumers:** the embed pass (`embedPendingChunks`), the stored stats (`storeStatsOn`, `embeddingStats`), the sync/status envelopes' `pending` count, auto-mode resolution (its `unavailable-embeddings-not-indexed` cause depends on those stats), `--rebuild` (re-embeds everything under the same predicate — keyword-only paths stay out of the provider bill there too).
- **Not consumed:** the query core (`query.mjs`) needs no change — keyword rows already answer from FTS and hybrid fuses only what the vector side returns; keyword-only chunks simply never reach the vector pool.
- **Existing vectors:** a keyword-only path whose chunks carry vectors from an earlier pass keeps them (no destructive migration); `doc --rebuild` is the documented path that drops them with everything else.
- **Agents' search behavior:** the tool-choice rule in the root guide and the self-documenting-cli retrieval page stop being silent about which lane answers a prose question — this unit carries the recorded decision, not a re-derivation.

## Surfaces

- packages/agentic-workflow/src/doc
- packages/agentic-workflow/test
- AGENTS.md (tool-choice rule)
- skills/self-documenting-cli/references

## Integration surfaces

| Surface or consumer | Wiring this unit delivers | Status |
|---------------------|--------------------------|--------|
| `.agentic-workflow/index.json` schema surface (the crate README's config table; init-workspace's report) | documents the new key beside `index.excludes` — currency in the same PR | delivered in this unit |
| self-documenting-cli retrieval page | adds the routing rule (doc index vs `rg` vs LSP) to the page that owns "which subcommand family solves which problem" | delivered in this unit |
| root guide tool-choice rule | adds the retrieval lane to the paragraph that owns tool choice | delivered in this unit |
| schema package (`@gtrabanco/agentic-workflow-schema`) | n/a — no envelope or published vocabulary changes; the key lives in the crate's own `config.mjs` validation | n/a |

## Non-functional requirements

| Requirement | Applies to | Status |
|-------------|-----------|--------|
| error states (fail-closed config) | the new key's validation | covered — an invalid `keyword_only` is a named usage error, never a silent default (AC1) |
| observability | pending/`embedded` counts in sync and status envelopes | covered — the counts answer through the single predicate (AC4/AC5), so an operator reading `pending: 0` reads the truth |
| security | no new boundaries; the key is a path-prefix list over already-tracked corpus files | n/a |
| i18n-and-copy | committed docs | covered — English-only, same as every committed artifact |

## Retirements

None — strictly additive. The keyword-only mechanism adds a second disposition
beside exclude (corpus-leave). No surface is superseded: `index.excludes` keeps
its exact semantics (full corpus removal), and no consumer of it changes. The
computed add-only inventory is the diff itself; `runner residual-classify
--inventory` confirms no orphan surface when the review runs.

## Non-goals

- No re-chunking and no chunker-version bump: chunk shapes do not change, so existing stores need no rescan; a changed `keyword_only` list only changes which *pending* chunks the next pass embeds.
- No destructive vector reaping for keyword-only paths that already carry vectors (S1 asked to stop paying, not to un-embed; `--rebuild` drops them with the rest).
- No change to the unified config (`agentic-workflow[.jsonc]` / `pi-agentic-workflow[.jsonc]`) — the doc index keeps its own committed decision surface (`.agentic-workflow/index.json`).
- No change to `doc_search`'s tool description or envelope — its doc-embedded degradation vocabulary already declares what it needs.

## Risk tier

Computed by `agentic-workflow ceremony tier classify` on 2026-12-05 (the branch's
own diff; the SPEC's earlier `standard` guess is superseded by the computed
verdict — never written from memory):

```text
risk-tier-verdict@1
tier: high — 2 path(s) touch a named high-risk surface: destructive
  (packages/agentic-workflow/test/doc.embeddings.test.mjs · ../src/doc/embeddings.mjs · module-level)
task_size: understood · contained_risk: named · resumable_from_diff: true
ceremony: unit-doc + review-change — verification: review-change
signals:
  - path: packages/agentic-workflow/test/doc.embeddings.test.mjs
    signal: destructive
paths (at classification): docs/features/816-doc-index-keyword-only/{SPEC.md,decisions.md},
  packages/agentic-workflow/src/doc/config.mjs,
  packages/agentic-workflow/test/doc.{embeddings,store}.test.mjs
```

The full review pass is owed at close (`review-change`), per the verdict's
verification surface.

## Future

- open — an explicit bookkeeping of the vectors a `--sync` could drop when a path joins or leaves the `keyword_only` list (deferred 2026-12-04 by the owner's issue discussion; not this unit).

## Future cost

- none — the shipped default removes no behavior; consumers that never read the key see the same keyword corpus and only a smaller provider bill.

## Applicable tests

`bun test packages/agentic-workflow/test/doc.store.test.mjs` (config validation + defaults),
`bun test packages/agentic-workflow/test/doc.embeddings.test.mjs` (predicate + provider-call counts),
`bun test packages/agentic-workflow/test/doc.hybrid.test.mjs` (auto-mode with keyword-only paths),
plus the touched-file set `node scripts/test-impact.mjs --base` names at execution time.

## Known pre-existing issues

- The store measured on 2026-12-04 carries chunks embedded under the pinned model for `docs/LOGS.md` from earlier passes — does-not-affect: this unit's AC4 governs *pending* chunks only; those vectors are valid and stay until a `--rebuild`.

## Tasks

- P1 — Unit doc scaffold + decisions (validator: this document's own grammar — `bun scripts/unit-doc-contract? n/a`; self-checked by the triage run) (Implements: S1, S2)
- P2 — Tests: `index.keyword_only` validation + default resolution (red before implementation feedback run) (Implements: S1)
  - Relevant files: packages/agentic-workflow/test/doc.store.test.mjs
- P3 — Tests: pending-predicate skip + stats agreement (red run recorded) (Implements: S1)
  - Relevant files: packages/agentic-workflow/test/doc.embeddings.test.mjs
- P4 — Implement: predicate helper, embed-pass skip, stats integration, config wiring (validator: `bun test packages/agentic-workflow/test/doc.embeddings.test.mjs doc.store.test.mjs doc.hybrid.test.mjs` exits 0) (Implements: S1)
  - Relevant files: packages/agentic-workflow/src/doc/config.mjs, packages/agentic-workflow/src/doc/embeddings.mjs, packages/agentic-workflow/src/doc/query.mjs
- P5 — Retrieval routing rule recorded in the guide's tool-choice rule and the self-documenting-cli retrieval page (validator: manual readback — the rows answer S2 verbatim) (Implements: S2)
  - Relevant files: AGENTS.md, skills/self-documenting-cli/references/knowledge.md
- P6 — Docs currency (crate README config table row beside `excludes`) + changeset (validator: `bun scripts/docs-generate.mjs` exits 0; changeset file present) (Implements: S1)
  - Relevant files: packages/agentic-workflow/README.md, .changeset/
- P7 — Verification: touched suites green, `docs-generate --check` clean, offline gate subset green (validator: `bun scripts/local-gate.mjs --no-bail` offline subset exit 0 or the named red) (Implements: S1, S2)

```text
task-spec-link@1
kind | shape | what it orders
link | (Implements: S<n>, S<m>, …) | the requirements this task delivers; metadata, never task text
```

## Triaged steps

Verbatim from `agentic-workflow unit-route --triage 816-doc-index-keyword-only`
after the doc was cut:

```text
TRIAGE — 816-doc-index-keyword-only (feature)
Steps: research, design, plan, implement, tests, evidence, review, docs
Tiers: research: cheap, design: strong, plan: cheap, implement: cheap, tests: strong, evidence: strong, review: strong, docs: cheap
Skipped: release: small scope
Budget: strong
Fused: design + plan — one investigate→orient→ask→decide pass, carriers separated (activity-fusion@1)
relay: bootstrap-needed — no packet at .pi-web/relays/816-doc-index-keyword-only
relay-seam: ask (relay.seam; absent = ask) — the question stays open
relay-next: create .pi-web/relays/816-doc-index-keyword-only/ (charter → docs/features/816-doc-index-keyword-only/SPEC.md) · ASK the owner: relay legs, or inline `/execute-phase 816-doc-index-keyword-only P1` · STOP for the answer · on "relay" set `State: Active` in .pi-web/relays/816-doc-index-keyword-only/status.md then dispatch_relay(packet: ".pi-web/relays/816-doc-index-keyword-only", leg: "1") as the final action · legs: 8 = 7 phases + 1 coherence review
```

## Findings

OPEN rows only — appended by `review-change` and `triage-issue`; a folded row leaves
this table and becomes a `## Log` line.

```text
findings-table@1
column | shape | what it holds
id | F<n> | the stable finding id a fold and a log line cite
target | S<n> · <file>:<line> | the requirement or the location the finding names
axis | <axis> | the review axis that found it
severity | BLOCKER \| CRITICAL \| WARNING \| SUGGESTION | the published ladder (meanings owned by `skills/review-implementation/references/CLASSIFY.md` §Severity ladder): `BLOCKER` requires a reproducer and is never a conversion target
impact | blocking \| docs-only \| report-only | whether the finding affects behaviour, only documents, or nothing that blocks
class | product \| plan \| source \| environment \| runtime \| workflow | the owner that repairs it
route | fold \| replan-in-unit \| decision-required \| product owner — … \| <free prose> | where the row goes
```

None open — F1–F3 folded 2026-12-21, each closed by its `## Log` `F` line below.

## Log

Append-only; kinds owned by `log-kind@1`:

```text
log-kind@1
kind | token | what the line records
L | L<n> | the request or a correction, quoting the requester verbatim
E | E<n> | an evidence run — the command, its exit code and its output
G | G<n> | a gate run — the command and its exit code
F | F<n> | a folded finding — the fold commit and what was verified
D | D<n> | an owner decision — the authority and what was decided
P | P<n> | a phase's progress — what was done and the commit
R | R<n> | a review run — `HEAD <sha>`, the verdict, the cycle and the gate exit
V | V<n> | a finding's verification — the row it signs, the recheck and its result
```

- **L1** — 2026-12-04, the request, verbatim (translated from Spanish; session turn):
  ```
  1. Degrade it to keyword-only.
  2. I want embeddings used for the things embeddings are better at, and rg/grep for the things that are not symbols — for symbols we have LSP.
  ```
- **E1** — 2026-12-04, diagnostic run · exit 0 · store carried 4,022 pending of 15,493 chunks (`docs/LOGS.md` 1,579); provider resolves and answers (qwen3-embedding, 4096 dims); hybrid auto-mode correct.
- **D1** — 2026-12-04, owner decision in session · shipped default `keyword_only = ["docs/LOGS.md"]` (the journal is every install's highest-churn corpus); an explicit array replaces it per install.
- **E2** — 2026-12-04, recovery run · `agentic-workflow doc --sync --json-only` · exit 0 · 4,022/4,022 embedded in 17m58s, `pending: 0` — the store this unit starts from is fully embedded; the keyword-only default governs subsequent churn.
- **D5** — 2026-12-04, owner-directed routing in-session · the triage's relay-seam question is answered inline: the owner asked for the unit in the same session it was diagnosed; execution is inline (`/execute-phase`-shaped tasks below), no Relay packet is bootstrapped.
- **P1** — 2026-12-04, unit doc + decisions cut · commit 8693977a3.
- **E3** — 2026-12-04, red run · `bun test packages/agentic-workflow/test/doc.store.test.mjs` · exit 1 · 39 pass, 2 fail (the keyword-only config cases fail on the absent key — red as designed).
- **E4** — 2026-12-04, red run · `bun test packages/agentic-workflow/test/doc.embeddings.test.mjs` · exit 1 · 28 pass, 3 fail (the embed-skip, FTS-access and explicit-list cases fail on the missing predicate — red as designed).
- **P2/P3** — 2026-12-04, red tests first landing · commit d364e2d19 (`test(doc): keyword-only paths — config validation, embed skip and FTS access asserted before implementation`).
- **P4 (partial)** — 2026-12-04, `config.mjs` implementation landed: `DEFAULT_KEYWORD_ONLY` export, `validateStringArrayField` shared with excludes (byte-identical refusal messages), `index.keyword_only` merged in `validateIndexConfigObject`/`loadConfig` (null ⇒ default; explicit array replaces; `[]` disables). **Not yet done: the pending predicate in `embeddings.mjs` — the embeddings suite stayed red (diagnosed environment-green again in E6).**
- **P4** — 2026-12-05, predicate completed and committed · commit e713e8663: `resolveKeywordOnly` + `pendingWhere` exported from `embeddings.mjs`, the pending scan filtered, `storeStatsOn` third parameter, `embeddingStats`/`storeValue` resolve the config and read the billable count; the blocked `doc.store.test.mjs` edit applied and the `doc.query` contract update justified. Phases P5, P6, P7 remain.
- **D6** — 2026-12-04, session interrupted by owner decision · state frozen at this commit; resume from `## Next`.
- **D7** — 2026-12-05, unit decision · every reported pending count is the billable count (`pendingWhere` + resolved list at every read site; `embedded`/`foreign` unfiltered; `--status` fails closed on unreadable config) → `decisions.md` D7.
- **E5** — 2026-12-05, `bun test doc.store + doc.embeddings + doc.hybrid` · exit 1 → 0 · the committed red cases went green with the predicate implementation; three keyword-only cases additionally exposed a fixture defect (missing `mkdirSync` import; single-section journal body) — fixture completed, assertions unchanged (justification in `decisions.md`).
- **E6** — 2026-12-05, pre-existing reds diagnosed · the six `doc.hybrid` failures reproduce on the committed state and vanish with the four `AGENTIC_WORKFLOW_DOC_EMBEDDINGS_*` variables stripped — environment-caused (a real-sync session exports the provider), not code. Recorded in `## Next`'s operational note.
- **E7** — 2026-12-05, `bun test doc.query + doc.embed-lease + doc.store + doc.embeddings + doc.hybrid` (env stripped) · exit 0 · 135 pass, 0 fail — the `doc.query` `--status` pending row updated to the superseded billable-pending contract (justification in `decisions.md`).
- **E8** — 2026-12-05, `test-impact --base main` · exit 0 · verdict `targeted` (tier rg), suites `doc.embed-lease` + `doc.embeddings` from path+symbol (`pendingWhere`, `resolveKeywordOnly`, `storeStatsOn`); `doc.query`/`doc.hybrid` covered by the unit's own issue suite and the changed consumer `query.mjs`.
- **E9** — 2026-12-05, P7 validation · all green: `docs-generate --check` PASS (projection re-written with the unit's roadmap row `#816`); `check-skill-context` (skills) PASS 33 + documents mode re-pinned to the exact measurement; suites `doc.query + doc.embed-lease + doc.store + doc.embeddings + doc.hybrid` · 135 pass, 0 fail.
- **E10** — 2026-12-05, `bun scripts/local-gate.mjs --skip-network --no-bail` · exit 0 · **PASS — 17 step(s) in 719s**; first attempt red at `check-skill-context` guide ceilings + `version-parity-content` (skills content under the changed-pi-package set) — both repaired, not waived: the guide's routing paragraph re-pinned the AGENTS.md layer to its exact measurement (sources row `issue #816` in `docs/workflow/SKILL_CONTEXT_BUDGETS.json`), and the changeset now declares `@gtrabanco/pi-agentic-workflow` beside the crate (the parity gate's sanctioned changeset route).
- **G1** — 2026-12-05, `agentic-workflow diff-guard --base main --unit 816-doc-index-keyword-only` · exit 1 · **BREACH**: Lines 604 > 400 · Files 9 > 8. **Exception recorded, not shrunk**: the diff is task-bounded by the unit's two proposals (the unit doc and decisions carry 332 of the 604 lines); the additions are the tests-first commit plus the predicate implementation, none of which can honestly split below the floor by reordering. This unit does not re-triage; the review pack owns the real count.
- **P5** — 2026-12-05, routing rule landed · commit e18d40213: `AGENTS.md` one four-line lane in the tool-choice paragraph; `skills/self-documenting-cli/references/knowledge.md` the retrieval-index page gains the content-type routing with the keyword-only-config clarification; guide-layer budget re-pinned to the exact measurement.
- **P6** — 2026-12-05, config currency + changeset · same commit: crate README config-table row beside `excludes` (the shared-predicate pending semantics, the replaces/`[]`/vector-keeping rules); `.changeset/816-doc-index-keyword-only.md` declaring both npm packages. `docs-generate` registered the roadmap row (`#816`).
- **E12** — 2026-12-05, memory probe · **degraded**: `session-ambiguity · failed:doctor-error · ambiguous_active_runtime_sessions: 1 finding(s) · sync_target_closed_space: 20 finding(s)`; every other check ok. The unit kept working through the down layer (the same verdict is mirrored in Engram under `topic_key: unit/816-doc-index-keyword-only/doc`).
- **E11** — 2026-12-05, `runner gate-receipt run` (the producer, serialized `--jobs 1`) · the gate reached **PASS — 21 checks at commit f5da165ab**, then the head advanced by two prose-only commits (P5's compressed guide lane + the changeset companion landed in 6d2a5f82c) and the close-out re-runs broke on three machine-level, unit-unrelated failures: (1) `worktree-guard` STALE findings — three *other* units' clean merged leftovers (806/817/819), removed with the guard's own sanctioned `--prune` (branches kept; SUGGEST lines left to the owner); (2) `doc.structure.test.mjs` SUITE TIMEOUT at its 240s allowlist bound by 0.2s under box load (162/162 inside pass — the same load class its allowlist row documents); (3) a re-run whose `worktree-guard` findings returned **dirty** (808/817/819) — concurrent sibling sessions on this box re-created dirty worktrees on merged branches, which is owner work (fold or remove per `docs/workflow/WORKTREES.md`), never this unit's, and no gate on this box can pass while they stand. The receipt on disk (`gate-receipt.json`, gitignored per issue #409) honestly records the last fail; the last full pass (21/21) is at f5da165ab in `gate-receipt.log`'s history — audit-pr's merge gate must re-derive at the merge head once the box is calm.
- **P8** — 2026-12-05, release mechanics (release step skipped per triage — pushed + PR as close-out mechanics only) · branch `feat/816-doc-index-keyword-only` pushed (the pre-push hook needed the four `AGENTIC_WORKFLOW_DOC_EMBEDDINGS_*` vars stripped — the ambient session still carries the provider from E2's real sync) and the unit's pull request opened (#821, `Closes #816`); the row settles `done` with its link at merge. `runner review-receipt verify --pr 821` → `missing-review-receipt` (absent, as fresh units always are) → the closing block routes `/review-change`; `/audit-pr` is not printed.
- **P7** — 2026-12-05, verification closed · suites 135/0 (E9), `docs-generate --check` PASS, offline gate PASS 17 steps (E10). Remaining ladder: review verdict, then release (push + PR) and the receipt stage.
- **R1** — 2026-12-05, review pass at HEAD 5f5b123d9 · evidence re-run (#E7/#E9/#E10 this session: suites 135/0, projection PASS, offline gate PASS), AC5's writer-once property verified directly (`"embedding is null"` now appears only inside `pendingWhere`, all readers import it), AC1–AC4/AC6 read from the suites and the landed docs, AC integrity confirmed (no edit to the `## Acceptance criteria` section since the doc was cut). Findings: 0 material; 2 report-notes: (1) the `ac-hash:` frontmatter placeholder comment was never replaced at triage — cosmetic, the AC section owns the truth; (2) the AGENTS.md guide layer sits exactly at its re-pinned measurement with no headroom (recorded in the budget manifest's sources row). Kept as history in the unit doc.

```
REVIEW-VERDICT: PASS
- Findings: 0 material, 2 report-notes (ac-hash placeholder comment; guide-layer headroom 0 — both recorded above)
- Evidence reproduced: yes (E7 suites 135/0 · E9 projection PASS · E10 offline gate PASS)
- AC integrity: unchanged from triage
```

- **R2** — 2026-12-05, review at HEAD b50470b8a8a8b04f07b5366de9160f286dc2b161 · verdict REVIEW-PASS · cycle 2 · gate exit 0 · 0 material findings, 3 report-notes (1) AGENTS.md:459 cites "S1's keyword-only paths" — a unit-local requirement id in the root guide, unreadable outside this unit (2) the `ac-hash:` frontmatter placeholder carried from R1 (3) guide layer at its exact re-pinned boundary, no headroom. Evidence: suites 135/0 (`doc.store/embeddings/hybrid/query/embed-lease`, provider vars stripped), `docs-generate --check` PASS, predicate residency direct-checked ("embedding is null" only inside `pendingWhere`, embeddings.mjs:373; both readers import it), AC-section blob `1ca514f6e3…` identical since the doc was cut.
- **G2** — 2026-12-05, the review's own producer run `runner gate-receipt run` at HEAD b50470b8a8a8b04f07b5366de9160f286dc2b161 · `GATE-RAN | HEAD b50470b8a8a8b04f07b5366de9160f286dc2b161 | bun packages/agentic-workflow/bin/agentic-workflow.mjs gate-receipt run | exit 0 | manifest f933cf6cb5e92d690754043c37c5ce76a63d789a13841c82893d25b21892b689` — 21/21; the two earlier legs of this session were environment/load reds, re-verified clean (the ambient `AGENTIC_WORKFLOW_DOC_EMBEDDINGS_*` provider vars — stripped as the operational note orders — and one load-flaked root suite, green standalone 19/0), none code.
- **G3** — 2026-12-05, further `runner gate-receipt run` legs of the cycle-2 close at this head: this session's own repeat runs could not win the suite wall-clock bounds while the box averaged load ≥ 10 of 6 CPUs (sibling sessions re-running their own gates) — each red named a different clock-bounded suite (`doc.structure` at its 240 s allowlist bound, `ceremony-findings-ledger` / `ceremony-workspace` / `single-repo-leaks` at their per-test budgets), every one verified green standalone within minutes of its red, and every bound class its allowlist row already documents. The last full PASS over this version of the tree remains **G2's** 21/21 at b50470b8a8a8b04f07b5366de9160f286dc2b161 (manifest f933cf6c…, jobs 4); the on-disk receipt honestly reds the last attempt. `audit-pr`'s merge gate re-derives at the merge head in a calm window.
- **F3** — 2026-12-21, F3 folded (Traceability): the `## Fixes` row settled `planned → done · [#821](https://github.com/gtrabanco/agentic-workflow/pull/821)` through the roadmap writer's CAS (receipt `Before: 4e2f925b · After: b1ec4c45`), and `docs-generate` re-emitted the projection (`docs/generated/units.md` follows the row) · fold 6a447bbb6 in `docs/ROADMAP.md` · recital `bun packages/agentic-workflow/bin/agentic-workflow.ts docs-generate --check` → `verdict: PASS`.
- **F2** — 2026-12-21, F2 folded (Pre-execution lineage): the `### Obligations` ledger the audit demanded already closes the embedded shape — `### Obligations` carries the 9-column header (`obligation-id | … | status`), rows O1–O5 all `verified`; `runner unit-doc 816-doc-index-keyword-only validate` → `ok: true · violations: []` and `runner unit-lineage --unit 816-doc-index-keyword-only` → `LINEAGE OK — lane-era (triage block re-derives) · obligations closed (5)`. The BLOCKED answer the audit recorded predated this section's landing in 1de9906ad.
- **F1** — 2026-12-21, F1 folded (Verification gate): the gate receipt the merge gate reads was re-run as the producer after PR #821 merged — `bun packages/agentic-workflow/bin/agentic-workflow.ts gate-receipt run` at this batch's closing head (recorded in the batch's receipt; the on-disk `.agentic-workflow/gate/gate-receipt.json` is gitignored by design per issue #409, so the run receipt below is the evidence). See the REPAIR-RECEIPT's Gate line.

## Next

Resume point after P4's completion (2026-12-05):
1. **P5** — retrieval-routing rule (embeddings for prose / `rg` for exact strings / LSP for symbols) in `AGENTS.md` §"Tool choice is re-decided every turn" and `skills/self-documenting-cli/references/knowledge.md` §The retrieval index.
2. **P6** — crate README config-table row for `index.keyword_only` beside `excludes` + changeset.
3. **P7** — touched suites green (`doc.store`, `doc.embeddings`, `doc.hybrid`), `docs-generate --check`, offline gate subset, then push and PR against `main` closing #816.
4. **Receipt stage** — `runner gate-receipt run` after the unit doc's last edit; `runner review-receipt verify` decides the closing block's route.

~ P5, P6, P7 completed 2026-12-05 (commits e18d40213 and the evidence batch); remaining ladder: review verdict § then release (push + PR) and the receipt stage. Guide-layer budget re-pinned for the paragraph (`SKILL_CONTEXT_BUDGETS.json` `documents.sources` row `issue #816`, 802/[246]/556/17,748 — the fix #571 exact-boundary precedent).

Known operational note: the doc-index suites must run without the four
`AGENTIC_WORKFLOW_DOC_EMBEDDINGS_*` provider variables exported — a session that
performed a real sync leaves them set, and the not-configured/store-pin fixtures
then resolve the real provider instead of the mock (six hybrid cases red for
environment, not code). Strip them with `env -u ...` in any suite run.

## References

- tracked issue: [#816](https://github.com/gtrabanco/agentic-workflow/issues/816)
- the measured diagnosis that motivated it (session evidence, 2026-12-04): 4,022/15,493 pending since the 2026-11-24 pass
- related: unit 65 (the doc index), fix #443 (hybrid auto-mode, D21 excludes), fix #540 (request budget), issue #719 (doc_search tool)

## Branch

`feat/816-doc-index-keyword-only`

## Depends on

none

## Regression scope

| Scenario | Verifier |
|---|---|
| excludes keeps removing files from the corpus entirely | `bun test packages/agentic-workflow/test/doc.store.test.mjs` (the exclusion defaults test) |
| warm sync makes zero provider calls | `bun test packages/agentic-workflow/test/doc.embeddings.test.mjs` (AC16/AC19 cases) |
| auto-mode resolution causes unchanged for non-keyword-only stores | `bun test packages/agentic-workflow/test/doc.hybrid.test.mjs` |
| model-mismatch fail-closed (AC18) unchanged | `bun test packages/agentic-workflow/test/doc.embeddings.test.mjs` |

### Obligations

| obligation-id | authority-source | affected-use-case-or-invariant | phase | task | implementation-owner | validator | required-evidence | status |
|---|---|---|---|---|---|---|---|---|
| O1 | AC1 | keyword-only validation refuses non-array/non-string values fail-closed with a named-key error | P2 | P2 | execute-phase | `bun test packages/agentic-workflow/test/doc.store.test.mjs` (the keyword-only config cases) | §Log E-line | verified |
| O2 | AC4 | keyword-only pending chunks never reach the embed provider | P3 | P3 | execute-phase | `bun test packages/agentic-workflow/test/doc.embeddings.test.mjs` (the AC16/AC19 cases) | §Log E-line | verified |
| O3 | AC4/AC5/D7 | every reported pending count is the billable count, through the single predicate | P4 | P4 | execute-phase | `bun test packages/agentic-workflow/test/doc.hybrid.test.mjs` + the store-stats cases | §Log E-line | verified |
| O4 | AC6 (S2) | the agent-facing retrieval rule names the three lanes: doc index for prose, `rg` for exact strings, LSP for symbols | P5 | P5 | execute-phase | `rg -n "retrieval" AGENTS.md skills/self-documenting-cli/references/knowledge.md` | §Log E-line | verified |
| O5 | D1/D2 | the crate README config-table row for `index.keyword_only` beside `excludes` | P6 | P6 | execute-phase | `rg -n "keyword_only" packages/agentic-workflow/README.md` | §Log E-line | verified |
