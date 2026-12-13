# EXTERNAL VERIFY — feature/942-nan-preset-december-fleet-recut (PR #951)

```text
EXTERNAL VERIFY — base: 54cc7f08b · head: ac11757fe
Blockers: 2 — each: file:line, reproducer, base-vs-head evidence
Advisories: 2 — each: file:line, why advisory (new findings only)
Known: 2 — each: file:line → the pointer that already owns it
Sibling sweep: 1 hit (B2); all other surfaces clean
Completeness: S1–S11, S2a, S4a, S5a–S5c, S6a, S8a resolved to tasks whose validators re-ran green here — except the advance re-route (B1) carries no owning S#/D/O row
Spot check: bun run --cwd packages/pi-nan-agentic-workflow test → match (121 pass / 0 fail · derive identical @1.10.1)
Verdict: NEEDS-DECISION (2 open blockers)
```

Dated 2026-12-12. Full verdict, first pass for this unit (no prior EXTERNAL VERIFY
block existed). Anti-self-verify holds: the unit's journal fragments and commits
are the owner's sessions; this session wrote none of them. The turn was read-only
except this receipt.

## Blockers

**B1 — the `advance` command row left every ladder and `ROUTED_COMMANDS`, and no
S#/decision/obligation row owns the move; `E14`'s differential claim is
incomplete as written.**
- Where: `packages/pi-nan-agentic-workflow/src/preset.ts` (the five
  `PROFILE_LADDERS` and `ROUTED_COMMANDS`), the record at
  `docs/features/942-nan-preset-december-fleet-recut/SPEC.md:614` (E14).
- Reproducer: the base↔head differential on the exported route table prints
  `.LADDERS.<posture>.commands.advance: {…paid chain…} -> undefined` for all four
  base postures, and `ROUTED_COMMANDS` swaps `"advance"` for `"batch-scheduler"`;
  `resolvePresetProfile().commands` no longer carries an `advance` key.
- Base-vs-head: at base `/flow advance` (the one dispatch path that resolves the
  literal name — the conductor dispatches chosen verbs, never `advance` itself)
  resolved the preset's paid GLM planner chain
  (`glm5.3-flash → glm5.3 → deepseek-v4-flash`); at head it falls through to the
  profile default (`qwen4-35b-a3b`, thinking off). A published export's shape
  changed with it.
- Why a blocker: the re-route itself may be the right call — the README's
  Unclassified row, the changeset and the new suite assertion
  (`assert.ok(!ROUTED_COMMANDS.includes("advance"), …)`) all state the new truth —
  but the unit's contract never declares it: `advance` appears in no S#, no D1–D12
  row, no O15–O24 row, and E14 claims "every route difference is declared (the
  five postures, the free tails, the explicit levels, the split gates)" while the
  diff carries this fifth, undeclared category. An intended, documented change the
  contract that governs this verdict does not own is exactly the gap the
  differential declaration exists to close.
- Smallest action: one decision row (D13) + the E14 enumeration naming the
  advance re-route (or revert the row if the owner wants the paid planner back
  for `/flow advance`).

**B2 — the README's data-residency section still asserts the pre-942
strength-sensitive resolution mechanism the change rewrote.**
- Where: `packages/pi-nan-agentic-workflow/README.md:549-557` (the "Spawned task
  classes are not user-overridable today" bullet, lines 553-554 in particular).
- Reproducer: the bullet says a strength-sensitive class "resolves from the
  selected posture's published default ladder, which still contains
  external-provider rungs in `quality` and `balanced` (the `mimo-v2.6-flash`
  design rung)". Probe at head: `resolveTaskRoute("review-axis", {profile:
  "balanced"})` → `glm5.3-flash → deepseek-v4-flash → qwen4-35b-a3b` — resolved
  from the **review-change command row**, not the default ladder; the default
  ladder is no longer the resolution source for any strength-sensitive class.
- Base-vs-head: at base `resolveTaskRoute` returned the profile's default ladder
  for strength-sensitive classes (the sentence was true); this change rewrote it
  to the named command row, updated the tier-routing section's spawned-tasks
  bullet (README.md:743) and the changeset, and left this EU-section bullet
  byte-identical — a surviving mention asserting the old truth about exactly the
  behaviour the change rewrote, one section away from the updated one.
- Smallest action: re-cut the bullet's mechanism clause to the command-row
  resolution (the EU-only-planning gap it warns about still exists — balanced's
  `audit-verdict`/`planning` rows still carry `mimo-v2.6-flash`, quality's carry
  `kimi-k3.1-pro` — so only the reason needs the edit).

## Advisories

**A1 — O18's and AC-S5c's recorded validator cannot go green as written.**
- Where: `docs/features/942-nan-preset-december-fleet-recut/planning-obligations.md:28`
  (O18 validator cell) and `SPEC.md:415-417` (AC-S5c check).
- Why advisory: the validator says `rg -c 'inherit' …/src/preset.ts` exits 1
  (0 matches); it exits 0 with 3 matches — all retirement prose in comments
  (`preset.ts:26,113,292`). The obligation's substance holds (no ladder carries
  `inherit` as a value; the suite pins it; a value-shaped grep finds nothing), so
  the behaviour is verified — the recorded command is just unsatisfiable while
  the prose that narrates the retirement exists. New finding from this change's
  own ledger text; no behaviour defect reproduces.
- Smallest action: re-pin the validator to a value-shaped pattern
  (e.g. `rg -n ':\s*"inherit"'`) in the next correction batch.

**A2 — the runner pin `5.0.1` is absent from the registry, so the sanctioned
invocation refuses until the next release.**
- Where: `skills/runner-contract/references/RUNNER.md:20` (runner-pin@1) vs the
  npm registry (dist-tags: latest `5.0.0`, canary `5.1.0-canary.20261211.1`).
- Why advisory: base-present and out of this change's domain (the diff touches no
  runner-contract surface and no crate version), but it bit this verification's
  own resolution step — `bunx @gtrabanco/agentic-workflow@5.0.1 …` fails to
  resolve, and only the session crate override answers. It will bite the next
  session the same way.
- Smallest action: the owning surface is the release train (publish 5.0.1 or cut
  the pin forward), not this PR.

## Known (counted once, owned elsewhere)

- `ceremony roadmap settle` cannot promote a feature row (settle reads the
  Depends-on cell via `row.status ?? row[3]`) → owned by the unit's own record at
  `SPEC.md:340` (Known pre-existing issues) and `P10` (SPEC.md:617), and by issue
  #926's face 2 (the settle-unreachable writer family). Reproduced here
  read-only: row 942's `row[3]` is `"— (soft: 905, 941)"`, never a status.
- AC-S4's tier-map grep (`"claude-sonnet-5-5": ` → 0) is superseded by S6a's
  fleet record (the grep now matches the recorded member at `preset.ts:105`) →
  owned by the ledger's O2 `n/a` supersession row (O20) and `decisions.md` D12;
  the ladders name sonnet nowhere (the differential proves it).

## Verified green (commands re-run in this session)

- `bun run --cwd packages/pi-nan-agentic-workflow test` → exit 0, 121 pass /
  0 fail across 9 files; `derive-model-facts: identical … @1.10.1` (spot check,
  matches the PR's reported output).
- `unit-doc validate` → `ok`, 0 violations; `journal aggregate --check` →
  `{"ok":true,"checked":44}`; `docs-generate --check` → `verdict: PASS`,
  roadmap unchanged; `lint-changeset` → `ok 942-…`; `ceremony roadmap read` →
  row 942 `done`; `bun install --frozen-lockfile` → no changes.
- Differential base↔head on the exported route table (scratch import, both
  sides through bun): every difference falls in the declared categories plus B1's
  advance category — nothing else moved.
- No-clamp probe against the provider's exported `reasoningEffortValues`
  (1.10.1): every published (model, thinking) pair resolves exactly — `glm5.4`
  (low/high/max) only ever sits on `high` rows; `off` resolves to `none` on the
  models that support it. PE-017 reproduces.
- Recorded arithmetic re-derived: kimi 15.69, glm5.4 16.09, glm5.3 11.26≈11.3,
  sonnet 102.5 (flat), opus 204 (flat), haiku 5.13, terra 5.45, sol 10.89,
  astra 78.45 cr/1M at the recorded mix; the ×-multiples (6.5/130/260/20.4/6.9/
  13.8/99) and the `max` ≈ 13,260 vs `quality` ≈ 1,030 pair (opus-flat 204 ×
  65.0 M vs kimi-cached 15.69 × 65.6 M) all reconcile.
- IR3: no assertion weakened — every removed assert re-appears re-targeted
  (economy→balanced re-pins, 18→21 and 6→8 count updates); the suites grew
  (121 vs 112 at base).
- Family rules hold by construction and by probe; the cheap/mechanical/
  unclassified rows, the free tails and the pro-tier retirement are all
  suite-pinned and probe-confirmed.
- Ceremony scope note (dated, one line): the runner-pin drift (A2) will bite
  every future session's resolution until the owning release train moves.
