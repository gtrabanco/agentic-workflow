# Pre-spec 2026-12-14-976-telemetry-corpus-fold

```text
pre-spec@1
id: 2026-12-14-976-telemetry-corpus-fold
request: "Fold umbrella 2026-12-14: the telemetry corpus family (946/948/949 closed not-planned into this unit) — one shared design pass, three slices: telemetry-sample@3 per-phase attribution, usage-corpus backfill through the #624 merge, and the elapsed-time rollup carrier + retention decision. (issue #976, body read verbatim via gh issue view 976; slices' bodies via gh issue view 946/948/949)"
shape: feature
elicitor: glm
implementer: glm
same-family: solo authoring session — one family ran the whole lane, no second family available
questions: three design-tier questions stay open by the issues' own framing (the per-phase row discriminator, the backfill merge's write policy, the rollup's carrier) — they belong to DESIGN.md's batched ask, not here; every checklist row below is answered by the requests, the tree or the docs
```

| field | value | provenance | receipt |
|---|---|---|---|
| user-scenario | A per-phase corpus: `telemetry query --phase <p>` answers only that phase's rows with each row's own counts; a backfilled historical corpus answers usage questions (subcommands/skills/tools/mcps) for sessions predating the enable date where the transcript honestly allows; an elapsed rollup a consumer can address by name with provenance instead of re-deriving per reader | request | issues #946 §AC3, #948 §AC2, #949 §AC2 |
| non-goals | bounded: Web UI over the data layer (#855's kept-deferred Future row, restated in all three slices), git-history attribution registration (#976 §Out of scope), historical per-phase backfill from transcripts (#946 §Out of scope → owned by slice 2), any sample-schema change from slice 3 (#949 §Out of scope), live-session corpus changes (#948 §Out of scope) | request | issue #976 §Out of scope + each slice's §Out of scope |
| observation | the three slices' gates: per-phase rows emitted with their own counts (accumulator suite red-first), query per-phase filtering with sums counting only that phase, backfill idempotent through the merge with live rows kept and absence staying `null`, the named aggregate agreeing with the read-time derivation, no sample schema change from slice 3, spine fields still non-nullable/non-disableable, `bun scripts/local-gate.mjs` exit 0 at close | request | the four issues' §Acceptance criteria |
| lane-collision | PR #962 (fix 937 secret-scan) open on a separate worktree touching `packages/agentic-workflow/src/config.ts` + `docs/workflow/CONFIG.md` + `skills/init-workspace/SKILL.md`; this unit plans no config keys and does not touch those paths — no collision; no other open PRs | repository | `gh pr list --state open` → #962 only, checked 2026-12-14 |
| reversibility | yes — reverting the branch's own diff restores the one-row-per-session accumulator, the corpus cells' `null` writers, and the query engine's read-time-only derivation; no data migration runs at merge; the ledger grammar change is prefix-compatible by construction | repository | issues #946/#948 §Out of scope (no in-place rewrite of written rows) + the planned touch set (accumulator, reconstruct corpus cells, query engine, schema) |

## Verify-before-designing receipts (the family's IR10 items)

- The `phase` field exists on `telemetry-sample@2` and is in `TELEMETRY_NULLABLE_FIELDS`' complement — the per-phase widening changes row count, not the field list; #946's "widens additively at the row level" is the row-shape statement, and the schema `$id` decision is the design pass's to record honestly.
- The sink dedup guard keys on `sessionKeyOf(source)` (session id only): two per-phase rows of one session would collide under a source spelling that keeps the raw session id — the discriminator decision must state the key change explicitly.
- The #624 merge dedups by session id and skips existing rows; #948's "a live row never overwritten" is already true for live rows, so the open policy is what happens to an *existing reconstructed row's* null cells — in-place idempotent fill vs write-time-only.
- `mcps` honesty: the machine census (373 transcripts, 2026-12-14) shows `mcp__<server>__<tool>` never appears as an executed toolCall/toolResult name — only in system-section tool catalogs, which are an offer, not an observation. The design pass records the verdict per cell; the census evidence is `sources.md` INV rows.
- `subcommands`/`skills`: slash-command dispatches are not persisted as entries; runner-door `agentic_workflow_run` calls are persisted with subcommand+args; skill-command sessions show `<skill name="X">` in the first user message when the skill opened the session. Partial derivability is the honest answer the design records.
- `query.mjs`'s own comment names the tension: a stored rollup would be a second truth unless the derivation re-derives it — #949's carrier decision must name who rebuilds and when, or shrink to read-time.
