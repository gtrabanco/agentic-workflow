# research.md — 812-review-system-fold · P2 (slice 6) prose-to-machine audit

<!-- Research-graded slice (S6): the audit table is the deliverable. test-impact
     verdict: `empty` — this file is prose-only (recorded in the unit doc's
     `## Log` E-line E6). -->

## Question

Which rows of the review/findings checklists name a **mechanical property** — a
count, a file existence, a sha, a diff, a grep-shaped assertion — that has **no**
`runner` subcommand or `scripts/` producer behind it? For each: either the
running producer, a filed child issue, or a rejection with its reason. #1002
slice A's four measured rows are cross-referenced, never duplicated (S6
amendment, issue 812 comment 2026-12-15 point 2).

## Method

- **Corpus.** The `## Checklist` sections of the nine review-pack passes —
  `skills/review-{code,verify,security,perf,seo,a11y,brand,design,debt}/SKILL.md`
  — plus the decision-rule blocks a review reads:
  `skills/review-change/references/REVIEW_PROCESS.md` (the steps that assert a
  mechanical property), `skills/review-change/references/ADVERSARIAL_RECOMMENDATION.md`
  (the four gate boxes), and `skills/review-implementation/references/CLASSIFY.md`'s
  derived blocking gate (4 rows).
- **Totals (counted from the tree, 2026-12-16).** Checklist rows across the
  eight passes that carry a `## Checklist` section: code 19, verify 10,
  security 10, perf 11, seo 9, a11y 9, brand 8, design 9 → **85 rows**; plus
  `review-debt`'s `## Transform` list (6) → **91**. Plus the 4
  `ADVERSARIAL_RECOMMENDATION` boxes and the 4 `CLASSIFY` blocking-gate rows →
  **99 rows** in the corpus.
- **Admission (S6's litmus).** A row enters the audit table when its property
  is **mechanical** — no judgment needed to decide it — **and** no producer
  exists today. A judgment row (tone, honesty, design consistency, "handled in
  code") is named in the summary as excluded, never in the table.
- **Producers checked** against the shipped dispatch table
  (`packages/agentic-workflow/src/runner/runner-commands.mjs` — 50 shipped
  subcommands) and the gate inventory (`docs/workflow/GATE_INVENTORY.md`
  `prose-gate-inventory@1`, 98 rows; `runner prose-gate-inventory` verdict PASS
  2026-12-16). Existing producers are cited by their `gate-id` where the
  inventory carries one.

## Slice-A cross-reference — the four rows already measured by #1002

These four rows are **already filed with run evidence** in issue #1002 slice A
and are cross-referenced, not re-inventoried (#1002 is its own unit — #812 does
not re-implement them, an inherited non-goal):

| #1002 slice-A item | what it materializes | the checklist row it would own | status here |
|---|---|---|---|
| A.1 — `needs-input` preflight (`prerequisite-missing`) | the prerequisite sequence (provenance → researched options → ledger → halt) is enforced mechanically before the ask stage is reachable | the elicitation sequence the lane runs; `review-verify`'s evidence-audit sequence | cross-referenced — **not** duplicated below |
| A.2 — deterministic audit delta-emitter (T4) | the runner computes the `prior-audit × findings` mapping skeleton; the model fills only the evidence pointers | `product-audit`'s findings synthesis | cross-referenced — not duplicated |
| A.3 — reference-allowlist enforcement through the doc-index | the two-reference allowlist is enforced on load routing (`skill-context --routes`, content-guard #470, doc-index allowlists) | `review-change`'s progressive-loading allowlist table (the seven linked paths) | cross-referenced — not duplicated |
| A.4 — fixed blocks emit-don't-render | the runner emits the fixed output block; the model pastes it; the `turn-contract` verifier extends the print obligation | the `Return exactly` blocks of every pass | cross-referenced — not duplicated |

## The audit table

One row per **mechanical** checklist row from the corpus. `gate-shape` is the
shape a producer takes if the row graduates: `script` (a root suite re-runs it
on every push), `cli` (per-run inputs — an operator runs it), or
`judgment-needed` (no assertion can decide the row — not a candidate).

| row (skill · line) | the mechanical property | existing producer | disposition | gate-shape |
|---|---|---|---|---|
| `review-code` · L49 | no leftover `TODO/FIXME/HACK` markers in the diff | none | **reject — over-engineered**: a marker grep over added lines is one shell line and a false-positive machine; a marker is a writer's intent, and `review-debt`'s own staged/planned-code exception makes `TODO` legitimate | judgment-needed |
| `review-code` · L54 | no new dependency not justified in the SPEC | none — the SPEC's dependency list is free prose | **reject — judgment-needed**: a parser would guess the plan (the IR10 fault) | judgment-needed |
| `review-code` · L55 | simplification: a changed block can lose lines without losing behaviour | none | **reject — judgment-needed**: behaviour-preserving line count is undecidable offline | judgment-needed |
| `review-code` · L57 | reference trace: every changed symbol got a reference search | `runner test-impact --references` answers the *test* consumer, not a changed-symbol audit | **child issue — #1012** (`runner reference-trace`: changed symbols → un-updated callers, typed `reference-trace@1`, reusing the `test-impact` LSP seam) | cli |
| `review-code` · L59 | sweep declaration present on a changed token/claim surface | `runner promise-coherence` re-runs the `swept:` declarations (`sweep-mismatch`) — gate-inventory `sweep-declarations` | **producer exists** — cite `runner promise-coherence` | cli (existing) |
| `review-code` · L65 | edge cases the SPEC's dev scenarios name are handled in code | none | **reject — judgment-needed**: `review-verify`'s "primary behaviour exercised for real" owns it (run it) | judgment-needed |
| `review-code` · L67 | is deleting the surface the complete fix? | none — a routing rule, not a property | **reject — judgment-needed**: the rule lives once in `review-implementation` (`CLASSIFY.md`); a second copy is the IR11 defect | judgment-needed |
| `review-code` · L72 | unused code routes two ways (#340) | `runner findings-corpus` reports the `residue` axis; no dead-code detector | **reject — judgment-needed**: dead-code detection is the language server's job; the routing is a classifier rule | judgment-needed |
| `review-code` · L78 | duplication is a deletion candidate (#340) | `runner restatement-sweep` owns the *declared* restatement corpus, not general duplication | **reject — judgment-needed**: duplication identity is semantic | judgment-needed |
| `review-code` · L81 | obsolete by an available mechanism is a deletion (#353) | none | **reject — judgment-needed**: "the pinned dependency supersedes this helper" is a per-run judgment against a moving dependency | judgment-needed |
| `review-code` · L88 | a citation is not a consumer (#353) | none | **reject — judgment-needed**: no general scanner separates an executable consumer from a citation | judgment-needed |
| `review-code` · L92 | features preserved without it (#340) | none — behavioural | **reject — judgment-needed**: "run the feature after the deletion" — `review-verify` owns it | judgment-needed |
| `review-code` · L96 | removal-feature cascade (#340) | `runner promise-coherence` re-runs the `swept:` count | **producer exists** — the sweep declaration is machine-checked; the cascade's *extent* stays judgment | cli (existing) |
| `review-verify` · L52 | evidence audit: re-run ≥3 of the recorded Evidence rows | `runner staged-verification verify --unit <slug>` (fresh receipt, exit 0/1/3/5) | **producer exists** — cite `runner staged-verification verify`; the sample size is the operator's call | cli (existing) |
| `review-verify` · L55 | claim table: every row has `status: ✓` | `runner promise-coherence` — gate-inventory `promise-coherence-claims` | **producer exists** — cite `runner promise-coherence` | cli (existing) |
| `review-verify` · L58 | unit-route triage currency: `Steps:` line vs the Evidence section | `runner unit-route --triage <slug>` prints the block | **producer exists** — cite `runner unit-route --triage` | cli (existing) |
| `review-verify` · L61 | gate evidence is consumed, not re-run: `gate-receipt verify` → `current` + `pass` | `runner gate-receipt verify` (exit 0/3/4/5) — gate-inventory `gate-receipt-grammar` | **producer exists** — cite `runner gate-receipt verify` | cli (existing) |
| `review-verify` · L73 | new/changed tests fail when the implementation is reverted | `runner differential-baseline` owns the base-pass/head-fail comparison, not "does this test assert" | **reject — judgment-needed**: the revert-and-rerun is a red-gate experiment the operator performs | judgment-needed |
| `review-verify` · L75 | no test skipped/disabled to get green (skip/only/todo markers) | none — a grep over the diff's added lines | **child issue — #1013** (`runner test-skip-scan` over the diff's added lines, shared with `review-brand`'s placeholder row) | script |
| `review-verify` · L77 | build artifact/dev server starts cleanly | the project gate (`local-gate`) owns the build | **reject — judgment-needed**: a second gate would re-run the same command | judgment-needed |
| `review-verify` · L79 | anything a human must confirm is listed under `Manual` | the report block's `Manual` line; #1002 A.4 owns block conformance | **reject — cross-reference #1002 A.4** (emit-don't-render owns the fixed block) | judgment-needed |
| `review-security` · L32 | no secrets/credentials/tokens in code, config, tests, fixtures | local gate step `secret-scan` (`template/.agentic-workflow/hooks/secret-scan.mjs --allowlist scripts/secret-scan-allowlist.json`), gate-inventory `secret-scan` | **producer exists** — cite the `secret-scan` gate | script (existing) |
| `review-security` · L43 | new/updated dependencies pinned and free of known-critical advisories | `runner dependency-advisory-pass` | **producer exists** — cite `runner dependency-advisory-pass` | cli (existing) |
| `review-security` · L51 | unsafe deserialization / dynamic evaluation of untrusted data absent | none | **reject — judgment-needed**: taint ("untrusted data") is not decidable by a shell script | judgment-needed |
| `review-perf` · L48 | measured evidence when declared: run the bench on base and change, cite both numbers | `scripts/perf-benchmarks.mjs` (the declared bench; `skills/performance-patterns` owns the catalogue) | **producer exists** — cite the declared bench; the ±5% noise band is the skill's own | cli (existing) |
| `review-seo` · L36 | canonical URL correct on new/changed routes | none | **reject — judgment-needed**: needs a live page fetch (a per-run crawl) | judgment-needed |
| `review-seo` · L39 | one h1 per page; heading levels don't skip | none — a DOM check | **reject — judgment-needed**: a per-page DOM assertion belongs to the project's own web gate | judgment-needed |
| `review-seo` · L42 | links crawlable (real hrefs, not click handlers) | none | **reject — judgment-needed**: DOM-level, project-owned | judgment-needed |
| `review-a11y` · L34 | every input has an associated label; every image an alt | none — a DOM check | **reject — judgment-needed**: an axe-class runner is the project's surface | judgment-needed |
| `review-brand` · L47 | placeholder/lorem text absent from the diff | none — a grep over the diff's added lines | **child issue — #1013** (folded into the shared diff scan with `review-verify`·L75) | script |
| `review-design` · L37 | no hardcoded user-facing strings where the project declares i18n | none — a project-level lint | **reject — judgment-needed**: the i18n doc is per-project; an existing i18n linter owns it | judgment-needed |
| `review-change` · `REVIEW_PROCESS.md:82` | workflow-discipline check (mechanical, every review) | `runner review-state`, `runner gate-receipt verify`, `runner review-receipt verify` | **producer exists** — the step composes existing ops | cli (existing) |
| `review-change` · `ADVERSARIAL_RECOMMENDATION.md:13–18` | the four adversarial-recommendation gate boxes (change is `L`; sensitive surface; model weaker than author; one family + ≥M) | `runner ceremony tier classify` answers the size (`risk-tier-verdict`); the file itself says the model condition is **never auto-detected** | **reject — by the file's own contract**: "surfaced as a report line only — never auto-detection"; S8 (P5) binds the ladder to `risk-tier-verdict`, not a detector | judgment-needed |
| `review-change` · `CLASSIFY.md:89–93` | the derived blocking gate (4 rows: AC unverified, obligation not verified, gate red, open fix-now) | `runner gate-receipt verify` answers row 3; the rest read the unit doc | **producer exists** — the gate is the classifier's arithmetic over existing receipts | cli (existing) |
| `review-debt` · transform list | debt items carry a TRIGGER; current-unit debt not mislabeled; dead-code exception | none | **reject — judgment-needed**: a transform over the table already in the conversation; "trigger present" is judgment | judgment-needed |

## Dispositions summary

Counted from the table above (35 mechanical rows):

- **producer exists — cite, no graduation (11):** `review-code` L59, L96;
  `review-verify` L52, L55, L58, L61; `review-security` L32, L43; `review-perf`
  L48; `review-change` REVIEW_PROCESS L82; `review-change` CLASSIFY L89–93.
- **cross-referenced to #1002 slice A (1 row in the table + the 4 rows above):**
  `review-verify` L79 → #1002 A.4 (the fixed `Manual` line).
- **filed child issue (3 rows → 2 issues):** #1012 `reference-trace`
  (`review-code` L57); #1013 diff skip-marker + placeholder scan
  (`review-verify` L75 + `review-brand` L47). Both carry the IR4 red-first pin:
  the `scripts/*.test.mjs` sibling lands in its own commit before the
  implementation, and a graduation becomes a `GATE_INVENTORY.md` row when it
  ships.
- **rejected — judgment-needed (18):** rows whose property needs judgment
  (tone, honesty, design consistency, DOM-level checks, "handled in code",
  duplication identity, cascade extent), listed per-row above.
- **rejected — over-engineered (1):** `review-code` L49 (a one-line marker grep
  with a false-positive machine).
- **rejected — by the file's own contract (1):** the
  `ADVERSARIAL_RECOMMENDATION.md` four-box block (the file forbids
  auto-detection).
- **cross-referenced to #1002 slice A (4 rows, outside the table):** A.1–A.4
  above — the four rows already filed in #1002, not duplicated here.

Total in table: 35 rows = 11 producer-exists + 1 cross-ref-to-#1002 A.4 +
3 child-issue rows + 18 judgment-rejected + 1 over-engineered + 1
file-contract-rejected.

**The corpus rows NOT in the table are judgment-only** (the remaining rows of
the 99-row corpus: naming conventions, honesty of claims, design harmony,
responsive behaviour, "states handled", tone of copy, accessibility semantics).
They name no mechanical property, so S6's own definition puts them outside the
audit: 99 corpus rows − 35 audited = 64 judgment rows left out, plus the 4
#1002 slice-A rows cross-referenced above.

## Graduations that must ship red-first (IR4)

Any child issue in this table that lands a producer ships its suite in its own
commit **before** its implementation (`AGENTS.md` § Working rules). This unit
lands no producer from this table except those its own phases cover (S2's
detector, P7); the rest stay child issues — S6's scope is the audit, not the
graduations.

## Evidence this audit is prose-only

The slice is research-graded: `runner test-impact --base main` over this file's
path answers `empty` (recorded in the unit doc's `## Log` E6). No suite is
invented — the audit table is the deliverable, and #1012/#1013 carry the
red-first pins for their own graduations.

## Slice 3 disposition — commit verification stamps (P11, 2026-12-17)

The audit table's ruling on slice 3, recorded here because the plan names this
file as the disposition's carrier (S3's P11 disposition row):

| row | the mechanical property | existing producer | disposition | gate-shape |
|---|---|---|---|---|
| `#813` · commit verification stamps | every commit carries how it was verified (gate run, review pass, or intentionally `none`) — a trailing commit trailer written by a `gate-receipt` sibling, plus an optional off/observe/enforce commit gate | `gate-receipt run|verify` (`.agentic-workflow/gate/gate-receipt.json`, the `gate-receipt@1` machine receipt), the ledger marks and `audit-pr`'s SHA-bound merge comment already carry the merge-time verification proof; the per-commit layer consumes nothing today | **declined — owner-declared low priority** (issue #813's own words: the slice "could be declined without controversy if nobody consumes it"); **zero consumers**: five greps over `skills/`, `template/`, `packages/`, `scripts/`, `docs/workflow/`, `docs/architecture/` for `how-verified` / `verification stamp` / `commit-stamp` / `commit stamp` / `verified-by trailer` return 0 files — nothing in the tree reads a per-commit verification trailer, so the archaeology layer would be an unread surface the merge-time proof already covers | judgment-needed (none built) |

- **The owner's low-priority verdict is on record** — issue #813 (`S, low
  priority`, roadmap row 813: "deliberately decline-friendly if nobody consumes
  it: the owner verdict on record is low priority") and the pre-spec's own line
  ("#813 (commit stamps) is explicitly owner-declared low priority and declinable
  without controversy — it lands last or is declined in the audit table with that
  reason recorded"). The decline is the owner-voiced outcome the plan left open,
  not a fresh decision: nothing here re-opens it.
- **What the surface would have been** (kept for the record, never built): a
  `--stamp <how-verified>` trailer writer on a `gate-receipt` sibling (the
  explicit `none` allowed) and an off/observe/enforce commit gate with the
  2-strikes escape. The trailer writer, the gate and its suite do not land —
  IR4's red-first pin would bind them the day telemetry asks, and no consumer
  does today.
- **The obligations ledger mirrors this** — `planning-obligations.md` row O4
  is `verified` by this row ("either the trailer suite exits 0 or the decline row
  exists" → the row exists).
