#!/usr/bin/env node
// test-obligation: protects=scripts/discriminated-at.ts obligations=contract,failure-path,boundary

/**
 * discriminated-at.test.ts — the sibling suite for `scripts/discriminated-at.ts`
 * (feature #919 S1/S2; obligations OB4, OB5).
 *
 * The check reads one unit doc and classifies every AC-evidence row's
 * discrimination state from the record grammar D5 ratified:
 *
 *   discriminated-at: <red-sha>, restored green at <green-sha>
 *
 * one inline annotation on the row the unit doc already writes — an `## Evidence`
 * table row, a `## Log` `E` line, or an obligation row's validator column. Three
 * states:
 *
 *   present            the two shas are recorded and resolve to real commits
 *   present-with-red   the same, plus the mutated run's failure recorded beside it
 *   absent             no annotation — the row caps at advisory, never verified
 *
 * A malformed record (an unresolvable sha, a red claim with no recorded failure,
 * an annotation on a row no validator cites) is a declared finding naming the
 * row, never a silent pass.
 *
 * The F2 shape the issue names — 179 pass / 0 fail with the pinned line never
 * executed — is detected from the record's shape: a record whose red and green
 * shas are the same commit, or whose red run recorded no failure, proves nothing
 * and reports as a finding even though the suite is green.
 *
 * Verdict surface (INV-006, the `test-obligation-tags` shape):
 *   DISCRIMINATED-AT <PASS|FAIL|DEGRADED> — <reason>
 * exit 0 pass, 1 fail, 2 usage. Progress goes to stderr (IR12).
 *
 * Run: `bun test tests/discriminated-at.test.ts`
 * (fallback `node --test tests/discriminated-at.test.ts`).
 */

import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

interface History {
  dir: string;
  git: (...args: string[]) => { stdout: string };
  shas: string[];
  cleanup: () => void;
}

interface GitOutput {
  stdout: string;
  stderr: string;
  status: number | null;
}

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const CHECK = path.join(ROOT, "scripts", "discriminated-at.ts");

const { classifyUnitDoc, main } = await import("../scripts/discriminated-at.ts");

/** Build a throwaway repo whose history is exactly the given commits (message → files). */
function makeHistory(commits: Record<string, Record<string, string>>): History {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "discriminated-at-"));
  const env = { ...process.env, GIT_CONFIG_GLOBAL: "/dev/null", GIT_CONFIG_SYSTEM: "/dev/null" };
  // Identity and signing ride `-c` per invocation, never a written config
  // (owner: tests/git-config-writes.test.ts; #514).
  const IDENTITY = ["-c", "user.email=fixture@example.test", "-c", "user.name=Fixture", "-c", "commit.gpgsign=false"];
  const git = (...args: string[]) => spawnSync("git", [...IDENTITY, ...args], { cwd: dir, encoding: "utf8", env });
  git("init", "--quiet", "--initial-branch=main");
  const shas = [];
  for (const [message, files] of Object.entries(commits)) {
    for (const [name, body] of Object.entries(files)) {
      const target = path.join(dir, name);
      fs.mkdirSync(path.dirname(target), { recursive: true });
      fs.writeFileSync(target, body);
    }
    git("add", "-A");
    git("commit", "--quiet", "-m", message);
    shas.push(git("rev-parse", "HEAD").stdout.trim());
  }
  return { dir, git, shas, cleanup: () => fs.rmSync(dir, { recursive: true, force: true }) };
}

/**
 * A unit doc carrying one evidence row. `rows` is appended verbatim under the
 * section it names, so each case controls exactly the shape under test.
 */
function unitDoc(
  {
    evidenceRows = [],
    logLines = [],
    obligationRows = [],
  }: { evidenceRows?: string[]; logLines?: string[]; obligationRows?: string[] } = {},
): string {
  const evidence = evidenceRows.length
    ? ["## Evidence", "", "| AC | What was run | Exit / digest | Output (≤2 lines) | Verified-by |", "|---|---|---|---|---|", ...evidenceRows, "", ""].join("\n")
    : "";
  const obligations = obligationRows.length
    ? ["## Obligations", "", "| obligation-id | authority-source | affected-use-case-or-invariant | phase | task | implementation-owner | validator | required-evidence | status |", "|---|---|---|---|---|---|---|---|---|", ...obligationRows, "", ""].join("\n")
    : "";
  const log = ["## Log", "", ...logLines, ""].join("\n");
  return ["# 999 — fixture", "", "## Acceptance criteria", "", "- **AC1** — the thing works.", "", evidence, obligations, log].join("\n");
}

const RECORD = (red: string, green: string): string => `discriminated-at: ${red}, restored green at ${green}`;

test("a recorded pair on an Evidence row classifies present and earns verified", () => {
  const { shas, cleanup } = makeHistory({
    "red": { "a.txt": "1" },
    "green": { "a.txt": "2" },
  });
  try {
    const row = `| AC1 | \`bun tests/x.test.mjs\` exits 0 | exit 0 | 3 pass / 0 fail | model |`;
    const doc = unitDoc({ evidenceRows: [row] }).replace(
      "3 pass / 0 fail |",
      `3 pass / 0 fail · ${RECORD(shas[0], shas[1])} |`,
    );
    const report = classifyUnitDoc(doc, { resolveSha: () => true });

    assert.equal(report.verdict, "PASS");
    const ac1 = report.rows.find((r) => r.id === "AC1");
    assert.ok(ac1, "the Evidence row is classified");
    assert.equal(ac1.state, "present", "a resolvable pair is present");
    assert.equal(ac1.eligible, true, "present earns verified eligibility");
    assert.deepEqual(ac1.redSha, shas[0]);
    assert.deepEqual(ac1.greenSha, shas[1]);
  } finally {
    cleanup();
  }
});

test("present-with-red carries the mutated run's failure beside the record", () => {
  const report = classifyUnitDoc(
    unitDoc({
      evidenceRows: [
        `| AC1 | \`bun tests/x.test.mjs\` exits 0 | exit 0 | 3 pass / 0 fail · ${RECORD("a1b2c3d", "d4e5f60")} · red: exit 1, 2 pass / 1 fail (the pinned line deleted) | model |`,
      ],
    }),
    { resolveSha: () => true },
  );

  assert.equal(report.verdict, "PASS");
  const ac1 = report.rows.find((r) => r.id === "AC1");
  assert.ok(ac1);
  assert.equal(ac1.state, "present-with-red", "a recorded failure upgrades the state");
  assert.equal(ac1.eligible, true);
  assert.match(ac1.redEvidence ?? "", /2 pass \/ 1 fail/);
});

test("an unannotated AC-evidence row caps at advisory and never earns verified", () => {
  const report = classifyUnitDoc(
    unitDoc({ evidenceRows: ["| AC1 | `bun tests/x.test.mjs` exits 0 | exit 0 | 3 pass / 0 fail | model |"] }),
    { resolveSha: () => true },
  );

  const ac1 = report.rows.find((r) => r.id === "AC1");
  assert.ok(ac1);
  assert.equal(ac1.state, "absent");
  assert.equal(ac1.eligible, false, "absent never earns verified eligibility");
  assert.equal(ac1.cap, "advisory", "the cap is named, not implied");
  // Absence is a cap, not a refusal: the gate reports and the review ladder
  // decides. A FAIL here would refuse every unit that predates the rule.
  assert.equal(report.verdict, "PASS");
});

test("a record whose red and green shas are the same commit is the F2 shape — a finding", () => {
  const report = classifyUnitDoc(
    unitDoc({
      evidenceRows: [`| AC1 | \`bun tests/x.test.mjs\` exits 0 | exit 0 | 179 pass / 0 fail · ${RECORD("deadbee", "deadbee")} | model |`],
    }),
    { resolveSha: () => true },
  );

  assert.equal(report.verdict, "FAIL");
  assert.equal(report.rows.find((r) => r.id === "AC1")?.state, "malformed");
  const finding = report.findings.find((f) => f.code === "same-revision");
  assert.ok(finding, "one commit cannot both fail and pass");
  assert.equal(finding.row, "AC1", "the finding names the row");
});

test("a red claim with no recorded failure beside it is malformed", () => {
  const report = classifyUnitDoc(
    unitDoc({
      evidenceRows: [`| AC1 | \`bun tests/x.test.mjs\` exits 0 | exit 0 | 3 pass / 0 fail · ${RECORD("a1b2c3d", "d4e5f60")} | model |`],
    }),
    { resolveSha: () => true },
  );

  // present is legal on its own — the red run is proved by the red sha's own
  // failing state, recorded on the row. A claim *of* red with no failure line
  // is the malformed case.
  const ac1 = report.rows.find((r) => r.id === "AC1");
  assert.ok(ac1);
  assert.equal(ac1.state, "present");
  assert.equal(ac1.eligible, true);

  const claimed = classifyUnitDoc(
    unitDoc({
      evidenceRows: [`| AC1 | \`bun tests/x.test.mjs\` exits 0 | exit 0 | 3 pass / 0 fail · ${RECORD("a1b2c3d", "d4e5f60")} · red: exit 0 | model |`],
    }),
    { resolveSha: () => true },
  );
  assert.equal(claimed.verdict, "FAIL");
  assert.ok(
    claimed.findings.some((f) => f.code === "red-without-failure"),
    "a red run recording a green exit proves nothing",
  );
});

test("a red claim with an exit but no pass/fail count is not recorded evidence", () => {
  // Justification: D10 anchors the red claim to an exit AND a pass/fail count,
  // so an exit code alone cannot stand in for an observed failure (contract:
  // the state that earns `verified` names what the mutated run did).
  const report = classifyUnitDoc(
    unitDoc({
      evidenceRows: [`| AC1 | \`bun tests/x.test.mjs\` exits 0 | exit 0 | 3 pass / 0 fail · ${RECORD("a1b2c3d", "d4e5f60")} · red: exit 1 | model |`],
    }),
    { resolveSha: () => true },
  );

  const ac1 = report.rows.find((r) => r.id === "AC1");
  assert.ok(ac1);
  assert.notEqual(ac1.state, "present-with-red", "an exit code alone never upgrades the state");
  assert.equal(ac1.state, "present", "the record still holds; only the red claim is unproven");
  assert.equal(ac1.redEvidence, null);
});

test("an unresolvable sha is a declared finding naming the row, never a silent pass", () => {
  const report = classifyUnitDoc(
    unitDoc({
      evidenceRows: [`| AC1 | \`bun tests/x.test.mjs\` exits 0 | exit 0 | 3 pass / 0 fail · ${RECORD("ffffffff", "dddddddd")} | model |`],
    }),
    // No such commits: the resolver says neither exists.
    { resolveSha: () => false },
  );

  assert.equal(report.verdict, "FAIL");
  const unresolved = report.findings.filter((f) => f.code === "unresolvable-sha");
  assert.equal(unresolved.length, 2, "both shas are named");
  assert.ok(unresolved.every((f) => f.row === "AC1"));
});

test("a single sha is not the ratified grammar — one malformed finding", () => {
  const report = classifyUnitDoc(
    unitDoc({
      evidenceRows: ["| AC1 | `bun tests/x.test.mjs` exits 0 | exit 0 | 3 pass / 0 fail · discriminated-at: a1b2c3d | model |"],
    }),
    { resolveSha: () => true },
  );

  assert.equal(report.verdict, "FAIL");
  assert.equal(report.rows.find((r) => r.id === "AC1")?.state, "malformed");
  assert.ok(report.findings.some((f) => f.code === "incomplete-record"));
});

test("an E line carries the record inline and is classified like an Evidence row", () => {
  const report = classifyUnitDoc(
    unitDoc({
      logLines: [
        `- **E1** — 2026-12-14, \`bun tests/x.test.mjs\` · exit 1 · Cannot find module — ${RECORD("a1b2c3d", "d4e5f60")} · red: exit 1, 1 pass / 1 fail |`,
      ],
    }),
    { resolveSha: () => true },
  );

  assert.equal(report.verdict, "PASS");
  const e1 = report.rows.find((r) => r.id === "E1");
  assert.ok(e1, "an E line with a record is a classified row");
  assert.equal(e1.carrier, "log");
  assert.equal(e1.state, "present-with-red");
});

test("an E entry whose record runs onto a continuation line is classified", () => {
  // Justification: the lane's own unit doc wraps every E body across lines, so
  // a reader anchored to the first line classifies nothing on the carrier the
  // rule ships beside (obligation OB4, failure-path: the blind scope).
  const report = classifyUnitDoc(
    unitDoc({
      logLines: [
        "- **E1** — 2026-12-14, `bun tests/x.test.mjs` · exit 1 · Cannot find module —",
        `  ${RECORD("a1b2c3d", "d4e5f60")} · red: exit 1, 1 pass / 1 fail`,
      ],
    }),
    { resolveSha: () => true },
  );

  assert.equal(report.verdict, "PASS");
  const e1 = report.rows.find((r) => r.id === "E1");
  assert.ok(e1, "an E entry is classified from its whole body, not its first line");
  assert.equal(e1.carrier, "log");
  assert.equal(e1.state, "present-with-red");
});

test("a continuation line never invents an entry for the next bullet", () => {
  // Justification: reading across lines must stop at the next bullet, or one
  // record would classify a neighbouring row that carries none (boundary).
  const report = classifyUnitDoc(
    unitDoc({
      logLines: [
        "- **E1** — 2026-12-14, `bun tests/x.test.mjs` · exit 0 · green",
        `  ${RECORD("a1b2c3d", "d4e5f60")}`,
        "- **E2** — 2026-12-14, `bun tests/y.test.mjs` · exit 0 · green",
        "  with no record of any kind",
      ],
    }),
    { resolveSha: () => true },
  );

  const e1 = report.rows.find((r) => r.id === "E1");
  const e2 = report.rows.find((r) => r.id === "E2");
  assert.equal(e1?.state, "present");
  assert.equal(e2, undefined, "an un-annotated entry is not a classified row");
});

test("an obligation row's validator column carries the same record", () => {
  const report = classifyUnitDoc(
    unitDoc({
      obligationRows: [
        `| OB1 | S1 | the thing holds | P4 | P4 | execute-phase | \`bun tests/x.test.mjs\` exit 0 · ${RECORD("a1b2c3d", "d4e5f60")} | E-line with exit code | verified |`,
      ],
    }),
    { resolveSha: () => true },
  );

  assert.equal(report.verdict, "PASS");
  const ob1 = report.rows.find((r) => r.id === "OB1");
  assert.ok(ob1, "the obligation row is classified");
  assert.equal(ob1.carrier, "obligation");
  assert.equal(ob1.state, "present");
  assert.equal(ob1.eligible, true);
});

test("boundary: a doc with no evidence carrier classifies empty and passes", () => {
  const report = classifyUnitDoc(unitDoc({}), { resolveSha: () => true });
  assert.equal(report.rows.length, 0);
  assert.equal(report.verdict, "PASS");
  assert.deepEqual(report.findings, []);
});

test("the CLI prints the verdict line on stdout and exits 0 for a passing doc", () => {
  const { dir, cleanup } = makeHistory({ "red": { "a.txt": "1" }, "green": { "a.txt": "2" } });
  try {
    const docPath = path.join(dir, "SPEC.md");
    const base = spawnSync("git", ["rev-parse", "HEAD~1"], { cwd: dir, encoding: "utf8" }).stdout.trim();
    const sha = spawnSync("git", ["rev-parse", "HEAD"], { cwd: dir, encoding: "utf8" }).stdout.trim();
    fs.writeFileSync(
      docPath,
      unitDoc({ evidenceRows: [`| AC1 | \`bun tests/x.test.mjs\` exits 0 | exit 0 | 3 pass / 0 fail · ${RECORD(base, sha)} | model |`] }),
    );

    const run = spawnSync(process.execPath, [CHECK, docPath], { cwd: dir, encoding: "utf8" });
    assert.equal(run.status, 0, `stderr: ${run.stderr}`);
    assert.match(run.stdout, /^DISCRIMINATED-AT PASS — /m);
    assert.match(run.stdout, /1 present/, "the passing receipt tallies the rows it classified");
  } finally {
    cleanup();
  }
});

test("usage: a missing doc path is exit 2, and the message goes to stderr", () => {
  const run = spawnSync(process.execPath, [CHECK], { cwd: ROOT, encoding: "utf8" });
  assert.equal(run.status, 2);
  assert.equal(run.stdout, "", "no receipt on stdout for a usage error");
  assert.match(run.stderr, /usage:/);
});

test("the checked-in unit doc's own records are the shape the check reads", () => {
  // The self-pin: the unit this check descends from writes its evidence in the
  // shape the grammar reads, so the carrier demonstrates itself — never only a
  // fixture. Every classified row answers one of the three published states.
  const doc = fs.readFileSync(path.join(ROOT, "docs/features/919-ac-discriminated-at/SPEC.md"), "utf8");
  const report = classifyUnitDoc(doc, { resolveSha: () => true });
  assert.ok(
    report.rows.every((r) => r.state === "present" || r.state === "present-with-red" || r.state === "absent"),
    "every state is one of the three the grammar publishes",
  );
  assert.deepEqual(
    report.findings.filter((f) => (f as { severity?: string }).severity === "blocker"),
    [],
    "the unit doc itself carries no malformed record",
  );
});

test("main() reports the same verdict through the exported entry point", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "discriminated-at-"));
  try {
    const docPath = path.join(dir, "SPEC.md");
    fs.writeFileSync(docPath, unitDoc({ evidenceRows: ["| AC1 | `bun tests/x.test.mjs` exits 0 | exit 0 | 3 pass / 0 fail | model |"] }));
    const out: string[] = [];
    const code = main([docPath], { stdout: (s: string) => out.push(s), stderr: () => {} });
    assert.equal(code, 0);
    assert.match(out.join(""), /^DISCRIMINATED-AT PASS — /m);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});
