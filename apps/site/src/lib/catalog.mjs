/**
 * The repo's catalogs, read once and rendered into build inputs (S9, AC9).
 *
 * A reference page is never hand-edited: the versioner calls `emitDerivedPages`
 * before each Astro build, so every catalog value a reference page renders is
 * read from its owner here — `.claude-plugin/plugin.json` for the published
 * skill catalog, each skill's own `SKILL.md` frontmatter for its argument
 * hint, every package's `package.json` for name/version, `.changeset/` for the
 * what's-new corpus, `docs/workflow/TIER_COST.md` for the tier-cost columns.
 * The emitted markdown is gitignored build output: a committed copy would be
 * the hand-edited restatement AC9 refuses.
 */

import { existsSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

/** Walk up from `start` until a directory holds a `workspaces` root manifest. */
const findWorkspaceRoot = (start) => {
  let dir = resolve(start);
  for (;;) {
    const manifest = join(dir, "package.json");
    if (existsSync(manifest)) {
      try {
        if (JSON.parse(readFileSync(manifest, "utf8")).workspaces) return dir;
      } catch {
        // unreadable manifest: keep walking
      }
    }
    const parent = dirname(dir);
    if (parent === dir) return null;
    dir = parent;
  }
};

const SITE_ROOT = fileURLToPath(new URL("../..", import.meta.url));
const REPO_ROOT = findWorkspaceRoot(SITE_ROOT) ?? findWorkspaceRoot(process.cwd()) ?? join(SITE_ROOT, "../..");
const DOCS_ROOT = join(SITE_ROOT, "src/content/docs");

const readJson = (path) => JSON.parse(readFileSync(path, "utf8"));

/**
 * Read one repo path from a version's own ref, or from the working tree when
 * no ref is given (canary). A path missing at an older ref returns null — the
 * caller decides whether that is a fallback or a refusal.
 */
const readAt = (root, ref, path) => {
  if (!ref) {
    const full = join(root, path);
    return existsSync(full) ? readFileSync(full, "utf8") : null;
  }
  const result = spawnSync("git", ["-C", root, "show", `${ref}:${path}`], { encoding: "utf8" });
  return result.status === 0 ? result.stdout : null;
};

/**
 * Read one repo path at a ref, falling back to the working tree only when the
 * path itself predates the ref. A ref the repository cannot resolve is a
 * refusal, never a silent fallback: `versions.json` naming a tag the forge does
 * not carry must fail the build by name instead of parsing the working tree's
 * bytes as that version's catalog.
 */
const readRef = (root, ref, path) => {
  if (!ref) return readAt(root, null, path);
  const exists = spawnSync("git", ["-C", root, "cat-file", "-e", `${ref}:${path}`], { encoding: "utf8" });
  if (exists.status === 0) return readAt(root, ref, path);
  const known = spawnSync("git", ["-C", root, "rev-parse", "--verify", "--quiet", `${ref}^{commit}`], { encoding: "utf8" });
  if (known.status !== 0) throw new Error(`unknown version ref \`${ref}\`: the repository has no such tag or commit`);
  return null;
};

/** Parse one ref-read path, naming the ref when the read returned nothing. */
const jsonAt = (root, ref, path) => {
  const raw = readRef(root, ref, path);
  if (raw === null) return null;
  try {
    return JSON.parse(raw);
  } catch (error) {
    throw new Error(`${path} at \`${ref ?? "the working tree"}\` is not valid JSON: ${error.message}`);
  }
};

/** List one repo directory at a ref (via git ls-tree) or in the working tree. */
const listAt = (root, ref, dir) => {
  if (!ref) {
    const full = join(root, dir);
    return existsSync(full) ? readdirSync(full) : [];
  }
  const known = spawnSync("git", ["-C", root, "rev-parse", "--verify", "--quiet", `${ref}^{commit}`], { encoding: "utf8" });
  if (known.status !== 0) throw new Error(`unknown version ref \`${ref}\`: the repository has no such tag or commit`);
  const result = spawnSync("git", ["-C", root, "ls-tree", "--name-only", `${ref}:${dir}`], { encoding: "utf8" });
  return result.status === 0 ? result.stdout.split(/\r?\n/).filter(Boolean) : [];
};

/** Strip YAML frontmatter and return its text plus the body. */
const splitFrontmatter = (raw) => {
  const match = raw.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?/);
  if (!match) return { frontmatter: "", body: raw };
  return { frontmatter: match[1], body: raw.slice(match[0].length) };
};

/** A frontmatter scalar for one key, folding a `>` or `|` block to one line. */
const frontmatterValue = (frontmatter, key) => {
  const lines = frontmatter.split(/\r?\n/);
  const idx = lines.findIndex((line) => new RegExp(`^${key}:\\s*`).test(line));
  if (idx === -1) return "";
  const first = lines[idx].replace(new RegExp(`^${key}:\\s*`), "").trim();
  if (first === ">" || first === "|") {
    const rest = [];
    for (let i = idx + 1; i < lines.length; i += 1) {
      if (/^\S/.test(lines[i])) break;
      rest.push(lines[i].trim());
    }
    return rest.join(" ").trim();
  }
  if (first.endsWith(">") || first.endsWith("|")) {
    const rest = [first.slice(0, -1).trim()];
    for (let i = idx + 1; i < lines.length; i += 1) {
      if (/^\S/.test(lines[i])) break;
      rest.push(lines[i].trim());
    }
    return rest.join(" ").trim();
  }
  return first.replace(/^["']|["']$/g, "");
};

/**
 * The published skill catalog: `.claude-plugin/plugin.json`'s `skills` array,
 * joined with each skill's own frontmatter (`description`, `argument-hint`,
 * `user-invocable`). `args` is present only where the skill declares one.
 */
export function readSkillCatalog(root = REPO_ROOT, ref = null) {
  const plugin = jsonAt(root, ref, ".claude-plugin/plugin.json") ?? readJson(join(root, ".claude-plugin/plugin.json"));
  const entries = [];
  for (const rel of plugin.skills ?? []) {
    const dir = rel.replace(/^\.\//, "");
    const manifest = readAt(root, ref, `${dir}/SKILL.md`);
    if (manifest === null) continue;
    const { frontmatter } = splitFrontmatter(manifest);
    const name = frontmatterValue(frontmatter, "name") || dir.split("/").pop();
    const hint = frontmatterValue(frontmatter, "argument-hint");
    entries.push({
      name,
      path: dir,
      description: frontmatterValue(frontmatter, "description"),
      argumentHint: hint,
      userInvocable: frontmatterValue(frontmatter, "user-invocable") !== "false",
    });
  }
  return entries;
}

/** Every workspace package manifest under `packages/`, name/version/description. */
export function readPackageCatalog(root = REPO_ROOT, ref = null) {
  return listAt(root, ref, "packages")
    .filter((name) => name.endsWith(".json") === false)
    .map((dir) => {
      const manifest = jsonAt(root, ref, `packages/${dir}/package.json`);
      if (manifest === null) return null;
      return {
        name: manifest.name,
        version: manifest.version,
        private: manifest.private === true,
        description: manifest.description ?? "",
      };
    })
    .filter(Boolean)
    .sort((a, b) => a.name.localeCompare(b.name));
}

/** The `.changeset/` corpus: each changeset's packages, its body and its commit subject. */
export function readChangesets(root = REPO_ROOT, ref = null) {
  return listAt(root, ref, ".changeset")
    .filter((name) => name.endsWith(".md") && name !== "README.md")
    .sort()
    .map((name) => {
      const raw = readAt(root, ref, `.changeset/${name}`);
      if (raw === null) return null;
      const { frontmatter, body } = splitFrontmatter(raw);
      const releases = {};
      for (const line of frontmatter.split(/\r?\n/)) {
        const match = line.match(/^"([^"]+)":\s*(major|minor|patch)/);
        if (match) releases[match[1]] = match[2];
      }
      const lines = body.trim().split(/\r?\n/);
      const subject = lines[0]?.trim() ?? name.replace(/\.md$/, "");
      return { name, releases, subject, body: lines.slice(1).join("\n").trim() };
    })
    .filter(Boolean);
}

/**
 * The `tier-cost@2` grammar block's column list from `docs/workflow/TIER_COST.md`
 * (S13: the tier-cost render consumes the existing normative surface).
 *
 * Returns the block id and one `{ column, shape, what }` row per grammar line,
 * read from the document the `tier-cost-ledger` normative row names.
 */
export function readTierCostGrammar(root = REPO_ROOT, ref = null) {
  const text = readAt(root, ref, "docs/workflow/TIER_COST.md") ?? readFileSync(join(root, "docs/workflow/TIER_COST.md"), "utf8");
  const blocks = [...text.matchAll(/```text\n(tier-cost@\d+)\n([\s\S]*?)\n```/g)];
  if (!blocks.length) throw new Error("docs/workflow/TIER_COST.md: no tier-cost grammar block found");
  const [id, table] = [blocks[0][1], blocks[0][2]];
  const rows = [];
  for (const line of table.split(/\r?\n/)) {
    if (!line.includes("|") || line.startsWith("column ")) continue;
    const [column, shape, what] = line.split("|").map((cell) => cell.trim());
    if (!column || !shape) continue;
    rows.push({ column, shape, what: what ?? "" });
  }
  return { id, rows };
}

/** Escape a table cell for a markdown table. */
const cell = (value) => String(value ?? "").replace(/\|/g, "\\|").replace(/\r?\n/g, " ").trim();

/** The page frontmatter every derived page carries. */
const pageHeader = (title, description) =>
  ["---", `title: ${JSON.stringify(title)}`, `description: ${JSON.stringify(description)}`, "editUrl: false", "---", ""].join("\n");

/** Render the skills reference page from the published catalog. */
function skillsPage(catalog, ref = null) {
  const publicSkills = catalog.filter((entry) => entry.userInvocable);
  const internal = catalog.filter((entry) => !entry.userInvocable);
  const row = (entry) =>
    `| \`${entry.name}\` | ${cell(entry.description)} | ${entry.argumentHint ? `\`${cell(entry.argumentHint)}\`` : "—"} |`;
  const table = (entries) => [
    "| Skill | What it does | Arguments |",
    "|---|---|---|",
    ...entries.map(row),
  ];
  return [
    pageHeader("Skills reference", "The published skill catalog: every skill plugin.json ships, with its description and argument hint."),
    `> Generated from \`.claude-plugin/plugin.json\`'s \`skills\` array and each skill's own \`SKILL.md\` frontmatter${sourceNote(ref)}. Do not edit by hand — the site rebuilds this page from the catalog.`,
    "",
    `**${publicSkills.length} user-facing skills** · ${internal.length} internal step skills`,
    "",
    "## User-facing skills",
    "",
    ...table(publicSkills),
    "",
    "## Internal step skills",
    "",
    "These load inside the workflow and are not menu entries.",
    "",
    ...table(internal),
    "",
  ].join("\n");
}

/** Render the packages reference page from the workspace manifests. */
function packagesPage(packages, ref = null) {
  return [
    pageHeader("Packages reference", "The workspace packages: published name, version and what each one ships."),
    `> Generated from each \`packages/*/package.json\` manifest${sourceNote(ref)}. Do not edit by hand — the version column is read from the manifest at build time.`,
    "",
    "| Package | Version | Description |",
    "|---|---|---|",
    ...packages.map(
      (pkg) =>
        `| \`${pkg.name}\`${pkg.private ? " *(private)*" : ""} | ${cell(pkg.version)} | ${cell(pkg.description)} |`,
    ),
    "",
  ].join("\n");
}

/** A ref note for a page read from a tag rather than the working tree. */
const sourceNote = (ref) => (ref ? ` at \`${ref}\`` : " at the working tree");

/**
 * Render the skills and packages reference pages into the content tree.
 * Returns the derived page files so a caller (or a test) can name what landed.
 *
 * `ref` reads the catalogs from that version's own ref (a published tag for
 * stable/archive); absent, the working tree is the source (canary).
 */
export function emitDerivedPages({ root = REPO_ROOT, docsRoot = DOCS_ROOT, ref = null } = {}) {
  const skills = readSkillCatalog(root, ref);
  const packages = readPackageCatalog(root, ref);
  const pages = [
    { file: join(docsRoot, "reference/skills.md"), content: skillsPage(skills, ref) },
    { file: join(docsRoot, "reference/packages.md"), content: packagesPage(packages, ref) },
  ];
  for (const page of pages) writeFileSync(page.file, page.content, "utf8");
  return pages.map((page) => page.file);
}
