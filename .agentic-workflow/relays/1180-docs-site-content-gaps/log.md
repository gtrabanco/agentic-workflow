# Relay log — 1180-docs-site-content-gaps

## Bootstrap (2026-12-30, conductor session — feat/1180-docs-site-content-gaps)

- Pre-spec `docs/pre-spec/2026-12-30-1180-docs-site-content-gaps.md` — ELICITATION CHECK PASS (4 rows, 1 question).
- Owner answers (pi-web ask form bac21a0a, 2026-12-30 21:02): presets = two pages, es = full mirrors, config = full table, roadmap row = register+flip-on-settle, execution = relay legs.
- Unit doc cut and validated (`72206f4d7`); phase-lint PASS 7/7; ac-hash frozen (`64e899f5…`); triage block pasted.
- Roadmap row 1180 registered `planned` (row-upsert CAS receipt).
- Packet seeded: charter pointer, baton Active at Phase P1, leg 1 next; dispatch via agentic_workflow_dispatch_relay (relay.transport auto → pi-web bridge).

## Leg 0 — bootstrap (conductor, 2026-12-30)

- Lane prep only: pre-spec, unit doc, ledgers, triage, roadmap row, packet seed; commit `72206f4d7`.
- relay tiers resolved with `--global /home/agent/.pi/agent/pi-agentic-workflow.json` and `--project .pi/pi-agentic-workflow.jsonc`: execute = cheap → `nan/deepseek-v4-flash` (off); coherence-review = strong → `qdiv0/unlimited:z.ai/glm-5.3-flash` (high); transport pi-web (auto: bridge present).
- Handoff: dispatch leg 1 (P1 — the two guide surfaces: ceremony guide + install.md post-install pointers).
- 2026-12-30 — Leg 1 dispatched on transport: pi-web (auto: bridge present)

## Leg 1 (P1 — the two guide surfaces)

- What: `apps/site/src/content/docs/guides/choosing-your-ceremony.md` cut —
  the four ceremony levels table, how the tier is computed (with the two
  callers), the compressed lane (`size_tier`), minimal mode, the charter
  ceremony profile (`ceremony-profile@1`), and the init-workspace-skip
  get/lose table. `guides/install.md` gained the After-install pointers to
  ceremony, config, forge-text, doc-index and the two presets pages.
- Validator: `rg -c 'ceremony' …/guides/install.md` → 2 (≥ 2) and
  `rg -c 'reference/(forge-text-trust|doc-index|config|presets)' …/guides/install.md`
  → 5 (≥ 3); AC5 evidence row + P1 progress-log entry written via the writers
  (`ceremony evidence append`, `unit-doc 1180-docs-site-content-gaps progress`).
- Checks: site-doctor `runner-commands` PASS; `site-coverage` FAILS on the new
  page's missing sidebar entry — expected until P4 wires the nav rows; the
  unit doc validates (`ok: true`) and the ac-hash digests unchanged
  (`64e899f5…`). No site build run (P7's validator).
- Commits: `c38fc1ff2` (pages) → `cb4aa9fb9` (unit doc evidence + log).
- Next: leg 2 — P2 (three en reference pages: forge-text-trust, doc-index,
  config).

## Leg 2 (P2–P4 — three reference pages, two presets, nav + changeset)

- What: `reference/forge-text-trust.md` (the content guard's closed
  `CONTENT_GUARD_REASONS`/hidden-kind vocabularies read from the schema
  module, the `contentGuard` policy, the `forge-read` fenced delivery and the
  shim, the three seams + four declared residuals); `reference/doc-index.md`
  (the `doc --query` hybrid/keyword resolution, the one provider call per
  query, the `index.provider` block, the companion default-on embed profile,
  the `/aw-index` / `doc_search` surfaces); `reference/config.md` (files and
  scopes, resolution order, the 14-row `## Sections` table bounded to
  `config list`'s 94 rows, the `guard-reference` table, the relay seam +
  transport, phase batching/guard plugins, CLI). `reference/presets/nan.md`
  and `reference/presets/qdiv0.md` carry the posture/selection surface only and
  cite their package READMEs + catalog snapshots as the ladder/tariff owners.
  `astro.config.mjs` gained a sidebar row + es translation for all six pages;
  `.changeset/1180-site-content-gaps.md` is the what's-new entry. install.md
  already cross-links all six (P1) — the P1 rg probe reads 5.
- Validator: P2 probes — `rg -l 'forge-read' …forge-text-trust.md` (1) ·
  `rg -l 'doc --query' …doc-index.md` (1) · `rg -c 'Sections' …config.md` (1);
  P3 probes — `rg -c 'nan:' …nan.md` (8) · `rg -c 'qdiv0:' …qdiv0.md` (7);
  P4 probes — `site-doctor --check site-coverage` exit 0 (0 findings) and
  `--check runner-commands` exit 0. Evidence rows AC1/AC2/AC4 (P2), AC3 (P3),
  AC6 (P4) written; progress log P2–P4 entries written.
- Checks: `unit-doc validate` ok: true · ac-hash `64e899f5…` unchanged ·
  `bun scripts/site-doctor.mjs --root .` verdict FAIL only on the two
  site-freshness `llms.txt` findings (they need the full build, P7).
- Commits: `171650e48` → `68b6d38a3` (P2) · `198fbed8d` → `f925c076c` (P3) ·
  `6d5eb0155` → `242bd7ed8` (P4).
- Next: leg 3 — P5 (the six es mirrors + the parity sweep script).

## Leg 3 (P5–P7 — es mirrors, parity sweep, P6 settled by code, full verification)

- What:
  - P5 — six hand-authored Spanish mirrors under
    `apps/site/src/content/docs/es/` at the same relative paths
    (`guides/choosing-your-ceremony.md`, `reference/forge-text-trust.md`,
    `reference/doc-index.md`, `reference/config.md`,
    `reference/presets/nan.md`, `reference/presets/qdiv0.md`), plus
    `es/guides/install.md` gained the "Después de instalar" (after-install)
    section mirroring
    P1's en pointers (the en install page was edited in P1). New
    `docs/features/1180-docs-site-content-gaps/parity-sweep.sh`: the en/es
    path-parity sweep over the whole `es/` tree (pair exists, frontmatter
    title+description, body not byte-identical, every root-relative internal
    link resolves — the 5 derived generator pages treated as resolvable).
  - P6 — settled by code, no generator change: `readPackageCatalog(v5.0.0)`
    lists nan, not qdiv0 (the package did not exist at that tag; `e14afb11a`
    is no ancestor of v5.0.0 nor of the newest stable v5.0.3); canary lists
    both. Not a generator defect → generator untouched, recorded as D3 in
    `decisions.md` (manifest-turn fact). A stable cut to carry the package is
    out of scope (the stable plan promotes the canary train to v6.0.0).
  - P7 — `bun run --cwd apps/site build` exit 0 (49 pages/version, stable +
    canary); `bun scripts/site-doctor.mjs --root .` PASS 5/5 (0 findings);
    parity sweep 14 green / 0 red; `bun scripts/local-gate.ts` green except
    `test-economy-diet` (5 pre-existing normative-drift schema cases — also
    red on main) and `bench-aot` (needs `bun run --cwd
    packages/agentic-workflow build:compile`; after building the AOT binary
    root-suite is green). Gate repairs: re-pasted the stale triage block
    byte-for-byte from `unit-route --triage` (bootstrap had pasted a
    `scope: trivial` derivation against the doc's `scope: standard`),
    obligations OB1–OB5/OB7 `verified`, OB6 `n/a: snapshot does not reproduce
    the gap (D3)`, `docs-generate` projection re-run (roadmap summary quoted,
    `docs/generated/units.md` row for 1180), reading-coverage ledger row for
    this unit's pre-spec (the standard unit's-own-pre-spec repair).
- Checks: `unit-doc validate` ok:true · `unit-lineage` `LINEAGE OK — lane-era
  (triage block re-derives) · obligations closed (7)` · ac-hash `64e899f5…`
  unchanged · `docs-generate --check` PASS · `site-doctor` PASS 5/5.
- Commits: `a14b7ef2a` (P5 es mirrors + parity-sweep script) → `1fb9a113d`
  (P7 evidence rows, triage block re-derive, obligations closed, projection +
  reading-coverage repairs).
- Still owed (review leg): push the branch, PR with `Closes #1180`, review
  receipt at the PR head, `relay check` PASS before `State: Complete`.

## Leg 4 — 2026-12-30 → 2027-01-01 · final review (~review-change cycle 1) — FAIL, folded honestly

- Slice: the pending fresh-context final review (AC1–AC8 probes re-run), then
  the close-out receipt boundary. Subsessions: a11y pass (0), brand pass (2
  findings), code pass that FAILS (4 findings — see the unit doc's ## Findings).
- Gate receipt (produced via the JS CLI launcher — the AOT binary refuses
  enrolling the project's gate script as a "service"): local-gate handshake
  gate-receipt run = 15 pass / 1 fail / 6 skipped; the red is test-economy-diet
  (5 pre-existing normative-drift schema cases, byte-identical to main), the
  same standing red the branch has carried since leg 3's P7, honestly
  disclosed, never silently absorbed.
- Persist: review-change cycle-1 chain — typed findings appended by the
  machine writer (`ceremony findings append`, F-4 open rows), G-provided gate
  run recorded, review state recorded (R1/R2/R3 + V1–V4 finding
  verifications) — the F-rows land only because the 1180 subsessions verified
  (V lines in the unit doc's ## Log), not claimed. Corpus delta
  20261230-1180-docs-site-content-gaps-persist-1.json declared (+4 findings,
  +3 review marks, rowDigest ec69d1ae…, before 6a8de8f → after 45f81d5).
- Push + PR: pre-push gate PASS 21/21; branch 6a8de8f9e..0877b61b9 on the
  forge; PR #1185 open (Closes #1180); typed verdict receipt
  review-change:fail emitted at 0877b61b (cycle 1, 4 findings),
  `review-receipt verify` = current|posted|REVIEW-FAIL.
- relay closeout current at cycle-1 close: FAIL (the ladder runs when
  `state: Complete` — the packet's own status gate), relay budget PASS
  (892/1549 est), relay check PASS.
- Verdict: REVIEW-FAIL. 4 open rows ship to fold-findings as leg 5's slice
  (F1 doc-index QDiv0 embed profile name · F2 install.md unconditional hybrid
  claim · F3 config guard ask prose flattening the "can it ask" column ·
  F4 unit-doc AC section placeholder prose). Leg 5 = fold + cycle-2 delta
  re-review + relay closeout, bounded at 2 cycles max.
- Commits: c1907044 (first carrier persist, superseded) · 8a3c5cd8 (scanner
  shape repair) · 7de72be7 · 6ea542f9 · 0877b61b (delta window final; counts
  land at 4 findings + 3 review marks at head 0877b61b9, corpus-deltas PASS).

## Leg 5 — 2027-01-01 · fold the cycle-1 review rows F1–F4

- Slice: fold F1–F4 (the four open rows leg 4's review persisted) in place on
  the same branch/PR, then leave the cycle-2 delta re-review to a fresh leg.
- What was folded (commit `ffb53c377`, subject names F1+F2+F3+F4):
  - F1 — doc-index page (+es): the preset/embed-profile sentence now names NaN
    only; the "presets that ship a profile" line fixed.
  - F2 — install.md (+es): doc-index pointer is conditional (hybrid with a
    configured provider + embedded chunks, keyword otherwise).
  - F3 — config.md (+es): `ask` prose names `gitIdentity` as the only guard that
    can really ask; the guards table gains the owner's `can it ask` column.
  - F4 — SPEC `## Acceptance criteria` pasted verbatim from issue #1180 AC1–AC8;
    `ac-hash` re-pinned `a304757b2f1f7dba7058ecd406335d45cf0f7b94576bec81967f4b2d4cc159a2`
    (checked with `unit-doc section-hash` and an independent sha256 of the
    section body).
- Bookkeeping: rows left `## Findings` via the machine writer (`ceremony
  findings update --id F# --folded true`); the F lines carry the fold citation
  `fold ffb53c377 in <path>`; corpus fold delta
  `.agentic-workflow/corpus-deltas/deltas/20270101-1180-docs-site-content-gaps-fold-1.json`
  (−4 findings, before cea6591c6 → after ffb53c377); G2 gate-run mark appended
  (`ceremony ledger append`). Commits: ffb53c377 (fold) → 78cb19f7b (citations
  + delta) → 585f3fcb3 (G2 mark); pushed, PR #1185 head 585f3fcb3.
- Checks: gate-receipt run at 585f3fcb3 = 15 pass / 1 fail / 6 skipped (the red
  is test-economy-diet, pre-existing on main) · gate-receipt verify current ·
  ledger-provenance --check PASS (4 proven-cited) · promise-coherence PASS
  (4 checked) · corpus-delta-check PASS · site-doctor PASS 5/5 · parity sweep
  14 green / 0 red · build exit 0 · pre-push gate PASS 21/21.
- Repair receipt emitted: `fold-findings:repair sha=585f3fcb3
  reviewed=0877b61b9 class=ceremony route=RE-REVIEW-REQUIRED open=0`.
- Residual (not introduced by this leg): `unit-doc validate` still reports
  `Half-migrated section: Findings belongs to the other accepted shape` — the
  doc keeps the legacy section set while `## Findings`/`## Log` arrived with
  leg 4's persist (45f81d5da). The gate's unit-lineage is green
  (LINEAGE OK); a shape migration (add `## Specs`, drop the legacy-only
  sections) is the repair, not done here.
- Next leg: cycle-2 delta re-review of 0877b61b9..585f3fcb3 (review-change
  delta mode), then the close-out ladder.

## Leg 6 — 2027-01-01 · clear the merge conflict with main (PR was CONFLICTING) + re-anchor the gate receipt

- Slice: PR #1185 reported `mergeable: CONFLICTING` against `main` (141
  commits ahead of the merge-base). Resolved the conflict and re-anchored the
  gate receipt at the merged head so the owed cycle-2 re-review reads a
  current gate receipt at the reviewed head.
- Merge: `git merge origin/main` → 2 conflicts. The worktree's installed
  runner pin (`5.1.0-canary.20261230.1`) predates the `shared-doc-merge`
  driver, so `git merge` refused it and left both conflicts;
  `docs/fix/646-docs-skills-reconciliation/second-read.md` was a plain
  additive-row union (kept all three: main's 1162+1187 rows plus 1180's own),
  `docs/generated/units.md` is a generated projection — re-emitted with
  `docs-generate` rather than hand-merged (owner is the generator). Commit
  `68e411b37` — `chore(1180): integrate origin/main into the branch`.
  `docs/ROADMAP.md` auto-merged via the driver (union, both sides' rows kept).
- Verified the merge did not disturb the unit: `unit-doc section-hash` AC
  still `a304757b…`; branch diff vs main is the unit's own 32 files (the merge
  adds 0 branch-substantive paths — gate-receipt stale-attribution named all
  35 as `main-integrated`).
- Re-ran the gate at the merged head `68e411b37`: 15 pass / 1 fail / 6 skipped
  — the same standing `test-economy-diet` red (5 pre-existing normative-drift
  schema cases; README says 40 skills, tree has 41 — identical on main),
  honestly disclosed, never absorbed.
- Checks green at the merged head: `bun run --cwd apps/site build` exit 0
  (49 pages) · `site-doctor` PASS 5/5 (0 findings) · parity sweep 14 green /
  0 red · folded rows F1–F4 re-verified at their exact locations (doc-index
  NaN-only embed profile, install hybrid conditional, config can-it-ask
  column, SPEC AC1–AC8) · pre-push gate PASS 21/21.
- Pushed: `a1543688e..68e411b37` → `origin/feat/1180-docs-site-content-gaps`.
- `review-receipt verify` = absent (no REVIEW-PASS marker yet — the cycle-2
  receipt is the review's job); `repair-receipt verify` = stale at the new
  head (`route: RE-REVIEW-REQUIRED`, expected).
- Residual (unchanged, pre-existing): `unit-doc validate` reports
  `Half-migrated section: Findings belongs to the other accepted shape`; the
  gate's `unit-lineage` is green (LINEAGE OK). Not touched here.
- Cycle state: cycle 1 spent (`review-change:fail`, sha `0877b61b9`,
  4 findings, all folded). One cycle remains within the two-cycle cap.
- Next leg: run the review-change **cycle 2** on the reviewed head
  `68e411b37` — the updated REVIEW_PROCESS now requires the whole-surface
  pass (branch diff vs merge-base + the unit's read set) beside the delta
  re-read, with the current gate receipt at the head; then persist + emit
  the receipt (`--pr 1185 --head 68e411b37 --scope-base main`), then the
  close-out ladder.

## Leg 6 (cont.) — 2027-01-01 · review-change cycle 2 (whole-surface) — REVIEW-FAIL, 2 rows → LOOP CAP REACHED

- Slice: the pending final review, cycle 2 (the fresh-context boundary leg 4
  left open). Reviewed head `1dd06b979`; whole-surface pass = branch diff vs
  the merge base with origin/main (`5cdb37724`) — 32 files.
- Topology: `ceremony review topology` → mode isolated, tier null (no risk
  tier recorded → isolated passes). Pre-review lint (`review lint` from the
  built crate CLI — the installed pin 5.1.0-canary.20261230.1 predates the
  service) = 279 whole-tree fmt-drift/report-note rows, pre-existing on main,
  none unit-introduced beyond the fold corpus delta JSON (report-note).
- Isolated finders (subagents): review-a11y PASS 0 · review-brand PASS 0 ·
  review-seo FAIL (1 WARNING) · review-code FAIL (1 WARNING + 3 SUGGESTION).
  Verification on recheck: 2 of the code suggestions REFUTED (the §Guards
  citation is real — `docs/workflow/CONFIG.md:220`; the es doc-index carries
  `Qué embebe, y qué no`), 1 kept as SUGGESTION (changeset says four reference
  surfaces, five ship).
- Persisted (machine writer `ceremony findings append`): F5 (review-code,
  WARNING, docs-only, product, fold — config.md:65 states `config list` = 94
  rows while the table also lists the `pi` extension section which `config
  list` does not emit) and F6 (review-seo, WARNING, docs-only, product, fold —
  the new es mirrors' in-body links use the en form, so built /docs/es/… emits
  href /docs/guides/… beside its own hreflang=es). V5/V6 verification marks +
  R4 review mark (cycle 2). Corpus delta
  `20270101-1180-docs-site-content-gaps-persist-2.json` (+2 findings, +1
  review mark) — corpus-delta-check PASS.
- Receipt: `review-receipt emit --pr 1185 --head 1dd06b979 --verdict
  REVIEW-FAIL --cycle 2 --findings 2 --scope-base main` → posted;
  verify = REVIEW-FAIL cycle 2 findings 2 at the head.
- Commits: `9766a0afe` (persist) · `16bc1c797` (corpus delta) — pushed,
  pre-push gate PASS 21/21.
- **Two-cycle cap reached**: cycle 1 folded (leg 5) + cycle 2 found two new
  fix-now rows. Per REVIEW_PROCESS §Two-cycle cap a third cycle never starts
  unless the owner explicitly instructs it — `unit-route` now says route
  `product`, next `/unit-lane 1180-docs-site-content-gaps`. The owner decides.
- Relay state set to **Needs help** (see status.md).

## Leg 6 (cont.) — 2027-01-02 · owner-instructed 3rd review → cycle 4 confirmation → REVIEW-PASS → Complete

- Owner answered the loop-cap question: "3rd review". Cycle 3 ran the whole-surface
  review at head d6378b3a6 (isolated finders): a11y PASS (1 SUGGESTION) · brand PASS
  (2 SUGGESTION) · seo PASS (2 SUGGESTION) · code FAIL (2 WARNING + 6 SUGGESTION).
- Persisted F7 (es guide lane-flow link left in the en form after the F6 fold) and F8
  (parity-sweep /es/ probe accepted the en root) via the machine writer; R5 + V7/V8 marks;
  review-change:fail receipt cycle 3 at d6378b3a6 (findings 2).
- Folded F7/F8 at fcb263e82: the sweep's /es/ probe resolves the es tree only (no en
  fallback) with the en-only targets declared in `EN_ONLY_TARGETS` (reference/lane-flow,
  reference/gate-lifecycle, reference/release-train); negative test: /es/reference/packages/
  reds, declared targets pass. Corpus deltas persist-3 (+2 findings +1 mark) + fold-3
  (-2 findings); corpus-delta-check PASS; ledger-provenance PASS; promise-coherence PASS.
- Cycle 4 confirmation review at head 8e19d44c3 (isolated finders): a11y PASS (2 SUGGESTION)
  · brand PASS (2 SUGGESTION) · seo PASS (0) · code PASS (3 SUGGESTION) — no fix-now row.
  review-change:pass receipt emitted; gate receipt re-run at the head (15 pass / 1 fail /
  6 skipped, the standing test-economy-diet red); unit doc gained `## REVIEW-VERDICT`
  (0 material, 7 report-only) — its commit fa3bfd644 voided the prior receipt, re-emitted
  at fa3bfd644 (current).
- Close-out: relay check PASS (State: Complete, Phase: done) · relay closeout PASS
  (receipt current at fa3bfd644) → Next: /audit-pr PR #1185.
- Commits: 729036196 (fold F7/F8 log citations) · 8e19d44c3 (cycle-3 persist + fold corpus
  deltas) · fa3bfd644 (REVIEW-VERDICT) — pushed, pre-push gate PASS 21/21.
- Next: the owner runs audit-pr / merges PR #1185 (the relay is Complete; no further leg).
