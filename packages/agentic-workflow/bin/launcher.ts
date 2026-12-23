#!/usr/bin/env node
/**
 * launcher.ts — the published CLI entry emitted as dist/bin/agentic-workflow.js.
 *
 * npm can only point `bin` at a file inside the crate itself, so the shipped
 * entry is this small Node-compatible launcher: it resolves the optional
 * platform package selected by npm/bun for the host (`os`/`cpu`/`libc` filters
 * mean only that package is downloaded), executes its compiled AOT binary with
 * inherited stdio, and falls back to the pure-JS CLI emitted beside it
 * (agentic-workflow-cli.js) when no platform package is installed.
 */

import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
const FALLBACK_CLI = fileURLToPath(new URL("./agentic-workflow-cli.js", import.meta.url));

type Libc = "glibc" | "musl";

function linuxLibc(): Libc {
  let reportHeader = false;
  try {
    const report = (process.report as unknown as { getReport?: () => { header?: { glibcVersionRuntime?: string } } } | undefined)?.getReport?.();
    if (report?.header !== undefined) {
      reportHeader = true;
      if (report.header.glibcVersionRuntime !== undefined) return "glibc";
    }
  } catch {
    /* report unavailable — fall through to the filesystem markers */
  }
  for (const marker of ["/etc/alpine-release", "/lib/ld-musl-x64.so.1", "/lib/ld-musl-aarch64.so.1"]) {
    if (existsSync(marker)) return "musl";
  }
  return reportHeader ? "musl" : "glibc";
}

function platformPackageName(): string {
  const libc = process.platform === "linux" && linuxLibc() === "musl" ? "-musl" : "";
  return `@gtrabanco/agentic-workflow-${process.platform}-${process.arch}${libc}`;
}

function resolvePlatformBinary(): string | null {
  const packageName = platformPackageName();
  let packageJson: string;
  try {
    packageJson = require.resolve(`${packageName}/package.json`);
  } catch {
    return null;
  }
  const binaryName = process.platform === "win32" ? "agentic-workflow.exe" : "agentic-workflow";
  const binary = path.join(path.dirname(packageJson), "bin", binaryName);
  return existsSync(binary) ? binary : null;
}

function run(command: string, args: string[]): never {
  const result = spawnSync(command, args, { stdio: "inherit" });
  if (result.error !== undefined) {
    process.stderr.write(`agentic-workflow: could not execute ${command}: ${result.error.message}\n`);
    process.exit(1);
  }
  if (result.signal !== null) process.kill(process.pid, result.signal);
  process.exit(result.status ?? 1);
}

const args = process.argv.slice(2);
const binary = resolvePlatformBinary();
if (binary !== null) run(binary, args);
run(process.execPath, [FALLBACK_CLI, ...args]);
