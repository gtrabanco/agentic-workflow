/**
 * journal.redact.test.ts — the journal write path's credential redaction
 * (issue #935, unit docs/fix/935-journal-write-time-redaction/).
 *
 * The frozen failure: a session recorded the command it had run to debug a D1
 * error, the command carried an inline `ADMIN_PASSWORD=<value>`, and the value
 * landed in a fragment under `.agentic-workflow/journal/`. The pre-push
 * `secret-scan` caught it (`credential-assignment`) and the repair was a hand
 * edit of the fragment — the write path itself had no filter. This suite is the
 * reproducer corpus and the contract the redaction must keep:
 *
 *  - **the value never touches disk.** Every route that produces narrative
 *    bytes — the composer (`renderEntryBlock`), the byte owner
 *    (`writeFragment`), `journal write`'s fields and `--content` routes, and the
 *    no-carrier `session-close render` — lands a redacted block;
 *  - **the gate is the floor, not the ceiling.** For every fixture the shipped
 *    `secret-scan` flags, the redacted text is clean under `scanText`: the
 *    journal's shape table is a transposition pinned to the scanner by this
 *    case, never a second vocabulary that can drift into a gap;
 *  - **the writer's own floor is stricter where it must be.** The scanner
 *    tolerates a short value (`PASSWORD=hunter2` — its payload floor is twelve
 *    characters); the journal does not, because a password is a password;
 *  - **prose stays readable.** A documented placeholder, an interpolation, a
 *    `${{ secrets.X }}` reference and the benign `key=value` pair are byte
 *    identical, so the fix does not turn the journal into a redaction wall;
 *  - **the redaction is disclosed.** The write's receipt carries a `redactions`
 *    row, and the render route names it on stderr.
 *
 * Every secret-shaped fixture is composed at runtime, so this file carries no
 * literal a whole-tree scan would flag — the same rule
 * `tests/secret-scan.test.mjs` states for its own corpus.
 */

import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

import { JOURNAL_DIR, assertFragment, writeFragment } from "../src/journal/fragment.ts";
import { renderEntryBlock, renderEntryBlockReceipt } from "../src/journal/block.ts";
import { writeJournal } from "../src/journal/write.ts";
import { CREDENTIAL_SHAPE_KINDS, redactCredentials } from "../src/credential-shapes/index.ts";
import { renderEntry } from "../src/log/render.ts";
import { RULES, scanText } from "../../../template/.agentic-workflow/hooks/secret-scan.mjs";
import { git, sandboxGitEnv } from "./fixtures.ts";
import { tempRoot } from "../../../scripts/temp-root.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(here, "..", "..", "..");
const CLI = path.join(repoRoot, "packages/agentic-workflow/bin/agentic-workflow.ts");

/** A pinned write-time second: keeps fragment names stable across runs. */
const PINNED = "2026-12-11T09:30:00Z";

/**
 * The deterministic filler the fixtures draw from. Long enough for every
 * shape's floor; never a real credential, and it carries no provider prefix,
 * so no literal line of this file is a finding.
 */
const FILLER = "9Xk2mQ7pR4tV6wZ1bN8cF3dG5hJ0lK2sA7eU4yW6Q8pN1vB3rT5";
const seg = (length: number): string => FILLER.slice(0, length);

/** A provider fixture: the prefix and the body are separate literals. */
const compose = (prefix: string, body: string): string => `${prefix}${body}`;

/** The reported incident's value, composed exactly as the issue's shape. */
const INCIDENT = ["montra", "admin", "2026"].join("-");

const GITHUB = compose("ghp_", seg(36));
const GITHUB_PAT = compose("github_pat_", `11${seg(22)}_${seg(22)}`);
const GITLAB = compose("glpat-", seg(20));
const OPENAI = compose("sk-", seg(32));
const AWS = compose("AKIA", "Q7W3E5R7T9Y1U3I5");
const GOOGLE = compose("AIza", seg(35));
const SLACK = compose("xoxb-", `1234567890-${seg(12)}`);
const NPM = compose("npm_", seg(36));
const SENDGRID = compose("SG.", `${seg(22)}.${seg(43)}`);
const JWT = `${compose("eyJ", "hbGciOiJIUzI1NiJ9")}.${compose("eyJ", "zdWIiOiIxMjM0NTY3ODkwIn0")}.${compose("c2ln", seg(20))}`;
const CONNECTION_PASSWORD = seg(12);
const PRIVATE_KEY_BODY = seg(32);
/** A PEM marker, composed so the file itself never carries a scannable header. */
const pemMarker = (kind: string, edge = "BEGIN"): string => ["-----", edge, " ", kind, " PRIVATE KEY-----"].join("");
const PRIVATE_KEY = [pemMarker("RSA"), PRIVATE_KEY_BODY, pemMarker("RSA", "END")].join("\n");

/** One written fragment's bytes, read back from a fixture carrier. */
function fragmentBytes(root: string, name: string): string {
  return fs.readFileSync(path.join(root, JOURNAL_DIR, name), "utf8");
}

/** A fixture repo with a carrier and one commit — the same shape the writer suite builds. */
function newRepo(label: string): string {
  const dir = tempRoot(`journal-redact-${label}-`);
  const init = spawnSync(
    "git",
    ["-c", "user.name=test", "-c", "user.email=t@example.com", "-c", "commit.gpgsign=false", "init", "-q", "-b", "main", dir],
    { encoding: "utf8", env: sandboxGitEnv() },
  );
  assert.equal(init.status, 0, init.stderr);
  fs.mkdirSync(path.join(dir, "docs"), { recursive: true });
  fs.writeFileSync(path.join(dir, "docs/LOGS.md"), "# Session log\n\nheader\n");
  git(dir, "add", "-A");
  git(dir, "commit", "-qm", "base");
  fs.mkdirSync(path.join(dir, JOURNAL_DIR), { recursive: true });
  return dir;
}

function runCli(args: string[], repo: string, options: Record<string, unknown> = {}) {
  const result = spawnSync(process.execPath, [CLI, ...args], {
    encoding: "utf8",
    cwd: repo,
    env: sandboxGitEnv(),
    ...options,
  });
  return result;
}

/** The kinds a `redactions` row set names, sorted — the receipt's own vocabulary. */
const kindsOf = (rows: Array<{ kind: string }>): string[] => rows.map((row) => row.kind).sort();
const totalOf = (rows: Array<{ count: number }>): number => rows.reduce((sum, row) => sum + row.count, 0);

/**
 * The shape corpus: one row per credential shape the write path must catch,
 * with the byte-exact result. A row that changes wording is a contract change.
 */
const SHAPES = [
  {
    label: "the reported shape: an inline env prefix in prose",
    input: `I found that ADMIN_PASSWORD=${INCIDENT} was needed.`,
    marked: "I found that ADMIN_PASSWORD=[redacted] was needed.",
    kinds: ["credential-assignment"],
  },
  {
    label: "a dotenv assignment",
    input: `DB_PASSWORD=${CONNECTION_PASSWORD}`,
    marked: "DB_PASSWORD=[redacted]",
    kinds: ["credential-assignment"],
  },
  {
    label: "a quoted assignment keeps its quote",
    input: `secret: "${CONNECTION_PASSWORD}"`,
    marked: 'secret: "[redacted]"',
    kinds: ["credential-assignment"],
  },
  {
    label: "a short real value below the scanner's twelve-character floor",
    input: "PASSWORD=hunter2",
    marked: "PASSWORD=[redacted]",
    kinds: ["credential-assignment"],
  },
  {
    label: "another short value the scanner tolerates",
    input: "SECRET=abc123",
    marked: "SECRET=[redacted]",
    kinds: ["credential-assignment"],
  },
  {
    label: "a three-character payload is still a payload",
    input: "TOKEN=abc",
    marked: "TOKEN=[redacted]",
    kinds: ["credential-assignment"],
  },
  {
    label: "a classic GitHub token",
    input: `pushed ${GITHUB} by mistake`,
    marked: "pushed [redacted:github-token] by mistake",
    kinds: ["github-token"],
  },
  {
    label: "a fine-grained GitHub token",
    input: `token ${GITHUB_PAT}`,
    marked: "token [redacted:github-token]",
    kinds: ["github-token"],
  },
  {
    label: "a GitLab token",
    input: `gl ${GITLAB}`,
    marked: "gl [redacted:gitlab-token]",
    kinds: ["gitlab-token"],
  },
  {
    label: "an OpenAI key",
    input: `sk ${OPENAI}`,
    marked: "sk [redacted:openai-key]",
    kinds: ["openai-key"],
  },
  {
    label: "an AWS key id",
    input: `aws ${AWS}`,
    marked: "aws [redacted:aws-access-key]",
    kinds: ["aws-access-key"],
  },
  {
    label: "a Google API key",
    input: `google ${GOOGLE}`,
    marked: "google [redacted:google-api-key]",
    kinds: ["google-api-key"],
  },
  {
    label: "a Slack token",
    input: `slack ${SLACK}`,
    marked: "slack [redacted:slack-token]",
    kinds: ["slack-token"],
  },
  {
    label: "an npm token",
    input: `npm ${NPM}`,
    marked: "npm [redacted:npm-token]",
    kinds: ["npm-token"],
  },
  {
    label: "a SendGrid key",
    input: `sendgrid ${SENDGRID}`,
    marked: "sendgrid [redacted:sendgrid-key]",
    kinds: ["sendgrid-key"],
  },
  {
    label: "a JWT",
    input: `bearer ${JWT}`,
    marked: "bearer [redacted:jwt]",
    kinds: ["jwt"],
  },
  {
    label: "a connection string keeps scheme, user and host",
    input: `postgres://admin:${CONNECTION_PASSWORD}@db.local:5432/app`,
    marked: "postgres://admin:[redacted]@db.local:5432/app",
    kinds: ["connection-string"],
  },
  {
    label: "an armored private key is removed whole",
    input: `key follows\n${PRIVATE_KEY}\ndone`,
    marked: "key follows\n[redacted:private-key]\ndone",
    kinds: ["private-key"],
  },
  {
    label: "a lone private-key header",
    input: pemMarker("OPENSSH"),
    marked: "[redacted:private-key]",
    kinds: ["private-key"],
  },
];

/**
 * Prose that must stay byte-identical: a documented placeholder, an
 * interpolation, a reference, filler and the benign `key=value` pair. A
 * redaction that fires here would make the journal unusable.
 */
const BENIGN = [
  "the gate's own token check reads `${{ secrets.GITHUB_TOKEN }}`.",
  "password=changeme",
  "token=placeholder",
  "password=${PASSWORD}",
  'api_key: "<your-key-here>"',
  "the key=value pair",
  "key=value",
  "the secret: it depends",
  "ADMIN_PASSWORD=[redacted]",
  "already [redacted:github-token] here",
];

for (const shape of SHAPES) {
  test(`redact shape: ${shape.label}`, () => {
    const result = redactCredentials(shape.input);
    assert.equal(result.text, shape.marked);
    assert.deepEqual(kindsOf(result.redactions), [...shape.kinds].sort());
    assert.equal(totalOf(result.redactions), 1);
  });
}

test("redact: benign prose and documented placeholders are byte-identical", () => {
  for (const line of BENIGN) {
    const result = redactCredentials(line);
    assert.equal(result.text, line, `unchanged: ${line}`);
    assert.deepEqual(result.redactions, [], `nothing counted: ${line}`);
  }
});

test("redact: the transform is idempotent", () => {
  for (const shape of SHAPES) {
    const once = redactCredentials(shape.input);
    const twice = redactCredentials(once.text);
    assert.equal(twice.text, once.text, `stable: ${shape.label}`);
    assert.deepEqual(twice.redactions, [], `no second count: ${shape.label}`);
  }
});

test("redact: the kind set is the shipped scanner's rule set, never a second vocabulary", () => {
  assert.deepEqual([...CREDENTIAL_SHAPE_KINDS].sort(), [...RULES].sort());
});

test("parity: everything the push gate flags is clean after the write path's pass", () => {
  const flagged = SHAPES.filter((shape) => scanText(shape.input).length > 0);
  // The corpus must stay worth running: most shapes are the scanner's own.
  assert.ok(flagged.length >= 12, `the scanner flags ${flagged.length} of ${SHAPES.length} shapes`);
  for (const shape of flagged) {
    const { text } = redactCredentials(shape.input);
    assert.deepEqual(scanText(text), [], `clean after redaction: ${shape.label}`);
  }
});

test("parity: the writer is stricter than the gate on a short real value", () => {
  // The scanner's payload floor is twelve characters plus entropy; a real short
  // password passes it. The journal redacts it anyway — that difference is the
  // fix, so it is asserted instead of assumed.
  const short = SHAPES.filter((shape) => /^(?:PASSWORD|SECRET|TOKEN)=/u.test(shape.input));
  assert.equal(short.length, 3);
  for (const shape of short) {
    assert.deepEqual(scanText(shape.input), [], `the gate tolerates ${shape.input}`);
    assert.equal(redactCredentials(shape.input).text, shape.marked, `the journal does not`);
  }
});

test("composer: the prose cells are redacted and the receipt counts them", () => {
  const cells = {
    timestamp: "2026-12-11T09:30:00Z",
    branch: "main",
    label: "manual",
    commits: { count: 2, range: "abcdef0…1234567" },
    files: "docs/a.md docs/b.md",
    summary: `Ran ADMIN_PASSWORD=${INCIDENT} by mistake.`,
    decisions: `The shape was the one in ${JWT}.`,
    next: "Nothing left.",
  };
  const passage = renderEntryBlockReceipt(cells);
  assert.doesNotMatch(passage.block, new RegExp(INCIDENT, "u"));
  assert.match(passage.block, /- \*\*Summary:\*\* Ran ADMIN_PASSWORD=\[redacted\] by mistake\./u);
  assert.match(passage.block, /- \*\*Decisions:\*\* The shape was the one in \[redacted:jwt\]\./u);
  assert.deepEqual(kindsOf(passage.redactions), ["credential-assignment", "jwt"]);
  assert.equal(totalOf(passage.redactions), 2);
  // The block's structure is untouched: heading, facts and prose stay one line each.
  const lines = passage.block.trimEnd().split("\n");
  assert.equal(lines.length, 6);
  assert.match(lines[1], /^- \*\*Commits:\*\* 2 \(`abcdef0…1234567`\)$/u);
  assert.match(lines[2], /^- \*\*Files:\*\* docs\/a\.md docs\/b\.md$/u);
  assert.equal(passage.block, renderEntryBlock(cells), "the plain composer is the same bytes");
});

test("composer: a credential-free entry reports no redaction", () => {
  const cells = {
    timestamp: "2026-12-11T09:30:00Z",
    branch: "main",
    label: "manual",
    commits: { count: 0 },
    files: "—",
    summary: "Same prose.",
    decisions: "Same choice.",
    next: "Same next.",
  };
  const passage = renderEntryBlockReceipt(cells);
  assert.deepEqual(passage.redactions, []);
  assert.match(passage.block, /- \*\*Summary:\*\* Same prose\./u);
});

test("journal write: the reported reproducer never lands the value", () => {
  const repo = newRepo("incident");
  const run = runCli(
    [
      "journal", "write", "--kind", "narrative", "--session", "s1", "--timestamp", PINNED,
      "--summary", `Debugged the D1 error: ADMIN_PASSWORD=${INCIDENT} pnpm dlx wrangler d1 execute DB --command "SELECT 1"`,
    ],
    repo,
  );
  assert.equal(run.status, 0, run.stderr);
  const receipt = JSON.parse(run.stdout);
  assert.deepEqual(kindsOf(receipt.redactions), ["credential-assignment"]);
  const bytes = fragmentBytes(repo, receipt.name);
  assert.doesNotMatch(bytes, new RegExp(INCIDENT, "u"), "the value never touches disk");
  assert.match(bytes, /ADMIN_PASSWORD=\[redacted\]/u);
  // The carrier's own predicate still accepts what landed.
  assert.equal(assertFragment(receipt.name, bytes).branch, "main");
});

test("journal write --content: a supplied block is redacted before it lands", () => {
  const repo = newRepo("content");
  const payload = seg(20);
  const input = [
    "## 2026-12-11T09:30:00Z — main — narrative",
    "- **Commits:** 0",
    "- **Files:** —",
    `- **Summary:** exported TOKEN=${payload} while debugging`,
    "",
  ].join("\n");
  const run = runCli(["journal", "write", "--kind", "narrative", "--session", "s1", "--content", "-"], repo, { input });
  assert.equal(run.status, 0, run.stderr);
  const receipt = JSON.parse(run.stdout);
  assert.deepEqual(kindsOf(receipt.redactions), ["credential-assignment"]);
  const bytes = fragmentBytes(repo, receipt.name);
  assert.doesNotMatch(bytes, new RegExp(payload, "u"));
  assert.match(bytes, /TOKEN=\[redacted\]/u);
});

test("writeFragment: the receipt names the redactions and the block stays conforming", () => {
  const repo = newRepo("fragment");
  const content = [
    "## 2026-12-11T09:30:00Z — main — narrative",
    "- **Commits:** 0",
    "- **Files:** —",
    `- **Summary:** held ${GITHUB} for a moment`,
    "",
  ].join("\n");
  const receipt = writeFragment({ root: repo, kind: "narrative", content, branch: "main", sessionId: "s1", timestamp: PINNED });
  assert.deepEqual(kindsOf(receipt.redactions), ["github-token"]);
  const bytes = fs.readFileSync(receipt.path, "utf8");
  assert.doesNotMatch(bytes, new RegExp(GITHUB, "u"));
  assert.match(bytes, /\[redacted:github-token\]/u);
  assert.equal(assertFragment(receipt.name, bytes).kind, "narrative");
});

test("writeFragment: the mechanical entry's bytes are the renderer's, untouched", () => {
  const repo = newRepo("mechanical");
  const facts = {
    timestamp: "2026-12-11T09:30Z",
    branch: "main",
    reason: "exit",
    commits: { count: 1, range: "abcdef0…1234567" },
    files: ["docs/a.md"],
  };
  const receipt = writeFragment({ root: repo, kind: "mechanical", facts, sessionId: "s9", timestamp: PINNED });
  assert.deepEqual(receipt.redactions, []);
  assert.equal(fs.readFileSync(receipt.path, "utf8"), renderEntry(facts));
});

test("session-close render: the no-carrier route prints a redacted block and names it on stderr", () => {
  const repo = newRepo("render");
  const run = runCli(["session-close", "render", "--summary", `Ran ADMIN_PASSWORD=${INCIDENT} once.`], repo);
  assert.equal(run.status, 0, run.stderr);
  assert.doesNotMatch(run.stdout, new RegExp(INCIDENT, "u"));
  assert.match(run.stdout, /ADMIN_PASSWORD=\[redacted\]/u);
  assert.match(run.stderr, /redacted 1 credential shape/u);
});

test("journal write: a credential-free summary is byte-identical to the renderer's block", () => {
  const repo = newRepo("clean");
  const run = runCli(
    ["journal", "write", "--kind", "narrative", "--session", "s1", "--timestamp", PINNED, "--summary", "Same prose.", "--decisions", "Same choice.", "--next", "Same next."],
    repo,
  );
  assert.equal(run.status, 0, run.stderr);
  const receipt = JSON.parse(run.stdout);
  assert.deepEqual(receipt.redactions, []);
  const bytes = fragmentBytes(repo, receipt.name);
  assert.match(bytes, /- \*\*Summary:\*\* Same prose\./u);
  assert.doesNotMatch(bytes, /\[redacted/u);
});

// ---------------------------------------------------------------------------
// AV1 / AV2 — the two EXTERNAL VERIFY advisories (receipt 2026-12-11), each
// observed red at head a33f740e8 before the repair commit.
// ---------------------------------------------------------------------------

const avCount = (rows: Array<{ count: number }>): number => rows.reduce((sum, row) => sum + row.count, 0);

test("AV1: a payload trailing past statement punctuation is redacted whole", () => {
  // The bare branch stopped at `;`, leaving the tail of the value in clear
  // text after the marker — a truncated redaction is the worse half of the
  // trade. The run up to the next whitespace is one payload.
  for (const input of ["password=z;w", "secret=z;w", "TOKEN=aa;bb"]) {
    const result = redactCredentials(input);
    assert.equal(avCount(result.redactions), 1, `one redaction counted: ${input}`);
    assert.ok(result.text.endsWith("[redacted]"), `the whole payload is covered: ${input} -> ${result.text}`);
  }
});

test("AV1: statement punctuation still ends a payload that genuine prose follows", () => {
  // The boundary is a stop at real prose, not a license to swallow a sentence:
  // a payload followed by ordinary words keeps the words untouched.
  const { text, redactions } = redactCredentials("password=z;w and more prose after");
  assert.equal(avCount(redactions), 1);
  assert.ok(text.startsWith("password=[redacted] and more prose after"), text);
});

test("AV2: the bare key name obeys the writer's 3-character floor, not the scanner's entropy bar", () => {
  // The issue's own grammar is (?i)(password|token|secret|key)\s*=\s*\S+ with
  // the writer's short floor; the 8-char + entropy leg left key=abc123 and
  // key="Aa1Bb2" in clear text.
  for (const input of ["key=abc123", "key=Kd83jR2mX0pQz7", 'key="Aa1Bb2"', "key: Aa1Bb2"]) {
    const result = redactCredentials(input);
    assert.equal(avCount(result.redactions), 1, `one redaction counted: ${input}`);
    assert.match(result.text, /^key\s*[:=]\s*"?\[redacted\]"?$/u, input);
  }
});

test("AV2: benign prose with key= stays byte-identical", () => {
  for (const input of ["key=value", "the key=value pair", "key=changeme", "key=${REF}", "key=<your-key-here>"]) {
    const result = redactCredentials(input);
    assert.equal(result.text, input, `unchanged: ${input}`);
    assert.deepEqual(result.redactions, []);
  }
});

test("AV1+AV2: the repaired shapes stay idempotent", () => {
  for (const input of ["password=z;w", "key=abc123", "key=Kd83jR2mX0pQz7"]) {
    const once = redactCredentials(input);
    const twice = redactCredentials(once.text);
    assert.equal(twice.text, once.text, `stable: ${input}`);
    assert.deepEqual(twice.redactions, [], `no second count: ${input}`);
  }
});
