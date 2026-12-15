// bundle-template.mjs — stage the repository's canonical `template/` scaffold
// into the crate for packing (issue #996, option A).
//
// The shipped `single-repo-leaks` census resolves the product root by looking
// for a `template/` scaffold and refuses when none exists. In a consumer
// install the crate's own directory is the product root, and npm's `files`
// whitelist can only name paths inside the package directory — so the scaffold
// is staged here at pack time from the repository root, exactly the pi
// package's `bundle-skills.mjs` pattern: build output, gitignored, wiped and
// rebuilt rather than merged into, and removed again by `postpack`.
//
// Lifecycle (package.json): `prepack` stages it for `npm pack`/`npm publish`,
// `postpack` removes it, and the canary publish job (which runs with
// `--ignore-scripts`) calls the same script explicitly before publishing.
//
// Usage
//   bun scripts/bundle-template.mjs            (stage the scaffold)
//   bun scripts/bundle-template.mjs --clean    (remove the staged copy)
//   (node fallback, same argv)

import { cpSync, existsSync, readdirSync, rmSync, statSync } from "node:fs";
import { dirname, join, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

/** VCS and install noise the scaffold never ships. */
const SKIP_PARTS = new Set([".git", "node_modules"]);

/**
 * Every file under `root`, repo-relative and sorted, skipping VCS/install noise.
 * @param {string} root
 * @returns {string[]}
 */
export function listTemplateFiles(root) {
  const base = resolve(root);
  const rows = [];
  const walk = (dir) => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      if (SKIP_PARTS.has(entry.name)) continue;
      const full = join(dir, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (entry.isFile()) rows.push(relative(base, full).split(sep).join("/"));
    }
  };
  if (existsSync(base) && statSync(base).isDirectory()) walk(base);
  return rows.sort();
}

/**
 * Wipe and restage the scaffold from `sourceDir` into `targetDir`.
 * @param {{ sourceDir: string, targetDir: string }} options
 * @returns {{ files: number }}
 */
export function bundleTemplate({ sourceDir, targetDir }) {
  const source = resolve(sourceDir);
  const target = resolve(targetDir);
  if (!existsSync(source) || !statSync(source).isDirectory()) {
    throw new Error(`template source is not a directory: ${source}`);
  }
  rmSync(target, { recursive: true, force: true });
  cpSync(source, target, {
    recursive: true,
    force: true,
    filter: (src) => {
      const rel = relative(source, src);
      if (rel === "") return true;
      return !rel.split(/[\\/]/).some((part) => SKIP_PARTS.has(part));
    },
  });
  return { files: listTemplateFiles(target).length };
}

/**
 * Remove the staged scaffold. `postpack` runs this; an absent directory is not
 * an error.
 * @param {{ targetDir: string }} options
 */
export function cleanTemplate({ targetDir }) {
  rmSync(resolve(targetDir), { recursive: true, force: true });
}

const invokedDirectly = process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (invokedDirectly) {
  const packageDir = dirname(dirname(fileURLToPath(import.meta.url)));
  const dirs = {
    sourceDir: join(packageDir, "..", "..", "template"),
    targetDir: join(packageDir, "template"),
  };
  const unknown = process.argv.slice(2).filter((arg) => arg !== "--clean");
  if (unknown.length > 0) {
    process.stderr.write(`bundle-template: unknown argument ${unknown[0]}\nusage: bundle-template.mjs [--clean]\n`);
    process.exit(2);
  }
  if (process.argv.includes("--clean")) {
    cleanTemplate(dirs);
    console.log("removed the staged template scaffold (git holds the canonical template/ tree)");
  } else {
    const result = bundleTemplate(dirs);
    console.log(`staged the template scaffold (${result.files} files)`);
  }
}
