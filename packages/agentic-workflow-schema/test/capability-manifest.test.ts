// test-obligation: protects=packages/agentic-workflow-schema/src/capability-manifest.ts,packages/agentic-workflow-schema/capability-manifest.schema.json obligations=contract,failure-path
/**
 * capability-manifest.test.ts — the `capabilities@1` contract (unit 1109, S3).
 *
 * The corpus was observed RED before `src/capability-manifest.ts` existed:
 * the suite imports consts the package did not export. It pins:
 *
 *  - one versioned document: contract id + version + the closed capability-id
 *    set and host-requirement set, published as const arrays;
 *  - **core is closed** — an unknown key, an unknown capability id and an
 *    unknown requirement token are refused by the validator and the schema;
 *  - the JSON Schema projection the package ships compiles under strict Ajv
 *    and agrees with the validator on every vector.
 */

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

import Ajv from "ajv";

import {
  CAPABILITIES_CONTRACT_ID,
  CAPABILITIES_VERSION,
  CAPABILITY_IDS,
  HOST_REQUIREMENTS,
  isCapabilityId,
  isHostRequirement,
  validateCapabilityManifest,
} from "../dist/index.js";

const packageRoot = new URL("..", import.meta.url).pathname;
const schema = JSON.parse(readFileSync(`${packageRoot}capability-manifest.schema.json`, "utf8"));
const schemaValidates = new (Ajv as unknown as new (opts: { strict: boolean }) => { compile: (schema: unknown) => ((data: unknown) => boolean) & { errors?: unknown } })({ strict: true }).compile(schema);

const CANONICAL = {
  contract: CAPABILITIES_CONTRACT_ID,
  version: CAPABILITIES_VERSION,
  capabilities: [
    { id: "routing", requires: ["model-selection"], module: "routing/index.ts" },
    { id: "guards", requires: ["none"], module: "guards/index.ts" },
    { id: "host-adapter", requires: ["fs", "shell-tool", "ui-picker"], module: "extension/index.ts" },
  ],
};

const clone = (): any => JSON.parse(JSON.stringify(CANONICAL));

test("capabilities@1 publishes its contract id, version and closed vocabularies", () => {
  assert.equal(CAPABILITIES_CONTRACT_ID, "capabilities@1");
  assert.equal(CAPABILITIES_VERSION, 1);
  assert.deepEqual([...CAPABILITY_IDS], ["routing", "conductor", "guards", "config", "stateflow", "telemetry", "signals", "host-adapter"]);
  assert.deepEqual([...HOST_REQUIREMENTS], ["none", "fs", "subprocess", "git", "shell-tool", "model-selection", "ui-picker", "session-store", "external-signals"]);
  for (const id of CAPABILITY_IDS) assert.ok(isCapabilityId(id), `${id} resolves in CAPABILITY_IDS`);
  for (const token of HOST_REQUIREMENTS) assert.ok(isHostRequirement(token), `${token} resolves in HOST_REQUIREMENTS`);
  assert.equal(isCapabilityId("not-a-capability"), false);
  assert.equal(isHostRequirement("not-a-requirement"), false);
});

test("the canonical manifest validates and the schema agrees", () => {
  assert.deepEqual(validateCapabilityManifest(CANONICAL), { ok: true, issues: [] });
  assert.equal(schemaValidates(CANONICAL), true, "the JSON Schema accepts the canonical manifest");
});

test("the manifest is closed: unknown key, capability id, requirement token and empty rows are refused", () => {
  const vectors: Array<[string, () => unknown]> = [
    ["unknown top-level key", () => ({ ...clone(), metadata: { host: "pi" } })],
    ["wrong contract", () => ({ ...clone(), contract: "capabilities@0" })],
    ["wrong version", () => ({ ...clone(), version: 2 })],
    ["empty capability list", () => ({ ...clone(), capabilities: [] })],
    ["unknown capability id", () => { const d = clone(); d.capabilities[0].id = "telepathy"; return d; }],
    ["unknown requirement token", () => { const d = clone(); d.capabilities[0].requires = ["telepathy"]; return d; }],
    ["empty requires", () => { const d = clone(); d.capabilities[0].requires = []; return d; }],
    ["unknown row key", () => { const d = clone(); d.capabilities[0].host = "pi"; return d; }],
    ["missing module", () => { const d = clone(); delete d.capabilities[0].module; return d; }],
    ["not an object", () => ["capabilities@1"]],
  ];
  for (const [label, make] of vectors) {
    const document = make();
    assert.equal(validateCapabilityManifest(document).ok, false, `the validator refuses ${label}`);
    assert.equal(schemaValidates(document), false, `the schema refuses ${label}`);
  }
});

test("the schema names the contract id and the version, and the package ships the artifact", () => {
  assert.equal(schema.$id.includes("capability-manifest.schema.json"), true);
  assert.equal(schema.properties.contract.const, CAPABILITIES_CONTRACT_ID);
  assert.equal(schema.properties.version.const, CAPABILITIES_VERSION);
  const manifest = JSON.parse(readFileSync(`${packageRoot}package.json`, "utf8"));
  assert.equal(manifest.exports["./capability-manifest.schema.json"], "./capability-manifest.schema.json");
  assert.equal(manifest.files.includes("capability-manifest.schema.json"), true);
});
