// test-obligation: protects=scripts/findings-corpus.mjs obligations=contract,failure-path

/**
 * findings-corpus.test.mjs — the reader's contract (issue #437, S2/S3/S4/S6/S10).
 *
 * Three behaviours are pinned here, and nothing else:
 *
 *   harvest     both carriers join into one row set, every row bound to its
 *               `file:line` and a digest of the bytes it was parsed from;
 *   admission   CIVER's two halves as deterministic gates — a `· fold <sha>`
 *               commit that touches the named path, and recurrence across
 *               distinct units — with every other row kept as annotated data;
 *   attribution the phase that should have caught each recurring class, the
 *               unmapped axes reported instead of bucketed, the loop-health
 *               metric and the ARW code-net ratio with its band.
 *
 * Fixtures are throwaway trees under the OS temp dir; the real tree is read
 * once to prove the counts the planning ledger froze (1197 findings, 56 legacy
 * ledgers, 229 fold-annotated rows).
 */

import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

import {
  ARW_OWNER_BASELINE,
  SEVERITY_BANDS,
  admit,
  arwBand,
  attribute,
  buildCorpus,
  digestOf,
  parseLegacyLedger,
  parseMigratedCarrier,
  phaseOfAxis,
  severityBandOf,
} from "./findings-corpus.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const CLI = path.join(ROOT, "scripts", "findings-corpus.mjs");

const cleanupDirs = [];

function tempTree() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "findings-corpus-"));
  cleanupDirs.push(dir);
  return dir;
}

test.after(() => {
  for (const dir of cleanupDirs) {
    try {
      fs.rmSync(dir, { recursive: true, force: true });
    } catch {
      // best effort
    }
  }
  cleanupDirs.length = 0;
});

function write(file, text) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, text);
}

function run(args, opts = {}) {
  return spawnSync(process.execPath, [CLI, ...args], {
    cwd: opts.cwd || ROOT,
    encoding: "utf8",
    env: { ...process.env, ...(opts.env || {}) },
  });
}

function field(stdout, name) {
  const match = stdout.match(new RegExp(`^${name} \\| (.*)$`, "m"));
  return match ? match[1] : null;
}

const LEGACY = `# review findings

Cycle 1 — reviewed head 1111111111111111111111111111111111111111 (PR #1, open).

| id | file:line | axis | severity | class | route | folded |
|---|---|---|---|---|---|---|
| F1 | scripts/a.mjs:10 | code | high | fix-now | fold into current unit · fold aaaaaaa | yes |
| F2 | docs/b.md:3 | workflow | low | fix-now | fold into current unit | no |
| REVIEW-RAN | HEAD 1111111111111111111111111111111111111111 | n/a | n/a | review-mark | n/a | n/a |
`;

const MIGRATED = `## Findings

| id | S# / file:line | axis | severity | impact | class | route |
|---|---|---|---|---|---|---|
| F1 | S1 · scripts/c.mjs:7 | code | WARNING | blocking | source | fold |

## Log

- **F1** — 2026-01-01, folded · fold bbbbbbb.
- **R1** — 2026-01-02, review at HEAD 2222222222222222222222222222222222222222 · verdict REVIEW-PASS · cycle 2 · gate exit 0.
- **V1** — scripts/c.mjs:7 · reviewer review-change · HEAD 2222222222222222222222222222222222222222 · recheck direct read · confirmed
`;

/**
 * The settled carrier (issue #651): the settle trims `## Findings`, keeps the
 * whole `## Log` and appends one digest `E` line. Its one-line `F`/`R`/`V` marks
 * must still reach the corpus — a shipped unit's traceability is the reason the
 * trimmer never touches a log line.
 */
const SETTLED = `---

# 3 — settled unit

> One-line: a settled unit.

\`\`\`text
doc-provenance@1
written_by: agentic-workflow@4.10.0
schema: @gtrabanco/agentic-workflow-schema@4.10.0
format: unit-doc@3
grammars: {"log-kind":1,"obligations":1,"unit-doc":1}
\`\`\`

## Specs

**S1 — do the thing.**
> verbatim ask

## Acceptance criteria

1. **AC1 (S1)** — done.

## Impact

none

## Non-goals

none

## Future cost

none

## Known pre-existing issues

none

## Log

- **L1** — 2026-01-01, the request, verbatim:
  \`\`\`
  do the thing
  \`\`\`
- **F1** — 2026-01-01, folded · fold ccccccc.
- **R1** — 2026-01-02, review at HEAD 3333333333333333333333333333333333333333 · verdict REVIEW-PASS · cycle 3 · gate exit 0.
- **V1** — scripts/d.mjs:9 · reviewer review-change · HEAD 3333333333333333333333333333333333333333 · recheck direct read · confirmed
- **E1** — 2026-01-03, the evidence table collapsed at settle — 1 row(s): \`true\` exit 0 — carrier digest \`sha256:000000000000\`.

## References

none
`;

test("reader reconciliation: a settled carrier keeps its one-line marks and opens no row", () => {
  const parsed = parseMigratedCarrier(SETTLED, { file: "docs/features/3-z/SPEC.md", unit: "3-z" });
  assert.deepEqual(parsed.findings, [], "the trimmed table leaves no open row behind");
  assert.equal(parsed.reviewMarks, 1, "the R line survives the settle");
  assert.equal(parsed.verifiedMarks, 1, "the V line survives the settle");

  const root = tempTree();
  write(path.join(root, "docs", "features", "3-z", "SPEC.md"), SETTLED);
  write(path.join(root, "docs", "ROADMAP.md"), "# Roadmap\n\n## Features\n\n| NN | Slug | Status | Dependencies | Summary |\n|---|---|---|---|---|\n| 3 | `z` | done · merged | — | settled |\n\n## Fixes\n\n| Issue | Topic | Status |\n|---|---|---|\n");
  const corpus = buildCorpus(root, { resolveFold: () => null });
  assert.equal(corpus.reviewMarks, 1);
  assert.equal(corpus.findings.length, 0);
  assert.deepEqual(corpus.unparsable, []);
});

test("harvest: the real tree yields the counts the planning ledger froze", () => {
  const corpus = buildCorpus(ROOT, { resolveFold: () => null });
  // 1179 findings, 56 legacy ledgers, 229 fold-annotated rows and 187 review
  // marks were measured on the tree this merge produces, not on either parent:
  // main's lineage carries feature 719's `F9`-`F13` rows and its `R3` line, fix/729
  // adds its own `R1` and `R2` lines, feat/727 (brought in by main) records its own
  // `R1` line on top of main's 179 marks, and unit 728 contributes its `R1` line for
  // this branch's review cycle. Five reviews move the counters, each for its
  // own reason: fix/718's cycle-1 review
  // raised both with its `F1` row and `R1` mark and its fold closed `F1` again;
  // fix/722's review opened seven rows and its fold closed all seven, leaving only
  // its `R1` mark; fix/726 ran two cycles — its `R1` cycle opened `F4`-`F6` and its
  // fold closed those three rows, and its `R2` marks the closure; fix/734's
  // cycle-1 review adds its `F1` row, still open, and records the review as a `V1`
  // line rather than a `review-mark@1`; fix/717's cycle-1 review opened `F1`-`F5`
  // and records the review itself as an `R1` line with five `V` marks, which are
  // not `review-mark@1`s. That fold closed all five rows again, so the finding
  // count returns to what it was before the review while the `R1` mark stays.
  // The corpus counts what the tree actually carries —
  // the mechanism issue #651 introduced — so a unit that records a finding or a
  // review mark raises it and a folded row lowers it; the assertions stay exact,
  // nothing is relaxed.
  // This merge adds one finding row and no review mark: unit 734 writes its
  // `review-change` cycle-1 disposition into `## Findings` as `F1` (issue #722's
  // schema half riding the branch, `docs/fix/734-…/SPEC.md:387`) and records the
  // review itself as a `## Log` `V1` line, which is not a `review-mark@1`. So
  // `findings` reads 1179, while `reviewMarks` reads 184.
  // review-change's cycle-1 run over unit 694 itself then raises both exactly by
  // its append: `docs/features/694-pi-delta-migration/SPEC.md` gains the open `F1`
  // row and the `R1` review mark (`V1` is a finding mark, not a `review-mark@1`).
  // So `findings` reads 1180, while `reviewMarks` reads 185.
  // fold-findings then closes F1 in the same unit (the row is deleted, its `## Log`
  // `F1` line is a fold record, not a finding row), so `findings` returns to 1179
  // while the mark a fold does not touch keeps `reviewMarks` at 185.
  // Unit 717's review added five finding rows and one review mark, and its fold
  // closed all five rows: the review is `REVIEW-FAIL` with `F1`-`F5` riding open
  // in `## Findings` (`docs/fix/717-audit-single-repo-leaks/SPEC.md`), the fold
  // path deletes each closed row and appends its `F` line, so `findings` reads
  // 1179 again while that `R1` mark stays.
  // This merge (PR #749 into main, 2026-11-28) adds exactly one mark of its own:
  // #669's review pass records its `R1` REVIEW-PASS mark (the branch's own review
  // cycle). Because neither side saw the other's addition, neither parent's total
  // is the merged total: the merge base carries 184 marks, this branch's review
  // adds its own `R1` (185), main adds #669's and fix/717's `R1`s (186), and the
  // tree both produce carries all three, so `reviewMarks` reads 187. findings
  // (1179), legacy ledgers (56) and fold-annotated rows (229) are the union of
  // both parents and do not move.
  // Unit 755's cycle-1 review (PR #761) then appends its own open `F1` row and
  // its `R1` mark to `docs/fix/755-durable-subagents-layer-fails/SPEC.md` (`V2`
  // is a finding mark, not a `review-mark@1`): `findings` reads 1180 while
  // `reviewMarks` stays 187, because the tree at the reviewed head carried 186
  // against this frozen 187 — the 755 `R1` is the one that closes the gap.
  // Closing `F1` deletes its row and returns `findings` to 1179.
  // The pin then sat stale while unit 743's ledger push (PR #764, merge
  // `a1f076c64`, 2026-11-28) appended 8 open `F1`-`F8` rows to
  // `docs/features/743-charter-objective-slots/SPEC.md` after the freeze —
  // exactly the `1188 != 1180` delta unit 744's audit recorded as follow-up
  // (its `## Known pre-existing issues` and its findings row `F3`) instead
  // of editing the pin from its own unit. The recorded owner decision
  // (2026-11-29, relay leg 9, re-pin before the merge) re-pins it here:
  // every other measurement is unchanged (`reviewMarks` 188, `legacyLedgers`
  // 56, `foldAnnotated` 229, `units` >= 171, `unparsable` empty —
  // re-measured at this head). The assertion stays an exact-equal pin; the
  // corpus grew by genuinely recorded findings, so this is the pin's
  // designed maintenance with its provenance, never a relaxation. Unit
  // The top-up then rode this same unit's ledger (its `D3` route decision):
  // after PR #767 (the flow loop decision, unit 758) and PR #768 (unit 744)
  // merged, `main` at `caa208277` measures 1191 findings — unit 758's review
  // adds one open row, unit 744's audit adds the two it persisted
  // (`F3`/`F4`), and the other counts move exactly by the merges' review
  // marks: `reviewMarks` reads 194, `legacyLedgers` 56 and `foldAnnotated`
  // 229 hold. The top-up re-pins both moved counts here.
  //
  // The 2026-11-30 integration re-pin (release step of 753, this unit's
  // precedent on the combined tree): after `origin/main` integrated into
  // `feat/753-review-due-verdict`, the merged tree measures 1193 findings —
  // the relay legs' ledger rows and leg 8's review mark added three rows
  // total — and `reviewMarks` reads 195. `legacyLedgers` 56 and
  // `foldAnnotated` 229 hold (re-measured at this head); the exact-equal
  // shape stays, the corpus grew by genuinely recorded rows, never a
  // relaxation.
  //
  // The 2026-11-30 unit-745 settle re-pin (pre-push gate of unit 745's
  // delivery leg, same maintenance as the re-pins above): leg 6's R1
  // coherence-review mark appended its `R1` receipt to
  // `docs/features/745-lane-scope-guards/SPEC.md` after the freeze, so
  // `reviewMarks` measures 196 at this head; `findings` 1193 (no open row
  // came from the review), `legacyLedgers` 56 and `foldAnnotated` 229 hold
  // (re-measured). The exact-equal shape stays.

  // The 2026-11-30 release-settle re-pin of unit 757 (its own branch:
  // `feat/757-flow-bootstrap-from-issue`): the coherence-review record
  // (`fabeb2c3c`, leg 7's R2 PASS) appended the unit's R lines to its Log,
  // so the tree at this head measures 1193 findings while `reviewMarks`
  // reads 197. `legacyLedgers` 56 and `foldAnnotated` 229 hold (re-measured
  // at this head); the exact-equal shape stays: the corpus grew by
  // genuinely recorded review marks, never a relaxation.
  //
  // The 2026-11-30 fold re-pin of 757's own branch (the fold of F1–F3, leg
  // 9): the corpus gate runs again because the fold's code diff re-arms the
  // test-bearing push steps the docs-only records after leg 8's green push
  // skipped. The re-pin is the branch's own net, both moves visible here:
  // R3's review persist (`e800e94ec`) added three genuinely recorded rows
  // (F1–F3) AND one review mark (`R3`), taking the corpus to 1196/198; the
  // same unit's fold closes those same three rows in one batch (the F
  // lines + the row deletions), returning `findings` to its settled count
  // 1193 — the corpus never grew, net, and the exact-equal shape stays.
  // `reviewMarks` reads 198 (R3 recorded); `legacyLedgers` 56 and
  // `foldAnnotated` 229 hold (re-measured at this head). The pin's
  // designed maintenance with its provenance, never a relaxation.
  // The 2026-11-30 post-correction re-pin of 757's own branch (relay leg
  // 10): the delta review's `R4` record appended one review mark to the
  // unit's Log, taking `reviewMarks` to 199. `findings` returns to its
  // settled count 1193 — the delta review admitted no new row (the folded
  // rows F1–F3 re-verified gone; the table stays empty) — and `legacyLedgers`
  // 56 / `foldAnnotated` 229 hold (re-measured at this head). The pin's
  // designed maintenance with its provenance, never a relaxation.
  // The 2026-12-01 integration re-pin (unit 757's release step): after
  // `origin/main` integrated into `feat/757-flow-bootstrap-from-issue`, the
  // merged tree measures `findings` 1193, `reviewMarks` 200, `legacyLedgers`
  // 56 and `foldAnnotated` 229, re-measured with `bun scripts/findings-corpus.mjs`
  // at this head. Both sides settle `findings` at 1193, so the join admits no
  // open row; `reviewMarks` reads the union of the two sides' recorded marks —
  // this branch's relay legs' `R1`–`R4` and the marks `main`'s own merged
  // units recorded since the merge base (`199` and `196` were the parents' own
  // readings, never the merged tree's). The exact-equal shape stays; this is
  // the pin's designed maintenance with its provenance, never a relaxation.
  // The 2026-12-02 unit-766 planning-carrier re-pin (its verification leg 5,
  // same maintenance as the re-pins above): the unit's persisted `F1` row
  // (`docs/features/766-flow-loop-semantics/SPEC.md:401`, the docs-generate
  // emitter's folder-stem collision routed upstream as issue #790, owner
  // decision D8 — the corpus unit is the route's own upstream record) landed
  // in the corpus after the 2026-12-01 integration freeze, taking `findings`
  // to 1194, digest `e34fbe9fbce2`, at this head. `reviewMarks` 200,
  // `legacyLedgers` 56 and `foldAnnotated` 229 hold (re-measured). The
  // exact-equal shape stays; the corpus grew by the genuinely recorded row,
  // never a relaxation.
  // The 2026-12-03 unit-766 review re-pin (the relay's coherence-review leg 7,
  // same maintenance as the re-pins above): the review's `R1` mark entered the
  // unit's migrated Log (verdict PASS, cycle 1, gate exit 0 — the unit's own
  // `## Log` R1 line records it), taking `reviewMarks` to 201 at this head.
  // `findings` 1194, `legacyLedgers` 56, `foldAnnotated` 229 and the units
  // lower bound hold (re-measured). The exact-equal shape stays; the corpus
  // grew by the genuinely recorded mark, never a relaxation.
  // The 2026-12-03 unit-794 review re-pin (its post-PR `/review-change` cycle 1,
  // same maintenance as the re-pins above): the review persisted one genuinely
  // recorded `F1` row (`docs/features/794-runner-mapping-discovery/SPEC.md`, the
  // perf-init finding on the derived enumeration's module-init import) and its
  // `R1` mark entered the unit's migrated Log, taking `findings` to 1195 and
  // `reviewMarks` to 202 at that head. `legacyLedgers` 56, `foldAnnotated` 229
  // and the units lower bound hold (re-measured). The exact-equal shape stays;
  // the corpus grew by the genuinely recorded row and mark, never a relaxation.
  // The 2026-12-03 unit-794 fold re-pin (relay leg 6, same maintenance as the
  // re-pins above): the fold closed the persisted `F1` row out of the unit's
  // `## Findings` table into its `## Log` `F1` fold line (a folded row leaves the
  // table and the `F` line carries the commit), so `findings` drops back to 1194
  // at that head. `reviewMarks` 202 (no review ran in the fold leg),
  // `legacyLedgers` 56, `foldAnnotated` 229 and the units lower bound hold
  // (re-measured). The exact-equal shape stays; nothing was relaxed to make the
  // suite pass.
  // The 2026-12-03 unit-746 review-pack persist re-pin (relay leg 8, the same
  // maintenance as the re-pins above): the close-out ladder's cycle-1 review
  // pack (R1 + V1–V6) persisted six fix-now rows (F1–F6) into the unit's
  // migrated `## Findings` carrier and the R1 mark into its Log, taking
  // `findings` to 1200 and `reviewMarks` to 202, digest re-measured at this
  // head. `legacyLedgers` 56, `foldAnnotated` 229 and the units lower bound
  // hold (re-measured with `bun scripts/findings-corpus.mjs`). The exact-equal
  // shape stays; the corpus grew by the genuinely recorded rows, never a
  // relaxation.
  // The 2026-12-03 unit-746 fold re-pin (relay leg 9, the same maintenance as
  // the re-pins above): the close-out fold closed the persist's cycle-1 rows
  // (F1–F6) — the six `## Findings` rows left the table for `## Log` F lines
  // (the `findings-table@1` fold answer: the table is the OPEN-rows carrier, so
  // the closed rows return `findings` to its pre-persist count 1194, the
  // structure the 757 fold round recorded in the opposite direction) — while
  // the post-correction review's `R2` mark entered the unit's Log, taking
  // `reviewMarks` to 203 at this head. `legacyLedgers` 56, `foldAnnotated` 229
  // and the units lower bound hold (re-measured with `bun
  // scripts/findings-corpus.mjs` at this head). The exact-equal shape stays;
  // the corpus moves both ways with the genuinely recorded rows and mark,
  // never a relaxation.
  // The 2026-12-03 unit-747 verification re-pin (its gate leg 5, same
  // maintenance as the re-pins above): the unit's persisted `F1` and `F2` rows
  // (`docs/features/747-model-provenance-unit-doc/SPEC.md`, the Findings
  // table — F1 the embeddings-env gate recipe, F2 the changeset's missing
  // pi-package declaration, both resolved in-unit per their route cells)
  // landed in the corpus, taking `findings` to 1196 at that head.
  // `reviewMarks` 201, `legacyLedgers` 56, `foldAnnotated` 229 and the units
  // lower bound hold (re-measured). The exact-equal shape stays; the corpus
  // grew by the genuinely recorded rows, never a relaxation.
  // The 2026-12-03 unit-747 post-gate re-pin (the same leg 5, after the gate's
  // restatement-sweep refusal): the unit's `F3` row (the STEPS.md claim
  // sentence naming no resolvable owner path, fixed by naming the published
  // markdown owner) landed in the corpus, taking `findings` to 1197 at that
  // head. `reviewMarks` 201, `legacyLedgers` 56, `foldAnnotated` 229 and the
  // units lower bound hold (re-measured). The exact-equal shape stays; the
  // corpus grew by the genuinely recorded row, never a relaxation.
  // The 2026-12-03 integration re-pin (relay leg 7): after `origin/main`
  // integrated into `feat/794-runner-mapping-discovery`, the merged tree
  // measures `findings` 1197, `reviewMarks` 202, `legacyLedgers` 56 and
  // `foldAnnotated` 229 with `bun scripts/findings-corpus.mjs` at this head.
  // The join is the two sides' union: unit 747's three persisted rows (1194 →
  // 1197) plus this unit's `R1` mark (201 → 202), while 794's own `F1` row
  // stays folded out of the table. The exact-equal shape stays; this is the
  // pin's designed maintenance with its provenance, never a relaxation.
  // The 2026-12-03 unit-794 cycle-2 review re-pin (its `/review-change` attempt
  // 2, same maintenance as the re-pins above): the review persisted two open
  // rows — `F2` (the changeset and PR body still describing the runtime resolve
  // and families-only fallback the `F1` fold deleted) and `F3` (obligations
  // O1–O5 still reading `planned` while their evidence rows exist) — and its
  // `R2` mark entered the unit's migrated Log, taking `findings` to 1199 and
  // `reviewMarks` to 203 at that head. `legacyLedgers` 56, `foldAnnotated` 229
  // and the units lower bound hold (re-measured with `bun
  // scripts/findings-corpus.mjs`). The exact-equal shape stays; the corpus grew
  // by the genuinely recorded rows and mark, never a relaxation.
  // The 2026-12-03 unit-794 fold re-pin (relay leg 9, same maintenance as the
  // re-pins above): the fold closes the two rows cycle 2 persisted — `F2` (the
  // changeset and PR body still describing the runtime resolve and families-only
  // fallback the `F1` fold deleted) and `F3` (obligations O1–O5 still reading
  // `planned` while their evidence rows exist) — out of the unit's `## Findings`
  // table and into its `## Log` fold lines, so `findings` drops 1199 → 1197 at
  // this head. `reviewMarks` 203 (no review ran in the fold leg), `legacyLedgers`
  // 56, `foldAnnotated` 229 and the units lower bound hold (re-measured with
  // `bun scripts/findings-corpus.mjs`). The exact-equal shape stays; nothing was
  // relaxed to make the suite pass.
  // The 2026-12-03 integration re-pin (`origin/main` merged into
  // `feat/746-materialization-gap-sensor`, the same maintenance as the re-pins
  // above): neither parent's reading is the merged tree's. This branch settles
  // 746's own cycle by folding its six rows, so its open rows return to the
  // pre-review count while its `R1`/`R2` marks stay; `main` carries unit 747's
  // three persisted rows (`F1`-`F3`, still open) and records its review as `V`
  // lines rather than a `review-mark@1`, so its mark count matches the merge
  // base. The join reads `findings` 1197 (1194 settled + 747's three open rows)
  // and `reviewMarks` 203 (the base's 201 plus this branch's `R1` and `R2`),
  // measured with `bun scripts/findings-corpus.mjs` at this head.
  // `legacyLedgers` 56, `foldAnnotated` 229 and the units lower bound hold. The
  // exact-equal shape stays; the corpus grew by the genuinely recorded rows,
  // never a relaxation.
  // The 2026-12-03 second integration re-pin (relay leg 9, same maintenance as
  // the re-pins above): `origin/main` moved to `853e32612` (the `feat(746)`
  // merge #795) after leg 7 integrated, so the branch integrated again before
  // spending its last review attempt. Both sides settle `findings` at 1197 —
  // 794's two cycle-2 rows are folded out and 746's six are folded out, while
  // unit 747's three open rows stand — so the join admits no open row.
  // `reviewMarks` measures 205: the 201 base plus both units' recorded marks
  // (794's `R1`/`R2` and 746's `R1`/`R2`), the union neither parent's own 203
  // can show. `legacyLedgers` 56 and `foldAnnotated` 229 hold (re-measured
  // with `bun scripts/findings-corpus.mjs` at this head).
  // The 2026-12-03 unit-794 cycle-3 review re-pin (its `/review-change` attempt
  // 3, the last of the budget, same maintenance as the re-pins above): the
  // review passed with no material finding, so it persisted no row and
  // `findings` stays 1197; its `R3` mark entered the unit's migrated Log, taking
  // `reviewMarks` to 206. `legacyLedgers` 56, `foldAnnotated` 229 and the units
  // lower bound hold (re-measured with `bun scripts/findings-corpus.mjs`). The
  // exact-equal shape stays; the corpus grew by the genuinely recorded mark,
  // never a relaxation.
  // The 2026-12-03 unit-798 settle re-pin (pre-push gate of the unit's fold leg,
  // same maintenance as the re-pins above): leg 6's R1 coherence-review mark
  // appended its `R1` receipt, and its persisted `F1`/`F2` rows read as two
  // open findings before this leg folded them into the unit's `## Log`. So
  // `reviewMarks` measures 204 at this head while `findings` is back to 1197
  // (the two rows left the table for their `F` lines). `legacyLedgers` 56,
  // `foldAnnotated` 229 (a legacy ledger's `folded` cell, never a doc fold
  // line) and the units lower bound hold, re-measured with
  // `bun scripts/findings-corpus.mjs` at this head.
  // The 2026-12-04 unit-798 second-attempt re-pin (the review's own record, the
  // same maintenance as the re-pins above): the fresh-context review's attempt 2
  // approved the branch and its `R2` mark entered the unit's `## Log`, taking
  // `reviewMarks` to 205 at this head. `findings` holds at 1197 (both of attempt
  // 1's rows are folded out of the table), `legacyLedgers` 56 and
  // `foldAnnotated` 229 (a legacy ledger's `folded` cell, never a doc fold line)
  // hold, re-measured with `bun scripts/findings-corpus.mjs` at this head.
  // The 2026-12-04 delivery integration re-pin (relay leg 9, the same maintenance
  // as the re-pins above): the branch integrated `origin/main` `d5dae4607` (794's
  // #797 merge among its 45 commits) before its PR opened, so the merged tree is
  // neither parent's reading — `main` measures 206 (the 203 base plus 794's
  // `R1`–`R3`) and this branch 205 (the base plus 798's `R1`/`R2`), while the
  // join admits `reviewMarks` 208 and `findings` 1197 (both units' persisted rows
  // stay folded out and 747's three open rows stand), re-measured with
  // `bun scripts/findings-corpus.mjs` at this head. `legacyLedgers` 56,
  // `foldAnnotated` 229 and the units lower bound hold. The exact-equal shape
  // stays; the corpus grew by the genuinely recorded marks, never a relaxation.
  // The 2026-12-03 unit-798 attempt-3 re-pin (the close-out review's own record,
  // the same maintenance as the re-pins above): the fresh-context review at the
  // PR head approved the integrated result, persisted no row (`findings` holds
  // at 1197 — both of attempt 1's rows are folded out of the table and 747's
  // three open rows stand) and its `R3` mark entered the unit's `## Log`, taking
  // `reviewMarks` to 209 at this head. `legacyLedgers` 56, `foldAnnotated` 229
  // (a legacy ledger's `folded` cell, never a doc fold line) and the units lower
  // bound hold, re-measured with `bun scripts/findings-corpus.mjs` at this head.
  // The exact-equal shape stays; the corpus grew by the genuinely recorded mark,
  // never a relaxation.
  // The 2026-12-05 unit-816 re-pin (the review step's own record, the same
  // maintenance as the re-pins above): the unit's review pass wrote its `R1`
  // mark and `REVIEW-VERDICT` into `docs/features/816-doc-index-keyword-only/`
  // (commit 1c70dcb01), opening the unit folder — the units lower bound moves
  // to 172 and `reviewMarks` to 210 at this head, while `findings` (1197 —
  // none of this unit's rows land open in either carrier), `legacyLedgers` 56
  // and `foldAnnotated` 229 hold, re-measured with
  // `bun scripts/findings-corpus.mjs` at this head. The exact-equal shape
  // stays; the corpus grew by the genuinely recorded mark, never a relaxation.
  // The 2026-12-05 cycle-2 review re-pin (the review step's own record, the same
  // maintenance as the re-pins above): the cycle-2 pass appended its `R2` mark
  // and the `G2` gate-receipt line into
  // `docs/features/816-doc-index-keyword-only/SPEC.md` (commit after
  // 3de8b12b9), so `reviewMarks` moves to the re-measured 211 at this head
  // while `findings` (1197 — the pass wrote no open rows), `legacyLedgers` 56
  // and `foldAnnotated` 229 hold, re-measured with `bun scripts/findings-corpus.mjs`
  // at this head. The exact-equal shape stays; the corpus grew by the genuinely
  // recorded mark, never a relaxation.
  // The 2026-12-05 cycle-2 findings re-pin (the same maintenance as the re-pins
  // above): the cycle-2 review pass appended three open findings rows (F1–F3)
  // to `docs/features/816-doc-index-keyword-only/SPEC.md` — a gate-receipt
  // blocker (F1), a pre-execution-lineage blocker (F2) and a roadmap
  // traceability blocker (F3) — so `findings` moves to 1200 at this head
  // while `legacyLedgers` 56, `foldAnnotated` 229 and `reviewMarks` 211 hold,
  // re-measured with `bun scripts/findings-corpus.mjs` at this head. The
  // exact-equal shape stays; the corpus grew by the genuinely recorded rows,
  // never a relaxation.
  // The 2026-12-05 unit-808 integration re-pin (the same maintenance as the
  // re-pins above): this branch integrated `origin/main` `397a37a95` (the #816
  // merge among its 27 commits) before its PR could land, so the merged tree is
  // neither parent's reading — `main` measures 211 (816's `R1`/`R2`/`R3` plus its
  // `G` receipt marks) and this branch 212, its own coherence-review `R1` and
  // `REVIEW-VERDICT` entering `docs/features/808-machine-region-retirement/SPEC.md`.
  // `findings` 1200, `legacyLedgers` 56 and `foldAnnotated` 229 hold (808's review
  // wrote no open row), re-measured with `bun scripts/findings-corpus.mjs` at this
  // head. The exact-equal shape stays; the corpus grew by the genuinely recorded
  // mark, never a relaxation.
  // The 2026-12-05 leg-6 `/review-change` re-pin (the same maintenance as the
  // re-pins above): the cycle-1 review persisted four open rows (F1–F4) into
  // this unit's own `## Findings` table and one `R2` mark, so `findings` moved
  // 1200 → 1204 and `reviewMarks` 212 → 213.
  // The 2026-12-05 integration with `origin/main` (16 commits, unit 817's own
  // `R1` mark among them): the merged tree is neither parent's reading — 817's
  // review mark arrives from `main` while this branch's four rows and `R2` stay —
  // so the measured boundary is `findings` 1204, `reviewMarks` 214,
  // `legacyLedgers` 56 and `foldAnnotated` 229, re-measured with
  // `bun scripts/findings-corpus.mjs` on the merged tree (`units` 318). The
  // exact-equal shape stays; the corpus grew by the genuinely recorded rows and
  // marks, never a relaxation.
  // The 2026-12-05 cycle-1 fold closes those four rows: a migrated carrier's
  // close deletes the row and appends its `F` line, so `findings` returns to the
  // 1200 the fold never grew — `reviewMarks` 214 and `foldAnnotated` 229 hold,
  // re-measured at this head.
  assert.equal(corpus.findings.length, 1200, "every finding row in either carrier is in the corpus");
  assert.equal(corpus.legacyLedgers, 56);
  assert.equal(corpus.foldAnnotated, 229);
  // re-measured at this head. The cycle-2 delta review then appended its `R3`
  // mark, so `reviewMarks` moves 214 → 215.
  assert.equal(corpus.reviewMarks, 215);
  assert.ok(corpus.units.length >= 173);
  assert.deepEqual(corpus.unparsable, []);
  assert.ok(corpus.findings.every((row) => row.provenance.includes(":") && row.digest.length === 12));
});

test("harvest: provenance digest moves with the bytes and never with a re-derivation", () => {
  const a = digestOf("| F1 | x | code | high | fix-now | fold | yes |");
  const b = digestOf("| F1 | x | code | high | fix-now | fold | no |");
  assert.equal(a.length, 12);
  assert.notEqual(a, b);
  const rows = parseLegacyLedger(LEGACY, { file: "docs/fix/1-x/review-findings.md", unit: "fix-1-x" });
  assert.equal(rows.findings.length, 2);
  assert.equal(rows.findings[0].provenance.split(":")[1], "7");
  assert.equal(rows.findings[0].severity, "high");
  assert.equal(rows.findings[0].band, "material");
  assert.equal(rows.findings[1].band, "below-floor");
});

test("harvest: a prose table whose first column is also F<n> is never a finding", () => {
  const withReceipt = `${LEGACY}
## Fold receipt

| Row | Repaired in | What the fold had to get right |
|---|---|---|
| F1 | scripts/a.mjs | the level is restored whenever the turn touched the session |
`;
  const parsed = parseLegacyLedger(withReceipt, { file: "docs/fix/1-x/review-findings.md", unit: "fix-1-x" });
  assert.equal(parsed.findings.length, 2);
  assert.equal(parsed.reviewMarks, 1);
  assert.deepEqual(parsed.unparsable, []);
});

test("harvest: the migrated carrier reads its rows, its fold line and its marks", () => {
  const parsed = parseMigratedCarrier(MIGRATED, { file: "docs/features/2-y/SPEC.md", unit: "2-y" });
  assert.equal(parsed.findings.length, 1);
  assert.equal(parsed.findings[0].folded, true);
  assert.equal(parsed.findings[0].foldSha, "bbbbbbb");
  assert.equal(parsed.findings[0].severity, "WARNING");
  assert.equal(parsed.reviewMarks, 1);
  assert.equal(parsed.migratedRows, 1);
});

test("admission: a fold that repaired another path never admits the row", () => {
  const rows = parseLegacyLedger(LEGACY, { file: "docs/fix/1-x/review-findings.md", unit: "fix-1-x" }).findings;
  const admitted = admit(rows, {
    minRecurrence: 1,
    resolveFold: () => ({ sha: "aaaaaaa", paths: ["scripts/other.mjs"] }),
  });
  assert.equal(admitted[0].status, "annotated");
  assert.match(admitted[0].reason, /fold commit does not touch/);
});

test("admission: both gates pass only for a repaired, recurring row", () => {
  const second = `# review findings

Cycle 1 — reviewed head 3333333333333333333333333333333333333333 (PR #2, open).

| id | file:line | axis | severity | class | route | folded |
|---|---|---|---|---|---|---|
| F9 | scripts/a.mjs:10 | code | high | fix-now | fold into current unit · fold ccccccc | yes |
`;
  const rows = [
    ...parseLegacyLedger(LEGACY, { file: "docs/fix/1-x/review-findings.md", unit: "fix-1-x" }).findings,
    ...parseLegacyLedger(second, { file: "docs/fix/2-z/review-findings.md", unit: "fix-2-z" }).findings,
  ];
  const admitAll = admit(rows, {
    minRecurrence: 2,
    resolveFold: () => ({ sha: "x", paths: ["scripts/a.mjs"] }),
  });
  const admittedRows = admitAll.filter((row) => row.status === "admitted");
  assert.equal(admittedRows.length, 2, "the code axis recurs across two units and both folds repaired it");
  assert.ok(admitAll.some((row) => row.status === "annotated" && /recurrence/.test(row.reason)));
});

test("admission: a single occurrence is annotated data, never learning input", () => {
  const rows = parseLegacyLedger(LEGACY, { file: "docs/fix/1-x/review-findings.md", unit: "fix-1-x" }).findings;
  const out = admit(rows, { minRecurrence: 2, resolveFold: () => ({ sha: "a", paths: ["scripts/a.mjs"] }) });
  assert.ok(out.every((row) => row.status === "annotated"));
  assert.ok(out.every((row) => /recurrence/.test(row.reason)));
});

test("attribution: a known axis names exactly one phase and its proposal", () => {
  assert.equal(phaseOfAxis("code"), "gate");
  assert.equal(phaseOfAxis("spec-drift"), "design");
  assert.equal(phaseOfAxis("workflow"), "triage");
  assert.equal(phaseOfAxis("plan"), "plan");
  assert.equal(phaseOfAxis("mystery"), null);
  const classes = attribute(
    [
      { klass: "source", axis: "code", status: "admitted", unit: "1-a" },
      { klass: "source", axis: "code", status: "admitted", unit: "2-b" },
      { klass: "source", axis: "mystery", status: "admitted", unit: "1-a" },
      { klass: "source", axis: "mystery", status: "admitted", unit: "2-b" },
    ],
    { threshold: 2 },
  );
  const known = classes.find((row) => row.axis === "code");
  assert.equal(known.phase, "gate");
  assert.match(known.proposal, /GATE_INVENTORY/);
  const unknown = classes.find((row) => row.axis === "mystery");
  assert.equal(unknown.phase, "unmapped");
  assert.equal(unknown.proposal, null);
});

test("severity: every legacy token normalizes into the published bands", () => {
  for (const token of ["critical", "high", "major", "med", "medium", "low", "minor", "info"]) {
    assert.ok(SEVERITY_BANDS[severityBandOf(token)], `${token} has a band`);
  }
  assert.equal(severityBandOf("SUGGESTION"), "below-floor");
  assert.equal(severityBandOf("BLOCKER"), "blocker");
});

test("arw: the ratio excludes documentation surfaces and stays unbanded under three units", () => {
  assert.deepEqual(ARW_OWNER_BASELINE, { historical: 0.28, last30Days: 0.18 });
  assert.equal(arwBand(2), "insufficient-corpus");
  assert.equal(arwBand(3), "measured");
  const corpus = buildCorpus(ROOT, { resolveFold: () => null });
  assert.ok(corpus.arw.every((row) => row.surfaces.every((p) => !p.startsWith("docs/"))));
});

test("required failure state: an empty corpus is a defect, not a vacuous pass", () => {
  const empty = tempTree();
  write(path.join(empty, "docs", "fix", "1-x", "SPEC.md"), "# 1 — x\n");
  const result = run(["--repo", empty]);
  assert.equal(result.status, 1);
  assert.match(result.stderr, /findings-corpus: empty corpus/);
});

test("required failure state: a ledger whose rows all fail to parse is refused, naming the file", () => {
  const broken = tempTree();
  write(
    path.join(broken, "docs", "fix", "1-x", "review-findings.md"),
    "| id | file:line | axis | severity | class | route | folded |\n|---|---|---|---|---|---|---|\n| F1 | x | y |\n",
  );
  const result = run(["--repo", broken]);
  assert.equal(result.status, 1);
  assert.match(result.stderr, /unparsable/);
});

test("read-only: a run leaves the tree byte-identical", () => {
  const tree = tempTree();
  write(
    path.join(tree, "docs", "fix", "1-x", "review-findings.md"),
    LEGACY,
  );
  const before = fs.readdirSync(tree, { recursive: true }).sort();
  const result = run(["--repo", tree]);
  const after = fs.readdirSync(tree, { recursive: true }).sort();
  assert.deepEqual(after, before);
  assert.equal(result.status, 0);
  assert.equal(field(result.stdout, "findings"), "2");
});

test("usage: an unknown flag is exit 2, never a silent run", () => {
  const result = run(["--nope"]);
  assert.equal(result.status, 2);
  assert.match(result.stderr, /usage/);
});

test("issue #702 S4: a doc table in the ledger grammar is reported, and its rows still read", () => {
  // The live tree carries one such unit (`docs/fix/353-residue-shadow-copies`):
  // a `## Findings` table whose header is the side ledger's. Reading it by
  // position would turn its `class` into `impact` and its `folded` into `route`;
  // the carrier defect is what makes the drift loud without dropping history.
  const doc = `# 2-y\n\n## Findings\n\n| id | file:line | axis | severity | class | route | folded |\n|---|---|---|---|---|---|---|\n| F1 | a.mjs:3 | code | high | fix-now | fold | no |\n| F2 | a.mjs:9 | code | high | fix-now | fold | yes |\n\n## Log\n`;
  const parsed = parseMigratedCarrier(doc, { file: "docs/features/2-y/SPEC.md", unit: "2-y" });
  assert.deepEqual(parsed.defects.map((defect) => defect.code), ["wrong-carrier-grammar"]);
  assert.equal(parsed.defects[0].grammar, "findings-ledger@1");
  assert.equal(parsed.findings.length, 2, "every row is still in the corpus — a defect never deletes history");
});

test("issue #702 S4: a superseded doc table is reported as superseded, and the live tree's counts hold", () => {
  const doc = `# 3-z\n\n## Findings\n\n| id | S# / file:line | axis | severity | class | route |\n|---|---|---|---|---|---|\n| F1 | a.mjs:3 | code | WARNING | source | fold |\n\n## Log\n`;
  const parsed = parseMigratedCarrier(doc, { file: "docs/features/3-z/SPEC.md", unit: "3-z" });
  assert.deepEqual(parsed.defects.map((defect) => defect.code), ["superseded-grammar"]);
  assert.equal(parsed.findings.length, 1);
});
