#!/usr/bin/env node
/**
 * site-doctor.mjs — the documentation website's own gate (unit 802, S7/S14).
 *
 * Three checks, one report:
 *
 *   site-links      every internal link a built page emits resolves inside the
 *                   assembled `dist/`; a version tree's link that escapes its
 *                   own prefix is refused (the rehype-base-links contract);
 *   site-coverage   the doc map and build inputs are complete: every shipped
 *                   page has a sidebar entry, a guide page ships the diagram it
 *                   declares, and a committed derived reference page (a
 *                   hand-edited catalog restatement, AC9) is refused by name;
 *   site-freshness  the gitignored derived pages are absent from the tracked
 *                   tree, and each consultable version tree carries its own
 *                   llms.txt (AC6);
 *
 * plus the permanent narrative-prose containment (S14, AC13): narrative
 * install/walkthrough prose outside `apps/site/` is refused, with the README's
 * own identity/install block as the declared exception.
 *
 * The gate is pure over a `--root` tree (default: this repository), so a
 * throwaway fixture proves each refusal. Nothing is written.
 *
 * Usage
 *   site-doctor                      every check over this repository
 *   site-doctor --root <dir>         every check over another tree (fixtures)
 *   site-doctor --check <name>       one check (site-links | site-coverage |
 *                                    site-freshness | containment)
 *   site-doctor --json               one JSON document instead of the text block
 *   (node fallback, same argv)
 *
 * Exit: 0 PASS · 1 a finding · 2 a usage error.
 *
 * Its sibling suite is `tests/site-doctor.test.ts`.
 */

import fs from "node:fs";
import path from "node:path";
import process from "node:process";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const CHECKS = Object.freeze(["site-links", "site-coverage", "site-freshness", "runner-commands", "install-pin", "containment"]);

const USAGE = `usage: site-doctor [--root <dir>] [--check <site-links|site-coverage|site-freshness|runner-commands|install-pin|containment>] [--json]

  --root <dir>   the tree to judge (default: this repository)
  --check <name> run one check instead of all
  --json         one JSON document instead of the fixed text block

stdout: a "site-doctor —" header, one line per check, a "FINDING <check> <file>:<line> — <what>"
line per finding in path order, a tally, then the verdict.
exit: 0 PASS · 1 findings · 2 usage`;

/* ------------------------------------------------------------------ the tree */

const SITE = ["apps", "site"];
const DIST = [...SITE, "dist"];
const CONTENT = [...SITE, "src", "content", "docs"];
const PUBLIC_DIRS = ["public", "_astro", "pagefind"];

/** The derived build inputs: emitted from the catalogs per build, gitignored,
 *  never committed — a committed copy is the hand-edited restatement AC9
 *  refuses. */
const DERIVED_PAGES = [
  "reference/skills.md",
  "reference/packages.md",
  "reference/tier-cost.md",
  "whats-new.md",
  "reference/migration-notes.md",
];

const AT = (...parts) => path.join(...parts);
const read = (root, ...parts) => {
  const full = AT(root, ...parts);
  return fs.existsSync(full) ? fs.readFileSync(full, "utf8") : null;
};
const isDir = (root, ...parts) => {
  try {
    return fs.statSync(AT(root, ...parts)).isDirectory();
  } catch {
    return false;
  }
};
const listDir = (root, ...parts) => {
  const full = AT(root, ...parts);
  return fs.existsSync(full) ? fs.readdirSync(full, { withFileTypes: true }) : [];
};

/** Every file under `dir` matching `test`, as paths relative to `dir`. */
const walkFiles = (dir, { dirname = true, suffixes = [".html"] } = {}) => {
  const out = [];
  const visit = (at) => {
    for (const entry of fs.readdirSync(at, { withFileTypes: true })) {
      const full = AT(at, entry.name);
      if (entry.isDirectory()) {
        if (dirname && entry.name.startsWith(".")) continue;
        visit(full);
        continue;
      }
      if (suffixes.some((suffix) => entry.name.endsWith(suffix))) out.push(full);
    }
  };
  if (fs.existsSync(dir)) visit(dir);
  return out;
};

const posix = (file) => file.split(path.sep).join("/");

/** Whether a repo-relative path is tracked by git (a committed file). A
 *  gitignored build input exists on disk but is not tracked; that difference is
 *  what separates a derived page from a hand-edited one (AC9). Outside a git
 *  checkout (fixtures) the file's presence is the answer. */
const isTracked = (root, rel) => {
  const result = spawnSync("git", ["-C", root, "ls-files", "--error-unmatch", "--", rel], { encoding: "utf8" });
  if (result.status === 0) return true;
  if (/is not a git repository|not a git repository/i.test(result.stderr ?? "")) return read(root, ...rel.split("/")) !== null;
  return false;
};

/** Walk the DOM-light way: HTML attributes that carry a URL to resolve. */
const LINK_ATTR = /\b(href|src|srcset|poster|action)=["']([^"']+)["']/g;

/** The version prefixes the assembled site serves. */
const versionPrefixes = (root) => {
  const raw = read(root, ...SITE, "versions.json");
  const manifest = raw ? JSON.parse(raw) : { stable: "", canary: "main", archive: [] };
  const archive = Array.isArray(manifest.archive) ? manifest.archive : [];
  return {
    manifest,
    consultable: { stable: "/docs/", canary: "/docs/next/" },
    all: ["/docs/", "/docs/next/", ...archive.map((tag) => `/docs/${tag}/`)],
  };
};

/* ------------------------------------------------------------------ site-links */

/** Resolve a URL path against the dist tree: `x` is a file, a directory
 *  carrying `index.html`, or `/` is the root index. */
const resolveTarget = (distRoot, urlPath) => {
  if (urlPath === "" || urlPath === "/") return fs.existsSync(AT(distRoot, "index.html"));
  const rel = urlPath.slice(1);
  if (urlPath.endsWith("/")) return fs.existsSync(AT(distRoot, rel + "index.html"));
  const direct = AT(distRoot, rel);
  try {
    if (fs.statSync(direct).isFile()) return true;
  } catch {
    // not present: fall through to the directory form
  }
  return fs.existsSync(AT(distRoot, rel, "index.html"));
};

/** The link URLs inside one HTML page that the built site can resolve. */
const pageLinks = (html) => {
  const out = [];
  for (const match of html.matchAll(LINK_ATTR)) {
    const [, attr, raw] = match;
    if (attr === "srcset") {
      for (const part of raw.split(",")) {
        const url = part.trim().split(/\s+/)[0];
        if (url) out.push({ url, attr });
      }
      continue;
    }
    out.push({ url: raw, attr });
  }
  return out;
};

/** A URL the built site owns: root-relative or relative, not a scheme/external. */
const isInternal = (url) => {
  if (!url) return false;
  if (/^(?:[a-z][a-z0-9+.-]*:|\/\/)/i.test(url)) return false;
  if (url.startsWith("#") || url.startsWith("?")) return false;
  if (url.startsWith("mailto:") || url.startsWith("data:")) return false;
  return true;
};

const lineOf = (html, needle) => {
  const at = html.indexOf(needle);
  if (at === -1) return 1;
  return html.slice(0, at).split("\n").length;
};

const cleanUrl = (url) => url.replace(/[?#].*$/, "").replace(/\/{2,}/g, "/");

/** site-links: every internal link a built page emits resolves inside dist/. */
export function checkSiteLinks(root) {
  const findings = [];
  const distRoot = AT(root, ...DIST);
  if (!isDir(root, ...DIST)) {
    return [{ check: "site-links", file: posix([...DIST].join("/")), line: 1, what: "the assembled dist/ tree is absent — run `bun run --cwd apps/site build` first" }];
  }
  const { all } = versionPrefixes(root);
  for (const file of walkFiles(distRoot)) {
    const relDist = posix(path.relative(distRoot, file));
    const html = fs.readFileSync(file, "utf8");
    for (const { url } of pageLinks(html)) {
      if (!isInternal(url)) continue;
      const cleaned = cleanUrl(url);
      // Relative links resolve against the page's own URL directory.
      const isRootRelative = cleaned.startsWith("/");
      let urlPath;
      if (isRootRelative) urlPath = cleaned;
      else {
        const dir = relDist.endsWith("index.html") ? relDist.slice(0, -"index.html".length) : `${posix(path.dirname(relDist))}/`;
        urlPath = path.posix.normalize(`/${dir}${cleaned}`);
      }
      // A version tree owns a prefix: an unprefixed link from inside one of its
      // pages escapes the version (the rehype-base-links contract).
      const owner = all.find((prefix) => `/${relDist}`.startsWith(prefix));
      if (owner && isRootRelative) {
        const inside = all.some((prefix) => urlPath === prefix.slice(0, -1) || urlPath.startsWith(prefix) || urlPath === prefix);
        if (!inside && !PUBLIC_DIRS.some((pub) => urlPath.startsWith(`/${pub}`)) && urlPath !== "/favicon.svg" && urlPath !== "/") {
          findings.push({ check: "site-links", file: posix([...DIST, relDist].join("/")), line: lineOf(html, url), what: `link "${url}" escapes the version tree prefix "${owner}"` });
          continue;
        }
      }
      if (!resolveTarget(distRoot, urlPath)) {
        findings.push({ check: "site-links", file: posix([...DIST, relDist].join("/")), line: lineOf(html, url), what: `link "${url}" resolves to "${urlPath}", which is not in the assembled dist/` });
      }
    }
  }
  return findings;
}

/* ------------------------------------------------------------------ site-coverage */

/** The slugs the sidebar's content config names (the doc map). */
const sidebarSlugs = (root) => {
  const config = read(root, ...SITE, "astro.config.mjs") ?? "";
  const slugs = new Set();
  for (const match of config.matchAll(/\bslug:\s*["']([^"']+)["']/g)) slugs.add(match[1]);
  return slugs;
};

/** The shipped content pages: `.md`/`.mdx` under the docs tree, minus derived inputs.
 *  A locale-tree page (`es/<slug>`) resolves through the same sidebar row as its
 *  root twin (Starlight's `locales` config carries the tree; the row's slug
 *  names the root id both locales render), so the slug a row must own is the
 *  locale prefix stripped. */
const shippedPages = (root) => {
  const base = AT(root, ...CONTENT);
  if (!isDir(root, ...CONTENT)) return [];
  return walkFiles(base, { suffixes: [".md", ".mdx"] })
    .map((file) => posix(path.relative(base, file)).replace(/\.(?:md|mdx)$/, ""))
    .map((slug) => slug.replace(/^es\//, ""))
    .filter((slug) => !DERIVED_PAGES.includes(slug))
    .sort();
};
/** Whether a guide page declares a diagram and whether it actually ships one. */
const declaresDiagram = (text) => /^diagram:\s*\S+/m.test(text) || /```mermaid/.test(text);

export function checkSiteCoverage(root) {
  const findings = [];
  const slugs = sidebarSlugs(root);
  const pages = shippedPages(root);

  for (const slug of pages) {
    // The splash landing (index.mdx) is the site root, not a sidebar entry.
    if (slug === "index") continue;
    if (!slugs.has(slug)) {
      findings.push({ check: "site-coverage", file: posix([...CONTENT, `${slug}.md`].join("/")), line: 1, what: `page "${slug}" has no sidebar owner entry in astro.config.mjs` });
    }
  }

  // Every guide page ships the diagram it declares (S2, AC7).
  for (const slug of pages) {
    if (!slug.startsWith("guides/") && !slug.startsWith("reference/")) continue;
    const raw = read(root, ...CONTENT, `${slug}.md`) ?? read(root, ...CONTENT, `${slug}.mdx`) ?? "";
    const declared = /^diagram:\s*(\S+)/m.exec(raw);
    if (!declared) continue;
    const ships = /```mermaid/.test(raw) || /<svg\b/.test(raw) || /\.svg\b/.test(raw);
    if (!ships) {
      findings.push({ check: "site-coverage", file: posix([...CONTENT, `${slug}.md`].join("/")), line: 1, what: `page "${slug}" declares a diagram and ships none` });
    }
  }

  // A committed derived reference page is a hand-edited catalog restatement (AC9).
  for (const rel of DERIVED_PAGES) {
    const pathRel = posix([...CONTENT, rel].join("/"));
    if (isTracked(root, pathRel)) {
      findings.push({ check: "site-coverage", file: pathRel, line: 1, what: `"${rel}" is a derived build input committed to the tree — a hand-edited catalog restatement (AC9)` });
    }
  }
  return findings;
}

/* ------------------------------------------------------------------ site-freshness */

export function checkSiteFreshness(root) {
  const findings = [];
  const distRoot = AT(root, ...DIST);
  const { consultable, manifest } = versionPrefixes(root);
  for (const [, prefix] of Object.entries(consultable)) {
    const at = AT(distRoot, prefix.slice(1), "llms.txt");
    if (!fs.existsSync(at)) {
      findings.push({ check: "site-freshness", file: posix([...DIST, prefix.slice(1), "llms.txt"].join("/")), line: 1, what: `llms.txt is missing from the consultable tree "${prefix}"` });
    }
  }
  // The landing's own locale trees: the build emits one per non-root locale
  // configured in astro.config.mjs (apps/site/.build/landing/<locale>/), and
  // the assembly copies them under the same relative path into dist/. A built
  // locale page the assembled site fails to ship is the `/es/` 404 class
  // defect: the language selector and the hreflang alternates point at it, so
  // a reader switching languages breaks. Locale trees come from the config's
  // `locales` block (the `root` locale renders at the landing root); a content
  // folder like `whats-new/` is the stable tree's page, never a locale, so it
  // is not read here.
  const landingBuild = AT(root, ...SITE, ".build", "landing");
  const config = read(root, ...SITE, "astro.config.mjs") ?? "";
  const localesAt = config.indexOf("locales:");
  const localeNames = (() => {
    if (localesAt === -1) return [];
    const open = config.indexOf("{", localesAt);
    if (open === -1) return [];
    let depth = 0;
    for (let at = open; at < config.length; at += 1) {
      if (config[at] === "{") depth += 1;
      else if (config[at] === "}") {
        depth -= 1;
        if (depth === 0) {
          // The body between the braces names one locale per `name: {`, with
          // the `root` locale rendering at the landing root (no tree).
          return [...config.slice(open + 1, at).matchAll(/^\s*([a-z][\w-]*):\s*\{/gm)].map((m2) => m2[1]).filter((name) => name !== "root");
        }
      }
    }
    return [];
  })();
  if (isDir(root, ...SITE, ".build", "landing") && localeNames.length > 0) {
    for (const locale of localeNames.sort()) {
      const rel = `${locale}/index.html`;
      if (fs.existsSync(AT(landingBuild, ...rel.split("/"))) && !fs.existsSync(AT(distRoot, ...rel.split("/")))) {
        findings.push({ check: "site-freshness", file: posix([...DIST, locale, "index.html"].join("/")), line: 1, what: `the landing build emitted the "${locale}/" locale tree but the assembled dist does not ship it — the language selector's path ${prefixFor(locale)} 404s` });
      }
    }
  }
  // A committed derived page (what's-new, reference/*) is a stale restatement.
  for (const rel of DERIVED_PAGES) {
    const pathRel = posix([...CONTENT, rel].join("/"));
    if (isTracked(root, pathRel)) {
      findings.push({ check: "site-freshness", file: pathRel, line: 1, what: `"${rel}" is a gitignored derived build input present in the committed tree` });
    }
  }
  if (!manifest || typeof manifest.stable !== "string") {
    findings.push({ check: "site-freshness", file: posix([...SITE, "versions.json"].join("/")), line: 1, what: "versions.json declares no stable tag" });
  } else if (typeof manifest.stable === "string" && manifest.stable.startsWith("v")) {
    // The release train rotates this manifest (scripts/release.ts rotateSiteVersions),
    // so a stable entry that lags behind the highest stable v-tag is a dropped
    // rotation, not a choice: the site would announce the previous version as
    // stable. A canary-style ref (a branch name) or a git-less tree cannot be
    // compared, so both stay outside the check's reach.
    const tags = gitTags(root, /^v\d+\.\d+\.\d+$/);
    if (tags.length > 0 && !tags.includes(manifest.stable)) {
      const highest = tags.sort(semverCompare).at(-1);
      if (semverCompare(manifest.stable, highest) < 0) {
        findings.push({ check: "site-freshness", file: posix([...SITE, "versions.json"].join("/")), line: 1, what: `versions.json declares stable "${manifest.stable}" but v-tag ${highest} exists — the release train's rotation did not reach this tree` });
      }
    }
  }
  return findings;
}

/** Stable v-tags known to the checkout's git, or [] outside a git tree. */
const gitTags = (root, pattern) => {
  const result = spawnSync("git", ["-C", root, "tag", "-l", "v*"], { encoding: "utf8" });
  if (result.status !== 0 || /not a git repository/i.test(result.stderr ?? "")) return [];
  return String(result.stdout || "").split("\n").map((tag) => tag.trim()).filter((tag) => pattern.test(tag));
};

/** The URL path a landing locale tree serves at (the landing is the site root). */
const prefixFor = (locale) => `/${locale}/`;

/** Ascending semver order for dotted numeric versions. */
const semverCompare = (a, b) => {
  const pa = a.replace(/^v/, "").split(".").map(Number);
  const pb = b.replace(/^v/, "").split(".").map(Number);
  return (pa[0] - pb[0]) || (pa[1] - pb[1]) || (pa[2] - pb[2]);
};

/* ------------------------------------------------------------------ runner-commands */

/**
 * The service names a site page may cite after `runner` — the closed set the
 * pages actually teach, so a typo cannot slip a second vocabulary in here. The
 * symbolic `runner <service>` form is real, but only **inside pi** (the
 * `agentic_workflow_run` tool mapping, owner:
 * `skills/runner-contract/references/RUNNER.md` §runner-mapping@1); a shell has
 * no `runner` executable, so a page that prints it as a command sends the
 * reader into `runner: command not found`.
 */
const RUNNER_SERVICES = [
  "setup-env",
  "doctor",
  "workflow-status",
  "elicitation",
  "unit-doc",
  "unit-route",
  "gate-receipt",
  "review-receipt",
  "version-parity-gate",
  "flow",
  "unit-lane",
  "batch-scheduler",
  "test-impact",
  "skill-context",
  "docs-generate",
  "roadmap",
  "journal",
  "relay",
  "dimension-regression",
  "ceremony",
].sort().join("|");

/** The literal command form: fence-start, an inline code span, or a `$` prompt,
 *  then `runner <known service>` — the copyable shape a reader would paste. */
const RUNNER_COMMAND_FENCE_RE = new RegExp(`(?:~{3,}|\`\`\`)[^\\n]*\\n(?:\\s*\\$\\s*)?runner\\s+(?:${RUNNER_SERVICES})\\b`, "m");
/** An inline-code mention (`\`runner setup-env --check\``), the prose form the
 *  guides use in tables. */
const RUNNER_INLINE_RE = new RegExp(`\`runner\\s+(?:${RUNNER_SERVICES})\\b[^\`]*\``);
/** The in-fence command line: a whole line that starts with the symbolic form
 *  (the fence state machine has already established the line sits in a fence). */
const RUNNER_LINE_RE = new RegExp(`^\\s*(?:\\$\\s+)?runner\\s+(?:${RUNNER_SERVICES})\\b`);
/** The sanctioned in-pi mapping mention: the line names the tool, pi, or the
 *  mapping's owner, so a citation is not mistaken for a command. */
const IN_PI_CONTEXT_RE = /(?:agentic_workflow_run|inside\s+pi|in\s+pi|in-pi|runner-mapping|the\s+pi\s+package|tool\s+mapping|maps\s+to)/i;

/** Whether a line sits inside a fenced code block (the recipe cards a walkthrough
 *  is made of). Fenced-only keeps a prose mention out of the command class.
 *  (Shared with the containment check's scanner of the same name.) */
const fencedRunnerLines = (lines) => {
  const inside = new Set();
  let inFence = false;
  for (const [index, line] of lines.entries()) {
    if (/^\s*(```|~~~)/.test(line)) {
      inFence = !inFence;
      inside.add(index);
      continue;
    }
    if (inFence) inside.add(index);
  }
  return inside;
};

/** runner-commands: a page teaching the symbolic `runner <service>` as a shell
 *  command is refused by file:line, with the in-pi mapping mention the one
 *  sanctioned citation. The scan reads committed site prose (markdown content
 *  plus the layout islands), not the built HTML — the defect is in the source
 *  a page is generated from. */
export function checkRunnerCommands(root) {
  const findings = [];
  const base = AT(root, ...CONTENT);
  // A derived build input (emitted from the catalogs per build, gitignored) is
  // rendered corpus, not a page this gate can edit — the catalogs' own releases
  // name the runner alongside the services. Only committed prose is judged.
  const files = walkFiles(base, { suffixes: [".md", ".mdx"] }).filter((file) => {
    const rel = posix(path.relative(AT(root, ...CONTENT), file)).replace(/\.(?:md|mdx)$/, "");
    return !DERIVED_PAGES.includes(rel) && !DERIVED_PAGES.includes(`${rel}.md`);
  });
  const wizard = AT(root, ...SITE, "src", "components", "InstallWizard.astro");
  if (fs.existsSync(wizard)) files.push(wizard);
  for (const file of files.sort()) {
    const text = fs.readFileSync(file, "utf8");
    const lines = text.split("\n");
    const fenced = fencedRunnerLines(lines);
    for (const [index, line] of lines.entries()) {
      const inFence = fenced.has(index) && !/^\s*(```|~~~)/.test(line);
      const hitsCommand = inFence ? RUNNER_LINE_RE.test(line) : RUNNER_INLINE_RE.test(line);
      if (!hitsCommand) continue;
      // The mention is sanctioned when its own context names the mapping — the
      // line itself or its immediately preceding line.
      const context = `${line}\n${lines[index - 1] ?? ""}`;
      if (IN_PI_CONTEXT_RE.test(context)) continue;
      findings.push({
        check: "runner-commands",
        file: posix(path.relative(root, file)),
        line: index + 1,
        what: `symbolic "runner …" printed as a shell command (a shell has no runner executable — outside pi the launcher is bunx/npx/pnpm at a dist-tag; owner: skills/runner-contract/references/RUNNER.md)`,
      });
    }
  }
  return findings;
}

/* ------------------------------------------------------------------ install-pin */

/** The install specs a docs page teaches for the Pi host: the wizard island's
 *  `data-aw-install` code and any `pi install npm:…` fence in the content.
 *  The docs tree documents one pin (stable → the published release's version,
 *  canary → `@canary`, archive → the tag's version — the mapping owned by
 *  `versions.mjs` §launcherPin), so a floating spec is the defect: a canary
 *  reader is told to install the stable package (unit
 *  local-site-header-install-fixes S3, PE-005/PE-006). Per-version pinning is
 *  build-time work (`InstallWizard`'s island pin and `rehype-launcher-pin`
 *  including the installer token), so this check reads the tree's own state —
 *  never a version list — and the freshness check stays the version owner.
 */
const PI_INSTALL_RE = /pi\s+install\s+npm:@gtrabanco\/pi-agentic-workflow(@[^\s'"`;<>},][^\s'"`;<>}]*)?/;

export function checkInstallPin(root) {
  const findings = [];
  const wizard = AT(root, ...SITE, "src", "components", "InstallWizard.astro");
  if (fs.existsSync(wizard)) {
    const text = fs.readFileSync(wizard, "utf8");
    const lines = text.split("\n");
    for (const [index, line] of lines.entries()) {
      // The island ships both the server-rendered line and the JS `commands.pi`
      // map the Copy button renders — every `pi install npm:…` mention in the
      // island is an install spec a reader can act on.
      const match = PI_INSTALL_RE.exec(line);
      if (!match || !match[0]) continue;
      if (!match[1]) {
        findings.push({
          check: "install-pin",
          file: posix(path.relative(root, wizard)),
          line: index + 1,
          what: `the wizard's Pi install spec carries no version pin — the docs tree documents one (${match[0]})`,
        });
      }
    }
  }
  const base = AT(root, ...CONTENT);
  for (const file of walkFiles(base, { suffixes: [".md", ".mdx"] })) {
    const rel = posix(path.relative(AT(root, ...CONTENT), file)).replace(/\.(?:md|mdx)$/, "");
    if (DERIVED_PAGES.includes(rel) || DERIVED_PAGES.includes(`${rel}.md`)) continue;
    const text = fs.readFileSync(file, "utf8");
    const lines = text.split("\n");
    for (const [index, line] of lines.entries()) {
      const match = PI_INSTALL_RE.exec(line);
      if (!match || !match[0]) continue;
      if (!match[1]) {
        findings.push({
          check: "install-pin",
          file: posix(path.relative(root, file)),
          line: index + 1,
          what: `a Pi installer line with no version pin — the docs tree documents one (${match[0]})`,
        });
      }
    }
  }
  return findings;
}

/**
 * The surfaces the containment check scans: every committed markdown artifact
 * outside `apps/site/` — AC13's scope is the whole tree minus the site's own
 * home. The frozen records (`docs/LOGS.md`, `docs/features/**`, `docs/fix/**`,
 * `docs/pre-spec/**`, `docs/generated/**`, `docs/research/**`) are history and
 * emitted projection, never a live surface a reader is walked through, so they
 * stay out like the `docs/` records the reading-coverage ledger excludes.
 */
const CONTAINMENT_SKIP = [
  /^apps\/site\//,
  /(?:^|\/)node_modules\//,
  /^docs\/(?:features|fix|pre-spec|generated|research|passive|telemetry)\//,
  /^docs\/LOGS\.md$/,
  /^docs\/ROADMAP\.md$/,
  /^CHANGELOG\.md$/,
  /^node_modules\//,
  /^\.git(?:\/|$)/,
  /^\.worktrees\//,
  /^\.agentic-workflow\//,
  /^\.pi\//,
  /\.test\.(?:mjs|ts)$/,
];

/** The README surfaces keep their own install block by CLAUSE §6.2: a README
 *  keeps identity, install, dev quickstart and the site pointer. Containment
 *  never refuses a README's own install fence — it refuses a *walkthrough*
 *  written anywhere else. */
const isReadmeSurface = (rel) => /(?:^|\/)README\.md$/.test(rel);

/**
 * The declared exemptions: where the install command and a pointer to the site
 * legitimately live, each with its reason so silence never buys a pass (the
 * same shape as `runner-launcher-drift`'s exemptions). One file may hold the
 * recipe because its whole job is to teach the install; everything else links
 * to the site instead.
 */
const CONTAINMENT_EXEMPTIONS = new Map([
  ["README.md", "CLAUSE §6.2 — the root README keeps its identity/install block and the site pointer"],
  ["CONTRIBUTING.md", "the contributor on-ramp names the local authoring install command"],
  ["template/AGENTS.md", "the scaffold a target project bootstraps with keeps the one install line it prints"],
  ["docs/workflow/REPLICATE.md", "the replication guide owns the `npx skills add` install walkthrough a new project follows — the site links to it, never copies it"],
  ["docs/workflow/MIGRATION.md", "the migration owner points an old install at REPLICATE.md and quotes the install form that line used"],
]);

/** The narrative-prose patterns: an install/walkthrough recipe the documentation
 *  site owns. They split the two habits a reader-facing walkthrough has — a
 *  fenced shell snippet that runs an install, and an imperative step telling the
 *  reader what to type next. A bare citation in running prose is a mention, not
 *  a recipe, and does not match: install-command requires the command in a fenced
 *  block on its own line, the walkthrough step an imperative opening.
 */
const NARRATIVE_PATTERNS = [
  { id: "install-command", re: /^\s*(?:\$\s+)?npx\s+skills\s+add\s+\S+|^\s*(?:\$\s+)?pi\s+install\s+npm:@\S+|^\s*(?:\$\s+)?npm\s+install\s+@gtrabanco\/\S+/ },
  { id: "walkthrough-step", re: /^\s*(?:\d+[.)]\s+|[-*]\s+)?(?:then\s+)?(?:open|type|run|start)\s+(?:your host agent|the agent|`?\/unit-lane`?|`?\/flow`?|your first unit)\b/i },
];

/** Whether a line sits inside a fenced code block (the recipe cards a walkthrough
 *  is made of). Fenced-only keeps a prose mention out of the containment class. */
const fencedLines = (lines) => {
  const inside = new Set();
  let inFence = false;
  for (const [index, line] of lines.entries()) {
    if (/^\s*```/.test(line)) {
      inFence = !inFence;
      inside.add(index);
      continue;
    }
    if (inFence) inside.add(index);
  }
  return inside;
};

/** Every committed markdown file outside the site and the frozen records. */
const containmentFiles = (root) => {
  const out = new Set();
  const visit = (rel) => {
    if (CONTAINMENT_SKIP.some((pattern) => pattern.test(rel))) return;
    const full = AT(root, rel);
    if (!fs.existsSync(full)) return;
    const stat = fs.statSync(full);
    if (stat.isDirectory()) {
      for (const entry of fs.readdirSync(full)) visit(`${rel}/${entry}`);
      return;
    }
    if (/\.(?:md|mdx)$/.test(rel)) out.add(rel);
  };
  for (const entry of fs.readdirSync(root)) visit(entry);
  return [...out].sort();
};

export function checkContainment(root) {
  const findings = [];
  for (const rel of containmentFiles(root)) {
    if (CONTAINMENT_EXEMPTIONS.has(rel)) continue;
    // A README surface keeps its own install fence by CLAUSE §6.2; only the
    // non-README prose is refused for narrating an install step.
    const readme = isReadmeSurface(rel);
    const text = read(root, ...rel.split("/")) ?? "";
    const lines = text.split("\n");
    const fenced = fencedLines(lines);
    for (const [index, line] of lines.entries()) {
      for (const pattern of NARRATIVE_PATTERNS) {
        if (pattern.id === "install-command" && (readme || !fenced.has(index))) continue;
        if (pattern.re.test(line)) {
          findings.push({ check: "containment", file: rel, line: index + 1, what: `narrative install/walkthrough prose outside apps/site (${pattern.id})` });
        }
      }
    }
  }
  return findings;
}

/* ------------------------------------------------------------------ driver */

export function audit(root = ROOT) {
  const findings = [
    ...checkSiteLinks(root),
    ...checkSiteCoverage(root),
    ...checkSiteFreshness(root),
    ...checkRunnerCommands(root),
    ...checkInstallPin(root),
    ...checkContainment(root),
  ];
  const byFile = (left, right) => `${left.file}:${left.line}${left.check}`.localeCompare(`${right.file}:${right.line}${right.check}`);
  findings.sort(byFile);
  return { root, findings };
}

export function report(result) {
  const lines = [`site-doctor — ${result.findings.length} finding(s) · ${CHECKS.length} check(s)`];
  for (const check of CHECKS) {
    const count = result.findings.filter((finding) => finding.check === check).length;
    lines.push(`${check} — ${count === 0 ? "ok" : `${count} finding(s)`}`);
  }
  for (const finding of result.findings) {
    lines.push(`FINDING ${finding.check} ${finding.file}:${finding.line} — ${finding.what}`);
  }
  lines.push(`verdict: ${result.findings.length === 0 ? "PASS" : "FAIL"}`);
  return lines.join("\n") + "\n";
}

function usage(message) {
  process.stderr.write(`site-doctor: ${message}\n${USAGE}\n`);
  process.exit(2);
}

function main(argv) {
  let root = ROOT;
  let only = null;
  let json = false;
  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg === "--help" || arg === "-h") {
      process.stdout.write(`${USAGE}\n\nchecks: ${CHECKS.join(" · ")}\n`);
      return 0;
    }
    if (arg === "--json") json = true;
    else if (arg === "--root") {
      const value = argv[index + 1];
      if (!value) usage("--root needs a directory");
      root = path.resolve(value);
      index += 1;
    } else if (arg === "--check") {
      const value = argv[index + 1];
      if (!value || !CHECKS.includes(value)) usage(`--check needs one of ${CHECKS.join(" | ")}`);
      only = value;
      index += 1;
    } else usage(`unknown argument ${arg}`);
  }
  const result = audit(root);
  const findings = only ? result.findings.filter((finding) => finding.check === only) : result.findings;
  if (json) {
    process.stdout.write(`${JSON.stringify({ root, findings, verdict: findings.length === 0 ? "PASS" : "FAIL" }, null, 2)}\n`);
  } else {
    process.stdout.write(report({ ...result, findings }));
  }
  return findings.length === 0 ? 0 : 1;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  process.exitCode = main(process.argv.slice(2));
}
