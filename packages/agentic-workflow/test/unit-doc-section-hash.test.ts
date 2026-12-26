// test-obligation: protects=packages/agentic-workflow/src/edit/UnitDoc.ts obligations=contract,failure-path

/**
 * Corpus for the `unit-doc <slug> section-hash` op (fix 1023, S2 / OQ2).
 *
 * The op is the one owner of the `ac-hash` digest: it hashes one level-2
 * section's raw body with `sectionText`'s semantics (heading excluded, next
 * `## ` heading excluded) and prints the 64-hex digest — the value the retired
 * inline `bun -e` recipe computed by importing monorepo source. Every case is
 * at the CLI boundary (exit code + stdout), which is the contract the
 * `unit-lane/references/DESIGN.md` digest step cites.
 */

import test, { after } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createHash } from "node:crypto";
import { sectionText } from "../src/runner/unit-doc-phases.ts";

const BIN = fileURLToPath(new URL("../bin/agentic-workflow.ts", import.meta.url));
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), "unit-doc-section-hash-"));

after(() => fs.rmSync(TMP, { recursive: true, force: true }));

const UNIT = "9999-hash-probe";
const DOC = `---
type: fix
scope: large
ac-hash: placeholder
---

# 9999-hash-probe

## Acceptance criteria

- **AC1** — the first criterion with a fence:
\`\`\`text
## not a heading
\`\`\`
- **AC2** — the second criterion.

## Impact

- a line that is not the hashed section.
`;

function seed(): string {
  const root = fs.mkdtempSync(path.join(TMP, "ws-"));
  const dir = path.join(root, "docs", "fix", UNIT);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, "SPEC.md"), DOC, "utf8");
  return root;
}

function run(root: string, args: string[]) {
  const result = spawnSync(process.execPath, [BIN, "unit-doc", ...args], { cwd: root, encoding: "utf8" });
  return { code: result.status, stdout: result.stdout ?? "", stderr: result.stderr ?? "" };
}

const expected = createHash("sha256").update(sectionText(DOC, "Acceptance criteria")!).digest("hex");

test("section-hash prints the 64-hex digest of the named section body", () => {
  const root = seed();
  const result = run(root, [UNIT, "section-hash", "Acceptance criteria"]);
  assert.equal(result.code, 0, result.stderr);
  assert.equal(result.stdout.trim(), expected);
});

test("section-hash defaults to the Acceptance criteria section when none is named", () => {
  const root = seed();
  const result = run(root, [UNIT, "section-hash"]);
  assert.equal(result.code, 0, result.stderr);
  assert.equal(result.stdout.trim(), expected);
});

test("section-hash answers a --json receipt naming the digest and the section", () => {
  const root = seed();
  const result = run(root, [UNIT, "section-hash", "--json"]);
  assert.equal(result.code, 0, result.stderr);
  const parsed = JSON.parse(result.stdout);
  assert.equal(parsed.ok, true);
  assert.equal(parsed.section, "Acceptance criteria");
  assert.equal(parsed.digest, expected);
});

test("section-hash fails closed on a section the document does not carry", () => {
  const root = seed();
  const result = run(root, [UNIT, "section-hash", "No Such Section"]);
  assert.notEqual(result.code, 0);
  assert.match(result.stderr, /No Such Section/);
  assert.equal(result.stdout.trim(), "");
});

test("section-hash fails closed when the slug resolves to no unit doc", () => {
  const root = seed();
  const result = run(root, ["no-such-unit", "section-hash"]);
  assert.notEqual(result.code, 0);
  assert.match(result.stderr, /no unit doc found/u);
  assert.equal(result.stdout.trim(), "");
});
