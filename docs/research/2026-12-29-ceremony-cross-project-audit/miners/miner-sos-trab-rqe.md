# Forensic audit: workflow-caused defects in three agentic-workflow consumer projects

Read-only evidence mining of `~/projects/sosfelinosbasti`, `~/projects/trabunquen`, `~/projects/rqe.es`.
Categories: (a) runner/skill commands invoked wrong; (b) skill/doc contradictions causing bugs; (c) bad skill instructions causing wrong/incomplete builds; (d) init-workspace/substrate defects; (e) useless ceremony (output nobody consumes); (f) review defects.
Every finding is pinned to file:line evidence and carries a reproduction command. Unpinnable claims were discarded.

---

## Project sosfelinosbasti (largest corpus: 41 feature units, 89 fix units, 166 journal fragments)

### Fst-S1 [e] (confidence: HIGH) — Journal fragment carrier never aggregates; docs/LOGS.md decays into a misordered, duplicated append log
Evidence: `~/projects/sosfelinosbasti/.agentic-workflow/journal/` holds **166 fragments** accumulated since 2026-11-21 while `.agentic-workflow/journal.md` promises "the aggregator is the **only** writer of docs/LOGS.md" and a weekly merge PR. No install: `.github/workflows/` contains only `agentic-workflow-journal.yml.example` (never renamed), and `git log --all --oneline --grep='journal aggregate'` is empty; `docs/LOGS.md` is 100% manual appends, misordered (the 2026-11-02 entry sits between 2026-07-16 and 2026-07-24 — `docs/LOGS.md:48,62,74,123`) and duplicated (two entries, `docs/LOGS.md:1` and `:12`, report the **same 3 commits** `aa36927...12d8e12` ~1 h apart with different summaries).
Repro: `cd ~/projects/sosfelinosbasti && rg -n '^## 2026' docs/LOGS.md | head -14` (timestamp disorder) and `ls .agentic-workflow/journal | wc -l` (166, growing) and `git log --all --oneline --grep='aggregate'` (no aggregator run).
Root cause (workflow defect): init-workspace installs the carrier + doc but the merge wiring is optional and nothing in the workflow detects "fragments piling up unconsumed" — the shipped state is exactly the "fragments accumulate" mode the doc warns about.
Suggested upstream fix area: init-workspace consent flow + a workflow-status sensor row (journal-carrier depth) or a default CI wiring.

### Fst-S2 [a] (confidence: HIGH) — Journal/session writer's `origin/main...HEAD` probe crashes on non-main-first repos; a junk-fragment cascade followed
Evidence: ≥12 journal fragments record the writer failing with `git diff origin/main...HEAD: no merge base`, e.g. `.agentic-workflow/journal/20261219T044319Z-dev-narrative-01a28c15-8e0d-756c-8884-d08ca14ad1c7.md:9` ("hand-written fallback — runner session-close/journal write exit 1 on this clone"), `20261123T140025Z-fix-334-...md:24`, `20261225T160644Z-feat-41-...md:6` (`crashes on git merge-base origin/main HEAD`), `20261226T171200Z-feat-33-...md:8`. Failure cascade: a bare retry on the broken writer path wrote placeholder garbage fragments — `.agentic-workflow/journal/20261226T210601Z-feat-17-chip-lookup-narrative-01a2b419-5eaf-7418-9480-a398a19e5bb4.md` contains only `Summary: x / Decisions: x / Next: x` and a sibling whose Summary is `test` (both later `Supersedes:`-marked).
Repro: `rg -n 'no merge base' .agentic-workflow/journal/ | head -12`; `rg -n 'Summary: (test|x)$' .agentic-workflow/journal/20261226T21*.md`.
Root cause (workflow defect): the writer hard-pins `origin/main` as the fact-collection base; any dev-rooted branch, orphan main (this repo) or shallow clone fails the whole write instead of degrading to a declared base (the working `--base origin/dev` exists but is undocumented as the fix).
Suggested upstream fix area: runner journal/session-close git-facts step — base resolution chain (upstream → default branch → `--base`), never `origin/main` first; and refuse-or-replace placeholder fragments instead of shipping `Summary: x`.

### Fst-S3 [a] (confidence: HIGH) — Runner invocation traps encountered in-lane: wrong `bunx runner` package, ~30 s typed-door truncation, canary pin without `review-change` service, crashing `ceremony review cite`
Evidence: `.agentic-workflow/journal/20261220T223008Z-fix-374-cat-slug-narrative-01a2952c-f544-756c-8884-d131053304b3.md:6`: "`bunx runner` resolves the WRONG npm package (use the pinned agentic-workflow bin); the typed agentic_workflow_run door truncates at ~30s (long ops go through bash on the absolute bin path); `ceremony review cite` still crashes upstream (citeMain undefined) — worked around via `review-receipt emit`". `.agentic-workflow/journal/20261226T211908Z-feat-17-chip-lookup-narrative-01a2b424-4f64-7418-9480-a39e0e860f13.md:6`: "The pinned runner (5.1.0-canary.20261225.2) has no review-change service (refuses 'Unknown service'), so the review ran by hand and the receipt went through review-receipt emit".
Repro: `rg -n 'WRONG npm package|Unknown service|citeMain' .agentic-workflow/journal/ | head -6`.
Root cause (workflow defect): skill prose lets agents reach the wrong binary/package; the sub-30 s typed door silently truncates long runner ops (defeating the feedback-channel contract); canary pins outpace the services the lane's close-out ladder requires.
Suggested upstream fix area: runner-contract invocation pinning (`runner resolve`), typed-door timeout/streaming, and canary pin ↔ service surface parity.

### Fst-S4 [b] (confidence: HIGH) — AGENTS.md named review skills that do not exist, silently skipping five review axes
Evidence: `docs/fix/313-companion-review-skill-names/SPEC.md` § Root cause (verbatim): "`AGENTS.md:520-521` … still carries the pre-rename skill keys: `- UI: design-review, accessibility-review, brand-review` / `- Web: web-perf, an SEO skill`. … `review-change` and `product-audit` compose this block by name, so a routed lookup against the stale names silently skips the design, accessibility, brand, performance and SEO axes." Fix #258 (`docs/fix/258-register-missing-skills/SPEC.md` § Root cause) had already repaired `code-review→review-code`, `security-review→review-security`, `verify→review-verify`, `tech-debt→review-debt` in the same block one iteration earlier — the same defect class needed **two** fixes.
Repro: `rg -n 'design-review|accessibility-review|brand-review' docs/fix/313-companion-review-skill-names/SPEC.md`.
Root cause (workflow defect): the init-workspace-written skill registry block carried pre-rename keys; no gate recomputes "skill names named in the guide exist in the installed pack".
Suggested upstream fix area: substrate validator (guide-named skills must resolve against the installed pack — the sos fix #313 pattern), applied to the copy template emits.

### Fst-S5 [d] (confidence: HIGH) — gate-receipt: consumer-only ceremony; any docs commit stales the receipt; no lane step produces it (audit-pr then blocks)
Evidence: `.agentic-workflow/journal/20261125T203444Z-fix-288-raffle-validation-messages-narrative-01a213be-c6d4-708b-a681-cd855b6417cb.md:6`: "gate-receipt is consumer-only ceremony (no producer in lane steps) … the reactive safety net swallowed the stale route — review-change downgraded to advisory without routing to gate-receipt run, causing a **silent 8-hour loop** before audit-pr blocked". docs/fix/338 SPEC § Why: a clean first push refused by the whole-tree fallback (`15 finding(s) · verdict FAIL` on 1634 files while the scoped run reported `0 finding(s) · verdict PASS`). File 338 fold (`.agentic-workflow/journal/20261125T205600Z-fix-338-fold-narrative-01a213bd-...md`): deleting the receipt swaps `stale(4)` for `missing(3)`, restoring it keeps `stale(4)` because its 379-entry manifest never covens `docs/ROADMAP.md` — producing the F3–F5 fold dispute. Same class in rqe (R4) → upstream issues agentic-workflow#728/#954.
Repro: `sed -n '/## Why/,+12p' docs/fix/338-secret-scan-false-fail/SPEC.md`; `rg -n 'consumer-only ceremony' .agentic-workflow/journal/20261125T203444Z-*`.
Root cause (workflow defect): audit-pr consumes a receipt whose producer (a) is not sold as a lane step and (b) signs a manifest scope that excludes the docs surfaces every unit touches — the carrier disk-warps on every close-out commit.
Suggested upstream fix area: gate-receipt producer in execute-phase close-out (sos fix 288's "fix A"), manifest auto-derivation from changed paths, review-change reroute to `gate-receipt run` instead of advisory.

### Fst-S6 [f] (confidence: HIGH) — Review's own defect attribution was wrong (F43): reviewer blamed the reformat for a shipped-in-`is:inline`-body defect
Evidence: `docs/LOGS.md:151-168` (feat/44 review-change cycle 7): "**The review's own attribution was wrong and was corrected with evidence.** `node --check` accepts both `querySelector<HTMLDivElement>(…)` and `querySelector < HTMLDivElement > …` — in an `is:inline` body (never transpiled; verified against the built server chunk) both parse as a comparison chain that evaluates to `false`. The defect shipped with the raffle page, Prettier only re-spaced dead syntax."
Repro: `rg -n "The review's own attribution was wrong" docs/LOGS.md`.
Root cause (workflow defect): review isolated-finder passes used a parser (`node --check`) that accepts non-browser TS inside `is:inline`, and delta review over a repo-wide reformat presumes the diff introduced the defect without checking the pre-image.
Suggested upstream fix area: review-change finder contract for `is:inline`/raw-script surfaces (parse as browser JS; open the pre-image when blaming a reformat).

### Fst-S7 [f] (confidence: HIGH) — Review cycles routinely exceed the two-cycle cap; one unit burned all 3 attempts, another stalled `State: Needs help` with a CRITICAL row open
Evidence: `docs/LOGS.md:151`: feat 44 "review-change cycle 7 … the two-cycle cap is long past; it needs the owner's explicit instruction, as every cycle here has been". `docs/LOGS.md` 2026-11-24 entries: feat 49 cycles 3 and 4 (user-instructed), each admitting new fix-now rows (F5–F8, then F9–F10). `.agentic-workflow/journal/20261222T143423Z-feat-42-permission-system-narrative-01a29c54-aaf8-75ce-9242-6721530cb0c9.md:6`: cycle 2 REVIEW-FAIL with 8 new rows (incl. "F3 CRITICAL security escalation with red reproducer") and "the baton is State: Needs help — per review-change a third cycle never starts without the owner's explicit instruction". `docs/fix/374-cat-slug/review-findings.md:7`: F5 (critical, slug-recycling 410) found only because "Review attempt 1 (E17) exercised the 301 side only" — 3/3 budget consumed to reach PASS.
Repro: `rg -n 'cycle [0-9]' docs/LOGS.md | head`; `rg -n 'Needs help|attempt 3 of 3|third review cycle' docs/LOGS.md .agentic-workflow/journal/ | head -12`.
Root cause (workflow defect): the cap lives as prose convention; new fix-now rows keep regenerating per cycle because each fold re-triggers delta review on its own bytes (self-feeding loop), and lane close-out has no rule for an unverified CRITICAL row at cap.
Suggested upstream fix area: review-change loop mechanics — count cycles mechanically, bound new-row regeneration (e.g. only rows on bytes a fold introduced), and define the CRITICAL-at-cap stop rule (never silently Need-help for weeks: unit 42's PR sat open).

### Fst-S8 [d] (confidence: MED) — Fix 88-91's frozen acceptance criteria were never reconciled to what shipped; the SPEC still shows unchecked AC boxes
Evidence: `docs/fix/88-91-security-hardening/SPEC.md:178-190` (AC: "`src/pages/api/dev/feature-flags.ts` GET and POST check session + `requireRole(user, 'admin')` … returning 401…", plus "wrangler.jsonc has a `triggers.cron` entry…") vs shipped code: `rg -n 'requireRole|getSession' src/pages/api/dev/feature-flags.ts` → **no matches** (shipped guard is the token-based `flagsGuard` + 404-outside-dev, `src/pages/api/dev/feature-flags.ts:15-52`), and cron now lives in `cloudflare.config.ts:22` (`wrangler.jsonc` deleted by fix 46). The SPEC has no `## Log`/evidence reconciliation (256 lines, `% grep -c 'E[0-9]'`=0) and `docs/ROADMAP.md` `## Fixes` retired merged-row history, so neither the AC boxes nor a follow-up record the supersession.
Repro: `rg -n 'requireRole|getSession' src/pages/api/dev/feature-flags.ts` (empty) then `sed -n '178,181p' docs/fix/88-91-security-hardening/SPEC.md`.
Root cause (workflow defect): legacy unit-doc@1 carriers gained no acceptance-reconciliation step before the retention pass (#352) re-cut them content-preserving — superseded ACs remain "open" forever and a future agent reading the SPEC is misinstructed.
Suggested upstream fix area: retention/settle pass must record superseded acceptance criteria at re-cut (the unit-doc@2 `## Future`/decision record), and compute phase acceptance drift like sos's own `ceremony acceptance check-drift`.

### Fst-S9 [d] (confidence: HIGH) — Local gate verdict depends on the host Bun version: a BOM assertion fails on bun ≥1.5 only, making MERGE-READY "mechanically unreachable" for weeks
Evidence: the pin `expect(body.startsWith('\uFEFF')).toBe(true)` at `src/pages/api/app/contacts/_contacts-guard.test.ts:138-139`; `.agentic-workflow/journal/20261220T223008Z-fix-374-cat-slug-narrative-01a2952c-...md:6`: "Gate receipt recorded honestly as verdict fail: its sole red step is the pre-existing contacts CSV-BOM test (fix #376 — host bun 1.5.0 Response.text() strips the BOM; CI's pinned bun 1.4.4 is green) … Local MERGE-READY is mechanically unreachable until fix #376 lands (gate-receipt verify requires verdict pass)". Through 2026-12-26 every unit (16, 17, 31, 33, 41, ...) repeats "bun test N pass / 1 fail = the pre-existing contacts CSV-BOM assertion (fix #376)" — and `ls docs/fix | rg 376` shows the fix unit **never opened**; `rg -n '376' docs/ROADMAP.md` empty.
Repro: host `bun test src/pages/api/app/contacts/_contacts-guard.test.ts` on bun 1.5 (red, BOM assert) vs CI pin 1.4.4 (green); `rg -n 'CSV-BOM' .agentic-workflow/journal/ | wc -l` (≥15 repetitions across 15+ units).
Root cause (workflow defect): the verification contract does not pin tools locally (only CI pins bun 1.4.4), and the standing-red escape hatch ("reproduce without this unit's diff, never silence") was exercised 15+ times without triaging the known-issue into the fix lane — the workflow turned a red gate into furniture.
Suggested upstream fix area: setup-env gate (pin/broadcast the gate's runtime versions), plus a workflow-status/likeness rule forcing a `fix/` unit after N standing-red gate runs.

### Fst-S10 [c] (confidence: HIGH) — batch-scheduler's surfaceKey recognizes only the dogfooding repo's layout; every consumer project degrades to `surface-unknown` → fully serialized parallel plans
Evidence: `docs/LOGS.md` 2026-11-24T15:31 entry: "`surfaceKey()` in agentic-workflow's packages/agentic-workflow/src/batch-scheduler/index.mjs only recognizes this repo's own tree layout (skills/, packages/, scripts, docs, template, .github) — every other project degrades to `surface-unknown` → `blind-spot` → fully serial plans … live repro of `--infer-surfaces` on issues 114/333/341 all emitting `surface-unknown`" (upstream issues #716/#717). Consumer workaround shipped as `scripts/patch-scheduler.js`, `scripts/batch-scheduler-wrapper.sh`, `scripts/patch-surfaces.sh` ("runtime workarounds; owner manages launching — they are not committed").
Repro: `rg -n 'surface-unknown' docs/LOGS.md` and `sed -n 1,20p scripts/patch-scheduler.js`.
Root cause (workflow defect): the parallel-batching planner hardcodes its own repo's vocabulary as the world's surface model — the exact vocabulary-residency class (IR1's consumer-side mirror).
Suggested upstream fix area: batch-scheduler surface model: project-declared vocabulary earned by init-workspace (sos's own design note — file when known / parent dir when in doubt / honest `surface-unknown`).

### Fst-S11 [f/a] (confidence: MED) — Concurrent sessions on one checkout: sibling ceremony processes swept staged edits into mislabeled docs(log) commits
Evidence: `.agentic-workflow/journal/20261216T173011Z-feat-52-cat-surfaces-narrative-01a27fca-3261-7053-bbfb-8b0fdaea992a.md:6`: "Concurrent sibling log-session/session-close processes hold the worktree index.lock and sweep staged working-tree changes into mislabeled docs(log) commits (the index.astro edit landed inside 4ee0062) — waited for the lock to clear instead of deleting it". Same class in `20261226T211908Z-feat-17-chip-lookup-narrative-01a2b424-...md:6` ("a stale git index.lock made the first commit sweep staged journal fragments; reset --soft, re-made").
Repro: `rg -n 'index.lock|sweep staged' .agentic-workflow/journal/ | head -6`.
Root cause (workflow defect): the journal writer commits with a broad `git add` of its own fragments while other lanes' staged work shares the index — no scoped staging (pathspec-limited add) and no lock-cooperation contract.
Suggested upstream fix area: runner journal/session-close commit plumbing (pathspec-scoped staging; detect foreign index.lock and defer).

### Fst-S12 [d] (confidence: MED) — Substrate emitted names for things that do not exist: a skill-referenced `scripts/session-close.mjs`, and a 30-day window where the fragment carrier had no writer binary on PATH
Evidence: `docs/LOGS.md:170-180` (init-workspace upgrade 2026-11-02): "Residuals: … (3) `agentic-workflow` binary not on PATH so index hooks are silent no-ops until installed; … Consider `scripts/session-close.mjs` for future manual session logs (skill references it but it doesn't exist yet)". `docs/LOGS.md:202-212` (2026-11-21): "Journal fragment carrier is opted in … but its writer binary (`agentic-workflow`/`runner`) is not on PATH (residual known since the 2026-11-02 log)" — for ~3 weeks the opted-in carrier had no writer, and functions degraded silently by design ("silent no-op hooks").
Repro: `rg -n "session-close.mjs|silent no-ops" docs/LOGS.md`.
Root cause (workflow defect): skills reference scripts by path with no existence gate, and init-workspace treats "binary absent" as a residual rather than blocking the carrier opt-in.
Suggested upstream fix area: init-workspace post-install verification (setup-env-style doctor for referenced scripts/binaries before enabling carriers/hooks).

---

## Project trabunquen (Custodian; 7 feature units, 103 journal fragments, 7 relay packets)

### Fst-T1 [e] (confidence: HIGH) — Relay batons stuck `State: Active` after their PRs merged; packet state contradicts the forge and the roadmap
Evidence: `.agentic-workflow/relays/01-runtime-base/status.md:3` (`State: Active`, `Legs: 5 → 6`, "P9 … and P10 … remain") and `.agentic-workflow/relays/04-guard-policy/status.md:3` (`State: Active`, "Legs: 3 done → 4") while `docs/ROADMAP.md:11,14` record rows 01 and 04 as `done · [#4]` / `done · [#14]` (PRs merged the same week). Journal `20261216T141310Z-main-narrative-01a277ec-...md:5`: "stale relay packets 01/04 (State: Active on main though PRs #4/#14 merged — the Complete state was lost in the bc639b4/425b593 conflict merges) recorded as bookkeeping-only housekeeping".
Repro: `head -3 .agentic-workflow/relays/01-runtime-base/status.md .agentic-workflow/relays/04-guard-policy/status.md` then `rg -n '^\| 0[14] ' docs/ROADMAP.md`.
Root cause (workflow defect): the baton is one git-tracked file whose Complete write can be lost in a merge conflict, and no gate reconciles packet state against the forge/roadmap (the "bookkeeping-only" label itself proves nobody consumes the stale state).
Suggested upstream fix area: relay check/closeout — a reconciliation step ("packet says Active but row/PR is merged: settle or refuse") and merge-safe baton storage (regenerate state from log).

### Fst-T2 [e] (confidence: HIGH) — Three ceremony surfaces are systematically "declared absences": staged-verification refuses spec-by-reference units; relay tier routes + budgets manifest unconfigured so legs inherit the conductor's model
Evidence: `.agentic-workflow/journal/20261216T164547Z-feat-06-guard-view-narrative-01a27f57-128d-7053-bbfb-8adfdb5a3d32.md:5`: "staged-verification declared absent for this spec-by-reference unit shape (**the tool reads only the legacy `## Acceptance criteria` heading**; ac-hash E7 is the freeze receipt)" — repeated in unit 07's leg 1 (`20261216T223810Z-...md:5`: same refusal, "the GATE-RAN receipt carries the verification"). `20261216T141310Z-main-narrative-01a277ec-...md:5`: "relay tier routes and the budgets manifest are declared absences in this workspace (the F2/F3/F4 precedent), a leg inherits the conductor's model unless the operator passes model on dispatch".
Repro: `rg -n 'declared absent|declared absences' .agentic-workflow/journal/ | head -8`.
Root cause (workflow defect): staged-verification implemented for the legacy `## Acceptance criteria` shape only, so the modern spec-by-reference carriers — the schema's recommended shape — always fall back to a prose-declared absence; unbudgeted/unrouted relay tiers are then inherited silently from the operator's own model.
Suggested upstream fix area: staged-verification reading unit-doc@2 (S/AC sections) + init-workspace emitting relay tier routes/budgets defaults instead of recording absences.

### Fst-T3 [e] (confidence: HIGH) — The diff-guard is normalized into submission: 8+ phase exceptions recorded, ceiling never tuned, output consumed by nobody
Evidence: `.agentic-workflow/journal/20261216T223808Z-feat-07-...md:5` ("The diff-guard BREACH (1227 lines / 3 files vs 400/8) was recorded as the phase exception G-P2 — same suite-first weight P1 carried"), unit 07 P1 (`1140/12`), unit 06 P1 (`1489/15`), unit 06 P2 (`615/5`), unit 06 P4 (`1673/18`), unit 07 correction (`949/10`, `564/11`). Every record ends "no line deleted to fit" — the guard's only consumer is the exception note.
Repro: `rg -n -i 'diff-guard (BREACH|breach)' .agentic-workflow/journal/ | head -12`.
Root cause (workflow defect): a hard byte ceiling (400/8) that no test-first unit can meet (each phase ships a suite beside the module) trains the habit "record an exception"; the gate produces a value whose consumers (the review, the receipt) skip it.
Suggested upstream fix area: diff-guard calibration per phase kind (suite-bearing phases measured as modules+suites), or a per-unit ceiling declared at plan with the reviewer as consumer.

### Fst-T4 [a] (confidence: MED) — Cross-host runner invocation quirks discovered mid-leg: Windows-symlink silent exits, gate-receipt head_sha provenance lagging amends, `.pi` broken symlink
Evidence: `.agentic-workflow/journal/20261216T170023Z-feat-06-guard-view-narrative-01a27f90-7ec4-7053-bbfb-8af5487e3edc.md:5`: "The gate receipt tool's head_sha provenance lagged the amend chain by one commit — recorded honestly in the baton … Windows: agentic-workflow subcommands exit silently through the symlink in some shells; run via `bun <abs path to bin>` and verify by exit code." Unit 06 leg 5 (`20261216T170309Z-...md:5`): "the `.pi/` agentic-workflow path is a broken symlink — the runner resolves via /home/agent/.bun/install/global/node_modules/...".
Repro: `rg -n 'exit silently|broken symlink|provenance lagged' .agentic-workflow/journal/ | head -6`.
Root cause (workflow defect): runner lookup depends on ambient symlink layout with silent (exit-0-less) failure modes, and the receipt's head binding desynchronizes from amend workflows.
Suggested upstream fix area: runner resolve (canonical binary resolution + audible failure), gate-receipt head re-binding on amend.

### Fst-T5 [e] (confidence: MED) — Path-protection ceremony armed post-hoc with blank `**/` globs; the guard then fires red on the reviewer's own test corrections
Evidence: unit 07 leg 2 (`20261216T223810Z-...md:5`): "The path-protection checkpoint was unarmed workspace-wide (no path-protection-plan@1 in any unit — **malformed-declaration**); armed it in the SPEC's P1 block (created rows with **/ globs covering both path spellings…)". Leg 5 (`20261216T223956Z-...md:6`): "R2 BLOCKED on the P5 path-guard going red over the three test files the R1 correction edited, corrected with a path-protection-records record."
Repro: `rg -n 'malformed-declaration|\*\*/ globs|path-guard going red' .agentic-workflow/journal/ | head -8`.
Root cause (workflow defect): path-protection plans are optional declarations invented at failure time with catch-all `**/` rows (protecting everything = protecting nothing), and the guard has no reviewer-edit exemption, so fresh-context review — the workflow's own mandatory step — trips it.
Suggested upstream fix area: path-protection plan template emitted at triage (real globs), and a `review-edit` reason in PATH_GUARD_REASONS for holder-legit edits.

### Fst-T6 [e] (confidence: LOW) — The journal entry contract is violated by the mechanical writer itself (`Commits: pending` carries no sha)
Evidence: `~/projects/trabunquen/docs/LOGS.md:38,45` (the only two entries): "- **Commits:** pending (this entry lands with the registration commit)" and "pending (lands with the next registration commit, if any)" — the entrygrammar (`## <ISO> … - **Commits:** <n> (`<short-sha>…`)`) is defined 20 lines above and never satisfied; both fragments sit in the carrier too (`20261212T032206Z-main-narrative-local.md`).
Repro: `sed -n '36,50p' docs/LOGS.md`.
Root cause (workflow defect): the sessions closed before committing, and the writer emits "pending" instead of writing after the commit or leaving a typed TODO row a later step must discharge — the promise is consumed by nobody.
Suggested upstream fix area: log-session writer — either post-commit insertion or a pending-ledger the next session's close-out must reconcile.

---

## Project rqe.es (1 feature unit, 1 fix unit, 17 journal fragments, 1 relay)

### Fst-R1 [a] (confidence: HIGH) — Relay legs self-chain and the conductor re-dispatches: seven sessions collided on one checkout, reverted each other's edits, phantom ask_user, duplicate commits, owner ordered a full stop
Evidence: `.agentic-workflow/journal/20261213T203748Z-feat-01-admin-github-account-narrative-01a26c09-924e-7515-a9d3-b9834fa1946f.md:5`: "double-dispatched legs 2 and 3 on top of the legs' own self-chaining — parallel duplicate legs collided on the checkout (reverted edits, phantom ask_user, duplicate docs-only commits) and the owner ordered a full stop … Root cause: relay legs SELF-CHAIN (each leg's relay-runner flow ends by dispatching its successor), so the baton cursor cannot distinguish 'dispatched, running' from 'stale' — a conductor that polls the packet will always re-dispatch". Containment required a raw sessiond-socket sweep (`POST /sessions/<id>/stop` for 7 sessions).
Repro: `sed -n '1,12p' .agentic-workflow/journal/20261213T203748Z-feat-01-admin-github-account-narrative-01a26c09-924e-7515-a9d3-b9834fa1946f.md`.
Root cause (workflow defect): the baton's state space has no "dispatched" value, and self-chaining plus conductor polling are both sanctioned patterns — together they guarantee duplicate legs.
Suggested upstream fix area: relay-runner cursor semantics (`Legs: N→N+1 dispatched · session <id>` on dispatch), dispatch idempotency token in the packet, and a documented single-writer rule for one checkout.

### Fst-R2 [a] (confidence: HIGH) — Baton cursor lies; a leg re-executed an already-done phase against a moving tree
Evidence: `.agentic-workflow/journal/20261213T204041Z-feat-01-admin-github-account-narrative-01a26c2f-fec1-7515-a9d3-b98b35b3330b.md:5`: "picked up from a stale baton (Legs 1 → 2, Phase P14). Reality check first: P13 and P14 were already committed and pushed (5636f55, 46b50c9)… a concurrent conductor session had meanwhile settled F20 as option 2 and carried the relay to Complete — so this leg's own edits were superseded rather than landed." Leg 4 (`20261213T204230Z-feat-01-admin-github-account-narrative-01a26c36-...md:5-6`): "a second live pi-web session works the same checkout. It reverted leg 4's uncommitted src/**+tests/** edits twice … a mid-write overwrite of the tracked decisions.md was restored from HEAD".
Repro: `rg -n 'stale baton|reverted leg 4|second live' .agentic-workflow/journal/ | head -8`.
Root cause (workflow defect): same single-writer gap as R1 — multiple relay sessions and the conductor share one working copy with no lease; `status.md` is written behind reality.
Suggested upstream fix area: relay checkout lease (claim row + stale-lease TTL), reality-check step made a gate (HEAD/origin probe before slice selection) instead of a learned lesson.

### Fst-R3 [c] (confidence: HIGH) — The SPEC itself contradicted the unit's frozen test ("clamp to totalPages" vs frozen P11 "beyond-range page → empty row set"), forcing an owner stop-skip intervention mid-leg
Evidence: `.agentic-workflow/journal/20261213T203748Z-feat-01-admin-github-account-narrative-01a26c34-4efd-7515-a9d3-b99059aa914d.md:5`: "P15's SPEC box had said 'clamp to totalPages', which contradicted the frozen P11 case (page 3 → [], hasMore false) that no additions-only edit can preserve; the owner chose the overflow-guard reading and the SPEC carries a dated amendment. Rejected: it.skip of the frozen case (silences a committed expectation …) and rewriting it (barred outright)". A concurrent leg had even drafted the illegal `.skip`.
Repro: `rg -n 'clamp to totalPages|it.skip' .agentic-workflow/journal/20261213T20*.md`.
Root cause (workflow defect): planning/instruction text is not cross-checked against the unit's own frozen test fixtures at plan-snapshot time; the phase-lint gates check grammar, not semantic consistency with the frozen AC suite.
Suggested upstream fix area: phase-contract/plan validator: every AC-impacting phase instruction must resolve against the unit's frozen tests (or carry a dated amendment token at plan time).

### Fst-R4 [d] (confidence: HIGH) — audit-pr structurally blocks consumer projects: gate-receipt "declared absence" branch never reaches the merge consumer; init-workspace never emits the handshake script
Evidence: `.agentic-workflow/journal/20261213T163450Z-feat-01-admin-github-account-narrative-01a26d9c-0637-7515-a9d3-b9b474963ea4.md:4`: "VERDICT BLOCKED — gate-receipt missing (exit 3) … rqe.es's absence is the contract-legitimate 'absent' branch of gate-producer@1, recorded not fabricated. Filed upstream issue gtrabanco/agentic-workflow#954 for the real defect: **the declared-absence branch never reaches audit-pr's merge consumer, and init-workspace never emits a handshake script**."
Repro: `sed -n '1,10p' .agentic-workflow/journal/20261213T163450Z-feat-01-admin-github-account-narrative-01a26d9c-0637-7515-a9d3-b9b474963ea4.md`; locally: `ls scripts/local-gate.* 2>/dev/null` (never authored — the unblock route was never finished, PR #3 merged on human judgment alone).
Root cause (workflow defect): gate-producer@1 offers a legitimate "absent" state that audit-pr cannot read — scaffolding emits the vocabulary but not the producer or the consumer projection. See Fst-S5 for the producer-side sibling.
Suggested upstream fix area: audit-pr consumer + init-workspace consent-gated `scripts/local-gate.<ext>` emitter (upstream #954's fix A/B).

### Fst-R5 [e] (confidence: MED) — Relay packet budget is structurally unmeetable (charter alone ≈ 858/1200 est); batons are trimmed to pass, and receipt scope includes packet paths so every packet commit re-stales the receipt
Evidence: `.agentic-workflow/journal/20261213T204415Z-feat-01-admin-github-account-narrative-01a26c23-32f4-7515-a9d3-b987b2c3cfcc.md` decisions + `20261213T204407Z-feat-01-admin-github-account-narrative-local.md:5`: "Noted on the baton that relay budget FAILs structurally (charter alone is ~858 of the 1200 est ceiling; the pre-existing baton already exceeded it) so it is not mistaken for a fresh regression"; leg 4 stopped Needs-help because "Baton trimmed to pass the relay budget (1147/1200)". Receipt churn: rqe cycle-3 notes "the receipt was re-emitted at the resulting head eb83819 because it is head-bound" and trabunquen unit 52/07 record the same re-emit loop.
Repro: `rg -n '858 of the 1200|trimmed to pass' .agentic-workflow/journal/ | head -4`.
Root cause (workflow defect): the budget ceiling was set against a charter+packet corpus nobody measured; and the review-receipt scope manifest includes `.agentic-workflow/**` packet bytes, so ordinary packet bookkeeping invalidates the receipt it is supposed to protect.
Suggested upstream fix area: relay budget calibration (measure the emitted charter/packet), and exclude packet paths from review-receipt scope manifests.

### Fst-R6 [f] (confidence: MED) — Review subagent runs cancelled mid-axis by inbound messages; stale runs held all 8 concurrency slots and 6 of 8 axes degraded to inline sequential
Evidence: `.agentic-workflow/journal/20261213T163500Z-feat-01-admin-github-account-narrative-01a26c4d-c145-7515-a9d3-b99c8c646faf.md:5`: "Review passes were spawned as subagents but cancelled repeatedly whenever the parent turn was interrupted by an inbound message, and stale runs held all 8 concurrency slots — so six of the eight ran inline sequentially at the orchestrator's own tier (the documented fallback, no weak-tier degrade); recorded in the relay log so the next leg knows it is environmental."
Repro: `rg -n 'concurrency slots|ran inline sequentially' .agentic-workflow/journal/ | head -4`.
Root cause (workflow defect): review-change's parallel finder fan-out has no cancellation/re-claim policy for orphaned subagent runs in a chat-interruptible host; the fallback silently moves the review to one model for 6 axes, changing review strength mid-cycle.
Suggested upstream fix area: review-change fan-out orchestration (adopt-or-reclaim orphaned runs; declare tier mixing in the receipt).

### Fst-R7 [c/f] (confidence: HIGH) — The "gate errors" fix shipped a green type-check over a still-broken product: every short-link cache-miss redirect throws at runtime (KI-1), and the known full breakage was parked as a proposal instead of routed
Evidence: `docs/fix/1-astro-check-gate-errors/known-issues.md` § KI-1: "`src/vendor/d1/get-db-client.ts:6` calls `drizzle(env.DB)` with no config … `db.query.linksTable` is `undefined` at runtime, so `getLinkByPath` / `getActiveLinkByPath` / `getLinkById` (`src/db/schema/links/select.ts:9,19,33`) throw … every cache miss in the redirect path and every `insertNewLink` uniqueness probe fails"; `docs/fix/1-astro-check-gate-errors/decisions.md:5` rows it as a **Proposal** with "re-trigger when any redirect cache-miss … is reported". Today: `src/vendor/d1/get-db-client.ts:6` still `drizzle(env.DB)`; `src/db/schema/index.ts:1-3` still exports no relations; PR #2 merged (`5152259`… `89066e8`) and issue #1 closed with no follow-up KI-1 issue tracked anywhere (`docs/ROADMAP.md`, LOGS.md empty — the lane ended before any triage of KI-1/KI-2).
Repro: `cat src/vendor/d1/get-db-client.ts | sed -n '1,10p'`; `rg -n 'db\.query' src/db/schema/links/select.ts | head -3`; `rg -n 'KI-1' docs -l` (only the fix unit's own files).
Root cause (workflow defect): the unit's scope contract ("astro-check gate") allowed a green gate at a HEAD where the product's core redirect path still throws; the triage/classification contract routed a known, pinned, reproducible runtime breakage to "user triage" with no re-trigger — and no lane or issue-fold ever picked it up, because LOGS.md shows no session after the close-out.
Suggested upstream fix area: review-verify/audit-pr acceptance rule — a filed KI naming a live break of a shipped core path must route to `fix-now` (or a blocking manual-check row), never rest at proposal-only at PR merge time.

### Fst-R8 [e] (confidence: MED) — Mandatory manual checks repeated in six fragments before merge, no owner carries them, PR merged without a record
Evidence: `rg -l 'manual checks still owed' .agentic-workflow/journal/` → 6 fragments, each listing the same three checks ("Clerk widget renders English copy on /sign-in with Accept-Language: en; pager chevrons in both locales; unlimited counter updates without a reload"); PR #3 was merged (`git show 5152259` — "Merge pull request #3 from gtrabanco/feat/01-admin-github-account") with no observation, comment, or unit-doc evidence recording the checks performed.
Repro: `rg -n 'manual checks still owed' .agentic-workflow/journal/ | wc -l` (6) and `git log --oneline 5152259 -1`; search for any check-evidence elsewhere: `rg -n -i 'Accept-Language: en' docs/ | head` (none).
Root cause (workflow defect): the verification contract's `manual:` rows have no carrier of record after merge — six hand-offs repeated the obligation and the obligation evaporated at merge.
Suggested upstream fix area: audit-pr merge-gate — post a dated manual-check checklist as a PR comment/task and block "MERGE-READY" on owner ack (or verify via a browser-capture driver when declared).

### Fst-R9 [a] (confidence: LOW-MED) — Host package-script shims lie about the toolchain (`pnpm build` → bun build "Missing entrypoints"; `pnpm test` shim) discovered phase by phase
Evidence: `.agentic-workflow/journal/20261213T204415Z-feat-01-admin-github-account-narrative-01a26c23-32f4-7515-a9d3-b987b2c3cfcc.md:5`: "Host quirk recorded for the close-out: pnpm build resolves to bun build (Missing entrypoints), the real invocation is npx astro build, same class as the P12 pnpm test shim."
Repro: `rg -n 'pnpm build resolves to bun build|pnpm test shim' .agentic-workflow/journal/ | head -3`.
Root cause (workflow defect): setup-env's tool check exists (workflow setup contract) but the SPEC/baton inherited `pnpm <script>` invocations that resolve to different binaries on this host — the workflow propagated unverified commands into phase validators.
Suggested upstream fix area: setup-env doctor spanning the package-manager script surface (assert what `pnpm build` actually executes before phases cite it).

---

## Stats

| Metric | sosfelinosbasti | trabunquen | rqe.es |
|---|---|---|---|
| Units (features / fixes) | 41 / 89 | 7 / 0 | 1 / 1 |
| Journal fragments | 166 | 103 | 17 |
| Relays opened | 13 | 7 | 1 |
| Findings (H / M / L) | 12 (7H / 5M / 0L) | 6 (2H / 3M / 1L) | 9 (5H / 3M / 1L-M) |
| Category mix | e:4, a:4, b:1, d:2(3), c:1, f:4 | e:3, d:1, a:1, f:0, (T1 e, T2 e, T3 e, T4 a, T5 e, T6 e) | a:2, c:2, d:1, e:3, f:1 |
| Strongest cross-project signal | gate-receipt producer/scope gap (S5), batch-scheduler vocabulary (S10), writer base-probe (S2) | declared-absence ceremony (T2), diff-guard exception habit (T3) | relay self-chain/double-dispatch (R1, R2), KI-1 unrouted (R7) |

Overlap map (same workflow defect seen in ≥2 projects): producer-less/stale receipt (S5 sos ↔ R4 rqe, upstream #728/#954); review-receipt head/scope churn (S5/R5 ↔ trabunquen leg notes); diff-guard & path-guard exception escape (T3/T5 ↔ sos 334 fold F5); writer base/merge-base fragility (S2 sos ↔ rqe/trabunquen packet copy workarounds); multi-writer checkout races (S11 ↔ R1/R2); review cycle escape/regeneration (S7 ↔ rqe cap→owner uttering); declared-absence ceremony (T2 ↔ R4).

## Top 5

1. **Fst-R1 / Fst-R2 — relay legs self-chain + baton has no dispatched state → duplicate legs, reverted work, phantom asks, one-checkout races** (rqe.es; HIGH ×2). The relay's own mechanics destroyed work it was carrying; containment required a raw daemon sweep.
2. **Fst-S5 / Fst-R4 — gate-receipt is a consumer-only ceremony with a scope manifest that docs commits invalidate, and its legitimate "absent" state is invisible to audit-pr** (sos + rqe; HIGH). Produced the 8-hour silent loop, the merge-block on a green run, and upstream issues #728/#954.
3. **Fst-S2 — the journal writer hard-codes `origin/main...HEAD` and crashes on dev-rooted/orphaned repos, cascading into hand-written fallbacks and junk fragments** (sos; HIGH, ≥12 fragments). The workflow's own memory instrument fails on exactly the consumers it should serve.
4. **Fst-S10 — batch-scheduler's surface vocabulary only matches the dogfooding repo layout, serializing all parallel work in every consumer project** (sos; HIGH, upstream #716/#717). A performance feature that silently degrades everywhere except home turf.
5. **Fst-R7 — a pinned, reproducible runtime breakage of the product's core flow (KI-1: every cache-miss redirect throws) was left at "proposal" while the unit's gate went green and the PR merged** (rqe.es; HIGH). The review/triage contract let scope wording outrank a known full breakage.

---

*Method note: LOGS.md was read fully for each project; sos journal corpus sampled (newest 15 + all failure-named fragments) and every failing unit's SPEC/review-findings opened (374, 338, 288, 44, 49, 42, 88-91, 313, 258, 153, 251); claims without a repro command were dropped, including one candidate ("roadmap rows not settled post-merge") that inspecting docs/ROADMAP.md disconfirmed. All quote sources above were read from the working trees; nothing was modified.*
