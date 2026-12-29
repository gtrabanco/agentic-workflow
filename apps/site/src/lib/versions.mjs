/**
 * The one owner of the versioned-docs grammar (owner decision, round-2 registry).
 *
 *   /docs/        → stable  (the latest published release tag)
 *   /docs/next/   → canary  (the `main` working tree)
 *   /docs/<tag>/  → pinned  (a frozen snapshot of that tag's docs, rebuilt only
 *                            on explicit re-render — Q2 owner decision)
 *   /latest/…     → alias for the stable tree
 *
 * Exactly two versions are *consultable* through a reader-facing selector
 * (stable and canary); historical tags stay archive-only. This module is the
 * only place that spells a version path, so the build, the llms.txt emitter and
 * the selector cannot disagree about the grammar.
 */

import { readFileSync } from "node:fs";
import { join } from "node:path";

/** The committed manifest the versioner and the selector both read. */
export const VERSIONS_FILE = join(process.cwd(), "versions.json");

/** The two reader-facing versions; every other tag is archive-only. */
export const CONSULTABLE = /** @type {const} */ (["stable", "canary"]);

/**
 * Read and shape-check the version manifest.
 * @param {string} [file]
 * @returns {{ stable: string, canary: string, archive: string[] }}
 */
export function readVersions(file = VERSIONS_FILE) {
  const raw = JSON.parse(readFileSync(file, "utf8"));
  if (typeof raw?.stable !== "string" || !raw.stable)
    throw new Error(`versions.json: \`stable\` must be a non-empty tag, got ${JSON.stringify(raw?.stable)}`);
  if (typeof raw?.canary !== "string" || !raw.canary)
    throw new Error(`versions.json: \`canary\` must be a non-empty ref, got ${JSON.stringify(raw?.canary)}`);
  const archive = Array.isArray(raw.archive) ? raw.archive : [];
  for (const tag of archive) {
    if (typeof tag !== "string" || !tag)
      throw new Error(`versions.json: archive entries must be non-empty tags, got ${JSON.stringify(tag)}`);
    if (tag === raw.stable) throw new Error(`versions.json: ${tag} is both stable and archived`);
  }
  return { stable: raw.stable, canary: raw.canary, archive };
}

/**
 * The URL prefix for a version, honouring the site's own path grammar.
 * @param {string} version — `stable`, `canary`, or an archived tag
 * @returns {string} a root-relative prefix ending in `/`
 */
export function versionPrefix(version) {
  if (version === "stable") return "/docs/";
  if (version === "canary") return "/docs/next/";
  return `/docs/${encodeURIComponent(version)}/`;
}

/**
 * The selector entries: exactly the consultable pair, in reader order.
 * @param {{ stable: string, canary: string }} versions
 * @returns {{ id: "stable" | "canary", label: string, href: string }[]}
 */
export function selectorEntries(versions) {
  return [
    { id: "stable", label: `Stable (${versions.stable})`, href: versionPrefix("stable") },
    { id: "canary", label: `Canary (${versions.canary})`, href: versionPrefix("canary") },
  ];
}

/**
 * The archive entries (deep links only — never a consultable surface).
 * @param {{ archive: string[] }} versions
 * @returns {{ id: string, label: string, href: string }[]}
 */
export function archiveEntries(versions) {
  return versions.archive.map((tag) => ({
    id: tag,
    label: `Archive (${tag})`,
    href: versionPrefix(tag),
  }));
}

/**
 * Which version a build is producing. Read from the environment so one copy of
 * `astro.config.mjs` serves every version; `canary` is the working default.
 * @returns {"stable" | "canary" | string}
 */
export function currentVersion() {
  return process.env.SITE_VERSION || "canary";
}

/**
 * The tag a command example pins for the docs tree being built: the stable
 * release's version on `/docs/`, the tag itself on an archived `/docs/<tag>/`,
 * and `canary` on `/docs/next/` (the version this tree documents is the one a
 * reader should run).
 * @param {string} [version] — `stable`, `canary`, or an archived tag
 * @returns {string} the npm dist-tag or exact version without its leading `v`
 */
export function launcherPin(version = currentVersion()) {
  if (version === "canary") return "canary";
  if (version === "stable") return readVersions().stable.replace(/^v/, "");
  return String(version).replace(/^v/, "");
}

/**
 * The base path a build is emitted under, e.g. `/docs/next` for canary or
 * `/docs` for stable. Trailing slash stripped for Astro's `base` option.
 * @param {string} version
 * @returns {string}
 */
export function buildBase(version) {
  return versionPrefix(version).replace(/\/$/, "");
}
