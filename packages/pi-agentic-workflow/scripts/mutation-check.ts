// Dev-only evidence runner. `npm run mutation` reproduces the tally in
// docs/features/27-pi-agentic-workflow/testing.md instead of asserting it.
//
// Every mutant is applied to a **copy** of the package under a temp dir: this
// script never writes to `src/`, because an in-place mutation that fails halfway
// through is indistinguishable from a broken build.
//
// A mutant is killed only when a named test fails. "Build failed" is reported
// separately: a rule the compiler enforces is enforced, but not by a test.

import { cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { join, resolve, sep as pathSep } from "node:path";
import { fileURLToPath } from "node:url";

const PKG = join(import.meta.dirname, "..");

/** The tree's shipped checker, resolved from PATH (the D9 swap left no tsc); the shared emit owner and its pre-diagnostic leg ride it. */
const bunBinary = (): string => process.env.BUN_BIN ?? "bun";
const EMIT = (): string[] => ["run", "build"];
const DIAGNOSE = (): string[] => ["check", "-p", "tsconfig.json"];

/** One row of the mutation table. */
export interface Mutant {
  file: string;
  from: string;
  to: string;
  suite: string;
  rule: string;
}

/** One row's outcome after a run. */
export interface MutantResult extends Mutant {
  status: "killed" | "SURVIVED" | "compile-error" | "stale-needle";
  detail?: string;
}

/**
 * The suite file a mutant names, whichever suffix the suite carries. The suite
 * tree converted `.test.mjs` → `.test.ts` (unit 1045) and the resolver accepts
 * both so the table is suffix-agnostic.
 */
export function suitePath(suite: string): string {
  for (const ext of [".ts", ".mjs"]) {
    const candidate = join("test", `${suite}.test${ext}`);
    if (existsSync(join(PKG, candidate))) return candidate;
  }
  return join("test", `${suite}.test.ts`);
}

/**
 * Each entry: the file, the exact text to replace, the replacement, the suite that
 * must fail, and the rule the mutation breaks. Kept as data so a surviving mutant
 * is a line in this table, not a paragraph somewhere else.
 */
export const MUTANTS: Mutant[] = [
  { file: "../pi-core/src/routing/dispatch.ts", from: "if (!ctx.isIdle()) {", to: "if (false) {", suite: "dispatch-refusals", rule: "AC12 busy guard" },
  { file: "../pi-core/src/routing/dispatch.ts", from: "if (!loaded.ok) {", to: "if (loaded.ok) {", suite: "dispatch-refusals", rule: "AC12 invalid-config refusal" },
  { file: "../pi-core/src/routing/dispatch.ts", from: "if (pending) {", to: "if (false) {", suite: "dispatch-refusals", rule: "AC12 in-flight refusal" },
  { file: "../pi-core/src/routing/dispatch.ts", from: 'if (loaded.config.onUnavailableRoute !== "inherit") {', to: "if (false) {", suite: "unavailable-stop", rule: "AC9 unavailable route stops" },
  { file: "../pi-core/src/routing/dispatch.ts", from: "session.sendUserMessage(invocation, { expandPromptTemplates: true });", to: "session.sendUserMessage(invocation, {});", suite: "argument-forwarding", rule: "Pi expands the template" },
  { file: "../pi-core/src/routing/dispatch.ts", from: "`/skill:${command.name}`", to: "`/skill:${command.skill}`", suite: "alias-coverage", rule: "AC3 dispatch the name Pi expands (F3)" },
  { file: "../pi-core/src/routing/dispatch.ts", from: "applied.thinking = session.getThinkingLevel() ?? routeThinking;", to: "applied.thinking = routeThinking;", suite: "restore-after-settle", rule: "AC8 record the clamped level (N-3)" },
  { file: "../pi-core/src/routing/dispatch.ts", from: "if (!touched) return;", to: "if (!turn.applied.thinking) return;", suite: "restore-after-settle", rule: "AC8 restore the level a model switch moved (F1)" },
  { file: "../pi-core/src/routing/dispatch.ts", from: "if (applied && modelRefKey(applied) === modelRefKey(model)) return;", to: "", suite: "restore-after-settle", rule: "AC7 own switch is not an operator move" },
  { file: "../pi-core/src/routing/dispatch.ts", from: "await restore(turn, surface(ctx), ctx, `undo:", to: "await Promise.resolve();", suite: "restore-after-settle", rule: "N-4 undo restores the session" },
  { file: "../pi-core/src/config/load.ts", from: "if (NOT_THERE.has((error as NodeJS.ErrnoException).code ?? \"\")) return null;", to: "if (true) return null;", suite: "dispatch-refusals", rule: "F7 unreadable is not absent" },
  { file: "../pi-core/src/config/load.ts", from: 'const projectFile = projectTrusted ? loadScope("project", paths.project, readFile, problems) : {};', to: 'const projectFile = loadScope("project", paths.project, readFile, problems);', suite: "untrusted-project-config", rule: "AC13 untrusted project never read" },
  { file: "../pi-core/src/routing/catalogue.ts", from: 'meta.userInvocable = value === "true";', to: 'meta.userInvocable = value !== "false";', suite: "alias-coverage", rule: "F8 a command needs an explicit true" },
  { file: "src/extension/index.ts", from: 'pi.on("model_select", (event) => router.noteModelSelect(event.model));', to: "void router;", suite: "shipped-adapter", rule: "N-1 the adapter wires model_select" },
  { file: "src/extension/index.ts", from: "const aborted = (event as unknown as Record<string, unknown>)?.aborted === true;\n    void router.settle(toInvocationContext(ctx), aborted);", to: "void router;", suite: "shipped-adapter", rule: "N-1 the adapter settles" },
  { file: "src/extension/index.ts", from: 'pi.on("thinking_level_select", (event) => router.noteThinkingLevelSelect(event.level));', to: "void router;", suite: "shipped-adapter", rule: "N-1 the adapter wires thinking_level_select" },
  { file: "src/extension/index.ts", from: "isProjectTrusted: () => ctx.isProjectTrusted(),", to: "isProjectTrusted: () => true,", suite: "shipped-adapter", rule: "N-1 trust comes from Pi" },
  { file: "src/extension/index.ts", from: "    cwd: ctx.cwd,", to: "    cwd: process.cwd(),", suite: "shipped-adapter", rule: "N-1 the project file comes from Pi's cwd" },
  { file: "src/settings/console.ts", from: "...(deps.routing?.inFlight() ? [prompts.undoInFlight] : []),", to: "...(false ? [prompts.undoInFlight] : []),", suite: "settings-console", rule: "N-2 the latch is releasable from the console" },
  { file: "src/settings/console.ts", from: "    if (value === undefined) continue;", to: '    if (value === undefined || value === "stop") continue;', suite: "settings-console", rule: "F4 an explicit stop is saved (clean() copies by key, never by value)" },
  { file: "src/settings/console.ts", from: "if (route && Object.keys(route).length > 0) commands[name] = { ...route };", to: 'if (route && route.model !== "inherit") commands[name] = { ...route };', suite: "settings-console", rule: "F4 an explicit inherit is saved" },
  // Four of the six rules pass 2 parked as "the suite cannot see them"
  // (known-issues.md). Two were already pinned by tests pass 2 itself added (F12,
  // F13 — mutant killed on the pre-fold HEAD); two were real gaps and are pinned by
  // this fold (F14, F15). All four stay in this table so the claim is re-runnable
  // instead of prose. The remaining two (F11 no-model announce, F16 thinking-only
  // settle) were blocked by a concurrent writer at fold time and are closed below —
  // their entries were added when their tests landed, not by this fold.
  { file: "../pi-core/src/routing/catalogue.ts", from: 'issues.push({ dir: dir.name, message: `command name "${meta.name}" already claimed by ${owner}/` });\n      continue;', to: 'issues.push({ dir: dir.name, message: `command name "${meta.name}" already claimed by ${owner}/` });', suite: "alias-coverage", rule: "F12 a duplicate name is reported, never registered" },
  { file: "../pi-core/src/routing/catalogue.ts", from: '    if (line.trim() === "---") break;', to: "    // no frontmatter boundary", suite: "alias-coverage", rule: "F13 the scanner stops at the closing ---" },
  { file: "src/settings/view.ts", from: "`  when a configured model is unavailable: ${config.onUnavailableRoute}`", to: '"  when a configured model is unavailable: stop"', suite: "settings-console", rule: "F14 the summary follows the effective policy" },
  { file: "src/settings/console.ts", from: "  const file = clean(draft);", to: "  const file = draft;", suite: "settings-console", rule: "F15 only a cleaned draft reaches the disk" },
  { file: "../pi-core/src/routing/dispatch.ts", from: 'else ctx.notify(`/${turn.command} switched a session that had no model; nothing to restore.`, "warning");', to: "else void turn;", suite: "restore-after-settle", rule: "F11 a restore with no prior model is announced" },
  { file: "../pi-core/src/routing/dispatch.ts", from: "if (turn.applied.model) {", to: "if (turn.applied.model || turn.applied.thinking) {", suite: "restore-after-settle", rule: "F16 a thinking-only settle never touches the model" },
  { file: "src/settings/console.ts", from: "const undone = (await deps.routing?.undoInFlight()) ?? false;", to: "await deps.routing?.undoInFlight();\n      const undone = true;", suite: "settings-console", rule: "the console reports a failed undo honestly" },
  // Keep-on-settle (0.9.0 / onSettle): the shipped policy leaves the routed model
  // in the window instead of restoring it. The suite is `on-settle-keep`.
  { file: "../pi-core/src/routing/dispatch.ts", from: "if (turn.settlePolicy === \"keep\") return;", to: "if (turn.settlePolicy === \"keep\") await restore(turn, surface(ctx), ctx, \"finished\");", suite: "on-settle-keep", rule: "keep leaves the routed model in the window" },
  // F22 (fold cycle 8): the abort return must stay BELOW the latch-clear so
  // an aborted turn releases the latch before exiting — if it's above, the
  // latch stays held and every later dispatch is refused (AC7).
  { file: "../pi-core/src/routing/dispatch.ts", from: "pending = undefined;\n      // `aborted`: pi 1.1.0 added `agent_settled.aborted` to distinguish a\n      // cancelled run from a finished one. An aborted turn is cleared without\n      // restoring the snapshot — an interrupted run must not silently swap the\n      // session model underneath the operator, matching the backing-off stance\n      // for an operator mid-turn change (AC7, pi 1.1.0 scope extension).\n      if (aborted) return;", to: "// `aborted`: pi 1.1.0 added `agent_settled.aborted` to distinguish a\n      // cancelled run from a finished one. An aborted turn is cleared without\n      // restoring the snapshot — an interrupted run must not silently swap the\n      // session model underneath the operator, matching the backing-off stance\n      // for an operator mid-turn change (AC7, pi 1.1.0 scope extension).\n      if (aborted) return;\n      pending = undefined;", suite: "restore-after-settle", rule: "F22 abort must not clear the latch before returning" },
  { file: "src/settings/console.ts", from: "    if (value === undefined) continue;", to: '    if (value === undefined || value === "keep") continue;', suite: "settings-console", rule: "F4 an explicit keep onSettle is saved (clean() copies by key, never by value)" },
];

/**
 * Every mutant whose `from` needle no longer occurs in its source file. A stale
 * needle is the quiet failure mode of this table: the rule stops being
 * verified while the row still claims it, and the suite can never fail because
 * the mutation was never applied. Reads files only — no mirror, no build, no
 * mutants — so a test can assert it on every run.
 * @returns {Array<{ file: string, rule: string }>}
 */
export function findStaleNeedles(): Array<{ file: string; rule: string }> {
  return MUTANTS.filter((mutant) => !readFileSync(join(PKG, mutant.file), "utf8").includes(mutant.from)).map(
    ({ file, rule }) => ({ file, rule }),
  );
}

/**
 * Apply every mutant to a throwaway mirror of the repository, run the suite the
 * table names, and report one status per mutant. Exported and free of import
 * side effects so the table itself can be checked without paying for a run.
 * A pristine control runs first: if a suite already fails with no mutant
 * applied, every "kill" recorded against it would be environmental noise.
 * @returns {Array<{ status: string, rule: string, detail?: string }>}
 */
export function runMutationSuite(): MutantResult[] {
  const root = mkdtempSync(join("/tmp", "paw-mutation-"));
  // Mirror the whole repository, not just the package: several suites read the
  // canonical `skills/` tree and both READMEs through `../..`, and a mirror without
  // them fails pristine — which makes every kill in those suites meaningless.
  const REPO = join(PKG, "..", "..");
  const mirror = join(root, "repo");
  mkdirSync(mirror, { recursive: true });
  for (const entry of readdirSync(REPO)) {
    if (entry === ".git" || entry === "node_modules") continue;
    cpSync(join(REPO, entry), join(mirror, entry), {
      recursive: true,
      filter: (source) => !source.includes(`${pathSep}node_modules`),
    });
  }
  const work = join(mirror, "packages", "pi-agentic-workflow");
  if (existsSync(join(PKG, "node_modules"))) cpSync(join(PKG, "node_modules"), join(work, "node_modules"), { recursive: true });

  const run = (command: string, args: string[]) => spawnSync(command, args, { cwd: work, encoding: "utf8" });

  // Pristine control: if a suite already fails without any mutant, every "kill"
  // recorded against it is environmental noise, not evidence.
  const control = run("node", ["--test", ...new Set(MUTANTS.map((mutant) => suitePath(mutant.suite)))]);
  if (control.status !== 0) {
    rmSync(root, { recursive: true, force: true });
    throw new Error(
      "PRISTINE CONTROL FAILED — the mirror is not a faithful copy; results would be fiction.\n" +
        (control.stdout + control.stderr)
          .split("\n")
          .filter((line) => line.startsWith("✖"))
          .slice(0, 8)
          .join("\n"),
    );
  }
  const pristine = new Map(MUTANTS.map((mutant) => [mutant.file, readFileSync(join(work, mutant.file), "utf8")]));

  const results: MutantResult[] = [];
  for (const mutant of MUTANTS) {
    const original = pristine.get(mutant.file);
    if (original === undefined || !original.includes(mutant.from)) {
      results.push({ ...mutant, status: "stale-needle" });
      continue;
    }
    writeFileSync(join(work, mutant.file), original.replace(mutant.from, mutant.to));
    // The suites a mutant names consume `dist/`, so the evidence leg re-emits the
    // mutated package through the shared emit owner first — `bun check` diagnoses
    // only and never lands the mutation in the tree the suite reads.
    // A pi-core mutant is consumed through pi-core's own `dist/`, so the emit
    // leg rebuilds that package too; a pi-package mutant only needs its own.
    const coreMutant = mutant.file.startsWith("../pi-core/");
    const emitted = coreMutant
      ? spawnSync(bunBinary(), ["run", "--cwd", join("..", "pi-core"), "build"], { cwd: work, encoding: "utf8" })
      : run(bunBinary(), EMIT());
    const emittedPi = coreMutant ? run(bunBinary(), EMIT()) : null;
    const emitFailed = emitted.status !== 0 || (emittedPi?.status ?? 0) !== 0;
    if (emitFailed) {
      results.push({ ...mutant, status: "compile-error", detail: (emitted.stdout + emitted.stderr).split("\n").find((line) => line.startsWith("error:")) ?? "emit failed" });
      writeFileSync(join(work, mutant.file), original);
      continue;
    }
    const built = run(bunBinary(), DIAGNOSE());
    if (built.status !== 0) {
      results.push({ ...mutant, status: "compile-error", detail: (built.stdout + built.stderr).split("\n").find((line) => line.includes("error TS")) ?? "build failed" });
    } else {
      const tested = run("node", ["--test", suitePath(mutant.suite)]);
      results.push({ ...mutant, status: tested.status === 0 ? "SURVIVED" : "killed" });
    }
    writeFileSync(join(work, mutant.file), original);
  }

  rmSync(root, { recursive: true, force: true });

  const tally = (status: MutantResult["status"]) => results.filter((entry) => entry.status === status).length;
  for (const entry of results) {
    console.log(`${entry.status.padEnd(14)} ${entry.rule}${entry.detail ? ` — ${entry.detail.trim()}` : ""}`);
  }
  console.log(`\n${results.length} mutants · ${tally("killed")} killed · ${tally("SURVIVED")} survived · ${tally("compile-error")} compile-enforced · ${tally("stale-needle")} stale`);
  return results;
}

const invokedDirectly = process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (invokedDirectly) {
  let results: MutantResult[];
  try {
    results = runMutationSuite();
  } catch (error) {
    console.error((error as Error).message);
    process.exit(2);
  }
  const bad = results.filter((entry) => entry.status === "SURVIVED" || entry.status === "stale-needle");
  process.exit(bad.length === 0 ? 0 : 1);
}
