/**
 * docs-generated-merge — the merge driver `.gitattributes` names for the
 * generated projection, plus the one command that arms it in a checkout (fix
 * #420).
 *
 * Why a driver: `docs/generated/**` is a pure function of the tree
 * (`runner docs-generate`, feature 396), and since fix #507 the roadmap
 * index's tables are too, so a line-level merge of two regenerations is never a
 * real conflict — each side is *some* tree's
 * rendering, and neither is the merged tree's.
 *
 * The **100 % surface is gone at the source**: the pages no longer carry a count
 * that every regeneration rewrites (unit 420 S7), which is what made two
 * concurrent regenerations collide every single time (4 hunks in each measured
 * merge, #418 and #419). What remains is the residual case — two branches that
 * insert a row at the same position in the same sorted table — and this driver
 * is the net for it. It is therefore optional: `docs/generated/` merges cleanly
 * on an unarmed clone, and the gate's `docs-generated-projection` step keeps a
 * mechanically-resolved projection from lying either way.
 *
 * What the driver answers: the incoming side, byte for byte — the same answer
 * `git checkout --theirs` gives for a generated file, said once instead of in
 * every contributor's muscle memory. The branch's own rows come back on the
 * next regeneration, because they are derived from sources that merged on
 * their own — for the roadmap index, the unit folders the merge already carried.
 *
 * Why that cannot lie: the merge is not where the projection's truth is
 * decided. The local gate's `docs-generated-projection` step runs
 * `docs-generate --check` on every push, so a projection that no longer
 * matches its sources refuses before it is published.
 *
 * Fail closed: a path outside the declared projection directory, an unreadable
 * input and a refused install all exit non-zero and leave the conflict in
 * place — a driver that guesses is worse than a marker.
 *
 * Usage
 *   agentic-workflow docs-generated-merge --install [--repo <dir>]
 *   agentic-workflow docs-generated-merge <base> <ours> <theirs> [marker-size] [path]
 *
 * The armed driver line names an *entry file* git can run, never this module
 * (`bin/docs-generated-merge.mjs` by default, or the caller's own path when a
 * project ships its own entry).
 *
 * `.gitattributes` supplies the second form: git expands `%O %A %B %L %P` into
 * it. The projection directory is never restated here — it is read from the
 * guide's `Docs site` block through `runner docs-generate`, which owns it.
 *
 * exit: 0 the file is resolved; 1 the merge is left conflicted (fail closed);
 * 2 a usage error or a refused install.
 */

import fs from "node:fs";
import path from "node:path";
import process from "node:process";
import { spawnSync } from "node:child_process";
import type { SpawnSyncReturns } from "node:child_process";
import { fileURLToPath } from "node:url";

import { parseDocsSiteBlock, projectionDir } from "../docs-generate/index.mjs";
import { ROADMAP_DOCUMENT } from "../index-document.ts";

/** The package's own runnable entry: what an armed checkout names by default. */
const DEFAULT_ENTRY = fileURLToPath(new URL("../../bin/docs-generated-merge.mjs", import.meta.url));
const GUIDE = "AGENTS.md";
const REFUSAL = "DOCS GENERATED MERGE REFUSAL —";

/** The driver's key in `.gitattributes` and in the checkout's git config. */
export const DRIVER = "docs-generated";

/** The options `main` accepts. */
export interface DocsGeneratedMergeOptions {
  entry?: string;
  root?: string;
  [key: string]: unknown;
}

/** The surfaces the driver answers for: the declared projection plus the roadmap index. */
export function coveredSurfaces(root: string): string[] {
  return [coveredPrefix(root), ROADMAP_DOCUMENT];
}

const USAGE = [
  "usage: agentic-workflow docs-generated-merge --install [--repo <dir>]",
  "       agentic-workflow docs-generated-merge <base> <ours> <theirs> [marker-size] [path]",
].join("\n");

function refuse(message: string, code: number): never {
  process.stderr.write(`${REFUSAL} ${message}\n`);
  if (code === 2) process.stderr.write(`${USAGE}\n`);
  process.exit(code);
}

function git(root: string, args: string[]): SpawnSyncReturns<string> {
  return spawnSync("git", args, { cwd: root, encoding: "utf8" });
}

/** The projection directory a checkout declares, relative to that root. */
export function coveredPrefix(root: string): string {
  const guide = path.join(root, GUIDE);
  const text = fs.existsSync(guide) ? fs.readFileSync(guide, "utf8") : "";
  return projectionDir(parseDocsSiteBlock(text)) as string;
}

/**
 * The driver line git runs (D3, unit 1011): the running executable, quoted,
 * then — only when that executable is a runtime and not the crate itself —
 * the entry file it has to start. A compiled binary needs no entry argument
 * (`bun compile` makes `process.execPath` the crate); a script install still
 * runs `bun` over the entry. One shape, both modes.
 */
export function driverCommand(root: string, entry: string = DEFAULT_ENTRY): string {
  void root;
  const executable = JSON.stringify(process.execPath);
  const self = process.execPath.endsWith("node") || process.execPath.endsWith("bun") ? ` ${JSON.stringify(entry)}` : "";
  return `${executable}${self} %O %A %B %L "%P"`;
}

/** `--install`: write the two config keys, writing only the ones that differ. */
function install(root: string, entry: string = DEFAULT_ENTRY): never {
  if (git(root, ["rev-parse", "--git-dir"]).status !== 0) refuse(`${root} is not a git checkout`, 2);
  const prefix = coveredPrefix(root);
  const wanted: [string, string][] = [
    ["name", `the ${prefix} projection (regenerate with runner docs-generate)`],
    ["driver", driverCommand(root, entry)],
  ];
  const lines = [`docs-generated-merge — ${prefix}/** + ${ROADMAP_DOCUMENT}`];
  for (const [key, value] of wanted) {
    const setting = `merge.${DRIVER}.${key}`;
    const current = git(root, ["config", "--local", "--get", setting]);
    const armed = current.status === 0 && current.stdout.trim() === value;
    if (!armed) {
      const written = git(root, ["config", "--local", setting, value]);
      if (written.status !== 0) refuse(`git config ${setting} failed — ${written.stderr.trim()}`, 1);
    }
    lines.push(`${key} — ${armed ? "unchanged" : "written"}: ${value}`);
  }
  lines.push("verdict: PASS");
  process.stdout.write(`${lines.join("\n")}\n`);
  process.exit(0);
}

/**
 * The path git handed this driver, unquoted. `%P` arrives shell-quoted whenever
 * git had to quote it (`'docs/generated/index.md'`), which is the form the
 * merge driver integration actually produces.
 */
function namedPath(value: string): string {
  const trimmed = value.trim();
  const quote = trimmed[0];
  const bare =
    trimmed.length > 1 && (quote === "'" || quote === '"') && trimmed.endsWith(quote)
      ? trimmed.slice(1, -1)
      : trimmed;
  return bare.split(path.sep).join("/").replace(/^\.\//, "");
}

/** The merge-driver form: resolve one conflicted projection path. */
function resolve(argv: string[]): never {
  const [, ours, theirs, , relPath] = argv;
  const root = process.cwd();
  const prefix = coveredPrefix(root);
  if (relPath !== undefined) {
    const named = namedPath(relPath);
    const covered = named === ROADMAP_DOCUMENT || named === prefix || named.startsWith(`${prefix}/`);
    if (!covered) {
      refuse(
        `${named} is outside the generated surfaces (${prefix}/**, ${ROADMAP_DOCUMENT}) — this driver never resolves a hand-written file`,
        1,
      );
    }
  }
  let incoming: Buffer;
  try {
    incoming = fs.readFileSync(theirs as string);
  } catch (error) {
    const err = error as Error;
    refuse(`cannot read the incoming side ${theirs} — ${err.message}`, 1);
  }
  const staging = `${ours}.docs-generated-merge`;
  try {
    fs.writeFileSync(staging, incoming);
    fs.renameSync(staging, ours as string);
  } catch (error) {
    const err = error as Error;
    refuse(`cannot write ${ours} — ${err.message}`, 1);
  }
  process.stderr.write(
    `docs-generated-merge: ${relPath ?? ours} resolved to the incoming projection — run \`runner docs-generate\`\n`,
  );
  process.exit(0);
}

export function main(argv: string[] = process.argv.slice(2), options: DocsGeneratedMergeOptions = {}): void {
  const entry = options.entry ?? DEFAULT_ENTRY;
  if (argv[0] === "--install") {
    let root = path.resolve(typeof options.root === "string" ? options.root : process.cwd());
    for (let index = 1; index < argv.length; index += 1) {
      const arg = argv[index];
      if (arg !== "--repo") refuse(`unknown argument ${arg}`, 2);
      const value = argv[index + 1];
      if (value === undefined) refuse("--repo needs a directory", 2);
      root = path.resolve(value);
      index += 1;
    }
    install(root, entry);
    return;
  }
  if (argv.length === 0) refuse("no merge targets — git supplies %O %A %B %L %P, or pass --install", 2);
  if (argv[0].startsWith("-")) refuse(`unknown argument ${argv[0]}`, 2);
  if (argv.length < 3) refuse(`${argv.length} argument(s) — a merge driver needs base, ours and theirs`, 2);
  if (argv.length > 5) refuse(`${argv.length} arguments — at most base, ours, theirs, marker size and path`, 2);
  resolve(argv);
}
