// test-obligation: protects=packages/agentic-workflow/src/path-policy.ts obligations=contract,failure-path
// RED (correction batch on fix #917, follow-up (a) of external-verify 896-comment):
// the records/plan reader keeps the tolerant pairing #896 shipped — a nested
// fence-run line closes a record early and an unterminated block runs to EOF,
// so a corrupt decisions.md answers PATH-GUARD pass where unit-doc validate
// refuses. These cases pin the strict pairing through the shared reader while
// keeping #896's two dispositions: the declaration is one block, the records
// union every block.
import { test } from "node:test";
import assert from "node:assert/strict";
import { parsePlanDeclaration, parseRecords } from "../src/path-policy.ts";

const RECORDS_COLUMNS = "kind | paths | phase | date | authority | justification";
const recordsBlock = (rows: string[], open = "```text"): string => [open, "path-protection-records@1", RECORDS_COLUMNS, ...rows, "```"].join("\n");
const planBlock = () => ["```text", "path-protection-plan@1", "freeze-after: P4", "kind | path | justification", "created | ** | the declared set", "```"].join("\n");

test("an unterminated records block is unreadable, never silently complete", () => {
  // The block runs to EOF in the tolerant read, so its rows answered the
  // checkpoint exactly as a closed block would. Strict pairing: the opener
  // never closes, and the rows it swallows are unread state.
  const open = ["```text", "path-protection-records@1", RECORDS_COLUMNS, "justification | tests/a.mjs | P7 | 2026-12-10 | execute-phase | the ledger itself", "approval | tests/a.mjs | P7 | 2026-12-10 | human-owner | the owner's answer"].join("\n");
  const parsed = parseRecords(open);
  assert.equal(parsed.ok, false, "an unterminated records block refuses");
  assert.match(parsed.message, /unbalanced-fence/);
});

test("a nested opener inside a still-open records block refuses (nested-opener)", () => {
  // The corruption this reader must name: the second opener sits BETWEEN the
  // record's open and its close, so the tolerant read of #896 shipped a
  // "sequence of blocks by accident" and the rows after the nested line were
  // dropped or bound to the block that followed. Strict pairing: one defect,
  // the record it sits in.
  const corrupt = [
    "```text",
    "path-protection-records@1",
    RECORDS_COLUMNS,
    "justification | tests/a.mjs | P7 | 2026-12-10 | execute-phase | the ledger itself",
    "",
    "### Assumptions",
    "",
    "- prose nested inside the record",
    "",
    "```text",
    "`other` | row:1 | 2026-12-10 | owner",
    "```",
    "",
  ].join("\n");
  const parsed = parseRecords(corrupt);
  assert.equal(parsed.ok, false, "a nested opener inside the record refuses");
  assert.match(parsed.message, /nested-opener/);
});


test("a fence-carried unterminated plan declaration refuses; the fenceless legacy shape keeps working", () => {
  // The strictness rides the fences: a document that opens the declaration in
  // a fenced block and never closes it cannot be read unambiguously. A bare
  // body whose first line is the marker (the engine suite's legacy shape, no
  // fences at all) is not a fence imbalance — it keeps working.
  const open = ["```text", "path-protection-plan@1", "freeze-after: P4", "kind | path | justification", "created | ** | the declared set"].join("\n");
  const parsed = parsePlanDeclaration(open);
  assert.equal(parsed.ok, false, "an unterminated fenced declaration refuses");
  assert.match(parsed.message, /unbalanced-fence/);

  const bare = ["path-protection-plan@1", "freeze-after: P4", "kind | path | justification", "created | ** | the declared set"].join("\n");
  assert.equal(parsePlanDeclaration(bare).ok, true, "the fenceless legacy shape keeps working");
});

test("a nested fence-run line inside the plan declaration refuses (nested-opener)", () => {
  const corrupt = ["```text", "path-protection-plan@1", "freeze-after: P4", "", "### prose", "", "```text", "kind | path | justification", "created | ** | the declared set", "```"].join("\n");
  const parsed = parsePlanDeclaration(corrupt);
  assert.equal(parsed.ok, false);
  assert.match(parsed.message, /nested-opener/);
});

test("the strict read keeps #896's dispositions: records union every balanced block, a second declaration block refuses", () => {
  const twoBlocks = [
    recordsBlock(["justification | tests/a.mjs | P7 | 2026-12-10 | execute-phase | the fold's row"]),
    "",
    "A later fold appends a block of its own:",
    "",
    recordsBlock(["approval | tests/a.mjs | P7 | 2026-12-10 | human-owner | the owner's answer"]),
    "",
  ].join("\n");
  const parsed = parseRecords(twoBlocks);
  assert.equal(parsed.ok, true, "records keep the union-of-blocks reading");
  assert.deepEqual(parsed.records.map((record) => record.kind), ["justification", "approval"]);

  const twin = [planBlock(), "", planBlock(), ""].join("\n");
  const twinParsed = parsePlanDeclaration(twin);
  assert.equal(twinParsed.ok, false, "a declaration in a second block still refuses");
  assert.match(twinParsed.message, /exactly one is legal|second block/);
});
