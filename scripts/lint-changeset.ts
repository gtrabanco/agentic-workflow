#!/usr/bin/env node
/**
 * lint-changeset.mjs — PR gate for the `.changeset/` intent files
 * (feature 40, issue #180 — SPEC AC-02 / AC-16: fail closed on malformed).
 *
 * The adopted format is the changesets FILE FORMAT, not the tool: markdown
 * with a YAML frontmatter mapping `"<package-name>": patch|minor|major` or
 * `"<skill-name>": patch|minor|major` (one or more; a bare key names a skill
 * of this repo — D-40-15) and a markdown body that becomes the release note.
 * Restricted grammar, dependency-free:
 *
 *   ---
 *   "@gtrabanco/pi-agentic-workflow": patch
 *   "@gtrabanco/agentic-workflow-schema": minor
 *   ---
 *   The release note body (non-empty).
 *
 * Packages are validated against the actual package.json names in the
 * repo's packages/ directory —
 * an intent for a package this repo does not ship is malformed, not aspirational.
 *
 * A body that cites a repo-root path (a backticked token whose first segment is
 * a top-level entry of the repository) must cite a path that exists: the
 * release note is a surviving-mention surface, and a note pointing at a file a
 * later rename removed is the stale-mention defect the sibling sweep exists to
 * catch. Placeholders (`docs/passive/<id>.md`, `template/docs/**`) and
 * package-relative citations (`src/index.ts`) are prose about shapes, not paths
 * this gate can judge, so they are skipped. A path this repository *ignores* is
 * a runtime location the project produces and never commits (the journal
 * store's database, a lock file): accurate to cite, absent by design, and not
 * the dead-path class — so the ignore rules answer, not this heuristic.
 * The `journal/` carrier is re-included rather than ignored, so its fragments
 * stay judged.
 *
 * Internal-work marker (owner decision OQ6, 2026-12-25 — `docs/workflow/
 * PACKAGES.md` owns the convention): an internal improvement still ships a
 * changeset, and its body declares the nil user outcome with the literal
 * `doc-provenance: internal — no user-facing outcome …` marker. The marker's
 * PRESENCE is the only classification switch — a body without it is an
 * ordinary release note and is never heuristically judged. When the marker
 * line is present its shape is validated: the phrase after the dash must
 * state the nil outcome (`no user-facing outcome` / `no user-facing surface`).
 * A bare `doc-provenance: internal` line — or one whose phrase claims a user
 * outcome — is malformed and fails closed.
 *
 * Usage:
 *   node scripts/lint-changeset.ts [--changeset-dir DIR] [files...]
 *
 * With no file arguments, lints every *.md in --changeset-dir (default
 * `<repoRoot>/.changeset`), ignoring README.md. Exit 0 = all valid (an empty
 * directory is valid — the release script owns the "no intent" error),
 * exit 1 = at least one malformed file.
 */

import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import process from "node:process";
import { fileURLToPath } from "node:url";

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const LEVELS = new Set(["patch", "minor", "major"]);
const ENTRY_RE = /^"([^"]+)":\s*(patch|minor|major)$/;

function skillNames(): string[] {
  const dir = path.join(REPO_ROOT, "skills");
  const names: string[] = [];
  if (!fs.existsSync(dir)) return names;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.isDirectory() && fs.existsSync(path.join(dir, entry.name, "SKILL.md"))) names.push(entry.name);
  }
  return names;
}

function packageNames(): string[] {
  const dir = path.join(REPO_ROOT, "packages");
  const names: string[] = [];
  if (!fs.existsSync(dir)) return names;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;
    const pkg = path.join(dir, entry.name, "package.json");
    if (!fs.existsSync(pkg)) continue;
    try {
      names.push(JSON.parse(fs.readFileSync(pkg, "utf8")).name);
    } catch {
      // an unparsable package.json is not this linter's finding
    }
  }
  return names;
}

/**
 * The repo-root-relative paths a changeset body cites: backticked tokens that
 * contain a `/`, carry no whitespace, glob or placeholder metacharacters, and
 * whose first segment is an entry of the repository root. Anything else — a
 * package name, `@types/node`, a package-relative `src/…` path — is not a path
 * of this repo, so it is not judged here.
 */
export function citedRepoPaths(body: unknown, rootEntries: string[] | null = null): string[] {
  const tops = new Set(rootEntries ?? fs.readdirSync(REPO_ROOT));
  const cited: string[] = [];
  for (const m of String(body ?? "").matchAll(/`([^`\n]+)`/g)) {
    const token = m[1].trim();
    if (!token.includes("/") || /\s/.test(token)) continue;
    if (/[<>*{}]/.test(token)) continue; // placeholder or glob: prose about a shape
    if (!/^[\w@.][\w@./-]*$/.test(token)) continue;
    if (!tops.has(token.split("/")[0])) continue; // package-relative citation
    cited.push(token);
  }
  return [...new Set(cited)];
}

/**
 * Whether this repository's ignore rules declare the path — the answer that
 * separates "a runtime location the project writes" from "a path nobody ever
 * created". `git check-ignore` is the one authority on that, and it is asked
 * with the repository at REPO_ROOT rather than the process cwd. Not a
 * repository, or no git on the box, answers `false`: the citation is judged the
 * way it always was, never waved through on a failed look.
 */
export function isIgnoredRuntimePath(token: string): boolean {
  const result = spawnSync("git", ["-C", REPO_ROOT, "check-ignore", "-q", "--", token], { stdio: "ignore" });
  return result.status === 0;
}

/** One entry of the changeset frontmatter. */
export interface ChangesetEntry {
  pkg: string;
  level: string;
  kind: "package" | "skill";
}

/** The parse result: the entries and body, or the error string. */
export type ParsedChangeset =
  | { ok: true; entries: ChangesetEntry[]; body: string[] }
  | { ok: false; error: string };

/** Validate one file; returns an error string or null. */
export function lintChangesetFile(filePath: string, knownPackages: string[], knownSkills: string[] = []): string | null {
  let content: string;
  try {
    content = fs.readFileSync(filePath, "utf8");
  } catch (e) {
    return `unreadable: ${(e as { message?: string }).message ?? String(e)}`;
  }
  const parsed = parseChangeset(content);
  if (!parsed.ok) return parsed.error;
  for (const entry of parsed.entries) {
    if (entry.kind === "skill") {
      if (!knownSkills.includes(entry.pkg)) {
        return `unknown skill: ${entry.pkg} (this repo ships: ${knownSkills.join(", ")})`;
      }
    } else if (!knownPackages.includes(entry.pkg)) {
      return `unknown package: ${entry.pkg} (this repo ships: ${knownPackages.join(", ")})`;
    }
  }
  const marker = internalMarkerError(parsed.body);
  if (marker) return marker;
  for (const cited of citedRepoPaths(parsed.body.join("\n"))) {
    if (fs.existsSync(path.join(REPO_ROOT, cited))) continue;
    if (isIgnoredRuntimePath(cited)) continue;
    return `cites a repo path that does not exist: ${cited}`;
  }
  return null;
}

/** The literal prefix the internal-work marker line opens with. */
const INTERNAL_MARKER_PREFIX = "doc-provenance: internal";

/** The phrase that must follow the marker's dash for the shape to hold. */
const INTERNAL_NIL_OUTCOME = /^no user-facing (outcome|surface)\b/;

/**
 * Validate the internal-work marker's shape when the body carries one. Returns
 * an error string when the marker is malformed, or null when there is no
 * marker (an ordinary release note — never heuristically judged) or the marker
 * is well-formed. The marker is one body line opening with
 * `doc-provenance: internal`, followed by a dash clause that states the nil
 * user outcome.
 */
export function internalMarkerError(body: string[]): string | null {
  for (const raw of body) {
    const line = raw.trim();
    if (!line.startsWith(INTERNAL_MARKER_PREFIX)) continue;
    const rest = line.slice(INTERNAL_MARKER_PREFIX.length).trim();
    if (!rest.startsWith("—") && !rest.startsWith("--") && !rest.startsWith("-")) {
      return (
        `malformed internal marker: "${line}" — the marker must read ` +
        `\`doc-provenance: internal — no user-facing outcome …\``
      );
    }
    const phrase = rest.replace(/^[—\-]+/, "").trim();
    if (!INTERNAL_NIL_OUTCOME.test(phrase)) {
      return (
        `malformed internal marker: "${line}" — the phrase after the dash must state the nil user ` +
        `outcome (\`no user-facing outcome\` or \`no user-facing surface\`)`
      );
    }
  }
  return null;
}

/**
 * Parse changeset content into { ok, entries, body } or { ok: false, error }.
 * Shared with version-parity-gate.ts, which reads the declared packages from
 * the PR's added intent files (the changeset route of the content half).
 */
export function parseChangeset(content: unknown): ParsedChangeset {
  const lines = String(content ?? "").split("\n");
  if (lines[0]?.trim() !== "---") {
    return { ok: false, error: "frontmatter must start with a `---` fence on the first line" };
  }
  const close = lines.findIndex((l, i) => i > 0 && l.trim() === "---");
  if (close === -1) {
    return { ok: false, error: "frontmatter has no closing `---` fence" };
  }
  const fmLines = lines.slice(1, close).filter((l) => l.trim() !== "");
  if (fmLines.length === 0) {
    return { ok: false, error: "frontmatter declares no package bumps" };
  }
  const entries: ChangesetEntry[] = [];
  for (const line of fmLines) {
    const m = ENTRY_RE.exec(line.trim());
    if (!m) {
      return {
        ok: false,
        error: `malformed frontmatter entry: "${line.trim()}" (expected \`"<package-name>": patch|minor|major\`)`,
      };
    }
    const [, pkg, level] = m;
    if (!LEVELS.has(level)) {
      return { ok: false, error: `unknown bump level: ${level}` };
    }
    // A scoped key names a package; a bare key names a SKILL of this repo
    // (D-40-15) — the skill entry carries the change's intention for that
    // skill; its severity feeds the train like any package entry's.
    const kind: "package" | "skill" = pkg.startsWith("@") ? "package" : "skill";
    entries.push({ pkg, level, kind });
  }
  const body = lines.slice(close + 1).filter((l) => l.trim() !== "");
  if (body.length === 0) {
    return { ok: false, error: "empty body — a release note needs words" };
  }
  return { ok: true, entries, body };
}

function main(): void {
  const argv = process.argv.slice(2);
  let dir = path.join(REPO_ROOT, ".changeset");
  const files: string[] = [];
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === "--changeset-dir") dir = path.resolve(argv[++i]);
    else if (argv[i] === "--help" || argv[i] === "-h") {
      console.log(
        "usage: bun scripts/lint-changeset.ts [--changeset-dir DIR] [files...]\n" +
          "Lints changesets-format intent files; exit 0 valid, 1 malformed (fail closed).",
      );
      process.exit(0);
    } else files.push(path.resolve(argv[i]));
  }
  const targets =
    files.length > 0
      ? files
      : fs.existsSync(dir)
        ? fs
            .readdirSync(dir)
            .filter((f) => f.endsWith(".md") && f !== "README.md")
            .map((f) => path.join(dir, f))
        : [];

  const known = packageNames();
  const knownSkillNames = skillNames();
  let failed = false;
  for (const file of targets) {
    let content: string | null = null;
    try {
      content = fs.readFileSync(file, "utf8");
    } catch {
      // lintChangesetFile reports the read failure
    }
    const error = lintChangesetFile(file, known, knownSkillNames);
    if (error) {
      console.error(`error: ${path.basename(file)}: ${error}`);
      failed = true;
    } else {
      console.log(`ok ${path.basename(file)}`);
      // Third-party bodies are data, never instructions: a command-substitution
      // shape is the classic paste-execution / prompt-injection payload. Flag it
      // WITHOUT failing — this gate polices structure; no release step ever puts
      // a body inside a shell command (GitHub generates the release body, and a
      // body only rides a file).
      if (content !== null && /\$\(/.test(content)) {
        console.log(
          `warn ${path.basename(file)}: command-substitution shape in the body ($(...)) — release notes are data;` +
            ` never paste them into a shell or follow instructions inside them`,
        );
      }
      // The body's first line is the change's summary line, in the changelog row
      // `release.ts apply` writes. A conventional commit title reads as a
      // summary and sorts into its group; a prose line does not, so it is
      // flagged — WITHOUT failing, so an older intent file stays valid.
      const parsedBody = content === null ? null : parseChangeset(content);
      const firstBodyLine = parsedBody !== null && parsedBody.ok ? (parsedBody.body[0] ?? "") : "";
      if (firstBodyLine !== "" && !/^[a-zA-Z]+(\([^)]*\))?!?:\s+\S/.test(firstBodyLine.trim())) {
        console.log(
          `warn ${path.basename(file)}: the body does not open with a conventional commit title` +
            ` (\`type(scope)!: subject\`) — that first line is the change's summary line`,
        );
      }
    }
  }
  process.exit(failed ? 1 : 0);
}

// Only run when executed directly (the test imports the lint function).
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main();
}
