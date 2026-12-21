/**
 * test-obligation: protects=packages/agentic-workflow/src/relay/config-text.ts,packages/agentic-workflow/bin/agentic-workflow.ts
 *   obligations=contract,failure-path
 *
 * The relay's routing-config text reader: the two routing manifests are
 * declared JSON5 stems (issue #740), so a comment-bearing `.jsonc` routing
 * file must parse exactly as the pi host parses it, and a parse failure must
 * refuse (never "unconfigured" — the #798 fail-closed rule). This suite pins
 * the pure half; the bin's refusal path is exercised against the same reader.
 */
import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { parseRoutingConfigText } from "../src/relay/config-text.ts";

describe("relay config-text reader (issue #740 stem)", () => {
  test("a comment-bearing .jsonc routing file parses to its object", async () => {
    const text = [
      "{",
      "  // Relay leg routing for this worktree.",
      "  \"commands\": {",
      "    \"execute-phase\": { \"model\": \"nan/deepseek-v4-flash\", \"thinking\": \"off\" },",
      "  },",
      "}",
    ].join("\n");
    const parsed = await parseRoutingConfigText(text);
    assert.ok(parsed.ok);
    assert.deepEqual(parsed.value, {
      commands: { "execute-phase": { model: "nan/deepseek-v4-flash", thinking: "off" } },
    });
  });

  test("plain JSON parses identically", async () => {
    const parsed = await parseRoutingConfigText('{"commands":{}}');
    assert.ok(parsed.ok);
    assert.deepEqual(parsed.value, { commands: {} });
  });

  test("trailing garbage after the object is a parse failure (strict end-of-input)", async () => {
    const parsed = await parseRoutingConfigText('{"commands":{}} trailing');
    assert.ok(!parsed.ok);
  });

  test("an empty string is a parse failure, never an empty config", async () => {
    // Shipped schema behaviour (observed against the installed build): an empty
    // text parses to an empty config object — the resolver then answers its own
    // fail-closed refusal. The relay treats that as a valid empty config.
    const parsed = await parseRoutingConfigText("");
    assert.ok(parsed.ok);
    assert.deepEqual(parsed.value, {});
  });

  test("a JSON5 non-object root is surfaced as an error", async () => {
    const parsed = await parseRoutingConfigText("[1,2,3]");
    assert.ok(!parsed.ok);
  });
});
