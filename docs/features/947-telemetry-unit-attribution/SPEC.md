---
# Uncomment and set the keys the unit needs; until type/scope are set, the readers fall back to the folder
# (type) and to the requirement count (scope).
type: feature
scope: medium
# ac-hash: 637e1a1add2839d7ee8fd811bc6f2d208fc8e4ba61e1b3ccefb3c31c1475463b
roadmap_summary: unit attribution for reconstructed telemetry samples from git history — the design pass decides the attribution source and its honesty bar; absence stays `unit: null`
---

# 947 — telemetry-unit-attribution

> One-line: attribute reconstructed historical telemetry samples to their unit from the evidence a past session honestly carries, where the evidence allows — never a guess.

```text
doc-provenance@1
written_by: agentic-workflow@5.0.2
schema: @gtrabanco/agentic-workflow-schema@5.0.2
format: unit-doc@2
grammars: {"findings-table":1,"log-kind":1,"obligations":1,"unit-doc":1}
created_by: {"tool":"pi","model":{"name":"GLM","version":"5.3 Flash"},"reasoning_effort":"high"}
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

**S1 — Attribute reconstructed samples to their unit from honest evidence.**
> Attribute reconstructed historical telemetry samples to their unit from git history. #624 S5 said "do NOT implement full unit attribution from git history (future work)"; #855 shipped the reconstruction that carries `unit: null` by the same reasoned absence, and registered this as its Future. This unit owns the design question the Future row names: whether the transcripts (or the checkout's git history) can honestly yield the unit a past session worked on, and if so, the attribution rule.

**S2 — The rule lands where the design puts it, never a second truth.**
> The attribution rule lands where the design puts it (reconstruct.mjs at write time, or query time as a derived view) — never stored as a second truth the sources contradict.

**S3 — Absence stays absence, provenance says which source answered.**
> Absence stays absence: a session the evidence cannot attribute carries `unit: null` (never a guess), and the row's provenance says which source answered.

**S4 — The suite set beside each change, red-first.**
> The suite set beside each change, red-first.

## Impact

- **Consumers of the deliverable:** `telemetry query --by unit` and `telemetry export` (packages/agentic-workflow/src/telemetry/query.mjs, export.mjs) read the corpus the reconstruction feeds; today the reconstructed rows group as `(unnamed)`. Attribution makes the group report honest without touching the query engine.
- **What this unit consumes:** the reconstruction's transcript reader (packages/agentic-workflow/src/telemetry/reconstruct.mjs — the sole writer of reconstructed rows), the sample's spine fields (`unit`/`observed`/`source`, packages/agentic-workflow-schema/src/telemetry.ts) and the live writer's own unit-resolution precedent (`unitFromCommand`, packages/pi-agentic-workflow/src/session-telemetry.ts).
- **What stops being true:** `reconstruct.mjs`'s header rule "the module reads no git history and attributes no unit (S5)" — lifted exactly where the design pass proves an honest evidence source; the header text and `test/telemetry-reconstruct.test.mjs`'s null-unit assertions are updated in the same change, never left contradicting the code.
- **Provenance distinction (issue risk 2):** a reconstructed row keeps `source: pi:reconstruct=<id>` regardless of attribution — the distinction from a live `pi:session=<id>` row is never blurred; attribution fills `unit` only.
- **Ask before touching live:** the live writer's unit vocabulary (`docs/features|fix/<NN-slug>` directory names) is the shared namespace the rule resolves against — the census source is a design decision recorded in this unit's `decisions.md`, and #948/#949 share the transcript-evidence question (soft-related, no PR stacking).

## Surfaces

- packages/agentic-workflow
- docs

## Integration surfaces

| Surface or consumer | Wiring this unit delivers | Status |
|---------------------|--------------------------|--------|
| `telemetry reconstruct write` receipt | the receipt reports, per attributed row, which source answered (the provenance the row carries) | planned |
| `telemetry query --by unit` | attributed reconstructed rows flow into the existing group key with no engine change | planned |
| #948 usage-corpus backfill / #949 elapsed rollup | the shared design pass's transcript-evidence verdict is recorded in this unit's `decisions.md` for those units to cite | planned |

## Non-functional requirements

| Requirement | Applies to | Status |
|-------------|-----------|--------|
| error states | the attribution resolution refuses (or attributes nothing) on ambiguous evidence — never guesses | planned |
| observability | the reconstruction receipt names the attribution source per row and the count left unattributed | planned |
| security-by-default | no new data leaves the machine; the transcript evidence read is the local store the module already reads | planned |
| i18n-and-copy | n/a — no user-facing copy surface | n/a |
| a11y | n/a — no UI surface | n/a |

## Retirements

Strictly additive over the reconstruction: no surface, token or contract is removed. The one prose rule narrowed — `reconstruct.mjs`'s header "attributes no unit" — is replaced by the attribution rule's own statement in the same file, not deleted: the refusal survives narrowed to what the evidence cannot answer. The computed inventory receipt (`runner residual-classify --inventory --base <rev>`) is recorded at plan time.

## Non-goals

- Per-phase attribution inside a live session — its own registered follow-up (#946).
- Usage-corpus backfill (`subcommands`/`skills`/`tools`/`mcps`) — #948's; this unit may share the design pass without stacking PRs.
- Rewriting already-written rows in place; a re-derivation goes through the documented re-reconstruction path (`telemetry reconstruct write`).
- Any attribution the evidence cannot honestly support — the #624 S5 refusal is the floor.

## Acceptance criteria

Induced from the issue's scenarios (owner answers, issue #947 §Acceptance criteria — the request's own cut, each command-verified):

- **AC1** — the design pass records the attribution rule, its evidence source, and its honesty bar (what it refuses to guess), with the decision in the unit doc (`decisions.md` D1 + `sources.md`).
- **AC2** — a reconstructed sample whose evidence names a unit carries that unit; one whose evidence does not carries `unit: null` (reconstruction suite, red-first).
- **AC3** — `telemetry query --by unit` on a reconstructed-and-attributed corpus answers attributed groups without inventing a rollup store.
- **AC4** — all existing suites pass; `bun scripts/local-gate.mjs` exits 0 at close.

## Risk tier

- **Tier** — `standard` · **Task Size** — understood + contained risk + resumable from diff (verdict recorded in the unit's Log: `runner ceremony tier classify` on the empty branch diff, 2026-12-14)
- **Named high-risk item** — none — not a high-tier unit

## Future

- 2026-12-14 · open — *Per-phase attribution inside a live session* — the issue names it "its own registered follow-up"; tracked as #946.
- 2026-12-14 · open — *Usage-corpus backfill (subcommands/skills/tools/MCPs)* — the issue names it "its own registered follow-up"; tracked as #948; shares this unit's design pass if the transcript-evidence question overlaps.

## Future cost

- Every future writer of reconstructed rows must keep the attribution rule's single home (the design's decision) — a second writer re-deriving attribution differently is a second truth; who it binds: any unit touching `packages/agentic-workflow/src/telemetry/reconstruct.mjs`.
- The `pi:reconstruct=<id>` vs `pi:session=<id>` provenance distinction must survive every future sample widening; who it binds: the schema package's telemetry module owners.

## Applicable tests

- `packages/agentic-workflow/test/telemetry-reconstruct.test.mjs` — extended red-first for the attribution rule (an evidenced sample carries its unit; an evidence-less one carries `unit: null`).
- `packages/agentic-workflow/test/telemetry-query.test.mjs` — a reconstructed-and-attributed corpus answers `--by unit` groups (AC3's surface).

## Known pre-existing issues

- `session-ambiguity` degradation reported by `runner memory probe` (2026-12-14) — affects does-not-affect (memory bookkeeping only; recorded in Evidence per the probe's instruction).

## Tasks

- P1 — the red-first suite: attribution cases in `packages/agentic-workflow/test/telemetry-reconstruct.test.mjs` — a session whose evidence names one worktree carries that unit; a unit-doc WRITE session carries its unit; a read-only mention attributes nothing; a multi-unit session stays `null`; an evidence-less session stays `null`; `source` keeps the `pi:reconstruct=` prefix on an attributed row (validator: `bun test packages/agentic-workflow/test/telemetry-reconstruct.test.mjs` exits 1 red on the missing rule)
  (Implements: S1, S3, S4)
  - Relevant files: packages/agentic-workflow/test/telemetry-reconstruct.test.mjs, packages/agentic-workflow/test/fixtures/telemetry-reconstruct/sessions
- P2 — implement the attribution rule in `reconstruct.mjs` at write time: read the transcript's own tool calls, collect worktree evidence and unit-doc write evidence, resolve against the target tree's real unit census, ambiguity → `null`; record the provenance of the answer in the receipt (validator: `bun test packages/agentic-workflow/test/telemetry-reconstruct.test.mjs` exits 0 green, red cases now pass)
  (Implements: S1, S2, S3)
  - Relevant files: packages/agentic-workflow/src/telemetry/reconstruct.mjs
- P3 — verification: the full local gate (validator: `bun scripts/local-gate.mjs` exits 0)
  (Implements: S4)
- P4 — release settle: after the PR exists, settle the roadmap row via the crate's writer (`runner roadmap rowUpsert`, status `done · [#N](<pr-url>)`, every other cell preserved) (validator: `runner roadmap-settle` exits 0)
  (Planned consumer: docs/ROADMAP.md § Features row 947)
  - Relevant files: docs/ROADMAP.md

## Triaged steps

```text
TRIAGE — 947-telemetry-unit-attribution (feature)
Steps: research, design, plan, implement, tests, evidence, review, docs, release
Tiers: research: cheap, design: strong, plan: cheap, implement: cheap, tests: strong, evidence: strong, review: strong, docs: cheap, release: strong
Skipped: none
Budget: strong
Fused: design + plan — one investigate→orient→ask→decide pass, carriers separated (activity-fusion@1)
relay: bootstrap-needed — no packet at .agentic-workflow/relays/947-telemetry-unit-attribution
relay-seam: ask (relay.seam; absent = ask) — the question stays open
relay-next: create .agentic-workflow/relays/947-telemetry-unit-attribution/ (charter → docs/features/947-telemetry-unit-attribution/SPEC.md) · ASK the owner: relay legs, or inline `/execute-phase 947-telemetry-unit-attribution P1` · STOP for the answer · on "relay" set `State: Active` in .agentic-workflow/relays/947-telemetry-unit-attribution/status.md then dispatch_relay(packet: ".agentic-workflow/relays/947-telemetry-unit-attribution", leg: "1") as the final action · legs: 2 = 1 phases + 1 coherence review
```

Paste record: block pasted verbatim from `runner unit-route --triage 947-telemetry-unit-attribution` (2026-12-14); the relay hand-off question routes to the owner at the plan→execute boundary.

### Planning evidence

Ledger embedded (S unit-sized): the design claims land in the unit folder's `sources.md` (INV-001…014) and stay there; this table carries only the plan's delta claims.

| id | claim | source | provenance | certainty |
|---|---|---|---|---|
| PE-001 | The suite's fixture harness writes transcripts with a `<PROJECT>` placeholder joined to a throwaway root — new attribution fixtures follow the same pattern | `packages/agentic-workflow/test/telemetry-reconstruct.test.mjs:42-58` | repository | confirmed |
| PE-002 | `reconstructRecord(transcriptPath)` is the pure mapping a new attribution helper composes with — the unit field is assigned at the single site `reconstruct.mjs:353` | `packages/agentic-workflow/src/telemetry/reconstruct.mjs:285,353` | repository | confirmed |
| PE-003 | The `telemetry-reconstruct@1` write receipt is the provenance surface the issue's S3 names — attribution answers extend that receipt, not a new one | `packages/agentic-workflow/src/telemetry/reconstruct.mjs:619-641` | repository | confirmed |
| PE-004 | The transcript tool-call shape to read: assistant `message.content[].type=="toolCall"` with `name`/`arguments` — the same store the module already reads line by line | probe of a live transcript (2026-12-14, INV-006) | version-pinned doc | confirmed |

### Obligations

| obligation-id | authority-source | affected-use-case-or-invariant | phase | task | implementation-owner | validator | required-evidence | status |
|---|---|---|---|---|---|---|---|---|
| O1 | S3 (issue #947 §In scope: "Absence stays absence") | a session the evidence cannot attribute carries `unit: null`, never a guess | P1 | P1 | execute-phase | attribution suite row asserts the evidence-less sample stays `unit: null` — `bun test packages/agentic-workflow/test/telemetry-reconstruct.test.mjs` exits 0 | the suite's `attribution: an evidence-less session stays null` case (E7) | verified |
| O2 | S3 (issue #947 risk 2: provenance distinguishability) | a reconstructed row keeps `source: pi:reconstruct=<id>` regardless of attribution — never rewritten to look live | P1 | P1 | execute-phase | the reconstruct suite asserts `source` keeps the reconstruct prefix on an attributed row — same suite exit 0 | the suite's `attribution: an attributed reconstructed row keeps its reconstruct prefix, and conflict refuses` case (E7) | verified |
| O3 | S1 (issue #947 §In scope: honesty bar) | the rule refuses ambiguous evidence instead of attributing it — the refusal is observable behaviour, recorded in the design decision | P1 | P1 | execute-phase | the design's honesty bar names the ambiguous case and the suite or the receipt pins it — exit 0 | the suite's `attribution: a session naming more than one unit stays null` case (E7) + `decisions.md` D1's honesty bar | verified |

## Findings

| id | S# / file:line | axis | severity | impact | class | route |
|---|---|---|---|---|---|---|

## Log

- **L1** — 2026-12-14, the request, verbatim:
  ```
  NEW FEATURE: unit attribution for reconstructed telemetry samples from git history — issue #947 (read via gh issue view; goal/why/in-scope/out-of-scope/AC as its body carries them)
  ```
- **E1** — 2026-12-14, `runner ceremony tier classify` · exit 0 · `tier: standard`, reason `the change names no path, so nothing proves it inert — fail closed upward` (empty-change, pre-implementation read)
- **E2** — 2026-12-14, `runner unit-route --triage 947-telemetry-unit-attribution` · exit 0 · 9 steps, none skipped, budget strong, design+plan fused; relay bootstrap-needed (packet absent) — block pasted verbatim into Triaged steps
- **E3** — 2026-12-14, transcript census (one-time script over `~/.pi/agent/sessions/*.jsonl`, no content recorded) · exit 0 · 187 sessions: 96 with a `.worktrees/<name>` token, 142 with a `docs/(features|fix)/<NN-slug>` token, 36 with neither — receipts in sources.md INV-007/008/013
- **E4** — 2026-12-14, `runner charter state --guide AGENTS.md --slots "Active objective,Standing requirements"` · exit 0 · both slots `slot absent` — degraded read recorded (INV-011), no objective invented
- **E5** — 2026-12-14, `runner needs-input docs/features/947-telemetry-unit-attribution` · exit 0 · `Open questions: 0 · Pending: none` — Q1 closed by D1 (A+ rule)
- **E6** — 2026-12-14, P1 red-first commit `13cd3436b` — `bun test packages/agentic-workflow/test/telemetry-reconstruct.test.mjs` · exit 1 · 25 pass / 3 fail: `attribution: a session whose own commands name one worktree carries that unit`, `attribution: a unit-doc WRITE session carries its unit`, `attribution: the write receipt reports the attribution source per row and the unattributed count` (the rule did not exist yet); the refusal cases (read-only, multi-unit, evidence-less, unknown-unit) already passed because the absent rule attributes nothing
- **E7** — 2026-12-14, P2 green commit `bc9d25f4a` — `bun test packages/agentic-workflow/test/telemetry-reconstruct.test.mjs` · exit 0 · 28 pass / 0 fail
- **E8** — 2026-12-14, `bun test packages/agentic-workflow/test/telemetry-query.test.mjs` · exit 0 · 11 pass / 0 fail — AC3: `a reconstructed-and-attributed corpus answers --by unit without a rollup store` (the attributed reconstructed row forms `424-attribution-honesty`; the unattributed one stays `(unnamed)`; no rollup file invented)
- **E9** — 2026-12-14, `bun test packages/agentic-workflow/test/runner.exports.test.mjs` · exit 0 · 8 pass / 0 fail — the `.d.mts` twin projects the two new exports (`unitCensus`, `attributionOf`) and the `attribution` field of `reconstructProject`
- **E10** — 2026-12-14, `runner diff-guard --base e18a41efb --unit 947` · exit 1 · `DIFF-GUARD BREACH — 947` / `Lines: 664 > 400 · Files: 18 > 8` — the range is the whole unit lane (design docs + packet + the two phase commits); exception recorded in `decisions.md` D2, nothing shrunk, `--max-lines` never raised
- **E11** — 2026-12-14, `bun scripts/local-gate.mjs --only crate-suite-bun,crate-suite-node` · exit 0 · 2 steps in 527s — the crate suite is green on bun and node (reconstruct, query, exports and every sibling suite)
- **E12** — 2026-12-14, docs step (leg 2) — `docs/workflow/TELEMETRY.md` created as D1's cross-unit promotion home (the attribution rule, its honesty bar, its single executable owner, the receipt/query surfaces); indexed in `docs/workflow/README.md` and `AGENTS.md`'s deep references; declared in the `**Decision records:**` slot (`runner decision-promotion .` → `verdict | clean`, D1 now `cross-unit`); `docs/workflow/SKILL_CONTEXT_BUDGETS.json` re-pinned (TELEMETRY.md 83 / 1,106; AGENTS.md 834 / 18,687 after the two index rows) — `runner skill-context --documents` → `ok: true`; the reading-coverage ledger rowed both new files (`bun test scripts/reading-coverage.test.mjs` 6/0); `packages/agentic-workflow/README.md`'s `telemetry reconstruct` paragraph now names the attribution rule (the old "never attributes a unit" sentence deleted); `.changeset/947-telemetry-unit-attribution.md` added so the version-parity content gate passes
- **E13** — 2026-12-14, `bun scripts/local-gate.mjs` (leg 2) · exit 0 · every step green (root-suite, schema-build, crate-suite-bun, crate-suite-node, version-parity-content, docs-generated-projection and the rest) — AC4 met at close
- **E14** — 2026-12-14, P4 release: branch `feat/947-telemetry-unit-attribution` pushed (`154fd5853`, pre-push gate PASS), PR [#964](https://github.com/gtrabanco/agentic-workflow/pull/964) opened (`Closes #947`), `runner roadmap docs/ROADMAP.md rowUpsert` set row 947 `done · [#964](…)` (every other cell preserved), `runner roadmap-settle --root .` → `verdict: PASS`, `violations: 0`

## Next

Final review (relay attempt 1) is the remaining gate; implementation, evidence, docs and release are done. The PR #964 is open against main.

## References

- Issue [#947](https://github.com/gtrabanco/agentic-workflow/issues/947) (this unit; `Closes #947`)
- PR: [#964](https://github.com/gtrabanco/agentic-workflow/pull/964) · Branch: `feat/947-telemetry-unit-attribution` · Commit: `154fd5853` (the docs step; the phase commits `13cd3436b` red, `bc9d25f4a` green, `06c403029` evidence)
- Issue [#855](https://github.com/gtrabanco/agentic-workflow/issues/855) / PR [#950](https://github.com/gtrabanco/agentic-workflow/pull/950) — blocked-by, satisfied (closed 2026-12); the reconstruction and the query engine this unit feeds
- Fix unit `docs/fix/624-reconstruct-telemetry-from-pi-transcripts/` — S5's recorded refusal, the floor this unit may only lift where evidence is honest
- Roadmap rows #946/#948/#949 — the shared Future sweep (soft order, no PR stacking)
- docs/workflow/WORKTREES.md — the worktree namespace law the attribution evidence may read
