# Relay log — 1124-qdiv0-preset-package

## Bootstrap (2026-12-27, conductor session — feat/1124-qdiv0-preset-package)

- Pre-spec `docs/pre-spec/2026-12-27-1124-qdiv0-preset-package.md` — ELICITATION CHECK PASS (5 rows, 0 questions).
- Unit doc + planning ledgers cut (`6dc5a076d`); triage run — steps research, design, plan, implement, tests, evidence, review, docs; Fused design+plan; tier high (ci signal on publish.yml).
- Design ask (pi-web form 5200ec6f) answered 4/4 → decisions.md D1–D5 (`ca33aede`): `qdiv0:unlimited`, package name confirmed, provider purity, relay legs, #1138 (donation consumer) opened and blocked-by declared natively on #1124.
- Execution route: owner chose relay legs; baton seeded at Phase P1, leg 1 next.
- transport: pi-web (owner session) — dispatch via agentic_workflow_dispatch_relay.

## Leg 0 — bootstrap (conductor, 2026-12-27)

- Lane prep only: pre-spec, unit doc, ledgers, triage, design ask, decisions D1–D5, #1138 opened. Commits `6dc5a076d`, `ca33aede`.
- Packet seeded (charter pointer, baton Active at P1, this log); relay tiers resolved with `--global /home/agent/.pi/agent/pi-agentic-workflow.json`: execute = cheap → `qdiv0/subscription:deepseek/deepseek-v4.1-flash-1214` (off), coherence-review = strong → `qdiv0/unlimited:z.ai/glm-5.3-flash` (high); transport pi-web (auto: bridge present).
- Handoff: dispatch leg 1 (P1 — seam namespacing tests + seam).

## Leg 1 — P1 seam namespacing (2026-12-27)

- Chose slice P1 (per the baton): seam namespacing tests first, then the seam — a self-contained
  context-sized slice delivering S2, S3 and unblocking P2/P3.
- Red-first: `test(pi-core)` commit `463548bce` added the namespace cases (colon grammar accepted and
  malformed forms refused, `COMMAND_NAME` consumers stay strict; `presetChainName` strips the prefix;
  `resolvePresetEntry` resolves `provider:profile`; a namespaced selection builds the one-dot chain
  entry; unknown selection falls back to the preset default) — observed `5 failed / 38 pass` (E7).
- Green: `feat(pi-core)` commit `51f8b9b3b` — `schema.ts` scoped `PRESET_PROFILE_NAME`
  (`^[a-z0-9][a-z0-9._-]*(?::[a-z0-9][a-z0-9._-]*)?$`), `presets.ts` prefix strip + colon resolve,
  `profiles.ts` namespaced selection matched to its own preset's catalog (a namespaced entry does not
  leak into the other provider's entries and never double-prefixes). E8: pi-core 427 pass, both
  companion/host suites green, typecheck exit 0, red-first gate PASS.
- Two-provider probe confirmed AC1/AC3 semantics: `["nan:balanced","qdiv0:unlimited"]` →
  `["default","nan.balanced","qdiv0.unlimited"]`; a single-provider selection appends the other
  preset's default entry (append-default kept — D1 recorded the provider-purity point, not exhaustion).
- Record repair: the unit doc's `## Triaged steps` block was never pasted at leg 0 (lineage BLOCKED);
  pasted the `unit-route --triage` emission; `unit-lineage --stage plan` now OK; O-3/O-4 marked
  verified; unit doc validation + phase-lint unchanged PASS. Commit `d9961cc8c`.
- Finding for the record: bare `bun test tests/red-first.test.ts` times out its O4 case at the 5s
  default budget on this host (the gate walk takes ~22-30s; reproduced at base `f8e2a3a40` → pre-existing,
  not caused by the extra history rows) — the real gate runs through `run-root-suite.ts`.
- Gap noted: pi-core vendor-neutral gate rejects any whole-word `\bnan\b` in `packages/pi-core/src`
  and README — pi-core comments must use provider-neutral example spellings.
- Handoff: dispatch leg 2 (remaining P2–P5, review + docs).

## Leg 2 — P2 nan namespace rename (2026-12-27)

- Chose slice P2: rename every nan companion profile to its provider-namespaced id and
  delete the bare spellings (IR6), the direct consumer of P1's seam.
- Red-first: `4498423e6` and `192ebdf2b` added the two cases the seam needed beyond P1's
  own tests — a shipped *namespaced* catalog resolving its one-dot chain entry to its
  ladder, and the published descriptor `presetProfile` pattern accepting
  `provider:profile` — each observed failing before its implementation.
- Green: `059fdddfe` (pi-core `resolvePresetEntry` matches a member by its namespaced id
  and strips the prefix to the resolver), `7769312f0` (nan `preset.ts` + README + 5
  suites to the `nan:<name>` catalog), `01aca55f8` (descriptor grammar, `extension.ts` +
  `agentic-workflow.config.json` re-pinned), `c1e144c84` (`MIGRATION.md` 2026-12-27 note,
  pi README `presetProfile` example).
- Decision (recorded in the code, not a new doc): the profile catalog's ids are the
  namespaced `nan:<name>` spellings, and `profileName()` folds a bare or namespaced
  spelling onto its catalog member; the resolver still receives the bare profile segment
  (`balanced`) so `PROFILE_LADDERS` keys stay the segment the seam hands over.
- Checks (E10): nan 139 pass / 0 fail, pi-core 429 pass / 0 fail, provider-presets +
  config-schema-preset-profile 44 pass, config-extension 3 pass, pi-core typecheck exit 0,
  pi-agentic-workflow 1054 pass, `red-first` PASS, `phase-lint` PASS, `unit-lineage` OK,
  `unit-doc validate` ok. Retirements census: no bare profile-name match.
- Obligations: O-2 and O-11 marked verified; Next refreshed to P3.
- Handoff: dispatch leg 3 (remaining P3–P5, review + docs).

## Leg 3 — P3 qdiv0 companion package (2026-12-27)

- Chose slice P3: build the `@gtrabanco/pi-qdiv0-agentic-workflow` companion —
  the 14th workspace member — mirroring the nan package's shape.
- Built: `src/preset.ts` (`PROFILES` = `qdiv0:balanced` + `qdiv0:unlimited`,
  `DEFAULT_PROFILE` = `qdiv0:balanced`, `QDIV0_MODELS` 15 runged members,
  `PROFILE_LADDERS` obeying #942's three rules adapted to qdiv0 — Qwen rows
  reject `minimal`/`max`, so the declared scheme is off/medium/high; GLM
  planner/reviewer vs DeepSeek executor), `src/decision-profile.ts` (Clef 2
  donation `{ base_url, model: public:clef-2, auth_env_var: QDIV0_API_KEY }`,
  switches shadow/disabled, `registerQdiv0DecisionProfile`), `src/phase-batching.ts`
  + generated `src/model-capabilities.generated.ts` (15 rows, pin
  `pi-qdiv0-unlimited@1.11.4`), `src/extension.ts`, `catalog/qdiv0-catalog-2026-12.jsonc`,
  `scripts/derive-model-facts.ts`, `README.md`, 7 suites.
- Design points recorded in the code: the free chain is the four runged
  unlimited models (so `freeChain()` stays ≤ the 4-rung `MAX_MODEL_CHAIN`);
  `unlimited:fusion` and `unlimited:qwen/qwen4-35b` are catalog-only held in the
  snapshot; the provider publishes `cacheMode: "unmeasured"` for every row, so
  the phase-batching policy fails closed on `cache-posture-unmeasured` (honest).
- Red-then-green: first full run 65 pass / 5 fail (E11); green 72 pass / 0 fail
  (E12). Implementation commits `1801abdd1` (suites), `e14afb11a` (package),
  `3ac8a3b8d` (bun.lock + path-protection rows), `d61acb478` (evidence/ledger).
  Also repaired the pre-existing `unit-lineage` print-drift (the `Triaged steps`
  block's `relay: active (leg 1)` → `leg 3`, dropped the retired `Fused:` line).
- Checks: qdiv0 72/0, derive check identical, qdiv0 typecheck 0 errors, nan 139/0,
  pi-core 429/0, vendor-neutral 3/0, phase-lint PASS, unit-lineage OK, unit-doc ok.
- Note for successor: **the version-parity gate is RED** (`companion-row-missing`)
  for the new package until P4 adds the CHANGELOG.md companion row + changeset.
- Handoff: dispatch leg 4 (P4 host-side surfaces, then P5).

## Leg 4 — P4 host-side surfaces + P5 verification (2026-12-27)

- Chose slice: P4 (the baton's remaining host-side surfaces) then P5 (full
  verification) — the two remaining tasks before the relay's final review.
- Red-first: `a73ebe9ce` added the qdiv0 cases to `tests/release-workflows.test.ts`
  (observed 9 fail: the qdiv0 job absent, the job-name matcher blind to a
  digit-bearing name, the rendered count 13 vs 14, the version-parity gate red).
- Green: `25ede3e69` added the `qdiv0-publish` job to `publish.yml` (chain
  `needs: [pi-publish]`, mirror of nan-publish) + widened the job-name matcher
  to `[-a-z0-9]`; `c3adbd91c` shipped the `.changeset/1124-qdiv0-preset-package.md`
  intent, the CHANGELOG companion row + package CHANGELOG, the 14 counts
  (README.md + docs/workflow/README.md), PACKAGES/CAPABILITIES/CONFIG/MIGRATION,
  the regenerated `docs/generated/` + ROADMAP row, `scripts/local-gate.ts`
  (TYPECHECK_PACKAGES + `pi-qdiv0-suite-bun` step + selection) and
  `tests/typescript-patterns.test.ts` PACKAGES; `8f6b108b2` recorded E13/E14 and
  marked O-9/O-10 verified; `fbf6340ba` recorded E15 + P5.
- P5 verified the whole unit: pi-core 429/0, qdiv0 72/0, nan 139/0, pi-agentic
  1054/0, vendor-neutral 3/0, typecheck 0 errors across the six packages,
  version-parity PASS, docs-generate PASS, unit-lineage OK, secret-scan /
  temp-hygiene / rigidity-review PASS. AC2 census clean.
- Decisions: the changeset declares nan **major** (the breaking `nan:*` rename)
  and qdiv0 **minor** (first release); the `qdiv0-publish` job copies
  nan-publish's shape; the release-workflows matcher widened to accept a digit
  in a job name.
- Pre-existing environment gap (not this change): `root-suite` bails at
  `tests/bench-aot.test.ts` on the absent gitignored
  `packages/agentic-workflow/dist-compile/agentic-workflow` binary (reproduced
  at base with a clean tree).
- Review: pending. Implementation (P1–P5) is complete; the relay's
  fresh-context final review is the remaining gate. Also pending: the delivery
  ladder (push + PR with `Closes #1124` + review receipt at the PR head).
- Handoff: dispatch leg 5 (the fresh-context final review of the whole relay
  result; then the delivery ladder).

## Leg 5 - 2026-12-27 - fresh-context final review (aw-review) - VERIFIED

- Slice chosen: the baton's remaining gate - the relay's fresh-context
  final review of the whole relay result (implementation was complete after
  leg 4; nothing else was pending except the delivery ladder).
- Bound: base origin/main = 53f8ba5f3 (= merge-base, clean) - head
  04f970e89 - no prior EXTERNAL VERIFY receipt: full verdict, once.
- Method: the repo-internal aw-review skill, read-only profile (the one
  write is the receipt); the runner package resolved per RUNNER.md two-step
  (the preinstalled launcher resolves to the same crate at the same 5.0.3
  pin on this machine).
- Verdict: VERIFIED - 0 blockers - 0 new advisories - 2 Known (SPEC.md:276
  un-rooted scripts/derive-model-facts.ts citation - receipt-gate citation
  path, validator green, file exists at the package-rooted path; and the
  pre-existing bench-aot environment gap, reproduced at base). Sibling sweep
  clean; spot check version-parity-gate --content --base origin/main:
  match; completeness S1-S9 resolved, AC1-AC6 verified (AC5 partial per
  D3/#1138, carried); obligations O-1-O-12 verified (O-8's validator re-run
  green during the review; the row is now closed).
- Substance beyond re-running the shipped suites (the fresh-gate rule: a
  writer's tests never verify the writer): colon-grammar refuse matrix through
  parseConfigFile (4 distinct refusal messages, triple-colon refused, a
  single string preserved); COMMAND_NAME consumers untouched; synthetic
  both-installed seam run on scratch-registered presets: provider:profile
  resolves to exactly its preset with chain name provider.profile (no double
  prefix), bare/dot/unknown forms pinned, provider.provider:profile
  normalizes harmlessly (same posture, noted, not a finding); qdiv0 ladder
  closed-map + premium-ban (no 220+ cr/Mtok id in any rung) + no-counter-end
  over both profiles; freeChain() = 4 all-free members; unknown selection to
  default identical; bare balanced folds to qdiv0:balanced; donation
  #444 shape NAME-only (auth_env_var: QDIV0_API_KEY), shadow defaults,
  malformed donation throws and never half-registers, re-registration
  idempotent; base-vs-head proof of the [-a-z0-9] matcher widening run in
  /tmp scratch on a base clone, removed after.
- Registry validators re-run green at the reviewed head: qdiv0 72
  (derive-model-facts identical) - nan 139 - pi-core 429 - pi-agentic 1054 -
  release-workflows 38 - vendor-neutral 3 - seam suites 44 - config-extension
  3 - normative-drift 24 - release 72 - scaffold-guide 9 - gate-producer-drift
  13 - typescript-patterns 19 - changeset lint ok - version-parity --content
  PASS - docs-generate --check PASS - restatement-sweep 0 findings - typecheck
  clean (bun check per package + local-gate --only typecheck PASS) - unit-doc
  validate ok - ac-hash still bound (0071fa8b...).
- One review resolution recorded: runner verify SPEC.md refuses
  cited-path-missing: scripts/derive-model-facts.ts - SPEC.md:276 cites the
  generator without its package root while SPEC.md:433 keeps it; the file
  exists at packages/pi-qdiv0-agentic-workflow/scripts/derive-model-facts.ts
  and the task's validator (bun run --cwd packages/pi-qdiv0-agentic-workflow
  test) exits 0. Read-only review cannot edit it; routed as a one-line
  repair for the PR's docs commit (recorded as E16 + V16 in the unit doc and
  Known 1 in the receipt). Not a blocker.
- Durability: receipt persisted at
  docs/features/1124-qdiv0-preset-package/external-verify.md; unit doc Log
  gained R1 + E16, Next refreshed; obligations O-8 closed; all committed
  as 7fe01f785 (docs-only; the relay packet stays out of delivery commits
  via the local git exclude; the review was fully read-only otherwise -
  scratch copies in /tmp, all removed).
- Review budget: 1 of 3 attempts used; verdict VERIFIED, the review gate is
  closed for this result.
- Next: leg 6 - the delivery ladder: push the branch, open the PR against
  main with Closes #1124, post the receipt pointer in the PR body, include
  the one-line SPEC.md:276 citation repair (rooted path) and re-run the
  runner verify command to record exit 0. The owner owns merge (an agent
  never merges; #1124 is blocked-by #1138 natively, read by the merge gate).
- Handoff: dispatch leg 6.

## Leg 6 - 2026-12-28 - the delivery ladder - COMPLETE

- Slice chosen: the baton's remaining gap - push the branch, open the PR
  against main with Closes #1124, and land the one-line docs repair in the
  PR's own commit.
- Repair first: the two verify@1 refusals Known-1 named sat in SPEC itself -
  E12 cited `scripts/derive-model-facts.ts` un-rooted (a9c2f5b84 roots it) and
  R1 carried short shas (extended to full 40-hex in the same commit). `runner
  verify` on SPEC now exits 0, 0 violations. Review gate stays closed (prose
  lines in the unit's own carrier; attempt ledger 1 of 3, VERIFIED).
- Push gate repairs (real defects the pre-push hook caught):
  1. corpus-delta REJECTION - leg 5's R1 review mark (+1 reviewMarks) had no
     declared delta; declared `20261227-1124-qdiv0-preset-package-review-1.json`
     (before 04f970e89a, after 7fe01f785, findings 0 / reviewMarks +1),
     commit ce5697dde; scanner confirms 265+1=266.
  2. reading-coverage `unrowed` - the unit's own pre-spec had no 646
     second-read row; added the 2-rarely/full row (1fb1c32b5), gate 6/6 green.
  3. roadmap-settle `slug-mismatch` - pre-existing hand row for NN 1124 said
     `qdiv0-preset-provider-namespaced-profiles` while the doc folder says
     `qdiv0-preset-package`; the docs-generate sync never touches slug cells,
     so it survived legs 1-5 (their gate runs bailed at root-suite before
     reaching it). Settled to the doc-folder slug through the crate's typed
     writer (`roadmap rowUpsert --expect`, commit 0dd90e57, the 3e65d789d
     precedent); roadmap-settle PASS 0 violations, docs-generate --check PASS.
- Environment notes (not tree defects): bench-aot needed the gitignored crate
  binary built in this fresh worktree (`bun run build:compile` in the crate);
  receipt-staleness-attribution and doc.docops are load-flaky on this box
  (load 10-14, concurrent agent sessions) and pass solo + in the green gate;
  corpus-delta-check's real-tree case crossed its 180s per-test bound under
  load once but passes standalone (98s) and inside the green gate.
- Delivery: pushed feat/1124-qdiv0-preset-package to origin (gate PASS at
  0dd90e57 through the pre-push hook; incremental 15 steps PASS at
  723d72f4d) and opened PR #1140 against main - Closes #1124, receipt
  pointer, package/changeset notes (nan major / qdiv0 minor / pi-core minor /
  pi-agentic minor), AC5-partial (D3/#1138) note.
- Unit doc: E17 recorded, Next refreshed; verify + unit-doc validate stay
  green; corpus-delta-check PASS (no new corpus events - E lines are Log
  entries, not review marks).
- Relay hand-back: the finish line is met - AC1-AC6 verified (AC5 partial per
  D3/#1138, carried), review gate closed (VERIFIED, 1 of 3), delivery ladder
  complete. Merge is the owner's call (#1124 blocked-by #1138 natively);
  optional owner portal item: the fifth npm Trusted-Publisher record before
  the first qdiv0-publish run. No successor dispatched - Complete.
