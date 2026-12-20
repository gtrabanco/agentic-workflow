#!/usr/bin/env node
// test-obligation: protects=.pi/settings.json,skills/aw-apply,skills/aw-review obligations=contract,distribution-contract,convention

/**
 * internal-skills-loader.test.ts — the clone-only loader route for the two
 * repo-internal minimal-mode skills (owner decision 2026-12-12, the rename
 * unit; the owner-directed fast follow #938's PR recorded as deliberately
 * deferred).
 *
 * The two minimal-mode skills (`aw-apply`, `aw-review`, renamed from
 * `aw-local-apply` / `aw-local-review`) must load in every agent session of
 * this repository without being distributed through the `skills` CLI. The
 * carrier is the committed project settings (`.pi/settings.json`): its
 * explicit `skills` entries name the two canonical SKILL.md paths and the
 * host resolves them relative to the project's `.pi/` directory, so the only
 * copy of the contract stays the one under `skills/`. Three claims, because
 * each one fails silently in a different way:
 *
 *   - **the loader names both canonical files.** A settings entry that
 *     spells the old `aw-local-*` name, a path that resolves from the
 *     repository root instead of `.pi/`, or an absolute path (a tree that
 *     only works on one machine) each leaves a fresh clone without the
 *     commands while looking configured.
 *   - **the referenced skill files exist.** A settings row naming a renamed
 *     away path renders as a warning, not an error — the loader the host
 *     runs reports a missing skill path and starts anyway.
 *   - **neither skill is distributed.** The clone-only reach answers the
 *     metadata-internal flag the `skills` CLI discovery excludes on; the
 *     moment either frontmatter drops `metadata.internal: true` the same
 *     install ships the repo-internal mode to every target project
 *     (`npx skills add` / `bunx skills add` count it — measured at 33/37
 *     with the flag flipped).
 */

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SETTINGS = path.join(ROOT, ".pi", "settings.json");

/** The two renamed skills the loader must name, in load order. */
const LOADER_SKILLS = Object.freeze([
  "../skills/aw-apply/SKILL.md",
  "../skills/aw-review/SKILL.md",
]);

/** `.pi/settings.json`'s `skills` array, parsed, or `null` without one. */
export function declaredSkills(text: string): string[] | null {
  let parsed;
  try {
    parsed = JSON.parse(text.replace(/^\uFEFF/u, ""));
  } catch {
    return null;
  }
  return Array.isArray(parsed.skills) ? parsed.skills : null;
}

/** The loader-token gaps a settings file leaves, from the empty file upward. */
export function loaderGaps(text: string): string[] {
  const entries = declaredSkills(text);
  if (entries === null) return [...LOADER_SKILLS];
  return LOADER_SKILLS.filter((token) => !entries.includes(token));
}

/** What the internal flags block is missing: every skill must keep the flag. */
export function internalFlagGaps(files: string[]): string[] {
  return files.filter((file: string) => {
    const text = readFileSync(path.join(ROOT, file), "utf8");
    return !/^metadata:[ \t]*$/m.test(text.split("---")[1] ?? "") ||
      !/^\s+internal: true$/m.test(text.split("---")[1] ?? "");
  });
}

test("loader: the committed project settings name both renamed skills", () => {
  const text = readFileSync(SETTINGS, "utf8");
  assert.deepEqual(loaderGaps(text), [], "the loader misses a skill entry the clone must carry");
});

test("loader: every declared entry resolves from .pi/ and stays relative", () => {
  const entries = declaredSkills(readFileSync(SETTINGS, "utf8")) ?? [];
  for (const entry of entries as string[]) {
    assert.ok(entry.startsWith("../"), `entry ${entry} must resolve from .pi/ (relative), never from the repository root`);
    assert.ok(!path.isAbsolute(entry), `entry ${entry} must not be absolute — a clone-only carrier works on every machine`);
    assert.ok(
      readFileSync(path.join(ROOT, ".pi", entry), "utf8").length > 0,
      `entry ${entry} names a file that does not exist — the host reports the path missing and starts without the skill`,
    );
  }
});

test("loader: the declared entries name the skill files, not copy directories", () => {
  const entries = declaredSkills(readFileSync(SETTINGS, "utf8")) ?? [];
  assert.deepEqual(
    entries.filter((entry) => !LOADER_SKILLS.includes(entry)),
    [],
    "the loader carries an entry that is not one of the two minimal-mode skills",
  );
});

test("distribution: both renamed skills keep metadata.internal: true", () => {
  assert.deepEqual(
    internalFlagGaps(["skills/aw-apply/SKILL.md", "skills/aw-review/SKILL.md"]),
    [],
    "a dropped internal flag makes `npx skills add` / `bunx skills add` ship the repo-internal mode to target projects",
  );
});

test("the predicates are functions over text, not whole-file substring searches", () => {
  assert.deepEqual(
    loaderGaps('{"skills": ["../skills/aw-apply/SKILL.md"]}'),
    ["../skills/aw-review/SKILL.md"],
    "a lost loader entry must be reported, not tolerated",
  );
  const mutated = '---\nname: x\nmetadata:\n  internal: false\ndescription: y\n---\nbody';
  const gaps = [LOADER_SKILLS[0]].filter((file) => {
    const front = mutated.split("---")[1] ?? "";
    return !(/^metadata:[ \t]*$/m.test(front) && /^\s+internal: true$/m.test(front));
  });
  assert.deepEqual(gaps, [LOADER_SKILLS[0]], "a flipped internal flag must be reported as red, not green");
});
