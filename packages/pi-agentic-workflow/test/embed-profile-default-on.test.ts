// embed-profile-default-on.test.ts — issue #719 S1/S4: the NaN embedding
// profile resolves by default.
//
// A pi session that carries the preset and the provider's key variable but no
// `index.json` provider block used to answer keyword-only ("0 embedding tokens
// used") until an operator discovered the preset, materialized it and ran
// `/aw-index`. The resolver below removes that ceremony: at extension load it
// reads the project's real config and, from an **absent** provider block plus a
// present key, exports the three direct env vars the crate already resolves — so
// every spawned runner child inherits the provider without a crate change and
// without rewriting the committed file.
//
// Obligation tag:
//   test-obligation@1 surface=packages/pi-core/src/config/embed-profile #719 #885
//   kinds=behavioral,contract,negative,integration,fixture-support
//   obligations=default-on-injection,withhold-on-explicit-block,withhold-without-key,
//               byte-identity,idempotent-wiring,tuning-parity,unreadable-config-refusal,
//               self-injection-withdrawal,ambient-isolation,foreign-variable-guard
//
// Justification lines name the independent obligation each case covers, never
// the implementation under test.

import { test } from "node:test";
import assert from "node:assert/strict";
import { chmodSync, mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { EMBED_DIRECT_ENV, applyEmbedDefaultOn, planEmbedDefaultOn, resetSelfExported } from "@gtrabanco/pi-core/config/embed-profile";
import { MAX_REQUEST_CHARS_ENV } from "@gtrabanco/agentic-workflow/doc/config";
import { EMBED_ENV_NAMES, sandboxEmbedEnv } from "./embed-sandbox.ts";

/** The NaN profile's shape, as the companion package donates it (issue #541 S3). */
const NAN_PROFILE = {
  baseUrl: "https://api.nan.builders/v1",
  model: "qwen3-embedding",
  envVar: "NAN_API_KEY",
  chunk_limit: 6000,
  pacing: { batchSize: 6, requestsPerMinute: 60 },
};

/** What the preset's measured 6000×6 pair is worth as a request budget. */
const NAN_MAX_REQUEST_CHARS = 36000;

const SCRATCH: string[] = [];
function scratch(prefix: string = "embed-default-on-"): string {
  const dir = mkdtempSync(join(tmpdir(), prefix));
  SCRATCH.push(dir);
  return dir;
}
process.on("exit", () => {
  for (const dir of SCRATCH) rmSync(dir, { recursive: true, force: true });
});

/** A project whose `.agentic-workflow/index.json` is exactly `body` (null ⇒ absent). */
function projectWith(body: Record<string, unknown> | null): string {
  const root = scratch();
  if (body !== null) {
    mkdirSync(join(root, ".agentic-workflow"), { recursive: true });
    writeFileSync(join(root, ".agentic-workflow", "index.json"), `${JSON.stringify(body, null, 2)}\n`);
  }
  return root;
}

function readFileOrNull(path: string): string | null {
  try {
    return readFileSync(path, "utf8");
  } catch {
    return null;
  }
}

const entry = { provider: "nan", profile: NAN_PROFILE };

// ---------------------------------------------------------------------------
// Default-on: the absent-block + present-key case (S1, AC1)
// ---------------------------------------------------------------------------
//
// Every case in this file that means "a process nobody chose anything in"
// passes the resolver's own `processEnv` seam explicitly. That seam is the
// surface the `operator-environment` withhold reads, so taking it is what makes
// a verdict a function of the fixture rather than of the operator's shell — the
// #885 S1 failure, where an exported `AGENTIC_WORKFLOW_DOC_EMBEDDINGS_MODEL`
// turned `default-on` into `operator-environment`.

test("default-on: an absent provider block with the key present exports the profile verbatim", () => {
  const root = projectWith(null);
  const plan = planEmbedDefaultOn({ root, entry, env: { NAN_API_KEY: "sk-nan" }, processEnv: {}, readFile: readFileOrNull });

  assert.equal(plan.inject, true, "the default applies");
  assert.equal(plan.reason, "default-on", "the reason names the branch that decided");
  assert.deepEqual(plan.env, {
    [EMBED_DIRECT_ENV.baseUrl]: NAN_PROFILE.baseUrl,
    [EMBED_DIRECT_ENV.model]: NAN_PROFILE.model,
    [EMBED_DIRECT_ENV.apiKey]: "sk-nan",
    [MAX_REQUEST_CHARS_ENV]: String(NAN_MAX_REQUEST_CHARS),
  });
});

test("default-on: an index.json carrying no `provider` key at all is the same absent block", () => {
  const root = projectWith({ version: 1, index: { excludes: ["vendor/"] } });
  const plan = planEmbedDefaultOn({ root, entry, env: { NAN_API_KEY: "sk-nan" }, processEnv: {}, readFile: readFileOrNull });

  assert.equal(plan.inject, true, "a config file without a provider block leaves the provider unset");
  assert.equal(plan.env[EMBED_DIRECT_ENV.model], NAN_PROFILE.model);
});

test("default-on: a `provider: null` block is absent, not a declaration — the default applies", () => {
  const root = projectWith({ version: 1, provider: null });
  const processEnv: Record<string, string | undefined> = {};
  const result = applyEmbedDefaultOn({ root, entry, env: { NAN_API_KEY: "sk-nan" }, processEnv });

  assert.equal(result.plan.inject, true, "null is the shipped keyword-only default, never an operator block");
  assert.equal(result.applied, true, "so the default applies — a second load in the same process must too");
  assert.equal(processEnv[EMBED_DIRECT_ENV.model], NAN_PROFILE.model);
});

// ---------------------------------------------------------------------------
// Withhold: an explicit block always wins (S4, AC2)
// ---------------------------------------------------------------------------

test("withhold: an explicit provider block injects nothing and comes back as the reason", () => {
  const explicit = { baseUrl: "https://acme.example/v1", model: "acme-embed-1", envVar: "ACME_API_KEY" };
  const root = projectWith({ version: 1, provider: explicit });
  const plan = planEmbedDefaultOn({ root, entry, env: { NAN_API_KEY: "sk-nan" }, readFile: readFileOrNull });

  assert.equal(plan.inject, false, "the operator's block is the instruction");
  assert.equal(plan.reason, "explicit-provider-block");
  assert.deepEqual(plan.env, {}, "not one variable is exported");
});

test("withhold: a partial block is still a block — the default never merges into it", () => {
  const root = projectWith({ version: 1, provider: { baseUrl: "https://acme.example/v1" } });
  const plan = planEmbedDefaultOn({ root, entry, env: { NAN_API_KEY: "sk-nan" }, readFile: readFileOrNull });

  assert.equal(plan.inject, false, "a half-written block reads as operator intent, not as a gap to fill");
  assert.equal(plan.reason, "explicit-provider-block");
});

test("byte-identity: resolution reads the config and never writes it", () => {
  const root = projectWith({ version: 1, provider: { baseUrl: "https://acme.example/v1" } });
  const path = join(root, ".agentic-workflow", "index.json");
  const before = readFileSync(path);
  applyEmbedDefaultOn({ root, entry, env: { NAN_API_KEY: "sk-nan" }, processEnv: {} });
  const after = readFileSync(path);
  assert.ok(before.equals(after), "the committed file is byte-identical after the resolution ran");
});

test("byte-identity: the default-on path writes no file either", () => {
  const root = projectWith(null);
  const path = join(root, ".agentic-workflow", "index.json");
  applyEmbedDefaultOn({ root, entry, env: { NAN_API_KEY: "sk-nan" }, processEnv: {} });
  assert.equal(readFileOrNull(path), null, "no index.json is created — the write stays opt-in");
});

// ---------------------------------------------------------------------------
// Withhold: no key, nothing changes (S4, AC3)
// ---------------------------------------------------------------------------

test("withhold: without the key variable nothing is injected and the store stays keyword-only", () => {
  const root = projectWith(null);
  const plan = planEmbedDefaultOn({ root, entry, env: {}, processEnv: {}, readFile: readFileOrNull });

  assert.equal(plan.inject, false);
  assert.equal(plan.reason, "no-provider-key");
  assert.deepEqual(plan.env, {}, "keyword-only behaviour and its degradation are unchanged");
});

test("withhold: an empty key variable is an absent key, never a credential", () => {
  const root = projectWith(null);
  const plan = planEmbedDefaultOn({ root, entry, env: { NAN_API_KEY: "   " }, processEnv: {}, readFile: readFileOrNull });

  assert.equal(plan.inject, false);
  assert.equal(plan.reason, "no-provider-key");
});

// ---------------------------------------------------------------------------
// Tuning parity (D3, AC4)
// ---------------------------------------------------------------------------

test("tuning: the default-on path exports the preset's measured pair as the request budget", () => {
  const root = projectWith(null);
  const plan = planEmbedDefaultOn({ root, entry, env: { NAN_API_KEY: "sk-nan" }, processEnv: {}, readFile: readFileOrNull });

  // 6000-char chunks × 6 texts per request is the pair the preset measured; the
  // crate adopts the request budget as the chunk limit when no explicit
  // `chunk_limit` is configured, so the tuning travels with the budget.
  const budget = Number(plan.env[MAX_REQUEST_CHARS_ENV]);
  assert.equal(budget, NAN_PROFILE.chunk_limit * NAN_PROFILE.pacing.batchSize);
  assert.equal(budget, NAN_MAX_REQUEST_CHARS);
});

// ---------------------------------------------------------------------------
// Idempotence and the process seam (S1 wiring contract)
// ---------------------------------------------------------------------------

test("wiring: applying the plan twice writes the same environment and re-reaches the same decision", () => {
  const root = projectWith(null);
  const processEnv: Record<string, string | undefined> = {};
  const first = applyEmbedDefaultOn({ root, entry, env: { NAN_API_KEY: "sk-nan" }, processEnv });
  const snapshot = { ...processEnv };
  const second = applyEmbedDefaultOn({ root, entry, env: { NAN_API_KEY: "sk-nan" }, processEnv });

  assert.equal(first.applied, true);
  assert.deepEqual(processEnv, snapshot, "a second load leaves the environment exactly as the first one did");
  assert.equal(second.plan.reason, "default-on", "and reaches the same decision, not the operator-environment mislabel");
  assert.equal(second.abstained, true, "because it withdrew the trio it had written first");
});

test("wiring: an operator's own exported value is never overwritten", () => {
  const root = projectWith(null);
  // An operator who exports the crate's own variables has already chosen a
  // provider; the default must not displace that choice.
  const processEnv: Record<string, string | undefined> = { [EMBED_DIRECT_ENV.model]: "hand-picked-model" };
  const result = applyEmbedDefaultOn({ root, entry, env: { NAN_API_KEY: "sk-nan" }, processEnv });

  assert.equal(result.applied, false);
  assert.equal(result.plan.reason, "operator-environment");
  assert.equal(processEnv[EMBED_DIRECT_ENV.model], "hand-picked-model");
  assert.equal(processEnv[EMBED_DIRECT_ENV.baseUrl], undefined, "and no half-injection either");
});

test("wiring: a broken index.json is reported, never thrown at the host", () => {
  const root = scratch();
  mkdirSync(join(root, ".agentic-workflow"), { recursive: true });
  writeFileSync(join(root, ".agentic-workflow", "index.json"), "{ not json");
  const processEnv: Record<string, string | undefined> = {};
  const result = applyEmbedDefaultOn({ root, entry, env: { NAN_API_KEY: "sk-nan" }, processEnv });

  assert.equal(result.applied, false);
  assert.equal(result.plan.reason, "unreadable-config", "the loader's own refusal is what an operator needs to see");
  assert.deepEqual(processEnv, {});
});

// ---------------------------------------------------------------------------
// Unreadable, not absent: the read failures a load must survive (F2, O8)
// ---------------------------------------------------------------------------
//
// Absence is a decision surface (`provider` unset ⇒ the default applies); a
// read the process is not allowed to complete is not a decision, and it is not
// a crash either. Both error classes below used to escape the resolver and land
// in whatever loaded the extension.

test("unreadable: a config file the process may not read is refused, never thrown", () => {
  const root = scratch();
  mkdirSync(join(root, ".agentic-workflow"), { recursive: true });
  const path = join(root, ".agentic-workflow", "index.json");
  writeFileSync(path, JSON.stringify({ version: 1 }));
  chmodSync(path, 0o000);
  const processEnv: Record<string, string | undefined> = {};
  let result;
  try {
    result = applyEmbedDefaultOn({ root, entry, env: { NAN_API_KEY: "sk-nan" }, processEnv });
  } finally {
    // Restored whatever happened, so the scratch removal below can still empty it.
    chmodSync(path, 0o600);
  }

  assert.equal(result.applied, false, "an unreadable decision surface does not let a default through");
  assert.equal(result.plan.reason, "unreadable-config");
  assert.match(result.plan.detail as string, /EACCES/, "the refusal carries the error text the operator has to act on");
  assert.deepEqual(processEnv, {}, "and nothing is injected on a resolution it could not check");
});

test("unreadable: a config path that is a directory is refused, never thrown", () => {
  const root = scratch();
  mkdirSync(join(root, ".agentic-workflow", "index.json"), { recursive: true });
  const processEnv: Record<string, string | undefined> = {};
  const result = applyEmbedDefaultOn({ root, entry, env: { NAN_API_KEY: "sk-nan" }, processEnv });

  assert.equal(result.applied, false);
  assert.equal(result.plan.reason, "unreadable-config", "EISDIR is a read failure, not an absent block");
  assert.match(result.plan.detail as string, /EISDIR/);
  assert.deepEqual(processEnv, {});
});

// ---------------------------------------------------------------------------
// The resolver's own trio is not an operator's (F3, D7, O9)
// ---------------------------------------------------------------------------
//
// A second load, or a load after the operator finally wrote a provider block,
// must reach the same decision the first one did. The trio this resolver
// exported is recognized by value — only a trio that matches what the profile
// derives, in full, is withdrawn — so a hand-picked export survives untouched.

/** The trio this resolver exports for `NAN_PROFILE`, exactly as it lands. */
const SELF_TRIO = {
  [EMBED_DIRECT_ENV.baseUrl]: NAN_PROFILE.baseUrl,
  [EMBED_DIRECT_ENV.model]: NAN_PROFILE.model,
  [EMBED_DIRECT_ENV.apiKey]: "sk-nan",
  [MAX_REQUEST_CHARS_ENV]: String(NAN_MAX_REQUEST_CHARS),
};

test("self-injection: a provider block written after the injection wins in the same session", () => {
  const root = projectWith(null);
  const processEnv: Record<string, string | undefined> = {};
  applyEmbedDefaultOn({ root, entry, env: { NAN_API_KEY: "sk-nan" }, processEnv });
  assert.deepEqual(processEnv, SELF_TRIO, "the first load exported the profile");

  // The operator writes their own block without leaving the session.
  mkdirSync(join(root, ".agentic-workflow"), { recursive: true });
  writeFileSync(
    join(root, ".agentic-workflow", "index.json"),
    `${JSON.stringify({ version: 1, provider: { baseUrl: "https://acme.example/v1", model: "acme-embed-1", envVar: "ACME_API_KEY" } }, null, 2)}\n`,
  );
  const second = applyEmbedDefaultOn({ root, entry, env: { NAN_API_KEY: "sk-nan", ACME_API_KEY: "acme-key" }, processEnv });

  assert.equal(second.plan.reason, "explicit-provider-block", "the block is the instruction, not the trio it replaced");
  assert.deepEqual(processEnv, {}, "the resolver's own trio is withdrawn, so the block is what runs");
});

test("self-injection: a second load plans the surface it found, not the one it wrote", () => {
  const root = projectWith(null);
  const processEnv: Record<string, string | undefined> = {};
  applyEmbedDefaultOn({ root, entry, env: { NAN_API_KEY: "sk-nan" }, processEnv });
  const second = applyEmbedDefaultOn({ root, entry, env: { NAN_API_KEY: "sk-nan" }, processEnv });

  assert.equal(second.applied, true, "the same decision, reached again");
  assert.equal(second.plan.reason, "default-on", "nobody in this process chose anything, so the withhold was not `operator-environment`");
  assert.deepEqual(processEnv, SELF_TRIO, "and the process carries exactly the trio back");
});

test("self-injection: a no-key withhold withdraws the trio a previous load exported", () => {
  const root = projectWith(null);
  const processEnv: Record<string, string | undefined> = {};
  applyEmbedDefaultOn({ root, entry, env: { NAN_API_KEY: "sk-nan" }, processEnv });
  const second = applyEmbedDefaultOn({ root, entry, env: {}, processEnv });

  assert.equal(second.plan.reason, "no-provider-key");
  assert.deepEqual(processEnv, {}, "a default this resolver exported never outlives the decision to export it");
});

test("self-injection: a trio that disagrees with the profile is the operator's and stays untouched", () => {
  const root = projectWith(null);
  const handPicked = { ...SELF_TRIO, [EMBED_DIRECT_ENV.model]: "hand-picked-model" };
  const processEnv = { ...handPicked };
  const result = applyEmbedDefaultOn({ root, entry, env: { NAN_API_KEY: "sk-nan" }, processEnv });

  assert.equal(result.abstained, false, "the operator made the call, so there is nothing to withdraw");
  assert.equal(result.applied, false);
  assert.equal(result.plan.reason, "operator-environment");
  assert.deepEqual(processEnv, handPicked);
});

test("self-injection: a trio this resolver exported blocks nothing, so the withdrawal still runs", () => {
  // The block is what the plan reads; a trio already sitting in the process is
  // the resolver's own and must not be mistaken for an operator's export.
  resetSelfExported();
  const explicit = { baseUrl: "https://acme.example/v1", model: "acme-embed-1", envVar: "ACME_API_KEY" };
  const root = projectWith({ version: 1, provider: explicit });
  resetSelfExported();
  const processEnv: Record<string, string | undefined> = {};
  applyEmbedDefaultOn({ root: projectWith(null), entry, env: { NAN_API_KEY: "sk-nan" }, processEnv });
  assert.deepEqual(processEnv, SELF_TRIO, "the first load exported the trio");
  const result = applyEmbedDefaultOn({ root, entry, env: { NAN_API_KEY: "sk-nan" }, processEnv });

  assert.equal(result.plan.reason, "explicit-provider-block", "the block decides, not the environment behind it");
  assert.equal(result.abstained, true);
  assert.deepEqual(processEnv, {}, "and the trio goes with it");
});

test("self-injection: an operator's direct credential export survives the load that reads no key", () => {
  // The credential is the one value a hand-written export and this resolver's
  // own write can share verbatim, so it is never evidence of a self-injection on
  // its own (D7: the recognized key is the one read from `envVar`). An operator
  // exporting only the crate's direct API key — the documented env-only path —
  // made a choice this resolver did not, and the load leaves it exactly as found.
  const root = projectWith(null);
  const processEnv = { [EMBED_DIRECT_ENV.apiKey]: "operator-credential" };
  const result = applyEmbedDefaultOn({ root, entry, env: {}, processEnv });

  assert.equal(result.abstained, false, "nothing was withdrawn — the resolver wrote no trio here");
  assert.equal(result.applied, false);
  assert.equal(result.plan.reason, "operator-environment", "an exported credential is the operator's choice, read as such");
  assert.deepEqual(processEnv, { [EMBED_DIRECT_ENV.apiKey]: "operator-credential" }, "and the operator's export is untouched");
});

test("self-injection: a hand-picked trio keeps its credential even with no preset key", () => {
  // The same rule for the whole hand-picked surface: every name the operator
  // exported agrees with the profile, and the load still leaves it alone — a trio
  // is withdrawn only when this resolver is the one that exported it.
  const root = projectWith(null);
  const handPicked = { ...SELF_TRIO };
  const processEnv = { ...handPicked };
  const result = applyEmbedDefaultOn({ root, entry, env: {}, processEnv });

  assert.equal(result.abstained, false, "an operator's trio is never withdrawn");
  assert.equal(result.plan.reason, "operator-environment", "it is read as the choice it is");
  assert.deepEqual(processEnv, handPicked);
});

// ---------------------------------------------------------------------------
// The decision window the fixture owns, not the host (issue #885 S4, S5)
// ---------------------------------------------------------------------------
//
// Every case above that means "a clean process" says so through the resolver's
// own `processEnv` seam. These two cases judge the other half: the window a
// suite needs when it must touch the real process surface — the ambient export
// is cleared for the decision and restored afterwards (S4), and planting a
// foreign value inside that window still withholds the default (S5), so the
// isolation cannot have widened the guard it isolates.

test("isolation: the fixture clears the complete set and restores it verbatim", () => {
  // A stand-in host record, so the assertion does not depend on what this box's
  // shell happens to export.
  const host = {
    [EMBED_DIRECT_ENV.baseUrl]: "https://host.example/v1",
    [EMBED_DIRECT_ENV.model]: "host-model",
    [EMBED_DIRECT_ENV.apiKey]: "sk-host",
    [MAX_REQUEST_CHARS_ENV]: "1",
    NAN_API_KEY: "sk-host-key",
    UNRELATED: "kept",
  };
  const before = { ...host };

  const restore = sandboxEmbedEnv({ env: host, extraNames: ["NAN_API_KEY"] });

  assert.deepEqual(
    host,
    { UNRELATED: "kept" },
    "the three direct names, the request budget and the provider key are all outside the window, and nothing else moved",
  );
  for (const name of EMBED_ENV_NAMES) assert.equal((host as Record<string, string | undefined>)[name], undefined, `${name} is declared by the fixture`);

  restore();
  assert.deepEqual(host, before, "the host's exports come back verbatim — the fixture borrows the process, it does not own it");
});

test("isolation: a foreign variable the fixture did not plant still withholds the default", () => {
  const root = projectWith(null);
  const restore = sandboxEmbedEnv();
  try {
    // The window is clean before this case plants anything: whatever the host
    // exported is gone, which is what makes the guard below judge the plant.
    for (const name of EMBED_ENV_NAMES) assert.equal(process.env[name], undefined, `${name} did not survive the fixture's window`);

    // An operator's own export — made inside the window, so the fixture cannot
    // have planted it — is still a choice this resolver must not displace.
    process.env[EMBED_DIRECT_ENV.model] = "hand-picked-model";
    const result = applyEmbedDefaultOn({ root, entry, env: { NAN_API_KEY: "sk-nan" } });

    assert.equal(result.applied, false, "the default does not displace a hand-written export");
    assert.equal(result.plan.reason, "operator-environment", "and the reason still names the choice it read");
    assert.equal(process.env[EMBED_DIRECT_ENV.model], "hand-picked-model", "while the operator's value is left exactly as found");
  } finally {
    restore();
  }
});

// ---------------------------------------------------------------------------
// The resolved configuration the crate then sees (AC1's other half)
// ---------------------------------------------------------------------------

test("integration: the exported environment resolves the profile through the crate's own resolver", async () => {
  const { resolveEmbedConfig } = await import("@gtrabanco/agentic-workflow/doc/embeddings");
  const root = projectWith(null);
  const processEnv: Record<string, string | undefined> = {};
  applyEmbedDefaultOn({ root, entry, env: { NAN_API_KEY: "sk-nan" }, processEnv });

  const resolved = resolveEmbedConfig({ config: {}, env: processEnv });
  assert.deepEqual(resolved, {
    configured: true,
    baseUrl: NAN_PROFILE.baseUrl,
    model: NAN_PROFILE.model,
    apiKey: "sk-nan",
  });
});

test("integration: with an explicit block the crate resolves the block, not the preset", async () => {
  const { resolveEmbedConfig } = await import("@gtrabanco/agentic-workflow/doc/embeddings");
  const explicit = { baseUrl: "https://acme.example/v1", model: "acme-embed-1", envVar: "ACME_API_KEY" };
  const root = projectWith({ version: 1, provider: explicit });
  const processEnv: Record<string, string | undefined> = {};
  applyEmbedDefaultOn({ root, entry, env: { NAN_API_KEY: "sk-nan", ACME_API_KEY: "acme-key" }, processEnv });

  const resolved = resolveEmbedConfig({ config: { provider: explicit }, env: { ...processEnv, ACME_API_KEY: "acme-key" } }) as unknown as Record<string, any>;
  assert.equal(resolved.model, explicit.model);
  assert.equal(resolved.baseUrl, explicit.baseUrl);
});

test("integration: with no key the crate reports keyword-only", async () => {
  const { resolveEmbedConfig } = await import("@gtrabanco/agentic-workflow/doc/embeddings");
  const root = projectWith(null);
  const processEnv: Record<string, string | undefined> = {};
  applyEmbedDefaultOn({ root, entry, env: {}, processEnv });

  assert.deepEqual(resolveEmbedConfig({ config: {}, env: processEnv }), { configured: false });
});

// ---------------------------------------------------------------------------
// The main package's entry decides nothing (F1, D5)
// ---------------------------------------------------------------------------
//
// The default-on trigger belongs to the preset that ships the profile. Pi
// promises no inter-package load order, so a registry read from this entry could
// find the registry empty and silently answer keyword-only — the failure the
// unit exists to remove. This entry therefore carries the negative capability:
// no registered preset, no key, a present profile — it exports nothing either
// way, and the donor's own suite proves the positive direction.

test("wiring: the entry never applies a registered profile — the default belongs to the preset's own module", async () => {
  const { registerProviderPreset, clearProviderPresets } = await import("@gtrabanco/pi-core/config/presets");
  clearProviderPresets();
  registerProviderPreset({ provider: "nan", embedProfile: NAN_PROFILE, resolveProfile: () => ({ default: { model: "nan/big", thinking: "inherit" }, commands: {} }) } as never);
  const root = projectWith(null);
  const previousCwd = process.cwd();
  const previousKey = process.env.NAN_API_KEY;
  const previousModel = process.env[EMBED_DIRECT_ENV.model];
  process.chdir(root);
  process.env.NAN_API_KEY = "sk-nan";
  delete process.env[EMBED_DIRECT_ENV.model];
  try {
    const extension = (await import("../dist/extension/index.js")).default;
    extension(piStub() as never);

    assert.equal(
      process.env[EMBED_DIRECT_ENV.model],
      undefined,
      "loading this entry resolved nothing — an empty registry at its load can never hide a default",
    );
  } finally {
    process.chdir(previousCwd);
    if (previousKey === undefined) delete process.env.NAN_API_KEY;
    else process.env.NAN_API_KEY = previousKey;
    if (previousModel === undefined) delete process.env[EMBED_DIRECT_ENV.model];
    else process.env[EMBED_DIRECT_ENV.model] = previousModel;
    clearProviderPresets();
  }
});

test("wiring: the shipped entry has no at-load embed apply left to call", async () => {
  const factory = await import("../dist/extension/factory.js");
  assert.equal(
    "applyEmbedDefaultOnAtLoad" in factory,
    false,
    "the wrapper is retired with its call site — no orphan surface survives the retirement",
  );
});

/** The smallest host the entry survives: no commands, no tools, no session. */
function piStub() {
  return {
    registerCommand: () => {},
    on: () => {},
    registerTool: () => {},
    getCommands: () => [],
    getMcpServers: () => [],
  };
}
