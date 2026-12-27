// test-obligation: protects=packages/pi-qdiv0-agentic-workflow/README.md,packages/pi-qdiv0-agentic-workflow/catalog/qdiv0-catalog-2026-12.jsonc obligations=contract,convention
// docs-parity.test.ts — the companion README is the human-facing source of
// truth for the preset, and this suite pins it against the preset data in
// both directions (the mirror of the nan companion's docs-parity suite).

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

import { PROFILE_LADDERS, PROFILES } from "../dist/preset.js";

const readme = () => readFileSync(new URL("../README.md", import.meta.url), "utf8");

test("parity: every model any profile routes to is documented in the companion README", () => {
  const doc = readme();
  const routed = new Set(
    Object.values(PROFILE_LADDERS).flatMap((ladder) =>
      [ladder.default, ...Object.values(ladder.commands)].flatMap((route) => route?.model ?? []),
    ),
  );
  assert.ok(routed.size >= 6, `expected the two profiles to route several models, got: ${[...routed]}`);
  for (const modelRef of routed) {
    const id = modelRef.split("/").slice(1).join("/");
    assert.ok(doc.includes(`**${id}**`) || doc.includes(`\`${id}\``), `the companion README does not document \`${id}\``);
  }
});

test("parity: the README names both profiles in the preset's order", () => {
  const doc = readme();
  const order = [...doc.matchAll(/\bqdiv0:(balanced|unlimited)\b/gu)].map((m) => m[0]);
  const firstSeen: string[] = [];
  for (const name of order) if (!firstSeen.includes(name)) firstSeen.push(name);
  assert.deepEqual(firstSeen.slice(0, 2), [...PROFILES], "the README introduces the profiles in the preset's order");
});

test("parity: the README states the balanced default and the free unlimited posture", () => {
  const doc = readme();
  assert.match(doc, /`qdiv0:balanced` is the default posture/iu, "the README names qdiv0:balanced as the default");
  assert.match(doc, /`qdiv0:unlimited`/u, "and documents the qdiv0:unlimited posture");
  assert.match(doc, /qdiv0:/u, "profile ids carry the provider namespace");
});
