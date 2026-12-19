// test-obligation: protects=packages/agentic-workflow/src/shipped-resource.ts,packages/agentic-workflow/src/runner/ceremony/review.ts,packages/agentic-workflow/src/runner/ceremony/unit.ts,packages/agentic-workflow/src/runner/ceremony/plan.ts,packages/agentic-workflow/src/audit-pr-gate/index.ts,packages/agentic-workflow/src/unit-lineage/index.ts,packages/agentic-workflow/src/promise-coherence/index.ts,packages/agentic-workflow/src/forge-read/shim.ts,packages/agentic-workflow/src/doctor/checks.ts obligations=boundary,failure-path

/**
 * aot-compiled-parity.test.ts — unit 1011, the compiled-mode parity of the
 * crate's own seams (review findings F1 and F2).
 *
 * The suite pins the two defects the coherence review proved against the
 * compiled binary, both of them invisible in source mode:
 *
 *   D1 (F1) — `ceremony review topology` read `../catalog.json` through a raw
 *        `new URL(…, import.meta.url)`, which inside the bundle escapes
 *        `$bunfs/root/` and throws the ceremonial `review-topology-catalog-unreadable`
 *        (exit 2) where source mode exits 0. It must resolve through the
 *        shipped-resource helper, so a bundled module URL answers the same
 *        catalog a source module URL answers.
 *   D2 (F2) — the crate's internal self-spawn seams built `argv = [BIN, …]`
 *        from the module-URL bin path. Inside the compiled binary that path is
 *        a virtual `$bunfs` file, so the child reads it as a subcommand and
 *        refuses. The seam must answer the running executable itself when the
 *        process is an embedded entry, and `[runtime, bin]` in source mode —
 *        one resolver, one answer for every seam.
 */

import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { after, before, test } from "node:test";
import { fileURLToPath } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const CRATE = path.resolve(HERE, "..");

let scratch: string;
before(() => {
  scratch = fs.mkdtempSync(path.join(os.tmpdir(), "aot-parity-"));
});
after(() => {
  fs.rmSync(scratch, { recursive: true, force: true });
});

const read = (relative: string): string => fs.readFileSync(path.join(CRATE, relative), "utf8");

/* ------------------------------------------- D1: the topology catalog read */

test("D1: the topology catalog resolves through the shipped-resource helper, not a raw module URL", () => {
  const source = read("src/runner/ceremony/review.ts");
  assert.match(source, /shipped-resource\.ts/u, "the ceremony review module imports the shipped-resource helper");
  assert.equal(
    /new URL\("\.\.\/catalog\.json", import\.meta\.url\)/u.test(source),
    false,
    "the raw bundled-relative URL escapes $bunfs and blocks with review-topology-catalog-unreadable",
  );
});

test("D1: a bundled module URL answers the same catalog a source module URL answers (F1 reproducer)", async () => {
  const { readShippedResource } = await import("../src/shipped-resource.ts");
  // The bundle root carries the catalog under its own basename and nothing else.
  const bundleDir = fs.mkdtempSync(path.join(scratch, "bundle-"));
  const tracker = path.join(CRATE, "src", "runner", "catalog.json");
  fs.copyFileSync(tracker, path.join(bundleDir, "catalog.json"));

  const sourceText = readShippedResource("./catalog.json", { moduleUrl: new URL("../src/runner/unit-route.ts", import.meta.url).href });
  const bundledText = readShippedResource("../catalog.json", { moduleUrl: new URL(`mod.mjs`, `file://${bundleDir}/`).href });
  assert.equal(bundledText, sourceText, "the bundled read answers the tracked catalog byte for byte");
  assert.ok(JSON.parse(bundledText).reviewTopology, "the catalog still carries the reviewTopology declaration the op reads");
});

/* ------------------------------------------- D2: the internal self-spawn seams */

test("D2: no crate seam builds an argv from a module-relative bin path", () => {
  for (const file of [
    "src/audit-pr-gate/index.ts",
    "src/unit-lineage/index.ts",
    "src/promise-coherence/index.ts",
    "src/runner/ceremony/unit.ts",
    "src/runner/ceremony/plan.ts",
  ]) {
    const source = read(file);
    assert.equal(
      /\[BIN\s*,/u.test(source) || /(spawnSync|execFileSync)\(process\.execPath,\s*\[/u.test(source),
      false,
      `${file} spawns the bin path directly instead of through the crate entry resolver`,
    );
    assert.match(source, /crate-entry\.ts/u, `${file} routes its self-spawn through the crate entry resolver`);
  }
});

test("D2: the crate entry resolver names the binary itself when embedded and the script in source mode", async () => {
  const { crateEntryArgv, spawnCrateEntry } = await import("../src/crate-entry.ts");
  const source = crateEntryArgv(["gate-receipt", "verify"], {
    embedded: false,
    execPath: "/usr/bin/bun",
    binPath: "/repo/packages/agentic-workflow/bin/agentic-workflow.ts",
  });
  assert.deepEqual(
    source,
    ["/usr/bin/bun", "/repo/packages/agentic-workflow/bin/agentic-workflow.ts", "gate-receipt", "verify"],
    "source mode keeps the script argv",
  );

  const embedded = crateEntryArgv(["gate-receipt", "verify"], {
    embedded: true,
    execPath: "/tmp/agentic-workflow",
    binPath: "/$bunfs/root/agentic-workflow",
  });
  assert.deepEqual(embedded, ["/tmp/agentic-workflow", "gate-receipt", "verify"], "an embedded entry answers itself, with no script path");

  const seen: { cmd: string; argv: string[]; options: object }[] = [];
  spawnCrateEntry(["unit-route", "--triage", "1011"], {
    spawn: (cmd: string, argv: string[], options: object) => {
      seen.push({ cmd, argv, options });
      return undefined;
    },
    embedded: true,
    execPath: "/tmp/agentic-workflow",
    options: { encoding: "utf8" },
  });
  assert.deepEqual(seen, [
    { cmd: "/tmp/agentic-workflow", argv: ["unit-route", "--triage", "1011"], options: { encoding: "utf8" } },
  ]);
});

test("D2: a compiled binary's argv is refused as a subcommand — the seam's own reproducer", async () => {
  const { crateEntryArgv } = await import("../src/crate-entry.ts");
  // The prepending a source seam does today: `[execPath, embeddedVirtualPath, …]`.
  // Feeding that argv to the compiled binary is what F2 reproduced.
  const embeddedDir = fs.mkdtempSync(path.join(scratch, "bunfs-"));
  const fake = path.join(embeddedDir, "root", "agentic-workflow");
  fs.mkdirSync(path.dirname(fake), { recursive: true });
  fs.writeFileSync(fake, "// an embedded name a script seam would hand to the runtime\n");

  assert.deepEqual(
    crateEntryArgv(["gate-receipt", "verify"], { embedded: true, execPath: "/tmp/agentic-workflow", binPath: fake }),
    ["/tmp/agentic-workflow", "gate-receipt", "verify"],
    "the resolver drops the virtual path instead of handing it to the runtime",
  );
});

test("D2: every seam site carries the entry resolver's argv in its spawn call", () => {
  for (const [file, call] of [
    ["src/audit-pr-gate/index.ts", /crate-entry\.ts/u],
    ["src/unit-lineage/index.ts", /crate-entry\.ts/u],
    ["src/promise-coherence/index.ts", /crate-entry\.ts/u],
    ["src/runner/ceremony/unit.ts", /crate-entry\.ts/u],
    ["src/runner/ceremony/plan.ts", /crate-entry\.ts/u],
  ] as const) {
    assert.match(read(file), call, `${file} routes its self-spawn through the crate entry resolver`);
  }
});
