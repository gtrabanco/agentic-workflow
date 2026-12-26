// auto-log-session-config.test.ts — the `logSession` switch (issue #427,
// absorbing #394): its boolean-like vocabulary, its strict publisher block and
// its resolution across the two config files.
//
// The switch now lives in the base `agentic-workflow.json` (feature config,
// cross-tool), while the pi file keeps routing. This suite pins the loader's
// half: the base file is read and normalized into the effective shape.

import { test } from "node:test";
import assert from "node:assert/strict";

import { DEFAULT_CONFIG } from "@gtrabanco/pi-core/config/defaults";
import { configFilePaths, loadConfig } from "@gtrabanco/pi-core/config/load";

const agentDir = "/fixture/agent";
const cwd = "/fixture/repo";
const paths = configFilePaths(agentDir, cwd);
const readFrom = (map: Record<string, string>) => (path: string): string | null => (path in map ? map[path] : null);
const load = (map: Record<string, string>) => loadConfig({ agentDir, cwd, projectTrusted: true, readFile: readFrom(map) });

test("ACFG-01 the shipped default is disabled and declares no publisher", () => {
  assert.deepEqual(DEFAULT_CONFIG.logSession, { enabled: false, publisher: null });
});

test("ACFG-02 an absent block is off; the boolean-like values switch it", () => {
  assert.deepEqual(load({}).config.logSession, { enabled: false, publisher: null });
  for (const value of [true, 1, "on"]) {
    assert.deepEqual(load({ [paths.globalBase]: JSON.stringify({ logSession: value }) }).config.logSession, { enabled: true, publisher: null });
  }
  for (const value of [false, 0, "off"]) {
    assert.deepEqual(load({ [paths.globalBase]: JSON.stringify({ logSession: value }) }).config.logSession, { enabled: false, publisher: null });
  }
});

test("ACFG-03 the project base file wins over the global base file, field by field", () => {
  const result = load({
    [paths.globalBase]: JSON.stringify({ logSession: { enabled: true, publisher: { command: ["global-publisher"] } } }),
    [paths.projectBase]: JSON.stringify({ logSession: { enabled: false } }),
  });
  assert.equal(result.ok, true, JSON.stringify(result.problems));
  // The switch is the project's; the publisher the project never mentions is
  // still the global one.
  assert.deepEqual(result.config.logSession, {
    enabled: false,
    publisher: { command: ["global-publisher"], timeoutMs: 5000 },
  });
});

// Issue #740 S6 supersedes the fail-closed half of this suite: a file whose
// parse succeeds but whose value no longer validates is degraded — the bad key
// is dropped and the shipped default fills in — while a file that does not parse
// still refuses (pinned by `config-jsonc.test.mjs` J6).

test("ACFG-04 the vocabulary is closed: the old mode string is dropped and the default fills in (#740 S6)", () => {
  const degraded = load({ [paths.globalBase]: JSON.stringify({ logSession: "mechanical" }) });
  assert.equal(degraded.ok, true, JSON.stringify(degraded.problems));
  assert.deepEqual(degraded.problems, []);
  assert.deepEqual(degraded.config.logSession, { enabled: false, publisher: null });
});

test("ACFG-05 the block is strict: unknown keys and bad values are dropped, never coerced (#740 S6)", () => {
  for (const value of [{ publisher: { nope: 1 } }, { enabled: "yes" }, []]) {
    const result = load({ [paths.globalBase]: JSON.stringify({ logSession: value }) });
    assert.equal(result.ok, true, `${JSON.stringify(value)} is dropped, not a refusal`);
    assert.deepEqual(result.problems, []);
    assert.deepEqual(result.config.logSession, { enabled: false, publisher: null }, `${JSON.stringify(value)} never reaches the effective config`);
  }
  const empty = load({ [paths.globalBase]: JSON.stringify({ logSession: {} }) });
  assert.equal(empty.ok, true, JSON.stringify(empty.problems));
  assert.deepEqual(empty.config.logSession, { enabled: false, publisher: null });
});

test("ACFG-06 the declared publisher's argv and timeout are validated", () => {
  const good = { logSession: { enabled: true, publisher: { command: ["curl", "-sS", "@-", "https://example.test/hook"], timeoutMs: 2500 } } };
  const parsed = load({ [paths.globalBase]: JSON.stringify(good) });
  assert.equal(parsed.ok, true, JSON.stringify(parsed.problems));
  assert.deepEqual(parsed.config.logSession.publisher, { command: ["curl", "-sS", "@-", "https://example.test/hook"], timeoutMs: 2500 });

  const bad = [
    { command: [] },
    { command: [""] },
    { command: "curl https://example.test" },
    { command: ["curl", 42] },
    { command: ["curl"], timeoutMs: 0 },
    { command: ["curl"], timeoutMs: 60_001 },
    { command: ["curl"], timeoutMs: 1.5 },
    { timeoutMs: 1000 },
  ];
  for (const publisher of bad) {
    const result = load({ [paths.globalBase]: JSON.stringify({ logSession: { publisher } }) });
    assert.equal(result.ok, true, `${JSON.stringify(publisher)} is dropped, not a refusal (#740 S6)`);
    assert.deepEqual(result.problems, []);
    assert.notDeepEqual(result.config.logSession.publisher, publisher, "the invalid publisher never reaches the effective config");
  }
});

test("ACFG-07 a publisher declared while the log is off is kept, not an error", () => {
  const result = load({
    [paths.globalBase]: JSON.stringify({ logSession: { publisher: { command: ["sink"] } } }),
    [paths.projectBase]: JSON.stringify({ logSession: { enabled: false } }),
  });
  assert.equal(result.ok, true, JSON.stringify(result.problems));
  assert.deepEqual(result.config.logSession, { enabled: false, publisher: { command: ["sink"], timeoutMs: 5000 } });
});
