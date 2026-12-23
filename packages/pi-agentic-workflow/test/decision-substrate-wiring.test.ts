#!/usr/bin/env node
// test-obligation: protects=packages/pi-agentic-workflow/README.md,packages/pi-agentic-workflow/src/extension/runner-subcommands.generated.ts,packages/pi-agentic-workflow/src/config/load.ts obligations=contract,distribution-contract,convention

/**
 * decision-substrate-wiring.test.ts — the pi package's half of issue #444
 * (unit `444-decision-substrate`, task P5): expose the crate's decision-model
 * producer without ever naming a provider, and without adding a console
 * section the config file already owns.
 *
 * Four rules:
 *
 *   1. The generated runner-subcommands leaf carries the crate's `signal`
 *      subcommand, and the leaf is still exactly the generator's rendering
 *      (a crate producer that skips the leaf is refused here by name);
 *   2. The README states the ND1 rule as one provider-neutral provenance row:
 *      a consumer resolves its decision provider facts through the producer
 *      CLI, never through provider ids — and the section that carries it
 *      names no vendor, model or provider id;
 *   3. The settings console gains no `decisions` section: the console source
 *      and its view name no such section, and the resolved base config the
 *      console reads (BASE_CONFIG_SECTIONS over empty scopes) carries the
 *      `decisions` section untouched — `provider: null`, every consumer off;
 *   4. The package's own vendor-neutral lock-in gate stays green over the new
 *      README text.
 *
 * Run: `bun test packages/pi-agentic-workflow/test/decision-substrate-wiring.test.ts`
 */

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const PKG_DIR = join(dirname(fileURLToPath(import.meta.url)), "..");
const README = join(PKG_DIR, "README.md");

/** The README heading this unit owns — the provider-neutral row lives there. */
const HEADING = "## Decision-model adapter (optional, config-file only)";

/** Look up one heading's section: the lines after the heading up to the next
 *  heading of the same or a higher level. */
function sectionOf(markdown: string, heading: string): string | null {
  const lines = markdown.split("\n");
  const start = lines.findIndex((line) => line.trim() === heading);
  if (start === -1) return null;
  const collected: string[] = [];
  for (let i = start + 1; i < lines.length; i += 1) {
    if (/^#{1,2} /u.test(lines[i])) break;
    collected.push(lines[i]);
  }
  return collected.join("\n");
}

test("#444 P5: the generated runner-subcommands leaf carries the crate's signal producer", async () => {
  const { PUBLISHED_RUNNER_SUBCOMMANDS } = await import(
    "../dist/extension/runner-subcommands.generated.js"
  );
  const names: readonly string[] = PUBLISHED_RUNNER_SUBCOMMANDS;
  assert.ok(names.includes("signal"), "the leaf names the `signal` producer subcommand");
  assert.ok(names.includes("workflow-status"), "the leaf is the full registry projection, not a stub");
});

test("#444 P5: the leaf stays the generator's own output (no hand edit, no stale name)", async () => {
  const { loadPublishedNames, renderLeaf } = await import("../scripts/runner-subcommands.ts");
  const published = await loadPublishedNames();
  const committed = readFileSync(join(PKG_DIR, "src", "extension", "runner-subcommands.generated.ts"), "utf8");
  assert.equal(committed, renderLeaf(published), "the committed leaf differs from the generator's rendering");
  assert.ok(published.includes("signal"), "the published registry carries `signal`");
});

test("#444 P5: the README carries the provider-neutral producer row (ND1 — facts via the CLI, never provider ids)", () => {
  const markdown = readFileSync(README, "utf8");
  const section = sectionOf(markdown, HEADING);
  assert.ok(section !== null, `the README has the section "${HEADING}"`);
  const body = section as string;
  assert.match(body, /runner signal run/u, "the row names the `signal run` invocation");
  assert.match(body, /runner signal explain/u, "the row names the `signal explain` invocation");
  assert.match(body, /\.agentic-workflow\/decisions\//u, "the row names the template tree");
  assert.match(body, /decisions/u, "the row names the `decisions` config section");
  assert.match(body, /audit\.jsonl/u, "the row names the decision audit log");
  assert.match(body, /fail-closed|fail closed|unconfigured/u, "the row states the fail-closed posture");
  assert.match(body, /never (names|spells) (a|any) provider/iu, "the row carries the ND1 provider-neutral rule");
});

test("#444 P5: that README section names no vendor, model or provider id (ND1)", () => {
  const section = sectionOf(readFileSync(README, "utf8"), HEADING);
  assert.ok(section !== null);
  const body = section as string;
  const providerNames = /qwen|gemma|glm|deepseek|mimo|\bnan\b|openai|anthropic|gemini|clef|jev/iu;
  assert.equal(body.match(providerNames), null, "no provider or model id in the decision-substrate row");
});

test("#444 P5: the settings console gains no decisions section (config-file-managed, default off)", () => {
  const consoleSource = readFileSync(join(PKG_DIR, "src", "settings", "console.ts"), "utf8");
  const viewSource = readFileSync(join(PKG_DIR, "src", "settings", "view.ts"), "utf8");
  assert.doesNotMatch(consoleSource, /["'`]decisions["'`]/u, "the console never names a decisions section");
  assert.doesNotMatch(viewSource, /\bdecisions\b/u, "the merged-config view never renders a decisions row");
});

test("#444 P5: the resolved base config the console reads keeps the decisions section fail-closed", async () => {
  const schema = await import("@gtrabanco/agentic-workflow-schema");
  const resolved = schema.resolveConfigDocuments({
    sections: schema.BASE_CONFIG_SECTIONS,
    global: {},
    project: {},
  }).config as Record<string, unknown>;
  assert.ok("decisions" in resolved, "the base config carries the decisions section");
  assert.deepEqual(resolved.decisions, { provider: null, consumers: {} }, "provider null, every consumer off");
});
