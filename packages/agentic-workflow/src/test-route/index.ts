/**
 * The bounded gate — which suites a changed path must run (#318 S13/S14).
 *
 * The root gate (`run-root-suite.mjs`) is all-or-nothing by design, and it stays
 * exactly that at the merge gate and in CI. What it cannot serve is the
 * intermediate checkpoint: a repair loop that pays the full pass per iteration
 * gets skipped instead of paid, which is the failure mode S5's claim-evidence
 * loop exists to prevent.
 *
 * This planner answers one question — "which suites does THIS path need?" — from
 * a committed map (`scripts/test-route-map.json`), never from inference.
 *
 * Fail-closed is the whole safety property (S14): an unmatched path, an
 * unreadable map, a route whose suites do not exist, or a glob that selects
 * nothing all answer the FULL suite. Fewer tests than the full gate is
 * reachable only through a matched, committed glob naming suites that exist.
 *
 * Usage
 *   runner test-route --check <path>   # the route for one path
 *   runner test-route --list          # every route the map declares
 *
 * Exit: 0 a plan was printed; 1 a usage error or an unknown argument. This
 * planner writes nothing.
 */

import fs from "node:fs";
import path from "node:path";
import process from "node:process";

/** The project this planner reads; set from `options.root` at dispatch. */
let REPO_ROOT: string = process.cwd();

/** The committed route map a project declares (this repository's own by default). */
export const MAP_PATH = (_?: string): string => MAP_OVERRIDE ?? path.join(REPO_ROOT, "scripts", "test-route-map.json");

/** `--map`: the map a caller names, overriding the project's own. */
let MAP_OVERRIDE: string | null = null;
const FULL_SUITE = "full-suite";

export interface RouteEntry {
  name: string;
  globs: string[];
  suites: string[];
}

export interface RouteMap {
  routes: RouteEntry[];
  error?: string;
}

export interface RoutePlan {
  route: string;
  suites: string[];
  reason: string;
  routes?: Array<{ path: string; route: string; suites: string[]; reason: string }>;
}

export interface RouteOptions {
  root?: string;
  allSuites?: string[];
}

/**
 * Read the committed map. A missing, unreadable or malformed map is returned as
 * `{ error }` — the caller answers the full suite rather than guessing, because
 * a map this planner cannot trust must never cost coverage.
 */
export function loadMap(mapPath: string = MAP_PATH()): RouteMap {
  let raw: string;
  try {
    raw = fs.readFileSync(mapPath, "utf8");
  } catch (error) {
    return { routes: [], error: `unreadable map: ${(error as NodeJS.ErrnoException).code ?? (error as Error).message}` };
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return { routes: [], error: "unreadable map: not valid JSON" };
  }
  const document = parsed as { routes?: unknown };
  if (!document || !Array.isArray(document.routes)) {
    return { routes: [], error: "unreadable map: no routes array" };
  }
  const routes: RouteEntry[] = [];
  for (const entry of document.routes as Array<{ name?: unknown; globs?: unknown; suites?: unknown }>) {
    if (!entry || typeof entry.name !== "string") continue;
    const globs = Array.isArray(entry.globs) ? entry.globs.filter((g): g is string => typeof g === "string") : [];
    const suites = Array.isArray(entry.suites) ? entry.suites.filter((s): s is string => typeof s === "string") : [];
    if (globs.length === 0 || suites.length === 0) continue;
    routes.push({ name: entry.name, globs, suites });
  }
  if (routes.length === 0) return { routes: [], error: "unreadable map: no usable route" };
  return { routes };
}

/**
 * Translate a path glob into a matcher. `**` spans segments, `*` spans one
 * segment, and everything else is literal — the two wildcard forms the map uses,
 * so a glob can never silently behave like a different one.
 */
function globToRegExp(glob: string): RegExp {
  let out = "";
  for (let i = 0; i < glob.length; i += 1) {
    const char = glob[i];
    if (char === "*") {
      if (glob[i + 1] === "*") {
        // `**/` swallows the separator too, so `a/**` matches `a/b` and `a/b/c`.
        out += ".*";
        i += 1;
        if (glob[i + 1] === "/") i += 1;
      } else {
        out += "[^/]*";
      }
      continue;
    }
    out += char.replace(/[.+^${}()|[\]\\]/g, "\\$&");
  }
  return new RegExp(`^${out}$`);
}

/**
 * The plan for one path. `route` is the matched route name or `full-suite`;
 * `suites` is what must run; `reason` always explains the answer, so a reviewer
 * can see why a checkpoint was cheap instead of trusting it.
 */
export function routeFor(changedPath: string, map: RouteMap, options: RouteOptions = {}): RoutePlan {
  const root = options.root ?? REPO_ROOT;
  const normalize = (p: string) => p.replace(/\\/g, "/").replace(/^\.\//, "");
  const target = normalize(changedPath);
  const all = options.allSuites ?? everySuite(root);

  if (map.error) {
    return { route: FULL_SUITE, suites: all, reason: map.error };
  }

  for (const entry of map.routes) {
    const hit = entry.globs.find((glob) => globToRegExp(glob).test(target));
    if (!hit) continue;
    const missing = entry.suites.filter((suite) => !fs.existsSync(path.join(root, suite)));
    if (missing.length > 0) {
      return { route: FULL_SUITE, suites: all, reason: `missing suite in route ${entry.name}: ${missing.join(", ")}` };
    }
    return { route: entry.name, suites: [...entry.suites], reason: `matched glob ${hit}` };
  }
  return { route: FULL_SUITE, suites: all, reason: `no glob matched ${target}` };
}

/**
 * Plan for a change set: the union of every path's route, or the full suite as
 * soon as one path is unmatched — one unmapped path never rides a cheap plan.
 */
export function planFor(changedPaths: string[], map: RouteMap, options: RouteOptions = {}): RoutePlan {
  const paths = Array.isArray(changedPaths) ? changedPaths : [changedPaths];
  const all = options.allSuites ?? everySuite(options.root ?? REPO_ROOT);
  const suites = new Set<string>();
  const routes: Array<{ path: string; route: string; suites: string[]; reason: string }> = [];
  for (const changed of paths) {
    const plan = routeFor(changed, map, { ...options, allSuites: all });
    routes.push({ path: changed, ...plan });
    if (plan.route === FULL_SUITE) {
      return { route: FULL_SUITE, suites: all, reason: plan.reason, routes };
    }
    for (const suite of plan.suites) suites.add(suite);
  }
  return {
    route: routes.length === 1 ? routes[0].route : "union",
    suites: [...suites].sort(),
    reason: routes.map((entry) => `${entry.path} -> ${entry.route}`).join("; "),
    routes,
  };
}

/** Every root suite, discovered the way the full gate discovers them. */
export function everySuite(root: string = REPO_ROOT): string[] {
  return fs.readdirSync(path.join(root, "tests"))
    .filter((name) => name.endsWith(".test.mjs") || name.endsWith(".test.ts"))
    .sort()
    .map((name) => `tests/${name}`);
}

function printPlan(plan: RoutePlan): void {
  const lines = [
    `route: ${plan.route}`,
    `reason: ${plan.reason}`,
    `suites (${plan.suites.length}):`,
    ...plan.suites.map((suite) => `  ${suite}`),
  ];
  process.stdout.write(`${lines.join("\n")}\n`);
}

export function main(argv: string[] = process.argv.slice(2), _options: Record<string, unknown> = {}): void {
  if (argv.includes("--help") || argv.includes("-h")) {
    process.stdout.write(
      "usage: test-route --check <path> | --list\n\n"
      + "Prints the minimal suite route a changed path selects. An unmatched path,\n"
      + "an unreadable map, or a route naming a suite that does not exist answers the\n"
      + "full suite — never fewer tests. The planner writes nothing.\n",
    );
    return;
  }

  const known = new Set(["--check", "--list", "--map", "--root"]);
  const flagValue = (flag: string): string | undefined => {
    const at = argv.indexOf(flag);
    return at === -1 ? undefined : argv[at + 1];
  };
  const mapFlag = flagValue("--map");
  const rootFlag = flagValue("--root");
  if (rootFlag !== undefined) REPO_ROOT = path.resolve(rootFlag);
  if (mapFlag !== undefined) MAP_OVERRIDE = path.resolve(mapFlag);
  const unknown = argv.find(
    (arg, index) => arg.startsWith("-") && !known.has(arg) && !(index > 0 && ["--map", "--root"].includes(argv[index - 1])),
  );
  if (unknown) {
    process.stderr.write(`TEST ROUTE — error\nUnknown argument: ${unknown}\n`);
    process.exit(1);
  }

  if (argv.includes("--list")) {
    const map = loadMap();
    if (map.error) {
      process.stderr.write(`TEST ROUTE — error\n${map.error}\n`);
      process.exit(1);
    }
    const lines = map.routes.map((route) => `${route.name}\t${route.suites.length} suites\t${route.globs.join(", ")}`);
    process.stdout.write(`${lines.join("\n")}\n`);
    return;
  }

  const index = argv.indexOf("--check");
  if (index === -1) {
    process.stderr.write("TEST ROUTE — error\nusage: test-route --check <path> | --list\n");
    process.exit(1);
  }
  const changed = argv[index + 1];
  if (!changed || changed.startsWith("-")) {
    process.stderr.write("TEST ROUTE — error\n--check requires a path\n");
    process.exit(1);
  }

  printPlan(routeFor(changed, loadMap()));
}
