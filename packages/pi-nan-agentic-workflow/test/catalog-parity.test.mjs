// catalog-parity.test.mjs — the recorded catalog snapshot cannot drift from
// the code or the prose that restate it (issue #388 amendment 2; re-captured
// for the one-pool billing model and the December fleet by fix #873; re-cut for
// the 2026-12.2 catalog and the routed-vs-catalog split by feature #942; the
// 2026-12-15 fixture-validated re-quote by fix #1004).
//
// `catalog/nan-catalog-2026-12.jsonc` is the captured NaN tariff/catalog
// record (provenance in its header). The runtime's source of truth stays
// `src/preset.ts`; this suite pins the three against each other so a provider
// change becomes a mechanical walk: update the snapshot, then fix what the
// failures name — the billing tier map, and the README rows that quote it.
//
// Two populations, and the difference is the point (feature #942): the
// **catalog** is every chat model the provider's facts pin publishes, and the
// **routed fleet** is the subset `NAN_MODELS` bills. A catalog model the preset
// does not route states `routing: "catalog-only"` and a one-line reason, so a
// new row can never land as an unlabelled hold.

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const packageRoot = new URL("../", import.meta.url);
const CATALOG_PATH = "../catalog/nan-catalog-2026-12.jsonc";
const readme = () => readFileSync(new URL("../README.md", import.meta.url), "utf8");
const rawCatalog = () => readFileSync(new URL(CATALOG_PATH, import.meta.url), "utf8");

/** Strings-aware JSONC cleaner — comments removed, `//` inside string values
 *  (URLs) untouched, bare object keys quoted (the recorded snapshot carries
 *  `base_url:` style keys verbatim). */
function parseJsoncText(text) {
  let out = "";
  let inString = false;
  let escaped = false;
  let token = "";
  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];
    if (inString) {
      token += ch;
      if (escaped) escaped = false;
      else if (ch === "\\") escaped = true;
      else if (ch === '"') inString = false;
      continue;
    }
    if (ch === '"') {
      inString = true;
      token += ch;
      continue;
    }
    if (ch === "/" && text[i + 1] === "/") {
      const end = text.indexOf("\n", i);
      i = end === -1 ? text.length : end - 1;
      continue;
    }
    if (ch === "/" && text[i + 1] === "*") {
      const end = text.indexOf("*/", i + 2);
      i = end === -1 ? text.length : end + 1;
      continue;
    }
    token += ch;
  }
  out = token.replace(/(^|[,{\n])(\s*)([A-Za-z_][A-Za-z0-9_]*)(\s*):/gu, (m, lead, space, key, tail) => `${lead}${space}"${key}"${tail}:`);
  return JSON.parse(out);
}

const catalog = parseJsoncText(rawCatalog());
const CHAT_MODELS = catalog.models.filter((m) => m.type === "chat");
const CREDIT_MODELS = CHAT_MODELS.filter((m) => m.billing === "credits");
const UNLIMITED_MODELS = CHAT_MODELS.filter((m) => m.billing === "unlimited");

/** The seven December candidates this capture evaluated (feature #942). */
const DECEMBER_CANDIDATES = [
  "glm5.4",
  "claude-haiku-5-5",
  "claude-sonnet-5-5",
  "claude-opus-5-5",
  "gpt-6.1-sol",
  "gpt-6.1-terra",
  "gpt-6-astra",
];

/** Every chat model no ladder names, and therefore states a verdict: the two
 *  December members held on cost, the three the executor path cannot drive, the
 *  five the earlier re-cuts left without a rung, and `glm5.3` (fix #1004: its
 *  successor is cheaper and its fast sibling covers the fast slots). Sorted
 *  list, edited deliberately: gaining or losing a rung moves an entry here. */
const HELD_MODELS = [
  "claude-haiku-5-5",
  "claude-sonnet-5-5",
  "deepseek-v4-pro",
  "glm5.3",
  "gpt-6-astra",
  "gpt-6.1-sol",
  "gpt-6.1-terra",
  "hy4",
  "qwen3.8-flash",
  "qwen3.8-max",
  "qwen4-max",
];

/** Every model a ladder names, read from the preset at run time. */
const rungModels = async () => {
  const { PROFILE_LADDERS } = await import("../dist/preset.js");
  const refs = Object.values(PROFILE_LADDERS).flatMap((ladder) =>
    [ladder.default, ...Object.values(ladder.commands)].flatMap((route) => route.model),
  );
  return new Set(refs.map((modelRef) => modelRef.split("/")[1]));
};

/** The tier the snapshot itself states: no counter → free, credits → paid. */
function impliedTier(model) {
  return model.billing === "unlimited" ? "free" : "paid";
}

/** The catalog's chat rows a profile can route: the one population the
 *  capability record and the tier map bind. */
const routedChatModels = (modelTiers) => CHAT_MODELS.filter((m) => Object.hasOwn(modelTiers, m.slug));

test("catalog snapshot: the 1.10.0 catalog carries every chat model, and the routed fleet binds its tier", async () => {
  const { NAN_MODELS } = await import("../dist/preset.js");
  const slugs = CHAT_MODELS.map((m) => m.slug);
  assert.equal(slugs.length, 21, "the catalog at the provider 1.10.0 facts pin is 21 chat models");
  assert.equal(new Set(slugs).size, slugs.length, "the snapshot names each chat model once");
  const routed = Object.keys(NAN_MODELS);
  assert.equal(routed.length, 18, "the recorded fleet is the 18 models the tier map bills");
  for (const slug of routed) {
    const model = CHAT_MODELS.find((m) => m.slug === slug);
    assert.ok(model, `the tier map routes ${slug}, which the snapshot does not carry`);
    assert.equal(
      NAN_MODELS[slug],
      impliedTier(model),
      `${slug}: the tier map and the snapshot disagree (${NAN_MODELS[slug]} vs ${impliedTier(model)})`,
    );
  }
  assert.deepEqual(UNLIMITED_MODELS.map((m) => m.slug), ["qwen4-35b-a3b", "qwen3.6", "gemma4"], "the no-counter set");
  assert.equal(CREDIT_MODELS.length, 18, "the catalog prices 18 chat models in credits");
  assert.equal(CREDIT_MODELS.filter((m) => routed.includes(m.slug)).length, 15, "the recorded fleet draws on exactly 15 credit models");
});

test("catalog snapshot: a chat model without a rung states its verdict and its reason, and a runged one carries neither", async () => {
  const rungs = await rungModels();
  const held = CHAT_MODELS.filter((m) => !rungs.has(m.slug));
  assert.deepEqual(held.map((m) => m.slug).sort(), [...HELD_MODELS].sort(), "the held set is exactly the chat models no ladder names");
  for (const model of held) {
    assert.equal(model.routing, "catalog-only", `${model.slug}: a row without a rung declares routing: "catalog-only"`);
    assert.equal(typeof model.routing_reason, "string", `${model.slug}: the verdict carries its one-line reason`);
    assert.ok(
      model.routing_reason.trim().length >= 40,
      `${model.slug}: "${model.routing_reason}" is a label, not a reason — state the evidence that held it`,
    );
  }
  for (const model of CHAT_MODELS.filter((m) => rungs.has(m.slug))) {
    assert.equal(model.routing, undefined, `${model.slug}: a runged model carries no second routing cell`);
    assert.equal(model.routing_reason, undefined, `${model.slug}: and no hold reason`);
  }
});

test("catalog snapshot: the December rows record the tool protocol and cache mode their verdicts read", () => {
  const bySlug = Object.fromEntries(CHAT_MODELS.map((m) => [m.slug, m]));
  for (const slug of DECEMBER_CANDIDATES) assert.ok(bySlug[slug], `the snapshot is missing ${slug}`);
  const protocolOf = (id) => bySlug[id]?.tool_calling;
  assert.deepEqual(
    DECEMBER_CANDIDATES.filter((id) => protocolOf(id) === "responses-only").sort(),
    ["gpt-6-astra", "gpt-6.1-sol"],
    "function tools on /v1/responses only — the pair that cannot be driven by the executor path",
  );
  assert.equal(protocolOf("gpt-6.1-terra"), "openai-tools-reasoning-only", "terra calls tools on chat/completions with reasoning off only");
  assert.deepEqual(
    DECEMBER_CANDIDATES.filter((id) => bySlug[id].cache_mode === "opt-in").sort(),
    ["claude-haiku-5-5", "claude-opus-5-5", "claude-sonnet-5-5"],
    "the Claude trio's cache needs a cache_control block the executor path never sends",
  );
  for (const slug of ["glm5.4", "gpt-6.1-sol", "gpt-6.1-terra", "gpt-6-astra"]) {
    assert.equal(bySlug[slug].cache_mode, "automatic", `${slug}: the provider records an automatic cache`);
  }
});

test("catalog snapshot: the December re-quote names its ids and typicals", () => {
  const bySlug = Object.fromEntries(CHAT_MODELS.map((m) => [m.slug, m]));
  // S6 (fix #1004): the 1214 snapshot rides the same deepseek-v4-flash id, so
  // the row names it and the tariff cells stay the recorded ones.
  assert.match(bySlug["deepseek-v4-flash"].note ?? "", /1214/u, "the deepseek row names the 1214 snapshot behind the id");
  assert.deepEqual(bySlug["deepseek-v4-flash"].rates.input, { credits_per_1m: 10.5 }, "the deepseek tariff is unchanged");
  // S9: glm5.4's portal typical is re-quoted (7.2) and the promotion is price-led.
  assert.equal(bySlug["glm5.4"].typical_credits_per_1m, 7.2, "glm5.4's re-quoted portal typical");
  assert.match(bySlug["glm5.4"].note ?? "", /price-led/u, "glm5.4's promotion is marked price-led until the next fixture run");
  // S8: haiku's 0.5 typical is cache-assuming, and the measured run said so.
  assert.equal(bySlug["claude-haiku-5-5"].typical_credits_per_1m, 0.5, "haiku's re-quoted portal typical");
  assert.match(bySlug["claude-haiku-5-5"].note ?? "", /cacheRead: 0/u, "haiku's row records the measured-live cacheRead: 0");
  assert.match(bySlug["claude-haiku-5-5"].routing_reason ?? "", /cacheRead/u, "and its hold reason carries the cost evidence beside the capacity one");
  // S7/S12 evidence is recorded where the reader looks for it.
  assert.match(bySlug["claude-opus-5-5"].note ?? "", /0 cache hits/u, "opus's row records the measured-live zero-cache runs");
});

test("catalog snapshot: the one-pool model replaced every per-model allowance", () => {
  for (const model of CHAT_MODELS) {
    assert.equal(model.free_quota, undefined, `${model.slug}: a per-model allowance no longer exists`);
    assert.equal(model.credits_when_exceeded, undefined, `${model.slug}: overflow rates are gone with the allowance`);
    if (model.billing === "credits") {
      assert.ok(model.rates, `${model.slug}: a credit model carries its per-token rates`);
      assert.equal(typeof model.rates.input.credits_per_1m, "number", `${model.slug}: input rate`);
      assert.equal(typeof model.rates.cached.credits_per_1m, "number", `${model.slug}: cached rate`);
      assert.equal(typeof model.rates.output.credits_per_1m, "number", `${model.slug}: output rate`);
    } else {
      assert.equal(model.rates, undefined, `${model.slug}: an unlimited model bills no credits, so it states no rate`);
    }
  }
  assert.match(rawCatalog(), /one (shared )?pool/iu, "the snapshot states the shared pool in its header");
});

test("catalog snapshot: the README quotes each credit model's tariff trio", () => {
  const doc = readme();
  const trim = (n) => String(n).replace(/\.0+$/, "").replace(/(\.\d*[1-9])0+$/, "$1");
  for (const model of CREDIT_MODELS) {
    const trio = `${trim(model.rates.input.credits_per_1m)} / ${trim(model.rates.cached.credits_per_1m)} / ${trim(model.rates.output.credits_per_1m)}`;
    assert.ok(doc.includes(trio), `the README's tariff table does not quote ${model.slug}'s "${trio}" columns`);
  }
});

test("catalog snapshot: the README states the one-pool arithmetic and the verified plan sizes", () => {
  const doc = readme();
  assert.ok(!/free allowances reset/iu.test(doc), "the allowances-first prose is retired");
  assert.ok(!doc.includes("6.5 billion"), "the stale 6.5-billion figure is retired");
  assert.match(doc, /one pool/iu, "the README names the shared pool");
  const withCommas = (n) => n.toLocaleString("en-US");
  for (const plan of catalog.subscriptions) {
    assert.ok(
      doc.includes(`€${plan.price_eur}`) && doc.includes(`${withCommas(plan.credits_per_month)} credits`),
      `the README does not quote the €${plan.price_eur} → ${withCommas(plan.credits_per_month)} credits plan`,
    );
  }
  const premium = catalog.subscriptions.find((plan) => plan.price_eur === 200);
  assert.equal(premium.verification, "homepage-sourced, unverified against the portal", "the premium size carries its evidence class");
  assert.match(doc, /homepage-sourced/iu, "and the README repeats that class instead of claiming the portal");
  for (const pack of catalog.credit_packs) {
    assert.ok(doc.includes(`€${pack.price_eur}`), `the README does not quote the ${withCommas(pack.amount)}-credit pack at €${pack.price_eur}`);
  }
  assert.ok(doc.includes(String(catalog.rate_limits.requests_per_minute)), "the README quotes the rpm cap");
});

test("catalog snapshot: the premium gate survives the re-cut", () => {
  const premium = CHAT_MODELS.find((m) => m.premium_required);
  assert.ok(premium, "the snapshot records the premium-required model");
  assert.equal(premium.slug, "glm5.3");
  assert.ok(readme().includes("premium plan required"), "the README flags the premium gate");
  const rolling = premium.rolling_4h_limit;
  assert.ok(
    readme().includes(`${Math.round(rolling / 1_000_000)}M/4h`),
    "the README quotes the rolling-4h window",
  );
});

test("catalog snapshot: the file carries its December provenance header", () => {
  const raw = rawCatalog();
  for (const marker of [
    "PROVENANCE",
    "https://nan.builders/docs/models",
    "https://cloud.nan.builders",
    "2026-12-12",
    "@gtrabanco/pi-nan-provider@1.10.0",
    "Helmcode S.L.",
  ]) {
    assert.ok(raw.includes(marker), `the provenance header is missing "${marker}"`);
  }
  assert.ok(raw.includes("`routing` and `routing_reason`"), "the header names the two verdict cells the walk distinguishes");
  assert.ok(raw.includes("NOT provider facts"), "and declares them this repository's verdicts, never provider facts");
});

// ── The doc-index embedding profile (issue #541) ─────────────────────────

test("catalog snapshot: the embedding profile's values are the catalog's facts", async () => {
  const { NAN_EMBED_PROFILE } = await import("../dist/embed-profile.js");
  const embedding = catalog.models.find((model) => model.type === "embedding");
  assert.ok(embedding, "the snapshot records an embedding model");
  assert.equal(NAN_EMBED_PROFILE.model, embedding.slug, "the profile pins the snapshot's embedding slug");
  assert.equal(NAN_EMBED_PROFILE.baseUrl, catalog.base_url, "the profile's endpoint is the snapshot's base_url");
  assert.equal(
    NAN_EMBED_PROFILE.pacing.requestsPerMinute,
    catalog.rate_limits.requests_per_minute,
    "the profile's pace is the snapshot's per-key request cap",
  );
  assert.equal(embedding.cost, 0, "the embedding model bills no credits — the pace is a rate limit, not a spend guard");
  const requestChars = NAN_EMBED_PROFILE.chunk_limit * NAN_EMBED_PROFILE.pacing.batchSize;
  assert.ok(
    requestChars / 4 < embedding.max_input,
    `one request (${requestChars} chars ≈ ${requestChars / 4} tokens) must stay inside max_input ${embedding.max_input}`,
  );
});

test("catalog snapshot: the README documents the embedding profile and its key-global caveat", async () => {
  const { NAN_EMBED_PROFILE } = await import("../dist/embed-profile.js");
  const doc = readme();
  assert.ok(doc.includes("qwen3-embedding"), "the README names the embedding model");
  assert.ok(doc.includes(String(NAN_EMBED_PROFILE.envVar)), "the README names the key variable");
  assert.ok(doc.includes(`${NAN_EMBED_PROFILE.chunk_limit}`), "the README quotes the chunk limit");
  assert.match(doc, /per (API )?key|key-global/iu, "the README states that the 60 rpm cap is key-global");
  assert.match(doc, /shared with|chat traffic/iu, "and that chat traffic shares it");
});

// ── The phase-batching capability record (issue #632) ────────────────────
//
// The record is preset data — the runtime never reads this snapshot — so the
// same walk that pins the tier map and the ladders pins the record: every cell
// is a fact the snapshot states, re-derived here from the recorded fields the
// provider published. The *policy* numbers (how many phases a native harness
// earns) are the preset's declared thresholds and are pinned by
// `phase-batching.test.mjs`; this suite only refuses a record that disagrees
// with the catalog it claims to mirror.

/** The harness the snapshot documents: its own `capabilities[]` distinction. */
function impliedHarness(model) {
  const capabilities = model.capabilities ?? [];
  if (capabilities.includes("Tool calling (XML)")) return "xml";
  if (capabilities.includes("Tool calling")) return "native";
  return "unmeasured";
}

/** The cache posture the snapshot's own facts imply — an opt-in cache never
 *  engages on this route (the executor path sends no `cache_control`), so it is
 *  `flat` whatever its rate pair says; otherwise the pair decides, and a model
 *  that publishes none has stated no economics at all. */
function impliedCachePosture(model) {
  if (model.cache_mode === "opt-in") return "flat";
  const source = model.rates;
  const input = source?.input?.credits_per_1m;
  const cached = source?.cached?.credits_per_1m;
  if (typeof input !== "number" || typeof cached !== "number") return "unmeasured";
  return cached < input ? "discounted" : "flat";
}

test("catalog snapshot: the capability record mirrors the context window the snapshot records", async () => {
  const { NAN_MODEL_CAPABILITIES } = await import("../dist/phase-batching.js");
  const { NAN_MODELS } = await import("../dist/preset.js");
  for (const model of routedChatModels(NAN_MODELS)) {
    const capability = NAN_MODEL_CAPABILITIES[model.slug];
    assert.ok(capability, `${model.slug}: the record carries every routed model`);
    assert.equal(
      capability.context_window,
      model.context,
      `${model.slug}: the record's window must be the snapshot's recorded context`,
    );
  }
});

test("catalog snapshot: the capability record mirrors the tool harness the snapshot documents", async () => {
  const { NAN_MODEL_CAPABILITIES } = await import("../dist/phase-batching.js");
  const { NAN_MODELS } = await import("../dist/preset.js");
  for (const model of routedChatModels(NAN_MODELS)) {
    assert.equal(
      NAN_MODEL_CAPABILITIES[model.slug].tool_harness,
      impliedHarness(model),
      `${model.slug}: the snapshot documents ${impliedHarness(model)} tool calling`,
    );
  }
});

test("catalog snapshot: the capability record mirrors the cache posture its rate pair implies", async () => {
  const { NAN_MODEL_CAPABILITIES } = await import("../dist/phase-batching.js");
  const { NAN_MODELS } = await import("../dist/preset.js");
  for (const model of routedChatModels(NAN_MODELS)) {
    assert.equal(
      NAN_MODEL_CAPABILITIES[model.slug].cache_posture,
      impliedCachePosture(model),
      `${model.slug}: the snapshot's cached/input pair implies ${impliedCachePosture(model)}`,
    );
  }
});

test("catalog snapshot: the record names exactly the routed fleet, and no model without a harness batches", async () => {
  const { NAN_MODEL_CAPABILITIES } = await import("../dist/phase-batching.js");
  const { NAN_MODELS } = await import("../dist/preset.js");
  assert.deepEqual(Object.keys(NAN_MODEL_CAPABILITIES).sort(), Object.keys(NAN_MODELS).sort(), "one record per billed model");
  for (const [slug, capability] of Object.entries(NAN_MODEL_CAPABILITIES)) {
    assert.equal(capability.tool_harness === "native", capability.max_phases_per_context > 1, `${slug}: a model without the executor harness batches nothing`);
  }
});

test("catalog snapshot: the declared window thresholds are the fleet's own bounds", async () => {
  const { NAN_PHASE_THRESHOLDS } = await import("../dist/phase-batching.js");
  const contexts = CHAT_MODELS.map((model) => model.context);
  const largest = Math.max(...contexts);
  const smallest = Math.min(...contexts);
  // Re-cut by issue #695: the policy states a *band floor* ("a window of at
  // least one million tokens holds four phases"), so the claim is the rule the
  // constant's own doc states rather than equality with an exact 2^20 maximum
  // the policy never needed.
  assert.equal(NAN_PHASE_THRESHOLDS.smallContextWindow, smallest, "the small floor is the fleet's smallest window");
  assert.equal(
    NAN_PHASE_THRESHOLDS.largeContextWindow,
    Math.floor(largest / 1_000_000) * 1_000_000,
    "the large floor is the fleet's largest window rounded down to a whole million",
  );
  assert.ok(
    NAN_PHASE_THRESHOLDS.largeContextWindow > NAN_PHASE_THRESHOLDS.smallContextWindow,
    "and the two floors are ordered, so no window sits between them by accident",
  );
});
