#!/usr/bin/env node
/**
 * secret-scan.mjs — the deterministic push-range secret scan (issue #487).
 *
 * The defect it exists for: the repository's only barrier against a committed
 * credential was one line of the `review-security` checklist, conducted by a
 * model inside a review pass that can be skipped. The leak path the issue names
 * is cheap — a real token pasted into a fixture, a test, a log line or a
 * session-fragment example under `docs/`, riding a prose-only push that skips
 * every test-bearing gate step.
 *
 * Why it lives here: issue #552's owner decision — "secret scan sin el local-gate
 * debe estar en el template de agentic workflow" — a target project has no
 * `scripts/local-gate.ts`, so the scan cannot depend on it. This file is the
 * one implementation; `secret-scan.sh` beside it is the runner a project arms as
 * a `pre-push` hook, and the repository that ships it calls this same file from
 * its own gate step. A second copy anywhere is the defect.
 *
 * Where: the scanned root — `--root <dir>`, default: the caller's git
 * working-tree top. Deliberately not the module's own directory (a project
 * carries this file at `.agentic-workflow/hooks/`) and not the raw working
 * directory: `git ls-files` answers relative to it, so a run from a subdirectory
 * would silently scan less. A `pre-push` hook already runs at the tree's top, so
 * both doors agree.
 *
 * What it reads: the added lines of a push range (`--base`, default: the first
 * candidate that adds lines — the upstream merge-base, then `origin/main`'s,
 * skipping one already in sync with HEAD — then the whole tracked tree when
 * none resolves: a shallow CI clone has no range, a range-less hook must still
 * be judged, and a candidate that adds nothing must never read as an empty
 * pass — the fallback is *more* scanning, never a skip). Every
 * tracked text path is in scope; no directory is exempt.
 *
 * The rules are shapes, not guesses, and the closed set is `RULES`:
 *
 *   private-key           a PEM private-key header
 *   github-token          `gh[pousr]_…` and `github_pat_…`
 *   gitlab-token          `glpat-…`
 *   openai-key            `sk-…`, `sk-proj-…`, `sk-ant-…`
 *   aws-access-key        `AKIA`/`ASIA`/`ABIA`/`ACCA` + 16 upper-case base32
 *   google-api-key        `AIza` + 35
 *   slack-token           `xox[baposr]-…`
 *   npm-token             `npm_` + 36
 *   sendgrid-key          `SG.` + 22 + `.` + 43
 *   jwt                   three base64url segments behind `eyJ`
 *   credential-assignment `<key name>[:=] <payload>` — quoted or bare (a dotenv,
 *                         ini or YAML line carries no quotes), the key name may
 *                         be the tail of a longer identifier (`DB_PASSWORD=`),
 *                         and the payload passes the entropy and placeholder
 *                         floors (the issue's "high-entropy payloads" half)
 *   connection-string     `scheme://user:<payload>@host`
 *
 * Fails closed, in the gate's own conventions: one `FINDING <file>:<line> —
 * <rule>: <detail>` line per finding, a tally, then `verdict: PASS|FAIL`.
 * exit 0 only on PASS, 1 on a finding, 2 on a usage error — including an
 * unreadable tree, an unresolvable `--base` and a malformed allowlist, because
 * a scanner that cannot look must never report nothing to see.
 *
 * A match is never echoed: the detail carries a 4-character prefix and the
 * payload's length, so a finding in a CI log does not republish the secret it
 * caught.
 *
 * The allowlist is the only way a benign shape stops being a finding: one entry
 * per `path` (+ `*` glob) and `rule` (`*` allowed), each with a reason. It is
 * project configuration, never implementation: `--allowlist <path>` (relative to
 * the root) or the default `.agentic-workflow/hooks/secret-scan-allowlist.json`,
 * and an absent file allows nothing. An entry that matches nothing in whole-tree
 * mode is itself a finding, so the file cannot rot into silence.
 *
 * Known limit (declared, not silent): a binary container — an archive, a
 * compiled artifact, a compressed chunk — is skipped by extension or by a NUL
 * byte. There is no size ceiling: a ceiling would be a blind spot, and the
 * largest tracked text file in this repository is the journal at 1.6 MB.
 *
 * Read-only: it writes nothing, calls no network, and holds no state between
 * runs. Its corpus is the shipping repository's `scripts/secret-scan.test.mjs`;
 * the template's own entry-point suite is `tests/test-secret-scan.sh` beside it.
 */

import fs from "node:fs";
import path from "node:path";
import process from "node:process";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

/** The project's allowlist, resolved under the scanned root — the
 *  `hooks/guard-allow.txt` pattern: a file the project writes, never one the
 *  scanner carries, and an absent file allows nothing. */
export const DEFAULT_ALLOWLIST_REL = ".agentic-workflow/hooks/secret-scan-allowlist.json";
const SCHEMA = "secret-scan@1";

/** The scanned root: the caller's git working-tree top, or `null` when the
 *  directory is not inside a checkout. Deliberately not the module's directory
 *  (a project carries this file at `.agentic-workflow/hooks/`) and not the raw
 *  working directory (`git ls-files` would answer relative to it, so a run from
 *  a subdirectory would silently scan less). */
export function resolveRoot(directory = process.cwd()) {
  const result = spawnSync("git", ["-C", directory, "rev-parse", "--show-toplevel"], { encoding: "utf8" });
  if (result.status !== 0 || result.error !== undefined) return null;
  const top = result.stdout.trim();
  return top === "" ? null : path.resolve(top);
}

/** `git ls-files`/`git diff` over a large tree: the same 64 MiB ceiling the
 *  other push-range gates use, because spawnSync's 1 MiB default kills a range
 *  whose diff is larger than a big commit. */
const GIT_MAX_BUFFER = 64 * 1024 * 1024;

/** The closed rule vocabulary. Adding a provider shape adds a row here, a
 *  pattern below and a positive case in the suite — never a second scan.
 *  Order is report order within one line. */
export const RULES = Object.freeze([
  "private-key",
  "github-token",
  "gitlab-token",
  "openai-key",
  "aws-access-key",
  "google-api-key",
  "slack-token",
  "npm-token",
  "sendgrid-key",
  "jwt",
  "credential-assignment",
  "connection-string",
]);

/**
 * The one rule that is a *file* fact rather than a line shape (issue #937 S2): a
 * path the project declared a secret holder, found tracked anyway.
 *
 * It is declared apart from `RULES` on purpose. `RULES` is the closed provider
 * vocabulary the journal's redactor mirrors one-for-one
 * (`packages/agentic-workflow/src/credential-shapes/`), and this finding detects
 * no credential shape at all — it reads the project's own declaration. Keeping
 * it in `RULES` would make a vocabulary change on one side a suite failure on the
 * other for no reason, and would tempt a second credentials vocabulary into
 * existence (IR11).
 */
export const DECLARED_PATH_RULE = "secret-declared-path-tracked";

/**
 * The config-declared canary-prefix finding (issue #969). Like
 * `DECLARED_PATH_RULE`, it is declared apart from `RULES`: the closed provider
 * vocabulary the journal's redactor mirrors one-for-one stays untouched (IR11),
 * while a canary *prefix* is the project's own declaration. The finding is
 * still a line shape — a tracked line carrying a declared canary prefix is a
 * deterministic exfiltration alarm — and it never echoes the matched value.
 */
export const CANARY_RULE = "secret-canary-match";

/** The `.gitignore` markers a project writes to declare its secret holders. */
export const SECRETS_SECTION_START = "# START: Secrets";
export const SECRETS_SECTION_END = "# END: Secrets";
export const GITIGNORE_REL = ".gitignore";

/** Where the unified config lives in a project, per stem and extension. Resolved
 *  here instead of imported from the crate: a scaffolded project installs the
 *  hooks alone and has no crate to import, and this file is the whole scanner. */
export const PROJECT_CONFIG_DIR = ".pi";
export const CONFIG_STEM = "agentic-workflow";
export const CONFIG_EXTENSIONS = Object.freeze([".json", ".jsonc", ".json5"]);

/**
 * The prefix-anchored provider rules. A prefix is what makes a shape specific
 * enough to judge without a context window; the floors are detection floors
 * (long enough that prose cannot reach them), never a claim about a documented
 * byte count — GitHub's own docs note the installation-token format is being
 * extended, which is why the GitHub floor is not an equality.
 */
const PROVIDER_PATTERNS: ReadonlyArray<[string, RegExp]> = Object.freeze([
  ["github-token", /\bgh[pousr]_[A-Za-z0-9]{20,}\b/],
  ["github-token", /\bgithub_pat_[A-Za-z0-9_]{20,}\b/],
  ["gitlab-token", /\bglpat-[A-Za-z0-9_-]{20,}\b/],
  ["openai-key", /\bsk-(?:ant-|proj-)?[A-Za-z0-9_-]{20,}\b/],
  ["aws-access-key", /\b(?:AKIA|ASIA|ABIA|ACCA)[A-Z0-9]{16}\b/],
  ["google-api-key", /\bAIza[0-9A-Za-z_-]{35}\b/],
  ["slack-token", /\bxox[abposr]-[A-Za-z0-9-]{10,}\b/],
  ["npm-token", /\bnpm_[A-Za-z0-9]{36}\b/],
  ["sendgrid-key", /\bSG\.[A-Za-z0-9_-]{22}\.[A-Za-z0-9_-]{43}\b/],
  ["jwt", /\beyJ[A-Za-z0-9_-]{10,}\.eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\b/],
]);

const PRIVATE_KEY = /-----BEGIN (?:[A-Z0-9]+ )*PRIVATE KEY(?: BLOCK)?-----/;

/** `<key name>: "<payload>"` — the key name is the context, the payload decides.
 *  The quote is optional: a dotenv, ini or YAML line carries none, and the key
 *  name may be the tail of a longer identifier (`DB_PASSWORD=`), so the boundary
 *  before it is any non-alphanumeric while the boundary after it stays strict
 *  (`[:=]` must follow) — that is what keeps `tokenizer=` out. The bare branch
 *  stops at whitespace, quotes and the statement punctuation a code line puts
 *  after a value. */
const ASSIGNMENT = /(?:^|[^A-Za-z0-9])(api[_-]?key|apikey|api[_-]?token|secret[_-]?key|secret|token|access[_-]?token|auth[_-]?token|password|passwd|pwd|client[_-]?secret|private[_-]?key|credential)["']?\s*[:=]\s*(?:(['"`])([^'"`\s]{8,})\2|([^\s'"`;,\)\]}]{8,}))/gi;

/** `<scheme>://<user>:<payload>@<host>` — no key name, so the shape is the rule. */
const CONNECTION = /\b[a-z][a-z0-9+.-]*:\/\/[^/\s:@]+:([^/\s@]{8,})@/gi;

/** The payload floors. A payload must look like a credential, not like a word. */
const PAYLOAD_MIN_LENGTH = 12;
const PAYLOAD_MIN_ENTROPY = 3.0;
const UNMIXED_MIN_ENTROPY = 4.2;
const PLACEHOLDER_WORDS = Object.freeze([
  "placeholder",
  "todo",
  "tbd",
  "fixme",
  "changeme",
  "change-me",
  "change_me",
  "replace",
  "example",
  "sample",
  "dummy",
  "fake",
  "redacted",
  "secret",
  "token",
  "password",
  "string",
  "not-real",
  "notreal",
]);

/** Containers a text pass cannot judge. Extension first, then the NUL byte. */
const BINARY_EXTENSIONS = new Set([
  ".gz", ".tgz", ".zip", ".bz2", ".xz", ".7z", ".tar", ".rar",
  ".png", ".jpg", ".jpeg", ".gif", ".webp", ".ico", ".bmp", ".tiff",
  ".pdf", ".psd", ".woff", ".woff2", ".ttf", ".otf", ".eot",
  ".so", ".dylib", ".dll", ".node", ".wasm", ".jar", ".class", ".pyc",
  ".p12", ".pfx", ".jks", ".keystore", ".bin", ".dat", ".mp3", ".mp4", ".mov",
]);

const USAGE = `usage: secret-scan [--root <dir>] [--base <rev>] [--all] [--allowlist <path>] [--json]

  --root <dir>       the tree to scan (default: the caller's git working-tree top)
  --base <rev>       the push range's base (default: the first candidate that adds
                     lines — the upstream merge-base, then origin/main's — else
                     the whole tracked tree)
  --allowlist <path> the allowlist file, relative to the root (default:
                     ${DEFAULT_ALLOWLIST_REL}; an
                     absent file allows nothing)
                whole tracked tree)
  --all         scan every tracked file at the head, not a range (exclusive
                with --base)
  --json        one JSON object instead of the fixed text block

stdout: one "ALLOWLISTED <file>:<line> — <rule>" line per allowlisted hit, one
"FINDING <file>:<line> — <rule>: <detail>" line per finding, the tally, the
verdict. exit: 0 pass · 1 findings · 2 usage`;

function usage(message: string) {
  process.stderr.write(`secret-scan: ${message}\n`);
  process.stderr.write(`${USAGE}\n`);
  process.exit(2);
}

/** Shannon entropy per character, base 2. The issue's "high-entropy payloads". */
export function entropy(value: unknown) {
  const text = String(value ?? "");
  if (text.length === 0) return 0;
  const counts = new Map();
  for (const char of text) counts.set(char, (counts.get(char) ?? 0) + 1);
  let total = 0;
  for (const count of counts.values()) {
    const share = count / text.length;
    total -= share * Math.log2(share);
  }
  return total;
}

/** A match is never echoed: a 4-character prefix and the length only. */
export function redact(value: unknown) {
  const text = String(value ?? "");
  if (text.length <= 8) return `***(${text.length} chars)`;
  return `${text.slice(0, 4)}…(${text.length} chars)`;
}

/** A value that references something else is not a credential: `${{ … }}`,
 *  `${VAR}`, `<placeholder>`, `%(…)s`. */
export function referenceFault(value: unknown) {
  const text = String(value ?? "");
  if (/^\$\{[^}]*\}$/.test(text)) return "an interpolation, not a credential";
  if (/^\$[A-Za-z_][A-Za-z0-9_]*$/.test(text)) return "an interpolation, not a credential";
  if (/^\$\([^)]*\)$/.test(text)) return "a command substitution, not a credential";
  if (/^\{\{.*\}\}$/.test(text)) return "a template expression, not a credential";
  if (/^<[^>]*>$/.test(text)) return "a placeholder, not a credential";
  if (/^%\([^)]*\)s?$/.test(text)) return "a template expression, not a credential";
  if (text.includes("${")) return "a template interpolation, not a credential";
  return null;
}

/** A documented placeholder is not a credential, and neither is filler. */
export function placeholderFault(value: unknown) {
  const text = String(value ?? "");
  if (/^(?:x{3,}|\*{3,}|\.{3,}|-{3,}|_+|0+)$/.test(text)) return "a filler run, not a credential";
  const lowered = text.toLowerCase();
  for (const word of PLACEHOLDER_WORDS) {
    if (lowered.includes(word)) return `the placeholder "${word}", not a credential`;
  }
  if (/(?:^|[-_])your[-_]/.test(lowered) || /[-_]here$/.test(lowered)) return "a placeholder, not a credential";
  return null;
}

/**
 * The payload floor: length, reference and placeholder refusals, then the
 * entropy test the issue names. A payload mixing letters and digits is judged on
 * entropy alone; an unmixed one has to clear a higher bar, because a run of
 * digits or a word with a hyphen is not a credential.
 */
export function payloadFault(value: unknown) {
  const text = String(value ?? "");
  if (text.length < PAYLOAD_MIN_LENGTH) return `too short: ${text.length} char(s)`;
  // A value that begins with `/` is an absolute path or a literal pattern
  // (`const X_TOKEN = /re/`), never a credential — the shape the widened
  // assignment boundary started flagging (external-verify correction batch).
  if (text.startsWith("/")) return "a path or a literal pattern, not a credential";
  const reference = referenceFault(text);
  if (reference) return reference;
  const placeholder = placeholderFault(text);
  if (placeholder) return placeholder;
  const measured = entropy(text);
  const mixed = /[A-Za-z]/.test(text) && /\d/.test(text);
  if (!mixed && measured < UNMIXED_MIN_ENTROPY) {
    return `no credential shape: no letter-and-digit mix and entropy ${measured.toFixed(2)}`;
  }
  if (measured < PAYLOAD_MIN_ENTROPY) return `entropy ${measured.toFixed(2)} is below the credential floor`;
  return null;
}


/** A canary declaration is a prefix, never a full value (issue #969): the scan
 *  matches the exact literal prefix, so a declaration whose own form clears the
 *  scan's payload floors (length and entropy, mixed or unmixed) looks like a
 *  credential and is refused — a canary value never enters config or tree. */
const CANARY_MAX_LENGTH = 64;
const CANARY_MAX_ENTRIES = 64;

export function canaryPrefixFault(value: unknown) {
  if (typeof value !== "string") return "is not a string";
  if (value === "") return "is empty";
  if (value.length > CANARY_MAX_LENGTH) return `exceeds ${CANARY_MAX_LENGTH} characters`;
  if (/\s/u.test(value)) return "carries whitespace";
  const measured = entropy(value);
  const mixed = /[A-Za-z]/u.test(value) && /\d/u.test(value);
  const looksLikeToken =
    value.length >= PAYLOAD_MIN_LENGTH &&
    (mixed ? measured >= PAYLOAD_MIN_ENTROPY : measured >= UNMIXED_MIN_ENTROPY);
  if (looksLikeToken) {
    return `looks like a full token value, not a prefix (length ${value.length}, entropy ${measured.toFixed(2)}); declare only the constant prefix`;
  }
  return null;
}

export function canariesFault(value: unknown) {
  if (!Array.isArray(value)) return "must be an array of prefixes";
  if (value.length > CANARY_MAX_ENTRIES) return `declares ${value.length} prefixes; at most ${CANARY_MAX_ENTRIES} are supported`;
  for (let index = 0; index < value.length; index += 1) {
    const fault = canaryPrefixFault(value[index]);
    if (fault !== null) return `carries canaries[${index}] that ${fault}`;
  }
  return null;
}

/** Exact-prefix canary matching at a token boundary (issue #969): the declared
 *  prefix is a literal shape, never a regular expression, and the rest of the
 *  value never enters the finding. */
function canaryMatches(text: string, prefix: string) {
  if (typeof prefix !== "string" || prefix === "") return false;
  let from = 0;
  for (;;) {
    const at = text.indexOf(prefix, from);
    if (at === -1) return false;
    if (at === 0 || !/[A-Za-z0-9_]/.test(text[at - 1])) return true;
    from = at + 1;
  }
}

/** One line, every rule, at most one finding per rule. `extraRules` are the
 *  project's own declared shapes (issue #937 S4), matched before the shipped
 *  provider patterns so a house format reports under its declared name; a
 *  declared canary prefix (issue #969) adds the typed `secret-canary-match`
 *  finding and never echoes the matched value. */
export function scanLine(line: string, extraRules: Array<{ pattern: RegExp; name: string }> = [], canaries: readonly string[] = []) {
  const text = String(line ?? "");
  const hits: Array<{ rule: string; detail: string }> = [];
  const seen = new Set();
  const add = (rule: string, detail: string) => {
    if (seen.has(rule)) return;
    seen.add(rule);
    hits.push({ rule, detail });
  };
  for (const prefix of canaries) {
    if (canaryMatches(text, prefix)) add(CANARY_RULE, `matches declared canary prefix "${prefix}"`);
  }
  for (const rule of extraRules) {
    const match = rule.pattern.exec(text);
    if (match) add(rule.name, `value "${redact(match[0])}"`);
  }
  if (PRIVATE_KEY.test(text)) add("private-key", "a private-key header");
  for (const [rule, pattern] of PROVIDER_PATTERNS) {
    const match = pattern.exec(text);
    if (match) add(rule, `value "${redact(match[0])}"`);
  }
  for (const match of text.matchAll(ASSIGNMENT)) {
    const payload = match[3] ?? match[4];
    if (payloadFault(payload) === null) add("credential-assignment", `value "${redact(payload)}"`);
  }
  for (const match of text.matchAll(CONNECTION)) {
    const payload = match[1];
    if (payloadFault(payload) === null) add("connection-string", `password "${redact(payload)}"`);
  }
  return hits;
}

/** A whole file's worth of lines, with their new-side line numbers. */
export function scanText(text: string, extraRules: Array<{ pattern: RegExp; name: string }> = [], canaries: readonly string[] = []) {
  const findings: any[] = [];
  String(text ?? "")
    .split("\n")
    .forEach((line, at) => {
      for (const hit of scanLine(line, extraRules, canaries)) findings.push({ line: at + 1, rule: hit.rule, detail: hit.detail });
    });
  return findings;
}

/**
 * The added lines of a unified diff, with the new-side file and line number.
 * Only `+` lines count: a range is judged by what it adds, so a secret the range
 * removes is the repair and never a finding.
 */
export function addedLines(diffText: string) {
  const added = [];
  let file = null;
  let lineNumber = 0;
  let inHunk = false;
  for (const raw of String(diffText ?? "").split("\n")) {
    if (raw.startsWith("diff --git ") || raw.startsWith("Binary files ")) {
      file = null;
      inHunk = false;
      continue;
    }
    if (raw.startsWith("+++ ")) {
      const target = raw.slice(4).trim();
      file = target === "/dev/null" ? null : target.replace(/^b\//, "");
      inHunk = false;
      continue;
    }
    if (raw.startsWith("--- ") || raw.startsWith("index ") || raw.startsWith("new file mode ") || raw.startsWith("deleted file mode ") || raw.startsWith("similarity index ")) continue;
    const hunk = /^@@ -\d+(?:,\d+)? \+(\d+)(?:,\d+)? @@/.exec(raw);
    if (hunk) {
      lineNumber = Number(hunk[1]);
      inHunk = true;
      continue;
    }
    if (!inHunk || file === null) continue;
    if (raw.startsWith("+")) {
      added.push({ file, line: lineNumber, text: raw.slice(1) });
      lineNumber += 1;
      continue;
    }
    if (raw.startsWith(" ")) {
      lineNumber += 1;
      continue;
    }
  }
  return added;
}

/** The findings of a unified diff, one per finding per line. */
export function scanDiff(diffText: string, extraRules: Array<{ pattern: RegExp; name: string }> = [], canaries: readonly string[] = []) {
  const findings = [];
  for (const entry of addedLines(diffText)) {
    for (const hit of scanLine(entry.text, extraRules, canaries)) {
      findings.push({ file: entry.file, line: entry.line, rule: hit.rule, detail: hit.detail });
    }
  }
  return findings;
}

/** Every tracked path, sorted; `null` when this is not a git checkout. */
export function trackedFiles(root: string): string[] | null {
  const result = spawnSync("git", ["-C", root, "ls-files", "-z"], { encoding: "utf8", maxBuffer: GIT_MAX_BUFFER });
  if (result.status !== 0) return null;
  return result.stdout.split("\0").filter(Boolean).sort();
}

/**
 * The paths a `.gitignore` declares between its markers — the section itself,
 * nothing outside it.
 *
 * The markers bound the declaration, so a `.gitignore` without them declares
 * nothing and an unterminated section declares nothing either: a half-written
 * section would otherwise make every line below it a secret path. Comments and
 * blank lines are prose, never paths. A negation (`!.env.example`) is kept
 * verbatim and matched as a pattern, because that is what the project wrote.
 */
export function declaredSecretPaths(text: string): string[] {
  const lines = String(text ?? "").split("\n").map((line) => line.trim());
  const start = lines.indexOf(SECRETS_SECTION_START);
  if (start === -1) return [];
  const end = lines.indexOf(SECRETS_SECTION_END, start + 1);
  if (end === -1) return [];
  return lines.slice(start + 1, end).filter((line) => line !== "" && !line.startsWith("#"));
}

/** The declarations of the root `.gitignore`, or `[]` when it has none. */
export function readDeclaredSecretPaths(root: string): string[] {
  const file = path.join(root, GITIGNORE_REL);
  if (!fs.existsSync(file)) return [];
  try {
    return declaredSecretPaths(fs.readFileSync(file, "utf8"));
  } catch {
    // An unreadable declaration is judged by the tree read below: the scanner
    // never invents a finding it cannot support.
    return [];
  }
}

/**
 * A few glob spellings a `.gitignore` uses that this scanner's own matcher
 * (`globToRegExp`) does not: a trailing `/` means a directory and everything
 * under it, a leading `**\/` matches at any depth, and `**` crosses separators.
 * The comparison runs against tracked paths only, so a directory entry is judged
 * by the files it contains.
 */
function declarationMatches(declaration: string, file: string) {
  const negated = declaration.startsWith("!");
  const pattern = negated ? declaration.slice(1) : declaration;
  if (pattern === "") return false;
  if (pattern.endsWith("/")) {
    const directory = pattern.replace(/\/+$/u, "");
    return file === directory || file.startsWith(`${directory}/`) || file.split("/").includes(directory);
  }
  return gitignorePathMatches(pattern, file);
}

/**
 * One declaration against one tracked path, read the way `.gitignore` reads
 * it — not the way one anchored regex anchors.
 *
 * A declaration with no separator in it (`*.key`, `.env`, a bare `secrets`)
 * may match at any depth, which is how `git` judges it — that is what makes
 * the scaffold's shipped defaults find `certs/server.key`, not only a
 * root-level `server.key`. A declaration that carries a separator (`certs/*`,
 * `docs/examples/*.md`) is anchored to the `.gitignore`'s own level, the root
 * here, so it matches from the first path segment on. A leading `**` says
 * "any depth" in its own words and is judged the same way a slash-less
 * spelling is. Inside one segment `*` and `?` stay below the separators and a
 * two-star segment between two separators crosses them, so the compiled
 * matcher reads the declaration the same way the walk would — with the
 * compilation paid once per spelling, never once per
 * (declaration × file) pair.
 */
function gitignorePathMatches(pattern: string, file: string) {
  return declarationRegExp(pattern).test(file);
}

/**
 * The per-declaration matcher, compiled once per spelling and memoized: the
 * declaration set is invariant for a whole scan, so the compilation happens
 * once per declaration, never once per (declaration × file) pair — a 20k-file
 * tree against a ten-entry section is a few dozen RegExp objects, not the
 * hundreds of thousands the per-pair compile cost.
 *
 * The compiled form is the same walk as one RegExp: a two-star segment
 * followed by a separator becomes the optional crossing — zero directories
 * count too, which is how `git` reads `a/**<slash>b` against `a/b` — a bare
 * two-star becomes the dot-star that crosses everything, `*` and `?` stay
 * inside one segment, and a declaration with a fixed first segment anchors to
 * the root. A floating declaration (slash-less, or opening with the two-star
 * segment) compiles to a start-or-separator-anchored tail, so the one object
 * answers every depth the walk would have tried — including a root-level
 * path, where that anchor matches the start itself. A trailing two-star keeps
 * the dot-star that swallows the rest of the path, which is how a bare
 * directory name (`secrets`) comes to hold everything under it, the way `git`
 * reads it.
 */
const declarationRegExpCache = new Map();
function declarationRegExp(pattern: string) {
  let compiled = declarationRegExpCache.get(pattern);
  if (compiled === undefined) {
    const anchored = pattern.includes("/") && !pattern.startsWith("**/");
    let out = "";
    for (let index = 0; index < pattern.length; index += 1) {
      const char = pattern[index];
      if (char === "\\" && index + 1 < pattern.length) {
        // A backslash escapes the next character, which is how `.gitignore`
        // writes a literal `*`, `?` or space: the pair lands in the pattern
        // as the bare character, metacharacters quoted.
        out += pattern[index + 1].replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        index += 1;
        continue;
      }
      if (char === "*") {
        if (pattern[index + 1] === "*") {
          // A two-star segment followed by a separator crosses directories
          // (leading or middle `**/`), and the crossing is optional — zero
          // directories count too. A `**` that starts a segment with no
          // separator after it (a trailing `**`) crosses everything inside
          // what it follows. Any other two-star — one glued inside a segment
          // (`a**b`) — is `git`'s "regular asterisks": it stays inside one
          // segment like `*` does.
          if (pattern[index + 2] === "/") {
            out += "(?:.*/)?";
            index += 2;
          } else if (index === 0 || pattern[index - 1] === "/") {
            out += ".*";
            index += 1;
          } else {
            out += "[^/]*";
            index += 1;
          }
        } else out += "[^/]*";
      } else if (char === "?") out += "[^/]";
      else out += char.replace(/[.+^${}()|[\]\\]/g, "\\$&");
    }
    // `$` alone would make the declaration match only a whole file path. But
    // `git` also ignores everything under a directory a declaration names, so
    // a match that stops at a segment boundary pulls the rest of the path:
    // `secrets` holds `secrets/x.txt`, `certs/*` holds `certs/sub/deep/c.txt`.
    // The `(?:/.*)?$` tail is that pull — the same match, or the same match
    // plus every file under what it named.
    compiled = new RegExp(anchored ? `^${out}(?:/.*)?$` : `(?:^|/)${out}(?:/.*)?$`);
    declarationRegExpCache.set(pattern, compiled);
  }
  return compiled;
}

/**
 * The project's declared extra rule shapes (issue #937 S4) and canary prefixes
 * (issue #969) — the extension points the closed `RULES` table owns, never a
 * second credentials vocabulary.
 *
 * Reads `${root}/.pi/agentic-workflow.<json|jsonc|json5>` directly rather than
 * importing the unified config: a scaffolded project installs the hooks alone,
 * so the scanner may not depend on the crate. The section's schema is the
 * schema package's (`SECRETS_SCAN_SCHEMA`), and this reader accepts exactly
 * what it accepts: an absent section adds no shape, a malformed one is a usage
 * error (a shape the config refuses must never be silently skipped here), and a
 * name that shadows a shipped rule is refused because the closed table is this
 * module's own (IR11). `canaries` carries constant prefixes only — a
 * token-shaped declaration is refused like a malformed shape.
 *
 * `.jsonc`/`.json5` are read with comment and trailing-comma stripping, which
 * is the subset a hand-written config actually uses; anything the strip cannot
 * make parse is the same usage error as invalid JSON. The strip never runs on
 * a plain `.json` file: a trailing comma is jsonc's convenience, but a
 * quantifier like `{24,}` is the declared shape, and the extension the file
 * carries is the only fact that separates them (a plain-JSON read shows the
 * project the pattern it wrote, byte for byte).
 */
export function loadExtraRules(root: string): { rules: Array<{ name: string; pattern: RegExp }>; canaries: string[]; errors: string[] } {
  const directory = path.join(root, PROJECT_CONFIG_DIR);
  for (const extension of CONFIG_EXTENSIONS) {
    const file = path.join(directory, `${CONFIG_STEM}${extension}`);
    if (!fs.existsSync(file)) continue;
    const named = reportPath(path.relative(root, file));
    let parsed: Record<string, any>;
    try {
      const text = fs.readFileSync(file, "utf8");
      parsed = JSON.parse(extension === ".json" ? text : stripJsonc(text)) as Record<string, any>;
    } catch (error) {
      return { rules: [], canaries: [], errors: [`${named} is not valid JSON: ${(error as Error).message}`] };
    }
    const section = parsed?.secretsScan;
    if (section === undefined) return { rules: [], canaries: [], errors: [] };
    if (section === null || typeof section !== "object" || Array.isArray(section)) {
      return { rules: [], canaries: [], errors: [`${named} secretsScan must be an object`] };
    }
    const raw = section.extraRules;
    const rules: Array<{ name: string; pattern: RegExp }> = [];
    if (raw !== undefined) {
      const fault = extraRulesFault(raw);
      if (fault !== null) return { rules: [], canaries: [], errors: [`${named} secretsScan.extraRules ${fault}`] };
      for (const entry of raw) {
        const shadowed = RULES.includes(entry.name) ? `"${entry.name}" is a shipped rule; rename the project's own shape` : null;
        if (shadowed !== null) return { rules: [], canaries: [], errors: [`${named} secretsScan.extraRules ${shadowed}`] };
        try {
          rules.push({ name: entry.name, pattern: new RegExp(entry.pattern, "u") });
        } catch (error) {
          return { rules: [], canaries: [], errors: [`${named} secretsScan.extraRules "${entry.name}" has a pattern that is not a valid regular expression: ${(error as Error).message}`] };
        }
      }
    }
    let canaries: string[] = [];
    if (section.canaries !== undefined) {
      const fault = canariesFault(section.canaries);
      if (fault !== null) return { rules: [], canaries: [], errors: [`${named} secretsScan.canaries ${fault}`] };
      canaries = [...section.canaries];
    }
    return { rules, canaries, errors: [] };
  }
  return { rules: [], canaries: [], errors: [] };
}

/**
 * Comments and trailing commas, out of a jsonc config a human wrote.
 *
 * The trailing-comma strip is string- and comment-aware: a comma inside a
 * string literal (`"desc": "x, y"`) and one inside a quantifier
 * (`{24,}`) are content, never jsonc's separator, so the walk skips string
 * literals (with their escapes) and comments and drops only a comma the next
 * live character closes. The whole scan is one linear walk, so the cost stays
 * one pass over the file's bytes.
 */
function stripJsonc(text: string) {
  const source = String(text);
  let out = "";
  let index = 0;
  const length = source.length;
  let inString = false;
  let quote = "";
  while (index < length) {
    const char = source[index];
    if (inString) {
      out += char;
      if (char === "\\") {
        out += source[index + 1] ?? "";
        index += 2;
        continue;
      }
      if (char === quote) inString = false;
      index += 1;
      continue;
    }
    if (char === '"' || char === "'") {
      inString = true;
      quote = char;
      out += char;
      index += 1;
      continue;
    }
    if (char === "/" && source[index + 1] === "/") {
      // The comment is dropped; the newline itself survives so line numbers stay.
      while (index < length && source[index] !== "\n") index += 1;
      continue;
    }
    if (char === "/" && source[index + 1] === "*") {
      index += 2;
      while (index < length && !(source[index] === "*" && source[index + 1] === "/")) index += 1;
      index += 2;
      continue;
    }
    if (char === "," && closesAfter(source, index + 1)) {
      index += 1; // the comma is jsonc's separator; the next live char closes
      continue;
    }
    out += char;
    index += 1;
  }
  return out;
}

/** Is the next character after comments and whitespace a container closer? */
function closesAfter(source: string, from: number) {
  let index = from;
  const length = source.length;
  for (;;) {
    while (index < length && /\s/u.test(source[index])) index += 1;
    if (source[index] === "/" && source[index + 1] === "/") {
      while (index < length && source[index] !== "\n") index += 1;
      continue;
    }
    if (source[index] === "/" && source[index + 1] === "*") {
      index += 2;
      while (index < length && !(source[index] === "*" && source[index + 1] === "/")) index += 1;
      index += 2;
      continue;
    }
    return source[index] === "}" || source[index] === "]";
  }
}

/** The `extraRules` shape, as a reason or `null` — the same rules the schema
 *  package publishes, restated here because this file may not import it. */
export function extraRulesFault(value: unknown) {
  if (!Array.isArray(value)) return "must be an array of shapes";
  if (value.length > 64) return `declares ${value.length} shapes; at most 64 are supported`;
  for (const entry of value) {
    if (entry === null || typeof entry !== "object" || Array.isArray(entry)) return "carries an entry that is not an object";
    if (typeof entry.name !== "string" || !/^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/u.test(entry.name)) {
      return `carries an entry whose name is not a lower-case slug (got ${JSON.stringify(entry.name)})`;
    }
    if (typeof entry.pattern !== "string" || entry.pattern === "") return `carries the shape "${entry.name}" with no pattern`;
    if (entry.pattern.length > 512) return `carries the shape "${entry.name}" with a pattern over 512 characters`;
    if (typeof entry.description !== "string" || entry.description.trim() === "") {
      return `carries the shape "${entry.name}" with no description`;
    }
    for (const key of Object.keys(entry)) {
      if (!["name", "pattern", "description"].includes(key)) {
        return `carries the shape "${entry.name}" with an unknown key "${key}"`;
      }
    }
  }
  return null;
}

/**
 * The declared-secret paths that are tracked anyway (issue #937 S2).
 *
 * A path the project declared a secret holder is gitignored, so the ordinary
 * scan never reads it — which is the point. The machine value is the inverse: a
 * declared path that is **tracked** (`git add -f`, or the rule revoked) cannot be
 * in the tree, and is fail-closed here like any other finding. A negation line
 * (`!.env.example`) narrows its own declaration, exactly as `git` reads it.
 *
 * The finding is about the file, not a line in it: `line` is `null`, and the
 * detail names the declaration the project wrote.
 */
export function declaredSecretFindings(declarations: string[], files: string[]) {
  if (declarations.length === 0) return [];
  const negations = declarations.filter((declaration: string) => declaration.startsWith("!")).map((entry: string) => entry.slice(1));
  const positive = declarations.filter((declaration: string) => !declaration.startsWith("!"));
  const findings = [];
  for (const file of files) {
    const declaration = positive.find((entry: string) => declarationMatches(entry, file));
    if (declaration === undefined) continue;
    if (negations.some((entry: string) => declarationMatches(entry, file))) continue;
    findings.push({
      file: reportPath(file),
      line: null,
      rule: DECLARED_PATH_RULE,
      detail: `the project declared "${declaration}" a secret holder in ${GITIGNORE_REL}, and this path is tracked`,
    });
  }
  return findings;
}

/**
 * The whole-tree pass — the fallback when no range resolves, and the mode that
 * makes an allowlist entry provable. A binary container is skipped and counted.
 */
export function scanTree(root: string, extraRules: Array<{ pattern: RegExp; name: string }> = [], files: string[] | null = trackedFiles(root), canaries: readonly string[] = []) {
  if (files === null) return { ok: false, reason: `${root} is not a git checkout, so no tracked file can be read` };
  const findings = [];
  let binary = 0;
  let unreadable = 0;
  for (const file of files) {
    if (BINARY_EXTENSIONS.has(path.extname(file).toLowerCase())) {
      binary += 1;
      continue;
    }
    let bytes;
    try {
      bytes = fs.readFileSync(path.join(root, file));
    } catch {
      unreadable += 1;
      continue;
    }
    if (bytes.includes(0)) {
      binary += 1;
      continue;
    }
    for (const hit of scanText(bytes.toString("utf8"), extraRules, canaries)) findings.push({ file, ...hit });
  }
  return { ok: true, scanned: files.length, skipped: binary + unreadable, binary, unreadable, findings };
}

/** `git <args>` in `root`, trimmed, or `null` — injected so the preference order
 *  stays testable without a repository. */
function defaultGitQuery(root: string, args: any) {
  const result = spawnSync("git", ["-C", root, ...args], { encoding: "utf8" });
  return result.status === 0 ? result.stdout.trim() : null;
}

/**
 * Which range to judge: the explicit flag, then the upstream merge-base, then
 * `origin/main`'s, then the whole tracked tree. A candidate whose merge-base is
 * HEAD adds no line — judging it would scan nothing and pass — so it falls
 * through to the next candidate and, when none has anything to add, to the
 * whole tree. The last step is deliberate —
 * a shallow CI clone and a hook that cannot prove its refs both land here, and
 * scanning everything is the fail-closed answer, not a skip.
 */
export function resolveRange({ root = ".", explicit, gitQuery = defaultGitQuery }: { root?: string; explicit?: string | null; gitQuery?: (root: string, args: string[]) => string | null } = {}): { ok: true; mode: "range" | "tree"; base: string | null; head: string; source: string } {
  if (explicit !== undefined) return { ok: true, mode: "range", base: explicit, head: "HEAD", source: "flag" };
  const head = gitQuery(root, ["rev-parse", "--verify", "--quiet", "HEAD"]);
  for (const candidate of ["@{upstream}", "origin/main"]) {
    const revision = gitQuery(root, ["rev-parse", "--verify", "--quiet", candidate]);
    if (revision === null) continue;
    const base = gitQuery(root, ["merge-base", "HEAD", candidate]);
    if (base === null) continue;
    if (head !== null && base === head) continue;
    return { ok: true, mode: "range", base, head: "HEAD", source: candidate === "@{upstream}" ? "upstream" : "origin/main" };
  }
  return { ok: true, mode: "tree", base: null, head: "HEAD", source: "tree" };
}

/** The unified diff of a range, or `null` when git cannot produce one. */
function collectDiff(root: string, base: string, head: string) {
  const result = spawnSync(
    "git",
    ["-C", root, "diff", "--no-color", "--unified=0", "--no-renames", "--no-ext-diff", base, head],
    { encoding: "utf8", maxBuffer: GIT_MAX_BUFFER },
  );
  if (result.status !== 0) return null;
  return result.stdout;
}

/** The allowlist's shape, as a reason or `null`. */
export function allowlistFault(value: unknown) {
  if (!Array.isArray(value)) return "is not an array of entries";
  for (const entry of value) {
    if (entry === null || typeof entry !== "object" || Array.isArray(entry)) return "carries an entry that is not an object";
    if (typeof entry.path !== "string" || entry.path.trim() === "") return "carries an entry with no path";
    if (typeof entry.rule !== "string" || entry.rule.trim() === "") return "carries an entry with no rule";
    if (entry.rule !== "*" && !RULES.includes(entry.rule) && entry.rule !== CANARY_RULE) {
      return entry.rule === DECLARED_PATH_RULE
        ? `names "${DECLARED_PATH_RULE}", which is the project's own declaration and cannot be allowlisted — delete the path from the ${SECRETS_SECTION_START} section instead`
        : `names "${entry.rule}", which is not a shipped rule`;
    }
    if (typeof entry.reason !== "string" || entry.reason.trim() === "") return "carries an entry with no reason";
  }
  return null;
}

/** Read and validate the allowlist. A malformed file is an error, never silence. */
export function loadAllowlist(root: string, allowlistRel = DEFAULT_ALLOWLIST_REL) {
  const file = path.join(root, allowlistRel);
  const named = reportPath(allowlistRel);
  if (!fs.existsSync(file)) return { entries: [], errors: [], file: null };
  let parsed;
  try {
    parsed = JSON.parse(fs.readFileSync(file, "utf8"));
  } catch (error) {
    return { entries: [], errors: [`${named} is not valid JSON: ${(error as Error).message}`], file };
  }
  const fault = allowlistFault(parsed);
  if (fault !== null) return { entries: [], errors: [`${named} ${fault}`], file };
  return { entries: parsed, errors: [], file };
}

/** A root-relative path as the report spells it, on every platform. */
const reportPath = (relative: string) => String(relative).split(path.sep).join("/");

/** `**` crosses a path separator, `*` alone does not, `?` is one character. */
function globToRegExp(glob: any) {
  let out = "^";
  for (let index = 0; index < glob.length; index += 1) {
    const char = glob[index];
    if (char === "*") {
      if (glob[index + 1] === "*") {
        out += ".*";
        index += 1;
      } else {
        out += "[^/]*";
      }
    } else if (char === "?") out += "[^/]";
    else out += char.replace(/[.+^${}()|[\]\\]/g, "\\$&");
  }
  return new RegExp(`${out}$`);
}

const pathMatches = (glob: any, file: string) => globToRegExp(String(glob)).test(String(file));

/** Split the findings into what an entry narrows and what stands. */
export function applyAllowlist(findings: any[], entries: unknown[]) {
  const kept = [];
  const allowlisted = [];
  for (const finding of findings) {
    const entry = entries.find(
      (candidate: any) =>
        (candidate.rule === "*" || candidate.rule === finding.rule) && pathMatches(candidate.path, finding.file),
    );
    if (entry) allowlisted.push({ ...finding, entry });
    else kept.push(finding);
  }
  return { kept, allowlisted };
}

/** An entry that narrows nothing is a finding of its own (whole-tree mode only):
 *  it is the check that keeps the allowlist from rotting into silence. */
export function staleEntries(entries: any[], findings: any[], allowlistRel = DEFAULT_ALLOWLIST_REL) {
  const stale: any[] = [];
  for (const entry of entries) {
    const matched = findings.some(
      (finding: any) => (entry.rule === "*" || entry.rule === finding.rule) && pathMatches(entry.path, finding.file),
    );
    if (!matched) {
      stale.push({
        file: reportPath(allowlistRel),
        line: null,
        rule: "allowlist-stale",
        detail: `${entry.path} matches no finding${entry.rule === "*" ? "" : ` of rule ${entry.rule}`}`,
      });
    }
  }
  return stale;
}

const label = (finding: any) => (finding.line === null ? finding.file : `${finding.file}:${finding.line}`);

/** The fixed text block: allowlisted hits (visible, never silent), findings, the
 *  tally, the verdict. */
export function report({ root, mode, base, head, scanned, skipped, binary, unreadable, allowlisted, findings, entries }: { root: string; mode: string; base: string | null; head: string | null; scanned: number; skipped: number; binary: number; unreadable: number; allowlisted: any[]; findings: any[]; entries: unknown[] }) {
  const scope =
    mode === "range"
      ? `range ${String(base).slice(0, 7)}..${String(head).slice(0, 7)}`
      : `whole tree at ${String(head).slice(0, 7)}`;
  const counted = mode === "range" ? `${scanned} added line(s) scanned` : `${scanned} tracked file(s)`;
  const skips = skipped > 0 ? ` · ${skipped} skipped (${binary} binary, ${unreadable} unreadable)` : "";
  const lines = [
    `secret-scan — ${counted} · ${scope}${skips} · allowlist ${entries.length} entry(ies) · root: ${root}`,
  ];
  for (const hit of allowlisted) lines.push(`ALLOWLISTED ${label(hit)} — ${hit.rule}`);
  for (const finding of findings) lines.push(`FINDING ${label(finding)} — ${finding.rule}: ${finding.detail}`);
  lines.push(`secret-scan: ${findings.length} finding(s) · ${allowlisted.length} allowlisted`);
  lines.push(`verdict: ${findings.length === 0 ? "PASS" : "FAIL"}`);
  return lines.join("\n");
}

function parseArgs(argv: string[]): { root: string | null; base: string | null; all: boolean; json: boolean; allowlist: string } {
  const options: { root: string | null; base: string | null; all: boolean; json: boolean; allowlist: string } = { root: null, base: null, all: false, json: false, allowlist: DEFAULT_ALLOWLIST_REL };
  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg === "--root") {
      const value = argv[index + 1];
      if (value === undefined) usage("--root needs a directory");
      options.root = path.resolve(value);
      index += 1;
    } else if (arg === "--base") {
      const value = argv[index + 1];
      if (value === undefined) usage("--base needs a revision");
      options.base = value;
      index += 1;
    } else if (arg === "--allowlist") {
      const value = argv[index + 1];
      if (value === undefined) usage("--allowlist needs a path, relative to the root");
      options.allowlist = value;
      index += 1;
    } else if (arg === "--all") options.all = true;
    else if (arg === "--json") options.json = true;
    else usage(`unknown argument ${arg}`);
  }
  if (options.all && options.base !== null) usage("--all and --base are mutually exclusive");
  return options;
}

/** The scan, as data: the caller decides what to print and which exit it earns. */
export function inspect({ root = resolveRoot(), base = null, all = false, allowlist = DEFAULT_ALLOWLIST_REL }: { root?: string | null; base?: string | null; all?: boolean; allowlist?: string } = {}): Record<string, any> {
  if (root === null || !fs.existsSync(root) || !fs.statSync(root).isDirectory()) {
    return { ok: false, reason: `${root ?? process.cwd()} is not a directory` };
  }
  const tracked = trackedFiles(root);
  if (tracked === null) {
    return { ok: false, reason: `${root} is not a git checkout, so no tracked file can be read` };
  }
  const allowlistFile = loadAllowlist(root, allowlist);
  if (allowlistFile.errors.length > 0) return { ok: false, reason: allowlistFile.errors.join("; ") };
  const extra = loadExtraRules(root);
  if (extra.errors.length > 0) return { ok: false, reason: extra.errors.join("; ") };

  const range = all ? { mode: "tree", base: null, head: "HEAD" } : resolveRange({ root, explicit: base ?? undefined });
  let raw: any[] = [];
  let scanned = 0;
  let skipped = 0;
  let binary = 0;
  let unreadable = 0;
  if (range.mode === "range") {
    const diff = collectDiff(root, range.base!, range.head);
    if (diff === null) return { ok: false, reason: `--base ${range.base} does not resolve to a diff range in ${root}` };
    const lines = addedLines(diff);
    scanned = lines.length;
    raw = scanDiff(diff, extra.rules, extra.canaries);
  } else {
    const tree = scanTree(root, extra.rules, tracked, extra.canaries);
    if (!tree.ok) return { ok: false, reason: tree.reason };
    scanned = tree.scanned ?? 0;
    skipped = tree.skipped ?? 0;
    binary = tree.binary ?? 0;
    unreadable = tree.unreadable ?? 0;
    raw = tree.findings ?? [];
  }

  const added = range.mode === "tree" ? staleEntries(allowlistFile.entries, raw, allowlist) : [];
  const narrowed = applyAllowlist(raw, allowlistFile.entries);
  // A declaration the project itself made is never a false positive a reason can
  // excuse, so this finding is computed beside the allowlist, not through it.
  const declared = declaredSecretFindings(readDeclaredSecretPaths(root), tracked);
  return {
    ok: true,
    mode: range.mode,
    base: range.base,
    head: range.head,
    scanned,
    skipped,
    binary,
    unreadable,
    entries: allowlistFile.entries,
    findings: [...narrowed.kept, ...added, ...declared],
    allowlisted: narrowed.allowlisted,
  };
}

function main(argv: string[]): number {
  const options = parseArgs(argv);
  const root = options.root ?? resolveRoot();
  if (root === null) usage(`${process.cwd()} is not inside a git checkout, so no tracked file can be read`);
  const result = inspect({ root, base: options.base, all: options.all, allowlist: options.allowlist });
  if (!result.ok) usage(result.reason as string);

  const verdict = result.findings.length === 0 ? "PASS" : "FAIL";
  if (options.json) {
    process.stdout.write(
      `${JSON.stringify({
        schema: SCHEMA,
        verdict,
        mode: result.mode,
        base: result.base,
        head: result.head,
        scanned: result.scanned,
        skipped: result.skipped,
        allowlist: result.entries.length,
        allowlisted: result.allowlisted.map(({ file, line, rule }: Record<string, any>) => ({ file, line, rule })),
        findings: result.findings.map(({ file, line, rule, detail }: Record<string, any>) => ({ file, line, rule, detail })),
      })}\n`,
    );
  } else {
    process.stdout.write(`${report({ root: root as string, ...result } as never)}\n`);
  }
  return verdict === "PASS" ? 0 : 1;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  process.exit(main(process.argv.slice(2)));
}
