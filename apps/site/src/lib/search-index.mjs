/**
 * The Pagefind agent (S10, AC11): one root index over the consultable set.
 *
 * Starlight builds the search index inside each Astro build, so a single
 * version build indexes its own tree — but the site ships three trees the
 * reader can consult (stable `/docs/`, canary `/docs/next/`), and a reader
 * searching from one should find the other's pages: those are the same doc
 * set, one of them is a version. The site's own index is therefore built once,
 * over the assembled `dist/`, with the archive snapshots left out: a historical
 * tag is a deep link, never a consultable surface (S16), so its HTML is not
 * indexed even though the files are served.
 *
 * Pagefind is invoked through its own Node API (`pagefind`), the same package
 * Starlight's integration already depends on.
 */

import { cpSync, existsSync, mkdirSync, readdirSync, rmSync } from "node:fs";
import { join } from "node:path";
import * as pagefind from "pagefind";

/**
 * Stage the consultable trees under one root in their real URL shape, so
 * Pagefind computes the same URLs the site serves: `docs/` is stable and
 * `docs/next/` is canary. The archive snapshots (`docs/<tag>/`) and the
 * landing are left out — an archive is a deep link, never a search surface
 * (S16).
 */
const stageConsultableTrees = (dist, stage, archiveTags) => {
  rmSync(stage, { recursive: true, force: true });
  mkdirSync(join(stage, "docs"), { recursive: true });
  // Stable: everything in `docs/` except the canary tree and the archive tags.
  const skip = new Set(["next", ...archiveTags]);
  for (const entry of readdirSync(join(dist, "docs"), { withFileTypes: true })) {
    if (skip.has(entry.name)) continue;
    cpSync(join(dist, "docs", entry.name), join(stage, "docs", entry.name), { recursive: true });
  }
  // Canary: `docs/next/`.
  if (existsSync(join(dist, "docs", "next"))) {
    cpSync(join(dist, "docs", "next"), join(stage, "docs", "next"), { recursive: true });
  }
  return stage;
};

/**
 * Build one Pagefind index at `dist/pagefind` covering the consultable trees.
 *
 * @param {string} dist the assembled `dist/` root
 * @returns {Promise<{ pageCount: number, output: string }>}
 */
export async function buildSiteSearchIndex(dist, archiveTags = []) {
  const output = join(dist, "pagefind");
  // Each version build wrote its own `pagefind/` beside its pages; those stay
  // reachable from the version page's own search box, but the site-wide index
  // is the root one, rebuilt here so it never layers a stale index over new pages.
  if (existsSync(output)) rmSync(output, { recursive: true, force: true });

  const stage = stageConsultableTrees(dist, join(dist, ".search-stage"), archiveTags);
  try {
    const { index, errors } = await pagefind.createIndex();
    if (errors?.length) throw new Error(`pagefind: ${errors.join("; ")}`);
    const added = await index.addDirectory({ path: stage });
    if (added.errors?.length) throw new Error(`pagefind add: ${added.errors.join("; ")}`);
    const written = await index.writeFiles({ outputPath: output });
    if (written.errors?.length) throw new Error(`pagefind write: ${written.errors.join("; ")}`);
    await pagefind.close();
    return { pageCount: added.page_count ?? 0, output };
  } finally {
    rmSync(stage, { recursive: true, force: true });
  }
}
