#!/usr/bin/env node
// test-obligation: protects=template/.agentic-workflow/hooks/secret-scan.mjs obligations=contract,failure-path

/**
 * secret-scan.test.ts — the corpus for the deterministic push-range secret scan
 * (issue #487).
 *
 * The defect the scan exists for is a credential riding a push into `main`,
 * which today only a model-conducted `review-security` checklist item looks for.
 * Every case below is a shape the issue names: a positive per rule, the benign
 * strings this repository is full of (`${{ secrets.GITHUB_TOKEN }}`, a
 * documented placeholder, a publishable key), the redaction rule, the range
 * semantics (added lines only, no path exempt, a removal is not a finding), the
 * allowlist's two directions, and the exit codes that make the gate fail closed.
 *
 * Issue #552 moved the implementation out of `scripts/` and into the template
 * (`template/.agentic-workflow/hooks/secret-scan.mjs`), because the scan had to
 * reach target projects while this repository's gate kept calling one file. The
 * corpus therefore imports the template module and drives the template's own
 * entry point: one implementation, two invocation sites, and the cases below
 * that pin both (a second `secret-scan.mjs`, a rule table in the runner, a
 * project allowlist that is not the default) fail at introduction.
 *
 * Two conventions the repository's own gates impose and this file keeps:
 *   - every secret-shaped fixture is composed at runtime except the one literal
 *     this file carries (`KNOWN_SECRET_FIXTURE`), which is the known-secret
 *     fixture S10 asks for and the reason the shipped allowlist has an entry —
 *     so a whole-tree scan of this repository sees exactly one flagged line,
 *     and the case that proves the entry is doing the work scans the same bytes
 *     with an empty allowlist;
 *   - every fixture repository passes its identity per `git -c` and never
 *     writes git configuration (`tests/git-config-writes.test.ts`), and every
 *     temp tree is removed by `t.after` (`scripts/temp-hygiene.ts`).
 */

import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

import {
  CANARY_RULE,
  RULES,
  allowlistFault,
  applyAllowlist,
  canariesFault,
  declaredSecretFindings,
  declaredSecretPaths,
  entropy,
  inspect,
  loadAllowlist,
  loadExtraRules,
  payloadFault,
  redact,
  resolveRange,
  scanDiff,
  scanLine,
  scanText,
  scanTree,
  trackedFiles,
} from "../template/.agentic-workflow/hooks/secret-scan.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
/** The one implementation, at the path a scaffolded project carries it on. */
const HOOKS_REL = path.join("template", ".agentic-workflow", "hooks");
const SCRIPT = path.join(ROOT, HOOKS_REL, "secret-scan.mjs");
const RUNNER = path.join(ROOT, HOOKS_REL, "secret-scan.sh");
/** This repository's own allowlist: it stays where #487 shipped it (S10), so the
 *  gate hands it over instead of the module assuming a project path. */
const REPO_ALLOWLIST = "scripts/secret-scan-allowlist.json";

/**
 * The one literal secret-shaped value in this file: a fake classic personal
 * access token, present so the suite proves detection *and* the allowlist's
 * narrowing. It authenticates nothing — the prefix is what a scanner anchors on.
 * Every other fixture is composed at runtime, so this line is the only one a
 * whole-tree scan of this repository can see.
 */
const KNOWN_SECRET_FIXTURE = "ghp_9Xk2mQ7pR4tV6wZ1bN8cF3dG5hJ0lK2sA7eU4yW6";

/** An AWS key id shape, composed for the same reason. */
const AWS_KEY_FIXTURE = ["AKIA", "Q7W3E5R7T9Y1U3I5"].join("");

/** A payload with enough classes and entropy to be a credential, composed here so
 *  no literal secret lives in this file. */
const PAYLOAD = ["d4f1a2b3", "c4d5e6f7", "a8b9c0d1", "e2f3a4b5"].join("");

/** The same, for the bare (unquoted) shapes — composed for the same reason, so
 *  this file still carries exactly one literal secret-shaped value. */
const BARE_PAYLOAD = ["xK9m", "Q2pL", "7wR4", "tY1z"].join("");
const JWK = [
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9",
  "eyJzdWIiOiIxMjM0NTY3ODkwIiwibmFtZSI6IkZpeHR1cmUifQ",
  "dozjgNryP4J3jVmNHl0w5N_XgL0n3I9PlFUP0THsR8U",
].join(".");

interface CliResult {
  status: number | null;
  stdout: string;
  stderr: string;
}

const CLI = (args: string[], cwd: string = ROOT): CliResult =>
  spawnSync(process.execPath, [SCRIPT, ...args], { cwd, encoding: "utf8" }) as CliResult;

const HUMAN = { name: "Fixture Human", email: "human@example.com" };

/** One `git` invocation. Every commit-carrying call passes its identity with
 *  `-c`, so no fixture (and no checkout) ever has git config written to it. */
function git(cwd: string, args: string[]): string {
  const result = spawnSync(
    "git",
    ["-c", `user.name=${HUMAN.name}`, "-c", `user.email=${HUMAN.email}`, "-c", "commit.gpgsign=false", ...args],
    { cwd, encoding: "utf8" },
  );
  assert.equal(result.status, 0, `git ${args.join(" ")} failed: ${result.stderr}`);
  return result.stdout;
}

/** A snapshot of every tracked file's bytes, for the read-only cases. */
function snapshot(root: string): string {
  const files = trackedFiles(root);
  assert.ok(files !== null, "the tracked-file query answers a list or a refusal");
  return files.map((file) => `${file}:${fs.readFileSync(path.join(root, file), "utf8").length}`).join("\n");
}

/* ------------------------------------------------------------------ rules */

test("the rule vocabulary is closed and every rule has its own detector", () => {
  assert.ok(Array.isArray(RULES) && RULES.length >= 10, "the scan ships a rule table, not one catch-all pattern");
  assert.equal(new Set(RULES).size, RULES.length, "a duplicated rule id would report one shape twice");
  for (const rule of RULES) assert.match(rule, /^[a-z]+(?:-[a-z]+)*$/, `${rule} is a slug the report can name`);
});

test("each rule detects a realistic shape of its own", () => {
  // The payloads are composed so this file carries no literal secret; the
  // shapes are what a real token of that provider looks like.
  const cases = [
    ["private-key", ["-----BEGIN OPENSSH ", "PRIVATE KEY-----"].join("")],
    ["github-token", ["ghp_", "A1b2C3d4E5f6G7h8I9j0K1l2M3n4O5p6Q7r8"].join("")],
    ["github-token", ["github_pat_", "11ABCDEFG0123456789_", "abcdefghijklmnopqrstuvwxyz0123456789ABCD"].join("")],
    ["gitlab-token", ["glpat-", "a1B2c3D4e5F6g7H8i9J0"].join("")],
    ["openai-key", ["sk-proj-", "aB3dE5fG7hI9jK1lM3nO5pQ7rS9tU1vW3xY5z"].join("")],
    ["aws-access-key", AWS_KEY_FIXTURE],
    ["google-api-key", ["AIza", "SyD1a2b3c4d5e6f7g8h9i0j1k2l3m4n5o6p"].join("")],
    ["slack-token", ["xoxb-", "2481", "9999", "1234", "-aBcDeFgHiJkLmNoPqRsTuVwX"].join("")],
    ["npm-token", ["npm_", "a1B2c3D4e5F6g7H8i9J0k1L2m3N4o5P6q7R8"].join("")],
    ["sendgrid-key", ["SG.", "aB1cD2eF3gH4iJ5kL6mN7o", ".", "P8qR9sT0uV1wX2yZ3aB4cD5eF6gH7iJ8kL9mN0P1qR2"].join("")],
    ["jwt", JWK],
    ["credential-assignment", `client_secret: "${PAYLOAD}"`],
    ["connection-string", `DATABASE_URL=postgres://app:${PAYLOAD}@db.internal:5432/prod`],
  ];
  for (const [rule, line] of cases) {
    const hits = scanLine(line);
    assert.ok(
      hits.some((hit) => hit.rule === rule),
      `${rule} did not fire on ${JSON.stringify(line.slice(0, 40))} — got ${JSON.stringify(hits.map((hit) => hit.rule))}`,
    );
  }
});

test("an unquoted credential assignment with a high-entropy payload is a finding", () => {
  // The external-verify blocker (2026-11-14): the canonical dotenv, YAML, ini
  // and docs-example forms carry no quotes, and a key name may be the tail of a
  // longer identifier (`DB_PASSWORD=`). The rule refused all of them while the
  // quoted twin of the same payload failed the scan.
  const cases = [
    `API_TOKEN=${PAYLOAD}`,
    `password: ${BARE_PAYLOAD}`,
    `secret_key=${PAYLOAD}`,
    `GITHUB_TOKEN=${PAYLOAD}`,
    `export DB_PASSWORD=${BARE_PAYLOAD}`,
    `GITHUB_TOKEN="${PAYLOAD}"`,
  ];
  for (const line of cases) {
    const hits = scanLine(line);
    assert.ok(
      hits.some((hit) => hit.rule === "credential-assignment"),
      `${JSON.stringify(line)} must be a credential-assignment finding — got ${JSON.stringify(hits.map((hit) => hit.rule))}`,
    );
  }
});

test("a credential assignment is judged by its payload, never by its key name alone", () => {
  // A key name with nothing secret behind it is the shape that would turn every
  // config file red: the value must also carry a payload this rule accepts.
  const benign = [
    "apiKey: process.env.API_KEY",
    `password: "${"x".repeat(24)}"`,
    `token: "${"0".repeat(32)}"`,
    'secret: "your-secret-here"',
    'client_secret: "REPLACE_WITH_YOUR_SECRET"',
    `const api_key = "${"a".repeat(20)}";`,
    'credential: "<your-credential>"',
    'password: "${DB_PASSWORD}"',
  ];
  for (const line of benign) {
    assert.deepEqual(scanLine(line), [], `${JSON.stringify(line.slice(0, 40))} must not be a finding`);
  }
});

test("the benign shapes this repository actually carries are never findings", () => {
  // S10's own example, verbatim, plus the reference forms every workflow,
  // template and test uses to mean "a secret arrives from elsewhere".
  const benign = [
    "GH_TOKEN: ${{ secrets.GITHUB_TOKEN }}",
    '  token: "${{ secrets.NPM_TOKEN }}"',
    "STRIPE_PUBLISHABLE: pk_test_51H8xYz2eZvKYlo2CvQ8s",
    "Authorization: Bearer ${GITHUB_TOKEN}",
    "const apiKey = process.env.API_KEY;",
    'integrity: "sha512-abcdef0123456789abcdef0123456789"',
    "if (password === \"\") return null;",
    "const matcher = /-----BEGIN (?:[A-Z0-9]+ )*PRIVATE KEY(?: BLOCK)?-----/;",
    "npm_config_user_agent starting with bun/",
  ];
  for (const line of benign) {
    assert.deepEqual(scanLine(line), [], `${JSON.stringify(line.slice(0, 48))} must not be a finding`);
  }
});

test("a payload that begins with a slash is a path or a literal pattern, never a credential", () => {
  // The regression the widened assignment boundary produced (observed red at
  // 79264b34: the whole-tree pass flagged golden-fixture.test.mjs:203 and the
  // gate's clean-tree case went with it): `const X_TOKEN = /re/` assigns a
  // literal pattern, and a path-shaped value is not a credential either.
  const benign = [
    "const FIXTURE_TOKEN = /scripts\\/fixtures\\/golden-fixture\\/[A-Za-z0-9._\\-/]*/g;",
    `API_TOKEN=/${BARE_PAYLOAD}/`,
  ];
  for (const line of benign) {
    assert.deepEqual(scanLine(line), [], `${JSON.stringify(line.slice(0, 48))} must not be a finding`);
  }
});

test("entropy separates a real payload from a repeating or short one", () => {
  assert.ok(entropy(PAYLOAD) > 3.5, `a mixed payload measures high entropy, got ${entropy(PAYLOAD).toFixed(2)}`);
  assert.ok(entropy("abababababababababab") < 1.1, "a repeating string measures almost nothing");
  assert.equal(payloadFault(PAYLOAD), null, "a mixed payload passes");
  assert.match(payloadFault("aaaaaaaaaaaaaaaaaaaaaaaa") ?? "", /placeholder|entropy/);
  assert.match(payloadFault("1234567890123456") ?? "", /entropy/, "digits alone carry no credential shape");
  assert.match(payloadFault("short") ?? "", /short/);
});

test("the report never echoes the secret it found", () => {
  const line = `api_key: "${PAYLOAD}"`;
  const hits = scanLine(line);
  assert.equal(hits.length, 1, "one finding for one leaked value");
  const rendered = JSON.stringify(hits);
  assert.ok(!rendered.includes(PAYLOAD), `the payload must not survive into the report: ${rendered}`);
  assert.match(hits[0].detail, new RegExp(`\\(${PAYLOAD.length} chars\\)`), "the length is reported instead");
  assert.equal(redact(PAYLOAD), `${PAYLOAD.slice(0, 4)}…(${PAYLOAD.length} chars)`);
  assert.equal(redact("ab"), "***(2 chars)", "a payload too short to preview is never partially echoed");
});

test("the same rule on one line is one finding, and two shapes on one line are two", () => {
  assert.equal(scanLine(`token: "${PAYLOAD}" and token: "${PAYLOAD}"`).length, 1);
  const both = scanLine(`${AWS_KEY_FIXTURE} password: "${PAYLOAD}"`);
  assert.deepEqual(both.map((hit) => hit.rule).sort(), ["aws-access-key", "credential-assignment"]);
});

/* ------------------------------------------------------------------ range */

test("the range scan judges added lines and reports the file and line", () => {
  const diff = [
    "diff --git a/app.env b/app.env",
    "new file mode 100644",
    "--- /dev/null",
    "+++ b/app.env",
    "@@ -0,0 +1,2 @@",
    `+API_TOKEN="${PAYLOAD}"`,
    "+SAFE=1",
  ].join("\n");
  const findings = scanDiff(diff);
  assert.equal(findings.length, 1, JSON.stringify(findings));
  assert.equal(findings[0].file, "app.env");
  assert.equal(findings[0].line, 1, "the new-side line number, not the diff's own line");
  assert.equal(findings[0].rule, "credential-assignment");
});

test("a secret the range removes is not a finding — the scan judges what a push adds", () => {
  const diff = [
    "diff --git a/app.env b/app.env",
    "--- a/app.env",
    "+++ b/app.env",
    "@@ -1 +1 @@",
    `-API_TOKEN="${PAYLOAD}"`,
    "+API_TOKEN=read-from-the-environment",
  ].join("\n");
  assert.deepEqual(scanDiff(diff), [], "the removal is the repair, never the defect");
});

test("a binary hunk and a deleted file are skipped without inventing a finding", () => {
  const diff = [
    "diff --git a/blob.bin b/blob.bin",
    "Binary files a/blob.bin and b/blob.bin differ",
    "diff --git a/gone.md b/gone.md",
    "deleted file mode 100644",
    "--- a/gone.md",
    "+++ /dev/null",
    `-token: "${PAYLOAD}"`,
  ].join("\n");
  assert.deepEqual(scanDiff(diff), []);
});

test("a secret added under docs/ is a finding — no path is exempt", () => {
  const t = fixtureRepo();
  try {
    t.write("docs/fragment-example.md", `# Example\n\napi_key: "${PAYLOAD}"\n`);
    t.commit("docs: an example that leaks");
    const result = CLI(["--root", t.root, "--base", t.base]);
    assert.equal(result.status, 1, `expected a finding, got ${result.status}: ${result.stdout}${result.stderr}`);
    assert.match(result.stdout, /FINDING docs\/fragment-example\.md:3 — credential-assignment/);
    assert.match(result.stdout, /^verdict: FAIL$/m);
  } finally {
    fs.rmSync(t.root, { recursive: true, force: true });
  }
});

test("a clean range passes and names what it scanned", () => {
  const t = fixtureRepo();
  try {
    t.write("docs/notes.md", "# Notes\n\nA clean page, edited.\n");
    t.commit("docs: edit the notes");
    const result = CLI(["--root", t.root, "--base", t.base]);
    assert.equal(result.status, 0, `${result.stdout}${result.stderr}`);
    assert.match(result.stdout, /^secret-scan — .*added line\(s\) scanned/m);
    assert.match(result.stdout, /^verdict: PASS$/m);
  } finally {
    fs.rmSync(t.root, { recursive: true, force: true });
  }
});

test("a secret the base already carried is out of a range's scope but in a whole-tree pass", () => {
  const t = fixtureRepo();
  try {
    const committed = `token: "${PAYLOAD}"`;
    t.write("app.env", `${committed}\n`);
    const base = t.commit("feat: the seed carries a token");
    assert.deepEqual(scanDiff(git(t.root, ["diff", "--no-color", "-U0", base, "HEAD"])), [], "nothing is added by the empty range");
    const tree = scanTree(t.root);
    assert.equal(tree.findings!.length, 1, "the whole-tree pass is what sees it");
    assert.equal(tree.findings![0].file, "app.env");
  } finally {
    fs.rmSync(t.root, { recursive: true, force: true });
  }
});

/* --------------------------------------------------------------- the tree */

test("the whole-tree pass skips a binary file and discloses the skip", () => {
  const t = fixtureRepo();
  try {
    fs.writeFileSync(path.join(t.root, "chunk.jsonl.gz"), Buffer.from([0x1f, 0x8b, 0x08, 0x00, 0x00, 0x61, 0x62, 0x00]));
    fs.writeFileSync(path.join(t.root, "archive.bin"), Buffer.from([0x00, 0x01, 0x02]));
    t.commit("chore: two binary containers");
    const tree = scanTree(t.root);
    assert.equal(tree.findings!.length, 0);
    assert.ok(tree.skipped! >= 2, `the skip is counted and disclosed, got ${tree.skipped}`);
  } finally {
    fs.rmSync(t.root, { recursive: true, force: true });
  }
});

test("a tracked file that cannot be read is disclosed as unreadable, never as binary", () => {
  // The external-verify advisory (2026-11-14): scanTree counted an unreadable
  // file in `skipped` and the report labelled the whole bucket "binary skipped".
  const t = fixtureRepo();
  try {
    fs.symlinkSync(path.join(t.root, "no-such-target"), path.join(t.root, "dangling.txt"));
    t.commit("chore: a dangling symlink");
    const tree = scanTree(t.root);
    assert.equal(tree.unreadable, 1, `the unreadable file must be counted apart: ${JSON.stringify(tree)}`);
    assert.equal(tree.binary, 0, "the dangling link is not a binary container");
    assert.equal(tree.findings!.length, 0);
    const result = CLI(["--root", t.root, "--all"]);
    assert.match(result.stdout, /1 unreadable/, `the report must name it: ${result.stdout}`);
  } finally {
    fs.rmSync(t.root, { recursive: true, force: true });
  }
});

test("the whole-tree pass is read-only", () => {
  const t = fixtureRepo();
  try {
    t.write("app.env", `token: "${PAYLOAD}"\n`);
    t.commit("feat: a leak");
    const before = snapshot(t.root);
    scanTree(t.root);
    assert.equal(snapshot(t.root), before, "the scan writes no byte");
  } finally {
    fs.rmSync(t.root, { recursive: true, force: true });
  }
});

/* ------------------------------------------------------------------ range resolution */

test("the range resolution prefers the flag, then the upstream, then origin/main, then the tree", () => {
  const gitQuery = (steps: Record<string, string>) => (_root: string, args: string[]): string | null => {
    const key = args.join(" ");
    return key in steps ? steps[key] : null;
  };
  assert.deepEqual(
    resolveRange({ root: "/x", explicit: "abc123", gitQuery: gitQuery({}) } as Parameters<typeof resolveRange>[0]),
    { ok: true, mode: "range", base: "abc123", head: "HEAD", source: "flag" },
  );
  const upstream = {
    "rev-parse --verify --quiet @{upstream}": "refs/remotes/origin/main",
    "merge-base HEAD @{upstream}": "u4u4u4",
    "rev-parse --verify --quiet HEAD": "h1h1h1",
  };
  assert.deepEqual(resolveRange({ root: "/x", gitQuery: gitQuery(upstream) }), {
    ok: true, mode: "range", base: "u4u4u4", head: "HEAD", source: "upstream",
  });
  const mainline = {
    "rev-parse --verify --quiet origin/main": "m2m2m2",
    "merge-base HEAD origin/main": "b5b5b5",
  };
  assert.deepEqual(resolveRange({ root: "/x", gitQuery: gitQuery(mainline) }), {
    ok: true, mode: "range", base: "b5b5b5", head: "HEAD", source: "origin/main",
  });
  assert.deepEqual(resolveRange({ root: "/x", gitQuery: gitQuery({}) }), {
    ok: true, mode: "tree", base: null, head: "HEAD", source: "tree",
  });
});

test("an upstream that is already in sync adds no range, so the scan falls through", () => {
  // The external-verify advisory (2026-11-14): a checkout whose branch tracks a
  // ref equal to HEAD resolved an empty range and passed while judging nothing.
  const gitQuery = (steps: Record<string, string>) => (_root: string, args: string[]): string | null => {
    const key = args.join(" ");
    return key in steps ? steps[key] : null;
  };
  const head = "bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb";
  const main = "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa";
  const inSync = {
    "rev-parse --verify --quiet @{upstream}": "refs/remotes/origin/topic",
    "rev-parse --verify --quiet HEAD": head,
    "merge-base HEAD @{upstream}": head,
    "rev-parse --verify --quiet origin/main": "refs/remotes/origin/main",
    "merge-base HEAD origin/main": main,
  };
  assert.deepEqual(resolveRange({ root: "/x", gitQuery: gitQuery(inSync) }), {
    ok: true, mode: "range", base: main, head: "HEAD", source: "origin/main",
  });
  const mergedAndSynced = { ...inSync, "merge-base HEAD origin/main": head };
  assert.deepEqual(resolveRange({ root: "/x", gitQuery: gitQuery(mergedAndSynced) }), {
    ok: true, mode: "tree", base: null, head: "HEAD", source: "tree",
  });
});

test("an unresolvable base is refused, never read as an empty range", () => {
  const t = fixtureRepo();
  try {
    const result = CLI(["--root", t.root, "--base", "no-such-revision"]);
    assert.equal(result.status, 2, `a bogus base must be a usage error, got ${result.status}: ${result.stdout}${result.stderr}`);
    assert.match(result.stderr, /no-such-revision/);
  } finally {
    fs.rmSync(t.root, { recursive: true, force: true });
  }
});

test("a directory that is not a git checkout is refused, never passed", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "secret-scan-bare-"));
  try {
    const result = CLI(["--root", dir]);
    assert.equal(result.status, 2, `${result.stdout}${result.stderr}`);
    assert.match(result.stderr, /git/);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

/* -------------------------------------------------------------- allowlist */

test("the allowlist narrows one path and one rule", () => {
  const entries = [{ path: "docs/example.md", rule: "credential-assignment", reason: "a documented sample" }];
  assert.equal(allowlistFault(entries), null);
  const hits = [{ file: "docs/example.md", line: 3, rule: "credential-assignment", detail: "…" }];
  const verdict = applyAllowlist(hits, entries);
  assert.deepEqual(verdict.kept, [], "a matching entry suppresses its own rule on its own path");
  assert.equal(verdict.allowlisted.length, 1);

  const otherRule = applyAllowlist([{ file: "docs/example.md", line: 3, rule: "aws-access-key", detail: "…" }], entries);
  assert.equal(otherRule.kept.length, 1, "an entry narrowed to one rule never silences another");

  const otherPath = applyAllowlist([{ file: "docs/other.md", line: 3, rule: "credential-assignment", detail: "…" }], entries);
  assert.equal(otherPath.kept.length, 1, "an entry narrowed to one path never silences another");

  const star = applyAllowlist(hits, [{ path: "docs/*.md", rule: "*", reason: "a whole documented family" }]);
  assert.deepEqual(star.kept, []);
});

test("a malformed allowlist refuses instead of guessing", () => {
  assert.match(allowlistFault({}) ?? "", /array/);
  assert.match(allowlistFault([{ rule: "*", reason: "no path" }]) ?? "", /path/);
  assert.match(allowlistFault([{ path: "a.md", reason: "no rule" }]) ?? "", /rule/);
  assert.match(allowlistFault([{ path: "a.md", rule: "not-a-rule" }]) ?? "", /not a shipped rule/);
  assert.match(allowlistFault([{ path: "a.md", rule: "*" }]) ?? "", /reason/, "a blanket entry must say why");
});

test("an allowlist entry that matches nothing is a finding in whole-tree mode", () => {
  const t = fixtureRepo();
  try {
    t.allowlistFile([{ path: "docs/never-scanned.md", rule: "*", reason: "stale on purpose" }]);
    t.commit("chore: a stale allowlist");
    const result = CLI(["--root", t.root, "--all"]);
    assert.equal(result.status, 1, `${result.stdout}${result.stderr}`);
    assert.match(
      result.stdout,
      /FINDING \.agentic-workflow\/hooks\/secret-scan-allowlist\.json — allowlist-stale: docs\/never-scanned\.md matches no finding/,
      "the stale-entry finding names the honored allowlist path",
    );
  } finally {
    fs.rmSync(t.root, { recursive: true, force: true });
  }
});

test("the suite's own literal fixture is a finding under an empty allowlist and allowlisted under the shipped one", () => {
  // S10's two halves in one place: the same bytes, one scan without an entry and
  // one with it. The shipped entry is what keeps this branch's own push green.
  const file = "tests/secret-scan.test.ts";
  const hits = scanText(`const KNOWN_SECRET_FIXTURE = "${KNOWN_SECRET_FIXTURE}";`).map((hit) => ({ ...hit, file }));
  assert.equal(hits.length, 1, "the known-secret fixture is detected");
  assert.equal(hits[0].rule, "github-token");
  assert.equal(applyAllowlist(hits, []).kept.length, 1, "without an entry it is a finding");
  const shipped = loadAllowlist(ROOT, REPO_ALLOWLIST);
  assert.deepEqual(shipped.errors, [], "the shipped allowlist is well formed");
  const verdict = applyAllowlist(hits, shipped.entries);
  assert.deepEqual(verdict.kept, [], "the shipped entry narrows exactly this file and rule");
  assert.equal(verdict.allowlisted.length, 1);
});

/* ------------------------------------------------------- the two invocation sites */

test("the project allowlist is the default and --allowlist overrides it", () => {
  const t = fixtureRepo();
  try {
    t.write("docs/sample.md", `api_key: "${PAYLOAD}"\n`);
    t.allowlistFile([{ path: "docs/sample.md", rule: "credential-assignment", reason: "a documented sample" }]);
    t.commit("docs: a sample plus the entry that narrows it");

    const byDefault = CLI(["--root", t.root, "--base", t.base]);
    assert.equal(byDefault.status, 0, `${byDefault.stdout}${byDefault.stderr}`);
    assert.match(byDefault.stdout, /ALLOWLISTED docs\/sample\.md:1 — credential-assignment/);

    const override = CLI(["--root", t.root, "--base", t.base, "--allowlist", "docs/absent-allowlist.json"]);
    assert.equal(override.status, 1, "the flag is the file the scan honors, so the project default stops applying");
    assert.match(override.stdout, /FINDING docs\/sample\.md:1 — credential-assignment/);
  } finally {
    fs.rmSync(t.root, { recursive: true, force: true });
  }
});

test("an absent project allowlist allows nothing", () => {
  const t = fixtureRepo();
  try {
    t.write("docs/sample.md", `api_key: "${PAYLOAD}"\n`);
    t.commit("docs: a sample with no allowlist beside it");
    const verdict = inspect({ root: t.root, base: t.base as unknown as null }) as InspectVerdict;
    assert.equal(verdict.ok, true, "a clean fixture is scannable");
    assert.deepEqual(verdict.entries, [], "no file means no entry, never a blanket allowance");
    assert.equal(verdict.findings!.length, 1, "the shape stays a finding with no allowlist present");
  } finally {
    fs.rmSync(t.root, { recursive: true, force: true });
  }
});

test("a run from a subdirectory scans the whole working tree, never a narrowed cwd", () => {
  const t = fixtureRepo();
  try {
    t.write("app.env", `token: "${PAYLOAD}"\n`);
    t.commit("feat: a leak at the top of the tree");
    const result = CLI(["--all", "--json"], path.join(t.root, "docs"));
    assert.equal(result.status, 1, `${result.stdout}${result.stderr}`);
    const document = JSON.parse(result.stdout) as SecretScanDocument;
    assert.ok(
      document.findings.some((finding) => finding.file === "app.env"),
      `the leak outside the caller's directory is still scanned: ${result.stdout}`,
    );
  } finally {
    fs.rmSync(t.root, { recursive: true, force: true });
  }
});

test("one implementation: the template module is the only scanner and the runner carries no rule", () => {
  const hooks = path.join(ROOT, HOOKS_REL);
  const modules = fs.readdirSync(hooks).filter((name) => name.endsWith(".mjs")).sort();
  assert.deepEqual(modules, ["secret-scan.mjs"], "the shipped hooks tree carries exactly one scanner module");
  assert.equal(fs.existsSync(path.join(ROOT, "scripts", "secret-scan.mjs")), false, "the repository keeps no second copy");
  const runner = fs.readFileSync(RUNNER, "utf8");
  for (const rule of RULES) assert.ok(!runner.includes(rule), `the runner never re-states the rule ${rule}`);
  assert.doesNotMatch(runner, /PRIVATE KEY|gh\[pousr\]_|AKIA/u, "the runner carries no detection pattern");
  assert.match(runner, /secret-scan\.mjs/u, "the runner names the one module it executes");
});

test("the runner is the second door onto the same scan: argv and the exit code are forwarded", () => {
  const t = fixtureRepo();
  try {
    const run = (args: string[]) => spawnSync("bash", [RUNNER, ...args], { cwd: t.root, encoding: "utf8" });
    const clean = run(["--root", t.root, "--base", t.base]);
    assert.equal(clean.status, 0, `${clean.stdout}${clean.stderr}`);
    assert.match(clean.stdout, /^verdict: PASS$/m);
    t.write("leak.md", `token: "${PAYLOAD}"\n`);
    t.commit("docs: a leak");
    const leaked = run(["--root", t.root, "--base", t.base]);
    assert.equal(leaked.status, 1, `${leaked.stdout}${leaked.stderr}`);
    assert.match(leaked.stdout, /FINDING leak\.md:1 — credential-assignment/);
    assert.equal(run(["--nope"]).status, 2, "the module's usage exit is forwarded unchanged");
  } finally {
    fs.rmSync(t.root, { recursive: true, force: true });
  }
});

/* ------------------------------------------------------------------ live tree */

test("the shipped whole-tree scan of this repository passes with the shipped allowlist", () => {
  // The step's fallback mode, run against the tree it ships in: a green evidence
  // case that a real credential has not landed, and the receipt that the
  // allowlist entry above is matched by real bytes.
  const result = CLI(["--all", "--allowlist", REPO_ALLOWLIST]);
  assert.equal(result.status, 0, `the shipped tree must not carry a secret:\n${result.stdout}${result.stderr}`);
  assert.match(result.stdout, /^verdict: PASS$/m);
  assert.match(result.stdout, /ALLOWLISTED tests\/secret-scan\.test\.ts:\d+ — github-token/);
});

test("the CLI's exit codes are the gate's contract: 0 clean, 1 findings, 2 usage", () => {
  const t = fixtureRepo();
  try {
    assert.equal(CLI(["--root", t.root, "--base", t.base]).status, 0, "nothing added, nothing found");
    assert.equal(CLI(["--nope"]).status, 2, "an unknown flag is a usage error");
    assert.equal(CLI(["--base"]).status, 2, "--base needs a value");
    t.write("leak.md", `token: "${PAYLOAD}"\n`);
    t.commit("docs: a leak");
    assert.equal(CLI(["--root", t.root, "--base", t.base]).status, 1, "a finding fails the step");
  } finally {
    fs.rmSync(t.root, { recursive: true, force: true });
  }
});

test("--all and --base are refused together instead of one being dropped", () => {
  // The external-verify advisory (2026-11-14): `--all --base <rev>` exited 0/1
  // with the explicit `--base` silently discarded.
  const t = fixtureRepo();
  try {
    const result = CLI(["--root", t.root, "--all", "--base", t.base]);
    assert.equal(result.status, 2, `contradictory flags must be a usage error: ${result.stdout}${result.stderr}`);
    assert.match(result.stderr, /mutually exclusive/);
  } finally {
    fs.rmSync(t.root, { recursive: true, force: true });
  }
});

test("--json prints one machine object and no prose", () => {
  const t = fixtureRepo();
  try {
    t.write("leak.md", `token: "${PAYLOAD}"\n`);
    t.commit("docs: a leak");
    const result = CLI(["--root", t.root, "--base", t.base, "--json"]);
    assert.equal(result.status, 1);
    const document = JSON.parse(result.stdout) as SecretScanDocument;
    assert.equal(document.schema, "secret-scan@1");
    assert.equal(document.verdict, "FAIL");
    assert.equal(document.mode, "range");
    assert.equal(document.findings.length, 1);
    assert.equal(document.findings[0].file, "leak.md");
  } finally {
    fs.rmSync(t.root, { recursive: true, force: true });
  }
});

/* ------------------------------------------------ declared secret section */

test("the declared secrets section is read from the root .gitignore between its markers", () => {
  const entries = declaredSecretPaths("# START: Secrets\n.env\nsecrets/\n# END: Secrets\n");
  assert.deepEqual(entries, [".env", "secrets/"], "the section's own lines, nothing outside it");
  assert.deepEqual(declaredSecretPaths("node_modules/\n"), [], "a .gitignore without the section declares nothing");
  assert.deepEqual(
    declaredSecretPaths("# START: Secrets\n.env\n"),
    [],
    "an unterminated section declares nothing: the markers bound the declaration",
  );
});

test("a comment and a blank line inside the section declare no path", () => {
  const entries = declaredSecretPaths("# START: Secrets\n# a note\n\n.env\n# END: Secrets\n");
  assert.deepEqual(entries, [".env"], "a comment is prose, never a declared path");
});

test("a declared secret path found tracked is a typed fail-closed finding", () => {
  const t = fixtureRepo();
  try {
    t.write(".gitignore", "# START: Secrets\n.env\n# END: Secrets\n");
    t.commit("chore: declare the secrets section");
    // `git add -f` is the path the issue names: the ignore rule is real and the
    // file rides into the tree anyway.
    t.write(".env", "NOT_A_CREDENTIAL_SHAPE=just-a-value\n");
    git(t.root, ["add", "-f", ".env"]);
    git(t.root, ["commit", "-q", "-m", "feat: a forced add"]);
    const result = CLI(["--root", t.root, "--all"]);
    assert.equal(result.status, 1, `a tracked declared secret fails the scan: ${result.stdout}${result.stderr}`);
    assert.match(result.stdout, /FINDING \.env — secret-declared-path-tracked/u);
    assert.match(result.stdout, /^verdict: FAIL$/m);
  } finally {
    fs.rmSync(t.root, { recursive: true, force: true });
  }
});

test("a declared secret path that stays ignored is never a finding", () => {
  const t = fixtureRepo();
  try {
    t.write(".gitignore", "# START: Secrets\n.env\n# END: Secrets\n");
    t.commit("chore: declare the secrets section");
    // Written but never added: the ignore rule does its job.
    t.write(".env", "NOT_A_CREDENTIAL_SHAPE=just-a-value\n");
    const result = CLI(["--root", t.root, "--all"]);
    assert.equal(result.status, 0, `${result.stdout}${result.stderr}`);
    assert.doesNotMatch(result.stdout, /secret-declared-path-tracked/u);
  } finally {
    fs.rmSync(t.root, { recursive: true, force: true });
  }
});

test("a glob declaration matches a tracked path at any depth, as .gitignore reads it", () => {
  // The scaffold ships `*.key`-shaped entries; `certs/server.key` is the shape
  // they name. An anchored whole-path match would find only a root-level
  // `server.key`, so the shipped default under-reports on day one — the
  // declaration is read the way `git` reads it, not the way one regex anchors.
  const files = ["certs/server.key", "server.key", "certs/store.pem", "docs/notes.md"];
  const found = declaredSecretFindings(["*.key", "*.pem"], files).map((finding) => finding.file);
  assert.deepEqual(found, ["certs/server.key", "server.key", "certs/store.pem"], "a glob matches at any depth; a literal path still matches exactly");
  // The detail names the declaration the project wrote, as before.
  assert.match(
    declaredSecretFindings(["*.key"], ["certs/server.key"])[0].detail,
    /declared "\*\.key" a secret holder/u,
  );
  // A negation still narrows its own declaration at any depth.
  assert.deepEqual(
    declaredSecretFindings(["*.pem", "!example.pem"], ["certs/a.pem", "example.pem"]).map((f) => f.file),
    ["certs/a.pem"],
  );
  // A deep glob still matches a deeper path, zero directories between the
  // stars' ends count too (`a/**/b` matches `a/b`, the way `git` reads it), a
  // bare directory name holds everything under it, a two-star glued inside a
  // segment stays inside that segment (`a**b` is `a*b`, git's "regular
  // asterisks"), and a backslash-escaped mark is the literal character.
  assert.deepEqual(declaredSecretFindings(["secrets/"], ["secrets/store.txt"]).map((f) => f.file), ["secrets/store.txt"]);
  assert.deepEqual(declaredSecretFindings(["certs/**/*.key"], ["certs/deep/server.key"]).map((f) => f.file), ["certs/deep/server.key"]);
  assert.deepEqual(declaredSecretFindings(["certs/**/*.key"], ["certs/server.key"]).map((f) => f.file), ["certs/server.key"]);
  assert.deepEqual(declaredSecretFindings(["**/*.key"], ["server.key"]).map((f) => f.file), ["server.key"]);
  assert.deepEqual(declaredSecretFindings(["secrets"], ["secrets/store.txt", "secretsy.txt", "a/secrets/b.txt"]).map((f) => f.file), ["secrets/store.txt", "a/secrets/b.txt"]);
  assert.deepEqual(declaredSecretFindings(["certs/*"], ["certs/sub/b.txt", "certs/sub/deep/c.txt", "deep/certs/a.txt"]).map((f) => f.file), ["certs/sub/b.txt", "certs/sub/deep/c.txt"]);
  assert.deepEqual(declaredSecretFindings(["a**b"], ["axxb", "ab", "a/b/x"]).map((f) => f.file), ["axxb", "ab"]);
  assert.deepEqual(declaredSecretFindings(["\\*admin*"], ["*adminz.txt", "x*adminy.txt"]).map((f) => f.file), ["*adminz.txt"]);
});

test("the tracked declared-path finding stays fail-closed for a nested declared path", () => {
  const t = fixtureRepo();
  try {
    t.write(".gitignore", "# START: Secrets\n*.key\n# END: Secrets\n");
    t.commit("chore: declare the secrets section");
    fs.mkdirSync(path.join(t.root, "certs"), { recursive: true });
    t.write("certs/server.key", "NOT_A_CREDENTIAL_SHAPE=just-a-value\n");
    git(t.root, ["add", "-f", "certs/server.key"]);
    git(t.root, ["commit", "-q", "-m", "feat: a forced add under a directory"]);
    const result = CLI(["--root", t.root, "--all"]);
    assert.equal(result.status, 1, `a nested declared secret fails the scan: ${result.stdout}${result.stderr}`);
    assert.match(result.stdout, /FINDING certs\/server\.key — secret-declared-path-tracked/u);
  } finally {
    fs.rmSync(t.root, { recursive: true, force: true });
  }
});

test("the tracked declared-path finding is fail-closed in a range too, and the allowlist cannot silence it", () => {
  const t = fixtureRepo();
  try {
    t.write(".gitignore", "# START: Secrets\nsecrets/\n# END: Secrets\n");
    const base = t.commit("chore: declare the secrets section");
    t.write("secrets/store.txt", "NOT_A_CREDENTIAL_SHAPE=just-a-value\n");
    git(t.root, ["add", "-f", "secrets/store.txt"]);
    git(t.root, ["commit", "-q", "-m", "feat: a forced add"]);
    const ranged = CLI(["--root", t.root, "--base", base]);
    assert.equal(ranged.status, 1, `a range that adds a declared secret is a finding: ${ranged.stdout}${ranged.stderr}`);
    assert.match(ranged.stdout, /FINDING secrets\/store\.txt — secret-declared-path-tracked/u);
    // A path the project declared as carrying secrets is not a shape a reason
    // can excuse: an allowlist entry naming this rule is refused at the
    // boundary, so the declaration can only be answered by deleting the path
    // from the section.
    t.allowlistFile([{ path: "secrets/**", rule: "secret-declared-path-tracked", reason: "not a credential" }]);
    const narrowed = CLI(["--root", t.root, "--base", base]);
    assert.equal(narrowed.status, 2, `the allowlist refuses to excuse a declaration: ${narrowed.stdout}${narrowed.stderr}`);
    assert.match(narrowed.stderr, /cannot be allowlisted/u, "the refusal names why, and the repair");
  } finally {
    fs.rmSync(t.root, { recursive: true, force: true });
  }
});

test("the tracked declared-path finding names the path, not a line: a declaration is a file fact", () => {
  const t = fixtureRepo();
  try {
    t.write(".gitignore", "# START: Secrets\n.env\n# END: Secrets\n");
    t.commit("chore: declare the secrets section");
    t.write(".env", "x\n");
    git(t.root, ["add", "-f", ".env"]);
    git(t.root, ["commit", "-q", "-m", "feat: a forced add"]);
    const result = CLI(["--root", t.root, "--all", "--json"]);
    const document = JSON.parse(result.stdout) as SecretScanDocument;
    const tracked = document.findings.find((finding) => finding.rule === "secret-declared-path-tracked");
    assert.ok(tracked, "the declared-path finding is emitted");
    assert.equal(tracked.file, ".env");
    assert.equal(tracked.line, null, "the finding is about the file being tracked, not about a line in it");
    assert.match(tracked.detail, /declared ".env" a secret holder/u);
  } finally {
    fs.rmSync(t.root, { recursive: true, force: true });
  }
});

/* -------------------------------------------- the extraRules extension    */

test("a project's declared extra rule is matched beside the shipped table", () => {
  const t = fixtureRepo();
  try {
    t.write(
      path.join(".pi", "agentic-workflow.json"),
      `${JSON.stringify({ secretsScan: { extraRules: [{ name: "acme-token", pattern: "\\bacme_[A-Za-z0-9]{24}\\b", description: "Acme's service token" }] } }, null, 2)}\n`,
    );
    const base = t.commit("chore: declare an extra rule");
    t.write("app.txt", `token acme_${"A1b2C3d4E5f6G7h8I9j0K1l2"}\n`);
    t.commit("feat: a house-format token");
    const result = CLI(["--root", t.root, "--base", base]);
    assert.equal(result.status, 1, `the declared shape is a finding: ${result.stdout}${result.stderr}`);
    assert.match(result.stdout, /FINDING app\.txt:1 — acme-token/u, "the finding prints the project's own rule name");
  } finally {
    fs.rmSync(t.root, { recursive: true, force: true });
  }
});

test("an absent secretsScan section adds no shape: the shipped table alone decides", () => {
  const t = fixtureRepo();
  try {
    const base = t.base;
    t.write("app.txt", `token acme_${"A1b2C3d4E5f6G7h8I9j0K1l2"}\n`);
    t.commit("feat: a house-format token with no declaration");
    const result = CLI(["--root", t.root, "--base", base]);
    assert.equal(result.status, 0, `undeclared means the shape is not judged: ${result.stdout}${result.stderr}`);
  } finally {
    fs.rmSync(t.root, { recursive: true, force: true });
  }
});

test("an extra rule that shadows a shipped rule is refused by name, never silently added", () => {
  const t = fixtureRepo();
  try {
    t.write(
      path.join(".pi", "agentic-workflow.json"),
      `${JSON.stringify({ secretsScan: { extraRules: [{ name: "github-token", pattern: "\\bghp_[A-Za-z0-9]{36}\\b", description: "a shadow" }] } })}\n`,
    );
    t.commit("chore: a shadowing rule");
    const result = CLI(["--root", t.root, "--all"]);
    assert.equal(result.status, 2, `a shadowing name is a usage error: ${result.stdout}${result.stderr}`);
    assert.match(result.stderr, /github-token/u);
    assert.match(result.stderr, /shipped rule/u, "the refusal names what the name collides with");
  } finally {
    fs.rmSync(t.root, { recursive: true, force: true });
  }
});

test("a malformed extra rule refuses the scan instead of being skipped", () => {
  const t = fixtureRepo();
  try {
    t.write(
      path.join(".pi", "agentic-workflow.json"),
      `${JSON.stringify({ secretsScan: { extraRules: [{ name: "acme-token", pattern: "(", description: "broken" }] } })}\n`,
    );
    t.commit("chore: a broken pattern");
    const result = CLI(["--root", t.root, "--all"]);
    assert.equal(result.status, 2, `an uncompilable pattern is a usage error: ${result.stdout}${result.stderr}`);
    assert.match(result.stderr, /acme-token/u);
    assert.match(result.stderr, /regular expression/u);
  } finally {
    fs.rmSync(t.root, { recursive: true, force: true });
  }
});

test("a plain .json declaration is read as the declared pattern: no jsonc rewrite", () => {
  // A trailing comma is jsonc's convenience, a quantifier `{24,}` is the
  // declared shape — and the two must not meet: the strip rewrites only what
  // jsonc actually wrote, and the extension the file carries is what decides.
  const t = fixtureRepo();
  try {
    const pattern = "\\baq_[A-Za-z0-9]{24,}\\b";
    t.write(
      path.join(".pi", "agentic-workflow.json"),
      `${JSON.stringify({ secretsScan: { extraRules: [{ name: "aq-token", pattern, description: "the declared shape" }] } }, null, 2)}\n`,
    );
    const base = t.commit("chore: declare the shape with a range quantifier");
    const loaded = loadExtraRules(t.root);
    assert.deepEqual(loaded.errors, [], `the declaration loads clean: ${loaded.errors.join("; ")}`);
    assert.equal(loaded.rules[0].pattern.source, pattern, "the declared quantifier survives a plain .json read");
    t.write("app.txt", `token aq_${"A1b2C3d4E5f6G7h8I9j0K1l2M3n4"}\n`);
    t.commit("feat: a token past the floor");
    const result = CLI(["--root", t.root, "--base", base]);
    assert.equal(result.status, 1, `the declared shape matches as written: ${result.stdout}${result.stderr}`);
    assert.match(result.stdout, /FINDING app\.txt:1 — aq-token/u);
  } finally {
    fs.rmSync(t.root, { recursive: true, force: true });
  }
});

test("a .jsonc declaration still strips comments and trailing commas, and keeps the declared quantifier", () => {
  const t = fixtureRepo();
  try {
    const pattern = "\\baq_[A-Za-z0-9]{24,}\\b";
    t.write(
      path.join(".pi", "agentic-workflow.jsonc"),
      `// the project's own shapes\n{\n  "secretsScan": {\n    "extraRules": [\n      // a 24+-character token\n      { "name": "aq-token", "pattern": ${JSON.stringify(pattern)}, "description": "the declared shape", },\n    ],\n  },\n}\n`,
    );
    const loaded = loadExtraRules(t.root);
    assert.deepEqual(loaded.errors, [], `the jsonc declaration loads clean: ${loaded.errors.join("; ")}`);
    assert.equal(loaded.rules[0].pattern.source, pattern, "a trailing comma is stripped; the string literal is not rewritten");
  } finally {
    fs.rmSync(t.root, { recursive: true, force: true });
  }
});

/* ------------------------------------------------ canary-prefix matching */

/** A full-token-shaped value composed at runtime so this file carries no second
 *  literal secret shape beside the allowlisted one. */
const CANARY_TOKEN_SHAPE = ["ghp_", "A1b2C3d4E5f6G7h8I9j0K1l2M3n4O5p6Q7r8"].join("");

test("a declared canary prefix is a typed fail-closed finding in range and tree modes", () => {
  const t = fixtureRepo();
  try {
    t.write(
      path.join(".pi", "agentic-workflow.json"),
      `${JSON.stringify({ secretsScan: { canaries: ["FAKE_GITHUB_TOKEN_"] } }, null, 2)}\n`,
    );
    const base = t.commit("chore: declare the canary prefix");
    assert.deepEqual(loadExtraRules(t.root).canaries, ["FAKE_GITHUB_TOKEN_"], "the scanner reads the declared prefixes");
    t.write("leak.txt", "echo FAKE_GITHUB_TOKEN_run-42\n");
    t.commit("feat: a leaked canary");

    const ranged = CLI(["--root", t.root, "--base", base]);
    assert.equal(ranged.status, 1, `the canary line fails the scan: ${ranged.stdout}${ranged.stderr}`);
    assert.match(ranged.stdout, /FINDING leak\.txt:1 — secret-canary-match/u, "the finding names the rule and file:line");
    assert.equal(ranged.stdout.includes("run-42"), false, "the finding never echoes the canary value");

    const whole = CLI(["--root", t.root, "--all"]);
    assert.equal(whole.status, 1, `the whole-tree pass sees the same canary: ${whole.stdout}${whole.stderr}`);
    assert.match(whole.stdout, /FINDING leak\.txt:1 — secret-canary-match/u);
    assert.equal(whole.stdout.includes("run-42"), false, "the whole-tree finding never echoes the value either");
  } finally {
    fs.rmSync(t.root, { recursive: true, force: true });
  }
});

test("the canary rule is declared beside RULES and matches exact prefixes at a token boundary", () => {
  assert.equal(CANARY_RULE, "secret-canary-match");
  assert.equal(RULES.includes(CANARY_RULE), false, "the closed provider vocabulary stays untouched (IR11)");
  const hits = scanLine("echo FAKE_GITHUB_TOKEN_run-42", [], ["FAKE_GITHUB_TOKEN_"]);
  assert.deepEqual(hits.map((hit) => hit.rule), ["secret-canary-match"]);
  assert.equal(JSON.stringify(hits).includes("run-42"), false, "the detail never carries the matched suffix");
  assert.deepEqual(scanLine("echo FAKE_GITHUB_TOKEN_run-42"), [], "no declaration, no canary rule");
  assert.deepEqual(scanLine("MYFAKE_GITHUB_TOKEN_run-42", [], ["FAKE_GITHUB_TOKEN_"]), [], "the prefix matches at a token boundary, not inside a longer word");
  const diff = [
    "diff --git a/canary.txt b/canary.txt",
    "--- /dev/null",
    "+++ b/canary.txt",
    "@@ -0,0 +1 @@",
    "+echo FAKE_GITHUB_TOKEN_run-42",
  ].join("\n");
  assert.equal(scanDiff(diff, [], ["FAKE_GITHUB_TOKEN_"])[0]?.rule, "secret-canary-match");
});

test("an absent canaries key adds no rule: canary-shaped lines pass as before", () => {
  const t = fixtureRepo();
  try {
    t.write("leak.txt", "echo FAKE_GITHUB_TOKEN_run-42\n");
    t.commit("feat: a canary-shaped line with no declaration");
    const result = CLI(["--root", t.root, "--base", t.base]);
    assert.equal(result.status, 0, `undeclared canaries add no rule: ${result.stdout}${result.stderr}`);
  } finally {
    fs.rmSync(t.root, { recursive: true, force: true });
  }
});

test("a malformed canaries list refuses the scan instead of being skipped", () => {
  const malformed = [
    "FAKE_GITHUB_TOKEN_",
    [""],
    [42],
    ["FAKE GITHUB_"],
    ["a".repeat(65)],
    [CANARY_TOKEN_SHAPE],
    ["FAKE_GITHUB_TOKEN_run-42"],
  ];
  for (const canaries of malformed) {
    const t = fixtureRepo();
    try {
      t.write(
        path.join(".pi", "agentic-workflow.json"),
        `${JSON.stringify({ secretsScan: { canaries } })}\n`,
      );
      t.commit("chore: a malformed canary declaration");
      const result = CLI(["--root", t.root, "--all"]);
      assert.equal(result.status, 2, `a broken canaries shape is a usage error: ${JSON.stringify(canaries)} -> ${result.stdout}${result.stderr}`);
      assert.match(result.stderr, /secretsScan\.canaries/u, "the refusal names the key");
    } finally {
      fs.rmSync(t.root, { recursive: true, force: true });
    }
  }
});

test("a canary declaration refuses a token-shaped entry: prefixes only, never a value", () => {
  assert.equal(canariesFault(["FAKE_GITHUB_TOKEN_"]), null, "a bare prefix is accepted");
  assert.match(canariesFault([CANARY_TOKEN_SHAPE]) ?? "", /token|prefix/iu, "a full high-entropy token is refused");
  assert.match(canariesFault(["FAKE_GITHUB_TOKEN_run-42"]) ?? "", /token|prefix/iu, "a full canary value is refused, not only a provider token");
  assert.match(canariesFault("FAKE_GITHUB_TOKEN_") ?? "", /array/u);
});

/* A repo-local fixture that keeps the helper above free of duplicated `finally`
 * blocks: the range cases use it, and every caller removes the tree. */
interface InspectVerdict {
  ok: boolean;
  reason?: string;
  entries?: unknown[];
  findings?: SecretFinding[];
  allowlisted?: SecretFinding[];
}

interface SecretScanDocument {
  schema: string;
  verdict: string;
  mode: string;
  findings: Array<SecretFinding & { file: string; line: number | null }>;
}

interface SecretFinding {
  rule: string;
  detail: string;
  file?: string;
  line?: number | null;
}

interface FixtureRepo {
  root: string;
  base: string;
  write(file: string, content: string): void;
  allowlistFile(entries: unknown): string;
  commit(message: string): string;
}

function fixtureRepo(): FixtureRepo {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "secret-scan-"));
  fs.mkdirSync(path.join(root, "docs"), { recursive: true });
  fs.writeFileSync(path.join(root, "seed.txt"), "nothing to see here\n");
  fs.writeFileSync(path.join(root, "docs", "notes.md"), "# Notes\n\nA clean page.\n");
  git(root, ["init", "-q", "-b", "main"]);
  git(root, ["add", "."]);
  git(root, ["commit", "-q", "-m", "seed: a clean tree"]);
  return {
    root,
    base: git(root, ["rev-parse", "HEAD"]).trim(),
    write(file: string, content: string) {
      const absolute = path.join(root, file);
      fs.mkdirSync(path.dirname(absolute), { recursive: true });
      fs.writeFileSync(absolute, content);
    },
    allowlistFile(entries: unknown) {
      const relative = path.join(".agentic-workflow", "hooks", "secret-scan-allowlist.json");
      const absolute = path.join(root, relative);
      fs.mkdirSync(path.dirname(absolute), { recursive: true });
      fs.writeFileSync(absolute, `${JSON.stringify(entries, null, 2)}\n`);
      return relative;
    },
    commit(message: string) {
      git(root, ["add", "-A"]);
      git(root, ["commit", "-q", "-m", message]);
      return git(root, ["rev-parse", "HEAD"]).trim();
    },
  };
}
