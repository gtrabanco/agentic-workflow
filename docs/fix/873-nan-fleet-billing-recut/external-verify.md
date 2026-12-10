# External verify — fix/873-nan-fleet-billing-recut (PR #907)

Owner-supplied external verification. Read-only run: no commit, no push, no
branch creation, no forge mutation, no edit to any file the change ships — this
receipt is the only file this run wrote, and it is left uncommitted (committing
it belongs to the implementer). Base-side evidence came from committed SHAs via
`git show <sha>:<path>`; two behavioral probes ran in `mktemp -d` scratch
(removed after); one background corroboration wrote a scratch output file under
`/tmp` (removed after). The live tree was never mutated.

```text
EXTERNAL VERIFY — base: fcee2dec3d72760068244406fc4ce5e553ecb12c · head: c8db6d437776d3481c722368718908a0dbf37b63
Blockers: 0
Advisories: 6 — A1 SPEC.md §"Log" E8 (`packages/pi-nan-agentic-workflow/test/command-routes.test.mjs` E8, cross-package relay case): the resolved strong-tier reference is stated as "strong → nan/glm5.3-flash at thinking high" while the suite also resolves and asserts `strong.thinking === PROFILE_LADDERS.economy.commands["review-change"].thinking` — the claim is under-stated relative to the shipped receipt, not wrong (advisory: evidence prose, no binding rule; `relay tiers` output in this run's spot check states both sides and matches). A2 `docs/fix/873-nan-fleet-billing-recut/SPEC.md` "Known pre-existing issues": the recorded reproducer for the #890 S5 suite names "a clean clone of the base" while the E12 gate evidence ran it in the worktree; the recorded mechanism (branch-scoped diff vs #890's in-scope roots) is byte-provable at both heads and re-confirmed green-then-red in this run (advisory: wording of a recorded receipt, its operative claim reproduces). A3 `packages/pi-nan-agentic-workflow/README.md` "Data residency" ("treat these seven as not EU-compliant…"): the count is internally consistent but rests on the owner-declared EU placement of `qwen4-35b-a3b` (no provider page captured states the no-counter group's physical cluster); the sentence itself carries "owner decision (2026-12-07)" (advisory: evidence-class disclosed in place, no rule flipped). A4 `packages/pi-nan-agentic-workflow/README.md` "When the credit pool is empty" point 1 ("roughly 0.5–1.7 billion tokens depending on the model, and the measured deepseek-v4-flash blend stretches it furthest (~930M tokens per 1,000 credits)"): the span reads against the flash class's typical blend (0.6–1.9 cr/1M) while the cited per-model 930M anchor is the ds-v4-flash identity; correct as written against the snapshot, but a reader can take the span and the anchor as the same basis (advisory: prose ambiguity, arithmetic reproduces from the recorded rates). A5 `.changeset/873-nan-fleet-billing-recut.md` says the pin move releases "the December facts" and `docs/fix/875-pi-nan-provider-pin-drift/` (open branch, in-progress row) carries the same `1.7.2 → 1.8.3` move as its whole scope — two PRs shipping the same dependency bump (advisory: a sequencing/ownership call, not a byte defect; the S7 chain is exactly D1's "provider release lands first (preferred)" branch and the record is generated, not hand-transcribed; the owner decides which PR carries the pin, or re-scopes #875 — smallest action: one line on PR #907 or in #875's unit doc naming the supersession). A6 `docs/fix/873-nan-fleet-billing-recut/SPEC.md` "Log" P7/E13 states `pi-compat-guard` "was not run" while the reported aggregate is phrased as "every other gate step re-ran green standalone" in E12 — the two statements together are honest but the P7 sentence reads as a complete enumeration at first pass (advisory: receipt phrasing; the skip is disclosed twice, and the step is a type-check of bytes this diff never touches).
Sibling sweep: clean — greps over the whole tree excluding immutable unit-doc records (`docs/fix/**`, `docs/features/**`), audits, logs and the generated projection: zero live mentions of `quota-tier`/`free allowance`/`6.5 billion`/`nan-catalog-2026-11`; `rg -c '"quota"' packages/pi-nan-agentic-workflow/src` exit 1; the base `preset.ts` quota narrative survives nowhere live; the three CHANGELOG.md/README.md/PACKAGES.md "quota-tier routing" hits pre-date this change verbatim (feature-388 descriptions, out of this unit's contract); `freeChain` consumers (preset.ts + tier-routing suite) are in-diff and consistent; the base demote set is byte-identical (`git show fcee2dec3:…preset.ts | rg -A3 ROUTING_DEMOTE_COMMANDS` = head); the two README freeChain call sites are `freeChain()` invocations, not data.
Completeness: S1–S11 all resolved to tasks with `(Implements: …)` and re-runnable validators (S11 via O15's `rg` ≥5 on decisions.md → 5 D-rows, plus the command-routes suite) — S1/P1, S2–S3/P2–P3, S4–S7/P3–P4, S8–S9/P5, S10/P6–P7, S11/P7; open ids: none (S-level) | Obligations O1–O15 all `verified`; every stated validator re-ran green in this run (O1 freeze 15/15 via `git show c3aa3ab70`, O2/O4/O5/O6/O8 tier-routing, O3 catalog-parity + file absence, O7 check:model-facts + model-facts suite, O9/O13 parity/docs-parity/model-facts, O10/O11 command-routes + relay tiers, O12 empty boundary diff + crate suite 102 PASS, O14 roadmap read/journal check/lint-changeset/docs-generate --check, O15 decisions ≥5) — no planned/in-progress/blank/deferred row, no verified outcome that failed to reproduce.
Spot check: `bun run --cwd packages/pi-nan-agentic-workflow test` → reported `exit 0 · 109 pass · 0 fail across 9 files + derive-model-facts identical @1.8.3` · observed identical on two runs (ambient env and with the four AGENTIC_WORKFLOW_DOC_EMBEDDINGS_* / NAN_API_KEY variables unset) → match
Verdict: VERIFIED
```

## Evidence — command : observed result (this run)

Base `fcee2dec3` (origin/main merge-base), head `c8db6d437` (PR #907 tip),
worktree `.worktrees/fix-873-nan-fleet-billing-recut`, 2026-12-10.

| claim | command | observed |
|---|---|---|
| AC-S2 / O2 / O4 / O5 / O6 / O8 | `bun run --cwd packages/pi-nan-agentic-workflow test` | exit 0 · 109 pass / 0 fail across 9 files · `derive-model-facts: identical … @gtrabanco/pi-nan-provider@1.8.3` (E2/E3 match) |
| same, env-isolated | four `AGENTIC_WORKFLOW_DOC_EMBEDDINGS_*` + `NAN_API_KEY` unset | exit 0 · 109 pass / 0 fail (the #885 ambient-env class does not reach this diff) |
| AC-S3 / O3 | `ls catalog/` · `test ! -e catalog/nan-catalog-2026-11.jsonc` | `nan-catalog-2026-12.jsonc` only · absence OK |
| AC-S5 / O9 | `rg -c '6\.5 billion\|free allowances reset\|7,000 credits/month' README.md` | exit 1 (no match) (E5 match) |
| O8 evidence cell | `rg -c 'qwen4-max' src/preset.ts` | 1 (the tier map only) (E5 match) |
| O2 evidence cell | `rg -c '"quota"' src` | exit 1 (E5 match) |
| AC-S6 / O7 | `bun run --cwd packages/pi-nan-agentic-workflow check:model-facts` · `bun tsc --noEmit` (the suite's own `tsc` leg) | identical @1.8.3 · exit 0 |
| AC-S7 / O10 | `bun test test/command-routes.test.mjs` (10 cases) | exit 0 · plan/apply/precedence (project + global)/idempotence/three refusals/decline-vs-accept all green (E8 match) |
| AC-S8 / O11 — spot check | `relay tiers 873-nan-fleet-billing-recut --project <scratch .pi config with the economy fill>` | `execute: tier cheap · nan/deepseek-v4-flash · inherit · source commands.execute-phase` · `coherence-review: tier strong · nan/glm5.3-flash · high · source commands.review-change` · `verdict: PASS` (scratch, removed after) |
| AC-S9 / O12 boundary | `git diff --stat fcee2dec3..HEAD -- packages/agentic-workflow packages/pi-agentic-workflow` | empty output — crate + main pi package byte-identical (E6 match) |
| AC-S10 / O14 | `roadmap read docs/ROADMAP.md --nn 873 --json` · `journal aggregate --check` · `scripts/lint-changeset.mjs` · `docs-generate --check` | row `done · #907`, `ok:true` · `{"ok":true,"checked":94,"refusals":[]}` · `ok 873-nan-fleet-billing-recut.md` · `3 checked · 0 missing · 0 stale · 0 orphaned · verdict: PASS` (E11 match) |
| AC-S11 / O12 | `bun run --cwd packages/agentic-workflow test` | exit 0 · 102 suite files PASS, none FAIL (E9 match) |
| AC-S11 aggregate | `bun scripts/local-gate.mjs --jobs 4` | exit 1 · red only at `scripts/contributor-route.test.mjs` S5 (assertion diff shows exactly this unit's 17 changed paths vs `expected: []`), then bailed (E12 match) |
| AC-S11 root suite | `bun scripts/run-root-suite.mjs` | **156 PASS · 1 FAIL** — the only FAIL is `scripts/contributor-route.test.mjs` (E12's reported counts match) |
| standalone suite | `bun test scripts/contributor-route.test.mjs` | 7 pass / 1 fail — only the S5 touched-set case |
| base-side stability | committed-SHA probes at `fcee2dec3` | merge-base == origin/main; boundary diff empty at base too; `git show fcee2dec3:packages/pi-nan-agentic-workflow/src/preset.ts` = the quota narrative (deleted here, absent nowhere it should live); base `model-capabilities.generated.ts` has zero qwen4 rows; base demote set byte-equal |
| red-first receipt (IR4) | `git show 146d1b1bc --stat` | 5 test files only, 455 insertions — reproducers before the data (the unit doc's E1 exit-1 line is the observed-red record) |
| freeze receipt (O1) | `git show c3aa3ab70 --stat` · ledger rows planned at the freeze | 5 unit-dir files; 15 of 15 rows `\| planned \|` |
| S8 own probe (precedence, per key) | `planCommandRouteMaterialization` over a project config pinning only `execute-phase.thinking: "low"` (mktemp scratch, removed after) | fill keys `["model"]`, kept `[project:thinking]`; written `model[0] nan/deepseek-v4-flash` with the user's `low` intact; second plan `[]` |
| provider facts (PE-001/PE-002) | bun dump of the installed `@gtrabanco/pi-nan-provider@1.8.3` `NAN_MODEL_FACTS_META` | `modelCount: 14 · fetchedAt: 2026-12-09T05:39:22.321Z`; all 14 keys; the three December rows carry the stated contexts/harnesses |
| peer-dependency floor | `bun tsc --noEmit` against installed `@gtrabanco/pi-agentic-workflow@5.0.1` (`configFilePaths`/`loadConfig`/`LoadedConfig` present) and `@earendil-works/pi-coding-agent@1.8.0` (`getAgentDir` exported) | exit 0 |

## Verification notes (the judgment calls, disclosed)

- **The red aggregate gate.** `bun scripts/local-gate.mjs` exits 1 here. The
  red is `scripts/contributor-route.test.mjs` S5 — unit #890's
  branch-scoped touched-set check (`SCOPED_ROOTS` vs
  `git diff --name-only origin/main...HEAD`), committed at `c0af7f76a` /
  `8f9e90998` (#902, **both inside origin/main and inside this branch's base**
  `fcee2dec3`). Stability evidence, without executing anything against the
  live or shared tree: the S5 assertion fires on *this* branch's own 17-path
  diff; the crate's root suite re-run corroborates 156 PASS / 1 FAIL with the
  same single red; the test's bytes are identical from before this base
  forward (`git log c0af7f76a..origin/main -- scripts/contributor-route.test.mjs`
  → empty). It reproduces on **any** branch touching a product root outside
  #890's list — an advisory-class defect of #890's surface, already recorded
  under this unit's `## Known pre-existing issues`. The one caveat this run
  adds: #890's branch was merged (#902) and its Features row still reads
  `in-progress · carried by fix #890` — the row should settle to done, which
  is exactly the shape that would stop this suite from failing every future
  branch. Not this unit's correction to make (IR3); the smallest action is a
  roadmap row-upsert on the 890 carrier. Reported as advisory A-nothing (not
  this change's defect, present at base); the verdict does not count it.
- **The push hatch.** PR #907's body discloses
  `AGENTIC_WORKFLOW_SKIP_LOCAL_GATE=1` on the push for the one reason above;
  the full gate was run before the push (E12) and every other step re-ran
  green standalone (E13). Read as disclosed and evidenced, not as a skipped
  check.
- **The two known environmental defects** (#885 ambient-env, #882
  load-timing) reproduce as described on bytes this diff never touches (E6);
  the clean-env re-run of this package's suite removes any doubt for the diff
  itself.
- **Advisory A5's overlap** is the one item that needs an owner decision
  (which PR carries the `1.8.3` pin) — it is a sequencing question between two
  open units, never a byte defect in this one; every checked byte here is
  self-consistent.

— External verification receipt, 2026-12-10. Verdict: VERIFIED (0 blockers,
6 advisories). Corrections, if any are ever wanted, belong to
`/aw-local-apply` under its own bounds; this file is a record, not a work
request.
