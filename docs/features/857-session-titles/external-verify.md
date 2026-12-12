# External verify — 857-session-titles

Date: 2026-12-07 (UTC) · read-only verification of the branch's change (PR #860) · no commit, no push, no branch, no forge mutation; this receipt is left uncommitted for the owner.

```text
EXTERNAL VERIFY — base: add640235 · head: 404522010
Blockers: 2 — each: file:line, reproducer, base-vs-head evidence → B1, B2 below
Advisories: 7 — each: file:line, why advisory → A1–A7 below
Sibling sweep: list — B1 (docs/workflow/CONFIG.md:348); otherwise clean
Completeness: S1–S8 resolved (P1–P5, every validator re-ran green here); O1–O11 all verified | open ids: none
Spot check: bun test packages/pi-agentic-workflow/test/session-titles.test.mjs → match
Verdict: NEEDS-DECISION (2 open blockers)
```

## Blockers

**B1 — `docs/workflow/CONFIG.md:348` — surviving old-truth count.**
- Claim: "The extension registers ten of Pi's events".
- Reproducer: `rg -o 'pi\.on\("[a-z0-9_]+"' packages/pi-agentic-workflow/src/extension -g '*.ts' | sed 's/.*"\(.*\)"/\1/' | sort -u | wc -l` → **12 at head**; the `pi-event-reliability@1` matrix now carries 12 event rows (gate `event-reliability-matrix.test.mjs` 6/0 confirms source == matrix).
- Base-vs-head: at `origin/main` (add640235) the same count is **10**, so the sentence was true at base; the change adds `before_agent_start` and `session_info_changed` listeners (`src/extension/session-titles-wiring.ts:107,125`) plus their two rows (`docs/workflow/CONFIG.md:377-378`) and never updates the count. Stability: quiet at base, fires only on this diff's own listener additions. No gate reads the sentence (root suite 153/0 green at both heads).
- Smallest action: reword `CONFIG.md:348` to twelve, or drop the numeral (route: `/aw-local-apply`).

**B2 — `docs/workflow/CONFIG.md:377` — documented effect that never occurs.**
- Claim (session_info_changed effect cell): "a raw `<skill …>` name is replaced with `Skill: <name>` **(or the lane title already composed)**".
- Reproducer (own probe over head `dist/`): register the wiring; compose `unit-lane 857-session-titles: implementing phase 2` (owned); emit `session_info_changed` with a raw block name → observed write `Skill: audit-pr`, never the composed lane title. Root cause: `session-titles-wiring.ts:129` `repairSkillBlockTitle(name) ?? desired` is unreachable — `isSkillBlockTitle(name)` (line 125's guard) implies `repairSkillBlockTitle(name)` is defined, so `desired` never wins.
- Base-vs-head: at base no wiring and no such row exist → the claim cannot fire (quiet). Change-caused.
- Smallest action: drop the parenthetical from the cell, or prefer `desired` when the wiring owns the title at `session-titles-wiring.ts:129` (route: `/aw-local-apply`).

## Advisories

- **A1 — `docs/features/857-session-titles/SPEC.md:110`** — Impact says the base claim was "the nine events it lists"; base `CONFIG.md:348` says **ten** (base matrix: 10 rows). Misstates base bytes; narrative only.
- **A2 — `SPEC.md` Obligations O6 validator cell** — written `rg -c '@earendil-works\|streamSimple\|modelRegistry' …`; under rg `\|` is a literal pipe, so the cell as written exits 1 even if the engine imported a provider (vacuous). Established markdown-table convention here (precedents: features/394:88, fix/370:202, features/632:73). The unescaped AC-S4 form was run and genuinely returns exit 1 — the property holds.
- **A3 — `packages/pi-agentic-workflow/src/session-titles.ts:91-95`** — `SKILL_BLOCK` is not `^`-anchored, so a prose prompt *containing* a complete skill block parses as an invocation (probe: `"What does this mean?\n<skill name=\"foo\" …>\n</skill>\nThanks"` → `{name:"foo", args:"Thanks"}`), contradicting the module's own comment ("a prompt that merely quotes a block and continues is not an invocation") and Pi's anchored parser (`agent-session.js:64`). Effect bounded by the ownership guard (an operator name is never overwritten); advisory.
- **A4 — `src/session-titles.ts:36,107` (clip at `MAX_TITLE_LENGTH` 60)** — can sever the lane-title grammar: real slug `854-batch-scheduler-serialize-file-overlap` (42) clips to `unit-lane …: implem`; a slug ≥ 50 clips before the colon, so `parseSessionTitle` returns null and a resumed session loses its unit (AC-S8's "reads back still parses" fails on that class). No current repo slug reaches 50; the 60-char budget is declared.
- **A5 — `SPEC.md:175,270` (E7) and PR #860 body** — record `1251 pass, 6 fail` with the embedding env exported; here the identical command answers **1252 pass, 6 fail** (1258 tests total, exit 1). The six failure names match the record exactly and reproduce at base `f3de4dec2` (24 pass / 6 fail on the two embed files at both sides) — only the pass count is off by one.
- **A6 — `src/session-titles.ts:98,174-186`** — `isSkillBlockTitle` matches a name that merely *contains* `<skill name="`, so a readable name with such a tag is overwritten (`'My notes about <skill name="batch-scheduler" location="x"> docs'` → `Skill: batch-scheduler`) although S1/AC-S1 scope the repair to a name that *is* the block. Exotic `/name` input.
- **A7 — `SPEC.md:281` (`## Next`)** — still says "six commits over `main`"; the branch carries 15 (journal fragment 2026-12-07T00:43:49Z supersedes with 14). Narrative hand-off superseded by the unit's own Log and the journal; not a contract, validator or behavior surface.

## Declared verification commands (re-run here)

| command | observed |
|---|---|
| `bun test packages/pi-agentic-workflow/test/session-titles.test.mjs` | exit 0 · 25 pass, 0 fail (E1) |
| `rg -c '@earendil-works\|streamSimple\|modelRegistry' packages/pi-agentic-workflow/src/session-titles.ts` (AC-S4 unescaped form) | exit 1 · no match (E2/O6) |
| `bun test packages/pi-agentic-workflow/test/event-reliability-matrix.test.mjs` | exit 0 · 6 pass, 0 fail (E3/O8) |
| `rg -c '^## Session titles' packages/pi-agentic-workflow/README.md` | exit 0 · 1 (E4/O9) |
| `rg -c 'registerSessionTitles\(pi\)' packages/pi-agentic-workflow/src/extension/index.ts` | exit 0 · 1 (E5/O10) |
| `bun test packages/pi-agentic-workflow/test/alias-coverage.test.mjs` | exit 0 · 16 pass, 0 fail (E6) |
| `bun run test` in `packages/pi-agentic-workflow` with `AGENTIC_WORKFLOW_DOC_EMBEDDINGS_*` exported | exit 1 · 1252 pass, 6 fail — the six named in E7, identical at base `f3de4dec2` (E7, count drift = A5) |
| same with those variables unset | exit 0 · 1258 pass, 0 fail (E7) |
| `bun scripts/run-root-suite.mjs` | exit 0 · 153 PASS, 0 FAIL — run twice, at `ee8c62b52` and at `404522010` (E8/G1) |
| `bun packages/agentic-workflow/bin/agentic-workflow.mjs unit-lineage --unit 857-session-titles` | exit 0 · LINEAGE OK, obligations closed (11) (P4) |
| `bun scripts/docs-generate.mjs --check` | exit 0 · verdict PASS, roadmap unchanged |
| `bun scripts/lint-changeset.mjs` | exit 0 · all changesets ok (P5) |
| `bun packages/agentic-workflow/bin/agentic-workflow.mjs ceremony tier classify --base main` | `tier: standard`, `reason_kind: executable-content`, `signals: []` (matches SPEC) |
| red-first: `bun test test/session-titles.test.mjs` at `7690782c9` (mktemp archive) | exit 1 · 0 pass / 1 fail / 1 error — `src/session-titles.ts` absent (P1's red) |
| own S# probes (P1–P12, mktemp, over head `dist/`) | mixed-case `Skill: PDF`; `--from-issue/--fix 857` → `unit-lane #857: starting`; `P10` → `implementing phase 10`; half-API host registers no listener; throwing reader still names; resume re-entry → `plan`; full-XML name repaired — see A3/A4/A6 for the three that deviate |

## Disclosures

- The tracked tree was never written: `git status --porcelain` empty before and after every step; the only live-tree writes were gitignored build outputs (`dist/`, bundled `skills/`) produced by `tsc`/`bundle:skills`. Base- and red-side attribution ran in `mktemp -d` archives (`git archive`), removed after use. No commit, push, branch, `gh` mutation or file edit of the change was performed; this receipt is the single file written, and it is uncommitted.
- Head moved once during the run: a concurrent session committed the journal fragment `404522010` on top of `ee8c62b52` (PR #860's head is `ee8c62b52`). The root suite was re-run green at `404522010`; no code, doc or contract byte differs between the two heads.

---

## Correction batch addendum — 2026-12-07 (append-only)

Owner order (verbatim): "Apply to this repository: triage and fix those that deserve to fix but understand the context before fix and check you haven't broke another different thing, if you have done, start the loop again until you fixed full symbol/related stuff" — routed by protocol §0 as `fix findings`, one batch under the §9 bounds.

**Disposition per finding**

| finding | disposition | carrier |
|---|---|---|
| B1 | fixed — `docs/workflow/CONFIG.md:348` now reads 12, equal to the derived listener set, pinned by the O13 case | `67d67ad0` |
| B2 | fixed — `session-titles-wiring.ts` restores the composed title when the wiring owns it (the authored `?? desired` path made reachable); the matrix cell is now true | `67d67ad0` |
| A1 | fixed — the Impact sentence says ten events, the base's own count | `07414a1f2` |
| A2 | fixed — the O6 cell runs the non-vacuous `-e` chain (E9), so the validator can fail | `e26cbf27` |
| A3 | fixed — `SKILL_BLOCK` is `^`-anchored where Pi puts the block (O14) | `67d67ad0` |
| A4 | **wontfix with reason** (D4) — every in-budget clip fix trades either the read-back unit or the declared 60-char budget, and no real unit slug reaches the colon-losing length; a dated `## Future` re-trigger carries it | SPEC `## Future` |
| A5 | fixed — E12 re-measures the suite (1256/6 with the embedding env, 1262/0 without) and the Known-issues bullet now carries those numbers; E7 stays as frozen history | `07414a1f2` |
| A6 | fixed — `SKILL_BLOCK_TITLE` is `^`-anchored, so a readable name that merely contains a tag is left alone (O14) | `67d67ad0` |
| A7 | fixed — `## Next` no longer pins a commit count | close commit |

**Blockers-only recheck (§9), on the corrected tree at `07414a1f2`**
- B1: prose count `registers (\d+) of Pi` → 12; distinct `pi.on("…")` events in `src/extension/` → 12; O13 case green.
- B2: probe — an owned `unit-lane 857-session-titles: implementing phase 2` followed by a foreign raw-XML `session_info_changed` restores the lane title (two writes, no loop); O12 case green.
- Touched obligation validators, foreground: `bun test …/session-titles.test.mjs` → 28 pass, 0 fail; `bun test …/event-reliability-matrix.test.mjs` → 7 pass, 0 fail; O6 `rg -c -e …` → exit 1; O9/O10 counts → 1/1; `unit-doc 857-session-titles validate` → `ok: true`; `docs-generate --check` → PASS; `lint-changeset` → ok; `check-skill-context` and `--documents` → PASS; `bun scripts/run-root-suite.mjs` → exit 0, 153 PASS, 0 FAIL (G2, at `07414a1f2`).
- Differential: session-titles suite 25/0 at `404522010` → 28/0 here; event-reliability 6/0 → 7/0 — the deltas are exactly the asked-for corpus cases.
- Load-class disclosure: root-suite runs 1–2 reded only `scripts/corpus-delta-check.test.mjs` with `git archive … failed (null)` spawn failures; the same red reproduces at the pre-batch head `404522010` under the same load in a scratch worktree (different sha each time) — environmental, not change-caused; the suite alone is 31/0 and run 3 is green.
- New finding opened by the batch: none.

The verdict line above stands until the owner re-verifies; this addendum records the batch, it is not a new verdict.

### A4 landed — 2026-12-07 (owner order, same batch)

Owner order, verbatim: "Arregla A4". Superseding D4's wontfix (D6): the fix keeps every declared contract — the 60-character budget still clips `Skill:` titles, a lane title is never cut through its unit or step, and `parseSessionTitle` round-trips the full unit (obligation O15, `verified`). Frozen-failure corpus red at `e328f81d` (28 pass / 1 fail), green at `5a365dc4` (29 / 0; package suite 1263 / 0 scrubbed, 1257 / 6 with the embedding env — same six); root gate 153 / 0 at `5a365dc4` (G5). The `## Future` re-trigger is withdrawn. **A4: fixed.**
