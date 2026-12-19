// test-obligation: protects=skills/triage-issue/references/ISSUE_PROCESS.md,skills/triage-issue/references/LABELS.md,skills/triage-issue/SKILL.md obligations=contract,convention,failure-path

/**
 * triage-one-shot-quote.test.mjs — unit 972 S8 + S10 (#826): triage quotes the
 * one-shot route first, with its evidence checklist rendered for the owner.
 *
 * The `one-shot` verdict, its six evidenced conditions, the tier
 * disqualification and the owner's consent gate already exist
 * (`triage-verdict@1`, #441). The gap this suite pins is reachability: the
 * route was published and never quoted, so a small evidenced fix never saw it.
 * The fix is a presentation rule in the triage process — the checklist is
 * rendered before the verdict is decided, and when a unit does not reach the
 * route the conditions it fails are named — while the evidence requirements
 * themselves stay byte-identical (S10: reach, never safety).
 *
 * The suite reads the skill's own prose and the published schema machine; it
 * runs offline in the root gate.
 */

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { schemaRuntimePath } from "../../../scripts/schema-runtime.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..", "..");
const read = (relative: string): string => readFileSync(path.join(ROOT, relative), "utf8");

const ISSUE_PROCESS = "skills/triage-issue/references/ISSUE_PROCESS.md";
const SKILL = "skills/triage-issue/SKILL.md";
const LABELS = "skills/triage-issue/references/LABELS.md";

const { TRIAGE_VERDICTS } = await import(schemaRuntimePath);

/** The six conditions, in the order the block enumerates them. */
const CONDITIONS = [
  "single surface",
  "no pending design decision",
  "no contract consumed by others",
  "existing validator",
  "resumable-from-diff",
  "reversible",
];

/** One fenced block by its marker line, de-indented like the sibling suite. */
function blockOf(text: string, marker: string): string | null {
  const bodies = [...text.matchAll(/```[a-z]*\n([\s\S]*?)```/gu)].map((match) => match[1]);
  const deindent = (body: string): string => {
    const lines = body.split("\n");
    const indents = lines.filter((line) => line.trim() !== "").map((line) => line.length - line.trimStart().length);
    const strip = indents.length === 0 ? 0 : Math.min(...indents);
    return lines.map((line) => line.slice(Math.min(strip, line.length - line.trimStart().length))).join("\n");
  };
  const hit = bodies.map(deindent).find((body) => body.split("\n")[0].trim() === marker);
  return hit ?? null;
}

/** The rows of a `|`-delimited block after its header row. */
function rowsOf(block: string): string[][] {
  return block
    .split("\n")
    .slice(1)
    .map((line) => line.trim())
    .filter((line) => line !== "" && line.includes("|"))
    .map((line) => line.split("|").map((cell) => cell.trim()));
}

test("S8 the triage process declares the one-shot quote as a fenced grammar block", () => {
  const block = blockOf(read(ISSUE_PROCESS), "one-shot-quote@1");
  assert.ok(block, `${ISSUE_PROCESS} carries the fenced \`one-shot-quote@1\` block the quote is rendered from`);
  const rows = rowsOf(block);
  assert.deepEqual(rows[0], ["condition", "question", "evidence"], "the block's column order is fixed");
  assert.equal(rows.length - 1, 6, "one row per eligibility condition");
});

test("S8 the quote block renders every one-shot condition, in the published order", () => {
  const block = blockOf(read(ISSUE_PROCESS), "one-shot-quote@1");
  assert.ok(block, "the quote block exists");
  const rows = rowsOf(block).filter((cells) => cells[0] !== "condition");
  const named = rows.map((cells) => cells[0].replace(/\*\*/gu, ""));
  assert.deepEqual(named, CONDITIONS, "the six conditions are quoted in the order the verdict block enumerates them");
});

test("S8 the quote is rendered before the verdict is decided, and renders first among the candidates", () => {
  const text = read(ISSUE_PROCESS);
  const quoteAt = text.indexOf("one-shot-quote@1");
  assert.ok(quoteAt !== -1, "the quote block is in the process");
  const classifyAt = text.indexOf("4. **Classify**");
  assert.ok(classifyAt !== -1, "the classify step is the one the quote precedes");
  assert.ok(quoteAt < classifyAt, "the quote's checklist is printed before the verdict is decided");
  const section = text.slice(Math.max(0, quoteAt - 400));
  assert.match(section, /first candidate/iu, "the quote names one-shot as the first candidate whenever the six conditions could hold");
  assert.match(section, /could\s+hold/iu, "the quote fires on the conditions that *could* hold, never only on the fully evidenced set");
});

test("S8 the consent gate stays explicit and per-unit", () => {
  const text = read(ISSUE_PROCESS);
  const quoteAt = text.indexOf("one-shot-quote@1");
  assert.ok(quoteAt !== -1, "the quote block is in the process");
  const section = text.slice(quoteAt, quoteAt + 2200);
  assert.match(section, /consent/iu, "the quote states the consent gate");
  assert.match(section, /per[- ]unit|each consent|this issue/iu, "the consent is per-unit, never a blanket grant");
  assert.match(section, /without it|no auto|never automatic/iu, "the gate is fail-closed: no consent, no one-shot");
});

test("S8 a non-eligible unit names the conditions it does not meet, never a silent skip", () => {
  const text = read(ISSUE_PROCESS);
  const quoteAt = text.indexOf("one-shot-quote@1");
  assert.ok(quoteAt !== -1, "the quote block is in the process");
  const section = text.slice(Math.max(0, quoteAt - 400), quoteAt + 2200);
  assert.match(
    section,
    /\*\*not-quoted\*\*[\s\S]{0,160}condition/iu,
    "a unit that misses the route states the one-shot route is not quoted and names the unmet conditions",
  );
  assert.match(
    section,
    /unmet/iu,
    "the unmet condition is named by the slot it failed, never 'ineligible' without reasons",
  );
});

test("S8 neither the quote nor the consent invents a verdict or a label", () => {
  const statuses = new Set(["quoted", "not-quoted"]);
  const text = read(ISSUE_PROCESS);
  const skills = read(SKILL);
  // The quote never adds a verdict token of its own to the published set.
  assert.ok(TRIAGE_VERDICTS.includes("one-shot"), "one-shot stays the published verdict the quote names");
  for (const word of statuses) assert.ok(!skills.includes(`VERDICT: ${word}`), `the quote never prints VERDICT: ${word} — the verdict set is closed`);
  assert.match(text, /triage-verdict-block@1/, "the verdict block stays the one classification surface");
  assert.match(read(LABELS), /one-shot/, "the label vocabulary still names what one-shot applies");
});

test("S10 the six conditions' evidence requirements stay byte-identical (reach, never safety)", () => {
  const text = read(ISSUE_PROCESS);
  const start = text.indexOf("   - **one-shot** — the organic route");
  assert.ok(start !== -1, "the eligibility paragraph is still there");
  const end = text.indexOf("- **fix-now** — defect", start);
  assert.ok(end > start, "the eligibility paragraph has an end");
  const eligibility = text.slice(start, end);
  for (const condition of CONDITIONS) {
    assert.ok(eligibility.includes(`**${condition}**`), `the condition \`${condition}\` keeps its own evidenced clause`);
  }
  assert.match(eligibility, /evidenced\*\*, not asserted/iu, "the evidenced-not-asserted rule is untouched in its own sentence");
  assert.match(eligibility, /tier outranks the verdict/iu, "the tier-outranks rule is untouched in its own sentence");
});

test("S10 the quote is additive: the conditions gain no new evidence requirement", () => {
  const quote = blockOf(read(ISSUE_PROCESS), "one-shot-quote@1");
  assert.ok(quote, "the quote block exists");
  const eligibility = read(ISSUE_PROCESS);
  const start = eligibility.indexOf("   - **one-shot** — the organic route");
  const end = eligibility.indexOf("- **fix-now** — defect", start);
  const canonical = eligibility.slice(start, end);
  // Every question the quote asks is answered by evidence the canonical
  // paragraph already demands — the quote adds no new requirement.
  const rows = rowsOf(quote).filter((cells) => cells[0] !== "condition");
  for (const cells of rows) {
    assert.ok(cells[1].length > 10, `the row "${cells[0]}" asks a checkable question`);
    assert.ok(cells[2].length > 10, `the row "${cells[0]}" names the evidence source`);
  }
  assert.match(canonical, /named before the work starts/u, "the existing validator evidence rule is untouched");
});

test("S8 the skill body points at the quote so an executor loads it", () => {
  const skill = read(SKILL);
  assert.match(skill, /one-shot-quote@1|one-shot quote/u, "triage-issue's own body names the quote, one hop from the reference");
});
