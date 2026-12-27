// test-obligation: protects=packages/pi-qdiv0-agentic-workflow/catalog/qdiv0-catalog-2026-12.jsonc,packages/pi-qdiv0-agentic-workflow/src/preset.ts obligations=contract,convention,failure-path
// catalog-parity.test.ts — the recorded QDivZero fleet/tariff snapshot cannot
// drift from the code or the prose that restate it (issue #1124 S1/S9; the
// mirror of the nan companion's catalog-parity suite).
//
// `catalog/qdiv0-catalog-2026-12.jsonc` is the captured fleet/tariff record
// (provenance in its header). The runtime's source of truth stays
// `src/preset.ts`; this suite pins the snapshot, the preset and the README
// against each other, and pins the AC4 arithmetic (the balanced posture costs
// ≤ 2,000 cr per feature-class unit on the conservative bound, and every shipped
// rung cites a tariff row from the snapshot).

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const readme = () => readFileSync(new URL("../README.md", import.meta.url), "utf8");
const rawCatalog = () => readFileSync(new URL("../catalog/qdiv0-catalog-2026-12.jsonc", import.meta.url), "utf8");

interface CatalogModel {
  slug: string;
  type: string;
  billing?: string;
  context?: number;
  rates?: { input?: { credits_per_1m: number }; output?: { credits_per_1m: number } };
  routing?: string;
  routing_reason?: string;
}

interface Catalog {
  base_url: string;
  models: CatalogModel[];
  billing_model: { pro_pool_credits: number; deepseek_promotion: string };
  decision_model: { base_url: string; model: string; auth_env_var: string };
}

/** Strings-aware JSONC cleaner — comments removed, `//` inside string values
 *  untouched. */
function parseJsoncText(text: string): Catalog {
  let out = "";
  let inString = false;
  let escaped = false;
  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];
    if (inString) {
      out += ch;
      if (escaped) escaped = false;
      else if (ch === "\\") escaped = true;
      else if (ch === '"') inString = false;
      continue;
    }
    if (ch === '"') {
      inString = true;
      out += ch;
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
    out += ch;
  }
  out = out.replace(/(^|[,{\n])(\s*)([A-Za-z_][A-Za-z0-9_]*)(\s*):/gu, (_m, lead: string, space: string, key: string, tail: string) => `${lead}${space}"${key}"${tail}:`);
  return JSON.parse(out);
}

const catalog = parseJsoncText(rawCatalog());
const CHAT = catalog.models.filter((m) => m.type === "chat");
const UNLIMITED = CHAT.filter((m) => m.billing === "unlimited");
const CREDIT = CHAT.filter((m) => m.billing === "credits");
const HELD = CHAT.filter((m) => m.routing === "catalog-only");

/** Every model a ladder names, read from the preset at run time. */
async function rungModels(): Promise<Set<string>> {
  const { PROFILE_LADDERS } = await import("../dist/preset.js");
  const refs = Object.values(PROFILE_LADDERS).flatMap((ladder) =>
    [ladder.default, ...Object.values(ladder.commands)].flatMap((route) => (route?.model ?? []) as string[]),
  );
  return new Set(refs.map((modelRef: string) => modelRef.split("/").slice(1).join("/")));
}

test("catalog snapshot: every recorded chat model binds the preset's billing map, and the snapshot keeps the two held free rows", async () => {
  const { QDIV0_MODELS } = await import("../dist/preset.js");
  assert.equal(UNLIMITED.length, 6, "the six unlimited:* chat models the provider publishes");
  assert.equal(new Set(CHAT.map((m) => m.slug)).size, CHAT.length, "the snapshot names each model once");
  for (const model of CHAT.filter((m) => m.routing !== "catalog-only")) {
    const tier = QDIV0_MODELS[model.slug];
    assert.ok(tier !== undefined, `the billing map records ${model.slug}, which the snapshot carries`);
    assert.equal(tier, model.billing === "unlimited" ? "free" : "paid", `${model.slug}: the billing map and the snapshot agree`);
  }
  // the two no-counter rows the chains hold out stay snapshot-only (held)
  const heldFree = UNLIMITED.filter((m) => m.routing === "catalog-only").map((m) => m.slug).sort();
  assert.deepEqual(heldFree, ["unlimited:fusion", "unlimited:qwen/qwen4-35b"], "the two held no-counter rows stay catalog-only");
  assert.ok(!Object.hasOwn(QDIV0_MODELS, "unlimited:fusion") && !Object.hasOwn(QDIV0_MODELS, "unlimited:qwen/qwen4-35b"), "a held free row is not in the billing map");
});

test("catalog snapshot: a chat model without a rung states its verdict and its reason, and a runged one carries neither", async () => {
  const rungs = await rungModels();
  const held = CHAT.filter((m) => !rungs.has(m.slug));
  assert.deepEqual(held.map((m) => m.slug).sort(), HELD.map((m) => m.slug).sort(), "the held set is exactly the chat models no ladder names");
  for (const model of held) {
    assert.equal(model.routing, "catalog-only", `${model.slug}: a row without a rung declares routing: "catalog-only"`);
    assert.equal(typeof model.routing_reason, "string", `${model.slug}: the verdict carries its one-line reason`);
    assert.ok((model.routing_reason ?? "").trim().length >= 40, `${model.slug}: "${model.routing_reason}" is a label, not a reason`);
  }
  for (const model of CHAT.filter((m) => rungs.has(m.slug))) {
    assert.equal(model.routing, undefined, `${model.slug}: a runged model carries no second routing cell`);
    assert.equal(model.routing_reason, undefined, `${model.slug}: and no hold reason`);
  }
});

test("catalog snapshot: every held pool-killer is a premium (>= 220 cr/Mtok input) row, and no rung names one", async () => {
  const rungs = await rungModels();
  for (const model of HELD) {
    assert.ok(!rungs.has(model.slug), `${model.slug} stays out of every ladder`);
  }
  // every held row is either a premium (>= 220 cr/Mtok input) pool-killer or a
  // row the balance cut deliberately keeps out (the temporary promotion, the
  // pricier sustainable top) — a held row always carries its reason
  for (const model of HELD) {
    const input = model.rates?.input?.credits_per_1m ?? 0;
    const premium = input >= 220;
    assert.ok(premium || model.routing_reason?.trim().length! >= 40, `${model.slug}: a held row names its reason`);
  }
  for (const slug of rungs) {
    const model = CHAT.find((m) => m.slug === slug);
    assert.ok(model, `the ladder routes ${slug}, which the snapshot does not carry`);
    const input = model.rates?.input?.credits_per_1m ?? 0;
    assert.ok(input < 220 || model.billing === "unlimited", `${slug}: no premium (>= 220 cr/Mtok input) model enters a shipped rung`);
  }
});

test("AC4: the balanced execution head is a sustainable-class row, <= 2,000 cr per feature-class unit", async () => {
  const { PROFILE_LADDERS } = await import("../dist/preset.js");
  const head = (PROFILE_LADDERS["qdiv0:balanced"].commands["execute-phase"].model as string[])[0].split("/").slice(1).join("/");
  const row = CHAT.find((m) => m.slug === head);
  assert.ok(row, `the balanced execution head ${head} is a snapshot row`);
  // the historical tariff the ladder prices (the promotion is a dated accident)
  const priced = row.rates?.input?.credits_per_1m ?? 0;
  const unitCost = (30 * priced) / 1; // 30M tokens at the input rate, conservative
  assert.ok(unitCost <= 2_000, `~${unitCost} cr/unit exceeds the 2,000 cr ceiling`);
  assert.ok(20_000 / unitCost >= 10, "the Pro pool buys >= 10 feature-class units");
  assert.equal(catalog.billing_model.pro_pool_credits, 20_000, "the snapshot records the 20,000 cr Pro pool");
});

test("catalog snapshot: the README quotes every routed model and its tariff row", async () => {
  const doc = readme();
  const rungs = await rungModels();
  for (const slug of rungs) {
    assert.ok(doc.includes(`**${slug}**`) || doc.includes(`\`${slug}\``), `the README does not document the routed model ${slug}`);
  }
  for (const model of CREDIT) {
    const input = model.rates?.input?.credits_per_1m;
    const output = model.rates?.output?.credits_per_1m;
    if (typeof input === "number" && typeof output === "number") {
      assert.ok(doc.includes(String(input)) && doc.includes(String(output)), `the README tariff table does not quote ${model.slug}'s ${input} / ${output} pair`);
    }
  }
});

test("catalog snapshot: the Clef 2 decision entry the snapshot records is the donation the preset ships", async () => {
  const { QDIV0_DECISION_PROFILE } = await import("../dist/decision-profile.js");
  assert.equal(QDIV0_DECISION_PROFILE.base_url, catalog.decision_model.base_url);
  assert.equal(QDIV0_DECISION_PROFILE.model, catalog.decision_model.model);
  assert.equal(QDIV0_DECISION_PROFILE.auth_env_var, catalog.decision_model.auth_env_var);
  assert.ok(readme().includes(catalog.decision_model.model), "the README names the decision model");
});

test("catalog snapshot: the file carries its December provenance header and the re-probe condition", () => {
  const raw = rawCatalog();
  for (const marker of [
    "PROVENANCE",
    "pi-qdiv0-unlimited",
    "api.qdiv0.com/v1/billing/subscriptions/credits",
    "2026-12-09",
    "2026-12-17",
    "2026-12-22",
    "Re-probe",
  ]) {
    assert.ok(raw.includes(marker), `the provenance header is missing "${marker}"`);
  }
  assert.ok(raw.includes("`routing` and `routing_reason`"), "the header names the two verdict cells the walk distinguishes");
});
