/**
 * hook-install.ts — the telemetry pre-commit capture net (issue #1030 S2).
 *
 * The defect this answers is that a settled-run sample leaves memory only when
 * the host is torn down. A long-lived host (a pi-web session between prompts)
 * never tears down, so the telemetry carriers — the `tier-cost` ledger row and
 * the per-session JSONL — sit outside any commit. This hook is the capture net:
 * at commit time it asks the reconstructor to write the two carriers from Pi's
 * own transcripts and stages exactly those two files into the in-flight commit.
 *
 * Five rules, each a case in `tests/telemetry-precommit-hook.test.ts`:
 *
 *  - **Per-clone, opt-in.** Installed into `.git/hooks/pre-commit` only when the
 *    operator asks (`telemetry hook-install`), never at session start and never
 *    by default — the same consent posture the gate's `pre-push` hook keeps.
 *  - **One marker, one owner.** The body carries `HOOK_MARKER`; the installer
 *    refuses to overwrite a foreign hook without `--force`, and is idempotent.
 *  - **Stage the two carriers, never anything else.** A `git add` over the two
 *    declared paths only — a concurrent conversation's staged file stays staged.
 *  - **Idempotent no-op when current.** The reconstructor's own dedup guard
 *    answers `added: 0`; nothing is staged and the commit proceeds untouched.
 *  - **Refuses nested re-entry.** A commit made while this hook is already
 *    running (the marker file `<hook>.in-flight` beside the hook) would run the
 *    reconstructor inside the reconstructor — the #1129 storm. The nested
 *    invocation is reported on stderr and exits 0 without reconstructing; a
 *    marker older than `INFLIGHT_STALE_MS` is a dead holder and is cleared.
 *  - **Best-effort, never a gate.** A reconstructor failure, a missing runtime
 *    or an absent store is reported to stderr and the hook still exits 0.
 */

import fs from "node:fs";
import path from "node:path";
import process from "node:process";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

/** The contract id of the `telemetry-hook-install@1` receipt. */
export const HOOK_INSTALL_CONTRACT_ID = "telemetry-hook-install@1";

/** The marker the installer writes into the body and reads back to recognise its own hook. */
export const HOOK_MARKER = "installed by `agentic-workflow telemetry hook-install`";

/** The carriers the hook stages — the ledger row and the session JSONL. Both
 *  are the `auto` zone (the `session-store` re-classification, owner decision
 *  2026-12-25): the telemetry a change produces is part of that change, so the
 *  capture net stages the store the change produced beside the ledger row. */
export const TELEMETRY_CARRIERS: readonly string[] = Object.freeze([
  "docs/workflow/TIER_COST.md",
  ".pi/.telemetry/sessions.jsonl",
]);

/** The narrow gitignore exception that un-ignores the one JSONL carrier (D1). */
export const JSONL_IGNORE_EXCEPTION = "!.pi/.telemetry/sessions.jsonl";

/** The directory-wide ignore that must be narrowed to a glob for the negation to
 *  take effect: git never descends into an ignored directory, so `.pi/.telemetry/`
 *  has to become `.pi/.telemetry/*` before `!sessions.jsonl` can re-include a file. */
const JSONL_IGNORE_NARROWED = ".pi/.telemetry/*";
const JSONL_IGNORE_DIRECTORY = ".pi/.telemetry/";

/** The in-flight marker's suffix: the guard file lives beside the hook body. */
export const HOOK_INFLIGHT_SUFFIX = ".in-flight";

/** A marker older than this is a dead holder, not a live hook (the run is <1 min). */
export const INFLIGHT_STALE_MS = 300_000;

/** The comment that names the exception's owner when the installer appends it. */
const JSONL_IGNORE_COMMENT = "# 1030: the pre-commit capture net stages this one telemetry carrier; the rest of .pi/.telemetry/ stays ignored.";

const USAGE = `usage: agentic-workflow telemetry hook-install [flags]

Install the telemetry pre-commit hook into this checkout's .git/hooks/pre-commit.
Per-clone and opt-in: a commit made with it installed stages the two telemetry
carriers (docs/workflow/TIER_COST.md and .pi/.telemetry/sessions.jsonl) into the
commit that produced them. The hook never blocks a commit.

--repo <dir>   the checkout to install into (default: cwd)
--force        replace an existing pre-commit hook that is not this one
--help         this block

exit: 0 the receipt answers; 2 a refusal (not a git checkout).
`;

/** A refusal the CLI prints on stderr and the receipt names. */
export class HookInstallRefusal extends Error {}

/** The install receipt (stdout). */
export interface HookInstallReceipt {
  contract: string;
  root: string;
  hook: string;
  status: "installed" | "unchanged" | "replaced";
  gitignore: { path: string; added: string[]; status: "added" | "present" | "absent" };
}

/** Resolve a checkout's hooks directory, or `null` when `root` is not a git checkout. */
export function hooksDirOf(root: string): string | null {
  const result = spawnSync("git", ["-C", root, "rev-parse", "--git-path", "hooks"], { encoding: "utf8" });
  if (result.status !== 0) return null;
  const printed = result.stdout.trim();
  if (printed === "") return null;
  return path.isAbsolute(printed) ? printed : path.resolve(root, printed);
}

/**
 * The hook body: banner, best-effort reconstruct, stage only the two carriers,
 * report on stderr, always exit 0.. The runtime is resolved the same way the
 * gate's hook resolves it — `AGENTIC_WORKFLOW_RUNNER` first, then `bun`, then
 * `node` against the checkout's own crate bin — so a clone that cannot run the
 * crate reports and commits rather than failing.
 */
export function preCommitHookBody(): string {
  return `#!/usr/bin/env bash
# Telemetry capture net (pre-commit) — ${HOOK_MARKER}.
# Owner: docs/features/1030-telemetry-durable-sample-capture/SPEC.md (S2).
#
# At commit time, ask the reconstructor to write the telemetry carriers from
# Pi's own transcripts, then stage them into the commit that produced them:
# the ledger row and the session JSONL (the session-store class, zone auto —
# the telemetry a change produces is part of that change, owner decision
# 2026-12-25). A clean store is a silent no-op. A
# reconstructor failure is reported to stderr and never blocks the commit —
# telemetry is a best-effort signal, not a gate.
#
# Escape hatch (record why in the PR): AGENTIC_WORKFLOW_SKIP_TELEMETRY_HOOK=1
#
# Nested re-entry (issue #1129): a commit made while this hook is already
# running would reconstruct inside the reconstructor and compose one telemetry
# commit per outer commit. The in-flight marker beside the hook refuses that
# second run; a marker older than the patience window is a dead holder.

set -u

if [ "\${AGENTIC_WORKFLOW_SKIP_TELEMETRY_HOOK:-}" = "1" ]; then
  exit 0
fi

root="\$(git rev-parse --show-toplevel 2>/dev/null)" || exit 0
cd "\$root" || exit 0

# Nested re-entry guard: the marker sits beside this hook body. An mtime newer
# than the patience window is a live run, so the nested call refuses; an older
# marker is a dead holder and this run clears it and proceeds.
in_flight="\$0.in-flight"
if [ -e "\$in_flight" ]; then
  now=\$(date +%s)
  then=\$(date -r "\$in_flight" +%s 2>/dev/null) || then=0
  if [ "\$then" != "" ] && [ "\$((now - then))" -lt 300 ]; then
    printf 'telemetry pre-commit: reconstructor already running (in-flight marker %s) — nested re-entry refused\n' "\$in_flight" >&2
    exit 0
  fi
  rm -f "\$in_flight" 2>/dev/null || true
fi
printf '%s\n' "\$\$" > "\$in_flight" 2>/dev/null || true
trap 'rm -f "\$in_flight" 2>/dev/null || true' EXIT

ledger="docs/workflow/TIER_COST.md"
jsonl=".pi/.telemetry/sessions.jsonl"

# Run the reconstructor in-process: one crate entry, no shell pipeline. The
# runtime is bun-first (the runner runtime) with node as the documented fallback;
# either absent leaves the commit untouched and says so.
run_reconstruct() {
  local bin="\$root/packages/agentic-workflow/bin/agentic-workflow.ts"
  local runner="\${AGENTIC_WORKFLOW_RUNNER:-}"
  if [ -n "\$runner" ]; then
    "\$runner" telemetry reconstruct write 2>&1
    return \$?
  fi
  if [ ! -f "\$bin" ]; then
    return 127
  fi
  if command -v bun >/dev/null 2>&1; then
    bun "\$bin" telemetry reconstruct write 2>&1
    return \$?
  fi
  if command -v node >/dev/null 2>&1; then
    node "\$bin" telemetry reconstruct write 2>&1
    return \$?
  fi
  return 127
}

receipt="\$(run_reconstruct)"
status=\$?
if [ "\$status" -ne 0 ]; then
  printf 'telemetry pre-commit: reconstructor exited %s — commit proceeds\\n' "\$status" >&2
  printf '%s\\n' "\$receipt" | head -5 >&2
  exit 0
fi

# The reconstructor names how many rows it added to its destinations. Only when
# a destination gained a row does the hook stage that carrier — the dedup guard
# is the reconstructor's own (added: 0 is the silent no-op).
staged_before="\$(git diff --cached --name-only)"
for path in "\$ledger" "\$jsonl"; do
  if [ -e "\$path" ]; then
    status_out="\$(git status --porcelain -- "\$path" 2>/dev/null)"
    if [ -n "\$status_out" ]; then
      git add -- "\$path" || true
    fi
  fi
done
staged_after="\$(git diff --cached --name-only)"

if [ "\$staged_before" != "\$staged_after" ]; then
  printf 'telemetry pre-commit: staged the telemetry carriers into this commit\\n' >&2
fi
exit 0
`;
}

/**
 * Stage the two carriers that actually changed in `root`, leaving every other
 * path in the index untouched. Answers the list of carriers that were staged.
 * A carrier that does not exist or is unchanged is never staged.
 */
export function stageCarriers(root: string, { env = process.env }: { env?: NodeJS.ProcessEnv } = {}): { staged: string[] } {
  const staged: string[] = [];
  for (const carrier of TELEMETRY_CARRIERS) {
    const absolute = path.join(root, carrier);
    if (!fs.existsSync(absolute)) continue;
    const status = spawnSync("git", ["-C", root, "status", "--porcelain", "--", carrier], { encoding: "utf8", env });
    if (status.status !== 0) continue;
    if (status.stdout.trim() === "") continue;
    const add = spawnSync("git", ["-C", root, "add", "--", carrier], { encoding: "utf8", env });
    if (add.status === 0) staged.push(carrier);
  }
  return { staged };
}

/**
 * Ensure the narrow JSONL gitignore exception is present, additively: an
 * existing line claiming `.pi/.telemetry/sessions.jsonl` (or an un-ignore for it)
 * is left alone. Answers the lines added (`[]` when already claimed).
 */
export function ensureJsonlException(root: string): { path: string; added: string[]; status: "added" | "present" | "absent" } {
  const ignorePath = path.join(root, ".gitignore");
  if (!fs.existsSync(ignorePath)) return { path: ignorePath, added: [], status: "absent" };
  const current = fs.readFileSync(ignorePath, "utf8");
  const lines = current.split("\n");
  if (lines.some((line) => line.trim() === JSONL_IGNORE_EXCEPTION)) {
    return { path: ignorePath, added: [], status: "present" };
  }
  const added: string[] = [];
  // Narrow the directory ignore so git descends far enough for the negation to
  // re-include the one file. A tree that already carries the glob stays as is.
  const narrowed = lines.some((line) => line.trim() === JSONL_IGNORE_NARROWED);
  if (!narrowed && lines.some((line) => line.trim() === JSONL_IGNORE_DIRECTORY)) {
    const rewritten = lines.map((line) => (line.trim() === JSONL_IGNORE_DIRECTORY ? JSONL_IGNORE_NARROWED : line));
    fs.writeFileSync(ignorePath, rewritten.join("\n"));
    added.push(JSONL_IGNORE_NARROWED);
  }
  const suffix = current.endsWith("\n") || current === "" ? "" : "\n";
  const addition = `${suffix}${JSONL_IGNORE_COMMENT}\n${JSONL_IGNORE_EXCEPTION}\n`;
  fs.appendFileSync(ignorePath, addition);
  added.push(JSONL_IGNORE_COMMENT, JSONL_IGNORE_EXCEPTION);
  return { path: ignorePath, added, status: "added" };
}

/** Install (or verify) the pre-commit hook in `root`; returns the receipt. */
export function installPreCommitHook(root: string, { force = false }: { force?: boolean } = {}): HookInstallReceipt {
  const hooks = hooksDirOf(root);
  if (hooks === null) throw new HookInstallRefusal(`${root} is not a git checkout`);
  fs.mkdirSync(hooks, { recursive: true });
  const target = path.join(hooks, "pre-commit");
  const body = preCommitHookBody();
  let status: HookInstallReceipt["status"] = "installed";
  if (fs.existsSync(target)) {
    const current = fs.readFileSync(target, "utf8");
    if (current === body) {
      status = "unchanged";
    } else {
      const foreign = !current.includes(HOOK_MARKER);
      if (foreign && !force) {
        throw new HookInstallRefusal(`${target} exists and is not this hook — re-run with --force to replace it`);
      }
      status = "replaced";
    }
  }
  if (status !== "unchanged") {
    fs.writeFileSync(target, body, { mode: 0o755 });
    fs.chmodSync(target, 0o755);
  }
  const gitignore = ensureJsonlException(root);
  return { contract: HOOK_INSTALL_CONTRACT_ID, root, hook: target, status, gitignore };
}

/** The CLI entry: `telemetry hook-install [--repo <dir>] [--force]`. exit 0 · 2 refused. */
export function main(
  argv: readonly string[],
  {
    cwd = process.cwd(),
    stdout = (text: string) => process.stdout.write(text),
    stderr = (text: string) => process.stderr.write(text),
  }: { cwd?: string; stdout?: (text: string) => void; stderr?: (text: string) => void } = {},
): number {
  let repo = cwd;
  let force = false;
  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg === "--help" || arg === "-h") {
      stdout(USAGE);
      return 0;
    }
    if (arg === "--force") {
      force = true;
      continue;
    }
    if (arg === "--repo") {
      const value = argv[index + 1];
      if (value === undefined || value.startsWith("--")) {
        stderr("RECONSTRUCT REFUSAL — --repo needs a value\n");
        return 2;
      }
      repo = path.resolve(cwd, value);
      index += 1;
      continue;
    }
    stderr(`RECONSTRUCT REFUSAL — unknown flag: ${arg}\n`);
    return 2;
  }
  try {
    const receipt = installPreCommitHook(repo, { force });
    stdout(`${JSON.stringify(receipt, null, 2)}\n`);
    if (receipt.status === "unchanged") stderr(`telemetry hook-install: ${receipt.hook} already installed\n`);
    else stderr(`telemetry hook-install: installed ${receipt.hook}\n`);
    return 0;
  } catch (error) {
    const detail = error instanceof Error ? error.message : String(error);
    stderr(`RECONSTRUCT REFUSAL — ${detail}\n`);
    stdout(`${JSON.stringify({ contract: HOOK_INSTALL_CONTRACT_ID, error: "refusal", detail })}\n`);
    return 2;
  }
}

// Running this module directly is the same command, which keeps a checkout
// usable without the bin (mirrors the reconstruct entry's own tail).
if (import.meta.url === `file://${process.argv[1]}`) process.exit(main(process.argv.slice(2)));
