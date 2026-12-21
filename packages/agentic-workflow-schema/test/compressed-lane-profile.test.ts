#!/usr/bin/env node
// test-obligation: protects=packages/agentic-workflow-schema/src/ceremony-profile.ts obligations=contract,failure-path

/**
 * compressed-lane-profile.test.mjs — slice 2 (#827 S6): the `ceremony-profile@1`
 * slot the compressed-lane pieces map to.
 *
 * Written red-first: the `compressed-lane` piece did not exist in the closed
 * piece vocabulary when this corpus landed. It pins the slot's contract:
 *
 *  - **The slot is a piece.** `CEREMONY_PROFILE_PIECES` carries `compressed-lane`
 *    — the one adoption slot the compressed-lane pieces (`compressed-lane@1`'s
 *    grammar rows) map to; last in the closed order, so the canonical
 *    serializer emits it after the five shipped pieces.
 *  - **Adoption is opt-in.** `compressed-lane: paid` opts the charter into the
 *    modulation; `compressed-lane: discarded` and an undeclared slot keep the
 *    full `standard` ceremony — an existing install that never declared the
 *    slot sees no behaviour change.
 *  - **Closed vocabularies, refused never read optimistically.** A value
 *    outside the adoption set is a typed `unknown-adoption` refusal, a repeated
 *    slot a `duplicate-piece` refusal — exactly like every scalar piece.
 *  - **Round-trip.** The canonical serializer emits the slot in the closed
 *    piece order and `readCeremonyProfile` reads it back.
 */

import { test } from "node:test";
import assert from "node:assert/strict";

import {
  CEREMONY_PROFILE_ADOPTIONS,
  CEREMONY_PROFILE_PIECES,
  readCeremonyProfile,
  serializeCeremonyProfile,
} from "../dist/index.js";

const fence = (body: string, marker = "```"): string => `${marker}\n${body}\n${marker}`;

const block = (line: string): string => fence(`ceremony-profile@1\n${line}`);

test("the piece vocabulary carries the compressed-lane slot, last in the closed order", () => {
  assert.deepEqual([...CEREMONY_PROFILE_PIECES], [
    "docs-step",
    "captures",
    "review-passes",
    "publish-gate",
    "test-policy",
    "compressed-lane",
  ]);
  assert.ok(Object.isFrozen(CEREMONY_PROFILE_PIECES), "the published piece set stays frozen");
});

test("compressed-lane: paid opts the charter into the modulation", () => {
  const result = readCeremonyProfile(block("compressed-lane: paid"))!;
  assert.equal(result.ok, true);
  if (!result.ok) return;
  assert.equal(result.profile.adoption["compressed-lane"], "paid");
  assert.ok((CEREMONY_PROFILE_ADOPTIONS as readonly string[]).includes("paid"));
});

test("compressed-lane: discarded is the full ceremony, and an undeclared slot keeps today's behaviour", () => {
  const discarded = readCeremonyProfile(block("compressed-lane: discarded"))!;
  assert.equal(discarded.ok, true);
  if (discarded.ok) assert.equal(discarded.profile.adoption["compressed-lane"], "discarded");
  const undeclared = readCeremonyProfile(block("docs-step: paid"))!;
  assert.equal(undeclared.ok, true);
  if (undeclared.ok) assert.equal("compressed-lane" in undeclared.profile.adoption, false);
});

test("a compressed-lane adoption value outside the closed set is a typed refusal", () => {
  const bad = readCeremonyProfile(block("compressed-lane: always"))!;
  assert.equal(bad.ok, false);
  if (!bad.ok) assert.deepEqual(bad.refusals.map((r) => r.reason), ["unknown-adoption"]);
  const twice = readCeremonyProfile(block("compressed-lane: paid\ncompressed-lane: discarded"))!;
  assert.equal(twice.ok, false);
  if (!twice.ok) assert.deepEqual(twice.refusals.map((r: any) => r.reason), ["duplicate-piece"]);
});

test("the serializer emits compressed-lane in the closed piece order and round-trips", () => {
  const parsed = readCeremonyProfile(block("test-policy: paid\ncompressed-lane: paid"))!;
  assert.equal(parsed.ok, true);
  if (!parsed.ok) return;
  const serialized = serializeCeremonyProfile(parsed.profile);
  assert.deepEqual(serialized.split("\n"), ["test-policy: paid", "compressed-lane: paid"]);
  const reparsed = readCeremonyProfile(block(serialized))!;
  assert.equal(reparsed.ok, true);
  if (reparsed.ok) assert.equal(reparsed.profile.adoption["compressed-lane"], "paid");
});
