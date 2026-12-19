// test-obligation: protects=docs/features/_TEMPLATE/SPEC.md,packages/agentic-workflow-schema/src/pre-execution.ts obligations=convention,contract

/**
 * compressed-lane-template.test.mjs — unit 972 S5 (#827): the compressed shape
 * is a fixed grammar, machine-checked.
 *
 * `size_tier: small` pays a compressed lane — investigate+design+plan in one
 * short unit doc (objective, ACs, tasks), implement+log, one fused review run,
 * no `audit-pr` session — instead of the full `standard` ceremony. The shape is
 * not a tone change: it is pinned as the `compressed-lane@1` fenced grammar in
 * the unit-doc template, and the section list the grammar names is what the
 * schema package's own selector resolves a compressed document to.
 *
 * The shape's home is the selector owner (`pre-execution.ts`): a fourth
 * accepted shape in `UNIT_DOC_SECTION_SHAPES` — `compressed` — added by #827
 * as the minimal spell a small tier writes. The template variant publishes the
 * grammar and the short form; nothing here relaxes the existing shapes.
 */

import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(here, "..", "..", "..");
const TEMPLATE = path.join(repoRoot, "docs", "features", "_TEMPLATE", "SPEC.md");
const EXPORT_TEMPLATE = path.join(repoRoot, "template", "docs", "features", "_TEMPLATE", "SPEC.md");
const read = (file: string): string => fs.readFileSync(file, "utf8");

const schema = await import("@gtrabanco/agentic-workflow-schema");
const engine = await import("../src/runner/sensors/scaffold-contract.ts");

/** The fenced `compressed-lane@1` grammar block of a template, or null. */
function grammarBlock(text: string): string | null {
  const match = /```text\n\n?compressed-lane@1\n([\s\S]*?)```/u.exec(text);
  return match === null ? null : match[1];
}

/** The `kind | shape | what it orders` rows of a pinned grammar block. */
function grammarRows(block: string): string[] {
  return block
    .split("\n")
    .map((line: string) => line.trim())
    .filter((line: string) => line !== "" && !line.startsWith("kind |") && !line.startsWith("column |") && !line.startsWith("verdict |") && !line.startsWith("id |"))
    .map((line: string) => line.split("|")[0].trim());
}

test("S5 the unit-doc template pins the compressed-lane@1 grammar as a fenced block", () => {
  const text = read(TEMPLATE);
  const block = grammarBlock(text);
  assert.ok(block, "`docs/features/_TEMPLATE/SPEC.md` carries a fenced `compressed-lane@1` grammar block");
  const rows = grammarRows(block!);
  assert.ok(rows.length > 0, "the grammar block declares its rows");
  assert.ok(
    block!.includes("|") && /kind \| shape \|/u.test(block!),
    "the grammar block carries the column header the lane's other grammars use",
  );
});

test("S5 the grammar names the compressed shape's required sections — objective, ACs, tasks — and never the expanded half", () => {
  const block = grammarBlock(read(TEMPLATE));
  assert.ok(block, "the grammar block is the one read here");
  const required = schema.UNIT_DOC_COMPRESSED_SECTIONS;
  assert.ok(Array.isArray(required) && required.length > 0, "the schema publishes UNIT_DOC_COMPRESSED_SECTIONS — the shape's own section list");
  for (const section of required) {
    assert.ok(block!.includes(section), `the grammar block names the required section "${section}"`);
  }
  for (const section of ["Specs", "Findings", "Integration surfaces", "Non-functional requirements", "Retirements"]) {
    assert.ok(
      !required.includes(section),
      `the compressed shape drops the expanded half — "${section}" is not a required compressed section`,
    );
  }
});

test("S5 the selector resolves a compressed document to the compressed shape, and the list agrees with the schema owner", () => {
  const sections = ["Objective", "Acceptance criteria", "Tasks", "Log"];
  assert.deepEqual(
    schema.resolveUnitDocShape(sections),
    "compressed",
    "a heading set carrying the compressed shape's required sections resolves to `compressed`",
  );
  assert.deepEqual(
    [...schema.unitDocSectionsFor("compressed")],
    [...schema.UNIT_DOC_COMPRESSED_SECTIONS],
    "the selector's section list for the compressed shape is the one the grammar names",
  );
  assert.ok(
    "compressed" in schema.UNIT_DOC_SECTION_SHAPES,
    "the compressed shape lives in the schema package's closed shape table",
  );
});

test("S5 the compressed lane's acquisition and design live in the one short document, not a separate research artifact", () => {
  const block = grammarBlock(read(TEMPLATE));
  assert.ok(block, "the grammar block is the one read here");
  for (const [pattern, label] of [
    [/investigate|objective/iu, "the compressed lane's first half is written in the same document"],
    [/implement[\s·+-]*log/iu, "the implement+log is the second half of the same document"],
    [/one fused review|fused review/iu, "the fused review run is the compressed lane's review"],
    [/no\s+`?audit-pr`?|audit-pr/iu, "the compressed lane opens no audit-pr session"],
  ] as Array<[RegExp, string]>) {
    assert.match(block!, pattern, `the grammar block names ${label}`);
  }
});

test("S5 the exported template carries the same pinned grammar as the repo twin", () => {
  const exported = grammarBlock(read(EXPORT_TEMPLATE));
  assert.ok(exported, "`template/docs/features/_TEMPLATE/SPEC.md` carries the compressed-lane grammar too");
  assert.deepEqual(
    grammarRows(exported!),
    grammarRows(grammarBlock(read(TEMPLATE))!),
    "the export and its repo twin declare the same grammar rows",
  );
});

test("S5 the scaffold contract accepts the compressed template variant and the existing shapes stay accepted", () => {
  assert.equal(engine.check({ workspace: repoRoot }).ok, true, "the templates the repo ships satisfy the contract");
  const found = engine.shapeFindings(read(EXPORT_TEMPLATE));
  assert.equal(found.rows.length, 0, "the exported feature template carries its own shape without a defect");
});
