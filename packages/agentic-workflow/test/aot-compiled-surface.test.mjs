// test-obligation: protects=packages/agentic-workflow/src/doc/sqlite.mjs,packages/agentic-workflow/bin/agentic-workflow.mjs,packages/agentic-workflow/src/writer/shared-merge.mjs,packages/agentic-workflow/src/telemetry/merge-install.mjs,packages/agentic-workflow/src/docs-generated-merge/index.mjs obligations=boundary,failure-path

/**
 * aot-compiled-surface.test.mjs — unit 1011 P2 (S2/S3/S7): the compiled surface
 * of the runner crate is bun-only, entry-detected by `import.meta.main`, and
 * arms hooks against the running executable.
 *
 * The behaviour under test is what the compiled binary must keep true:
 *
 *   C1 — the sqlite adapter is bun-only: no `node:sqlite` branch, no
 *        `runtimeName()` export, and `openDatabase` answers the bun handle;
 *   C2 — main-detection uses `import.meta.main`: the argv-resolve pattern
 *        cannot return, and the crate bin answers a real subcommand when it is
 *        reached through a symlink (#1015's defect: silent exit 0 there);
 *   C3 — the merge hook line names the executable that installed it
 *        (`process.execPath`), not a script path.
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
const BIN = path.join(CRATE, "bin", "agentic-workflow.mjs");

let scratch;
before(() => {
  scratch = fs.mkdtempSync(path.join(os.tmpdir(), "aot-compiled-"));
});
after(() => {
  fs.rmSync(scratch, { recursive: true, force: true });
});

const read = (relative) => fs.readFileSync(path.join(CRATE, relative), "utf8");

/* ------------------------------------------- C1: the sqlite adapter is bun-only */

test("C1: the sqlite adapter carries no node:sqlite branch and no runtimeName export", () => {
  const source = read("src/doc/sqlite.mjs");
  assert.equal(/node:sqlite/u.test(source), false, "the node:sqlite branch is deleted (IR6: no compat leg)");
  assert.equal(/runtimeName/u.test(source), false, "runtimeName() is deleted with the dual-runtime leg");
  assert.match(source, /bun:sqlite/u, "the bun adapter is the one path left");
});

test("C1: openDatabase answers a bun handle for :memory: and runs FTS5", async () => {
  const { openDatabase } = await import("../src/doc/sqlite.mjs");
  const { db, kind } = await openDatabase(":memory:");
  assert.equal(kind, "bun", "the compiled surface is bun-only");
  db.exec("create virtual table t using fts5(doc)");
  db.close();
});

/* ---------------------------------------- C2: entry detection is import.meta.main */

test("C2: the argv-resolve main-detection pattern cannot return", () => {
  const source = read("bin/agentic-workflow.mjs");
  assert.equal(
    /resolve\s*\(\s*process\.argv\[1\]\s*\)\s*===\s*fileURLToPath\s*\(\s*import\.meta\.url\s*\)/u.test(source),
    false,
    "the argv-resolve guard is the #1015 defect site and is deleted",
  );
  assert.match(source, /import\.meta\.main/u, "entry detection reads import.meta.main");
});

test("C2: the module answers as a program when reached through a symlinked install path (#1015)", async () => {
  // #1015's defect: the guard compared `resolve(argv[1])` against the module's
  // own URL, so a symlinked install path stopped matching and the CLI exited 0
  // printing nothing. The entry decision is `import.meta.main` — the runtime's
  // own answer — so this import cannot turn the program on, and a spawned
  // program entry turns on regardless of how its path was reached.
  const { run } = await import(path.join(CRATE, "bin", "agentic-workflow.mjs"));
  assert.equal(typeof run, "function", "the in-process seam stays exported");

  const dir = fs.mkdtempSync(path.join(scratch, "bin-"));
  const linked = path.join(dir, "agentic-workflow");
  fs.symlinkSync(BIN, linked);
  const answer = spawnSync(process.execPath, [linked, "--help"], {
    cwd: dir,
    env: { ...process.env, HOME: dir },
    encoding: "utf8",
  });
  assert.equal(answer.status, 0, `--help exits 0: ${answer.stderr}`);
  assert.match(answer.stdout, /universal CLI|agentic-workflow/u, "--help answers its grammar through the symlink");
});

/* ---------------------------------------------- C3: hooks arm the running executable */

test("C3: the merge driver line names the executable that installed it, not a script path", () => {
  const source = read("src/writer/shared-merge.mjs");
  assert.match(source, /process\.execPath/u, "the armed hook invokes the running executable (D3)");
  assert.equal(
    /command -v bun\b/u.test(source),
    false,
    "the armed line no longer resolves a runtime from PATH",
  );
});

test("C3: driverCommand names the executable, not a script the runtime has to start", async () => {
  const { driverCommand } = await import("../src/writer/shared-merge.mjs");
  const line = driverCommand(path.join(CRATE, "..", ".."), "roadmap");
  assert.ok(
    line.startsWith(`${JSON.stringify(process.execPath)} `) || line.includes(`${process.execPath} `),
    `the armed line starts with the executable that installed it: ${line}`,
  );
  assert.match(line, /%O %A %B %L "%P"$/u, "the git placeholders survive the rewrite");
});

/* --------------------------------------- C4: the crate's digest is a static edge */

test("C4: the crate's digest adapter is a static node:crypto edge, not the duck-typed lookup", () => {
  const source = read("src/digest.mjs");
  assert.match(source, /from "node:crypto"/u, "the static import is a literal module edge the trim analyzer keeps");
  assert.equal(/getBuiltinModule/u.test(source), false, "no duck-typed builtin lookup on the compiled surface");
});

test("C4: the three crate sites digest through the static adapter and agree with a reference", async () => {
  const { sha256HexSync } = await import("../src/digest.mjs");
  const { createHash } = await import("node:crypto");
  const reference = createHash("sha256").update("abc", "utf8").digest("hex");
  assert.equal(sha256HexSync("abc"), reference);
  for (const file of [
    "src/scope-manifest/index.mjs",
    "src/repair-receipt/index.mjs",
    "src/runner/sensors/workflow-status.mjs",
  ]) {
    assert.match(read(file), /digest\.mjs/u, `${file} digests through the crate's static adapter`);
  }
});

/* ------------------------------------------- C5: shipped resources in both modes */

test("C5: readShippedResource answers the source-relative path and falls back to the bundle name", async () => {
  const { readShippedResource } = await import("../src/shipped-resource.mjs");
  const moduleUrl = new URL("../src/doctor/checks.mjs", import.meta.url).href;
  const text = readShippedResource("../../package.json", { moduleUrl });
  assert.equal(JSON.parse(text).name, "@gtrabanco/agentic-workflow", "source mode answers the crate manifest");

  // Bundle mode: the source-relative path does not exist there, so the helper
  // answers the file by its own name next to the bundled module.
  const bundleDir = fs.mkdtempSync(path.join(scratch, "bundle-"));
  fs.writeFileSync(path.join(bundleDir, "package.json"), text);
  const bundledUrl = new URL("mod.mjs", `file://${bundleDir}/`).href;
  assert.equal(readShippedResource("../../package.json", { moduleUrl: bundledUrl }), text);
});

test("C5: the crate reads its catalog, crate version and README through the shipped-resource helper", () => {
  for (const file of ["src/doctor/doctor.mjs", "src/doctor/checks.mjs", "src/runner/resolve.mjs", "src/runner/unit-route.mjs"]) {
    assert.match(read(file), /shipped-resource\.mjs/u, `${file} routes its shipped resource through the helper`);
  }
});
