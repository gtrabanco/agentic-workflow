# External verify — fix/1004-nan-preset-recut

Owner-supplied external verification, full verdict (no prior `EXTERNAL VERIFY`
receipt exists for this unit). Read-only run: no commit, no push, no branch
creation, no forge mutation, no edit to any file the change ships — this
receipt is the only file this run wrote, and it is left uncommitted (committing
it belongs to the implementer). Base-side evidence came from committed SHAs via
`git show <sha>:<path>` and one full base-tree copy in `mktemp -d` scratch
(removed after); behavioral probes ran against the live tree read-only
(imports and greps — `derive-model-facts` write modes were never invoked,
only its `--check`; `journal` only via `--check`; `docs-generate` only via
`--check`). The live tree was never mutated (`git status` clean before and
after). A concurrent session committed `8de925b51` mid-run (one journal
fragment, docs-only, +7 lines); head is re-bound to it and no executable
surface moved between `f7b2014ae` and it — every result holds for both heads.

```text
EXTERNAL VERIFY — base: 908a05bf1fd92ec248a12f033a38446491f193db · head: 8de925b51d6cd494a6837569d9f38d3be4590d4e
Blockers: 3 — B1 `docs/fix/1004-nan-preset-recut/planning-obligations.md:10` (O1) and `docs/fix/1004-nan-preset-recut/SPEC.md:315` (P1): the declared validator `bunx @gtrabanco/agentic-workflow@5.1.0-canary.20261215.1 unit-doc validate docs/fix/1004-nan-preset-recut/SPEC.md` exits 2 (`EDIT REFUSAL — Unknown unit-doc operation: docs/fix/…SPEC.md`) through the pinned pin and through `packages/agentic-workflow/bin/agentic-workflow.mjs` alike, not the claimed exit 0 — reproducer: the cell verbatim; base-vs-head: the cell text does not exist at `908a05bf1` (`git show 908a05bf1:docs/fix/1004-nan-preset-recut/planning-obligations.md` → "exists on disk, but not in '908a05bf1'") while the CLI grammar is unchanged, so the false exit-0 claim is change-caused and the obligations closure fails for a `verified` row whose validator does not re-run green here; smallest action: reword both cells to the slug form the Log's E9 already records — `unit-doc 1004-nan-preset-recut validate` → exit 0, `{"ok": true, "violations": []}`. | B2 `docs/fix/1004-nan-preset-recut/planning-obligations.md:26` (O17): the declared validator `bunx @gtrabanco/agentic-workflow@5.1.0-canary.20261215.1 journal --check` exits 2 (`JOURNAL REFUSAL — journal requires the aggregate, write, headless or name operation, got "--check"`), not the claimed exit 0, and only one of the row's four commands (lint-changeset, E6) carries the `E`-line receipt its required-evidence demands — `ceremony roadmap read` and the journal check have no `E` line at all; base-vs-head: cell absent at `908a05bf1`, same CLI, change-caused; smallest action: reword to `journal aggregate --check` (exit 0, `{"ok":true,"checked":40,"refusals":[]}`) and record the two missing receipts. | B3 `packages/pi-nan-agentic-workflow/README.md:516-517`: the EU section still lists `glm5.3` among `max`/`quality`'s judgment-row members ("their judgment rows stay EU-safe (`glm5.4`, `glm5.3`, `kimi-k3.1-pro` — the Moonshot entry is in the external list)") — reproducer: the line plus a head probe showing zero `glm5.3` rungs across all five postures; base-vs-head: at `908a05bf1` the parenthetical was true (`max.unit-lane`, `quality.audit-pr`/`unit-lane` carried `glm5.3`) and the base README:496-497 carries the same sentence, which this change edited in its second clause ("max's executor head (kimi-k3.1-pro)…") while leaving the first clause asserting the retired membership — stability: the reproducer fires only on this mention; smallest action: drop `glm5.3, ` from the parenthetical.
Advisories: 5 — A1 `SPEC.md:247` (AC-S2): claims "`max`'s four executor rows are [`kimi-k3.1-pro`, `glm5.4`, `claude-opus-5-5`, `qwen4-35b-a3b`]" while two of the four (discover/resolve) publish the free chain per S15; the property the AC carries (opus demoted off the head, kimi first, review rows unchanged) reproduces and O2 already carries the S15 carve-out — claim text whose Check passes. | A2 `SPEC.md:255` (AC-S3 Check) and `SPEC.md:168` (Retirements row): `rg -c 'glm5\.3"'` is declared to exit 1 / return 0 but observes exit 0 / count 1 (the tier-map key at `src/preset.ts:90`); the property (glm5.3 names no rung) reproduces and the Log's P5 already records this exact regex's behaviour for O3's cell — these two cells were not reworded with it. | A3 `SPEC.md:480` (Regression scope row 1): "balanced routes exactly as before — the owner's default config sees no change" is false for balanced's two mechanical rows (the differential moves `balanced.discover-repository-state`/`resolve-repository-state` to the free chain with `thinking: off` under S15), and its named method `PROFILE_LADDERS.balanced byte-comparison` would fail as stated; the intent (no unintended default-posture change) holds and O15/Non-goals carry the carve-out — claim text. | A4 `SPEC.md:409` (E5): "resolvePresetProfile({}) byte-identical" is false — the resolved `commands` differ (the same mechanical pair; the `default` key is byte-identical) — and E5's own next clause ("plus the balanced mechanical pair") contradicts it; the property it carries (exactly 21 rows moved, nothing else) reproduces exactly. | A5 `packages/pi-nan-agentic-workflow/src/preset.ts:230` (economy profile comment): "every reviewer/planner row leads the smoke-validated GLM flash with the independent Xiaomi rung right behind it" is false for `review-change` (`glm5.3-flash → deepseek-v4-flash → mimo-v2.6-flash`) — claim text; the comment's operative claims (glm5.3-flash leads every judgment row, mimo no longer leads a merge gate) reproduce.
Known: 4 — K1 `packages/pi-nan-agentic-workflow/README.md:531-534` (Data residency shadow-profile example: `thinking: "inherit"`, discover/resolve on paid models, glm5.3 in a shadow chain) → `SPEC.md` "Known pre-existing issues" (recorded at cut, `does-not-affect`). | K2 `docs/features/942-*`, `docs/fix/873-*` and the `~13,260`-credit max figure (which survives only there) → `SPEC.md` "Known pre-existing issues" (frozen dated unit records). | K3 the CLI's bare `journal --check` refusal itself → `docs/LOGS.md` #668 receipt 2026-11-21 under #596's D7 (known pre-existing ceremony defect — B2 counts this unit's cell claiming exit 0, never the CLI). | K4 `runner.exports.test.mjs` EXP-4 (`fragment.d.mts` red at base) → `SPEC.md` "Known pre-existing issues" + D8; repaired in this change, re-verified here: 8 pass / 0 fail.
Sibling sweep: list — B3 (`README.md:516-517`, glm5.3 still placed in the judgment rows). Every other mention of what this change removed or rewrote is updated or sits in a recorded disposition: opus-as-max-executor (README/catalog/preset updated; 942/873 carry it as frozen history — K2), the three-member demote list (README tier-routing section updated; 388's dated P9 line is a frozen unit record), `docs-99` (only haiku's untouched `cache_posture` and #989's `tool_harness` cells remain, both true), glm5.4 16.1 / haiku 5.1 typicals (transition phrasing only), the Data residency example (K1).
Completeness: S1–S17 all resolve to tasks with `(Implements: …)` and validators re-run green here (S1 via P7's gate; P1's dead validator is B1) | open ids: none; obligations O1–O18 all `verified` — O2–O16 re-ran green here in full, O1 and O17 do not (B1, B2); no planned/in-progress/blank/deferred row.
Spot check: `bun run --cwd packages/pi-nan-agentic-workflow test` → observed exit 0 · 143 pass / 0 fail across 11 files · `derive-model-facts: identical — src/model-capabilities.generated.ts matches @gtrabanco/pi-nan-provider@1.10.2` — the reported E4 states exactly this → match
Verdict: NEEDS-DECISION (3 blockers)
```

## Evidence — command : observed result (this run)

Base `908a05bf1` (origin/main merge-base), head `8de925b51`, worktree
`.worktrees/feat-1004-nan-preset-recut`, 2026-12-15.

| claim | command | observed |
|---|---|---|
| AC-S1 / O1 freeze | `git show 647f44c96 --stat` · `rg -c '^\| O[0-9]+ \|'` on the frozen ledger | 6 files (SPEC, decisions, evidence, obligations + the two research files) before any source byte · 18 rows, every one `planned` |
| B1 (O1/P1) | the cell's command verbatim, pinned pin and crate bin · the slug form | exit 2 `EDIT REFUSAL — Unknown unit-doc operation` (both) · exit 0 `{"ok": true, "violations": []}` |
| B2 (O17) | `… journal --check` · `… journal aggregate --check` | exit 2 `JOURNAL REFUSAL` · exit 0 `{"ok":true,"checked":40,"refusals":[]}` |
| B3 (EU mention) | `git show 908a05bf1:…README.md` · head ladder probe | base :496-497 same parenthetical, base judgment rows carry `glm5.3` (`preset.ts:151,170,172`) · head: zero `glm5.3` rungs in any posture |
| AC-S2–S5, S10, S14, S15 / O2–O5, O10, O14, O15 — spot check | `bun run --cwd packages/pi-nan-agentic-workflow test` | exit 0 · **143 pass / 0 fail across 11 files** · `derive-model-facts: identical … @1.10.2` (E4 match, exact) |
| base-side differential | full base tree at `908a05bf1` in `mktemp -d` (node_modules linked, removed after), same command | exit 0 · **137 pass / 0 fail across 11 files** · derive identical (E1/PE-002 match, exact) — first attempt without the crate's `node_modules` link failed one relay case on module resolution (scratch artifact, disclosed; head passes the same case) |
| E5 differential property | head-vs-base import of `src/preset.ts` (read-only probe) | exactly **21 rows moved** (max 5, quality 9, balanced 2, economy 3, no-credits 2) — E5's list exact; `NAN_MODELS` keys **and** values byte-identical (18 = 15 paid + 3 free, S14); `resolvePresetProfile({}).default` byte-identical (A4: `commands` differ) |
| S2–S5 arrays (own probe, not the writer's tests) | same probe, printed arrays | max exec/fold `kimi → glm5.4 → opus → qwen`; max review rows byte-equal to base; quality exec/fold `deepseek → kimi → glm5.4 → qwen`, judgment `glm5.4 → kimi → qwen`, init `glm5.3-flash → glm5.4 → qwen`; economy audit-pr `glm5.3-flash → mimo → deepseek → qwen` (base: mimo first); balanced rows unchanged except the mechanical pair |
| S7 fail-closed (own probes) | `deriveModelCapabilities` with unknown cell / undeclared id / declared id (import only, `main()` never runs) | `TypeError: … unknown cell "bogus_cell" …` · `TypeError: … "made-up-id" … is not a declared local source …` · verdict `material`, `cache_posture` provenance `measured-live` |
| S15 mechanical rows (own probe) | same probe over all five postures | free chain `qwen4-35b-a3b → qwen3.6 → gemma4` with `thinking: off` on both rows in every posture; `ROUTING_DEMOTE_COMMANDS` = the five |
| rg validator cells (O1, O2, O3, O5, O6, O8, O9, O10, O11, O12, O15) | each cell's `rg` verbatim | 18 · exit 1 (no opus-before-kimi) · 1 (tier key) · 1 (family exception) · 4 (`1214`) · 3 (catalog `cacheRead: 0`) · 1 (`7.2`) · 4 (`price-led`) · 2 (`mimo`) · 1 (README `cacheRead 0`) · 4 (`2.91M`) · 8 (`discover-repository-state`) — all as claimed |
| A2 (AC-S3 / Retirements) | `rg -c 'glm5\.3"' packages/pi-nan-agentic-workflow/src/preset.ts` | exit 0, count 1 (`:90 "glm5.3": "paid"`) — declared exit 1 / → 0; base: 11 |
| O13 | `git hash-object` both research files · `rg -c '2026-12-15-model-capability-fixture' README.md` | `7d4cf43dac081e7e845409955f9c4a393bb780ad` · `d17cddd77a19f0030f6abd10e3193cbf2f4c93c9` (exact) · 2 |
| O16 / O8 / O14 multi-file forms | `bun test <2–3 suite paths>` | 44 pass / 0 fail (2 files) · 48 pass / 0 fail (3 files), exit 0 |
| O17 state surfaces | `ceremony roadmap read` · `journal aggregate --check` · `bun scripts/lint-changeset.mjs` · `docs-generate --check` | row `#1004 … planned` present · `{"ok":true,"checked":40,"refusals":[]}` · `ok 1004-nan-preset-recut.md`, exit 0 (E6 match) · `3 checked · 0 missing · 0 stale · verdict: PASS` |
| O18 boundary | `git diff --stat 908a05bf1..HEAD -- packages/pi-agentic-workflow` / `-- packages/agentic-workflow` | empty (main pi package untouched) · exactly `fragment.d.mts` +36 — D8's "nothing else" holds (three declarations + their local interface, zero deletions) |
| E10 twin repair | `bun test packages/agentic-workflow/test/runner.exports.test.mjs` | exit 0 · 8 pass / 0 fail (base: 7 pass / 1 fail, recorded) |
| IR4 red-first | gate step + commit order | `PASS scripts/red-first.test.mjs (68.8s)`; freeze `647f44c96` → red `29b00e64b` → impl `08f1bf437`/`7156ead19` |
| AC-S17 / O18 root gate | `bun scripts/local-gate.mjs` | `local-gate: PASS — 22 step(s) in 1353s` — same 22 steps as the reported G2 (1169s; this run slower under the verifier's own concurrent probes, and the gate's root-suite wall advisory names the four slowest suites, all green) |
| journal carrier (gate) | `journal-carrier-check` step + `journal aggregate --check` | step green · `checked: 40, refusals: []` |

## Verification notes (the judgment calls, disclosed)

- **The three blockers are text-class.** Every shipped byte of routing data,
  catalog, capability record, README tables and suites checked out green; the
  blockers are two dead validator commands in the frozen ledgers and one
  surviving pre-recut mention in a sentence this change edited. Corrections
  belong to `/aw-local-apply` (one batch → one blockers-only recheck).
- **S14 vs the no-credits mechanical thinking.** The issue's non-goal quotes
  "No `no-credits-continue-working` changes", and the change does move the two
  mechanical no-credits rows' `thinking` `medium → off` (models were already
  the free chain there). Judged covered, not a finding: O15 freezes "the free
  chain with `thinking: off` in every posture", AC-S15 asserts it, D5 records
  the mechanical reclassification, and the SPEC's Non-goals carves S15 out of
  S14 — the owner's later instruction (S15, L2) governs.
- **The recorded portal figures (PE-007/D3)** — glm5.4 7.2 and haiku 0.5 —
  are the owner's capture, unreachable from this session, recorded "not
  re-verified independently" at cut; this run verified their downstream
  treatment (catalog cells, README, price-led marking), never the portal.
- **Same dead spelling elsewhere:** `docs/fix/940-pre-push-hook-tree-state/940-push-range-tree-state/SPEC.md:266`
  declares the same `unit-doc validate <path>` form with "exits 0". Pre-existing
  text of another unit, untouched by this diff and not recorded anywhere —
  out of this verdict's scope; named here so the next run does not mistake it
  for this unit's defect.
- **Load disclosure:** the root gate's root-suite leg ran 203s against its
  180s wall (reported G2: 48s) because this verification ran its own probes
  concurrently; every suite passed, and the gate's fail-fast dispatch never
  fired.

— External verification receipt, 2026-12-15. Verdict: NEEDS-DECISION
(3 blockers, 5 advisories). Corrections belong to `/aw-local-apply` under its
own bounds; this file is a record, not a work request.

## Addendum — correction batch, 2026-12-15 (append-only)

Owner direction (unit Log L4) folded all eight findings in one batch at
`e153a43c3`:

- **B1** — the `unit-doc validate <path>` cells (O1, P1) now name the slug
  form; O1's row count re-anchored to the immutable freeze commit
  (`git grep -cE '^\| O[0-9]+ \|' 647f44c96 -- …` matches 18).
- **B2** — O17's `journal --check` now names `journal aggregate --check`.
- **B3** — the README EU parenthetical drops `glm5.3`; O19 was cut for it and
  verified (`rg …` exit 1, docs-parity 5/0).
- **A1–A5** — AC-S2, AC-S3's check, the Retirements evidence cell, the
  Regression scope row and the economy comment reworded to the shipped bytes;
  E5 corrected by the appended Log line E13 (`log-kind@1` is append-only).

Blockers-only recheck (foreground, all green): slug `unit-doc 1004-nan-preset-recut validate` exit 0 · `journal aggregate --check` exit 0 ·
`git grep -cE … 647f44c96` matches 18 · `rg -c 'glm5\.3., .kimi-k3\.1-pro' README.md` exit 1 · docs-parity 5/0 · tier-routing 28/0 ·
catalog-parity 16/0 · model-facts 27/0 · full package suite 143/0 +
`derive-model-facts: identical` · `bun scripts/run-root-suite.mjs` exit 0 ·
`docs-generate --check` PASS · `lint-changeset` exit 0 ·
`unit-doc validate` `{"ok": true, "violations": []}`. Ledger: 19 rows, all
`verified`, no open row.

The verdict above stands until the owner re-verifies this head; the addendum
records the batch and its recheck, never a verdict change.
