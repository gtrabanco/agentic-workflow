// test-obligation: protects=packages/pi-agentic-workflow/prompts obligations=contract,distribution-contract,convention

/**
 * prompt-templates.test.mjs — the minimal authoring mode ships as two prompt
 * templates (issue #890 S2).
 *
 * The mode existed only in the owner's host prompt directory, so a fresh clone,
 * a contributor and a target project inherited nothing from it. Shipping them as
 * package resources makes three claims checkable here, and each one has a
 * failure the host produces silently:
 *
 *   - **the reader accepts them.** The host parses a prompt template's
 *     frontmatter with YAML, so an unquoted `[a, b]` `argument-hint:` is a flow
 *     sequence and the whole template is rejected — the #726 class this
 *     repository already paid for once in skills/.
 *   - **the manifest ships them.** A resource root the `pi` manifest does not
 *     declare is an install that never sees the command, and a root missing
 *     from `files` is declared but absent from the tarball.
 *   - **the contract survives an edit.** The issue names the frozen halves as
 *     the templates' source of truth (the apply shape's ledger freeze and
 *     correction bounds; the review shape's read-only limits and its receipt),
 *     so a rewrite that drops them is a defect, not a wording preference.
 */

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { join, resolve } from "node:path";
import { parse as parseYaml } from "yaml";

const PKG_DIR = resolve(import.meta.dirname, "..");
const PROMPTS = join(PKG_DIR, "prompts");
const MANIFEST = JSON.parse(readFileSync(join(PKG_DIR, "package.json"), "utf8"));

/** The two commands the issue promotes, in the order it names them. */
const EXPECTED = ["aw-local-apply", "aw-local-review"];

/** The host's own extraction: strip a BOM, normalize newlines, take the first fence. */
export function frontmatterOf(text) {
  const normalized = text.replace(/^\uFEFF/u, "").replace(/\r\n/gu, "\n").replace(/\r/gu, "\n");
  if (!normalized.startsWith("---")) return null;
  const end = normalized.indexOf("\n---", 3);
  return end === -1 ? null : normalized.slice(4, end);
}

const read = (name) => readFileSync(join(PROMPTS, `${name}.md`), "utf8");
const templates = () => readdirSync(PROMPTS).filter((file) => file.endsWith(".md")).map((file) => file.slice(0, -3)).sort();

test("S2: the package ships exactly the two templates the issue names", () => {
  assert.deepEqual(templates(), [...EXPECTED].sort(), "a stray prompt file is a command nobody documented");
});

for (const name of EXPECTED) {
  test(`S2: /${name} parses through the host reader`, () => {
    const block = frontmatterOf(read(name));
    assert.notEqual(block, null, `${name}: no frontmatter fence`);
    const meta = parseYaml(block);
    assert.equal(typeof meta.description, "string", `${name}: description is the completion text and must be a string`);
    assert.ok(meta.description.trim().length > 20, `${name}: the description must say what the command is for`);
    // The failure the host produces is silence: a flow sequence rejects the file.
    assert.equal(typeof meta["argument-hint"], "string", `${name}: argument-hint must be a YAML string, never a sequence`);
    assert.match(meta["argument-hint"], /[[<]/u, `${name}: the hint names its arguments`);
  });

  test(`S2: /${name} forwards the caller's words verbatim`, () => {
    assert.match(read(name), /\$ARGUMENTS/u, `${name}: the template must consume the invocation's arguments`);
  });
}

test("S2: the manifest declares the resource root and the tarball carries it", () => {
  assert.deepEqual(MANIFEST.pi?.prompts, ["./prompts/*.md"], "pi.prompts is the resource root the host loads");
  assert.ok(
    (MANIFEST.files ?? []).includes("prompts"),
    "a resource root missing from `files` is declared but never packed",
  );
});

test("S2: the apply shape keeps its frozen ledger and its correction bounds", () => {
  const text = read("aw-local-apply");
  for (const heading of [
    "## 5. Freeze the planning ledgers before the first line of code",
    "## 6. Implement test-first, differential, in slices",
    "## 8. Verify like a writer, hand off like one",
    "## 9. Correction bounds (hard)",
  ]) {
    assert.ok(text.includes(heading), `the apply contract lost "${heading}"`);
  }
});

test("S2: the review shape keeps its read-only limits and its receipt", () => {
  const text = read("aw-local-review");
  for (const marker of [
    "strictly read-only",
    "no `git commit`, no `git push`",
    "EXTERNAL VERIFY — base:",
    "Blocker** = a change-caused defect",
  ]) {
    assert.ok(text.includes(marker), `the review contract lost "${marker}"`);
  }
});

test("S2: neither template names a runner launcher — pi resolves the command symbolically", () => {
  const INVOCATION = /(?:bunx|npx(?:\s+--yes)?|pnpm\s+dlx)\s+@gtrabanco\/agentic-workflow/u;
  for (const name of EXPECTED) {
    assert.doesNotMatch(read(name), INVOCATION, `${name} must cite \`runner <subcommand>\`, never a launcher`);
  }
});
