/**
 * llms.txt — generated per consultable version (S5), never hand-maintained.
 *
 * The emitter reads the *built* pages of one version from its output directory
 * and writes `/docs/llms.txt` (stable) or `/docs/next/llms.txt` (canary). Each
 * entry is the page's own `<title>` and `<meta name="description">`, so the
 * file is the version's doc set and cannot drift from what the site serves.
 */

import { readFileSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { join, relative } from "node:path";

const PAGE_FILE = "index.html";

/** Collect every built page path under `root`, sorted for a stable file. */
const collectPages = (root) => {
  const found = [];
  const walk = (dir) => {
    for (const name of readdirSync(dir).sort()) {
      if (name === "_astro" || name === "pagefind") continue;
      const full = join(dir, name);
      const stat = statSync(full);
      if (stat.isDirectory()) walk(full);
      else if (name === PAGE_FILE) found.push(full);
    }
  };
  walk(root);
  return found;
};

/** Read a page's title and description from its rendered HTML. */
const pageMeta = (html) => {
  const title = html.match(/<title>([^<]*)<\/title>/)?.[1] ?? "";
  const description = html.match(/<meta name="description" content="([^"]*)"/)?.[1] ?? "";
  return { title: title.replace(/\s*\|\s*agentic-workflow\s*$/, "").trim(), description };
};

/**
 * Emit llms.txt for one version tree.
 *
 * @param {string} outDir      the built output root for the version (contains the doc pages at its root)
 * @param {string} basePath    the URL prefix the version is served under, e.g. `/docs` or `/docs/next`
 * @param {{ label: string }} options
 * @returns {string} the path written
 */
export function emitLlms(outDir, basePath, { label }) {
  const pages = collectPages(outDir);
  const rows = pages.map((file) => {
    const rel = relative(outDir, file).replace(/index\.html$/, "");
    const slug = rel.replace(/\/$/, "");
    const url = `${basePath}/${slug ? `${slug}/` : ""}`.replace(/\/+/g, "/");
    const { title, description } = pageMeta(readFileSync(file, "utf8"));
    return { url, title: title || slug || "agentic-workflow", description };
  });

  // Spanish pages are a rendering locale of the same source; the consultable
  // doc set is the English source (committed artifacts stay English-only, IR9),
  // so the `/es/` tree is left out of the machine receipt.
  const english = rows.filter((row) => !row.url.startsWith(`${basePath}/es/`));

  const lines = [
    `# agentic-workflow — ${label}`,
    "",
    "> The verification and audit layer for agent-written code: the model does the work; agentic-workflow verifies, seals and audits it — ceremony keyed to the executing model's capability.",
    "",
    `> Version: ${label} — the machine-readable doc set the site serves at ${basePath}/.`,
    "",
    "## Docs",
    "",
    ...english.map((row) =>
      row.description ? `- [${row.title}](${row.url}): ${row.description}` : `- [${row.title}](${row.url})`,
    ),
    "",
  ];

  const target = join(outDir, "llms.txt");
  writeFileSync(target, lines.join("\n"), "utf8");
  return target;
}
