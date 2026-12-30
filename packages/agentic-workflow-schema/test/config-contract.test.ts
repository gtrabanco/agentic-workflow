// config-contract.test.ts — the unified config machine contract (issue #427).
//
// The contract owns four things and nothing else:
//   - the base feature section registry (keys, categories, defaults, schemas);
//   - strict validation of one section value (no coercion, unknown keys refused);
//   - fill-in resolution (defaults fill only UNDEFINED keys; project over global);
//   - the extension descriptor contract a package ships to publish its own section.

import assert from "node:assert/strict";
import test from "node:test";

import {
  BASE_CONFIG_SECTIONS,
  BASE_CONFIG_STEM,
  CONFIG_EXTENSION_CONTRACT,
  CONFIG_FILE_EXTENSIONS,
  DEFAULT_CONFIG_EXTENSION,
  GUARD_MODES,
  GUARD_NAMES,
  RELAY_SEAMS,
  RELAY_SEAM_DEFAULT,
  RELAY_TRANSPORTS,
  RELAY_TRANSPORT_DEFAULT,
  composeConfigSchema,
  configFileCandidates,
  fillDefaults,
  normalizeGuard,
  normalizeLogSession,
  normalizeRelaySeam,
  normalizeRelayTransport,
  resolveConfigDocuments,
  resolveConfigFileName,
  sanitizeSectionValue,
  validateConfigExtension,
  validateJsonSchema,
  validateSectionValue,
} from "../dist/index.js";

const section = (key: string): any => BASE_CONFIG_SECTIONS.find((entry) => entry.key === key);

test("the base registry carries the feature sections the issue names", () => {
  const keys = BASE_CONFIG_SECTIONS.map((entry) => entry.key);
  assert.deepEqual(keys, [
    "logSession",
    "memory",
    "telemetry",
    "guard",
    "gitIdentity",
    "advance",
    "pathProtection",
    "contentGuard",
    "docRetention",
    "batchScheduler",
    "extensions",
    "decisions",
    "relay",
    "secretsScan",
  ]);
  for (const entry of BASE_CONFIG_SECTIONS) {
    assert.equal(entry.category, "feature");
    assert.equal(entry.file, BASE_CONFIG_STEM, "the canonical identity is the stem (#740 S4)");
    assert.ok(entry.description.length > 0);
    assert.equal(typeof entry.schema, "object");
  }
});

test("logSession accepts the boolean-like values and the publisher object", () => {
  for (const value of [false, true, 0, 1, "off", "on"]) {
    assert.deepEqual(validateSectionValue(section("logSession"), value), []);
  }
  assert.deepEqual(
    validateSectionValue(section("logSession"), { publisher: { command: ["curl", "-sS", "https://example.test"], timeoutMs: 5000 } }),
    [],
  );
  assert.deepEqual(validateSectionValue(section("logSession"), { enabled: true, publisher: { command: ["tee"] } }), []);
  assert.equal(validateSectionValue(section("logSession"), "mechanical").length, 1);
  assert.equal(validateSectionValue(section("logSession"), { publisher: { command: [] } }).length, 1);
  assert.equal(validateSectionValue(section("logSession"), { publisher: { nope: true } }).length, 1);
});

test("logSession normalizes to the effective pair", () => {
  assert.deepEqual(normalizeLogSession(true), { enabled: true, publisher: null });
  assert.deepEqual(normalizeLogSession("off"), { enabled: false, publisher: null });
  assert.deepEqual(normalizeLogSession({ publisher: { command: ["sink"] } }), {
    enabled: false,
    publisher: { command: ["sink"], timeoutMs: 5000 },
  });
  assert.deepEqual(normalizeLogSession({ enabled: true, publisher: { command: ["sink"], timeoutMs: 10 } }), {
    enabled: true,
    publisher: { command: ["sink"], timeoutMs: 10 },
  });
});

test("unknown keys are refused and named by path", () => {
  const issues = validateSectionValue(section("memory"), { engram: true, other: 1 });
  assert.equal(issues.length, 1);
  assert.equal(issues[0].path, "memory.other");
  assert.match(issues[0].message, /unknown/i);
});

test("no coercion: a string where a boolean belongs is refused", () => {
  const issues = validateSectionValue(section("telemetry"), { enabled: "yes" });
  assert.equal(issues.length, 1);
  assert.equal(issues[0].path, "telemetry.enabled");
});

test("the telemetry section publishes the analytics keys with their shipped defaults", () => {
  assert.deepEqual(section("telemetry").defaults, {
    enabled: true,
    jsonFile: ".pi/.telemetry/sessions.jsonl",
    disabledStats: [],
    writer: null,
    autoReconstruct: true,
  });
});

test("telemetry.disabledStats is a closed vocabulary: a published stat is accepted, an unknown name and a spine key are refused", () => {
  assert.deepEqual(validateSectionValue(section("telemetry"), { disabledStats: ["tokens", "tools"] }), []);
  const unknown = validateSectionValue(section("telemetry"), { disabledStats: ["cost_usd"] });
  assert.equal(unknown.length, 1);
  assert.equal(unknown[0].path, "telemetry.disabledStats[0]");
  const spine = validateSectionValue(section("telemetry"), { disabledStats: ["source"] });
  assert.equal(spine.length, 1, "the row identity is not a stat: disabling it would collapse two sessions into one row");
  assert.equal(spine[0].path, "telemetry.disabledStats[0]");
  const wrongShape = validateSectionValue(section("telemetry"), { disabledStats: [true] });
  assert.equal(wrongShape.length, 1, "a boolean flag where a stat name belongs is refused, never coerced");
});

test("telemetry.writer is null or an explicit command: a bare string, an empty command and a stray key are refused", () => {
  assert.deepEqual(validateSectionValue(section("telemetry"), { writer: null }), []);
  assert.deepEqual(validateSectionValue(section("telemetry"), { writer: { command: "my-exporter", args: ["--stdin"] } }), []);
  assert.deepEqual(validateSectionValue(section("telemetry"), { writer: { command: "my-exporter" } }), [], "args are optional");
  assert.equal(validateSectionValue(section("telemetry"), { writer: "my-exporter" }).length, 1, "a shell string is not a writer declaration");
  assert.equal(validateSectionValue(section("telemetry"), { writer: { command: "" } }).length, 1, "an empty command names nothing");
  assert.equal(validateSectionValue(section("telemetry"), { writer: { command: "x", shell: true } }).length, 1,
    "the writer is spawned without a shell, so a shell key is unknown, never ignored");
});

test("S1: the disposition vocabulary is exactly allow, deny and ask", () => {
  assert.deepEqual([...GUARD_MODES], ["allow", "deny", "ask"]);
  assert.deepEqual([...GUARD_NAMES], ["gitIdentity", "toolChoice", "receipt", "planLedger"]);
});

test("S4/S8: both published guard descriptions name every configurable guard", () => {
  // The section description renders in `config init`, the schema description in
  // `config list` and the materialized comments: an enumeration that trails
  // `GUARD_NAMES` ships a stale fact (correction batch, EXTERNAL VERIFY F1).
  const guard = section("guard");
  for (const name of GUARD_NAMES) {
    assert.ok(guard.description.includes(name), `the section description must name ${name}: ${guard.description}`);
    assert.ok(guard.schema.description.includes(name), `the schema description must name ${name}`);
  }
});

test("S3: guard validates the global default and one override per guard", () => {
  assert.deepEqual(validateSectionValue(section("guard"), { default: "ask" }), []);
  assert.deepEqual(
    validateSectionValue(section("guard"), {
      default: "ask",
      gitIdentity: { mode: "deny" },
      toolChoice: { mode: "allow" },
      receipt: { mode: "ask" },
      planLedger: { mode: "deny" },
    }),
    [],
  );
  // A foreign disposition, a foreign guard name and a foreign option are refused.
  assert.equal(validateSectionValue(section("guard"), { default: "block" }).length, 1);
  assert.equal(validateSectionValue(section("guard"), { pathProtection: { mode: "allow" } }).length, 1);
  assert.equal(validateSectionValue(section("guard"), { gitIdentity: { allow: true } }).length, 1);
});

test("S1: the retired block spelling is refused with the enum report", () => {
  const issues = validateSectionValue(section("guard"), { gitIdentity: { mode: "block" } });
  assert.equal(issues.length, 1);
  assert.equal(issues[0].path, "guard.gitIdentity.mode");
  assert.match(issues[0].message, /\"allow\", \"deny\", \"ask\"/);
});

test("S3: every guard falls back to the shipped ask default", () => {
  assert.deepEqual(normalizeGuard(undefined), {
    default: "ask",
    gitIdentity: "ask",
    toolChoice: "ask",
    receipt: "ask",
    planLedger: "ask",
  });
  assert.deepEqual(normalizeGuard({ default: "allow" }), {
    default: "allow",
    gitIdentity: "allow",
    toolChoice: "allow",
    receipt: "allow",
    planLedger: "allow",
  });
  // A per-guard entry is the override; the default still governs the others.
  assert.deepEqual(normalizeGuard({ default: "ask", gitIdentity: { mode: "deny" }, toolChoice: { mode: "allow" } }), {
    default: "ask",
    gitIdentity: "deny",
    toolChoice: "allow",
    receipt: "ask",
    planLedger: "ask",
  });
  // A value the schema refuses is never honoured: the fallback stands.
  assert.equal(normalizeGuard({ default: "nope", receipt: { mode: "block" } }).default, "ask");
  assert.equal(normalizeGuard({ receipt: { mode: "block" } }).receipt, "ask");
});

test("S2/D2: the retired guards section and the agentGuard mode are refused", () => {
  assert.equal(BASE_CONFIG_SECTIONS.some((entry) => entry.key === "guards"), false);
  const issues = validateSectionValue(section("gitIdentity"), { agentGuard: { mode: "deny" } });
  assert.equal(issues.length, 1);
  assert.equal(issues[0].path, "gitIdentity.agentGuard.mode");
  assert.match(issues[0].message, /unknown key/);
  // The allow-list keeps its home.
  assert.deepEqual(validateSectionValue(section("gitIdentity"), { agentGuard: { allow: ["user.name"] } }), []);
});

test("S4: extension section keys accept camelCase and kebab-case, nothing else", () => {
  const descriptor = (key: string): Record<string, any> => ({
    contract: CONFIG_EXTENSION_CONTRACT,
    key,
    file: "pkg",
    description: "a package section",
    schema: { type: "object" },
    defaults: {},
  });
  assert.deepEqual(validateConfigExtension(descriptor("myFeature")), []);
  assert.deepEqual(validateConfigExtension(descriptor("my-feature")), []);
  assert.equal(validateConfigExtension(descriptor("my_feature")).length, 1);
  assert.equal(validateConfigExtension(descriptor("MyFeature")).length, 1);
  assert.equal(validateConfigExtension(descriptor("logSession")).length, 1, "a base key is still redefined-proof");
});

test("advance validates its knobs and paths", () => {
  assert.deepEqual(
    validateSectionValue(section("advance"), {
      iterationsCap: 12,
      sensitivePaths: ["secrets/**"],
      securityPaths: ["auth/**"],
      runLogPath: ".agentic-workflow/advance-run.log",
    }),
    [],
  );
  assert.equal(validateSectionValue(section("advance"), { iterationsCap: 0 }).length, 1);
  assert.equal(validateSectionValue(section("advance"), { runLogPath: 7 }).length, 1);
});

test("pathProtection validates only the tighten-only override shape", () => {
  assert.deepEqual(
    validateSectionValue(section("pathProtection"), {
      protectedGlobs: ["**/*.secret"],
      requirements: { "post-freeze": { modify: "approval" } },
    }),
    [],
  );
  assert.equal(validateSectionValue(section("pathProtection"), { requirements: { "post-freeze": { modify: "weak" } } }).length, 1);
  assert.equal(validateSectionValue(section("pathProtection"), { protectedGlobs: [7] }).length, 1);
});

test("fillDefaults fills only undefined keys", () => {
  assert.deepEqual(fillDefaults({ enabled: false }, { enabled: true, publisher: null }), {
    enabled: false,
    publisher: null,
  });
  // A defined object key is not deep-merged with the default object.
  assert.deepEqual(fillDefaults({ cost: { maxTokens: 1 } }, { merge: false, cost: { maxTokens: 500000, window: 3 } }), {
    merge: false,
    cost: { maxTokens: 1 },
  });
});

test("resolution is feature-by-feature, project over global, defaults for absent keys", () => {
  const resolved = resolveConfigDocuments({
    sections: BASE_CONFIG_SECTIONS,
    global: {
      "agentic-workflow": {
        logSession: { publisher: { command: ["global-sink"] } },
        memory: { engram: true },
      },
    },
    project: {
      "agentic-workflow": {
        logSession: { enabled: true },
        telemetry: { enabled: true },
      },
    },
  });
  assert.equal(resolved.ok, true);
  assert.deepEqual(resolved.config.logSession, {
    enabled: true,
    publisher: { command: ["global-sink"], timeoutMs: 5000 },
  });
  assert.deepEqual(resolved.config.memory, { engram: true });
  assert.deepEqual(resolved.config.telemetry, {
    enabled: true,
    jsonFile: ".pi/.telemetry/sessions.jsonl",
    disabledStats: [],
    writer: null,
    autoReconstruct: true,
  });
  assert.deepEqual(resolved.config.guard, { default: "ask" });
});

test("an invalid section is reported and the effective value is not invented", () => {
  const resolved = resolveConfigDocuments({
    sections: BASE_CONFIG_SECTIONS,
    global: {},
    project: { "agentic-workflow": { memory: { engram: "yes" } } },
  });
  assert.equal(resolved.ok, false);
  assert.equal(resolved.issues.length, 1);
  assert.equal(resolved.issues[0].path, "memory.engram");
  assert.deepEqual(resolved.config.memory, { engram: false });
});

test("S2/S4: a stem resolves across the three extensions with silent json → jsonc → json5 precedence", () => {
  assert.equal(BASE_CONFIG_STEM, "agentic-workflow");
  assert.deepEqual([...CONFIG_FILE_EXTENSIONS], [".json", ".jsonc", ".json5"]);
  assert.equal(DEFAULT_CONFIG_EXTENSION, ".json5");
  assert.deepEqual(configFileCandidates("agentic-workflow"), [
    "agentic-workflow.json",
    "agentic-workflow.jsonc",
    "agentic-workflow.json5",
  ]);

  const resolve = (present: string[]): string => resolveConfigFileName("agentic-workflow", (name) => present.includes(name));
  assert.equal(resolve(["agentic-workflow.json5", "agentic-workflow.json", "agentic-workflow.jsonc"]), "agentic-workflow.json");
  assert.equal(resolve(["agentic-workflow.json5", "agentic-workflow.jsonc"]), "agentic-workflow.jsonc");
  assert.equal(resolve(["agentic-workflow.json5"]), "agentic-workflow.json5");
  assert.equal(resolve([]), "agentic-workflow.json5", "no candidate means the create name");
});

test("S5: a non-finite number is refused instead of serialized to null", () => {
  const schema = { type: "object", additionalProperties: false, properties: { count: { type: "number" } } };
  for (const value of [Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY]) {
    const issues = validateJsonSchema(schema, { count: value }, "demo");
    assert.equal(issues.length, 1, `${value} must be refused`);
    assert.equal(issues[0].path, "demo.count");
    assert.match(issues[0].message, /finite/u);
  }
  assert.deepEqual(validateJsonSchema(schema, { count: 3 }, "demo"), []);
  // The writer's silent `null` is exactly what the refusal prevents.
  assert.equal(JSON.stringify({ count: Number.NaN }), '{"count":null}');
});

test("S7: sanitize drops a declared key whose value no longer validates", () => {
  const sanitized = sanitizeSectionValue(section("memory"), { engram: "yes", ghost: 1 });
  assert.deepEqual(sanitized.value, {}, "both the invalid value and the unknown key are dropped");
  assert.deepEqual(sanitized.removed.sort(), ["memory.engram", "memory.ghost"]);

  const partial = sanitizeSectionValue(section("advance"), { iterationsCap: 12, sensitivePaths: "nope" });
  assert.deepEqual(partial.value, { iterationsCap: 12 }, "a valid sibling survives an invalid one");
  assert.deepEqual(partial.removed, ["advance.sensitivePaths"]);
  assert.deepEqual(validateSectionValue(section("advance"), partial.value), [], "the sanitized value validates");

  const arrayItem = sanitizeSectionValue(section("batchScheduler"), { surfaces: ["src", 7, "apps/web"] });
  assert.deepEqual(arrayItem.value, { surfaces: ["src", "apps/web"] }, "an invalid array item is dropped");
  assert.deepEqual(arrayItem.removed, ["batchScheduler.surfaces[1]"]);
});

test("sanitize removes unknown keys and reports their paths", () => {
  const sanitized = sanitizeSectionValue(section("memory"), { engram: true, ghost: 1 });
  assert.deepEqual(sanitized.value, { engram: true });
  assert.deepEqual(sanitized.removed, ["memory.ghost"]);
});

test("composeConfigSchema produces one object schema naming every section", () => {
  const schema = composeConfigSchema(BASE_CONFIG_SECTIONS) as unknown as Record<string, any>;
  assert.equal(schema.type, "object");
  assert.equal(schema.additionalProperties, false);
  assert.deepEqual(Object.keys(schema.properties).sort(), BASE_CONFIG_SECTIONS.map((entry) => entry.key).sort());
});

test("an extension descriptor is validated before it can extend the schema", () => {
  assert.deepEqual(validateConfigExtension({ contract: CONFIG_EXTENSION_CONTRACT, key: "pi", file: "pi-agentic-workflow", description: "pi", schema: { type: "object" }, defaults: {} }), []);
  assert.equal(validateConfigExtension({ contract: "nope", key: "pi", file: "x", description: "pi", schema: { type: "object" }, defaults: {} }).length, 1);
  assert.equal(validateConfigExtension({ contract: CONFIG_EXTENSION_CONTRACT, key: "memory", file: "x", description: "pi", schema: { type: "object" }, defaults: {} }).length, 1);
  assert.equal(validateConfigExtension({ contract: CONFIG_EXTENSION_CONTRACT, key: "pi", file: "x", description: "pi", schema: { type: "object" }, defaults: {} }).length, 0);
  for (const name of ["pi-agentic-workflow.json", "pi-agentic-workflow.jsonc", "pi-agentic-workflow.json5"]) {
    const issues = validateConfigExtension({ contract: CONFIG_EXTENSION_CONTRACT, key: "pi", file: name, description: "pi", schema: { type: "object" }, defaults: {} });
    assert.equal(issues.length, 1, `${name} names a file, not the stem`);
    assert.match(issues[0].message, /stem/u);
  }
});

test("a section key may only be claimed once", () => {
  const resolved = resolveConfigDocuments({
    sections: BASE_CONFIG_SECTIONS,
    global: {},
    project: {},
    extensions: [
      { contract: CONFIG_EXTENSION_CONTRACT, key: "pi", file: "pi-agentic-workflow", description: "pi", schema: { type: "object" }, defaults: {} },
      { contract: CONFIG_EXTENSION_CONTRACT, key: "pi", file: "other", description: "pi again", schema: { type: "object" }, defaults: {} },
    ],
  });
  assert.equal(resolved.ok, false);
  assert.match(resolved.issues[0].message, /duplicate/i);
});

// ---------------------------------------------------------------------------
// Issue #546 — the identity section's scope and signing vocabulary
// ---------------------------------------------------------------------------

test("gitIdentity.enforce accepts every scope value and refuses a made-up one", () => {
  const identity = section("gitIdentity");
  for (const value of ["off", "commit", "push", "push-upstream", "commit-and-push", "commit-and-push-upstream"]) {
    assert.deepEqual(validateSectionValue(identity, { enforce: value }), [], value);
  }
  assert.equal(validateSectionValue(identity, { enforce: "push-anywhere" }).length, 1);
});

test("gitIdentity.approved takes the signing policy and the per-machine key list", () => {
  const identity = section("gitIdentity");
  assert.deepEqual(validateSectionValue(identity, { approved: { signing: "off" } }), []);
  assert.deepEqual(validateSectionValue(identity, { approved: { signing: "allowed" } }), []);
  assert.deepEqual(validateSectionValue(identity, { approved: { signing: "required" } }), []);
  assert.deepEqual(
    validateSectionValue(identity, { approved: { signingKeys: ["AAAA", "/home/u/.ssh/id_ed25519"] } }),
    [],
  );
  assert.equal(validateSectionValue(identity, { approved: { signing: "opt-in" } }).length, 1, "an unknown policy is refused");
  assert.equal(validateSectionValue(identity, { approved: { signingKeys: [] } }).length, 1, "an empty key list declares nothing");
  assert.equal(validateSectionValue(identity, { approved: { signingKey: "" } }).length, 1, "an empty key is a typo, not a policy");
});

/**
 * The lane vocabulary (issue #716). The declaration is a project's own data, so
 * the contract is what the validator accepts: a project-relative directory per
 * entry, and a refusal — never a silent coercion — for anything else.
 */
test("the batchScheduler section declares the project's lane trees, and refuses a wildcard or an absolute path", () => {
  const entry = section("batchScheduler");
  assert.ok(entry, "batchScheduler is a base section");
  assert.deepEqual(entry.defaults, { surfaces: [] }, "undeclared is the shipped posture");
  assert.deepEqual(validateSectionValue(entry, entry.defaults), []);
  assert.deepEqual(validateSectionValue(entry, { surfaces: ["src/pages", "src/shared", "apps/web", "migrations"] }), []);

  const wildcard = validateSectionValue(entry, { surfaces: ["src/*"] });
  assert.equal(wildcard.length, 1, "a wildcard names no lane");
  assert.equal(wildcard[0].path, "batchScheduler.surfaces[0]");
  assert.match(wildcard[0].message, /must match/u);

  assert.equal(validateSectionValue(entry, { surfaces: ["/abs/path"] }).length, 1, "a project-relative directory only");
  assert.equal(validateSectionValue(entry, { surfaces: ["src/<name>"] }).length, 1, "a metavariable is a template, not a lane");
  const empty = validateSectionValue(entry, { surfaces: [""] });
  assert.ok(empty.length >= 1, "an empty entry is refused, never read as undeclared");
  assert.equal(empty[0].path, "batchScheduler.surfaces[0]");
  assert.ok(validateSectionValue(entry, { surfacess: ["src"] }).length > 0, "an unknown key is refused by name");

  const composed = composeConfigSchema(BASE_CONFIG_SECTIONS) as unknown as Record<string, any>;
  assert.deepEqual(composed.properties.batchScheduler, entry.schema);
});

/**
 * Issue #963 S6 — the seam widened to four values, with the decided answer as
 * the shipped default. `ask` and `inline` keep their #722 contract exactly: the
 * question stays open for both, and neither bypasses pi-web's dispatch consent.
 * The #722 vocabulary's own shape is owned by the same constant — this row pins
 * the widening by owner decision D5, never a weakened assertion.
 */
test("the relay seam widens to four values with relays as the shipped default", () => {
  const entry = section("relay");
  assert.ok(entry, "relay is a base section");
  assert.deepEqual(RELAY_SEAMS, ["ask", "inline", "relays", "never"], "the closed vocabulary is published once");
  assert.equal(RELAY_SEAM_DEFAULT, "relays", "a decided value is what an absent key resolves to");
  assert.match(entry.description, /consent/i, "the section states it never bypasses the host's consent");

  assert.deepEqual(entry.defaults, { seam: "relays", transport: "auto", leaseTtl: 900 }, "an unconfigured project resolves the decided seam, auto transport and the 900 s lease TTL");
  assert.deepEqual(validateSectionValue(entry, entry.defaults), []);
  for (const seam of RELAY_SEAMS) {
    assert.deepEqual(validateSectionValue(entry, { seam }), [], `${seam} is a member of the vocabulary`);
  }

  const unknownValue = validateSectionValue(entry, { seam: "always-relay" });
  assert.equal(unknownValue.length, 1, "a made-up seam value is refused by the schema");
  assert.equal(unknownValue[0].path, "relay.seam");
  assert.ok(validateSectionValue(entry, { seamm: "ask" }).length > 0, "an unknown key is refused by name");

  // S11 — the #722-era readings stay byte-identical: ask/inline keep their meaning.
  assert.equal(normalizeRelaySeam("ask"), "ask", "ask keeps today's meaning");
  assert.equal(normalizeRelaySeam("inline"), "inline", "inline keeps today's meaning");
  assert.equal(normalizeRelaySeam("relays"), "relays", "the decided answer is executable by code");
  assert.equal(normalizeRelaySeam("never"), "never", "the decided inline answer is executable by code");
  assert.equal(normalizeRelaySeam(undefined), "relays", "an absent key reads the shipped default");
  assert.equal(normalizeRelaySeam("auto"), "relays", "a refused value never selects a decided answer");

  const composed = composeConfigSchema(BASE_CONFIG_SECTIONS) as unknown as Record<string, any>;
  assert.deepEqual(composed.properties.relay, entry.schema);
});

/**
 * Issue #963 S4/S5/S9 — the transport vocabulary is closed to the shipped
 * natives (an extension transport is reached through `auto`'s discovery, never
 * an enum member) and the `relay.transport` section carries its own default.
 */
test("the relay transport vocabulary is closed to the shipped natives and defaults to auto", () => {
  const entry = section("relay");
  assert.ok(entry, "relay is a base section");
  assert.deepEqual(RELAY_TRANSPORTS, ["auto", "subagent", "pi-web"], "the closed vocabulary is the shipped natives only");
  assert.equal(RELAY_TRANSPORT_DEFAULT, "auto", "auto is the default resolution");
  assert.ok(entry.schema.properties.transport, "the relay section declares transport");
  assert.deepEqual(entry.schema.properties.transport.enum, [...RELAY_TRANSPORTS], "the schema enum is the published vocabulary");

  for (const transport of RELAY_TRANSPORTS) {
    assert.deepEqual(validateSectionValue(entry, { transport }), [], `${transport} is a member`);
  }

  const extensionTransport = validateSectionValue(entry, { transport: "orca" });
  assert.equal(extensionTransport.length, 1, "an extension transport is not a config value");
  assert.equal(extensionTransport[0].path, "relay.transport");

  assert.equal(normalizeRelayTransport("pi-web"), "pi-web");
  assert.equal(normalizeRelayTransport("subagent"), "subagent");
  assert.equal(normalizeRelayTransport("auto"), "auto");
  assert.equal(normalizeRelayTransport(undefined), "auto", "an absent transport resolves auto");
  assert.equal(normalizeRelayTransport("orca"), "auto", "a refused value never selects a concrete transport");

  const composed = composeConfigSchema(BASE_CONFIG_SECTIONS) as unknown as Record<string, any>;
  assert.deepEqual(composed.properties.relay, entry.schema);
});

/**
 * Issue #963 S11 — a #722-era config file changes nothing: `relay.seam: inline`
 * (or an absent key) resolves exactly as it did before the widening, and the
 * schema file the loader validates against accepts it without complaint.
 */
test("the #722-era relay config resolves byte-identically after the widening", () => {
  const entry = section("relay");
  assert.ok(entry, "relay is a base section");

  const legacyInline = { seam: "inline" };
  assert.deepEqual(validateSectionValue(entry, legacyInline), [], "a #722-era inline file is still valid");
  assert.equal(normalizeRelaySeam(legacyInline.seam), "inline", "a #722-era inline file still reads inline");
  assert.deepEqual(fillDefaults(legacyInline, entry.defaults), { seam: "inline", transport: "auto", leaseTtl: 900 });

  const legacyAbsent = {};
  assert.deepEqual(fillDefaults(legacyAbsent, entry.defaults), { seam: "relays", transport: "auto", leaseTtl: 900 });

  const composed = composeConfigSchema(BASE_CONFIG_SECTIONS) as unknown as Record<string, any>;
  assert.deepEqual(composed.properties.relay, entry.schema);
});

test("#937: secretsScan is the extension point the scanner's closed rule table owns", () => {
  const entry = section("secretsScan");
  assert.ok(entry, "secretsScan is a base section");
  assert.deepEqual(entry.defaults, { extraRules: [], canaries: [] }, "an unconfigured project adds no shape and no canary");

  assert.deepEqual(validateSectionValue(entry, entry.defaults), []);

  const rule = { name: "acme-service-token", pattern: "\\bacme_[A-Za-z0-9]{32}\\b", description: "Acme's service token" };
  assert.deepEqual(validateSectionValue(entry, { extraRules: [rule] }), []);

  // The name is a slug the finding report can print. The closed rule table is
  // the scanner's owner, so this section refuses a malformed name and leaves
  // the shadowing case to the scanner, which owns RULES (IR11).
  assert.ok(validateSectionValue(entry, { extraRules: [{ ...rule, name: "Not A Slug" }] }).length > 0);
  assert.ok(validateSectionValue(entry, { extraRules: [{ ...rule, name: "" }] }).length > 0);

  // A pattern that is not a valid regular expression is refused at the config
  // boundary, never discovered at scan time.
  const brokenPattern = validateSectionValue(entry, { extraRules: [{ ...rule, pattern: "(" }] });
  assert.equal(brokenPattern.length, 1, "an uncompilable pattern is refused by name");
  assert.match(brokenPattern[0].path, /extraRules\[0\]\.pattern/u);

  assert.ok(validateSectionValue(entry, { extraRules: [{ ...rule, description: "" }] }).length > 0);
  assert.ok(validateSectionValue(entry, { extraRules: [{ ...rule, unexpected: true }] }).length > 0);
  assert.ok(validateSectionValue(entry, { extra: [] }).length > 0, "an unknown key is refused by name");

  const composed = composeConfigSchema(BASE_CONFIG_SECTIONS) as unknown as Record<string, any>;
  assert.deepEqual(composed.properties.secretsScan, entry.schema);
});

test("#969: secretsScan.canaries is a prefix-only list with declared refusals", () => {
  const entry = section("secretsScan");
  assert.ok(entry, "secretsScan is a base section");
  assert.deepEqual(entry.defaults, { extraRules: [], canaries: [] }, "canary matching is off by default");

  assert.deepEqual(validateSectionValue(entry, { canaries: ["FAKE_GITHUB_TOKEN_"] }), []);
  assert.deepEqual(validateSectionValue(entry, entry.defaults), []);

  // Broken list shapes are refused by path, never silently skipped (AC2).
  const notArray = validateSectionValue(entry, { canaries: "FAKE_GITHUB_TOKEN_" });
  assert.ok(notArray.length > 0 && notArray.some((issue) => issue.path === "secretsScan.canaries"));
  for (const bad of [[""], [42], ["FAKE GITHUB_"], ["a".repeat(65)]]) {
    const issues = validateSectionValue(entry, { canaries: bad });
    assert.ok(issues.length > 0 && issues.some((issue) => /^secretsScan\.canaries\[0\]$/u.test(issue.path)), `refused by entry path: ${JSON.stringify(bad)}`);
  }

  // The prefix-only rule (AC3): an entry that looks like a full high-entropy
  // token is refused at the config boundary, never accepted as a value.
  const tokenShape = ["ghp_", "A1b2C3d4E5f6G7h8I9j0K1l2M3n4O5p6Q7r8"].join("");
  for (const value of [tokenShape, "FAKE_GITHUB_TOKEN_run-42"]) {
    const issues = validateSectionValue(entry, { canaries: [value] });
    assert.equal(issues.length, 1, `a token-shaped canary declaration is refused: ${value}`);
    assert.match(issues[0].path, /canaries\[0\]/u, "the refusal names the entry");
    assert.match(issues[0].message, /token|prefix/iu, "the refusal says only a prefix may be declared");
  }
});

// ---------------------------------------------------------------------------
// Issue #444 — the `decisions` config section (unit 444-decision-substrate P2)
// ---------------------------------------------------------------------------

/** The pilot template every decisions case writes: one bounded `choice`. */
const decisionProvider = { base_url: "https://provider.test/v1/systemone", model: "test-decision-1", auth_env_var: "DECISION_API_KEY" };

test("#444: decisions is a base section whose default declares no provider and no consumer switch", () => {
  const entry = section("decisions");
  assert.ok(entry, "decisions is a base section");
  assert.deepEqual(entry.defaults, { provider: null, consumers: {} }, "absent is the shipped posture: nothing configured, nothing switched on");
  assert.deepEqual(validateSectionValue(entry, entry.defaults), []);

  const composed = composeConfigSchema(BASE_CONFIG_SECTIONS) as unknown as Record<string, any>;
  assert.deepEqual(composed.properties.decisions, entry.schema);
});

test("#444: decisions.provider is the one provider formula, auth carried as an env-var NAME only", () => {
  const entry = section("decisions");
  assert.deepEqual(validateSectionValue(entry, { provider: decisionProvider }), []);
  assert.deepEqual(validateSectionValue(entry, { provider: null }), [], "no provider configured is a valid value");

  const secretValue = validateSectionValue(entry, { provider: { ...decisionProvider, auth_env_var: ["sk-live-", "ABCDEF0123456789"].join("") } });
  assert.ok(secretValue.length >= 1, "a secret-shaped auth value is refused at the config boundary");
  assert.ok(
    secretValue.some((issue: any) => issue.path === "decisions.provider.auth_env_var" && /environment-variable NAME/u.test(issue.message)),
    `the refusal names the provider field that is wrong: ${JSON.stringify(secretValue)}`,
  );

  const lowerCaseName = validateSectionValue(entry, { provider: { ...decisionProvider, auth_env_var: "decision_api_key" } });
  assert.ok(lowerCaseName.length >= 1, "auth_env_var is an ENV VAR NAME (^[A-Z][A-Z0-9_]*$)");

  assert.ok(validateSectionValue(entry, { provider: { ...decisionProvider, base_url: "ftp://provider.test" } }).length >= 1, "only http(s) URLs are reachable");
  assert.ok(validateSectionValue(entry, { provider: { ...decisionProvider, extra: 1 } }).length >= 1, "an unknown provider key is refused by path");
});

test("#444: decisions.consumers carries one switch per consumer name, closed to the published vocabulary", () => {
  const entry = section("decisions");
  assert.deepEqual(validateSectionValue(entry, { consumers: { "triage-issue": "shadow" } }), []);
  assert.deepEqual(validateSectionValue(entry, { consumers: { "triage-issue": "off", "command-risk": "on" } }), []);

  const madeUp = validateSectionValue(entry, { consumers: { "triage-issue": "always" } });
  assert.equal(madeUp.length, 1, "a switch outside the published vocabulary is refused");
  assert.equal(madeUp[0].path, "decisions.consumers.triage-issue", "the refusal names the consumer that is wrong");

  const unknownConsumer = validateSectionValue(entry, { consumers: { "no-such-consumer": "on" } });
  assert.equal(unknownConsumer.length, 1, "a consumer name outside the published set is refused");
  assert.equal(unknownConsumer[0].path, "decisions.consumers.no-such-consumer", "the refusal names the unknown consumer");

  assert.equal(validateSectionValue(entry, { consumers: { "triage-issue": true } }).length, 1, "a boolean is not a switch");
});

test("#444: every decisions key is optional and nothing else is online", () => {
  const entry = section("decisions");
  assert.deepEqual(validateSectionValue(entry, {}), [], "an empty section is the shipped default");
  assert.equal(validateSectionValue(entry, { consumers: [], provider: [] }).length, 2, "the container shapes are refused, not coerced");
  assert.ok(validateSectionValue(entry, { decisions2: {} }).length > 0, "an unknown key is refused by name");
});

test("#444: an unconfigured project resolves the decisions defaults, and the writer accepts a configured section", () => {
  const resolved = resolveConfigDocuments({
    sections: BASE_CONFIG_SECTIONS,
    global: {},
    project: {},
  });
  assert.equal(resolved.ok, true);
  assert.deepEqual(resolved.config.decisions, { provider: null, consumers: {} }, "absent reads the shipped default");

  const configured = resolveConfigDocuments({
    sections: BASE_CONFIG_SECTIONS,
    global: {},
    project: { "agentic-workflow": { decisions: { provider: decisionProvider, consumers: { "triage-issue": "shadow" } } } },
  });
  assert.equal(configured.ok, true, JSON.stringify(configured.issues));
  assert.deepEqual(configured.config.decisions, { provider: decisionProvider, consumers: { "triage-issue": "shadow" } });
});

test("#444: a broken decisions section resolves to the shipped default and reports its issue", () => {
  const resolved = resolveConfigDocuments({
    sections: BASE_CONFIG_SECTIONS,
    global: {},
    project: { "agentic-workflow": { decisions: { consumers: { "triage-issue": "yes" } } } },
  });
  assert.equal(resolved.ok, false);
  assert.ok(resolved.issues.some((issue) => issue.path === "decisions.consumers.triage-issue"));
  assert.deepEqual(resolved.config.decisions, { provider: null, consumers: {} }, "the effective value is never invented");
});
