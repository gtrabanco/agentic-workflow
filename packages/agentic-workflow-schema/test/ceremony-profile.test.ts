/**
 * ceremony-profile.test.mjs — the `ceremony-profile@1` contract (issue #436,
 * unit docs/fix/436-ceremony-profile/).
 *
 * Written red-first: the module did not exist when this corpus landed. It pins
 * the contract the issue names:
 *
 *  - **One versioned grammar.** `ceremony-profile@1` — a contract id, a closed
 *    piece vocabulary, a closed adoption vocabulary, and a list-valued
 *    review-passes piece whose surfaces derive from the published `PASS_NAMES`.
 *  - **Closed vocabularies, refused never read optimistically** (S2/AC1): an
 *    unknown piece, adoption value or review surface is a typed refusal, never
 *    an optimistic read.
 *  - **Absent block is a degradation, never an error** (the doc-provenance S5
 *    pattern): a guide without the block reads as `null` — no profile declared,
 *    every applicable piece keeps the catalog default.
 *  - **Fail-closed on a present-but-wrong block**: an unknown contract version,
 *    a malformed line, a duplicate piece — all typed refusals (S5's anti-gaming
 *    half: nothing silently ignored).
 *  - **Machine-readable substrate for the prune sweep** (S7/AC8): the declared
 *    profile round-trips through a canonical serializer.
 */

import { test } from "node:test";
import assert from "node:assert/strict";

import {
  CEREMONY_PROFILE_CONTRACT_ID,
  CEREMONY_PROFILE_PIECES,
  CEREMONY_PROFILE_ADOPTIONS,
  CEREMONY_REVIEW_SURFACES,
  CEREMONY_PROFILE_REFUSALS,
  PASS_NAMES,
  readCeremonyProfile,
  serializeCeremonyProfile,
} from "../dist/index.js";

const fence = (body: string, marker = "```"): string => `${marker}\n${body}\n${marker}`;

const readProfile = (text: unknown): any => readCeremonyProfile(text as never) as any;

const FULL_BLOCK = fence(
  [
    "ceremony-profile@1",
    "docs-step: paid",
    "captures: discarded",
    "review-passes: a11y, seo",
    "publish-gate: paid",
    "test-policy: discarded",
  ].join("\n"),
);

test("the contract publishes one versioned id and closed, frozen vocabularies", () => {
  assert.equal(CEREMONY_PROFILE_CONTRACT_ID, "ceremony-profile@1");
  assert.deepEqual([...CEREMONY_PROFILE_PIECES], [
    "docs-step",
    "captures",
    "review-passes",
    "publish-gate",
    "test-policy",
    "compressed-lane",
  ]);
  assert.deepEqual([...CEREMONY_PROFILE_ADOPTIONS], ["paid", "discarded"]);
  for (const set of [CEREMONY_PROFILE_PIECES, CEREMONY_PROFILE_ADOPTIONS, CEREMONY_REVIEW_SURFACES, CEREMONY_PROFILE_REFUSALS]) {
    assert.ok(Object.isFrozen(set), "published vocabularies are frozen");
    assert.ok(set.length > 0);
  }
});

test("the review-passes surface set derives from PASS_NAMES (classify is internal machinery)", () => {
  assert.deepEqual(
    [...CEREMONY_REVIEW_SURFACES],
    [...new Set(PASS_NAMES.filter((name) => name !== "classify").map((name) => name.replace(/^review-/, "")))],
  );
});

test("a valid block parses to the declared adoption map and paid surfaces", () => {
  const result = readProfile(FULL_BLOCK);
  assert.equal(result.ok, true);
  if (!result.ok) return;
  assert.equal(result.profile.contract, "ceremony-profile@1");
  assert.deepEqual(result.profile.adoption, {
    "docs-step": "paid",
    captures: "discarded",
    "publish-gate": "paid",
    "test-policy": "discarded",
  });
  assert.deepEqual(result.profile.reviewPasses, ["a11y", "seo"]);
});

test("an absent block is a degradation, never an error (null, no refusals)", () => {
  assert.equal(readProfile("no block here\n\n```text\nplain\n```\n"), null);
  assert.equal(readProfile(""), null);
});

test("a block with no declarations is valid: every piece keeps the catalog default", () => {
  const result = readProfile(fence("ceremony-profile@1"));
  assert.equal(result.ok, true);
  if (!result.ok) return;
  assert.deepEqual(result.profile.adoption, {});
  assert.equal(result.profile.reviewPasses, null);
});

test("an unknown contract version is a typed refusal, never silently ignored", () => {
  const result = readProfile(fence("ceremony-profile@2\ndocs-step: paid"));
  assert.equal(result.ok, false);
  if (result.ok) return;
  assert.deepEqual(result.refusals.map((r: any) => r.reason), ["bad-contract-id"]);
});

test("unknown piece, adoption value and surface are refused, never read optimistically", () => {
  for (const [body, reason] of [
    ["tool-pass: paid", "unknown-piece"],
    ["docs-step: always", "unknown-adoption"],
    ["review-passes: a11y, smell", "unknown-review-surface"],
  ]) {
    const result = readProfile(fence(`ceremony-profile@1\n${body}`));
    assert.equal(result.ok, false, body);
    if (result.ok) continue;
    assert.deepEqual(result.refusals.map((r: any) => r.reason), [reason], body);
  }
});

test("a malformed line and a duplicate piece are typed refusals", () => {
  for (const [body, reason] of [
    ["docs-step paid", "malformed-line"],
    ["docs-step: paid\ndocs-step: discarded", "duplicate-piece"],
  ]) {
    const result = readProfile(fence(`ceremony-profile@1\n${body}`));
    assert.equal(result.ok, false, body);
    if (result.ok) continue;
    assert.deepEqual(result.refusals.map((r: any) => r.reason), [reason], body);
  }
});

test("review-passes: none discards every surface; an empty value is refused", () => {
  const none = readProfile(fence("ceremony-profile@1\nreview-passes: none"));
  assert.equal(none.ok, true);
  if (none.ok) assert.deepEqual(none.profile.reviewPasses, []);

  const empty = readProfile(fence("ceremony-profile@1\nreview-passes:"));
  assert.equal(empty.ok, false);
  if (!empty.ok) assert.deepEqual(empty.refusals.map((r: any) => r.reason), ["empty-review-passes"]);
});

test("blank and comment lines among valid declarations are ignored, not refusals", () => {
  const result = readProfile(fence("ceremony-profile@1\ndocs-step: paid\n\n# a comment\ncaptures: paid"));
  assert.equal(result.ok, true);
});

test("every published refusal is reachable — the vocabulary carries no phantom value", () => {
  const corpus = {
    "bad-contract-id": "ceremony-profile@2\ndocs-step: paid",
    "malformed-line": "ceremony-profile@1\ndocs-step paid",
    "unknown-piece": "ceremony-profile@1\ntool-pass: paid",
    "duplicate-piece": "ceremony-profile@1\ndocs-step: paid\ndocs-step: discarded",
    "unknown-adoption": "ceremony-profile@1\ndocs-step: always",
    "unknown-review-surface": "ceremony-profile@1\nreview-passes: a11y, smell",
    "empty-review-passes": "ceremony-profile@1\nreview-passes:",
    "unknown-capability": "ceremony-profile@1\nmodel-capability: colossal",
    "empty-capability": "ceremony-profile@1\nreviewer-capability: ",
  };
  const produced = new Set();
  for (const [reason, body] of Object.entries(corpus)) {
    const result = readProfile(fence(body));
    assert.ok(result !== null && !result.ok, `${reason}: the corpus input must be refused`);
    if (result === null || result.ok) continue;
    assert.ok(
      result.refusals.some((refusal: any) => refusal.reason === reason),
      `${reason}: its corpus input produced ${result.refusals.map((refusal: any) => refusal.reason).join(",")}`,
    );
    for (const refusal of result.refusals as Array<{ reason: string }>) produced.add(refusal.reason);
  }
  for (const reason of CEREMONY_PROFILE_REFUSALS) {
    assert.ok(produced.has(reason), `published refusal ${reason} is unreachable — no input produces it`);
  }
  for (const reason of produced) {
    assert.ok((CEREMONY_PROFILE_REFUSALS as readonly string[]).includes(reason as string), `emitted refusal ${reason} is not published`);
  }
});

test("the parser reads the FIRST profile block only and skips foreign fences", () => {
  const doc = [
    "```json",
    '{"not":"a profile"}',
    "```",
    FULL_BLOCK,
    fence("ceremony-profile@2\ndocs-step: paid"),
  ].join("\n");
  const result = readProfile(doc);
  assert.equal(result.ok, true);
  if (result.ok) assert.deepEqual(result.profile.reviewPasses, ["a11y", "seo"]);
});

test("the profile round-trips through the canonical serializer", () => {
  const result = readProfile(FULL_BLOCK);
  assert.equal(result.ok, true);
  if (!result.ok) return;
  const serialized = serializeCeremonyProfile(result.profile);
  const reparsed = readProfile(fence(`${CEREMONY_PROFILE_CONTRACT_ID}\n${serialized}`));
  assert.equal(reparsed.ok, true);
  if (!reparsed.ok) return;
  assert.deepEqual(reparsed.profile.adoption, result.profile.adoption);
  assert.deepEqual(reparsed.profile.reviewPasses, result.profile.reviewPasses);
});

test("the serializer emits pieces in the closed order and names none for empty passes", () => {
  const result = readProfile(FULL_BLOCK);
  assert.equal(result.ok, true);
  if (!result.ok) return;
  const lines = serializeCeremonyProfile(result.profile).split("\n");
  assert.deepEqual(lines, [
    "docs-step: paid",
    "captures: discarded",
    "review-passes: a11y, seo",
    "publish-gate: paid",
    "test-policy: discarded",
  ]);
  const none = readProfile(fence("ceremony-profile@1\nreview-passes: none"));
  assert.equal(none.ok, true);
  if (none.ok) assert.equal(serializeCeremonyProfile(none.profile), "review-passes: none");
});
