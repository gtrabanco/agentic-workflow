# External verification — 2026-12-03

Full verdict, once: this unit dir carried no prior `EXTERNAL VERIFY` block, no
`external-verify.md`, no review and no recorded verdict. Read-only run: no
commit, no push, no branch, no forge mutation, no file edit beyond this receipt;
every write-mode probe of the modified emitter ran in `mktemp -d` scratch
(removed after), and the live tree was only read (`docs-generate --check` is the
read-only mode; `git status --porcelain` was clean at close).

Declared commands re-run here:

- `bun test scripts/docs-generate.test.mjs` → exit 0 · 36 pass / 0 fail (E2).
- `bun scripts/docs-generate.mjs --check` → exit 0 · PASS (E6, byte-for-byte).
- `bun test scripts/pre-execution-quality.test.mjs` → exit 0 · 2 pass / 1 skip / 0 fail (E7).
- `bun scripts/local-gate.mjs --no-bail --json` → exit 1 · 22 steps · exactly one
  red `crate-suite-bun` (O9); dependents re-run individually: `crate-suite-node`
  exit 1 with the same two files, `schema-node-compat` exit 0, `pi-compat-guard`
  exit 0, `pi-node-compat` exit 1 with six base-identical pi cases.
- Base-red proof (own run, base export of `3de556e7a` vs head): `doc.query`
  19 pass / 3 fail and `doc.hybrid` 25 pass / 6 fail with **identical failing
  names** both sides; `embed-profile-default-on` 22 / 5 and `embed-profile-e2e`
  2 / 1 with identical failing names both sides — every gate red is base-caused.

Own probes (derived from the spec wording, not the change's tests), all in
scratch: the S2 four-step 758/766 reproducer on the real tree (base rewrites
758's summary, appends no 766 row, gives 766 `done · [#767]`; head does none of
the three); S3 (`--check` PASSes on base's corrupted fixed point, names drift
pre-write, and head repairs a pre-corrupted input — AC3); S5 (stale slug cell:
base appends a duplicate `| 42 |` row, head resolves by NN); S6 fix direction
(base crosses the 710 row's Notes with the 712 line, head keeps each row's own
Notes and appends nothing); O6/P4 differential (base module vs head module on
byte-identical copies of **both** input trees: stdout, stderr and `diff -r docs`
all empty, run leaves committed docs untouched — the reproducer stays quiet on
unrelated input).

```text
EXTERNAL VERIFY — base: 3de556e7a32bf291c5c6743c80393d5eca495ea0 · head: 19922d2b00f231455c518f7c0fdc133a799fa732
Blockers: 1
  B1 — sibling sweep (F51/F53 class): docs/fix/500-declare-docs-site-block/SPEC.md:214 and docs/fix/269-external-verify-findings/SPEC.md:242 both assert the removed helper `statusBySlug` as the units projection's current read mechanism (each row `freshness: current`), while this unit's own Retirements claim (docs/fix/790-docs-generate-slug-collision/SPEC.md:124 — "`rg -n 'statusBySlug' packages scripts skills docs` matches the module and this unit doc only") denies their existence.
    reproducer: `rg -n 'statusBySlug' packages scripts skills docs` → hits docs/fix/500-declare-docs-site-block/SPEC.md:214, docs/fix/269-external-verify-findings/SPEC.md:242 and docs/fix/790-docs-generate-slug-collision/SPEC.md (60, 76, 82, 102, 124, 269); the module itself no longer matches.
    base-vs-head: at base the symbol exists (`packages/agentic-workflow/src/docs-generate/index.mjs:278`), so the siblings' citation resolves and SPEC.md:124's "matches the module" half is true; at head the rename (`statusBySlug` → `statusByNn`) leaves two sibling rows citing a symbol that exists nowhere, and the claim was already false at cut (both siblings matched then). Stability: quiet on any change that does not remove the symbol.
    smallest action: correct the two PE-009 source cells to name `statusByNn` in `packages/agentic-workflow/src/docs-generate/index.mjs` (or mark them cut-time evidence), and rewrite SPEC.md:124-126's sweep sentence to the actual match set — route to `/aw-local-apply`.
Advisories: 6
  A1 — docs/fix/790-docs-generate-slug-collision/SPEC.md:82-85: the "Sweep at cut" command claims do not reproduce — the first rg also names `packages/agentic-workflow/src/runner/sensors/workflow-status.mjs:1219,1224` (an unrelated local `bySlug`, present at base too), and `rg -n 'cells\[1\]|slugOfRow'` over those roots matches ~30 files at base and nothing in the module at head; the paragraph's conclusion (no second reader of the emitter's slug key) still holds.
  A2 — docs/fix/790-docs-generate-slug-collision/SPEC.md:402 (E8): claims `embed-profile-default-on.test.mjs` answers "21 pass / 6 fail on both sides"; observed on both sides under bun AND node: 22 pass / 5 fail, the sixth pi case living in `embed-profile-e2e.test.mjs` (2 pass / 1 fail) — the six-case total and the base-identity hold.
  A3 — docs/fix/790-docs-generate-slug-collision/SPEC.md:427 (P6): task validator text "`bun scripts/local-gate.mjs` exits 0" cannot reproduce (the gate exits 1 on the base-red `crate-suite-bun`; O9's `--no-bail` one-red shape is what runs green here).
  A4 — packages/agentic-workflow/src/docs-generate/index.mjs:489: the rewritten sync comment dropped the qualifier "hand rows whose summary carries unescaped pipes … a cell count the sync never tries to normalize — those rows pass through verbatim"; the behavior and its pinned test are unchanged, the narration is not.
  A5 — pre-existing at base: packages/agentic-workflow/test/doc.query.test.mjs (3 fail) + doc.hybrid.test.mjs (6 fail), packages/pi-agentic-workflow/test/embed-profile-default-on.test.mjs (5 fail) + embed-profile-e2e.test.mjs (1 fail) — failing names byte-identical at the base export (reproduced here); other units' surfaces, already dispositioned in `## Known pre-existing issues`.
  A6 — pre-existing at base, outside this unit's boundary: slug-keyed row lookups at `packages/agentic-workflow/src/residual-classify/index.mjs:302` and `packages/agentic-workflow/src/runner/ceremony/unit.mjs:147`; recorded in `## Known pre-existing issues`.
Sibling sweep: not clean — B1 (docs/fix/500-declare-docs-site-block/SPEC.md:214, docs/fix/269-external-verify-findings/SPEC.md:242); every other mention of a removed/rewritten truth re-checked and found dated-historical (`slugColumn` in docs/fix/507-driver-write/*, docs/LOGS.md) or unrelated (`bySlug` local in workflow-status.mjs)
Completeness: S1–S7 resolved — every S# has tasks carrying `(Implements: S#)` whose validators re-run green here (suite 36/0, `--check` PASS, pre-execution-quality 2/1/0, the P4 differential empty); obligations O1–O9 all `verified` with re-run validators (O6 = module-vs-module differential on both input trees, O9 = 22-step gate with one base-identical red) · no open ids
Spot check: `bun scripts/docs-generate.mjs --check` → match (E6 byte-for-byte: `Files: 3 checked · 0 missing · 0 stale · 0 orphaned`, `Roadmap: docs/ROADMAP.md — unchanged`, `verdict: PASS`, exit 0)
Verdict: NEEDS-DECISION (B1: two sibling rows keep the removed `statusBySlug` truth and the unit's Retirements sweep claim denies it)
```

---

**Correction batch — 2026-12-03** (owner: "triage and fix those that deserve to
fix", applied inline per the local workflow's §9; the implementer owns
corrections): **B1 folded** — the sibling PE-009 source cells at
`docs/fix/500-declare-docs-site-block/SPEC.md:214` and
`docs/fix/269-external-verify-findings/SPEC.md:242` now name `statusByNn` at its
current home, and this unit's Retirements claim was rewritten to the actual `rg`
match set. **A1 folded** — the cut-sweep claims now say what the commands name.
**A3 folded** — P6's validator is the `--no-bail` shape that ran (G1/G2). **A4
folded** — the sync comment's irregular-row pass-through qualifier is restored.
**A2 superseded additively** — `SPEC.md` `E11` errata, E8's recorded run never
rewritten. **A5/A6 dispositioned** — `SPEC.md` `## Known pre-existing issues`
(base-proved here, outside this unit's Non-goals), recorded as `D5`.

Recheck limited to the blocker and the touched rows (`E12`, all foreground):
reproducer green — `rg -n 'statusBySlug' packages scripts skills docs` matches
only this unit's own two carriers (no code surface, no sibling doc);
`bun test scripts/docs-generate.test.mjs` 36 pass / 0 fail; `--check` PASS;
`--dry-run` PASS with no writes; `pre-execution-quality` 2 pass / 1 skip;
`check-skill-context --documents` PASS; O6's differential re-run empty on
stdout, stderr and `diff -r docs`. The block above stands as issued; the next
run is a delta verdict against this postscript's claims.
