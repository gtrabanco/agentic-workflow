# Log — 748-progressive-loading-second-pass

## Leg 0 (bootstrap)

2026-12-18 — packet created after the plan: charter (pointer to the unit doc +
its hashed ACs), baton (Draft → Active on the owner's relay answer), this log.
The owner was asked at the `relay-seam: ask` hand-off and answered **relay legs**
(question f95a1811-c344-4887-989f-4d3f59331bbc, answered 2026-12-18 — the only
question the lane owed). Leg count 15 = 14 execution legs + 1 coherence-review
leg. Seed commits: `4a938bac5` (unit doc + ledgers + decisions + roadmap planned)
+ the triage paste commit. Baton moved `State: Active`, `Legs: none → 1`,
`Phase: P1`. Next: dispatch leg 1 (P1 — fold-findings delete-row split).
Checks: `relay check` tiers leg 1 resolve PASS (cheap → nan/deepseek-v4-flash
via commands.execute-phase; strong → glm-5.3-flash via commands.review-change);
`relay budget` 608 est / 46 lines vs 1200/120 PASS.

## Leg 1 (P1)

2026-12-18 — P1 executed (fold-findings delete-row split): `skills/fold-findings/references/FOLD_DELETE.md` created with the `fix-now (delete)` row's three bounding rules moved verbatim (24 lines), and `skills/fold-findings/SKILL.md`'s section reduced to a one-hop pointer. Move-only, zero function change. Commit `ecafcf975`. Also regenerated `docs/generated/units.md` (stale at HEAD — the 748 row was missing; `runner docs-generate --check` PASS after). Checks: `runner skill-context --skill fold-findings` exit 0 → 7,463 est / 479 lines / 4 refs (was 7,722 / 496 / 3; ceilings unchanged), `bun test packages/agentic-workflow/test/review-loop-discipline.test.mjs` exit 0, `runner docs-generate --check` exit 0 PASS, `runner phase-lint` PASS. `bun scripts/local-gate.mjs` at this head fails `version-parity-content` (skills/ changed, 5.0.3 unchanged) — the changeset at P11 clears it per plan; `tests/perf-benchmarks.test.mjs` fails identically at HEAD (pre-existing, environment) and `tests/local-gate.test.mjs`'s three failures are caused solely by `version-parity-content` being red on a working tree, not by this leg. Evidence `E9` in the unit doc. Next: leg 2.

## Leg 2 (P2)

2026-12-18 — P2 executed (fold-findings claims split): `skills/fold-findings/references/FOLD_CLAIMS.md`
created (45 lines) with the `## Claim-evidence loop (S5)` section's claim ledger,
mandatory reproduction, loop-until-green, admission rule, the
`## Claim-evidence table` output shape and the `evidence-row@1` paragraph moved
verbatim, plus the one sentence `FOLD_PROCESS.md`'s receipt note used to import
from the body. `skills/fold-findings/SKILL.md`'s section reduced to a one-hop
pointer; `FOLD_PROCESS.md`'s note now names the `FOLD_CLAIMS.md` owner.
Move-only, zero function change. Commit `1968a9ce2`. En route: the root suite's
`tests/reading-coverage.test.mjs` reported `unrowed` for the two new
fold-findings references and this unit's pre-spec — the 646 ledger
(`docs/fix/646-docs-skills-reconciliation/second-read.md`) gained three rows and
the suite returned to exit 0. Checks: `runner skill-context --skill
fold-findings` exit 0 → 7,138 est / 450 lines / 5 refs (was 7,463 / 479 / 4),
`bun test packages/agentic-workflow/test/review-loop-discipline.test.mjs` exit
0, `bun test tests/invocation-drift.test.mjs` exit 0, `bun scripts/skill-lint.mjs
--skill fold-findings` verdict PASS, `runner unit-doc` validate ok, `runner
phase-lint` PASS. `bun scripts/local-gate.mjs` at this head still fails
`version-parity-content` (changeset lands at P11) and `tests/perf-benchmarks.test.mjs`
fails identically at HEAD (pre-existing, environment). Evidence E10. Next: leg 3.

## Leg 3 (P3)

2026-12-18 — P3 executed (fold-findings body reduction + dedup): Step 0's
findings-carrier schema detail (both carrier grammars and the `VERDICT: BLOCKED`
reconstruction recipe) and the four guardrail procedure paragraphs — re-review
skip default inversion (S9), net narration diff ≤ 0 (S10), defect identity by
mechanism (S4), per-file review state (S16) — moved verbatim into
`skills/fold-findings/references/FOLD_PROCESS.md` (new `§Findings carrier` and
`§Guardrail procedure` sections, body keeps one-hop pointers); the in-body
`swept: /…/ → expected <n> in <glob>` block plus its bounds narration deduped to
its owner, `sweep-declaration@1` in `skills/execute-phase/references/FOLDING.md`
(D2 rows 1–3), the binding sentence and the one-line declaration template kept.
Suite-pinned REPAIR-RECEIPT / freeze-batch / closing-block / decision-input
blocks byte-in-place (D1). Move-only + owner-backed dedup, zero function change.
Commit `c60a8beb2`.

En route: moving ~30 lines into FOLD_PROCESS.md pushed the reference to 4,065
est against its 3,473 ceiling, so the manifest's `fold-findings` row was
re-pinned early by the manifest's own arithmetic — `mainEstimateMax`
8,495 → 6,995, `mainLinesMax` 546 → 442, `referenceEstimateMax` 3,473 → 4,472,
new `referenceLinesMax` 262, both sources declared. P10 finishes the manifest
pass (the other three skills).

Checks: `runner skill-context --skill fold-findings` exit 0 → 6,359 est / 402
lines / 5 refs (was 7,138 / 450 / 5; baseline 7,722 / 496); `rg -c "swept: /"
skills/fold-findings/SKILL.md` exit 1 (0 hits — the P3 negative-capability pin);
`bun test packages/agentic-workflow/test/review-loop-discipline.test.mjs
tests/invocation-drift.test.mjs` exit 0 (13 pass); `runner skill-context` exit 0
PASS over 39 skills; `--routes --json` exit 0; `bun test
packages/agentic-workflow/test/check-skill-context.test.mjs` exit 0; `bun
scripts/skill-lint.mjs --skill fold-findings` verdict PASS; `runner unit-doc`
validate ok:true; `runner phase-lint` PASS; `runner docs-generate --check` PASS.
`bun scripts/local-gate.mjs` still red on `version-parity-content` (changeset
lands at P11) plus the pre-existing `tests/perf-benchmarks.test.mjs` env failure.
Evidence E11. Next: leg 4.

## Leg 4 (P4)

2026-12-18 — P4 executed (init-workspace conventions pointer): the
`## Unit document conventions (the adaptive lane)` body in
`skills/init-workspace/SKILL.md` reduced to a named pointer — the
`spec-by-reference` section list and the `Tasks`/`Findings` grammars now name
the two unit-doc templates (`docs/features/_TEMPLATE/SPEC.md`,
`docs/fix/_TEMPLATE/SPEC.md`), and the six AGENTS.md lane conventions (triage,
diff-guard, evidence rows, progress log, commit format, roadmap status) point at
`template/docs/workflow/WORKFLOW_CONVENTIONS.md` §Adaptive lane. The
legacy-14-section sentence and the pre-lane-install sentence kept (D2 row 4).
Move-only + owner-backed dedup, zero function change. Commit `8a1e36c0f` (skill
+ manifest arithmetic repair).

En route: a P3 manifest arithmetic defect was caught by the promise-coherence
suite — the fold-findings source sentence wrote `ceil(402 x 1.10) = 442` while
the checker recomputes 443. `mainLinesMax` 442 → 443 and the sentence corrected
in the same commit; `promise-coherence.test.mjs` back to 47 pass.

Checks: `runner skill-context --skill init-workspace` exit 0 → 8,007 est / 508
lines / 10 refs (was 8,197 / 520 / 10; baseline 8,197 / 520); `bun test
packages/agentic-workflow/test/journal.surfaces.test.mjs` exit 0 (14 pass);
`bun test packages/agentic-workflow/test/charter.test.mjs
packages/agentic-workflow/test/needs-input.test.mjs
packages/agentic-workflow/test/substrate.test.mjs` exit 0 (100 pass); `bun test
packages/agentic-workflow/test/promise-coherence.test.mjs` exit 0 (47 pass);
`bun test packages/agentic-workflow/test/doc-discipline.test.mjs
tests/invocation-drift.test.mjs` exit 0; `bun scripts/skill-lint.mjs --skill
init-workspace` verdict PASS; `runner skill-context` exit 0 PASS over 39 skills;
`runner skill-context --routes --json` exit 0 failures []; `runner
docs-generate --check` exit 0 PASS; `runner unit-doc` validate ok:true; `runner
phase-lint` PASS; `bun scripts/local-gate.mjs` still red on
`version-parity-content` (changeset lands at P11) plus the pre-existing
`tests/perf-benchmarks.test.mjs` env failure. Evidence E12. Next: leg 5.

## Leg 5 (P5)

2026-12-18 — P5 executed (init-workspace charter + guardrails condense): the
§Charter section in `skills/init-workspace/SKILL.md` condensed to its two owner
pointers — the identity-layer question list and its ceremony-profile seed now
name `references/BOOTSTRAP_DISCOVERY.md` §Charter interview, the layer-3
question list (objectives, Active objective, Standing requirements, the six
technical areas) and the deterministic writer (`charter state` / `charter land`
/ `charter check`) now name `BOOTSTRAP_DISCOVERY.md` §Charter interview +
`BOOTSTRAP_WRITE.md` step 4, and the materialization bullet drops the
feature-map/`Evidence driver` restatement (`MATERIALIZATION.md` + `audit-docs`
check 17 own it, D2 row 5). The seam-hooks guardrail bullet drops the two-gate
narration (`@gtrabanco/pi-agentic-workflow` README owns it, D2 row 6); the
Serena guardrail bullet drops the LSP-verification limits (`SERENA.md` owns
them, D2 row 6); §Consent's dispatch sentence now names `TURN_CONTRACT.md`
§Open questions as the owner of question shape + dispatch order (D2 row 6).
Move-only + owner-backed dedup, zero function change; the suite-pinned literals
(journal.surfaces triple, promise-coherence zero-prerequisite) stayed
byte-in-place. Commit `471141f92` (skill) + `1df887209` (unit-log E13).

Checks: `runner skill-context --skill init-workspace` exit 0 → 7,573 est / 484
lines / 10 refs (was 8,007 / 508 / 10; baseline 8,197 / 520) — AC1 target
beaten for this skill; `bun test packages/agentic-workflow/test/charter.test.mjs
packages/agentic-workflow/test/needs-input.test.mjs
packages/agentic-workflow/test/substrate.test.mjs` exit 0 (100 pass); `bun test
packages/agentic-workflow/test/journal.surfaces.test.mjs` exit 0 (14 pass);
`bun test packages/agentic-workflow/test/promise-coherence.test.mjs` exit 0 (47
pass); `bun test packages/agentic-workflow/test/doc-discipline.test.mjs
tests/invocation-drift.test.mjs` exit 0 (34 pass); `bun scripts/skill-lint.mjs
--skill init-workspace` verdict PASS; `runner skill-context` exit 0 PASS over 39
skills; `runner skill-context --routes --json` exit 0 failures []; `runner
docs-generate --check` exit 0 PASS; `runner unit-doc … validate` ok:true; `runner
phase-lint` SPEC.md PASS (14 phases, fingerprint fd94dc21). Manifest: the
init-workspace ceilings (8,928 / 568) carry headroom over the measured 7,573 /
484, so no re-pin was needed (P10 finishes the manifest pass). `bun
scripts/local-gate.mjs` still red on `version-parity-content` (changeset lands
at P11) plus the pre-existing `tests/perf-benchmarks.test.mjs` env failure.
Evidence E13. Next: leg 6.

## Leg 6 (P6)

2026-12-18 — P6 executed (execute-phase claim-loop split): the
`### 5. Claim-evidence loop (S5 — before post-step)` body in
`skills/execute-phase/SKILL.md` reduced to a one-hop pointer, its detail moved
verbatim to `skills/execute-phase/references/EXECUTION_CONTRACT.md` §
Claim-evidence loop (claim ledger, mandatory reproduction, loop-until-green,
admission rule, the `evidence-row@1` row-shape paragraph and the S13/S14 bounded
checkpoint — 35 lines). Move-only, zero function change (D2 row 8). Commits
`68b59159c` (skill + manifest) and `09ef81612` (unit-log E14).

En route: EXECUTION_CONTRACT.md is loaded by every `execute-phase:*` route, so
the eight route ceilings went red at the checker's arithmetic and were re-based
in the same commit — six-file routes 16,558 / 1,208 → 18,214 / 1,329, descope
17,208 / 1,253 → 18,929 / 1,379, final-pr 17,070 / 1,232 → 18,777 / 1,356 — each
with the issue #748 growth source declared in its `sources`. The execute-phase
skill ceilings (5,868 / 436) carry headroom over the measured 5,418 / 396; P10
finishes the manifest pass.

Checks: `runner skill-context --skill execute-phase` exit 0 → 5,418 est / 396
lines / 9 refs (was 5,725 / 423 / 9; baseline 5,725 / 423);
`bun test packages/agentic-workflow/test/relevant-files.test.mjs` exit 0;
`bun test tests/risk-tier-ceremony.test.mjs tests/invocation-drift.test.mjs
packages/agentic-workflow/test/doc-discipline.test.mjs` exit 0 (53 pass);
`bun test packages/agentic-workflow/test/promise-coherence.test.mjs
packages/agentic-workflow/test/check-skill-context.test.mjs
packages/agentic-workflow/test/relevant-files.test.mjs` exit 0 (58 pass);
`bun scripts/skill-lint.mjs --skill execute-phase` verdict PASS; `runner
skill-context` exit 0 PASS over 39 skills; `runner skill-context --routes
--json` exit 0 failures []; `runner skill-context --documents` exit 0 PASS;
`runner docs-generate --check` exit 0 PASS; `runner unit-doc … validate`
ok:true; `runner phase-lint` PASS (14 phases, fingerprint fd94dc21);
`bun scripts/local-gate.mjs` still red on `version-parity-content` (changeset
lands at P11) plus the pre-existing `tests/perf-benchmarks.test.mjs` env
failure. Evidence E14. Next: leg 7.

## Leg 7 (P7)

2026-12-18 — P7 executed (execute-phase pointer condense): four restatements in
`skills/execute-phase/SKILL.md` condensed to their owners (D2 row 9) — the
Orchestrate path paragraph → `skills/unit-lane/references/ORCHESTRATE.md` (delegate
brief, `resources admit`, model resolution, verify-by-running), the post-step
memory boundary → `skills/unit-lane/references/MEMORY.md` §1–§5/§7 (probe verdict,
payload, topic key, degradation), the descope guard →
`skills/execute-phase/references/DESCOPE.md` (two classes, dated `## References`
row, linked-amendment rule); the red-gate prose kept its exit-code/failing-test
recording and `--max-attempts 3` default. Owner-backed dedup, zero function
change; suite-pinned tokens byte-in-place. Commits `b35a4c9e1` (skill) and
`14f850291` (unit-log E15).

Checks: `runner skill-context --skill execute-phase` exit 0 → 5,327 est / 392
lines / 9 refs (was 5,418 / 396 / 9; baseline 5,725 / 423) — AC1 target beaten;
`bun test tests/risk-tier-ceremony.test.mjs` exit 0 (19 pass); `bun test
packages/agentic-workflow/test/relevant-files.test.mjs
tests/risk-tier-ceremony.test.mjs` exit 0 (29 pass); `bun test
packages/agentic-workflow/test/doc-discipline.test.mjs
tests/invocation-drift.test.mjs
packages/agentic-workflow/test/promise-coherence.test.mjs
packages/agentic-workflow/test/staged-verification-consumers.test.mjs
packages/agentic-workflow/test/ceremony-profile.test.mjs` exit 0 (98 pass); `bun
test tests/reading-coverage.test.mjs` exit 0 (6 pass); `bun
scripts/skill-lint.mjs --skill execute-phase` verdict PASS; `runner skill-context`
exit 0 PASS over 39 skills; `runner skill-context --routes --json` exit 0 failures
[]; `runner skill-context --documents` exit 0 PASS; `runner docs-generate --check`
exit 0 PASS; `runner unit-doc … validate` ok:true; `runner phase-lint` PASS (14
phases, fingerprint fd94dc21); `bun scripts/local-gate.mjs` still red on
`version-parity-content` (changeset at P11) plus the pre-existing
`tests/perf-benchmarks.test.mjs` env failure. Evidence E15. Next: leg 8.

## Leg 8 (P8)

2026-12-18 — P8 executed (log-session writer split):
`skills/log-session/references/JOURNAL.md` created (75 lines) with the
writer-command detail moved verbatim out of the body — the `session-close
render` invocation, the two carriers (`docs/LOGS.md` append vs the fragment
writer with its `already registered`/one-per-kind rules and the grammar owner
citation), the `--supersedes` stale-entry correction recipe and the
`session-close close` contract. `skills/log-session/SKILL.md` Process step 4
gained its one-hop pointer (`references/JOURNAL.md`) so the reference is
reachable — the skill-context checker fails an unreachable reference. Move-only,
zero function change (D2 row 7). Commits `81fb47375` (skill + reference + 646
ledger row) and `03595aeff` (unit-log E16).

The body sits at 3,337 est / 249 lines / 1 ref (was 3,286 / 246 / 0; baseline
E4 3,286 / 246) — the pointer added 51 est and P9's move is what cuts it back
under the baseline; no AC1 claim is made for log-session yet.

Checks: `runner skill-context --skill log-session` exit 0 → 3,337 / 249 / 1;
`bun test packages/agentic-workflow/test/session-close.test.mjs
packages/agentic-workflow/test/log.render.test.mjs
packages/agentic-workflow/test/log.publish.test.mjs` exit 0 (58 pass); `bun test
packages/agentic-workflow/test/journal.surfaces.test.mjs
packages/agentic-workflow/test/journal.write.test.mjs
packages/agentic-workflow/test/review-loop-discipline.test.mjs` exit 0 (52
pass); `bun test packages/agentic-workflow/test/doc-discipline.test.mjs
tests/invocation-drift.test.mjs
packages/agentic-workflow/test/promise-coherence.test.mjs
packages/agentic-workflow/test/check-skill-context.test.mjs
packages/pi-agentic-workflow/test/vendor-neutral.test.mjs` exit 0 (85 pass);
`bun scripts/skill-lint.mjs --skill log-session` verdict PASS;
`bun scripts/reading-coverage.mjs` verdict covered (326 in scope, 0 findings);
`runner skill-context` exit 0 PASS over 39 skills; `runner skill-context
--routes --json` exit 0 failures []; `runner skill-context --documents` exit 0
PASS; `runner docs-generate --check` exit 0 PASS; `runner unit-doc … validate`
ok:true; `runner phase-lint` PASS (14 phases, fingerprint fd94dc21); `bun
scripts/local-gate.mjs` still red on `version-parity-content` (changeset at
P11) plus the pre-existing `tests/perf-benchmarks.test.mjs` env failure.
Evidence E16. Next: leg 9.

## Leg 9 (P9)

2026-12-18 — P9 executed (log-session body reduction): Process steps 4–5 of
`skills/log-session/SKILL.md` reduced to the two-doors flow plus the one-hop
pointer. What left the body: the `session-close render` fenced block, the
fragment-writer fenced block, the `already registered` refusal narration and the
`--supersedes` stale-entry recipe paragraph, the `session-close close`
refusal/exit narration and its never-`git add -A` boundary — `references/JOURNAL.md`
(P8's file) already carries each of them, so this leg is a move-only cut with no
text lost. What the body keeps: the writer-is-the-door rule per carrier, the
grammar owner names, the `--decisions`/`--next` omission rule, the `exit 0/2/1`
one-liner and its `runner session-close close` invocation, and the three
suite-pinned literals (`--supersedes`, `stale entry`, `journal write`, plus the
grammar id and `@gtrabanco/agentic-workflow`). Commit `7a9fcafc4` (skill) +
`8633b1285` (unit log E17).

Checks: `runner skill-context --skill log-session` exit 0 → 2,755 est / 203
lines / 1 ref (was 3,337 / 249 / 1; baseline E4 3,286 / 246) — AC1 target beaten
for this skill; `bun test packages/agentic-workflow/test/journal.surfaces.test.mjs
packages/agentic-workflow/test/journal.write.test.mjs
packages/agentic-workflow/test/session-close.test.mjs
packages/agentic-workflow/test/review-loop-discipline.test.mjs` exit 0 (82
pass); `bun test packages/agentic-workflow/test/doc-discipline.test.mjs
tests/invocation-drift.test.mjs
packages/agentic-workflow/test/promise-coherence.test.mjs
packages/agentic-workflow/test/check-skill-context.test.mjs
packages/pi-agentic-workflow/test/vendor-neutral.test.mjs` exit 0 (85 pass);
`bun scripts/skill-lint.mjs --skill log-session` verdict PASS (12 SL-09
report-only warnings on JOURNAL.md prose); `bun scripts/reading-coverage.mjs`
verdict covered (326 in scope, 0 findings); `runner skill-context` exit 0 PASS
over 39 skills; `runner skill-context --routes --json` exit 0 failures [];
`runner skill-context --documents` exit 0 PASS; `runner docs-generate --check`
exit 0 PASS; `runner unit-doc … validate` ok:true; `runner phase-lint` PASS (14
phases, fingerprint fd94dc21). Manifest: the log-session ceilings (3,452 / 269)
carry headroom over the measured 2,755 / 203 — P10 finishes the re-pin. Evidence
E17. Next: leg 10.

## Leg 10 (P10)

2026-12-18 — P10 executed (manifest re-pin): `docs/workflow/SKILL_CONTEXT_BUDGETS.json`
re-based downward for the three tenets the pass moved, by the manifest's own
arithmetic `ceil(measured x 1.10)` over the rows measured at this head, each
carrying its shrink source in the row's `sources` (C4: the `skills` section has
no emitter, recorded hand edit). Skill ceilings: `execute-phase` 5,868/436 →
5,860/432, `init-workspace` 8,928/568 → 8,331/533, `log-session` 3,452/269 →
3,031/224; `fold-findings` 6,995/443 stands (P3 re-pinned it at its measured
6,359/402). Reference ceilings: `execute-phase` 3,232 → 3,216 plus the missing
`referenceLinesMax` 241 (EXECUTION_CONTRACT.md measures 2,917/218 → floor
3,209/240, and PREFLIGHT.md is 219 lines, which is what sets 241);
`init-workspace` 6,572/366 → 6,699/372 — that row's largest reference is
BOOTSTRAP_WRITE.md (6,090/338), untouched by this pass, so it is a stale-ceiling
declaration, not a shrink; `log-session` declares none (JOURNAL.md 864/75 is
inside the 2,200/280 defaults). Route ceilings: every `execute-phase:*` route
re-measured because P7's trim post-dated P6's re-base (descope 17,117/1,249 →
18,829/1,374; six-file routes 16,467/1,204 → 18,114/1,325; final-pr 16,979/1,228
→ 18,677/1,351), each with the issue #748 P10 source row; `review-change:*` and
`audit-pr:*` measured unchanged and their ceilings stand. Commit `8d544e317`
(manifest) + `04f0486b4` (unit log E18).

Checks: `runner skill-context` exit 0 PASS context budgets: 39 skills (no other
skill higher than its pre-pass value); `runner skill-context --routes --json`
exit 0 failures [] (every ceiling at or above its `ceil(measured x 1.10)` floor);
`runner skill-context --routes` exit 0 PASS route budgets: 14 routes; `runner
skill-context --documents` exit 0 PASS (9 budgeted documents); `runner
skill-context --manifest-only` exit 0 PASS (39 skills, 23 explicit overrides,
depth 1); `bun test packages/agentic-workflow/test/check-skill-context.test.mjs`
exit 0 (1 pass); `bun test packages/agentic-workflow/test/promise-coherence.test.mjs`
exit 0 (47 pass); `runner docs-generate --check` exit 0 PASS (3 files, 0 stale);
`runner unit-doc 748-progressive-loading-second-pass validate` ok:true; `runner
phase-lint` PASS (14 phases, fingerprint fd94dc21); `runner scaffold-contract
authoring` ACCEPTANCE MATCH / SCAFFOLD OK. En route: the first re-pin attempt
raised `init-workspace`'s and `execute-phase`'s reference ceilings (both
ceilings sit above the pass's own measurement) — reverted and re-applied as a
downward-only re-base, since the shrink arithmetic is what P10 owns and a raise
would need its own growth source. Evidence E18. Next: leg 11.

## Leg 11 (P11)

2026-12-18 — P11 executed (changeset intent): `.changeset/748-progressive-loading-second-pass.md`
written — `"@gtrabanco/agentic-workflow": minor` + `"@gtrabanco/pi-agentic-workflow": minor`
(skills are that package's content source, so one package entry covers the four
slims per D-440-5b). Body narrates all four entrypoints (fold-findings'
FOLD_DELETE/FOLD_CLAIMS/FOLD_PROCESS split + sweep-declaration pointer;
init-workspace's template pointer + §Charter and guardrail owner pointers;
execute-phase's EXECUTION_CONTRACT move + orchestrate/memory/descope trims;
log-session's JOURNAL.md writer-command move) and the manifest re-base, naming
the suite-pinned blocks that stay byte-in-place. Commits `74949fdd9` (changeset)
+ `35f5beee8` (unit log E19). Checks: `bun scripts/lint-changeset.mjs` exit 0
(every intent file `ok`, the new one included); `bun
scripts/version-parity-gate.mjs --content` exit 0 VERDICT PASS — the
changeset-intent route taken for `@gtrabanco/pi-agentic-workflow`, the
`version-parity-content` failure that followed every prior leg cleared; `runner
unit-doc 748-progressive-loading-second-pass validate` ok:true violations [];
`runner phase-lint` PASS (14 phases, fingerprint fd94dc21). Every `skills/…`
path the body cites resolves. Evidence E19. Next: leg 12 (P12).

## Leg 12 (P12)

2026-12-18 — P12 executed (drift-protection sweep): the changed trees pass every
named check at this head. `runner docs-generate --check` · exit 0 PASS (3 files
checked · 0 missing · 0 stale · 0 orphaned; roadmap unchanged) · `bun
scripts/skill-lint.mjs` · exit 0 PASS (0 findings; 1,100 SL-09 report-only
warnings) · `bun test tests/reading-coverage.test.mjs` · exit 0 (6 pass) · `bun
scripts/reading-coverage.mjs` · verdict covered (326 in scope · 120 full · 215
scanned · 0 findings) · bundle re-staged in `packages/pi-agentic-workflow` (`bun
run bundle:skills` → 32 skills, 119 files, 25 projected) then `bun test
test/skill-parity.test.mjs` · exit 0 (8 pass) · `runner skill-context
--documents` · exit 0 PASS (9 budgeted documents) · `runner skill-context` ·
exit 0 PASS context budgets: 39 skills · `runner skill-context --routes --json`
· exit 0 failures []. AC1 re-measure: fold-findings 6,359 est / 402 lines / 5
refs · init-workspace 7,573 / 484 / 10 · execute-phase 5,327 / 392 / 9 ·
log-session 2,755 / 203 / 1 — all four strictly under their E4 baselines
(7,722 / 8,197 / 5,725 / 3,286). One-hop landing: `rg -c` names each new
reference exactly once from its body (FOLD_DELETE.md 1, FOLD_CLAIMS.md 1,
JOURNAL.md 1; grown FOLD_PROCESS.md 6, EXECUTION_CONTRACT.md 2), no other
SKILL.md body names them. Negative-capability pins hold: `rg -c "swept: /"
skills/fold-findings/SKILL.md` exit 1 (0 hits); `rg -c "fourteen fixed
sections|14 sections" skills/init-workspace/SKILL.md` exit 1 (0 hits). `bun test
packages/agentic-workflow/test/doc-discipline.test.mjs tests/invocation-drift.test.mjs`
· exit 0 (34 pass). `runner unit-doc 748-progressive-loading-second-pass
validate` · ok:true · `runner phase-lint` · PASS (14 phases, fingerprint
fd94dc21). Not re-run here: `bun scripts/local-gate.mjs` — P14's producer
receipt; its last measured red (`tests/corpus-delta-check.test.mjs` 90s
wall-clock on a loaded box) is a measurement cost, not a code failure. Commit
`6466dd04f` (unit log E20). Next: leg 13 (P13 — verification close).

## Leg 13 (P13 + P14)

2026-12-18 — P13 executed (verification close) and P14 executed (receipt close).
P13: full `runner skill-context` PASS over 39 skills (`failures: []`); AC1
numbers measured head-vs-base like-for-like (pre-pass baseline re-measured on
`424c5f969`, 39 skills both sides): fold-findings 7,722 → 6,359 (−17.7%) ·
init-workspace 8,197 → 7,573 (−7.6%) · execute-phase 5,725 → 5,327 (−7.0%) ·
log-session 3,286 → 2,755 (−16.2%) — all strictly lower; AC2 zero other skills
higher/missing; the four AC6 route quotes pasted verbatim (fold queue →
FOLD_PROCESS, delete row → FOLD_DELETE, claims loop → FOLD_CLAIMS, bootstrap →
BOOTSTRAP_DISCOVERY/WRITE, upgrade → UPGRADE, log → JOURNAL, execute-phase claim
loop → EXECUTION_CONTRACT) into the unit log E21/E22; one-hop and
negative-capability pins re-confirmed; `runner unit-doc validate` ok:true ·
`runner phase-lint` PASS (14 phases, fd94dc21). Commit `fd76980b3`.
P14: `runner diff-guard --base 4a938bac5 --unit 748` · exit 1 · BREACH Lines
1,635 > 400 · Files 20 > 8 — recorded as the unit exception (ceremony records =
1,220 lines / 9 files; product surface 809 lines / 11 files; no diff shrunk to
fit; unit 855 precedent). Producer gate `runner gate-receipt run` at HEAD
`fd76980b3` · exit 1 · verdict `fail` (17 passed, 1 failed, 2 skipped) — single
red `root-suite`: corpus-delta-check real-tree case at its 90s per-test bound
under pool load ~10–15 from other sessions' gates on this shared 6-CPU box.
Confirmed not this unit's code: the suite passes 43/43 solo at 112s (300s
timeout) and the base tree reproduces the identical 90s kill under the same
load. Three gate-receipt attempts (default jobs, default jobs again, `--jobs 2`)
all hit the same single red. Receipt current at this head
(`.agentic-workflow/gate/gate-receipt.json`, manifest digest `b15919ce…`,
`gate-receipt verify` status `current`, verdict `fail`). Evidence E23/E24 + G1;
commit `d51f7136f`. AC8 stays open, environment-blocked (a quiet box clears the
one red with no code change). Next: leg 14 (final coherence review).

## Leg 14 (coherence review + AC8 close)

2026-12-18 — Leg 14 = the triage's final coherence-review leg (legs 1–13 covered
P1–P14). Slice chosen: run the coherence review against AC1–AC8 at HEAD
`e8096eec4`, then close the one open item (AC8, the stale G1 receipt).

Coherence review — green, no blocker: the four AC1 numbers re-measured strictly
lower like-for-like (6,359 / 7,573 / 5,327 / 2,755 vs baselines 7,722 / 8,197 /
5,725 / 3,286); AC5 route ceilings re-derived from the manifest, `--routes
--json` failures []; AC6 one-hop counts FOLD_DELETE 1 · FOLD_CLAIMS 1 ·
JOURNAL 1; negative-capability pins hold (0 hits both); `runner skill-context`
PASS 39, `--documents` PASS; phase-lint PASS (fd94dc21); unit-doc validate
ok:true; changeset lint exit 0; skill-lint PASS; relay check PASS
(`cea750009fb0e211`).

AC8 close: waited out the shared-box load (~16 → quiet window, 5-min avg 3.45),
reran `bun test tests/corpus-delta-check.test.mjs` 43/43 (69s / 113s runs; the
one earlier 6-fail snapshot was pure load contention, later re-run green), ran
the gate green twice with identical code — `bun scripts/local-gate.mjs --jobs 1`
exit 0 (20/20 steps, corpus-delta solo-retry green 89.8s), then the receipt
route default-jobs: `gate-receipt run` exit 0 **verdict pass** (20 passed, 0
failed, 0 skipped), `gate-receipt verify` current. No code change; G1's
environment-blocked diagnosis held. En-route finding (recorded, not fixed
here): `gate-receipt run` caps any `--` passthrough at verdict `degraded`
(`partial-gate-selection` — never merge evidence), so the self-bound `--jobs 1`
receipt attempt is not close evidence; the default-jobs run is. Also noted:
the installed `@gtrabanco/agentic-workflow` in this checkout is the 5.1.0
canary (its `gate-receipt run` silently no-ops — empty stdout/stderr, exit 0),
so the receipt route executed against the in-repo 5.0.3 crate via
`bun -e import(...).main([...])`, matching the pinned receipt semantics and the
prior G1 format.

Durable record: unit-doc `## Log` gained G2 + the E25-equivalent leg-14 close
narrative; `## Next` rewritten (AC1–AC8 all satisfied; remaining = lane closure
— docs step, then PR against `main`); `runner unit-doc validate` ok:true after
the edit; phase-lint PASS. Commit `a0f4f3bcf`. Baton → legs 14 → 15, phase
review, blockers none.

Next: leg 15 = the close-out leg (LANE_FLOW docs step + PR against `main`),
then `relay closeout` and stop.

## Leg 15 (P15 — close-out: docs step, PR, receipt, closeout ladder)

2026-12-18 — Leg 15 = the lane's close-out leg. Slice chosen: run the docs
step, open the PR against `main`, post the review receipt at the PR head, close
the obligations ledger, and finish the relay ladder.

Docs step (LANE_FLOW docs, surface = the four slimmed skills): `runner
docs-generate --check` exit 0 (3 files · 0 missing · 0 stale · 0 orphaned);
no README in the range names a superseded surface (the range touches no
package README and no checklist entry it would stale); `docs/workflow/FEATURE_MAP.md`
untouched — this pass adds, changes and removes no user-facing flow. Docs step
is clean with no edit owed.

Coherence review R1 (fresh-context, at HEAD `875519f93`): checklist a–d from
RELAY.md §Coherence review — R1 recorded in the unit doc `## Log` (`REVIEW-VERDICT:
PASS`, 0 material, 2 report-notes: the in-repo-crate receipt route stands; the
~60% targets are capped by D1's suite pins and reported as measured). ac-hash
re-derived = frontmatter, untouched since triage. Commit `81076beb0`. The R1
mark moved the findings corpus (reviewMarks 246 → 247) — declared a `corpus-delta@1`
review event at `.agentic-workflow/corpus-deltas/deltas/20261218-748-progressive-loading-second-pass-review-1.json`
(`before` 875519f93 → `after` 81076beb0, findings 0 / reviewMarks +1, count
verified `corpus-delta-check --base origin/main` PASS, swept 46 commits),
commit `6ef4d046f`.

Obligations: the close stage refused OB1–OB8 `planned` (`unit-lineage --stage
close` LINEAGE BLOCKED, `relay obligations` open 8); flipped all eight to
`verified` on their recorded evidence rows, commit `608db0c3b` — `unit-lineage
--stage close` LINEAGE OK (obligations closed 8), `relay obligations` verdict
PASS open 0.

Gate: `bun scripts/local-gate.mjs --push-base origin/main` exit 0 — `local-gate:
PASS — 23 step(s) in 587s` at the head that opens the PR (an earlier run exited
1 only on the undeclared corpus delta, fixed by the delta commit above). Branch
pushed (`AGENTIC_WORKFLOW_SKIP_LOCAL_GATE=1`, the gate had just run green at
this head), PR #1049 opened against `main` with `Closes #748` and the unit doc
as the verification record.

Review receipt: `runner review-receipt emit --pr 1049 --head 42101dd27 … --scope-base main`
exit 0 — contract-v1 REVIEW-PASS receipt posted at the PR head; `review-receipt
verify --pr 1049` current at `42101dd27`. Recorded on the baton's `Review:`
line (the line names the receipt head `aff98af48`, its predecessor in the
emit-after-push series — each baton rebind moves the branch head and rotates
the affecting-path scope digest, so the line lands one receipt behind the
latest emit; the offline ladder reads the line, the forge receipt binds the
head it was emitted at). En route the first emit at `608db0c3b` staled when the
packet commit moved the digest, and the emit at `4da58c130` then at
`aff98af48`; the final receipt at `42101dd27` is the current one.

Relay ladder: `runner relay check` PASS, `runner relay closeout` → receipt
current, precondition met, `→ Next: /audit-pr https://github.com/gtrabanco/agentic-workflow/pull/1049`.
Baton `State: Complete`, `Legs: 15 → 15`, `Phase: done`. No successor leg.

## Leg 16 (dispatched — audit-pr on PR #1049)

2026-12-18 — Leg 16 dispatched on the owner's explicit request ("continue in
another leg and run audit-pr"). Slice: the terminal merge gate on PR #1049.

At dispatch, the branch head was `ea8989258`. The auto-log hook had landed a
queue of journal fragments (`.agentic-workflow/journal/*-narrative-*.md`) after
leg 15's review receipt at `ddf8d7337` — ceremony bookkeeping by
`isCeremonyBookkeeping`, but not in `NON_AFFECTING_DIRS`, so they rotate the
affecting-path scope digest and stale the review receipt by sha. Cleared with
the sanctioned repair-receipt route: `repair-receipt emit --unit
748-progressive-loading-second-pass --reviewed ddf8d7337 --pr 1049` → class
`ceremony`, route `RE-REVIEW-SKIPPED`, posted. `repair-receipt verify --pr
1049` current; `review-receipt verify --pr 1049` current (repairJudge);
`audit-pr-gate evaluate --pr 1049` receipt gate + acceptance-demonstration
PASS, the remaining 13 gates unevaluatable offline.

The leg's work: `/audit-pr 1049` — consume the current review receipt,
evaluate the delivery gates, post the SHA-bound MERGE-READY (or evidenced
blockers) comment, never edit or merge. The merge is the owner's.
- 2026-12-18 — Leg 16 dispatched on transport: pi-web (auto: bridge present)

## Leg 16 — the audit-pr ladder rebuilt at the audited head

2026-12-18 — Leg 16's slice resumed: `/audit-pr 1049` at head `248814bec`. The
receipt ladder read stale on arrival (packet + journal commits after
`ddf8d7337` rotate the affecting-path scope digest), so the leg rebuilt it in
emission order instead of consuming it:

- **Root cause of the `degraded` producer receipt.** Receipts since leg 15
  sourced their gate evidence from producer runs carrying a `--` passthrough
  (`--push-base origin/main`): `gate-receipt` caps any run with passthrough
  args at `degraded` / `partial-gate-selection` ("a subset is never merge
  evidence"), so every repair receipt derived from it inherited a dead
  `gateOk` and re-derived `RE-REVIEW-REQUIRED` no matter what class it
  claimed. This is the same trap G2 recorded at leg 14; leg 16's receipt
  ladder had silently re-tripped it. Also disentangled two concurrent
  producers racing on this worktree's `.agentic-workflow/gate/gate-receipt.json`
  (a pi-web scheduled task and this leg's first runner-invoked run) — the
  scheduled task's canonical, passthrough-free run won the file and is the
  receipt the ladder now consumes.
- **The clean producer run** (no passthrough, in-repo bin) wrote the receipt
  at `248814bec`: `verdict: pass`, 20/20 checks, `gate-receipt verify` →
  status `current` / verdict `pass`. The tree itself was never in question —
  both earlier reads measured 23/23 `passed` including the push-range step.
- **Repair receipt re-emitted** at that head: class `ceremony` (journal
  fragments + relay packet + `docs/ROADMAP.md` all bookkeeping), acceptance
  hash matches, producer gate green, 0 open blockers → facts derive
  `RE-REVIEW-SKIPPED`; `repair-receipt verify` → `currency: true`;
  `review-receipt verify` → `current: true` (repairJudge). No re-review owed.
- **Traceability checks**: `roadmap check` PASS (0 violations — the
  `done · [#1049]` settle write is post-merge by contract), `docs-generate
  --check` PASS, `relay obligations` open 0, `unit-lineage --stage close`
  LINEAGE OK, `acceptance-demonstration` pass (all eight AC bullets carry
  validators in their own text).
- **Next**: the audit-pr evaluate → comment step on PR #1049 at this head,
  then the owner merges.

## Leg 16 — verdict posted

- `audit-pr-gate evaluate --pr 1049 --head 18ad45ebb --gates-json
  /tmp/leg16-gates.json --hygiene` → **BLOCKED (2 rows)**: `ci` failed (the
  branch-wide publish.yml YAML parse breaker — 0 jobs, no steps ever ran,
  content-independent; the fix `04f70ee53` sits on `feat/1046-aot-runner-ci`
  and this branch predates it — a pre-existing environment failure the lane
  carries disclosed, never repaired) and `closure skipped` (n-a: the unit doc
  carries no Capability closure block — block-absent is never a blocker).
  Every other gate passed with cited evidence; the receipt gate ran on
  `receiptSource: repair` (currency via the ceremony repair receipt).
- `audit-pr-gate comment --pr 1049 --head 18ad45ebb …` → posted the typed
  `audit-pr:blocked` SHA-bound receipt at the head; re-read confirmed
  (`action: post`, marker `18ad45ebb…`).
- Gate-vocabulary note for the successor: the machine envelope's caller set is
  `pass | fail | skipped | unevaluatable` — a prose `n/a` verdict must be
  declared as `skipped` with its n-a reason, never the bare string ( refused
  as an unknown outcome). The `closure` gate is prose-owned by the audit
  session (02 §closure).
- Verdict is bound to `18ad45ebb`. The blockers are (1) the owner's pre-known
  CI breaker awaiting its `feat/1046-aot-runner-ci` merge, (2) nothing of this
  unit's own. Repair route for the CI row is environment-side, not a fix
  commit on this branch. After either the CI fix lands on main (integration
  into this branch) or the owner accepts the disclosed red, re-run
  `audit-pr-gate evaluate+comment` at the new head.

## Leg 16 — final binding

Two baton/log bookkeeping commits (`91b4111b7`, `5055c91f2`) moved the head
after the first verdict posted; the ladder was re-emitted at the final pushed
head and the verdict re-posted idempotently (older marker re-posts, newest
wins): `repair-receipt emit` → `RE-REVIEW-SKIPPED, currency true` at
`5055c91f2`; `repair-receipt verify` + `review-receipt verify` current;
`gate-receipt verify` current/pass; `audit-pr-gate comment` → posted the
`audit-pr:blocked` marker at `5055c91f2094c69677201cf1e0f5049909d3f0cc`.
`relay check` verdict PASS (packet valid). Leg 16 is complete: the audit
answered with evidence, the verdict is bound to the pushed head, nothing was
edited on the branch, the merge stays the owner's.
