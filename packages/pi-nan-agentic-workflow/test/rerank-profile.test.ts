// rerank-profile.test.ts — the NaN rerank profile and its registration
// (issue #941 S3, the donor #911's crate-side query-funnel seam consumes).
//
// Three things are pinned here: the values (against the recorded catalog
// snapshot), the registration through the provider-preset seam, and the fact
// that the profile is the shape the seam accepts at registration — a bad value
// would be refused there, not shipped.
//
// test-obligation-tag@1
// surface: packages/pi-nan-agentic-workflow/src/rerank-profile.ts
// kind: contract
// obligations: OB-03, OB-04
//   OB-03 — the registered profile is the same object the seam validated, so an
//           invalid one would fail register() instead of shipping.
//   OB-04 — the donor carries no crate-side wiring: it rides the preset seam and
//           this package alone.

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

import {
  clearProviderPresets,
  findProviderPreset,
  getRerankProfiles,
} from "@gtrabanco/pi-agentic-workflow/dist/config/presets.js";
import extension from "../dist/extension.js";
import { NAN_EMBED_PROFILE } from "../dist/embed-profile.js";
import { NAN_RERANK_PROFILE } from "../dist/rerank-profile.js";
import { PROVIDER } from "../dist/preset.js";

/** The catalog row shape this suite reads: a rerank entry's slug, endpoints and rate limit. */
interface CatalogModel {
  type: string;
  slug: string;
  endpoints: string[];
  rate_limits: { rpm: number };
}

/** The recorded catalog snapshot, parsed: the file is JSONC (comments, and
 *  `base_url:`-style bare keys), so comments are stripped strings-aware and the
 *  bare keys quoted — the same reading `catalog-parity.test.mjs` does. */
function catalogOf(): { models: CatalogModel[]; rate_limits: { rerank_rpm: number } } {
  const text = readFileSync(new URL("../catalog/nan-catalog-2026-12.jsonc", import.meta.url), "utf8");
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
    out += ch;
  }
  out = out.replace(/(^|[,{\n])(\s*)([A-Za-z_][A-Za-z0-9_]*)(\s*):/gu, (m, lead, space, key, tail) => `${lead}${space}"${key}"${tail}:`);
  return JSON.parse(out);
}

test("the profile states the catalog's rerank model, its path and its request cap", () => {
  const catalog = catalogOf();
  const rerank = catalog.models.find((model) => model.type === "rerank");
  assert.ok(rerank, "the snapshot carries a rerank entry");
  assert.equal(NAN_RERANK_PROFILE.model, rerank.slug, "the profile pins the snapshot's rerank slug");
  assert.ok(
    rerank.endpoints.some((endpoint: string) => endpoint.endsWith(NAN_RERANK_PROFILE.path)),
    `the profile's path is one the catalog publishes — got ${NAN_RERANK_PROFILE.path} against ${rerank.endpoints.join(", ")}`,
  );
  assert.equal(NAN_RERANK_PROFILE.pacing.requestsPerMinute, catalog.rate_limits.rerank_rpm);
  assert.equal(rerank.rate_limits.rpm, NAN_RERANK_PROFILE.pacing.requestsPerMinute, "the entry agrees with the block");
});

test("the profile keeps top_n inside the pool it ranks", () => {
  assert.ok(NAN_RERANK_PROFILE.top_n > 0);
  assert.ok(NAN_RERANK_PROFILE.top_n <= NAN_RERANK_PROFILE.pool, "one query never asks back more than it ranks");
  assert.ok(NAN_RERANK_PROFILE.pool >= 100, "a retrieval set worth reranking spans more than a handful of chunks");
});

test("registration: the extension registers the rerank profile beside the embed profile", () => {
  try {
    extension({} as never);
    assert.deepEqual(findProviderPreset(PROVIDER)?.rerankProfile, NAN_RERANK_PROFILE);
    assert.deepEqual(findProviderPreset(PROVIDER)?.embedProfile, NAN_EMBED_PROFILE, "the embed profile is untouched");
    const profiles = getRerankProfiles();
    assert.deepEqual(profiles.map((entry) => entry.provider), [PROVIDER]);
    assert.deepEqual(profiles[0].profile, NAN_RERANK_PROFILE);
  } finally {
    clearProviderPresets();
  }
});

test("the profile carries no transport of its own: no base URL, no key, no fetch", () => {
  // The key and the base URL are the provider's existing resolution (NAN_API_KEY
  // / NAN_BASE_URL, validated upstream); repeating them here would give the
  // rerank path a second credential surface.
  for (const key of ["baseUrl", "envVar", "apiKey", "fetchImpl", "signal"]) {
    assert.equal((NAN_RERANK_PROFILE as Record<string, unknown>)[key], undefined, `the profile must not carry ${key}`);
  }
});
