// test-obligation: protects=packages/agentic-workflow/src/config/store.ts obligations=failure-path,contract

// config-writer-guard.test.mjs — the config writer refuses bytes that do not parse (issue #915 S3).
//
// Every config write this crate performs lands in `store.mjs`'s writer: `config
// init`'s template, `config set`/`reset`'s document, `config default`'s
// materialization, `config validate --sanitize`'s salvage. A renderer bug that
// emitted an unbalanced object used to reach the disk and leave every later
// read refusing a file the tool itself wrote — the montra-hr failure shape. The
// writer now re-parses what it is about to write and refuses, leaving the
// existing bytes untouched; the valid renders still land.

import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";

import { createConfigApi, renderInitTemplate } from "../src/config/api.ts";
import { readConfigDocument, writeConfigDocument, writeConfigText } from "../src/config/store.ts";

/** One throwaway project root, removed by the caller. */
function scratch() {
  const root = mkdtempSync(join(tmpdir(), "aw-config-writer-"));
  return { root, cleanup: () => rmSync(root, { recursive: true, force: true }) };
}

test("W1: a text that does not parse is refused, typed, and the file keeps its bytes (S3)", async () => {
  const { root, cleanup } = scratch();
  try {
    const file = join(root, "pi-agentic-workflow.json");
    writeConfigDocument(file, { onSettle: "restore" });
    const before = readFileSync(file, "utf8");

    const { ConfigError } = await import("../src/config/errors.ts");
    assert.throws(
      () => writeConfigText(file, '{\n  "onSettle": "restore"\n'),
      (error) => error instanceof ConfigError && error.code === "RENDER" && /does not parse/u.test(error.message),
      "the refusal is the typed error the config CLI catches, not a stack trace",
    );
    assert.equal(readFileSync(file, "utf8"), before, "a refused write leaves the operator's bytes alone");
  } finally {
    cleanup();
  }
});

test("W2: every rendered document still parses after the write (contract)", () => {
  const { root, cleanup } = scratch();
  try {
    const file = join(root, "pi-agentic-workflow.json");
    writeConfigDocument(file, {
      default: { model: "anthropic/claude-opus-4-5", thinking: "high" },
      commands: { "unit-lane": { model: ["anthropic/claude-sonnet-4-5", "openai/gpt-5.2"] } },
      profileOrder: ["work", "cheap"],
    });
    assert.deepEqual(readConfigDocument(file).issues, []);
    assert.equal((readConfigDocument(file).value as { commands: Record<string, { model: unknown[] }> }).commands["unit-lane"].model.length, 2);
  } finally {
    cleanup();
  }
});

test("W3: the init template is a valid JSON5 document (regression)", () => {
  const { root, cleanup } = scratch();
  try {
    const api = createConfigApi({ projectDir: root, globalDir: join(root, "agent") });
    const receipt = api.init("project");
    assert.equal(receipt.created, true);
    assert.deepEqual(readConfigDocument(receipt.path).issues, [], "the template the operator receives parses");
    assert.equal((readConfigDocument(receipt.path).value as { logSession?: unknown }).logSession === undefined, true, "every value starts commented out");
    assert.match(renderInitTemplate(), /agentic-workflow config/u);
  } finally {
    cleanup();
  }
});
