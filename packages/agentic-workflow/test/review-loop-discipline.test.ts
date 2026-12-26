#!/usr/bin/env node
// test-obligation: protects=skills/execute-phase/references/FOLDING.md,skills/fold-findings/SKILL.md obligations=convention,contract

// Fix #159 — the review→fold loop must terminate. Pins the four loop killers
// to their owning skill text:
//   1. materiality survives classification and the decision (SUGGESTION = report-only)
//   2. workspace state is a precondition, not a persisted finding
//   3. folded rows are re-verified, not re-reported
//   4. the review→fold loop is bounded at two review→fold cycles per unit
// plus the plan-time prevention rules and the planning-review resolution map.

import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { REPAIR_ROUTES } from "../src/repair-receipt/index.ts";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..", "..");
const read = (relative: string): string => fs.readFileSync(path.join(root, relative), "utf8");
// P8b: safeRead returns null for deleted skills so the test doesn't crash.
const safeRead = (relative: string): string | null => {
  const p = path.join(root, relative);
  try { return fs.readFileSync(p, "utf8"); } catch { return null; }
};

const classify = read("skills/review-implementation/references/CLASSIFY.md");
const reviewProcess = read("skills/review-change/references/REVIEW_PROCESS.md");
const persist = read("skills/review-change/references/PERSIST_AND_DECIDE.md");
const outputGuardrails = read("skills/review-change/references/OUTPUT_AND_GUARDRAILS.md");
const verification = read("skills/verification-contract/SKILL.md");
// P8b: evidence-grounding deleted — grounding is null, assertions below are skipped.
const grounding = safeRead("skills/evidence-grounding/SKILL.md");
const logSession = read("skills/log-session/SKILL.md");
// P8b: review-spec / review-plan deleted — specOutput / planOutput are null.
const specOutput = safeRead("skills/review-spec/references/OUTPUT.md");
const planOutput = safeRead("skills/review-plan/references/OUTPUT.md");

// ── 1. Materiality survives classification and the decision ────────────────

assert.match(classify, /A `SUGGESTION` finding[^.]*is \*\*never persisted and never\s+blocks\*\*/s);
assert.match(classify, /carried\s+as a report note/);
assert.match(classify, /classify it at `WARNING` minimum/);
assert.match(classify, /deflating a real defect to unblock a review is itself a review defect/);

// The severity vocabulary is consistent end-to-end: the finder and receipt scales
// map onto the ladder, and only BLOCKER/CRITICAL/WARNING rows persist.
assert.match(persist, /finding of severity `BLOCKER`,\s+`CRITICAL` or `WARNING`/);
// #361: the conversion table maps every older scale onto the ladder, and BLOCKER is
// never a conversion target.
assert.match(classify, /\| Producer scale \| → BLOCKER \| → CRITICAL \| → WARNING \| → SUGGESTION \|/);
assert.match(classify, /`minor` \| — \| — \| — \| ✓ \|/);
assert.match(classify, /`BLOCKER` is never a\s+conversion target/);
assert.match(persist, /never persisted to the fold ledger/);
assert.match(outputGuardrails, /a `SUGGESTION`, and any `report-only` row, is a note that never blocks/);
assert.match(persist, /Notes \(SUGGESTION · report-only/);

// ── 2. Workspace state is a precondition, not a persisted finding ──────────

assert.match(reviewProcess, /precondition, not a finding/);
assert.match(reviewProcess, /REVIEW BLOCKED — workspace state/);
assert.match(reviewProcess, /is withheld, not filed/);
assert.match(reviewProcess, /never a `workflow` finding/);

// The review never dirties the tree it will next be judged against.
assert.match(persist, /Commit the ledger append/);
assert.match(persist, /docs\(<unit>\): persist review findings/);
assert.match(persist, /On\s+`REVIEW-PASS` with an open PR the SHA-bound receipt is the durable record/);

// ── 3. Folded rows are re-verified, not re-reported ─────────────────────────

assert.match(reviewProcess, /Read the unit's fold ledger \(`review-findings\.md`\)/);
assert.match(reviewProcess, /state the cycle number/);
assert.match(reviewProcess, /every `folded: yes` row\s+is re-verified at its cited location/);
assert.match(reviewProcess, /regression of <id>/);
assert.match(reviewProcess, /CONVERGENCE-ANOMALY/);

// ── 4. The loop is bounded ──────────────────────────────────────────────────

assert.match(reviewProcess, /LOOP CAP REACHED/);
assert.match(reviewProcess, /at most \*\*two\*\*\s+review→fold cycles/);
assert.match(reviewProcess, /third cycle never\s+starts/);
assert.match(reviewProcess, /triage-issue --prioritize-now/);

// ── 5. Materiality bar in every finder of the internal review pack ──────────

for (const finder of [
  "review-code",
  "review-security",
  "review-verify",
  "review-design",
  "review-a11y",
  "review-brand",
  "review-perf",
  "review-seo",
]) {
  const text = read(`skills/${finder}/SKILL.md`);
  assert.match(text, /## Materiality bar/, `${finder}: materiality bar section`);
  assert.match(text, /cite the rule it violates/, `${finder}: cite-the-rule bar`);
  assert.match(text, /never pad the table/, `${finder}: no padding`);
}

// ── 6. Plan-time prevention ─────────────────────────────────────────────────

// Validators cannot gate on surfaces other workflow actors mutate (the AC9 /
// docs/LOGS.md failure that re-opened a finished unit's review).
assert.match(verification, /must never gate on a surface other workflow\s+actors mutate/);
assert.match(verification, /session log/);

// P8b: evidence-grounding deleted; skip authoring claims assertions.
if (grounding) {
  assert.match(grounding, /A forward-looking claim stated as present fact/);
  assert.match(grounding, /bind its verification\s+to the step that owns it/);
}

// Session logs state forge-verified status words only.
assert.match(logSession, /Status words .*are forge-verified/s);

// P8b: review-spec / review-plan deleted; skip planning-review resolution map.
if (specOutput && planOutput) {
  for (const [name, text] of [["review-spec", specOutput], ["review-plan", planOutput]]) {
    assert.match(text, /`fold-findings` never repairs a planning artifact/, `${name}: fold boundary`);
    assert.match(text, /class `product` → `design-feature`/, `${name}: product route`);
    assert.match(text, /class `plan` → `plan-feature`/, `${name}: plan route`);
  }
  const foldRoute = /class `source` \|\s*`environment` \|\s*`runtime` → the\s+executor's fold path/;
  assert.match(planOutput, foldRoute);
  assert.match(specOutput, foldRoute);
}

// ── 8. Findings are verified before persistence (fix #161) ──────────────────

// O4: the verification gate runs between the finders and synthesis, isolated,
// against the reviewed head — and only confirmed candidates reach the ledger.
assert.match(reviewProcess, /Verify, then synthesize/);
assert.match(reviewProcess, /verified in an isolated context against the reviewed\s+head's bytes/);
assert.match(persist, /comes from a \*\*confirmed\*\* candidate only/);
assert.match(persist, /finding-mark@1/);

// O21: the recheck method follows the finding's axis.
assert.match(reviewProcess, /failing reproducer/);
assert.match(reviewProcess, /red test written first/);
assert.match(reviewProcess, /unchanged code/);
assert.match(reviewProcess, /reproducible command output/);
assert.match(reviewProcess, /direct read/);
assert.match(reviewProcess, /named user\s+path/);

// O5: the per-finding verified mark — shape, writer, routes, exclusions.
const ledgers = read("skills/pre-execution-review/references/LEDGERS.md");
assert.match(ledgers, /finding-mark@1/);
assert.match(ledgers, /VF-<n>/);
assert.match(ledgers, /confirmed \| refuted/);
assert.match(ledgers, /counter-evidence/);
assert.match(ledgers, /never becomes a row/);
assert.match(ledgers, /single writer of every finding mark is `review-change`/);

// O6: one writer on the ownership map + the normative-surfaces row.
assert.match(ledgers, /review-change:finding-mark/);
const claudeGuide = read("AGENTS.md");
assert.match(claudeGuide, /block:finding-mark@1/);

// O7: the annotator never parses VF- rows as findings — proven against the
// seeded fixture by running the annotator itself, not asserted from prose.
const fixtureAbs = path.join(root, "scripts/fixtures/finding-mark-ledger.md");
const RUNNER_BIN = path.join(root, "packages", "agentic-workflow", "bin", "agentic-workflow.ts");
const entries: Array<{ id: string; status: string }> = JSON.parse(
  execFileSync("node", [RUNNER_BIN, "ledger-provenance", fixtureAbs, "--json"], { encoding: "utf8" }),
);
assert.ok(
  entries.some((e) => e.id === "F901" && e.status === "open") &&
  entries.some((e) => e.id === "F902" && e.status === "open"),
  "the fixture's F rows must parse as findings",
);
assert.ok(
  !entries.some((e) => String(e.id).startsWith("VF-")),
  "a finding-mark@1 (VF-) row was parsed as a finding",
);
try {
  const checkOut = execFileSync("node", [RUNNER_BIN, "ledger-provenance", fixtureAbs, "--check"], { encoding: "utf8" });
  assert.match(checkOut, /CHECK PASS/);
} catch (error) {
  const e = error as { stdout?: string; message?: string };
  throw new Error(`ledger-provenance --check failed on the seeded fixture: ${e.stdout ?? e.message}`);
}

// ── 9. Tests are immutable once written (fix #161, O22–O23) ────────────────

// O22: the executor fixes code until green, never the test; the sole
// legitimate amendment is a proven mis-encoding of external semantics, cited
// from authoritative documentation, surfaced as a finding + SPEC amendment.
assert.match(verification, /immutable/);
assert.match(verification, /fixes code until green/);
assert.match(verification, /never the test/);
assert.match(verification, /proven mis-encoding of external semantic/);
assert.match(verification, /authoritative documentation/);
assert.match(verification, /finding .* SPEC amendment/);
assert.match(verification, /research-before-encode/);
assert.match(verification, /before a test encodes them/);
assert.match(verification, /adding stronger tests stays allowed/);
assert.match(verification, /editing expectations never/);

// O23: the fold-side mirror — the fold never edits an existing test's
// expectation to match behaviour; setup repairs keep assertions at least as
// strong and never touch expectations.
const foldPolicy = read("skills/fold-findings/references/FOLD_POLICY.md");
const folding = read("skills/execute-phase/references/FOLDING.md");
assert.match(foldPolicy, /edit an existing test's expectation/i);
assert.match(foldPolicy, /setup repair/);
assert.match(foldPolicy, /at least as strong/);
assert.match(foldPolicy, /never touch expectations/);
assert.match(folding, /edit an existing test's expectation/i);

// ── 10. REPAIR-RECEIPT contract (issue #170 / major, P1) ───────────────────

const foldSkill = read("skills/fold-findings/SKILL.md");
const foldProcess = read("skills/fold-findings/references/FOLD_PROCESS.md");
const reviewChangeSkill = read("skills/review-change/SKILL.md");
const envelopeCore = read("skills/workflow-status/references/ENVELOPE_CORE.md");
const sensorCore = read("skills/workflow-status/references/SENSOR_CORE.md");

// 10a. The fixed REPAIR-RECEIPT block is printed as the ABSOLUTE-last output —
// its header and every one of its five fields (repaired ids + finding-mark@1
// refs, refuted/open, gate exit codes at head, batch class, fold-diff shortstat)
// appear verbatim in the skill's report contract.
assert.match(foldSkill, /## REPAIR-RECEIPT/);
assert.match(foldSkill, /- Repaired: <F-ids with \(VF-<n>\) refs, joined ` \+ `, or `none`>/);
assert.match(foldSkill, /- Refuted\/open: <F-ids joined ` \+ `, or `none`>/);
assert.match(foldSkill, /- Gate: <command> .*exit <n> at head <40-hex sha>/);
assert.match(foldSkill, /- Batch class: <all-repair-in-place \| frozen \(replan present\) \| frozen \(product owner present\) \| frozen \(path guard fail\) \| none>/);
assert.match(foldSkill, /- Fold diff: <shortstat from a real `git diff` run>/);
assert.match(foldSkill, /- Branch: <RE-REVIEW-REQUIRED \(delta\) \| RE-REVIEW-OPTIONAL \| RE-REVIEW-SKIPPED \| REPLAN-ROUTE \| PRODUCT-ROUTE \| PATH-PROTECTION-ROUTE>/);

// 10b. The receipt is immutable once printed and emitted after the tally as
// the ABSOLUTE-last output together with the branching block.
assert.match(foldSkill, /immutable once printed/);
assert.match(foldSkill, /ABSOLUTE[- ]last output/);

// 10c. Empty-batch and failed-gate branches — a nothing-folded turn prints the
// receipt with `none` class / observed gate exit codes, never a silent gap.
assert.match(foldProcess, /empty queue|nothing folded|no targets taken/);
assert.match(foldProcess, /batch class `none`/);
assert.match(foldSkill, /green or red/);
assert.match(foldSkill, /failed gate never silences the receipt/);

// 10d. Impact-rule batch classification — the class derives from the frozen
// rows only, referencing only the closed CLASSIFY set, never reclassifying.
assert.match(foldProcess, /batch class/);
assert.match(foldSkill, /all-repair-in-place/);
assert.match(foldSkill, /frozen \(replan present\)/);
assert.match(foldSkill, /reclassif/);

// 10e. Freeze-batch: a replan-class member folds nothing (no flips, no
// commits), and the receipt records the REPLAN-ROUTE with retained ids.
assert.match(foldSkill, /replan-in-unit/);
assert.match(foldSkill, /decision-required/);
assert.match(foldProcess, /no `folded: yes` flips/);
assert.match(foldProcess, /REPLAN-ROUTE/);

// 10e-bis/#318 S4. The closure field is part of the receipt — the contract the
// SKILL's turn-contract box 11 demands has to exist in the printed block too,
// or the box asks for output the reference never emits.
assert.match(foldProcess, /- Closure: <complete \| open\(n\)>/);
assert.match(foldProcess, /## REPAIR-RECEIPT[\s\S]*?- Closure: [\s\S]*?- Branch: /,
  "Closure sits inside the printed block, before the branch line");
assert.match(foldSkill, /closure: complete \| open\(n\)/i);

// 10f/#293 AC2. Freeze-batch recognizes a product-owned row: a fix-now row
// whose Route cell begins `product owner` states its class in the table
// explicitly and freezes the batch (the loop repairs source, never authority —
// POLICY §4), and the receipt's batch-class vocabulary carries it.
assert.match(foldProcess, /frozen \(product owner present\)/);
assert.match(foldProcess, /PRODUCT-ROUTE/);
assert.match(foldProcess, /product owner[\s\S]{0,400}freeze-batch/);
assert.match(foldSkill, /frozen \(product owner present\)/);

// 10f-bis/#880. The fold composes the Tier 1 path-protection checkpoint. The
// frozen failure: unit 859's leg 9 repaired a `**/*.test.*` file after the
// plan's `freeze-after` and no step of the fold's list ran the guard, so the
// batch left no record and the defect surfaced only when somebody ran the gate
// by hand. The contract now names it as its own step, the receipt quotes the
// verdict, and the fail outside the degraded rows freezes the batch under its
// own class and route.
assert.match(foldSkill, /^- Path guard: .*PATH-GUARD .*$/m, "the receipt quotes the gate's verdict line");
assert.match(
  foldSkill,
  /- Path guard: [\s\S]{0,120}?at <P<n>> · freeze-after <P<m>\|none\|n\/a>/,
  "the field carries the phase label and the freeze boundary the verdict was read at",
);
assert.match(foldSkill, /\*\*Freeze-batch \(path guard fail\)\.\*\*/);
assert.match(
  foldSkill,
  /Freeze-batch \(path guard fail\)[\s\S]{0,900}?`justification` rows[\s\S]{0,200}?never writing one itself/,
  "the fold writes justification rows and asks for the approval one",
);
assert.match(foldSkill, /malformed-declaration`? is the one degraded verdict|`malformed-declaration` is the one degraded/);
assert.match(foldProcess, /frozen \(path guard fail\)/);
assert.match(foldProcess, /PATH-PROTECTION-ROUTE/);
assert.match(foldProcess, /PATH-GUARD fail`[\s\S]{0,600}?approval` row/, "the freeze row names the human consumer");

// 10f-ter/#880. The route vocabulary is the receipt's own closed set: every
// value the crate publishes is a branch the closing-block table can select, and
// the table selects nothing the crate does not publish. Without this pin, adding
// a route to the emitter and forgetting the fold's table (or the reverse) leaves
// the suite green.
{
  const section = foldSkill.slice(foldSkill.indexOf("## Closing-block decision branch"));
  const branches = new Set();
  for (const line of section.split("\n")) {
    if (!line.startsWith("|")) continue;
    const cell = line.split("|")[2]?.trim() ?? "";
    const named = /^`([A-Z][A-Z-]+)(?: \(delta\))?`$/u.exec(cell);
    if (named) branches.add(named[1]);
  }
  assert.deepEqual(
    [...branches].sort(),
    [...REPAIR_ROUTES].sort(),
    "the closing-block table selects exactly the receipt's published routes",
  );
  assert.match(foldSkill, /exactly one of six outcomes/, "the stated outcome count follows the table");
  const emitted = foldProcess.match(
    /a freeze-batch selects `([^`]+)` for a `frozen \(replan present\)` batch[\s\S]{0,300}?and\s+`([^`]+)`\s+for a `frozen \(path guard fail\)` batch/,
  );
  assert.ok(emitted, "FOLD_PROCESS states the emitted branch for every freeze class");
  assert.equal(emitted[1], "REPLAN-ROUTE");
  assert.equal(emitted[2], "PATH-PROTECTION-ROUTE");
}

// 10f-quart/#880 EXTERNAL VERIFY (2026-12-08) A4/A5. The correction batch keeps
// two qualifiers the checkpoint rewrite had dropped: the all-repair-in-place
// cell still requires a fully-foldable queue beside the checkpoint's verdict
// (base's own condition), and the fold's record instruction names its append
// target. Issue #896 then removed the limitation that instruction used to
// explain itself with: the record reader takes every
// `path-protection-records@1` block in decisions.md, so the append target is the
// unit's one ledger rather than the one block a reader happened to open.
assert.match(
  foldProcess,
  /\| all taken rows foldable, none replan-class, and the checkpoint answered `pass` or `fail — malformed-declaration` \(degraded\) \|/,
  "the all-repair-in-place cell keeps the foldable qualifier beside the checkpoint verdict",
);
assert.match(
  foldProcess,
  /appended to the unit's \*\*existing\*\*\s+`path-protection-records@1`\s+block/,
  "the fold appends to the block the guard reads",
);
assert.match(
  foldProcess,
  /creating that block \(header row\s+included\) only when the unit has none/,
  "a unit with no records block gets the first one",
);

// #896. The reader now unions every `path-protection-records@1` block, so the
// step-5 instruction keeps its append target but loses the limitation it used
// to explain itself with: a row in a second block answers the checkpoint.
assert.match(
  foldProcess,
  /unions every\s+`path-protection-records@1`\s+block/,
  "the fold names the parser's all-block reader beside its append target",
);
assert.doesNotMatch(
  foldProcess,
  /the guard reads the first\s+block/,
  "the fold no longer explains the append target with the removed first-block read",
);

// 10g/#293 A4. triage-issue can conclude a product-owned finding: the verdict
// vocabulary carries `product-repair` and routes it through the router's
// `route: product` line, never into the fold cycle.
const reviewFindingProcess = read("skills/triage-issue/references/REVIEW_FINDING_PROCESS.md");
assert.match(reviewFindingProcess, /VERDICT: fix-now \| replan-in-unit \| decision-required \| product-repair \| disputed/);
assert.match(reviewFindingProcess, /product-repair[\s\S]{0,600}route: product/);
assert.match(foldProcess, /retained/);

// 10k/#293 F15. The freeze-batch predicate's vocabulary is tied to the shipped
// regex: the three accepted spellings route `product`, the other three don't.
// The pin tests both sides of the cell head anchor (matches → freeze, mentions → fold).
const PRODUCT_ROUTE_SOURCE = read("packages/agentic-workflow/src/runner/unit-route.ts");
// The line in the file is literally: const PRODUCT_ROUTE = /^(?:product[- ]owner|product[- ]owned|owned by product)\b/i;
// In the file, \b is two chars: backslash-b. In a string regex, match a literal backslash with \\.
assert.match(PRODUCT_ROUTE_SOURCE, /const PRODUCT_ROUTE = \/\^\(\?:product\[- \]owner\|product\[- \]owned\|owned by product\)\\b\/i;/);
// The three spellings the fold doc lists must all route `product` in the classifier.
assert.match(foldProcess, /product owner[\s\S]{0,400}product-owned[\s\S]{0,400}owned by product/);
// The three over-match cells must NOT route `product` — they are the reason the
// head anchor exists (F9). The unit-route test pins these, so this pin only
// asserts the freeze-batch table uses the same predicate.
assert.match(foldProcess, /head-anchored/);

// 10e2/#293 F25. The emitted-branch mapping is pinned, not just the table row:
// the paragraph that decides which branch a freeze-batch selects must pair
// `frozen (replan present)` with `REPLAN-ROUTE` and `frozen (product owner
// present)` with `PRODUCT-ROUTE`. Without this pin, rewriting the sentence so
// every freeze-batch selects `REPLAN-ROUTE` leaves the suite green (F25).
{
  const emittedBranch = foldProcess.match(
    /a freeze-batch selects `([^`]+)` for a `frozen \(replan present\)` batch[\s\S]{0,200}?and `([^`]+)` for a `frozen \(product owner present\)` batch/,
  );
  assert.ok(emittedBranch, "FOLD_PROCESS.md must state the emitted branch for each freeze-batch class");
  assert.equal(emittedBranch[1], "REPLAN-ROUTE", "a frozen (replan present) batch must select REPLAN-ROUTE");
  assert.equal(emittedBranch[2], "PRODUCT-ROUTE", "a frozen (product owner present) batch must select PRODUCT-ROUTE");
}

// 10f. Four-branch closing block + the literal no-decision→re-review default.
assert.match(foldSkill, /RE-REVIEW-REQUIRED \(delta\)/);
assert.match(foldSkill, /RE-REVIEW-OPTIONAL/);
assert.match(foldSkill, /RE-REVIEW-SKIPPED/);
assert.match(foldSkill, /no-decision/);
assert.match(foldSkill, /re-review default/);

// 10g. Branch-selection decision inputs (repair P30-2): the docs-only file-set
// test (E-D3), the frozen-severity-`BLOCKER` override, and the SKIPPED-requires-
// prior-consumer-decision rule (E-D2).
assert.match(foldSkill, /every fold-diff/);
assert.match(foldSkill, /Markdown\/documentation file/);
assert.match(foldSkill, /frozen severity/);
assert.match(foldSkill, /`BLOCKER`/);
assert.match(foldSkill, /RE-REVIEW-REQUIRED \(delta\)/);
assert.match(foldSkill, /prior consumer decision/);
assert.match(foldSkill, /RE-REVIEW-OPTIONAL/);
assert.match(foldSkill, /never.*RE-REVIEW-SKIPPED/);

// 10h. The receipt contract is pinned verbatim in FOLD_PROCESS.md too (the
// classification + freeze edge is stated there, not only in the SKILL).
assert.match(foldProcess, /REPAIR-RECEIPT/);
assert.match(foldProcess, /all-repair-in-place/);
assert.match(foldProcess, /none/);

// 10i. Reproducer handoff — FOLD_POLICY consumes the finding-mark@1 `recheck`
// cell, never re-derives, and yields BLOCKED with the missing input when not
// materializable.
assert.match(foldPolicy, /recheck/);
assert.match(foldPolicy, /never .*re-derive|never invents/);
assert.match(foldPolicy, /BLOCKED/);
assert.match(foldPolicy, /missing input/);
assert.match(foldPolicy, /materializ/);

// 10j. Version — the unified train (D-40-14) retired the per-skill semver
// ledger: `scripts/release.ts apply` stamps every `skills/<name>/SKILL.md`
// frontmatter with the ecosystem version at cut time, so a literal per-skill
// pin here would go stale on every release (it did: the retired ledger's last
// value, 1.11.0, outlived the mechanism). The pin is the invariant the
// decision established, which is strictly stronger than one literal: every
// skill carries the train version — the same number as the shipped npm
// packages — so fold-findings can drift from neither its siblings nor the
// package. Re-pointed to the invariant, never weakened.
const trainVersion = JSON.parse(read("packages/pi-agentic-workflow/package.json")).version;
const declaredVersions = fs
  .readdirSync(path.join(root, "skills"), { withFileTypes: true })
  .filter((entry) => entry.isDirectory())
  .map((entry) => ({
    name: entry.name,
    version: (read(`skills/${entry.name}/SKILL.md`).match(/^version:\s*(\S+)$/m) || [])[1],
  }));
assert.ok(declaredVersions.length > 0, "no skill frontmatter versions found");
for (const { name, version } of declaredVersions) {
  assert.equal(version, trainVersion, `${name} carries the train version (D-40-14)`);
}
assert.match(foldSkill, /^version: \S+$/m);
assert.match(foldSkill, new RegExp(`^version: ${trainVersion.replace(/\./g, "\\.")}$`, "m"));

// 10k. The existing bounded-loop fold pins survive verbatim.
assert.match(foldProcess, /one `FOLDED <same-sha>` line per/);
assert.match(foldProcess, /never edit classification or create an/);

// ── 11. Delta-mode default post-fold re-review (issue #170, P2) ─────────────

// 11a. Delta mode is the default when the preceding fold receipt's branch is
// RE-REVIEW-REQUIRED (delta) (or OPTIONAL acted on with the re-review
// decision).
assert.match(reviewProcess, /delta mode/);
assert.match(reviewProcess, /RE-REVIEW-REQUIRED \(delta\)/);
assert.match(reviewProcess, /re-verify every `folded: yes` row at the `file:line` cited/i);
assert.match(reviewProcess, /review the fold diff|fold diff only/);

// 11b. The gate-green + exact step-2 acceptance-artifact blob precondition (the
// existing step-2 structural precondition is unchanged and still mandatory; the
// manifest is the unit-doc acceptance source post-feature 61, unit 36 F42).
assert.match(reviewProcess, /gate green at the reviewed head/);
assert.match(reviewProcess, /acceptance-manifest \(step-2 artifact\) blob/);
assert.match(reviewProcess, /exact match/);

// 11c. Escalation triggers with the state-the-trigger-and-numbers requirement:
// width (file outside cited-file union, or changed line >50 lines from every
// cited line in its file) and size (>200 changed lines or >15 files).
assert.match(reviewProcess, /escalat/);
assert.match(reviewProcess, /outside the union of the batch's cited files/);
assert.match(reviewProcess, /50 lines/);
assert.match(reviewProcess, /200/);
assert.match(reviewProcess, /> \*\*15\*\*|> 15/);
assert.match(reviewProcess, /which trigger fired|state .*trigger|trigger.*numbers/);

// 11d. Cycle-≥2 genuinely-new dedupe extension: a same-`file:line`+axis
// re-report inside the delta scope is admitted only as `regression of <id>` or
// `DISPUTED`; the two-cycle cap counts deltas from the unchanged source
// (review-mark@1 marks + forge receipts); the third-cycle-user-only line
// survives verbatim.
assert.match(reviewProcess, /regression of <id>/);
assert.match(reviewProcess, /DISPUTED/);
assert.match(reviewProcess, /LOOP CAP REACHED/);
assert.match(reviewProcess, /two.*review→fold cycles/);
assert.match(reviewProcess, /third cycle never\s+starts/);
assert.match(reviewProcess, /REVIEW-RAN/);

// ── 12. Recheck-cell consumption in the durable finding mark (issue #170, P3) ─

// The durable finding mark's `recheck` cell is consumed by fold-findings
// (materialize, never re-derive); the row shape, `VF-` exclusions, and the
// `review-change` single-writer rule stay untouched. The consumption sentence
// names fold-findings as the recheck cell's consumer.
assert.match(ledgers, /fold-findings/);
assert.match(ledgers, /recheck/);
assert.match(ledgers, /`fold-findings` .*reads.*`recheck` cell/);
assert.match(ledgers, /materializ/);
assert.match(ledgers, /never .*re-derive|never re-derives/);
assert.match(ledgers, /single writer of every finding mark is `review-change`/);
assert.match(ledgers, /VF-/);

// ── 13. Planning-side loop carriers (feature 31, D-31-6/E-D31-14) ────────────
//
// The planning-side loop rules are code, not prose: this block reads the
// carriers directly, so a regression of any rule fails here even when the
// superseded sentences are gone. The existing code-side assertions above stay
// byte-unchanged (AC8's no-weakening walk).

// ── 13.5. Feature 32 (P2) — contract prose alignment pins ───────────────────
//
// IS-1: sole flipper provenance — fold-findings:folded-flag is the sole writer
// of `folded: no → yes` across all surfaces. IS-5(b): triage-issue's three modes
// named in review-change surfaces. IS-5(c): plan-feature verify-vs-write split.
// IS-5(a): sensor NRS split (draft/contradicted/resolved block, missing = notice).

// IS-1: fold-findings/SKILL.md cites the map, not the cycle
assert.match(foldSkill, /`ledger-ownership@1`.*`fold-findings:folded-flag`.*sole writer/s);
// IS-1: PERSIST_AND_DECIDE.md cites the map, not the cycle
assert.match(persist, /`ledger-ownership@1`.*`fold-findings:folded-flag`.*sole writer/s);
// IS-1: FOLDING.md cites the map
assert.match(folding, /`ledger-ownership@1`.*`fold-findings:folded-flag`.*sole writer/s);

// ── 13.5c. #702 B3 — the audit-pr outcome split reaches its sibling ─────────
//
// `audit-pr`'s process reference scopes fix-now persistence to blockers whose
// outcome is `fail` and routes `unevaluatable` blockers to the environment
// (they persist nothing). The fold skill is where a session reconstructs rows
// "from the verdict", so the pre-#702 absolute would rebuild environment
// problems as fix-now findings — the sibling must carry the scoped rule.
assert.match(
  foldSkill,
  /outcome is `fail`/,
  "fold-findings scopes the fix-now persistence rule to `fail`-outcome blockers (#702)"
);
assert.doesNotMatch(
  foldSkill,
  /every blocker is fix-now/,
  "the pre-#702 absolute 'every blocker is fix-now' is gone from the fold sibling (#702)"
);

// ── 13.5b. #308 review F30/F31/F32 — triage-issue routes, never folds ───────
//
// The turn contract and the review-finding reference must agree that a
// `fix-now` row is ROUTED to the fold, not implemented by triage, and the
// carrier reference that defines who may write the flip must be reachable
// from the review-finding route (its verdict set never contains
// `fix-in-unit`, so the old load condition hid the ownership rule).
const triageSkill = read("skills/triage-issue/SKILL.md");
// `reviewFindingProcess` is already read above (13.4) — reused here, never re-declared.

// F30: no "implement it yourself" instruction survives the contract
assert.doesNotMatch(triageSkill, /immediate-fix/i, "the triage contract must not promise an immediate-fix attempt");
assert.doesNotMatch(triageSkill, /attempt to resolve every named finding\s+immediately/, "--prioritize-now must not be defined as resolving the fix inline");
// F30: the contract states the route, and the reference agrees
assert.match(triageSkill, /a `fix-now` row is (routed to|handed to) `\/fold-findings`/, "the turn contract routes a fix-now row to the fold");
assert.match(reviewFindingProcess, /never implement it in this turn/i, "the review-finding reference forbids implementing the row");
// F31: the flip's owner is named on the route that can actually write a row
assert.match(reviewFindingProcess, /solely to `fold-findings:folded-flag`/, "the review-finding reference names the sole flipper");
assert.match(reviewFindingProcess, /starts `folded: no` and stays/, "an appended row stays open until the fold closes it");
// F31: the load condition covers both verdicts that write a row
assert.match(triageSkill, /verdict writes a row \(`fix-in-unit` or `fix-now`\)/, "the fold-ledger reference loads for fix-now too");

// ── 13.5c. #308 review F33/F34 — scope decides, the escape is forced ───────
//
// The classifier emits scope as evidence and the cap stops instead of
// auto-selecting the escape.
// `classify` is already read above (top of file) — reused here, never re-declared.
const reviewImplementationSkill = read("skills/review-implementation/SKILL.md");

// F33: scope is a cell with an evidence test, and disposition follows it
assert.match(classify, /`scope: in-unit \| new-unit`/, "the classifier emits an explicit scope cell");
assert.match(classify, /Scope decides disposition, never size:/, "scope — not size or axis — decides the disposition");
assert.match(classify, /The unit did it" outranks "the path looks foreign/, "a unit-introduced defect stays in-unit");
assert.match(reviewImplementationSkill, /`scope: in-unit \| new-unit` cell/, "Step 2 states the scope cell");
assert.match(classify, /`triage-issue` consumes the cell, never re-derives it/, "triage consumes scope, never re-derives it");

// F34: the cap hands the decision back and never auto-routes to the escape
assert.match(reviewProcess, /- Decision: the owner decides — no route is auto-selected/, "the LOOP CAP block auto-selects no route");
assert.match(reviewProcess, /stops and hands the\s+decision back/, "the cap stops instead of routing");
assert.match(reviewProcess, /\*\*`--prioritize-now` is an escape, never the default\.\*\*/, "--prioritize-now is documented as an escape");
assert.match(reviewProcess, /Size is the only gate/, "the escape's gate is expected-diff size, never the axis");
// IS-1: no surviving old claim in docs/workflow/ (tutorial scan) — AC-01
let workflowDocs = "";
try {
  workflowDocs = execFileSync("grep", ["-rnE", "only step that ever flips|one and only ledger state transition", "docs/workflow/", "--include=*.md"], { encoding: "utf8", stdio: ["ignore", "pipe", "inherit"] }).toString();
} catch {
  // grep returns exit 1 when no matches — that's the expected pass condition
}
assert.equal(workflowDocs, "", "no contradicting sole-flipper restatement survives in docs/workflow/ outside GOLDEN_FIXTURE.md");

// IS-5(b): triage-issue's three modes in review-change surfaces. The reviewChange
// clause is pinned to the `triage-issue` sentence itself — a match from any other
// adjacent sentence (the F11 defect) is no longer accepted.
assert.match(reviewChangeSkill, /`triage-issue` is user-invoked[\s\S]{0,120}?for independent proposals, audit findings, and\s+`--prioritize-now` runs/s);
assert.doesNotMatch(reviewChangeSkill, /user-invoked\s+only for independent proposals/);
assert.match(outputGuardrails, /independent[\s\S]*proposals.*audit findings.*--prioritize-now/s);
assert.match(persist, /independent[\s\S]*proposals.*audit findings.*--prioritize-now/s);

// IS-5(c): plan-feature verify-vs-roadmap
// P8b: plan-feature / plan-feature-scaffold deleted.
const planFeature = safeRead("skills/plan-feature/SKILL.md");
const planScaffold = safeRead("skills/plan-feature-scaffold/SKILL.md");
if (planFeature && planScaffold) {
  assert.match(planFeature, /verifies.*repairs.*roadmap.*plan-feature-scaffold.*sole writer.*defined → planned/s);
  assert.match(planScaffold, /defined → planned.*write.*owns/);
}

// IS-5(a): sensor NRS split — draft/contradicted/resolved block, missing = notice
assert.match(envelopeCore, /\`draft\`, \`contradicted\`, or \`resolved\`/);
assert.match(envelopeCore, /absent ledger is a non-blocking notice/);
assert.match(sensorCore, /\`draft\`[,\s]+\`contradicted\`/);
assert.match(sensorCore, /absent ledger emits a non-blocking substrate notice/);


// ── 14. Feature 32 (P3) — classification single-owner contract pins ─────────

// IS-2: canonical severity conversion table exists in CLASSIFY.md with every
// producer scale mapped onto the #361 ladder.
assert.match(classify, /Severity conversion \(canonical table\)/);
assert.match(classify, /Producer scale.*→ BLOCKER.*→ CRITICAL.*→ WARNING.*→ SUGGESTION/s);
assert.match(classify, /Retired ledger \(`review-findings\.md`, closed units\): `high`/);
assert.match(classify, /Finder \(pre-ladder scale\): `critical`/);
assert.match(classify, /Planning/);
assert.match(classify, /`audit-docs`/);
assert.match(classify, /Unknown scale.*fail closed/);

// IS-2: fail-closed for unknown scales.
assert.match(classify, /fail closed.*guess|guess.*fail closed/s);

// IS-3: derived blocking gate — four citation categories and no-citation outcome.
assert.match(classify, /Derived blocking gate/);
assert.match(classify, /finding.*blocks.*only when the reviewer cites/);
assert.match(classify, /ACCEPTANCE criterion.*unverified/i);
assert.match(classify, /Obligation row/);
assert.match(classify, /gate.*red.*at the reviewed head/i);
assert.match(classify, /open confirmed.*fix-now/i);
assert.match(classify, /report-note.*proposal.*never blocking|never blocking.*report-note.*proposal/s);
assert.match(classify, /D10[\s\S]*verdict[\s\S]*unchanged/i);

// IS-3: report-note definition cited to LEDGERS.md §3.
assert.match(classify, /LEDGERS.md.*§3/);

// IS-2: audit-docs report contract — 18 checks, no MEDIUM. The count follows
// the skill (audit-docs owns it, per the citation check below): check 15 moved
// the header with it, exactly as feature 32 P3 moved it 13 → 14, issue #435's
// charter-coverage check added 16, issue #564's declaration-enforcement check
// added 17, and issue #646's restatement sweep added 18. A new check moves the
// header in the same commit; the pin is that sync, never a frozen number.
const auditDocs = read("skills/audit-docs/SKILL.md");
assert.match(auditDocs, /Check \(1-18\)/);
assert.match(auditDocs, /Checks run: <n>\/18/);
assert.doesNotMatch(auditDocs, /MEDIUM/);

// IS-2b (issue #435): check 16's charter-slot scan is bounded to the `## Project
// charter` section. The scan is read out of the skill and run against fixtures
// built from the shipped template, so this judges the declared command and not a
// copy of it. An unscoped bullet scan reports the guide's other honest
// placeholders — the Hard-rules stubs `init-workspace` leaves unfilled by design —
// which made the check's "prints nothing" pass condition unreachable on a
// healthy scaffold.
const charterScan =
  /```text\n\s*(awk '\/\^## Project charter[^\n]*?AGENTS\.md)\s+→ prints nothing\n\s*```/.exec(auditDocs)?.[1] ?? null;
assert.ok(charterScan, "check 16 declares a fenced charter-section scan that prints nothing");

const scanGuide = (guide: string): string[] => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "aw-charter-scan-"));
  try {
    fs.writeFileSync(path.join(dir, "AGENTS.md"), guide);
    return execFileSync("sh", ["-c", charterScan], { cwd: dir, encoding: "utf8" }).split("\n").filter(Boolean);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
};

const templateGuide = read("template/AGENTS.md");
const guideLines = templateGuide.split("\n");
const charterAt = guideLines.findIndex((line) => line.startsWith("## Project charter"));
const afterCharter = guideLines.findIndex((line, index) => index > charterAt && line.startsWith("## "));
assert.ok(charterAt !== -1 && afterCharter > charterAt, "the shipped template carries a bounded ## Project charter section");
const fillSlots = (lines: string[]): string[] => lines.map((line) => line.replace(/`<[^`]+>`/g, "`filled value`"));
const filledGuide = [
  ...guideLines.slice(0, charterAt),
  ...fillSlots(guideLines.slice(charterAt, afterCharter)),
  ...guideLines.slice(afterCharter),
].join("\n");
const withSlot = (label: string): string =>
  filledGuide
    .split("\n")
    .map((line) => (line.startsWith(`- **${label}:**`) ? `- **${label}:** \`<${label} placeholder>\`` : line))
    .join("\n");
const withoutCharter = [...guideLines.slice(0, charterAt), ...guideLines.slice(afterCharter)].join("\n");

// The fixture stays the reproducer only while the guide keeps a non-charter
// placeholder: without it the pass-shape would be satisfied by accident.
assert.match(templateGuide, /^- \*\*Backward compatibility — /m, "the template's non-charter stub is still present");

// The raw template is the positive case — every charter slot prints.
const rawHits = scanGuide(templateGuide);
// 26, not the 11 of the two-layer charter: unit 556 added layer 3 (five
// objectives slots and five engineering-posture slots — the dependency
// questions land in the domain layer's own slot, so no key is duplicated),
// unit 557 added `Evidence driver` (the capture command an artifact criterion
// records its digest with), unit 600 added `Config posture` (the answer the
// config-materialization consent lands in), issue #743 added the two
// project-level slots, `Active objective` and `Standing requirements`, and
// issue #812 slice 10 added `Model capability` (the capability-keyed ceremony
// class). The property this case
// pins is unchanged — every charter slot of the shipped template prints, none is
// silently skipped — so the count follows the template rather than capping it.
assert.equal(rawHits.length, 26, "the raw template prints its 26 charter slots");
assert.ok(rawHits.every((hit) => !hit.includes("Backward compatibility")), "no hit is the non-charter stub");

// A filled charter with the guide's honest residue elsewhere prints nothing.
assert.deepEqual(scanGuide(filledGuide), [], "a filled charter reports no unfilled slot");

// An unfilled identity slot and an unfilled domain slot still print, path:line.
for (const label of ["License", "i18n"]) {
  const hits = scanGuide(withSlot(label));
  assert.equal(hits.length, 1, `an unfilled ${label} slot is reported exactly once`);
  assert.match(hits[0], /^AGENTS\.md:\d+:- \*\*/);
  assert.ok(hits[0].includes(label), `the ${label} hit names its slot`);
}

// An older install that declares no charter is n/a, never a finding.
assert.deepEqual(scanGuide(withoutCharter), [], "a guide with no charter section reports nothing");

// The legal residual form never matches.
const legalResidual = filledGuide
  .split("\n")
  .map((line) => (line.startsWith("- **License:**") ? "- **License:** `unresolved — <which license?>`" : line))
  .join("\n");
assert.deepEqual(scanGuide(legalResidual), [], "a legal `unresolved — <question>` value never matches");

// IS-2: audit-docs citation in product-audit / AUDIT_DIMENSIONS.md — audit-docs owns the count.
const auditDimensions = read("skills/product-audit/references/AUDIT_DIMENSIONS.md");
assert.doesNotMatch(auditDimensions, /audit-docs checks 1–13/);
assert.match(auditDimensions, /run `audit-docs` checks mechanically/);

// IS-2: product-audit uses closed class set, not postpone/tradeoff.
const productAudit = read("skills/product-audit/SKILL.md");
assert.doesNotMatch(productAudit, /\bpostpone\b/);
assert.doesNotMatch(productAudit, /\btradeoff\b/);
assert.match(productAudit, /fix-now.*replan-in-unit.*decision-required.*proposal.*ignore|fix-now.*replan-in-unit/s);

// IS-2: PERSIST_AND_DECIDE.md finder-scale maps to canonical table, not ad-hoc.
assert.doesNotMatch(persist, /→ ?`?(?:BLOCKER|CRITICAL|WARNING|SUGGESTION)`?/s);
assert.match(persist, /canonical table.*CLASSIFY\.md|CLASSIFY\.md.*canonical table/s);

// IS-2: audit-pr closure-integrity scale is pass/blocker/n-a.
const auditPr = read("skills/audit-pr/SKILL.md");
assert.match(auditPr, /pass \/ blocker \/ n-a/);
assert.doesNotMatch(auditPr, /pass.*blocker.*warning.*n-a/);
assert.doesNotMatch(auditPr, /\bwarning\b.*blocker|\bblocker\b.*\bwarning\b/s);

// ── 15. Feature 32 (P4) — gate-run receipt pins ──────────────────────────────

// P4 Task 2: gate-ran@1 mark in LEDGERS.md.
assert.match(ledgers, /gate-ran@1/);
assert.match(ledgers, /GATE-RAN \|\s*HEAD/);
assert.match(ledgers, /additive slots|additive-slots|fields after.*additive|trailing.*slot/s);
assert.match(ledgers, /manifest.*slot|reserved.*slot.*manifest|manifest.*sha/s);
assert.match(ledgers, /identical-head|identical\s+head.*reuse|reuse.*identical.*head|changed.*head.*re-run/s);
assert.match(ledgers, /execute-phase:gate-ran-marks/);
assert.match(ledgers, /review-change:review-gate-ran-marks/);
assert.match(ledgers, /review-change:review-gate-ran-marks.*execute-phase:gate-ran-marks|execute-phase:gate-ran-marks.*review-change:review-gate-ran-marks/s);

// P4 Task 3: template projections — P8b: fix-template LEDGERS.md deleted;
// the live LEDGERS still carries the gate-ran recorder columns.
assert.match(ledgers, /execute-phase:gate-ran-marks/);
assert.match(ledgers, /review-change:review-gate-ran-marks/);
// Byte-equal owner cells: only the live LEDGERS row exists now.
const liveRow = ledgers.match(/review-findings.*?\|.*?packages\/agentic-workflow\/test\/ledger-provenance\.test\.ts/m);
assert.ok(liveRow, "live review-findings row exists");
assert.match(liveRow[0], /packages\/agentic-workflow\/test\/ledger-provenance\.test\.ts/);

// P4 Task 4: GATE-RAN in EXECUTION_CONTRACT.md and FOLDING.md.
assert.match(read("skills/execute-phase/references/EXECUTION_CONTRACT.md"), /gate-ran@1|GATE-RAN\s*\|/);
assert.match(read("skills/execute-phase/references/EXECUTION_CONTRACT.md"), /identical-head|identical\s+head.*reuse|reuse.*identical.*head|changed.*head.*re-run|gate-ran|GATE-RAN/s);
assert.match(read("skills/execute-phase/references/FOLDING.md"), /GATE-RAN/);
assert.match(read("skills/execute-phase/references/FOLDING.md"), /LEDGERS\.md.*gate-ran|gate-ran.*LEDGERS\.md/s);

// P4 Task 4: GATE-RAN in PERSIST_AND_DECIDE.md.
assert.match(persist, /GATE-RAN/);
assert.match(persist, /LEDGERS\.md.*gate-ran|gate-ran.*LEDGERS\.md/s);

// P4 Task 5: isMarkRow recognizes GATE-RAN (triage F24, triage F14 pin).
const unitRouteSource = read("packages/agentic-workflow/src/runner/unit-route.ts");
// isMarkRow must contain the GATE-RAN pattern
assert.match(unitRouteSource, /export const isMarkRow[\s\S]*?GATE-RAN/);

// Triage 32 F31: the four mark-id enumerations name GATE-RAN alongside VF-/REVIEW-RAN,
// so the documented contract agrees with the guard widened above.
assert.match(unitRouteSource, /`VF-<n>` carries a finding's verification signature[\s\S]*?`GATE-RAN` a gate run's/);
assert.match(read("packages/agentic-workflow/src/runner/sensors/workflow-status.ts"), /Mark rows \(`VF-<n>`, `REVIEW-RAN`, `GATE-RAN`\)/);
assert.match(read("skills/workflow-status/references/SENSOR_SIGNALS.md"), /`GATE-RAN` \(a gate-run mark\)/);
// P8b: replan-findings deleted; skip its mark assertions.
const replanFindings = safeRead("skills/replan-findings/SKILL.md");
if (replanFindings) {
  assert.match(replanFindings, /`VF-<n>`, `REVIEW-RAN` and\n\s*`GATE-RAN` are marks/);
}

// ── 13. Planning-side loop carriers (feature 31, D-31-6/E-D31-14) ────────────
//
// The planning-side loop rules are code, not prose: this block reads the
// carriers directly, so a regression of any rule fails here even when the
// superseded sentences are gone. The existing code-side assertions above stay
// byte-unchanged (AC8's no-weakening walk).

const preExecutionSource = read("packages/agentic-workflow-schema/src/pre-execution.ts");
const preExecutionContract = read("packages/agentic-workflow-schema/src/pre-execution-contract.ts");
const workflowIndex = read("packages/agentic-workflow-schema/src/index.ts");
const snapshotScript = read("packages/agentic-workflow/src/runner/sensors/pre-execution-snapshot.ts");
const statusScript = read("packages/agentic-workflow/src/runner/sensors/workflow-status.ts");

// 13a. The materiality predicate is a closed `medium`+ membership test, and the
// negated `info` comparison is gone.
assert.match(preExecutionSource, /MATERIAL_FINDING_SEVERITIES/);
assert.match(preExecutionSource, /"medium", "high", "critical"/);
assert.doesNotMatch(preExecutionSource, /severity !== "info"/);
assert.match(preExecutionContract, /material = `medium`/);
assert.match(preExecutionContract, /report-note/);
assert.match(preExecutionContract, /reproducerChars/);

// 13b. The orchestrator refuses past the two-cycle cap with the human route.
assert.match(workflowIndex, /stop-review-loop-cap/);
assert.match(workflowIndex, /reviewLoopCycles/);

// 13c. The CLI's verify report carries the wording-only route.
assert.match(snapshotScript, /parseWordingOnlyDeterminations/);
assert.match(snapshotScript, /wordingOnly/);

// 13d. The sensor projects the derived count and never references the decider
// (feature 38 A:12).
assert.match(statusScript, /review_loop_cycles/);
assert.match(statusScript, /deriveReviewLoopCycles/);
assert.doesNotMatch(statusScript, /decideWorkflowAction/);

// ── 16. #822 — the fold hand-off names the audit-pr continuation on
// currency-granting branches ─────────────────────────────────────────────────
//
// repair-receipt's CURRENCY_ROUTES accepts RE-REVIEW-SKIPPED and
// RE-REVIEW-OPTIONAL as merge currency, so every currency-granting
// closing-block decision row and the → Next: all-FOLDED sub-bullet must cite
// /audit-pr as the continuation alternative, with /review-change named first
// (owner decision D2, 2026-12-04). The RE-REVIEW-REQUIRED (delta) row keeps
// its re-review-only hand-off — #822's non-goals leave that branch unchanged.

// 16a. The → Next: block's all-FOLDED sub-bullet cites both continuations,
// review-change named before audit-pr.
const nextBlockStart = foldSkill.indexOf("→ Next: (branches on outcome");
assert.ok(nextBlockStart > 0, "the → Next: header exists in the fold skill");
const nextBlockLines = foldSkill
  .slice(nextBlockStart, nextBlockStart + 1200)
  .split("\n")
  .map((line) => line.trim());
const foldedBullet = nextBlockLines.find((line) => line.startsWith("· all FOLDED"));
assert.ok(foldedBullet, "the all-FOLDED sub-bullet exists in the → Next: block");
assert.ok(
  foldedBullet.includes("/review-change"),
  "the all-FOLDED bullet keeps /review-change as the named-first continuation"
);
assert.ok(
  foldedBullet.includes("/audit-pr"),
  "the all-FOLDED bullet also cites /audit-pr when the receipt grants currency (#822)"
);
assert.ok(
  foldedBullet.indexOf("/review-change") < foldedBullet.indexOf("/audit-pr"),
  "D2 order: /review-change is named before /audit-pr in the hand-off"
);

// 16b. The four currency-granting decision-table rows each cite both
// continuations; the RE-REVIEW-REQUIRED branch stays re-review-only.
const currencyRows = foldSkill
  .split("\n")
  .filter((line) => /^\|/.test(line) && /`RE-REVIEW-(SKIPPED|OPTIONAL)`/.test(line));
assert.equal(
  currencyRows.length,
  4,
  "the four currency-granting closing-block rows exist (two SKIPPED + two OPTIONAL)"
);
for (const row of currencyRows) {
  assert.ok(
    row.includes("/review-change"),
    "the currency row still names /review-change: " + row
  );
  assert.ok(row.includes("/audit-pr"), "the currency row cites /audit-pr: " + row);
}
const requiredRows = foldSkill
  .split("\n")
  .filter((line) => /^\|/.test(line) && /RE-REVIEW-REQUIRED/.test(line));
for (const row of requiredRows) {
  assert.ok(
    !row.includes("/audit-pr"),
    "the RE-REVIEW-REQUIRED row keeps its re-review-only hand-off"
  );
}

console.log("PASS review-loop-discipline: the review→fold loop is bounded end to end");
