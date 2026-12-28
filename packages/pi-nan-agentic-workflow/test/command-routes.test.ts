// command-routes.test.ts — the consented materialization of the relay tier
// routes (fix #873, S8).
//
// A preset-only install has no `commands.*` entry, so the Relay's tier
// resolution (`resolveTierReference`, the crate's fail-closed chain) answers
// "not configured" on a perfectly healthy preset. This surface writes the two
// routes the resolver reads — `commands.execute-phase` (cheap) and
// `commands.review-change` (strong) — from the selected posture's ladder, and it
// writes only what the operator's config leaves absent. Every case here is a
// fixture under a temporary directory: no case touches this repository's config.

import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { PROFILE_LADDERS } from "../dist/preset.js";
import {
  RELAY_TIER_COMMANDS,
  CommandRouteRefusal,
  planCommandRouteMaterialization,
  applyCommandRouteMaterialization,
  createCommandRoutesHandler,
} from "../dist/command-routes.js";

const tempRoot = () => mkdtempSync(join(tmpdir(), "nan-command-routes-"));

function fixture({ project, global }: { project?: string; global?: string } = {}) {
  const root = tempRoot();
  const cwd = join(root, "project");
  const agentDir = join(root, "agent");
  mkdirSync(join(cwd, ".pi"), { recursive: true });
  mkdirSync(agentDir, { recursive: true });
  if (project !== undefined) writeFileSync(join(cwd, ".pi", "pi-agentic-workflow.json5"), project);
  if (global !== undefined) writeFileSync(join(agentDir, "pi-agentic-workflow.json"), global);
  return { root, cwd, agentDir, cleanup: () => rmSync(root, { recursive: true, force: true }) };
}

const projectPath = (cwd: string): string => join(cwd, ".pi", "pi-agentic-workflow.json5");

test("the tier commands are the crate's own two routes", () => {
  assert.deepEqual({ ...RELAY_TIER_COMMANDS }, { cheap: "execute-phase", strong: "review-change" });
});

test("plan: an empty project gains both routes from the balanced default", () => {
  const f = fixture();
  try {
    const plan = planCommandRouteMaterialization({ cwd: f.cwd, agentDir: f.agentDir, projectTrusted: true });
    assert.equal(plan.path, projectPath(f.cwd), "the write lands in the project's pi-agentic-workflow stem");
    assert.equal(plan.exists, false);
    assert.deepEqual(plan.fills.map((fill) => fill.command), ["execute-phase", "review-change"]);
    for (const fill of plan.fills) {
      assert.deepEqual(fill.keys, ["model", "thinking"], `${fill.command}: both keys are absent`);
    }
    const cheap = plan.fills.find((fill) => fill.command === "execute-phase");
    assert.deepEqual(cheap?.route.model, PROFILE_LADDERS["nan:balanced"].commands["execute-phase"].model);
    const strong = plan.fills.find((fill) => fill.command === "review-change");
    assert.deepEqual(strong?.route.model, PROFILE_LADDERS["nan:balanced"].commands["review-change"].model);
  } finally {
    f.cleanup();
  }
});

test("apply: writes the plan, and a second plan has nothing left to fill", () => {
  const f = fixture();
  try {
    const receipt = applyCommandRouteMaterialization({ cwd: f.cwd, agentDir: f.agentDir, projectTrusted: true });
    assert.equal(receipt.written, true);
    assert.equal(receipt.backup, null, "a file that did not exist needs no backup");
    const written = JSON.parse(readFileSync(projectPath(f.cwd), "utf8"));
    assert.deepEqual(written.commands["execute-phase"].model, PROFILE_LADDERS["nan:balanced"].commands["execute-phase"].model);
    assert.deepEqual(written.commands["review-change"].model, PROFILE_LADDERS["nan:balanced"].commands["review-change"].model);
    const again = planCommandRouteMaterialization({ cwd: f.cwd, agentDir: f.agentDir, projectTrusted: true });
    assert.deepEqual(again.fills, [], "idempotent: every key is present after the first write");
  } finally {
    f.cleanup();
  }
});

test("precedence: a user-written key survives, per key, and its sibling still fills", () => {
  const f = fixture({ project: '{ "commands": { "execute-phase": { "model": "nan/hy4" } } }\n' });
  try {
    const plan = planCommandRouteMaterialization({ cwd: f.cwd, agentDir: f.agentDir, projectTrusted: true });
    const cheap = plan.fills.find((fill) => fill.command === "execute-phase");
    assert.deepEqual(cheap?.keys, ["thinking"], "the operator's model is the instruction; only thinking is absent");
    assert.deepEqual(
      plan.kept.filter((row) => row.command === "execute-phase").map((row) => `${row.scope}:${row.key}`),
      ["project:model"],
    );
    const receipt = applyCommandRouteMaterialization({ cwd: f.cwd, agentDir: f.agentDir, projectTrusted: true });
    assert.equal(receipt.written, true);
    assert.ok(
      typeof receipt.backup === "string" && receipt.backup.startsWith(`${projectPath(f.cwd)}.bak-`) && existsSync(receipt.backup),
      "an existing file is backed up before the write",
    );
    const written = JSON.parse(readFileSync(projectPath(f.cwd), "utf8"));
    assert.equal(written.commands["execute-phase"].model, "nan/hy4", "the user value is never rewritten");
    assert.deepEqual(written.commands["execute-phase"].thinking, PROFILE_LADDERS["nan:balanced"].commands["execute-phase"].thinking);
  } finally {
    f.cleanup();
  }
});

test("precedence: a global value is the operator's instruction too, so it is never shadowed by a fill", () => {
  const f = fixture({ global: '{ "commands": { "review-change": { "thinking": "high" } } }\n' });
  try {
    const plan = planCommandRouteMaterialization({ cwd: f.cwd, agentDir: f.agentDir, projectTrusted: true });
    const strong = plan.fills.find((fill) => fill.command === "review-change");
    assert.deepEqual(strong?.keys, ["model"], "the global thinking value wins and stays absent from the project write");
    assert.deepEqual(
      plan.kept.filter((row) => row.command === "review-change").map((row) => `${row.scope}:${row.key}`),
      ["global:thinking"],
    );
  } finally {
    f.cleanup();
  }
});

test("the selected posture decides the rungs, including an ordered selection's first entry", () => {
  const f = fixture();
  try {
    const balanced = planCommandRouteMaterialization({
      cwd: f.cwd,
      agentDir: f.agentDir,
      projectTrusted: true,
      profile: "nan:balanced",
    });
    assert.equal((balanced.fills[0]?.route.model as string[])[0], (PROFILE_LADDERS["nan:balanced"].commands["execute-phase"].model as string[])[0]);
    const ordered = planCommandRouteMaterialization({
      cwd: f.cwd,
      agentDir: f.agentDir,
      projectTrusted: true,
      profile: ["nan:quality", "nan:economy"],
    });
    assert.deepEqual(ordered.fills[0].route.model, PROFILE_LADDERS["nan:quality"].commands["execute-phase"].model);
  } finally {
    f.cleanup();
  }
});

test("refusals: an unparseable or malformed config, and an untrusted project, write nothing", () => {
  const broken = fixture({ project: "{ commands: oops\n" });
  try {
    assert.throws(
      () => planCommandRouteMaterialization({ cwd: broken.cwd, agentDir: broken.agentDir, projectTrusted: true }),
      (error) =>
        error instanceof CommandRouteRefusal &&
        error.reason === "unparseable-config" &&
        error.message.includes("pi-agentic-workflow.json5") &&
        !existsSync(`${projectPath(broken.cwd)}.bak-`),
      "a present-but-broken file is refused by name",
    );
  } finally {
    broken.cleanup();
  }

  const malformed = fixture({ project: '{ "commands": ["not-an-object"] }\n' });
  try {
    assert.throws(
      () => planCommandRouteMaterialization({ cwd: malformed.cwd, agentDir: malformed.agentDir, projectTrusted: true }),
      (error) => error instanceof CommandRouteRefusal && error.reason === "malformed-commands",
    );
  } finally {
    malformed.cleanup();
  }

  const untrusted = fixture();
  try {
    assert.throws(
      () =>
        applyCommandRouteMaterialization({ cwd: untrusted.cwd, agentDir: untrusted.agentDir, projectTrusted: false }),
      (error) => error instanceof CommandRouteRefusal && error.reason === "untrusted-project",
    );
    assert.equal(existsSync(projectPath(untrusted.cwd)), false, "nothing is created for an untrusted project");
  } finally {
    untrusted.cleanup();
  }
});

// ── The command handler ─────────────────────────────────────────────────

const ui = () => {
  const lines: string[] = [];
  return {
    lines,
    notify: (message: string) => lines.push(message),
    confirm: async () => true,
  };
};

const loaded = (config: Record<string, unknown> = {}) => ({ ok: true, config, problems: [] }) as unknown as never;

test("handler: a decline writes nothing; a confirmation writes and reports the receipt", async () => {
  const f = fixture();
  try {
    const declinedUi = { ...ui(), confirm: async () => false };
    const handler = createCommandRoutesHandler({ agentDir: f.agentDir, loadConfig: () => loaded() });
    await handler("", { cwd: f.cwd, isProjectTrusted: () => true, ui: declinedUi });
    assert.equal(existsSync(projectPath(f.cwd)), false, "a declined confirmation writes nothing");
    assert.ok(declinedUi.lines.some((line) => /nothing was written/iu.test(line)), "the decline is reported");

    const acceptedUi = ui();
    const written = createCommandRoutesHandler({ agentDir: f.agentDir, loadConfig: () => loaded({ presetProfile: "nan:balanced" }) });
    await written("", { cwd: f.cwd, isProjectTrusted: () => true, ui: acceptedUi });
    assert.equal(existsSync(projectPath(f.cwd)), true, "the accepted confirmation writes");
    assert.ok(acceptedUi.lines.some((line) => /wrote/iu.test(line)), "the receipt is reported");
    const config = JSON.parse(readFileSync(projectPath(f.cwd), "utf8"));
    assert.equal(config.commands["execute-phase"].model[0], "nan/deepseek-v4-flash");
  } finally {
    f.cleanup();
  }
});

test("handler: an untrusted project and a broken config are refused through the UI, never written", async () => {
  const untrusted = fixture();
  try {
    const untrustedUi = ui();
    const handler = createCommandRoutesHandler({ agentDir: untrusted.agentDir, loadConfig: () => loaded() });
    await handler("", { cwd: untrusted.cwd, isProjectTrusted: () => false, ui: untrustedUi });
    assert.equal(existsSync(projectPath(untrusted.cwd)), false);
    assert.ok(untrustedUi.lines.some((line) => /untrusted|trust/iu.test(line)), "the refusal is reported");
  } finally {
    untrusted.cleanup();
  }

  const broken = fixture({ project: "{ nope\n" });
  try {
    const brokenUi = ui();
    const handler = createCommandRoutesHandler({ agentDir: broken.agentDir, loadConfig: () => loaded() });
    await handler("", { cwd: broken.cwd, isProjectTrusted: () => true, ui: brokenUi });
    assert.ok(brokenUi.lines.some((line) => /not a valid config|refus|unparse/u.test(line)), "the parse refusal is reported");
    assert.equal(readFileSync(projectPath(broken.cwd), "utf8"), "{ nope\n", "the file is byte-identical");
  } finally {
    broken.cleanup();
  }
});

// ── The relay chain the write feeds (cross-package) ──────────────────────
//
// The crate owns the resolver; this case imports it from source so the claim
// "a preset-only install resolves after the consented materialization" is
// proven against the real reader, not a restatement of it. The published
// package installs without the sibling crate, so the case skips when the
// monorepo source is absent — the write's own contract is covered above.

const resolveSource = new URL("../../agentic-workflow/src/passes/resolve.ts", import.meta.url);

test("relay: after the materialization the crate's resolver answers both tiers", async (t) => {
  if (!existsSync(resolveSource)) {
    t.skip("the sibling crate source is not present in this install");
    return;
  }
  const { resolveTierReference } = await import(resolveSource.href) as { resolveTierReference: (input: { tier: string; projectText: string }) => { model?: string; source?: string; thinking?: string } };
  const f = fixture();
  try {
    applyCommandRouteMaterialization({ cwd: f.cwd, agentDir: f.agentDir, projectTrusted: true });
    const projectText = readFileSync(projectPath(f.cwd), "utf8");
    const cheap = resolveTierReference({ tier: "cheap", projectText });
    assert.equal(cheap.model, (PROFILE_LADDERS["nan:balanced"].commands["execute-phase"].model as string[])[0]);
    assert.equal(cheap.source, "commands.execute-phase");
    const strong = resolveTierReference({ tier: "strong", projectText });
    assert.equal(strong.model, (PROFILE_LADDERS["nan:balanced"].commands["review-change"].model as string[])[0]);
    assert.equal(strong.source, "commands.review-change");
    assert.equal(strong.thinking, PROFILE_LADDERS["nan:balanced"].commands["review-change"].thinking, "the ladder's thinking level travels");
  } finally {
    f.cleanup();
  }
});
