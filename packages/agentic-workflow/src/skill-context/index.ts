
import fs from "node:fs";
import path from "node:path";
import process from "node:process";

/**
 * skill-context — the per-skill context-budget sweep (issue #471's carrier gap,
 * moved into the universal CLI by issue #553).
 *
 * It measures every skill's `SKILL.md` and its references against the ceilings
 * the project's manifest declares, and reports each failure by name. Read-only.
 *
 *   agentic-workflow skill-context [<skill>…] [--manifest-only] [--routes] [--documents] [--json]
 *
 * `--root` re-points the project it measures (default: the working directory).
 */
export interface SkillContextOptions {
  root?: string;
}

interface ManifestSkillBudget {
  mainEstimateMax?: number;
  mainLinesMax?: number;
  descriptionEstimateMax?: number;
  referenceEstimateMax?: number;
  referenceLinesMax?: number;
}


interface DocumentBudget {
  linesMax?: number;
  estimateMax?: number;
  machineBlocks?: string[];
  machineLines?: number;
  proseLinesMax?: number;
  blockLines?: Record<string, number>;
}

interface ManifestRoutes {
  [name: string]: RouteDef;
}

interface RouteDef {
  skills: string[];
  references?: Record<string, string[]>;
  routeEstimateMax: number | null;
  routeLinesMax: number | null;
}

interface ContextBudgetManifest {
  schemaVersion: number;
  referenceDepth: number;
  defaults: ManifestSkillBudget;
  skills: Record<string, ManifestSkillBudget>;
  documents?: { files: Record<string, DocumentBudget>; requiredFiles?: string[] };
  routes?: ManifestRoutes;
  policy?: { name: string; headroom: number | string };
}

interface FenceBlock {
  marker: string;
  open: number;
  close: number;
}

interface MachineRegion {
  lines: number;
  start: number;
  end: number;
}

interface DocumentRow {
  file: string;
  lines: number;
  estimate: number;
  prose: number | null;
  machine: number | null;
  linesMax: number | null;
  proseLinesMax: number | null;
  blockLines: Record<string, number> | null;
}

interface DocumentFindingsResult {
  failures: string[];
  rows: DocumentRow[];
}

interface FileMetric {
  path: string;
  estimate: number;
  lines: number;
}

interface RouteMetrics {
  error: string | null;
  totalEstimate: number;
  totalLines: number;
  files: FileMetric[];
}

interface ContextBudgetRow {
  skill: string;
  mainEstimate: number;
  mainLines: number;
  references: number;
  descriptionEstimate: number;
}

interface ContextBudgetResult {
  failures: string[];
  rows: ContextBudgetRow[];
}

interface RouteRow {
  route: string;
  skills: string;
  fileCount: number;
  totalEstimate: number;
  totalLines: number;
  files: FileMetric[] | undefined;
}

export function main(argv: string[] = process.argv.slice(2), options: SkillContextOptions = {}) {
  const args = argv;
  let repoRoot = path.resolve(options.root ?? process.cwd());
  const requested = [];
  const requestedRoutes = [];
  let manifestOnly = false;
  let routeMode = false;
  let budgetsMode = false;
  let documentsMode = false;
  let jsonOutput = false;

  for (let index = 0; index < args.length; index += 1) {
    if (args[index] === "--root") {
      const value = args[index + 1];
      if (!value) throw new Error("--root requires a directory");
      repoRoot = path.resolve(value);
      index += 1;
      continue;
    }
    if (args[index] === "--manifest-only") {
      manifestOnly = true;
    } else if (args[index] === "--skill") {
      const value = args[index + 1];
      if (!value) throw new Error("--skill requires a name");
      requested.push(value);
      index += 1;
    } else if (args[index] === "--routes") {
      routeMode = true;
    } else if (args[index] === "--budgets") {
      budgetsMode = true;
    } else if (args[index] === "--documents") {
      documentsMode = true;
    } else if (args[index] === "--json") {
      jsonOutput = true;
    } else if (args[index] === "--route") {
      const value = args[index + 1];
      if (!value) throw new Error("--route requires a name");
      requestedRoutes.push(value);
      index += 1;
    } else {
      throw new Error(`Unknown argument: ${args[index]}`);
    }
  }

  const manifestPath = path.join(repoRoot, "docs/workflow/SKILL_CONTEXT_BUDGETS.json");
  const manifest: ContextBudgetManifest = JSON.parse(fs.readFileSync(manifestPath, "utf8"));
  const skillsRoot = path.join(repoRoot, "skills");
  const discovered = fs.readdirSync(skillsRoot, { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && fs.existsSync(path.join(skillsRoot, entry.name, "SKILL.md")))
    .map((entry) => entry.name)
    .sort();
  if (manifest.schemaVersion !== 1 || manifest.referenceDepth !== 1) {
    throw new Error("Unsupported context-budget manifest");
  }

  const budgeted = discovered;
  const selected = requested.length > 0 ? [...new Set(requested)] : budgeted;
  const discoveredSet = new Set(discovered);
  for (const skill of selected) {
    if (!discoveredSet.has(skill)) throw new Error(`Skill entrypoint was not discovered: ${skill}`);
    const skillFile = path.join(repoRoot, "skills", skill, "SKILL.md");
    if (!fs.existsSync(skillFile)) throw new Error(`Missing skill entrypoint: ${skillFile}`);
  }
  for (const skill of Object.keys(manifest.skills)) {
    if (!discoveredSet.has(skill)) throw new Error(`Budget override has no skill entrypoint: ${skill}`);
  }

  if (manifestOnly) {
    console.log(`PASS context manifest: ${budgeted.length} discovered skills; ${Object.keys(manifest.skills).length} explicit overrides; reference depth 1`);
    process.exit(0);
  }

  const estimate = (text: string): number => Math.ceil(Buffer.byteLength(text, "utf8") / 4);
  const lineCount = (text: string): number => text.split("\n").length - (text.endsWith("\n") ? 1 : 0);

  /**
   * Every fenced block of a document as `{ marker, open, close }`, where `marker` is
   * the block's first line. Returns null when a fence never closes.
   */
  const fencedBlocks = (text: string): FenceBlock[] | null => {
    const lines = text.split("\n");
    const fences: FenceBlock[] = [];
    for (let index = 0; index < lines.length; index += 1) {
      if (!lines[index].startsWith("```")) continue;
      let close = -1;
      for (let next = index + 1; next < lines.length; next += 1) {
        if (lines[next].startsWith("```")) {
          close = next;
          break;
        }
      }
      if (close === -1) return null;
      fences.push({ marker: (lines[index + 1] ?? "").trim(), open: index, close });
      index = close;
    }
    return fences;
  };

  /**
   * The machine region of a document: from the `### …` heading that opens the first
   * declared versioned block to the closing fence of the last one. The region is
   * counted separately from the prose because it is a contract a gate reads, not
   * an instruction an always-loaded session follows.
   */
  const machineRegion = (text: string, markers: string[]): MachineRegion | null => {
    const fences = fencedBlocks(text);
    if (fences === null) return null;
    const wanted = new Set(markers);
    const found = fences.filter((fence) => wanted.has(fence.marker));
    if (new Set(found.map((fence) => fence.marker)).size !== wanted.size) return null;
    const first = found[0];
    const last = found[found.length - 1];
    return { lines: last.close - first.open + 1, start: first.open, end: last.close };
  };

  /** Validate the guide layer against the manifest's `documents` section. */
  const documentFindings = (spec: ContextBudgetManifest["documents"]): DocumentFindingsResult => {
    if (!spec || typeof spec.files !== "object" || spec.files === null) {
      return { failures: ["the manifest declares no `documents` section"], rows: [] };
    }
    const failures: string[] = [];
    const rows: DocumentRow[] = [];
    for (const relative of Object.keys(spec.files)) {
      const budget = spec.files[relative];
      const file = path.join(repoRoot, relative);
      if (!fs.existsSync(file)) {
        failures.push(`${relative}: declared document is missing`);
        continue;
      }
      const text = fs.readFileSync(file, "utf8");
      const lines = lineCount(text);
      const size = estimate(text);
      if (typeof budget.linesMax !== "number") failures.push(`${relative}: the budget declares no linesMax`);
      else if (lines > budget.linesMax) failures.push(`${relative}: lines ${lines} > ${budget.linesMax}`);
      if (typeof budget.estimateMax === "number" && size > budget.estimateMax) {
        failures.push(`${relative}: estimate ${size} > ${budget.estimateMax}`);
      }
      let prose = null;
      let machine = null;
      if (Array.isArray(budget.machineBlocks) && budget.machineBlocks.length > 0) {
        const region = machineRegion(text, budget.machineBlocks);
        if (region === null) {
          failures.push(`${relative}: the declared machine blocks (${budget.machineBlocks.join(", ")}) are not all present`);
        } else {
          machine = region.lines;
          prose = lines - machine;
          if (typeof budget.machineLines === "number" && machine !== budget.machineLines) {
            failures.push(`${relative}: machine-table lines ${machine} != the declared ${budget.machineLines}`);
          }
          if (typeof budget.proseLinesMax === "number" && prose > budget.proseLinesMax) {
            failures.push(`${relative}: prose lines ${prose} > ${budget.proseLinesMax}`);
          }
        }
      }
      // One versioned block pinned by its own line count, exactly — the guide's
      // always-loaded laws table grows by manifest edit with a reason, never by a
      // silent added row. A block is counted from its opening fence to its closing
      // fence, so a `## `-looking line inside it can never truncate the count.
      if (budget.blockLines !== undefined) {
        if (typeof budget.blockLines !== "object" || budget.blockLines === null) {
          failures.push(`${relative}: blockLines must map a block marker to a line count`);
        } else {
          const fences = fencedBlocks(text);
          if (fences === null) failures.push(`${relative}: a fenced block never closes`);
          for (const [marker, pinned] of Object.entries(budget.blockLines)) {
            if (typeof pinned !== "number" || !Number.isInteger(pinned) || pinned < 1) {
              failures.push(`${relative}: block "${marker}" declares no integer line count`);
              continue;
            }
            if (fences === null) continue;
            const found = fences.filter((fence) => fence.marker === marker);
            if (found.length === 0) {
              failures.push(`${relative}: block "${marker}" is missing`);
              continue;
            }
            if (found.length > 1) {
              failures.push(`${relative}: block "${marker}" appears ${found.length} times`);
              continue;
            }
            const counted = found[0].close - found[0].open + 1;
            if (counted !== pinned) {
              failures.push(`${relative}: block "${marker}" has ${counted} lines != the declared ${pinned}`);
            }
          }
        }
      }
      rows.push({ file: relative, lines, estimate: size, prose, machine, linesMax: budget.linesMax ?? null, proseLinesMax: budget.proseLinesMax ?? null, blockLines: budget.blockLines ?? null });
    }
    for (const relative of spec.requiredFiles ?? []) {
      if (!(relative in spec.files)) failures.push(`${relative}: a required document has no budget row`);
    }
    return { failures, rows };
  };

  if (documentsMode) {
    const { failures, rows } = documentFindings(manifest.documents);
    if (jsonOutput) {
      console.log(JSON.stringify({ ok: failures.length === 0, documents: rows, failures }, null, 2));
    } else {
      console.log(`${"document".padEnd(38)} ${"lines".padStart(6)} ${"machine".padStart(8)} ${"prose".padStart(6)} ${"estimate".padStart(9)}`);
      for (const row of rows) {
        const cell = (value: number | null): string => (value === null ? "-" : String(value));
        console.log(`${row.file.padEnd(38)} ${String(row.lines).padStart(6)} ${cell(row.machine).padStart(8)} ${cell(row.prose).padStart(6)} ${String(row.estimate).padStart(9)}`);
      }
    }
    if (failures.length > 0) {
      for (const failure of failures) console.error(`FAIL context documents: ${failure}`);
      process.exit(1);
    }
    if (!jsonOutput) console.log(`PASS context documents: ${rows.length} budgeted documents`);
    process.exit(0);
  }
  const nestedEntries = (directory: string, relative = ""): string[] => {
    if (!fs.existsSync(directory)) return [];
    return fs.readdirSync(directory, { withFileTypes: true }).flatMap((entry): string[] => {
      const entryRelative = path.join(relative, entry.name);
      const entryPath = path.join(directory, entry.name);
      if (entry.isDirectory()) return [entryRelative, ...nestedEntries(entryPath, entryRelative)];
      return [entryRelative];
    });
  };

  const resolveRouteFiles = (routeDef: RouteDef): string[] => {
    const files: string[] = [];
    const seen = new Set<string>();
    for (const skill of routeDef.skills) {
      const skillDir = path.join(repoRoot, "skills", skill);
      const skillFile = path.join(skillDir, "SKILL.md");
      if (!seen.has(skillFile)) {
        files.push(skillFile);
        seen.add(skillFile);
      }
      const referencesDir = path.join(skillDir, "references");
      const explicitRefs = routeDef.references?.[skill];
      if (Array.isArray(explicitRefs)) {
        for (const name of explicitRefs) {
          const refPath = path.join(referencesDir, name);
          if (!seen.has(refPath)) {
            files.push(refPath);
            seen.add(refPath);
          }
        }
      } else {
        if (!fs.existsSync(skillFile)) {
          throw new Error(`resolveRouteFiles: skill SKILL.md not found: ${skillFile}`);
        }
        const body = fs.readFileSync(skillFile, "utf8");
        const linked = new Set([...body.matchAll(/\(references\/([^)]+\.md)\)/g)].map((match) => match[1]));
        for (const name of linked) {
          const refPath = path.join(referencesDir, name);
          if (!seen.has(refPath)) {
            files.push(refPath);
            seen.add(refPath);
          }
        }
      }
    }
    return files;
  };

  const validateRouteReferences = (routeName: string, routeDef: RouteDef): string[] => {
    const failures: string[] = [];
    if (!routeDef.references) return failures;
    for (const skill of Object.keys(routeDef.references)) {
      if (!routeDef.skills.includes(skill)) {
        failures.push(`${routeName}: route declares references for undeclared skill: ${skill}`);
        continue;
      }
      for (const name of routeDef.references[skill]) {
        if (name.includes("..") || name.includes("/") || name.includes("\\")) {
          failures.push(`${routeName}: route reference must be a flat file name: ${name}`);
        } else if (!name.endsWith(".md")) {
          failures.push(`${routeName}: route reference must be a markdown file: ${name}`);
        }
      }
    }
    return failures;
  };

  const computeRouteMetrics = (files: string[]): RouteMetrics => {
    let totalEstimate = 0;
    let totalLines = 0;
    const fileResults: FileMetric[] = [];
    for (const filePath of files) {
      if (!fs.existsSync(filePath)) {
        return { error: `Missing file in route: ${filePath}`, totalEstimate: 0, totalLines: 0, files: [] };
      }
      const body = fs.readFileSync(filePath, "utf8");
      const est = estimate(body);
      const lines = lineCount(body);
      totalEstimate += est;
      totalLines += lines;
      fileResults.push({ path: path.relative(repoRoot, filePath), estimate: est, lines });
    }
    return { error: null, totalEstimate, totalLines, files: fileResults };
  };

  const runContextBudgetChecks = (selected: string[]): ContextBudgetResult => {
    const failures: string[] = [];
    const rows: ContextBudgetRow[] = [];

    for (const skill of selected) {
      const budget: Required<ManifestSkillBudget> = { ...manifest.defaults, ...(manifest.skills[skill] ?? {}) } as Required<ManifestSkillBudget>;
      const skillDir = path.join(repoRoot, "skills", skill);
      const skillFile = path.join(skillDir, "SKILL.md");
      const body = fs.readFileSync(skillFile, "utf8");
      const mainEstimate = estimate(body);
      const mainLines = lineCount(body);
      const frontmatter = body.match(/^---\n([\s\S]*?)\n---/);
      const description = frontmatter?.[1].match(/^description:\s*>\n((?:[ \t]+.*\n?)*)/m)?.[1] ?? "";
      const descriptionEstimate = estimate(description);

      if (mainEstimate > budget.mainEstimateMax) {
        failures.push(`${skill}: main estimate ${mainEstimate} > ${budget.mainEstimateMax}`);
      }
      if (mainLines > budget.mainLinesMax) {
        failures.push(`${skill}: main lines ${mainLines} > ${budget.mainLinesMax}`);
      }
      if (descriptionEstimate > budget.descriptionEstimateMax) {
        failures.push(`${skill}: description estimate ${descriptionEstimate} > ${budget.descriptionEstimateMax}`);
      }

      const linked = new Set([...body.matchAll(/\(references\/([^)]+\.md)\)/g)].map((match) => match[1]));
      const referencesDir = path.join(skillDir, "references");
      const existing = fs.existsSync(referencesDir)
        ? fs.readdirSync(referencesDir).filter((name) => name.endsWith(".md")).sort()
        : [];
      for (const name of nestedEntries(referencesDir)) {
        if (name.includes(path.sep)) failures.push(`${skill}: nested reference path exceeds depth 1: ${name}`);
      }

      for (const name of linked) {
        if (name.includes("/") || name.includes("\\") || name.includes("..")) {
          failures.push(`${skill}: nested reference link exceeds depth 1: ${name}`);
          continue;
        }
        const referenceFile = path.join(referencesDir, name);
        if (!fs.existsSync(referenceFile)) {
          failures.push(`${skill}: linked reference is missing: ${name}`);
        }
      }
      for (const name of existing) {
        if (!linked.has(name)) failures.push(`${skill}: unreachable reference: ${name}`);
        const referenceBody = fs.readFileSync(path.join(referencesDir, name), "utf8");
        const referenceEstimate = estimate(referenceBody);
        const referenceLines = lineCount(referenceBody);
        const firstContentLine = referenceBody.split("\n").find((line) => line.trim() !== "") ?? "";
        if (referenceEstimate > budget.referenceEstimateMax) {
          failures.push(`${skill}/${name}: estimate ${referenceEstimate} > ${budget.referenceEstimateMax}`);
        }
        if (referenceLines > budget.referenceLinesMax) {
          failures.push(`${skill}/${name}: lines ${referenceLines} > ${budget.referenceLinesMax}`);
        }
        if (!/^#{1,3} /.test(firstContentLine)) {
          failures.push(`${skill}/${name}: first content line must be a heading`);
        }
        if (/\]\((?:\.\.\/)?references\//.test(referenceBody)) {
          failures.push(`${skill}/${name}: nested reference link exceeds depth 1`);
        }
      }

      rows.push({ skill, mainEstimate, mainLines, references: existing.length, descriptionEstimate });
    }

    return { failures, rows };
  };

  const reportContextBudgets = (result: ContextBudgetResult): void => {
    // Machine output for the consumers that must reproduce a declared measurement
    // (`runner promise-coherence` re-runs a budget narration's figures instead
    // of carrying a second copy of the metric). Same rows, same failures, one owner.
    if (jsonOutput) {
      console.log(JSON.stringify({ failures: result.failures, skills: result.rows }, null, 2));
      if (result.failures.length > 0) process.exit(1);
      process.exit(0);
    }
    console.log("skill              main-est  lines  refs  desc-est");
    for (const row of result.rows) {
      console.log(
        `${row.skill.padEnd(18)} ${String(row.mainEstimate).padStart(8)} ${String(row.mainLines).padStart(6)} ${String(row.references).padStart(5)} ${String(row.descriptionEstimate).padStart(9)}`,
      );
    }
    if (result.failures.length > 0) {
      console.error("\nContext budget failures:");
      for (const failure of result.failures) console.error(`- ${failure}`);
      process.exit(1);
    }
    console.log(`PASS context budgets: ${result.rows.length} skills`);
  };

  // Route mode
  if (routeMode) {
    if (!manifest.routes) {
      throw new Error("No routes declared in manifest");
    }

    // C3 (P16 fold): the guard below binds only on a recognised policy, so a typo'd
    // `policy.name` or a non-positive `headroom` used to disable it silently — the same
    // silent-skip class `ledger-provenance` reports for its rows. An
    // unrecognised declaration is a manifest error, never an opt-out, and the
    // decimal width is part of that contract: the exact-ratio reader below takes the
    // declared headroom from its shortest decimal form, so a ratio that needs more
    // than 6 places is refused here instead of falling back to a float product (C4)
    // the RC2 case exists to rule out.
    const policy = manifest.policy ?? null;
    let headroom = null;
    if (policy) {
      if (policy.name !== "relative-headroom") {
        throw new Error(`Unknown context-budget policy: ${JSON.stringify(policy.name)} — this script implements "relative-headroom" only, and an unrecognised name must not disable the floor guard silently.`);
      }
      const declared = Number(policy.headroom);
      if (!Number.isFinite(declared) || declared <= 0) {
        throw new Error(`relative-headroom: headroom must be a positive number, got ${JSON.stringify(policy.headroom)}.`);
      }
      const places = String(declared).includes(".") ? String(declared).split(".")[1].length : 0;
      if (places > 6) {
        throw new Error(`relative-headroom: headroom ${declared} declares ${places} decimal places; the exact-ratio floor is computed from at most 6.`);
      }
      // One home for the ratio arithmetic (the guard below reads these, it does not
      // recompute them). A declared ratio so small that its numerator rounds to zero
      // would make the floor equal the measurement — the guard would then bind nothing,
      // which is C3's silent-disable class wearing a valid name.
      const d = 10n ** BigInt(places);
      const n = BigInt(Math.round(declared * Number(d)));
      if (n === 0n) {
        throw new Error(`relative-headroom: headroom ${declared} rounds to a zero numerator, which would set the floor at the measurement itself.`);
      }
      headroom = { declared, n, d };
    }

    const routeNames = requestedRoutes.length > 0 ? requestedRoutes : Object.keys(manifest.routes);
    const routeFailures: string[] = [];
    const routeRows: RouteRow[] = [];

    for (const routeName of routeNames) {
      const routeDef: RouteDef | undefined = manifest.routes?.[routeName];
      if (!routeDef) {
        routeFailures.push(`Route not declared in manifest: ${routeName}`);
        continue;
      }

      let hasUnknown = false;
      for (const skill of routeDef.skills) {
        if (!discoveredSet.has(skill)) {
          routeFailures.push(`${routeName}: route references unknown skill: ${skill}`);
          hasUnknown = true;
        }
      }
      if (hasUnknown) continue;

      const referenceFailures = validateRouteReferences(routeName, routeDef);
      if (referenceFailures.length > 0) {
        routeFailures.push(...referenceFailures);
        continue;
      }

      const resolvedFiles = resolveRouteFiles(routeDef);
      const metrics = computeRouteMetrics(resolvedFiles);
      if (metrics.error) {
        routeFailures.push(`${routeName}: ${metrics.error}`);
        continue;
      }

      if (routeDef.routeEstimateMax !== null && metrics.totalEstimate > routeDef.routeEstimateMax) {
        routeFailures.push(`${routeName}: route estimate ${metrics.totalEstimate} > ${routeDef.routeEstimateMax}`);
      }
      if (routeDef.routeLinesMax !== null && metrics.totalLines > routeDef.routeLinesMax) {
        routeFailures.push(`${routeName}: route lines ${metrics.totalLines} > ${routeDef.routeLinesMax}`);
      }

      // The manifest's declared `relative-headroom` policy binds here (feature 28,
      // finding RS12: it was recorded in D22/D26 and read by nothing). A ceiling has
      // to sit at or above ceil(measured x (1 + headroom)), otherwise a three-line
      // correction trips the guard before anyone can declare a re-basis — the exact
      // failure the policy was adopted to prevent. The floor is one-way on purpose:
      // trim work lowers `measured` and widens headroom, so re-basing a ceiling
      // *down* stays the declared act it is and is never demanded by this check.
      if (headroom !== null) {
        const { declared: ratioHeadroom, n, d } = headroom;
        const ratio = `ceil(measured \u00d7 ${(1 + ratioHeadroom).toFixed(2)})`;
        // RC2 (review-change cycle 2, 2026-09-01): `measured * (1 + headroom)` in
        // binary floats can exceed the exact product enough that Math.ceil adds a
        // whole unit — 12420 * 1.1 = 13662.000000000002 → 13663, exact value
        // 13662 — so a ceiling set precisely at the declared formula's value was
        // rejected by its own guard. Exact rational arithmetic instead: headroom
        // h = n/d from its shortest decimal form, floor = ceil(measured × (d+n)/d)
        // computed over BigInt so the numerator is an exact integer product and
        // the ceiling is the true mathematical one for every declared ratio. The
        // decimal width is refused above (C3/C4) rather than fallen back to, so this
        // branch is the only arithmetic this guard ever runs.
        for (const [key, measured, ceiling] of [
          ["estimate", metrics.totalEstimate, routeDef.routeEstimateMax],
          ["lines", metrics.totalLines, routeDef.routeLinesMax],
        ] as Array<[string, number, number | null]>) {
          if (ceiling === null) continue;
          if (measured > ceiling) continue; // the ceiling breach above is the tighter fault
          const num = BigInt(measured) * (d + n);
          const floor = Number(num / d) + (num % d === 0n ? 0 : 1);
          if (ceiling < floor) {
            routeFailures.push(`${routeName}: route ${key} ceiling ${ceiling} < ${floor} = ${ratio} ${measured} — raise it at a declared re-basis and name the growth source, or trim the route`);
          }
        }
      }

      routeRows.push({
        route: routeName,
        skills: routeDef.skills.join(", "),
        fileCount: metrics.files.length,
        totalEstimate: metrics.totalEstimate,
        totalLines: metrics.totalLines,
        files: jsonOutput ? metrics.files : undefined,
      });
    }

    if (jsonOutput) {
      const payload: { routes: RouteRow[]; failures: string[]; contextBudgets?: { failures: string[] } } = { routes: routeRows, failures: routeFailures };
      if (budgetsMode) {
        const context = runContextBudgetChecks(selected);
        payload.contextBudgets = { failures: context.failures };
      }
      console.log(JSON.stringify(payload, null, 2));
      if (routeFailures.length > 0) process.exit(1);
      process.exit(0);
    }

    console.log("route                        skills         files  est  lines");
    for (const row of routeRows) {
      console.log(
        `${row.route.padEnd(28)} ${row.skills.padEnd(14)} ${String(row.fileCount).padStart(5)} ${String(row.totalEstimate).padStart(5)} ${String(row.totalLines).padStart(6)}`,
      );
    }

    if (routeFailures.length > 0) {
      console.error("\nRoute budget failures:");
      for (const failure of routeFailures) console.error(`- ${failure}`);
      process.exit(1);
    }

    console.log(`PASS route budgets: ${routeRows.length} routes`);

    if (budgetsMode) {
      reportContextBudgets(runContextBudgetChecks(selected));
    }

    process.exit(0);
  }

  // Per-file budget mode
  reportContextBudgets(runContextBudgetChecks(selected));

}