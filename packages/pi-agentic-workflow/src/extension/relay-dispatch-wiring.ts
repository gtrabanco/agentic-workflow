/**
 * relay-dispatch-wiring.ts — the `dispatch_relay` seam's read half (issue #863).
 *
 * The decision module next door is pure; this one owns the three reads the
 * answer needs and nothing else:
 *
 *   - the packet's `status.md`, whose baton cursor names the pending leg;
 *   - the crate's own `catalog.json`, the single source of the leg tiers;
 *   - the two `pi-agentic-workflow` files the host itself resolves
 *     (`configFilePaths`), the same pair `relay tiers --global --project` takes.
 *
 * Every rule it applies is somebody else's: `batonOf` owns the baton grammar,
 * `RELAY_PACKET_ROOT` owns where a lane packet lives, `pendingLegReference` owns the
 * leg-kind and tier composition, and `PassesError` owns the refusal vocabulary
 * this module only translates into one message a conductor can act on.
 *
 * Read-only and host-free: it writes nothing, spawns nothing, calls no network
 * and holds no session. A project the session does not trust contributes no
 * project config, exactly as `loadConfig` refuses to read one.
 */

import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { isAbsolute, join, relative, resolve, sep } from "node:path";

// The crate's own owners, imported rather than restated (`IR1`/`IR11`).
import { batonOf } from "@gtrabanco/agentic-workflow/src/relay/Packet.mjs";
import { RELAY_PACKET_ROOT, pendingLegReference, refusalOf } from "@gtrabanco/agentic-workflow/src/relay/dispatch.mjs";

import { configFilePaths } from "../config/load.js";
import { decideRelayDispatch } from "../routing/relay-dispatch.js";
import type { RelayDispatchCall, RelayDispatchDecision, RelayDispatchSeam, RelayResolution } from "../routing/relay-dispatch.js";

const CRATE = "@gtrabanco/agentic-workflow";
const NOT_THERE = new Set(["ENOENT", "ENOTDIR", "EISDIR"]);
const require = createRequire(import.meta.url);

export interface RelayDispatchWiringDeps {
  /** Pi's agent directory: the scope the global routing file resolves in. */
  agentDir: string;
  /** Reads one text file, `null` when absent. Injected so a suite owns the disk. */
  readFile?: (path: string) => string | null;
  /** The parsed catalog. Absent reads the crate's own shipped manifest. */
  catalog?: unknown;
}

export interface RelayDispatchWiring extends RelayDispatchSeam {
  /** The catalog this seam resolves against, or `null` when the crate's manifest is unreachable. */
  readonly catalogPath: string | null;
}

/** Absent is `null`; anything else throws, because unreadable is not unconfigured. */
const readText = (path: string): string | null => {
  try {
    return readFileSync(path, "utf8");
  } catch (error) {
    if (NOT_THERE.has((error as NodeJS.ErrnoException).code ?? "")) return null;
    throw error;
  }
};

/**
 * The packet as a lane packet, relative and slash-joined, or `null` when it is
 * not one segment below the product's relay root — the only shape this seam
 * owns (a foreign Relay keeps its own dispatch exactly as composed).
 */
function lanePacket(workspace: string, packet: string): string | null {
  const absolute = isAbsolute(packet) ? resolve(packet) : resolve(workspace, packet);
  const rel = relative(workspace, absolute);
  if (rel === "" || rel.startsWith("..") || isAbsolute(rel)) return null;
  const parts = rel.split(sep);
  const rootParts = RELAY_PACKET_ROOT.split("/");
  if (parts.length !== rootParts.length + 1) return null;
  return rootParts.every((part, index) => parts[index] === part) ? parts.join("/") : null;
}

/** One refusal a conductor can act on: the JSON path, the repair, and the escape hatch. */
function refusal(message: string, packet: string): string {
  return (
    `dispatch_relay refused: the pending leg of ${packet} holds no dispatch reference — ${message}. ` +
    "Resolve it with `runner relay tiers <unit> --global <file> --project <file>` and configure that route, " +
    "or pass `model`/`thinkingLevel` yourself: a Relay leg never dispatches on the dispatcher's own model " +
    "(issue #863; skills/unit-lane/references/RELAY.md §Model routing)."
  );
}

export function createRelayDispatchWiring(deps: RelayDispatchWiringDeps): RelayDispatchWiring {
  const readFile = deps.readFile ?? readText;
  let catalogPath: string | null | undefined;
  let catalog: unknown = deps.catalog;

  /** The crate's shipped manifest path, resolved once — never a layout guess. */
  const manifestPath = (): string | null => {
    if (catalogPath === undefined) {
      try {
        catalogPath = require.resolve(`${CRATE}/src/runner/catalog.json`);
      } catch {
        catalogPath = null;
      }
    }
    return catalogPath;
  };

  const catalogOf = (): unknown => {
    if (deps.catalog !== undefined) return deps.catalog;
    if (catalog !== undefined) return catalog;
    const file = manifestPath();
    if (file === null) {
      catalog = null;
      return null;
    }
    try {
      catalog = JSON.parse(readFileSync(file, "utf8"));
    } catch {
      catalog = null;
    }
    return catalog;
  };

  const resolveFor = (call: RelayDispatchCall, packet: string): RelayResolution => {
    const workspace = resolve(call.cwd);
    const lane = lanePacket(workspace, packet);
    if (lane === null) return { kind: "not-applicable", reason: "foreign-packet" };
    const status = readFile(join(workspace, ...lane.split("/"), "status.md"));
    if (status === null) return { kind: "not-applicable", reason: "no-baton" };
    const catalogText = catalogOf();
    if (catalogText === null) {
      return { kind: "refused", reason: refusal(`the crate's catalog is unreachable (${CRATE}/src/runner/catalog.json)`, lane) };
    }
    const paths = configFilePaths(deps.agentDir, workspace);
    const globalText = readFile(paths.global);
    // An untrusted project contributes no project config: the same rule the
    // config loader applies, never a second reading of it.
    const projectText = call.projectTrusted ? readFile(paths.project) : null;
    try {
      const reference = pendingLegReference({ baton: batonOf(status), catalog: catalogText, globalText, projectText });
      if (reference === null) return { kind: "not-applicable", reason: "no-pending-leg" };
      return {
        kind: "reference",
        reference: {
          model: reference.model,
          ...(reference.thinking === "inherit" ? {} : { thinkingLevel: reference.thinking }),
        },
      };
    } catch (error) {
      const message = refusalOf(error);
      if (message === null) throw error;
      return { kind: "refused", reason: refusal(message, lane) };
    }
  };

  return {
    get catalogPath() {
      return manifestPath();
    },
    onToolCall: (call: RelayDispatchCall): RelayDispatchDecision =>
      decideRelayDispatch(call, ({ packet }) => resolveFor(call, packet)),
  };
}
