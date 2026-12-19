// test-obligation: protects=packages/agentic-workflow/src/staged-verification/index.ts,packages/agentic-workflow/src/doc/embeddings.ts obligations=boundary,failure-path

/**
 * aot-static-imports.test.mjs — unit 1011 P1 (S2/S3): the two computed dynamic
 * imports that bound the trim analyzer are resolved statically, and the
 * behaviour they carry answers the same way.
 *
 *   - `staged-verification/index.ts` — the gate script module read for its
 *     `STEPS` export when the handshake probe is unavailable;
 *   - `doc/embeddings.ts` — the injected embed transport named by
 *     `AGENTIC_WORKFLOW_DOC_EMBEDDINGS_TRANSPORT`.
 *
 * The cases assert obligations, not implementation:
 *
 *   B1 — the computed-specifier import cannot return in either module (the
 *        negative-capability pin a trim boundary has to hold);
 *   B2 — `readGateSteps` still derives gate steps from a static `STEPS` export
 *        through the literal module graph, and still answers `[]` for a script
 *        that speaks neither handshake.
 *
 * The transport seam's own contract (absence unobservable, missing path
 * refused, factory resolved) is covered in depth by `doc.embed-seam.test.mjs`.
 */

import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { after, before, test } from "node:test";
import { fileURLToPath } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const CRATE = path.resolve(HERE, "..");

const { readGateSteps } = await import("../src/staged-verification/index.ts");

let scratch: string;
before(() => {
  scratch = fs.mkdtempSync(path.join(os.tmpdir(), "aot-static-"));
});
after(() => {
  fs.rmSync(scratch, { recursive: true, force: true });
});

function fixtureGate(body: string): string {
  const root = fs.mkdtempSync(path.join(scratch, "gate-"));
  fs.writeFileSync(path.join(root, "fixture-gate.mjs"), body);
  const g = (...args: string[]) => spawnSync("git", ["-c", "user.email=t@example.com", "-c", "user.name=test", "-c", "commit.gpgsign=false", "-C", root, ...args], { encoding: "utf8" });
  g("init", "-q");
  g("add", "-A");
  g("commit", "-q", "-m", "fixture");
  return root;
}

/* ------------------------------------------------- B1: the trim-boundary pin */

test("B1: neither module builds an import() specifier at runtime", () => {
  for (const file of ["src/staged-verification/index.ts", "src/doc/embeddings.ts"]) {
    const source = fs.readFileSync(path.join(CRATE, file), "utf8");
    assert.equal(/import\s*\(\s*[`"'][^`"']*\$\{/u.test(source), false, `${file} still carries a computed dynamic import() specifier (a trim boundary)`);
    assert.equal(/import\s*\(\s*pathToFileURL\(/u.test(source), false, `${file} still builds its import() specifier through pathToFileURL() (a computed boundary)`);
  }
});

/* --------------------------------- B2: readGateSteps reads a static STEPS export */

test("B2: readGateSteps reads the static STEPS export of a gate script through the literal module graph", async () => {
  const root = fixtureGate(`export const STEPS = [{ id: "root-suite" }, { id: "docs" }];\nprocess.exit(0);\n`);
  assert.deepEqual(await readGateSteps(root, "fixture-gate.mjs"), ["root-suite", "docs"]);
});

test("B2: readGateSteps answers [] for a gate script that speaks neither handshake nor STEPS", async () => {
  const root = fixtureGate(`process.exit(0);\n`);
  assert.deepEqual(await readGateSteps(root, "fixture-gate.mjs"), []);
});
