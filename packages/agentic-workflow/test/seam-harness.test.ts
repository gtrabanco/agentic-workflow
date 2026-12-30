#!/usr/bin/env node
// test-obligation: protects=packages/agentic-workflow/test/seam-harness.ts obligations=contract,failure-path,boundary

/**
 * seam-harness.test.ts — the contract of the shared in-process seam helper
 * (issue #1169, lever 2).
 *
 * The 14 `*-inprocess.test.ts` suites each carried their own copy of the same
 * swap/restore contract: bind the original process boundaries, override
 * stdout/stderr/exit, restore them in a `finally`, and join the captured
 * bytes. This suite pins that contract once, on the helper the 14 import:
 *
 *   - `captureSeam` captures stdout/stderr bytes and reports the exit code a
 *     call's `process.exit(n)` carried, restoring every boundary in `finally`;
 *   - a genuine throw still propagates (only the exit sentinel is swallowed)
 *     and the boundaries are restored on that path too;
 *   - `captureSeamSync` is the synchronous form of the same contract;
 *   - `sink` is the io-object form the `run(argv, io)` seam takes;
 *   - an optional `cwd` is applied for the call and restored after.
 */

import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { test } from "node:test";

import { captureSeam, captureSeamSync, sink } from "./seam-harness.ts";

const scratch = fs.mkdtempSync(path.join(os.tmpdir(), "seam-harness-"));
test.after(() => fs.rmSync(scratch, { recursive: true, force: true }));

const realStdout = process.stdout.write;
const realStderr = process.stderr.write;
const realExit = process.exit;

test("captureSeam: captures both streams, reports the exit code and restores the boundaries", async () => {
  const result = await captureSeam(() => {
    process.stdout.write("out bytes");
    process.stderr.write("err bytes");
    process.exit(7);
  });
  assert.equal(result.code, 7);
  assert.equal(result.stdout, "out bytes");
  assert.equal(result.stderr, "err bytes");
  assert.equal(process.stdout.write, realStdout, "stdout.write is restored");
  assert.equal(process.stderr.write, realStderr, "stderr.write is restored");
  assert.equal(process.exit, realExit, "process.exit is restored");
});

test("captureSeam: a process.exit(n) inside the call becomes the returned code, never a host exit", async () => {
  const result = await captureSeam(() => {
    process.exit(3);
  });
  assert.equal(result.code, 3);
  assert.equal(process.exit, realExit);
});

test("captureSeam: a genuine throw propagates and the boundaries are restored", async () => {
  await assert.rejects(
    () =>
      captureSeam(() => {
        throw new Error("boom");
      }),
    /boom/u,
  );
  assert.equal(process.stdout.write, realStdout);
  assert.equal(process.stderr.write, realStderr);
  assert.equal(process.exit, realExit);
});

test("captureSeam: an async call is awaited before the boundaries are restored", async () => {
  const result = await captureSeam(async () => {
    await Promise.resolve();
    process.stdout.write("async out");
  });
  assert.equal(result.stdout, "async out");
  assert.equal(result.code, 0, "a call that never exits answers code 0");
  assert.equal(process.stdout.write, realStdout);
});

test("captureSeam: a cwd is applied for the call and restored afterwards", async () => {
  const before = process.cwd();
  const dir = fs.mkdtempSync(path.join(scratch, "cwd-"));
  const result = await captureSeam(() => process.cwd(), { cwd: dir });
  assert.equal(result.stdout, "");
  assert.equal(result.code, 0, "a call that never exits answers code 0");
  assert.equal(process.cwd(), before, "the host cwd is restored");
  assert.ok(fs.statSync(dir).isDirectory());
});

test("captureSeamSync: the synchronous form swaps and restores the same boundaries", () => {
  const result = captureSeamSync(() => {
    process.stdout.write("sync out");
    process.stderr.write("sync err");
    process.exit(5);
  });
  assert.equal(result.code, 5);
  assert.equal(result.stdout, "sync out");
  assert.equal(result.stderr, "sync err");
  assert.equal(process.stdout.write, realStdout);
  assert.equal(process.stderr.write, realStderr);
  assert.equal(process.exit, realExit);
});

test("captureSeam: the raw signals distinguish an explicit exit from a returned status", async () => {
  const exited = await captureSeam(() => {
    process.exit(4);
  });
  assert.equal(exited.exit, 4, "a process.exit(n) call is named on `exit`");
  assert.equal(exited.exitCode, 0, "a process.exit never sets process.exitCode");
  const returned = await captureSeam(() => 9);
  assert.equal(returned.exit, null, "a call that never exited carries no exit signal");
  assert.equal(returned.code, 9, "a returned number is the resolved code");
});

test("sink: an io object captures writes and joins them", () => {
  const captured = sink();
  captured.io.stdout.write("a");
  captured.io.stdout.write("b");
  captured.io.stderr.write("e");
  assert.equal(captured.out(), "ab");
  assert.equal(captured.err(), "e");
});

test("captureSeam: a non-zero process.exitCode the call left behind never leaks onto the host process", () => {
  // A fresh process starts with `process.exitCode` undefined, and bun keeps the
  // previous value when assigned undefined — so the restore must coerce an
  // absent prior code to 0 instead of restoring `undefined`. Checked in a child
  // process because the leak only shows on a process whose code was never set.
  const helper = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "seam-harness.ts");
  const result = spawnSync(
    process.execPath,
    ["-e", `import { captureSeam } from ${JSON.stringify(helper)}; await captureSeam(() => { process.exitCode = 4; });`],
    { encoding: "utf8" },
  );
  assert.equal(result.status, 0, `the host exit code is restored, not left at the call's value (${result.stderr})`);
});
