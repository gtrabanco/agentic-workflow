#!/usr/bin/env node
// test-obligation: protects=docs/features/_TEMPLATE/SPEC.md,docs/fix/_TEMPLATE/SPEC.md,template/docs/features/_TEMPLATE/SPEC.md,template/docs/fix/_TEMPLATE/SPEC.md obligations=contract,convention,distribution-contract

/**
 * 1162 S2b — the evidence-row excerpt contract.
 *
 * The audit measured a consumer project that logged a full suite output verbatim
 * into a unit doc's Evidence rows: every downstream reader (review-change,
 * audit-pr, the fold) read the whole raw output, so one evidence row could spend
 * a reader's context on bytes the claim never needed. The contract this suite
 * pins: an evidence row cites the RELEVANT EXCERPT of a command's output, and a
 * long command's excerpt is written as `<command> | <filter> | <tail-name>` with
 * the filter named.
 *
 * The grammar lives beside `findings-table@1` in the unit-doc templates — both
 * repo twins and both exported scaffold twins, because a project bootstrapped
 * today copies the scaffold and a repo unit is cut on the repo twin — and the
 * `normative-surfaces` drift gate reads it through a declared inventory row, so
 * a grammar that orders a row's bytes is a normative surface, never a sentence
 * a model may ignore.
 *
 * The reader is red-first: at the pre-grammar head the block does not exist and
 * the inventory row is absent, so this suite fails closed on the missing
 * contract rather than passing vacuously.
 */

import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (rel: string): string => fs.readFileSync(path.join(ROOT, rel), "utf8");

const REPO_TEMPLATES = ["docs/features/_TEMPLATE/SPEC.md", "docs/fix/_TEMPLATE/SPEC.md"];
const SCAFFOLD_TEMPLATES = ["template/docs/features/_TEMPLATE/SPEC.md", "template/docs/fix/_TEMPLATE/SPEC.md"];
const ALL_TEMPLATES = [...REPO_TEMPLATES, ...SCAFFOLD_TEMPLATES];

const BLOCK_ID = "evidence-excerpt@1";
const INVENTORY_SURFACE = "evidence-excerpt-grammar";
const MACHINE_VOCAB = "evidence-excerpt-shape";

/** The first `text` block whose first content line is the contract id, or null. */
function versionedBlock(text: string, id: string): string | null {
  const lines = text.split(/\r?\n/);
  let i = 0;
  while (i < lines.length) {
    if (!/^(`{3,}|~{3,})/.test(lines[i].trim())) {
      i += 1;
      continue;
    }
    const fence = lines[i].trim();
    const body: string[] = [];
    let j = i + 1;
    for (; j < lines.length; j += 1) {
      const trimmed = lines[j].trim();
      if (/^(`{3,}|~{3,})$/.test(trimmed) && trimmed[0] === fence[0] && trimmed.length >= fence.length) break;
      body.push(lines[j]);
    }
    if (body[0]?.trim() === id) return body.join("\n");
    // A markdown block closes on a bare fence run only. A block whose own content
    // carries "```text" in prose would otherwise swallow every later block.
    i += 1;
  }
  return null;
}

/** The rows of the `normative-surfaces@1` block, split into trimmed cells. */
function inventoryRows(text: string): string[][] {
  const block = versionedBlock(text, "normative-surfaces@1");
  if (block === null) return [];
  return block
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line !== "" && !line.startsWith("#"))
    .slice(2)
    .map((line) => line.split("|").map((cell) => cell.trim()));
}

/** `export const NAME[: T] = [ … ] as const;` and the `Object.freeze([ … ] as const)` form. */
function publishedConstArrays(src: string): Map<string, string[]> {
  const out = new Map<string, string[]>();
  const re = /export const ([A-Z][A-Z0-9_]+)(?::[^=\n]+)? = (?:Object\.freeze\(\s*)?\[([\s\S]*?)\]\s*(?:as const)?\s*\)?\s*;/g;
  for (const m of src.matchAll(re)) {
    const items = [...m[2].matchAll(/"((?:[^"\\]|\\.)*)"/g)].map((lit) => lit[1]);
    if (items.length > 0) out.set(m[1], items);
  }
  return out;
}

test("S2b: every unit-doc template publishes the excerpt grammar beside findings-table@1", () => {
  for (const rel of ALL_TEMPLATES) {
    const text = read(rel);
    const block = versionedBlock(text, BLOCK_ID);
    assert.notEqual(block, null, `${rel} must publish the ${BLOCK_ID} block — the excerpt contract lives beside findings-table@1`);
    const findings = text.slice(text.indexOf("\n## Findings\n"), text.indexOf("\n## Log\n"));
    assert.ok(findings.includes(BLOCK_ID), `${rel} must place ${BLOCK_ID} under ## Findings beside findings-table@1`);
    assert.ok(findings.includes("findings-table@1"), `${rel} must keep findings-table@1 under ## Findings`);
  }
});

test("S2b: the excerpt block publishes the exact `<command> | <filter> | <tail-name>` shape", () => {
  const block = versionedBlock(read(REPO_TEMPLATES[0]), BLOCK_ID);
  assert.notEqual(block, null, `the ${BLOCK_ID} block is absent`);
  const lines = block!.split(/\r?\n/).map((line) => line.trim());
  assert.ok(
    lines.some((line) => line.includes("<command>") && line.includes("<filter>") && line.includes("<tail-name>")),
    `the block must publish the exact excerpt row shape: <command> | <filter> | <tail-name>\n${block}`,
  );
  assert.ok(
    lines.some((line) => line.startsWith("column |")),
    "the block must publish its own column table (column | shape | what it holds), the findings-table@1 shape",
  );
  for (const term of ["filter", "tail-name", "excerpt"]) {
    assert.ok(lines.some((line) => line.toLowerCase().includes(term)), `the block must name its ${term} cell`);
  }
});

test("S2b: the excerpt shape vocabulary is a schema export, never a prose literal", () => {
  const exported = publishedConstArrays(read("packages/agentic-workflow-schema/src/file-schemas.ts")).get("EVIDENCE_EXCERPT_SHAPES");
  assert.ok(exported, "the schema package must publish EVIDENCE_EXCERPT_SHAPES — the grammar cell reads a machine, not a sentence");
  assert.deepEqual([...exported], ["excerpt", "tail"], "the closed shape set names the two shapes the excerpt contract admits");
});

test("S2b: the normative-gate inventory declares the excerpt grammar as a surface", () => {
  const rows = inventoryRows(read("AGENTS.md"));
  const row = rows.find((cells) => cells[0] === INVENTORY_SURFACE);
  assert.ok(row, `AGENTS.md must declare the ${INVENTORY_SURFACE} row in normative-surfaces@1`);
  const [, file, grammar, machine] = row;
  assert.equal(grammar, `block:${BLOCK_ID}`, "the row's grammar cell names the block it reads");
  assert.equal(machine, MACHINE_VOCAB, "the row's machine cell names the vocabulary the shape terms resolve against");
  const files = file.split("+").map((entry) => entry.trim());
  for (const rel of ALL_TEMPLATES) {
    assert.ok(files.includes(rel), `the row must name ${rel} as one of its files, got: ${files.join(" | ")}`);
  }
});

test("S2b: the drift gate's machine read publishes the excerpt shape vocabulary", () => {
  // The gate is a program, not a string: its `buildSurfaceModel` resolves the
  // inventory row's `machine` cell against a vocabulary only the schema's
  // `EVIDENCE_EXCERPT_SHAPES` export publishes. Read that source statically here
  // (this suite runs in the root tree, where the schema package is a sibling).
  const gate = read("packages/agentic-workflow-schema/test/normative-drift.test.ts");
  assert.ok(gate.includes('"evidence-excerpt-shape"'), "the gate must bind the vocabulary name its inventory row declares");
  assert.ok(gate.includes("EVIDENCE_EXCERPT_SHAPES"), "the gate must read the schema export its machine cell names");
  assert.ok(gate.includes("evidence-excerpt-grammar"), "the gate's surface list must name the excerpt grammar surface");
});
