# External verify — 2026-11-29

Full verdict, once: no prior `EXTERNAL VERIFY` block existed in this unit dir and
no review verdict is recorded for the branch. Read-only run — no commit, no push,
no branch creation, no forge mutation, no edit to any tracked file (this receipt
is the one write). Every `charter land` probe ran against copies under
`mktemp -d`; the base side was proven from a `git archive be3d8695f` copy in
`mktemp -d`; the tamper copy of the slot-count pin also lived in `mktemp -d`.
All scratch removed at close. No unproven mutation path touched the live tree.

EXTERNAL VERIFY — base: be3d8695f3791b26018f3cc8219c17f69c571ed7 · head: 4e4602da295975029c7477dc9cb17a0d05f582e1
Blockers: 5 —
  B1 `docs/features/743-charter-objective-slots/SPEC.md:312` — obligations row `O9` is `in-progress`: obligations closure admits only `verified` (validator re-runs green here) or evidenced `n/a`. Reproducer: `bun scripts/local-gate.mjs --no-bail` → exit 1 at head, `journal-carrier-check: exit 2` + `crate-suite-bun: exit 1` (root-suite itself exit 0, 20 steps green); `O9`'s own validator text also carries the unrunnable `bun scripts/normative-drift.test.mjs` spelling (B4). Base-vs-head: the two red carriers are pre-existing (A1/A2), so the gate clause can never go green without the owner's call — which is exactly what `## Next` leaves open. Smallest action: record the dated owner disposition (accept the two pre-existing reds, or repair the fragment in its own change) and flip `O9` to `verified` with the `G` receipts or split the pre-existing carriers into evidenced `n/a` — then re-run the gate clause.
  B2 `skills/init-workspace/references/ENGINEERING_INTERVIEW.md:77-79` — surviving sibling asserting the superseded truth (F51/F53 class): the `land` summary still says it "records a default as a dated assumption … and refuses … a payload whose defaults carry no date", while this change makes a `none — <why>` default never stamped and a defaults payload with only such defaults legal without `date`. Reproducer (scratch): `charter land --guide <copy> --answers '{"defaults":{"Standing requirements":"none — asking"}}'` → exit 0, `- Standing requirements: unanswered`, guide byte-identical (probe A); the same file's own new §The two project-level slots says the opposite ("rather than recording `assumed <date> — none — asking`"). Base-vs-head: at base the bullet was true — same payload → `EDIT REFUSAL … needs date` exit 2 (verified in the base archive), and with a date it stamped `assumed`; the branch edited this file (hunks at :9, :104, :122) but left :77-79 lying. Smallest action: qualify both clauses ("a stampable default", "whose stampable defaults carry no date") or point the bullet at the new section → `/aw-local-apply`.
  B3 `docs/features/743-charter-objective-slots/SPEC.md:111` (AC5) — declared acceptance command does not reproduce: `rg -n 'cites it, never restates|cite, never restate' skills/init-workspace/references/ENGINEERING_INTERVIEW.md skills/unit-lane/references/DESIGN.md` → exit 1, zero matches in either file; `git log -S` over both files finds no commit that ever carried either phrase. Reproducer: the command itself; base-vs-head: at base the SPEC (the claim) does not exist — the claim is change-caused and never satisfiable as frozen. The operative one-owner rule IS shipped in paraphrase (`DESIGN.md:235` "cites them and never restates their values"; `ENGINEERING_INTERVIEW.md:143-145` cites-the-standing-list/copying-is-the-drift), and AC3's descriptive check passes — but a frozen check that cannot pass is a false acceptance claim. Smallest action: reword the AC pattern to the shipped phrasing (re-pin `ac-hash`) or align one shipped sentence with the declared pattern.
  B4 `docs/features/743-charter-objective-slots/SPEC.md:115` (AC9) and `:312` (`O9` validator cell) — committed command text is not runnable as written: `bun scripts/normative-drift.test.mjs` → exit 1, `error: Cannot use test outside of the test runner` (reproduced in the base archive too — the form never worked for a `node:test` file), while the suite itself is green under the repo's documented bun-first spelling: `bun test scripts/normative-drift.test.mjs` → 24 pass / 0 fail (matches E6). Reproducer: the AC9/O9 command verbatim; base-vs-head: carrier (the AC/validator text) is this unit's own new doc, and the claim `exits 0` has no tree where it holds under that spelling; E6 in the same doc records the correct spelling, so AC9 contradicts the unit's own evidence. Smallest action: spell both cells `bun test scripts/normative-drift.test.mjs` (re-pin `ac-hash`).
  B5 `docs/features/743-charter-objective-slots/SPEC.md:116` (AC10) — the declared scope check fails at head: `git diff --stat main..HEAD` touches `scripts/review-loop-discipline.test.mjs` (the mandatory 23→25 template slot-count pin, disclosed only in Log E6), which no `## Impact`/`## Surfaces`/task line names (`AGENTS.md` is covered by P6's files, the journal fragment by P7's text; `docs/workflow/GATE_INVENTORY.md` sits under the declared `docs` surface — the scripts file is the sole orphan). Reproducer: `git diff --name-only main..HEAD` vs the Surfaces list; base-vs-head: at base the diff is empty, so the check was vacuously true — change-caused. Smallest action: declare `scripts/review-loop-discipline.test.mjs` in `## Surfaces` (and P4's relevant files) so AC10's command passes as written.
Advisories: 4 —
  A1 `.agentic-workflow/journal/20261128T234521Z-main-narrative-01a22483-bad0-7109-a4d3-d7f45db532f8.md` — the malformed fragment fails `journal-carrier-check` (exit 2) and `test/journal.surfaces.test.mjs` S15 at head. Why advisory: provenance `eb9ba3f6f` is on `main` before the branch; the base archive reproduces both (`journal aggregate --check` exit 2, same refusal; S15 fails at base too); disclosed in `## Known pre-existing issues`/D2. The unit's own new fragment is conforming (the carrier lint names only the old one).
  A2 `docs/features/743-charter-objective-slots/SPEC.md:115` (AC9's `bun test` and `bun scripts/local-gate.mjs` claims) — observed exit 1 for both (`crate-suite-bun: exit 1`, 10 failing tests: 9 in `test/doc.*` + journal S15). Why advisory: every head failure reproduces at base — all 9 doc failures appear in the base-archive `test/doc.*` run (12 fails there; the 3 extra are archive artifacts), S15 fails at base, the change touches no `src/doc/**`/schema path — and both are disclosed as host-dependent pre-existing issues; their ledger consequence is B1, not a change defect.
  A3 `skills/init-workspace/references/ENGINEERING_INTERVIEW.md:49` — "the landing pass never rewrites its bytes, whatever the bank recommends" survives unqualified while the README's parallel line now reads "… unless the payload lists it in `replace`". Why advisory: the sentence's operative claim (a bank recommendation never overwrites a filled slot) still holds under its own qualifier — `land` only rewrites from an explicit `answers`+`replace` pair, never from a default (probes B/D) — so this is prose divergence, not a false rule. Smallest action: carry the same `unless … replace` qualifier when next touched.
  A4 `skills/init-workspace/references/UPGRADE.md:47` — "`runner charter land` writes only a placeholder" is loose mechanism attribution: `land` never inserts a slot (an absent key is refused — probe E: `EDIT REFUSAL — "Bogus slot" is not a slot…`, exit 2); the placeholder line comes from the additive template write. Why advisory: the sentence's two verifiable claims (state answers `slot absent` exit 1; a filled slot stays `kept` byte for byte) both reproduced green here (AC8, probe B), so only the attribution is imprecise.
Sibling sweep: list — B2 is the surviving old-truth mention; A3/A4 are the two imprecise survivors. Clean elsewhere: the three sentences the Impact section says became false are corrected at their carriers (README row, init-workspace SKILL.md:186-190, BOOTSTRAP_WRITE:50-56); counts re-pinned and green (bank 18→20 in `charter.test.mjs`, template 23→25 in `review-loop-discipline` — tamper-proven to bite); unnarrowed-read mentions (`BOOTSTRAP_DISCOVERY.md:54`, `ENGINEERING_INTERVIEW.md:72`) stay true for the unnarrowed read (verified exit 0, shape unchanged); no live "eighteen rows"/"23 charter slots" claim survives (only dated evidence inside closed units' docs/logs); `docs/features/556/…/planning-obligations.md:20` quotes the old rule but is a closed unit's dated ledger, not a live contract.
Completeness: S1–S10 all resolve to P1–P7, each carrying `(Implements: S#)`; validators re-ran green here — P1/P2/P3 `bun test test/charter.test.mjs` 37 pass / 0 fail, P4 `charter check` exit 0 (20 rows / 25 slots), P5 `--skill unit-lane` PASS, P6 `--documents` PASS + `normative-drift` 24/0 under the standard spelling, P7 `docs-generate --check` PASS; S1/S9's `local-gate` validator is red only on the dispositioned pre-existing carriers (dated decision-required in `## Log` G1 + `## Next`). Open ids: O9 (B1). Frozen-AC command defects B3–B5 are acceptance-text repairs, not dropped needs; no `postponed/wontfix` disposition is claimed for them.
Spot check: `bun packages/agentic-workflow/bin/agentic-workflow.mjs charter check --guide template/AGENTS.md --bank skills/init-workspace/references/ENGINEERING_INTERVIEW.md` → match (observed `CHARTER CHECK PASS — skills/init-workspace/references/ENGINEERING_INTERVIEW.md · 20 row(s) · 25 slot(s)`, exit 0, equals E2; re-run twice, identical).
Verdict: NEEDS-DECISION (B1, B2, B3, B4, B5)

Corrections belong to `/aw-local-apply` under its own bounds: one batch → one
blockers-only recheck → a second only if the same blocker persists →
`Needs your decision`.

## Addendum — 2026-11-29 — correction batch (owner order)

Owner instruction, verbatim: "Apply to this repository: triage and fix those
that deserve to fix but understand the context before fix and check you haven't
broke another different thing, if you have done, start the loop again until you
fixed full symbol/related stuff"

Resolved against this receipt: one correction batch — frozen-failure corpus
first (R1–R8 recorded red), fixtures/scratch before the tree, four commits
(`028c37d05`, `35d9f7fbb`, `b3a83a17a`, `7ed87e5f8`), then one blockers-only
recheck. Triage: B2/B3/B4/B5 folded; B1 not foldable in-unit (below); A1 and A2
**not** repaired with authority (D3: `scripts/log-immutability.mjs` makes a
tracked-fragment edit a push-gate violation for a non-aggregator identity —
the malformed fragment stays the owner's/aggregator's one-line repair; the host
`doc.*` set closes only by weakening assertions (`IR3`) or scrubbing the host
environment — out of domain); A3/A4 folded.

- **B2 folded** (`028c37d05`, extended `7ed87e5f8`): both clauses qualified at
  `ENGINEERING_INTERVIEW.md:78-83` (stampable default; stampable-defaults date
  refusal; the `replace` carve-out), the kept-absolute at `:49-51`, and the
  batch's own sweep found the sibling instance at `:160-163` (also folded).
  Recheck: stale-claim grep exit 1; scratch `land` probe unchanged
  (unanswered · byte-identical · exit 0).
- **B3 folded** (`35d9f7fbb`): AC5's pattern is now `cite, never restate|never
  restates`, matching the shipped single-line phrasings (`EI:150`,
  `DESIGN.md:235`); the first replacement attempt still spanned line breaks and
  was caught by the corpus re-run inside the batch. Recheck: AC5 `rg` exit 0
  with a match in each named file. `ac-hash` re-pinned twice through the
  edits and ends `state: match` (`b1f6e4d4…`).
- **B4 folded** (`35d9f7fbb`, completed `E11`): AC9, `O9`'s cell, P6's task
  validator and PE-008's source cell all read
  `bun test scripts/normative-drift.test.mjs` → 24 pass / 0 fail — every
  validator, task checker and evidence row in this unit's SPEC now carries the
  runnable spelling; the only subcommand-less mentions left are this receipt's
  own and `E11`'s quotes of the failing command. Other units' dated rows are
  closed units' evidence, out of scope.
- **B5 folded** (`35d9f7fbb`): AC10 re-pointed at `## Surfaces` plus the unit's
  own session-fragment clause; `AGENTS.md` and `scripts` declared; P4's files
  gained `scripts/review-loop-discipline.test.mjs`. Recheck: the AC10 scan
  exits 1 (no undeclared path).
- **B1 OPEN — same blocker after the batch.** `O9`'s fourth validator
  (`bun scripts/local-gate.mjs`) still exits 1 (G3: `journal-carrier-check`
  exit 2 + `crate-suite-bun` exit 1, the identical pre-existing set), the two
  possible repairs are authority-blocked for this unit (D3), and `verify`
  still answers `obligations-open: O9` (exit 2). Validators 1–3 of `O9` re-ran
  exit 0 with the corrected spelling.

**Findings beyond the base receipt** (found by the batch's own recheck under
the loop order, folded in-batch, disclosed here): (1) the base receipt marked
AC7 green in error — UPGRADE's pre-batch match count for
`Active objective|Standing requirements` was 0, so AC7's "matches in both
files" never held; fixed `b3a83a17a` (canonical slot keys). (2) The read-set
discipline named two changed-but-unlisted paths (`docs/workflow/GATE_INVENTORY.md`,
the implementer's session fragment) — both pre-batch; P6 now lists the first,
E10 logs both (`7ed87e5f8`), re-run **pass** (19 changed, 0 unlogged).

**Recheck (blockers-only, foreground):** stale grep exit 1 · AC5 exit 0 · AC7
exit 0 in both files · AC9 corrected command 24/0 · AC10 scan exit 1 ·
`acceptanceState` match · differential `charter check` byte-identical (20
rows/25 slots) · `check-skill-context` plain/`--documents`/`--skill
init-workspace` PASS · charter 37/0 · unit-doc-contract 21/0 ·
spec-by-reference 17/0 · docs-generate PASS · pi `bun run test` 1187/6 =
documented host set with parity green through the declared script ·
`relevant-files` pass · `verify` = O9 only · G3 root-suite exit 0.
Non-regression loop ran twice: the pi parity red was a stale gitignored bundle
from a non-declared invocation (fixed by the package's own `bun run test`),
and the two corpus near-misses above were folded before close.

**Result after one batch and one recheck: `Needs your decision` — open blocker
B1 (`O9`).** Options: (a) record the dated owner disposition accepting the two
pre-existing red classes with G1/G2/G3 as the receipts, then `O9` flips to
`verified` and `verify` passes; (b) a SPEC amendment scoping `O9`'s gate clause
(frozen-ledger edits are yours, never mine); the literal-green route (c) needs
the aggregator to repair the fragment and a provider-less host for the `doc.*`
six — outside this unit either way. Everything else in the base receipt is
folded and rechecked green.
