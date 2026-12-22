#!/usr/bin/env bun
/**
 * telemetry-precommit-hook.ts — a checkout-local door to the telemetry
 * pre-commit capture net (issue #1030 S2).
 *
 * The hook body, the carrier list, the staging half and the installer live once
 * in `packages/agentic-workflow/src/telemetry/hook-install.ts` (the crate owns
 * them, reachable as `runner telemetry hook-install`). This script is only the
 * checkout-local entry the gate's own hook precedent exposes, so a clone can
 * install without a resolved runner binary:
 *
 *   bun scripts/telemetry-precommit-hook.ts --install-hook [--repo <dir>] [--force]
 *
 * It re-exports the crate module's helpers so the sibling suite imports them
 * from one place, and its `main` forwards to the installer.
 */

import path from "node:path";
import process from "node:process";

import {
  HOOK_INSTALL_CONTRACT_ID,
  HOOK_MARKER,
  TELEMETRY_CARRIERS,
  ensureJsonlException,
  hooksDirOf,
  installPreCommitHook,
  preCommitHookBody,
  stageCarriers,
} from "../packages/agentic-workflow/src/telemetry/hook-install.ts";

export {
  HOOK_INSTALL_CONTRACT_ID,
  HOOK_MARKER,
  TELEMETRY_CARRIERS,
  ensureJsonlException,
  hooksDirOf,
  installPreCommitHook,
  preCommitHookBody,
  stageCarriers,
};

/** The CLI entry: `--install-hook [--repo <dir>] [--force]` (mirrors the gate's hook). */
export function main(argv: readonly string[]): number {
  let repo = process.cwd();
  let force = false;
  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg === "--force") {
      force = true;
      continue;
    }
    if (arg === "--repo") {
      const value = argv[index + 1];
      if (value === undefined || value.startsWith("--")) {
        process.stderr.write("RECONSTRUCT REFUSAL — --repo needs a value\n");
        return 2;
      }
      repo = path.resolve(process.cwd(), value);
      index += 1;
      continue;
    }
    if (arg === "--install-hook") continue;
    process.stderr.write(`RECONSTRUCT REFUSAL — unknown flag: ${arg}\n`);
    return 2;
  }
  return installPreCommitHook(repo, { force }) !== undefined ? 0 : 1;
}

if (import.meta.url === `file://${process.argv[1]}`) process.exit(main(process.argv.slice(2)));
