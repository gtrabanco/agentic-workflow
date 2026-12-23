/**
 * Shipped-resource reads for the compiled surface (unit 1011, S3).
 *
 * In source mode a crate resource is read through a path relative to the
 * module (`../../package.json` from `src/doctor/`). Inside a `bun compile`
 * bundle every module is flattened to `$bunfs/root/`, so that same relative
 * path escapes the bundle — the resource has to be addressed by the name it
 * was embedded under (`--asset`).
 *
 * One helper answers both modes: it tries the source-relative path first (the
 * tracked tree wins in source mode), then the bundle-root path by the file's
 * own name. A read that answers in neither mode throws the `ENOENT` the caller
 * would have seen — a missing resource is never a silent empty string.
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

/** Where a caller's own module URL comes from; defaults to the caller's `.ts` module. */
export interface ShippedResourceOptions {
  moduleUrl?: string;
}

/**
 * Read one shipped crate resource.
 *
 * @param relativeToModule - the path to the resource as the caller
 *   spells it today, relative to the caller's own module URL
 *   (`../../package.json` from `src/doctor/checks.ts`).
 * @param options - the caller's `import.meta.url`.
 * @returns the file's text.
 */
export function readShippedResource(relativeToModule: string, { moduleUrl = import.meta.url }: ShippedResourceOptions = {}): string {
  const sourcePath = fileURLToPath(new URL(relativeToModule, moduleUrl));
  try {
    return fs.readFileSync(sourcePath, "utf8");
  } catch (error) {
    if ((error as { code?: string }).code !== "ENOENT") throw error;
  }
  // Compiled mode: `--asset <path>` lands the file at the bundle root by its
  // own name, so `./name` from any bundled module resolves it.
  const bundledPath = new URL(`./${path.basename(relativeToModule)}`, moduleUrl);
  return fs.readFileSync(bundledPath, "utf8");
}

/**
 * The filesystem path a shipped resource answers at, in whichever mode is live
 * — source-relative when the tracked tree carries it, bundle-root otherwise.
 * Callers that hand a path to another module (the relay's catalog reader) use
 * this instead of spelling `fileURLToPath` themselves, so the compiled surface
 * stays readable.
 */
export function shippedResourcePath(relativeToModule: string, { moduleUrl = import.meta.url }: ShippedResourceOptions = {}): string {
  const sourcePath = fileURLToPath(new URL(relativeToModule, moduleUrl));
  if (fs.existsSync(sourcePath)) return sourcePath;
  const bundledPath = fileURLToPath(new URL(`./${path.basename(relativeToModule)}`, moduleUrl));
  return fs.existsSync(bundledPath) ? bundledPath : sourcePath;
}

/**
 * The filesystem path of a crate resource named relative to the package root,
 * resolved from whichever module asks: a source module (one or more directories
 * below the package root), an emitted dist module (one extra `dist/` level), or
 * a compiled bundle (the resource sits at the bundle root by basename). The
 * caller names the resource the way the package tree holds it (`package.json`,
 * `src/runner/catalog.json`) and never spells the module's own depth.
 */
export function packageResourcePath(relativeFromPackageRoot: string, { moduleUrl = import.meta.url }: ShippedResourceOptions = {}): string {
  const moduleDir = path.dirname(fileURLToPath(moduleUrl));
  for (const depth of [1, 2, 3, 0]) {
    const candidate = path.resolve(moduleDir, ...Array<string>(depth).fill(".."), relativeFromPackageRoot);
    if (fs.existsSync(candidate)) return candidate;
  }
  const bundledPath = fileURLToPath(new URL(`./${path.basename(relativeFromPackageRoot)}`, moduleUrl));
  if (fs.existsSync(bundledPath)) return bundledPath;
  return path.resolve(moduleDir, "..", relativeFromPackageRoot);
}

/** Read one crate resource named relative to the package root. */
export function readPackageResource(relativeFromPackageRoot: string, options: ShippedResourceOptions = {}): string {
  return fs.readFileSync(packageResourcePath(relativeFromPackageRoot, options), "utf8");
}
