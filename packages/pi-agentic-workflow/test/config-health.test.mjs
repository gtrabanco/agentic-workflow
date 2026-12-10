// test-obligation: protects=packages/pi-agentic-workflow/src/config/load.ts,packages/pi-agentic-workflow/src/config/health.ts obligations=contract,failure-path

// config-health.test.mjs — a broken config file names itself (issue #915).
//
// The field report: a `pi-agentic-workflow.json` with a missing closing bracket
// aborted three sessions in a row, and none of them named the file before the
// lane had already failed. The loader already answered a typed `problems` list
// and the router already refused on it — but the refusals named a *scope* and a
// JSON path (`project config, $`), never the file an operator can open, and
// nothing reported the break before a routed command ran.
//
// The reproducer is the issue's own: truncate `.pi/pi-agentic-workflow.json` at
// line 3 and read the config. The corpus also pins what must not move: a clean
// tree still loads silently, a schema-mismatched value still degrades without a
// problem (#740 S6), and a refused dispatch still changes nothing.

import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";

import { configFilePaths, loadConfig } from "../dist/config/load.js";
import { writeConfigFile } from "../dist/settings/store.js";
import { createSession } from "./helpers/session.mjs";

/** The issue's reproduction: a project config whose closing brace is missing. */
const TRUNCATED = '{\n  "onSettle": "restore"\n';

/** One throwaway project: an agent dir, a repo root, and the files under test. */
function fixture() {
  const root = mkdtempSync(join(tmpdir(), "paw-config-health-"));
  const agentDir = join(root, "agent");
  const cwd = join(root, "repo");
  mkdirSync(join(cwd, ".pi"), { recursive: true });
  mkdirSync(agentDir, { recursive: true });
  return {
    root,
    agentDir,
    cwd,
    projectFile: join(cwd, ".pi", "pi-agentic-workflow.json"),
    cleanup: () => rmSync(root, { recursive: true, force: true }),
  };
}

test("H1: a truncated project config names the resolved file and the parse offset (S1)", async () => {
  const project = fixture();
  try {
    writeFileSync(project.projectFile, TRUNCATED);
    const loaded = loadConfig({ agentDir: project.agentDir, cwd: project.cwd, projectTrusted: true });

    assert.equal(loaded.ok, false, "a file that does not parse refuses");
    assert.equal(loaded.problems.length, 1, JSON.stringify(loaded.problems));
    assert.equal(loaded.problems[0].file, project.projectFile, "the problem names the file an operator opens");
    assert.match(loaded.problems[0].message, /line 3:1/u, "the parse offset survives");

    const { describeConfigProblem } = await import("../dist/config/health.js");
    const line = describeConfigProblem(loaded.problems[0]);
    assert.ok(line.includes(project.projectFile), `the rendered line names the file: ${line}`);
    assert.match(line, /line 3:1/u);
  } finally {
    project.cleanup();
  }
});

test("H2: a base config file names itself, never the routing file (S1)", () => {
  const project = fixture();
  try {
    const base = join(project.cwd, ".pi", "agentic-workflow.json");
    writeFileSync(base, TRUNCATED);
    const loaded = loadConfig({ agentDir: project.agentDir, cwd: project.cwd, projectTrusted: true });

    assert.equal(loaded.ok, false);
    assert.equal(loaded.problems[0].file, base);
    assert.equal(loaded.problems[0].scope, "project");
  } finally {
    project.cleanup();
  }
});

test("H3: a present-but-unreadable file names the file it could not read (S1)", () => {
  const paths = configFilePaths("/fixture/agent", "/fixture/repo");
  const loaded = loadConfig({
    agentDir: "/fixture/agent",
    cwd: "/fixture/repo",
    projectTrusted: true,
    readFile: (path) => {
      if (path === paths.project) throw Object.assign(new Error("EACCES: permission denied"), { code: "EACCES" });
      return null;
    },
  });

  assert.equal(loaded.ok, false, "unreadable is not absent");
  assert.equal(loaded.problems[0].file, paths.project);
  assert.match(loaded.problems[0].message, /EACCES/u);
});

test("H4: the health notice is silent on a clean tree and an error naming the file otherwise (S1)", async () => {
  const { configHealthNotice } = await import("../dist/config/health.js");

  assert.deepEqual(configHealthNotice({ ok: true, problems: [] }), { notice: null, message: "" });

  const project = fixture();
  try {
    writeFileSync(project.projectFile, TRUNCATED);
    const loaded = loadConfig({ agentDir: project.agentDir, cwd: project.cwd, projectTrusted: true });
    const notice = configHealthNotice(loaded);
    assert.equal(notice.notice, "error");
    assert.ok(notice.message.includes(project.projectFile), notice.message);
    assert.match(notice.message, /line 3:1/u);
    assert.match(notice.message, /runner config validate/u, "the repair route is named");
  } finally {
    project.cleanup();
  }
});

test("H5: a dispatch refusal names the file and still dispatches nothing (S1)", async () => {
  const project = fixture();
  try {
    writeFileSync(project.projectFile, TRUNCATED);
    const session = createSession({
      loadConfig: () => loadConfig({ agentDir: project.agentDir, cwd: project.cwd, projectTrusted: true }),
    });

    const outcome = await session.dispatch({ name: "unit-lane", skill: "unit-lane" }, "");
    assert.equal(outcome.status, "refused");
    assert.equal(outcome.reason, "invalid-config");
    assert.ok(outcome.message.includes(project.projectFile), outcome.message);
    assert.match(outcome.message, /line 3:1/u);
    assert.deepEqual(session.log.setModel, [], "no model was changed");
    assert.deepEqual(session.log.sendUserMessage, [], "no skill was expanded");
  } finally {
    project.cleanup();
  }
});

test("H6: the console's writer refuses bytes that do not parse and leaves the file alone (S3)", () => {
  const project = fixture();
  try {
    const file = join(project.cwd, ".pi", "pi-agentic-workflow.jsonc");
    writeConfigFile(file, '{ "onSettle": "restore" }\n');
    assert.throws(() => writeConfigFile(file, TRUNCATED), /does not parse|invalid/iu);
    assert.equal(readFileSync(file, "utf8"), '{ "onSettle": "restore" }\n', "the previous bytes survive a refused write");
  } finally {
    project.cleanup();
  }
});

test("H7: a clean tree still loads silently, and a schema-mismatched value still degrades (regression)", () => {
  const project = fixture();
  try {
    const loaded = loadConfig({ agentDir: project.agentDir, cwd: project.cwd, projectTrusted: true });
    assert.equal(loaded.ok, true);
    assert.deepEqual(loaded.problems, []);

    writeFileSync(project.projectFile, JSON.stringify({ onSettle: "keep", retiredKey: true }));
    const degraded = loadConfig({ agentDir: project.agentDir, cwd: project.cwd, projectTrusted: true });
    assert.equal(degraded.ok, true, "a key the schema no longer declares is dropped, never a problem (#740 S6)");
    assert.deepEqual(degraded.problems, []);
    assert.equal(degraded.config.onSettle, "keep");
  } finally {
    project.cleanup();
  }
});
