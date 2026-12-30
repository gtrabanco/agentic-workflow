/**
 * The versioned-docs build pipeline (S4, S16, Q2 owner decision).
 *
 * One source set — this site's content — is rendered per version:
 *
 *   /            → the version-agnostic landing (site root)
 *   /docs/       → stable   (latest published release tag)
 *   /docs/next/  → canary   (main)
 *   /docs/<tag>/ → archive  (a frozen snapshot, rebuilt only on explicit re-render)
 *
 * Each version is its own Astro build with its `base` set to the version's path
 * prefix, so every link and asset in the tree resolves inside that tree. The
 * assembled `dist/` is the deployable output: the landing at `/` plus one
 * directory per version. `llms.txt` is emitted into each consultable tree by
 * the same pass (src/lib/llms.mjs), and the migration-notes page is rendered
 * from the version's own `docs/workflow/MIGRATION.md`.
 *
 * The manifest (versions.json) names the stable tag, the canary ref and the
 * archive tags. `archive` is empty until a release ships the site; an archive
 * tag that predates `apps/site` is skipped with a logged line rather than
 * failing the build.
 */

import { spawnSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join, posix as pathPosix } from "node:path";
import { fileURLToPath } from "node:url";

import { emitDerivedPages } from "./catalog.mjs";
import { emitLlms } from "./llms.mjs";
import { buildSiteSearchIndex } from "./search-index.mjs";
import { emitTierCostPage } from "./tier-cost.mjs";
import { buildBase, readVersions, versionPrefix } from "./versions.mjs";
import { emitWhatsNew } from "./whats-new.mjs";

const SITE_ROOT = fileURLToPath(new URL("../..", import.meta.url));
const REPO_ROOT = join(SITE_ROOT, "../..");
const BUILD_ROOT = join(SITE_ROOT, ".build");
const DIST = join(SITE_ROOT, "dist");
const DOCS_ROOT = join(SITE_ROOT, "src/content/docs");
const MIGRATION_PAGE = join(SITE_ROOT, "src/content/docs/reference/migration-notes.md");
const MIGRATION_OWNER = "docs/workflow/MIGRATION.md";

const log = (line) => process.stderr.write(`[versioner] ${line}\n`);

/** Run `git show <ref>:<path>`; returns null when the ref or path is absent. */
const gitShow = (ref, path) => {
  const result = spawnSync("git", ["-C", SITE_ROOT, "show", `${ref}:${path}`], { encoding: "utf8" });
  return result.status === 0 ? result.stdout : null;
};

/** Run the astro CLI in this site with an environment overlay. */
const astroBuild = (outDir, env) => {
  const result = spawnSync(join(SITE_ROOT, "node_modules/.bin/astro"), ["build", "--outDir", outDir], {
    cwd: SITE_ROOT,
    env: { ...process.env, ...env },
    stdio: "inherit",
  });
  if (result.status !== 0) throw new Error(`astro build failed for outDir ${outDir} (exit ${result.status})`);
};

/** The doc tree roots a root-relative link can name inside a version tree. */
const DOC_ROOTS = /href="\/(guides|start|reference|credits|es|whats-new)\//g;

/**
 * Prefix the root-relative internal links a build left unprefixed, and drop the
 * sitemap link of a tree whose sitemap is not shipped.
 *
 * Markdown links go through `rehype-base-links`, but a page's hero actions are
 * frontmatter and Starlight renders them verbatim — so the built HTML is the
 * only place those links can be made version-relative. In a version build the
 * sitemap is the tree's own; the landing build's sitemap lists pages the
 * assembled site dropped, so its `<link rel="sitemap">` is removed.
 */
const normalizeBuiltLinks = (outDir, linkBase, { dropSitemapLink = false } = {}) => {
  const walk = (dir) => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const target = join(dir, entry.name);
      if (entry.isDirectory()) {
        walk(target);
        continue;
      }
      if (!entry.name.endsWith(".html")) continue;
      const html = readFileSync(target, "utf8");
      let next = html.replace(DOC_ROOTS, (_, root) => `href="${linkBase}/${root}/`);
      if (dropSitemapLink) next = next.replace(/<link rel="sitemap"[^>]*\/?>/g, "");
      if (next !== html) writeFileSync(target, next, "utf8");
    }
  };
  walk(outDir);
};

/**
 * Render the migration notes from `docs/workflow/MIGRATION.md` as a docs page.
 *
 * The body is the version's own file — the stable version reads the tag's file
 * (`git show <tag>:docs/workflow/MIGRATION.md`) and the canary reads the
 * working tree. A ref that predates the owner file falls back to the working
 * tree's copy, recorded in the page.
 *
 * The owner file is a repo doc, so its markdown links are repo-relative
 * (`CLI.md`, `../../README.md#…`) and a bare relative link would resolve inside
 * the docs tree instead of the repo. Every repo-relative link is rewritten to
 * the GitHub blob at the version's own ref (`editUrl`'s pattern) — the site
 * links to the owner, never to a copy of it.
 */
const GITHUB_BLOB = "https://github.com/gtrabanco/agentic-workflow/blob/main";
const MIGRATION_DIR = "docs/workflow";

/** Rewrite repo-relative markdown links to the GitHub blob at the version's ref. */
const toGithubLinks = (markdown, ref) => {
  const rev = ref ?? "main";
  return markdown.replace(/\]\(([^)\s]+)\)/g, (whole, target) => {
    if (/^(?:[a-z][a-z0-9+.-]*:|#|\/)/i.test(target)) return whole;
    const [pathPart, anchor] = target.split("#");
    const normalised = pathPosix.normalize(pathPosix.join(MIGRATION_DIR, pathPart));
    if (normalised.startsWith("..")) return whole;
    return `](${GITHUB_BLOB.replace("/main", `/${rev}`)}/${normalised}${anchor ? `#${anchor}` : ""})`;
  });
};

const writeMigrationPage = (version, ref) => {
  const tagRef = version === "canary" ? null : ref;
  const body = (tagRef && gitShow(tagRef, MIGRATION_OWNER)) ?? readFileSync(join(SITE_ROOT, "../../", MIGRATION_OWNER), "utf8");
  const stripped = body.replace(/^#\s+Migration notes\s*\n/, "");
  const source = tagRef && gitShow(tagRef, MIGRATION_OWNER) ? `\`${tagRef}\`` : "the working tree";
  const page = [
    "---",
    "title: Migration notes",
    'description: "What changed that moves or breaks an install, and what you have to do about it."',
    "editUrl: false",
    "---",
    "",
    `> Rendered for this version from ${MIGRATION_OWNER} at ${source}.`,
    "",
    toGithubLinks(stripped.trim(), tagRef),
    "",
  ].join("\n");
  writeFileSync(MIGRATION_PAGE, page, "utf8");
};

const clearMigrationPage = () => rmSync(MIGRATION_PAGE, { force: true });

/** Catalog-derived build inputs (S9, S13) for one version's ref. */
const emitDerivedFor = (ref) => {
  emitDerivedPages({ root: REPO_ROOT, docsRoot: DOCS_ROOT, ref });
  emitWhatsNew({ root: REPO_ROOT, docsRoot: DOCS_ROOT, ref });
  emitTierCostPage({ root: REPO_ROOT, docsRoot: DOCS_ROOT, ref });
};

/** Build one docs version into `.build/<name>` with its own base. */
const buildVersion = (version, ref, name) => {
  const outDir = join(BUILD_ROOT, name);
  rmSync(outDir, { recursive: true, force: true });
  log(`building ${name} at ${versionPrefix(version)}`);
  writeMigrationPage(version, ref);
  // The derived pages read this version's own catalogs: the tag's files for a
  // published/archived version, the working tree for canary.
  emitDerivedFor(version === "canary" ? null : ref);
  try {
    astroBuild(outDir, {
      SITE_VERSION: version,
      SITE_BASE: buildBase(version),
      SITE_LINK_BASE: buildBase(version),
      SITE_LANDING: "",
    });
  } finally {
    clearMigrationPage();
  }
  normalizeBuiltLinks(outDir, buildBase(version));
  return outDir;
};

/** Build the version-agnostic site root; its links point into the stable tree. */
const buildLanding = () => {
  const outDir = join(BUILD_ROOT, "landing");
  rmSync(outDir, { recursive: true, force: true });
  log("building the site root landing");
  writeMigrationPage("canary", null);
  emitDerivedFor(null);
  try {
    astroBuild(outDir, {
      SITE_VERSION: "stable",
      SITE_BASE: "",
      SITE_LINK_BASE: buildBase("stable"),
      SITE_LANDING: "1",
    });
  } finally {
    clearMigrationPage();
  }
  normalizeBuiltLinks(outDir, buildBase("stable"), { dropSitemapLink: true });
  return outDir;
};

/**
 * Copy one version tree into the assembled `dist/`, and emit its llms.txt
 * inside the tree so the file sits at the version's own root.
 */
const placeVersion = (source, target, version, { consultable }) => {
  cpSync(source, target, { recursive: true });
  if (!consultable) return;
  const label = version === "stable" ? `Stable (${readVersions().stable})` : `Canary (${readVersions().canary})`;
  emitLlms(target, versionPrefix(version).replace(/\/$/, ""), { label });
};

/**
 * The landing's configured non-root locales (astro.config.mjs `locales`):
 * each builds its own tree in the landing output (`es/`, …) that the assembly
 * must ship beside the English root, or the language selector's `/es/`
 * landing 404s (the S5 defect). The root locale renders at the landing root
 * and ships no tree of its own.
 */
const landingLocales = (root) => {
  const config = readFileSync(join(root, "astro.config.mjs"), "utf8");
  const at = config.indexOf("locales:");
  if (at === -1) return [];
  const open = config.indexOf("{", at);
  if (open === -1) return [];
  let depth = 0;
  for (let i = open; i < config.length; i += 1) {
    if (config[i] === "{") depth += 1;
    else if (config[i] === "}") {
      depth -= 1;
      if (depth === 0) {
        return [...config.slice(open + 1, i).matchAll(/^\s*([a-z][\w-]*):\s*\{/gm)].map((m2) => m2[1]).filter((name) => name !== "root");
      }
    }
  }
  return [];
};

export async function build() {
  const versions = readVersions();
  rmSync(BUILD_ROOT, { recursive: true, force: true });
  rmSync(DIST, { recursive: true, force: true });
  mkdirSync(BUILD_ROOT, { recursive: true });
  mkdirSync(DIST, { recursive: true });

  // The site root: landing + 404 + shared asset directory from the landing build.
  const landing = buildLanding();
  for (const name of ["index.html", "404.html", "favicon.svg"]) {
    const source = join(landing, name);
    if (existsSync(source)) cpSync(source, join(DIST, name));
  }
  // Each non-root locale tree ships beside the English root (the S5 fix): the
  // same relative path the landing build emitted, normalized links included
  // (normalizeBuiltLinks already ran over the whole landing build), so the
  // language selector's `/es/` landing resolves.
  for (const locale of landingLocales(SITE_ROOT)) {
    const source = join(landing, locale);
    if (existsSync(source)) cpSync(source, join(DIST, locale), { recursive: true });
  }
  const assets = join(landing, "_astro");
  if (existsSync(assets)) cpSync(assets, join(DIST, "_astro"), { recursive: true });

  // Stable first (the default tree at /docs/), then canary at /docs/next/.
  const stableRef = versions.stable;
  const stable = buildVersion("stable", stableRef, "stable");
  placeVersion(stable, join(DIST, "docs"), "stable", { consultable: true });

  const canary = buildVersion("canary", versions.canary, "canary");
  placeVersion(canary, join(DIST, "docs/next"), "canary", { consultable: true });

  // Archive snapshots: frozen builds at /docs/<tag>/, rebuilt only on explicit
  // re-render (Q2 owner decision). A tag that predates `apps/site` has no site
  // content of its own, so its snapshot renders the site source set with that
  // tag's own migration notes — recorded in the log line, never silent.
  for (const tag of versions.archive) {
    const hasSite = spawnSync("git", ["-C", SITE_ROOT, "cat-file", "-e", `${tag}:apps/site/package.json`]).status === 0;
    if (!hasSite) log(`archive ${tag}: tag predates apps/site — snapshot renders the site source set with ${tag}'s migration notes`);
    const archive = buildVersion(tag, tag, `archive-${tag}`);
    placeVersion(archive, join(DIST, "docs", tag), tag, { consultable: false });
  }

  // `latest` alias → the stable tree, per the owner's path grammar. Cloudflare
  // Workers static assets applies _redirects before serving.
  writeFileSync(join(DIST, "_redirects"), ["/latest/* /docs/:splat 301", "/latest /docs/ 301", ""].join("\n"), "utf8");

  // Leave the emitted build inputs in the working tree's state (canary), so a
  // later `build:one` or dev run reads the current catalogs, not the last tag's.
  emitDerivedFor(null);

  // One search index over the whole consultable set (S10, AC11) — built last,
  // once every version tree is in place, so a reader searches stable and
  // canary together; archive snapshots are deep links and stay out (S16).
  const search = await buildSiteSearchIndex(DIST, versions.archive);
  log(`pagefind index: ${search.pageCount} pages → ${search.output.replace(SITE_ROOT, "")}`);

  log(`assembled dist: docs/ (stable ${stableRef}), docs/next/ (canary ${versions.canary})`);
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) await build();
