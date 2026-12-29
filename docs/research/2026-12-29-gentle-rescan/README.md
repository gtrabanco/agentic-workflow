# Gentle rescan — 2026-12-29 (gentle-ai v4.5.0→v5.4.0→main, gentle-shell first pass, consumer reproduction sweep)

> Status: research note, evidence-only. Nothing adopted yet; candidate units
> are named in §8. All claims carry their source; the UNVERIFIED section
> lists what release notes assert without a readable source behind it.
> Author-side validation pending: read by the owner before any adoption.

## 1. Scope and sources

Baseline: our last gentle-ai rescan recorded v4.5.0 (2026-11-13, observation
`research/gentle-ai-v4.5.0-rescan`). Surfaces incorporated from that lineage
and re-checked here: risk-tiered ceremony (#360), severity/impact ladder
(#361), correction budget (#362), differential baseline (#363), vulnerability
pass (#365), review-due re-scope (#566), ODD direction (#307), spec-by-
reference (#79 / #308), turn contract (#441 camino B).

Sources read directly (NOT via subagents — all four research subagents died
on provider credit/inference errors; every claim below is author-verified):

- gentle-ai clone at tag `v5.4.0` + `git log v5.4.0..origin/main` (HEAD
  `c4b978e1`, 2026-12-29): release notes v4.6.0/v5.0.0/v5.1.0/v5.2.0/v5.3.0/
  v5.3.1/v5.4.0; issue lists (216 open / 475 closed since 2026-11-13, TSVs
  kept in the session scratch); source reads in
  `internal/assets/skills/_shared/` (`verify-method.md`,
  `review-ledger-contract.md`), `internal/assets/{claude,cursor,kiro,kimi,
  opencode}/agents/review-*.md`, `odd/tasks/verifier-method-parity.md`,
  `odd/tasks/task-size-canon.md`, `odd/tasks/odd-spend-proportionality.md`,
  `contracts/review-provider-contract/CONTRACT_SEMVER` (=1.9.0 on main).
- gentle-shell clone at tag `v5.6.1` (2026-12-27): `README.md`,
  `docs/review-coordinator.md`, `docs/delegated-verification.md`,
  `docs/work-continuity.md`, `odd/tasks/controlled-engineering.md`,
  `scripts/verify-package-files.mjs`, `scripts/test-packed-runner.mjs`,
  `tests/child-package-entrypoints.test.ts`, `package.json` (prepack/
  prepublishOnly), release notes v5.2.0–v5.6.1; 239 open issues scanned.
- Our surface checks in this repo (file:line for every verdict in §3–§5).
- Consumer repos under `$HOME/projects`: pi-provider-core (issues #40/#41/
  #43, PR #44, unit docs 02/40), montra-hr (fix 22, feat 31), webs (unit 437),
  and a static types-vs-runtime probe over the shipped `dist/` trees.

## 2. The pi-provider-core #43 causal chain (worked example of the omission class)

Measured 2026-12-29 against the published tarball (`dist-bun` and the node
build agree):

1. Commit `e8c4473fc` (2026-12-27, labelled `docs(log)`) introduced
   `src/core/catalog-export.ts` — a curated 14-name re-export of
   `fetch-models.ts`'s 31 value exports, created to avoid catalog-registry
   name collisions in the core index.
2. `src/core/index.ts` re-exports only 9 of those 14; the live-capabilities
   API family (19 names, including `mergeLiveWithGenerated`,
   `setLiveCapabilities`, `applyLiveCapabilities`, `listLiveModels`,
   `NON_CHAT_MODES`) never entered the barrel.
3. `dist/core/fetch-models.d.ts` still declares all 31 names, so a consumer
   typing against the shipped types gets declarations whose runtime is
   `undefined` at the package root (issue #43's measurement).
4. Why no check caught it:
   - `test/dual-target-bundle.test.ts` compares bun-vs-node and root-vs-core
     (`names.root` vs `names.core`) — parity **between targets**, never
     between the declared `.d.ts` surface and runtime.
   - `test/publication.test.ts` pins manifest paths and export targets, not
     symbol parity.
   - No test anywhere enumerates "every `export declare` in the shipped
     `.d.ts` is reachable at runtime from every package export".
5. Same class, earlier instance, our own repo: issue #281 (published
   0.18.5 `mergeGuard` missing from source) — that one was build-vs-registry;
   the type-vs-runtime half of the class has no materialization anywhere.
6. What the workflow meant to catch it with: the `## Integration surfaces`
   SPEC section (feature #744) — but it is human-review prose ("no sensor
   parses this section"), and in the units involved the row set never
   included the declared browser of `fetch-models` (unit 02's non-binding
   rule "every publication-surface change re-verifies the dist build and a
   Node import probe" names existence, not symbol parity).

Verdict: the workflow's obligations are (ii) present-but-prose-only. The
omission class needs one deterministic test, not new prose.

## 3. Upstream failure reports in incorporated surfaces — reproduction verdicts

~40 relevant issues read (gentle-ai closed since 2026-11-13 + gentle-shell
open). None reproduces as-is; per-surface verdicts:

| Surface (ours) | Upstream report | Verdict on our surface |
|---|---|---|
| correction budget (#362) | ga#6582: fixed caps → progress-based ("each round closes a blocker or tries a new cause"; after 3 failed fixes, rethink from the root) | Not reproducible; our budget is **measured** (`correction-budget` gate, `CLASSIFY.md:245` "never requires a correction round"). Their good half — "from round 2 seek every case of the same class" — we already own (delta review re-verification + fold class sweep) |
| severity ladder (#361) | ga#6448 escalated closures deliver findings as bare ids | Not applicable — our findings live in unit docs |
| differential baseline (#363) | ga#6376 reviewer's correct-behavior claim admitted as CRITICAL | Not reproducible — mechanism exists (`differential-baseline` runner + base-advisory rule, `CLASSIFY.md:20,36`) |
| review-due / classifier (#360/#566/#441) | ga#6401 escalation flag lost between printed STATUS and START; ga#6597 shell-less inspect agents cannot run their own probes; gs#4087 review may start with missing/mutated contract | Our classifier is deterministic (no flag relay); review passes run inline so #6597's tool-less mismatch cannot arise; the gs#4087 class (run against unverified contract bytes) is only half-covered — our skills read files from the working tree, byte-locking exists only in `golden-fixture` |
| sync/settings parsing (ga#6555) | install/sync treated an unparseable user settings file as empty and overwrote it | Not reproducible — writes go through the runner `config set` writer that validates and refuses; existing owner files are never rewritten (`BOOTSTRAP_WRITE.md:198`) |
| provider-contract mirror (gentle) | gs pin drift (bundled Pi 1.6.0 keeping newer catalog entries, gs#4124) | Our parity gate is machine-checked; not reproducible |
| instructions search-language (ga#6583) | memory search asked in the user's language misses memories saved in another language | Already correct here (Engram protocol asks to translate keywords to the memories' language) |
| config-canonical keys (gs#2400 profile keys) | unmatched profile keys | Not applicable |

## 4. What gentle-ai v5.x does better (within scope, adopt/adapt/reject)

### 4.1 #6348 — orchestrator-derived rules share `S#` with the verbatim quote (ADOPT the failure class)
Their long-session failure: the quoted user string survives verbatim in the
`S#` bullet, but the orchestrator's own derived reading sits in the same
bullet with the same authority; the writer's tests, the parent's spot check,
the native assess and the reviewers all certify the derivation. Every lane
is green; the user implements a rule they never stated (their example: "an
interrupted item returns to a waiting queue" — physics contradicts it; an
earlier `S#` had stated the correct fact and was silently superseded).
Our spec-by-reference (#79) forbids adding requirements but has no
**derived-rule marking** or user-visible surfacing. Candidate fix is
template-side (§8, F2).

### 4.2 Corrections follow progress (v5.4.0 #6585)
Adopt **only as vocabulary alignment**: their "stops for a decision only you
can make / an explicit limit / the same blocker with no new hypothesis; work
stays `partial` with attempts and next step logged" matches our stop
conditions; their removal of the fixed cap is NOT adopted (our budget is
measured — and the honest cost line in their own release note: "the extra
cost in verifier and review runs has not been measured"). No unit needed.

### 4.3 Review contract loads on demand (v5.4.0 #6601/#6604; "lighter sessions" gs v5.6.0)
Their session bytes drop (88,684→71,551 Codex; 84,884→67,724 Claude CLAUDE.md)
and a missing contract file refuses review start. Equivalent shape here:
`FINDER_CONTRACT.md`-required references with "Missing reference → STOP" in
every review pass, plus `golden-fixture` byte-lock on the executor path.
Nothing further to adopt; note as parity evidence.

### 4.4 "With RDD on, a review runs without asking" (ga#6625, gs v5.6.0)
Reject the default-on review consent — its failure modes are their #6594
(consent-blocked forecast paired with terminal approval) and #6540 (report-
and-continue without a decline invocation). Our review runs in an owner
session; live consent is the correct shape. Watchist only:
reset/recover/abandon "still ask" is a good boundary to preserve if we ever
route review authority to a hook.

### 4.5 Shell-less inspect agents (#6597) — class, not our bug
Their fix gives explorers a shell because they could not run probes. Our
review passes run in-session with the host's tools; no action. Related
class worth a review-verify row (F3 below): "a check the tool set cannot
run is reported unverified with its command, never passed".

### 4.6 Contract-byte refusal class (gs#4087; ga#6505/#6294)
Their rule: if the packaged review contract is missing or altered, REFUSE to
start and ask for reinstall. Ours today: skills read prose from the tree and
`golden-fixture` pins the executor path only. Watchlist candidate: a refused
review when the pack bytes do not match their pin. Not scheduled.

## 5. gentle-shell — the first-pass verdict (implementation/review/verification)

### 5.1 The publication gate is a test, not a promise (ADOPT — the research's top finding)
- `scripts/verify-package-files.mjs`: refuses `npm pack`/publish while any
  of 69 byte-pinned artifacts lacks a real sha256 (`prepack` +
  `prepublishOnly`).
- `scripts/test-packed-runner.mjs`: packs the real tarball, unpacks it in a
  fresh temp home, and asserts every public export (`sdk-exports`,
  `agents-module-export`, `jiti-static-export`, …) `typeof === "function"`
  **from the packed tree**.
- `tests/child-package-entrypoints.test.ts`: freezes Pi's entrypoint
  discovery expectations ("new behavior ships in the package" is a test).
This is the missing anti-#43 class (existence + symbol parity verified from
the artifact consumers actually receive), and our own #281 precedent says
the class recurs at build-vs-registry level too.

### 5.2 The verifier method (`internal/assets/skills/_shared/verify-method.md`, exported via `odd/tasks/verifier-method-parity.md`)
Parts worth adopting (each maps to a review-verify row, §8 F3):
- **Spec-derived probes**: own probes from every `S#`/rule (positive,
  negative, boundary), plus invariants (byte-identical stored data across
  rejected commands; pre-change commands match baseline).
- **Change-kind evidence table**: external tool = real configuration ("a
  fixture that does not match that configuration is not proof"); prompt/
  contract text = sentence-by-sentence diff naming lost qualifiers; fix for
  a user-reported failure = their exact failing command at baseline AND head
  ("the failure counts as reproduced only when that command fails on the
  baseline with the user's error"); never substitute a fixture.
- **Unverified ≠ passed**: every check the scratch cannot run is reported
  `unverified` with its exact command; a handoff without the failing command
  leaves the fix unverified and names the missing command. Never guessed.
- Probe-run receipts: hash-before/after on isolated state; `git status`
  before/after; scratch directories listed, never deleted by the verifier.
Reject: the separate-verifier scratch architecture (linked dependency
junctions, retargeted editables, 20k-file caps) — we verify in-session; if
an independent-verifier tier ever exists, this file is the reference.

### 5.3 Spec-by-reference (#1718, merged as their fix)
Their measured benchmark: paraphrased handoffs failed 13/26; by-reference
accepted first round. Already ours (#79 adopted it 2026-11); the delta in
4.1 (derived-rule marking) is the remaining gap.

### 5.4 One-call review (`gentle_review_run`, #6062/#6625) and native authority
Reject: no equivalent need — review is session-composed, the topology
receipt decides the shape, and the authority lives in repo artifacts, not a
CLI ledger.

### 5.5 Controlled Engineering (`odd/tasks/controlled-engineering.md`)
Reject as a shipped mode; its writer section ("name the evidence for each
thing you will build… each of these needs a requirement that names it…
read your diff and list what it adds beyond the smallest change; close with
`Additions: none`") overlaps our review-implementation materiality bar and
FINDER_CONTRACT. Note for future reference: their A/B gate before merge
(S5) is the same discipline as our measure-first rule.

### 5.6 Reported-failure inventory from gentle-shell (239 open scanned)
Mostly runtime/TUI/platform (out of scope). In-scope classes worth noting:
command-contract refusals that name the wrong fields (ga#6452 analog),
verifier admission rigidity (gs#2478, #3698), capacity probe missing from
assess (ga#6332). None actionable here beyond F3's wording.

## 6. Other researched projects — mutation since last research

| Project | Since | Best-in-scope | Verdict |
|---|---|---|---|
| OpenSpec v2.1→2.4.1 | presets (git-repo-sharable setup + extract), dedicated store checkouts, lifecycle actions (config.yaml, `auto`/`suggest`), `--archived` validation (all tasks complete before archive) | nothing not already ours; `--archived` ≈ our rs/retention-debt gates | reject (recorded) |
| RPI strategy | no change | — | reject |
| Cloudflare OS | Blueprints/Gatekeepers evolve as product | reduce-cost-of-error thesis unchanged; Blueprints ≈ our template | reject |
| Kumoss | no change | policies-as-code ≈ ours | reject |
| CodelyTV agent-harness v1.2 | `implement-plan-phase` (+GitHub/GitLab forks), PR complexity from review.md | nothing our execute-phase/risk-tier does not already own | reject |
| promptfoo 0.128.0 | stable | assertions layer adopted #1066 | adopted (already landed) |
| Pi host 1.11/1.12 | directCallError/pending-namespaces; pin moves | our pi package peer is `>=1.1.0`, provider pin 1.10.10 — the 1.11.0 migration issue (#1119) is OPEN | adopt via #1119 (already scheduled) |
| bun-skills | drift-review workflow (Bun 1.5 re-verification) | same pattern as ours | reject |
| engram (fork) | fork stale since 2026-09-01 | memory protocol already integrated (feature 66) | reject |
| pi-web (fork) | 2026-12-12 perf fixes | irrelevant to adoption | reject |

## 7. Consumer-repos reproduction sweep ($HOME/projects)

- pi-provider-core: #43 verified live (probe kept in the session scratch);
  #41's eight deviations are the same consumer-verification class (their
  vendor layer repairs what the core publishes); #40's fix (PR #44) and its
  unit doc show the lane worked — the omission is structural (§2), not an
  execution slip.
- montra-hr (fix 22, feat 31) and webs (unit 437): the template is being
  filled honestly (integration rows planned→delivered, findings folded, S#
  verbatim). The residual classes: report-only rows routed to "product
  owner — optional follow-up" without a carrier, and integration rows
  resolved by prose only. Both are §8's F2/F4 materialization cases, not
  new defects.
- Static types-vs-runtime probe over shipped `dist/` trees: reproduction of
  #43 confirmed mechanically (19 names); no other shipped package carries a
  local `dist/` to test.

## 8. Candidate units (consolidated for routing; owner decides)

- **F1 — Published surface honesty gate (anti-#43)**: type↔runtime↔tarball
  parity test for `pi-provider-core` (+ its sibling TS packages), followed
  by a general package-surface gate in this repo's own release notes if the
  pilot holds. Evidence: §2, §5.1, #281 precedent. Severity: BLOCKER class
  (consumer-facing), frequency-recurs.
- **F2 — Derived-rule marking (`derived-from:`) in the SPEC template** +
  review pass row counting un-seen derivations. Evidence: §4.1 (#6348 class),
  §7 consumer rows. Closes the "omits details I did not cite" planning half.
- **F3 — review-verify hardening (three rows)**: user-reported-fix
  reproduction at base+head; unverified-≠-passed disclosure; contract-text
  sentence-by-sentence qualifier lens. Evidence: §5.2. Attribution:
  gentle-shell/verify-method.
- **F4 — Integration-surfaces census row** (review-code): a unit touching a
  declared public surface without a matching `## Integration surfaces` row
  is a finding; no new sensor. Evidence: §2 step 6.
- **#1119** — pi host delta (already open; the only sync debt confirmed).
- Watchlist (not scheduled): contract-byte refusal (4.6), corrections
  vocabulary (4.2), verifier-preparation phase (5.2 Reject note).

## 9. Rejected with reasons (recorded so the rejection survives)

- 2-of-3 refuter voting (vs our kill-mandate + diff-only reflector —
  Refute-or-Promote 2604.19049; ours is stricter per finding).
- Corrections-follow-progress cap removal (our budget is measured; theirs
  self-reports unmeasured cost).
- Delegating full-context review to a cheap classifier (our S7 measurement:
  −5/−7 GT ids, outside tolerance; their #6597 claim is on their instrument).
- N=2 adversarial union (our S8/D11: no recall lift at 2× tokens).
- Auto-mode/YOLO + reviews-without-asking defaults (#567's door-seeking
  lesson; #6594/#6540 upstream failure modes).
- Native CLI ledger, MCP review transport, desktop-RPC, Windows install
  surface (product, not technique).

## 10. Unverified

- gentle-ai release-note claims not re-derived from source: v5.1.0 byte
  counts (88,684→71,551 etc.), v5.4.0 correction-loop cost statement, the
  "5.3.0 native review robustness fixes" itemization, and any Windows-only
  installer behavior listed in v5.x release notes.
- gentle-shell v5.6.0 "whole review with a real model started without
  asking and closed approved" (their own end-to-end line; not reproduced
  here).
- Consumer repos other than pi-provider-core/montra-hr/webs were scanned
  only statically (unit docs + git log), not by running their suites.
- The four dead research subagents produced partial materials (issue TSVs)
  that informed but did not substitute the source reads above.
