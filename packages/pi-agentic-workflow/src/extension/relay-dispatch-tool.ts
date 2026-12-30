/**
 * relay-dispatch-tool — the crate-owned leg-dispatch surface (issue #963).
 *
 * A leg dispatched from a workflow Relay packet (`.agentic-workflow/relays/<name>`)
 * is named, described and transported by THIS package's own code, on whichever
 * transport is available — never by a foreign tool's composition. pi-relay's
 * `dispatch_relay` stays for foreign packets (the namespace prefix keeps the
 * two tool tokens distinct, D1), and this tool owns only the packets under the
 * product's relay root (the crate's own `RELAY_PACKET_ROOT`).
 *
 * Nothing here re-derives a rule: the leg identity, the session name, the
 * metadata and the transport resolution are the crate's (`relay/dispatch.mjs`),
 * so `relay check`, `relay tiers` and this tool cannot disagree. What this
 * module owns is the dispatch itself — packet validation, one handover prompt
 * (D9), the shared subagent manager handle (D3, never a second manager), the
 * pi-web `pi-web:session-dispatch:v1` bridge emit (the host's human-consent
 * gate stays intact) and the one packet-log line naming the transport
 * (AC2/D10).
 *
 * Pi-free: the host, the manager, the environment and the extension probes are
 * injected, so every transport is exercised with no session and no network.
 */

import { appendFileSync, existsSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { basename, isAbsolute, join, relative, resolve, sep } from "node:path";

import {
  batonOf,
  legIdentityOf,
  markDispatched,
  RELAY_IDENTITY_NAMESPACE,
  RELAY_PACKET_ROOT,
  refusalOf,
  resolveTransport,
} from "@gtrabanco/agentic-workflow/relay/dispatch";

import { createConfigApi } from "@gtrabanco/agentic-workflow/config/api";

import { configFilePaths } from "@gtrabanco/pi-core/config/load";
import type { WorkflowToolSpec } from "./workflow-tools.js";
import { WORKFLOW_TOOLS_NAMESPACE } from "./workflow-tools.js";

/** The tool's name in the `agentic-workflow` namespace (issue #274, D1). */
export const RELAY_DISPATCH_TOOL_NAME = "agentic_workflow_dispatch_relay";

/** The bridge channel pi-web's session-dispatch protocol listens on. */
export const SESSION_DISPATCH_CHANNEL = "pi-web:session-dispatch:v1";

/** The three durable documents every packet carries; all are validated before dispatch. */
const PACKET_DOCUMENTS = ["charter.md", "status.md", "log.md"] as const;
const MAX_PACKET_DOCUMENT_BYTES = 256 * 1024;

/** pi-web's own leg grammar (`requireRelayLeg`): 1–32 simple leading-alphanumeric chars. */
const LEG_RE = /^[a-zA-Z0-9][a-zA-Z0-9._-]{0,31}$/u;

/** The symbol pi-extensible-workflows uses for its one shared manager handle (D3). */
const SUBAGENT_MANAGER_KEY = Symbol.for("pi-extensible-workflows.subagent-manager");

const CRATE = "@gtrabanco/agentic-workflow";
const require = createRequire(import.meta.url);
const NOT_THERE = new Set(["ENOENT", "ENOTDIR", "EISDIR"]);

const readIfExists = (path: string): string | null => {
  try {
    return readFileSync(path, "utf8");
  } catch (error) {
    if (NOT_THERE.has((error as NodeJS.ErrnoException).code ?? "")) return null;
    throw error;
  }
};

/** A host shaped to carry pi-web's event bus: only `events.emit` is read. */
export interface RelayDispatchHost {
  events?: { emit?: (channel: string, payload: Record<string, unknown>) => void };
}

/** The manager handle the subagent transport runs through (D3 — shared, never built here). */
export interface RelayDispatchManager {
  run: (request: Record<string, unknown>) => Promise<unknown>;
}

/** One extension transport `auto` probes (already consented — the #859 gate, P3). */
export interface RelayDispatchExtension {
  name: string;
  canDispatch?: () => boolean;
}

export interface RelayDispatchInput {
  packet: string;
  leg: string;
  /** Target workspace override; resolved against the dispatching session's cwd. */
  cwd?: string;
  model?: string;
  thinkingLevel?: string;
  /** The dispatching session's project root. */
  sessionCwd: string;
  agentDir: string;
  projectTrusted: boolean;
  host?: RelayDispatchHost;
  manager?: RelayDispatchManager;
  env?: Record<string, string | undefined>;
  extensions?: RelayDispatchExtension[];
}

export interface RelayDispatchResult {
  leg: string;
  name: string;
  transport: string;
  transportSource: string;
  sessionId?: string;
  cwd: string;
  logWritten: boolean;
  logError?: string;
}

/**
 * The one shared manager handle the subagents layer publishes in this process
 * (D3): the relay tool reads it instead of constructing a second manager.
 * `undefined` when the layer is not loaded.
 */
export function sharedSubagentManager(): RelayDispatchManager | undefined {
  const candidate = (globalThis as unknown as Record<symbol, unknown>)[SUBAGENT_MANAGER_KEY];
  return candidate !== null &&
    typeof candidate === "object" &&
    typeof (candidate as { run?: unknown }).run === "function"
    ? (candidate as RelayDispatchManager)
    : undefined;
}

/** The packet relative and slash-joined, or `null` when it is not a lane packet. */
function lanePacket(workspace: string, packet: string): string | null {
  const absolute = isAbsolute(packet) ? resolve(packet) : resolve(workspace, packet);
  const rel = relative(workspace, absolute);
  if (rel === "" || rel.startsWith("..") || isAbsolute(rel)) return null;
  const parts = rel.split(sep);
  const rootParts = RELAY_PACKET_ROOT.split("/");
  if (parts.length !== rootParts.length + 1) return null;
  return rootParts.every((part, index) => parts[index] === part) ? parts.join("/") : null;
}

/** Validate the three durable packet documents before any dispatch. */
function packetFaults(workspace: string, lane: string): string[] {
  const packetDir = join(workspace, ...lane.split("/"));
  const faults: string[] = [];
  for (const document of PACKET_DOCUMENTS) {
    const path = join(packetDir, document);
    if (!existsSync(path)) {
      faults.push(`${document} is missing from ${lane}`);
      continue;
    }
    let info;
    try {
      info = statSync(path);
    } catch {
      faults.push(`${document} cannot be read`);
      continue;
    }
    if (!info.isFile() || info.size === 0) {
      faults.push(`${document} must be a non-empty regular file`);
      continue;
    }
    if (info.size > MAX_PACKET_DOCUMENT_BYTES) {
      faults.push(`${document} exceeds the ${MAX_PACKET_DOCUMENT_BYTES}-byte document limit`);
      continue;
    }
    const text = readFileSync(path, "utf8");
    if (text.trim() === "" || text.includes("\u0000")) faults.push(`${document} must contain saved text`);
  }
  return faults;
}

/** The one refusal vocabulary: what was wrong and the repair a conductor can act on. */
function refuse(message: string): Error {
  return new Error(
    `${RELAY_DISPATCH_TOOL_NAME} refused: ${message}. ` +
      "Resolve the route with `runner relay tiers <unit> --global <file> --project <file>` and configure it, " +
      "or pass `model`/`thinkingLevel` yourself (issue #963; skills/unit-lane/references/RELAY.md §Model routing).",
  );
}

/** The one handover prompt both transports carry verbatim (D9 — pointer-shaped, no summary). */
function handoverPrompt(workspace: string, packetDir: string, relayName: string, leg: string): string {
  return [
    `Continue Relay ${JSON.stringify(relayName)}, leg ${leg}, in ${JSON.stringify(workspace)}.`,
    "Load the `relay` and `relay-runner` skills.",
    `Read ${JSON.stringify(join(packetDir, "charter.md"))} and ${JSON.stringify(join(packetDir, "status.md"))}.`,
    "The charter is the agreed goal and status.md is the actual baton. Consult the saved history and supporting documents only as needed; do not substitute dispatch prose for the packet.",
    "Check the finish line against the current work and choose the next useful slice.",
    `When this leg ends the relay: run the close-out ladder — push the branch, open the PR (\`Closes #<issue>\`, the unit doc as verification record), post the /review-change receipt at the PR head, record \`Review: receipt current at <40-hex>[ · pr <url>]\` in status.md, and run \`runner relay check ${relayName}\` to PASS before writing \`State: Complete\`.`,
    "Make progress and the record durable, then hand off once, complete, or signal that you need help.",
  ].join("\n");
}

/** The pi-web transport: emit the versioned bridge channel; the host's admission gate stays intact. */
async function dispatchBridge(host: RelayDispatchHost, input: Record<string, unknown>): Promise<{ sessionId?: string }> {
  const events = host?.events;
  if (typeof events?.emit !== "function") {
    throw new Error(
      `${RELAY_DISPATCH_TOOL_NAME} refused: the pi-web transport needs PI WEB's session dispatch bridge (${SESSION_DISPATCH_CHANNEL}) — this host publishes no event bus; no session was dispatched`,
    );
  }
  let accepted: Promise<{ sessionId?: unknown }> | undefined;
  events.emit(SESSION_DISPATCH_CHANNEL, {
    input,
    accept: (result: Promise<{ sessionId?: unknown }>) => {
      accepted = result;
    },
  });
  if (accepted === undefined) {
    throw new Error(
      `${RELAY_DISPATCH_TOOL_NAME} refused: Relay dispatch requires PI WEB's session dispatch bridge (${SESSION_DISPATCH_CHANNEL}); no session was dispatched`,
    );
  }
  const result = await accepted;
  return typeof result?.sessionId === "string" ? { sessionId: result.sessionId } : {};
}

/** The subagent transport: one shared manager run per leg (D3, PE-005). */
async function dispatchSubagent(
  manager: RelayDispatchManager,
  request: Record<string, unknown>,
): Promise<{ sessionId?: string }> {
  const record = (await manager.run(request)) as { id?: unknown } | null;
  return typeof record?.id === "string" ? { sessionId: record.id } : {};
}

/** The crate's shipped catalog manifest — the one source of the leg tiers. */
function shippedCatalog(): unknown {
  try {
    return JSON.parse(readFileSync(require.resolve(`${CRATE}/runner/catalog.json`), "utf8"));
  } catch {
    return null;
  }
}

/**
 * Compose and dispatch one leg. Every rule is another owner's: the baton
 * grammar `batonOf`'s, the identity `legIdentityOf`'s, the transport
 * `resolveTransport`'s. This function is the orchestration; host, manager,
 * env and extensions ride the deps so a suite exercises every transport.
 */
export async function runRelayDispatch(input: RelayDispatchInput): Promise<RelayDispatchResult> {
  const workspace = resolve(input.sessionCwd, input.cwd ?? ".");
  const lane = lanePacket(workspace, input.packet);
  if (lane === null) {
    throw refuse(
      `the packet is not ours — this tool is refused for \`${input.packet}\`: it is not one directory below ${RELAY_PACKET_ROOT}, so pi-relay's dispatch_relay handles it (D1)`,
    );
  }
  if (typeof input.leg !== "string" || !LEG_RE.test(input.leg)) {
    throw new Error(
      `${RELAY_DISPATCH_TOOL_NAME} refused: leg must be a string of 1–32 letters, digits, dots, underscores or hyphens, starting with a letter or digit`,
    );
  }
  const faults = packetFaults(workspace, lane);
  if (faults.length > 0) {
    throw new Error(`${RELAY_DISPATCH_TOOL_NAME} refused: ${lane} is not a dispatchable Relay packet — ${faults.join("; ")}`);
  }

  const catalog = shippedCatalog();
  const statusPath = join(workspace, ...lane.split("/"), "status.md");
  const statusText = readFileSync(statusPath, "utf8");
  const baton = batonOf(statusText);
  // The dispatched cursor (issue #1161, S1): a leg already holding this cursor
  // is refused before the fresh dispatch starts — the second conductor reading
  // `dispatched (session …)` must not touch the checkout the holder owns.
  if (baton.session !== null && baton.transport !== null) {
    throw new Error(
      `${RELAY_DISPATCH_TOOL_NAME} refused: the baton's leg cursor is already dispatched (session ${baton.session} · transport ${baton.transport}) — the single-writer rule keeps one holder per checkout; wait for that session, or replace the cursor under the owner's recorded override`,
    );
  }
  // The config loader owns file resolution; the identity owner reads the two
  // texts the host itself resolves (`configFilePaths`), never a second reading.
  const paths = configFilePaths(input.agentDir, workspace);
  const globalText = readIfExists(paths.global);
  const projectText = input.projectTrusted ? readIfExists(paths.project) : null;

  let identity;
  try {
    identity = legIdentityOf({
      baton,
      catalog,
      relayName: basename(lane),
      packetPath: lane,
      globalText,
      projectText,
    });
  } catch (error) {
    const message = refusalOf(error);
    if (message === null) throw error;
    throw refuse(message);
  }
  if (identity === null) {
    throw new Error(
      `${RELAY_DISPATCH_TOOL_NAME} refused: ${lane} owes no leg — the baton's state/cursor names none (${baton.state ?? "unreadable"}, phase ${baton.phase ?? "-"})`,
    );
  }

  // The transport decision is the crate's (issue #963 S4/D6): `relay.transport`
  // read through the crate's own config API — the same owner `relay check`
  // reads — so "absent reads auto" has one home. `auto` probes the consented
  // extensions, the bridge and the subagent manager in the owner's order. An
  // untrusted project contributes no project config, the same rule the config
  // loader applies (issue #863, fold F3).
  let relayTransport: string | null = null;
  try {
    const got = input.projectTrusted
      ? (createConfigApi({ projectDir: workspace }).get("resolved", ["relay", "transport"]) as { value?: unknown })
      : null;
    relayTransport = typeof got?.value === "string" ? got.value : null;
  } catch {
    relayTransport = null;
  }
  let resolved;
  try {
    resolved = resolveTransport({
      transport: typeof relayTransport === "string" ? relayTransport : null,
      env: input.env ?? process.env,
      extensions: input.extensions ?? [],
      cwd: workspace,
    });
  } catch (error) {
    const message = refusalOf(error);
    if (message === null) throw error;
    throw refuse(message);
  }
  const transport = resolved.transport;

  // The cursor the identity composed is the leg this dispatch carries.
  const leg = identity.leg ?? input.leg;
  // One composed prompt, both transports carry it verbatim (S10/D9).
  const prompt = handoverPrompt(workspace, join(workspace, ...lane.split("/")), identity.metadata.relayName, leg);
  const metadata = { [RELAY_IDENTITY_NAMESPACE]: { ...identity.metadata, transport } };
  const model = input.model ?? identity.metadata.model;
  const thinking = input.thinkingLevel ?? identity.metadata.thinking;

  let dispatched: { sessionId?: string };
  if (transport === "pi-web") {
    dispatched = await dispatchBridge(input.host ?? {}, {
      prompt,
      cwd: workspace,
      name: identity.name,
      metadata,
      model,
      ...(thinking === "inherit" ? {} : { thinkingLevel: thinking }),
    });
  } else if (transport === "subagent") {
    const manager = input.manager ?? sharedSubagentManager();
    if (manager === undefined) {
      throw new Error(
        `${RELAY_DISPATCH_TOOL_NAME} refused: the subagent transport needs the shared subagents manager (pi-extensible-workflows), which is not loaded in this session`,
      );
    }
    dispatched = await dispatchSubagent(manager, {
      prompt,
      mode: "background",
      label: identity.name,
      model,
      ...(thinking === "inherit" ? {} : { thinkingLevel: thinking }),
      metadata,
    });
  } else {
    throw new Error(
      `${RELAY_DISPATCH_TOOL_NAME} refused: the transport \`${transport}\` has no executor here — an extension transport registers its own runner subcommand (issue #859)`,
    );
  }

  // The dispatched span lands in the baton the moment the session starts: the
  // cursor the next conductor reads is the fact the leg is running (issue
  // #1161 S1). A session-less dispatch has no id to claim with, so the cursor
  // stays bare — never a fabricated holder.
  if (typeof dispatched.sessionId === "string" && dispatched.sessionId !== "") {
    try {
      const marked = markDispatched({
        statusText,
        leg,
        session: dispatched.sessionId,
        transport,
      });
      if (marked.statusText !== statusText) writeFileSync(statusPath, marked.statusText);
    } catch {
      // The dispatch already started the session: a cursor write that could
      // not land is reported on the receipt, never fails the dispatch.
    }
  }

  // AC2/D10: the one packet-log line naming the transport used.
  const logged = appendTransportLine(join(workspace, ...lane.split("/"), "log.md"), leg, transport, resolved.source);

  return {
    leg,
    name: identity.name,
    transport,
    transportSource: resolved.source,
    ...(dispatched.sessionId === undefined ? {} : { sessionId: dispatched.sessionId }),
    cwd: workspace,
    logWritten: logged.ok,
    ...(logged.error === undefined ? {} : { logError: logged.error }),
  };
}

/** Append the one packet-log line naming the transport the leg dispatched on (AC2/D10). */
function appendTransportLine(
  logPath: string,
  leg: string,
  transport: string,
  source: string,
): { ok: boolean; error?: string } {
  const line = `- ${new Date().toISOString().slice(0, 10)} — Leg ${leg} dispatched on transport: ${transport} (${source})\n`;
  try {
    appendFileSync(logPath, line);
    return { ok: true };
  } catch (error) {
    // The log is the durable record: a write failure never fails a dispatch
    // that already started the session, but it is reported on the receipt
    // (fold F4 — a lost record is a data-integrity defect, never silent).
    return { ok: false, error: `${logPath}: ${(error as Error).message}` };
  }
}

/** The tool's output schema: the dispatch result as structured content. */
export function relayDispatchOutputSchema(): Record<string, unknown> {
  return {
    type: "object",
    additionalProperties: true,
    required: ["leg", "name", "transport", "transportSource"],
    properties: {
      leg: { type: "string" },
      name: { type: "string" },
      transport: { type: "string" },
      transportSource: { type: "string" },
      sessionId: { type: "string" },
      cwd: { type: "string" },
      logWritten: { type: "boolean" },
      logError: { type: "string" },
    },
  };
}

/**
 * The Pi-free tool spec for `agentic_workflow_dispatch_relay`, in the
 * `agentic-workflow` namespace beside its `agentic_workflow_*` siblings (D1).
 * `execute(params, cwd)` is the Pi-free seam the adapter translates; the host,
 * manager, env, agent dir and extension probes ride the deps.
 */
export function relayDispatchToolSpec(
  deps: {
    host?: RelayDispatchHost;
    manager?: RelayDispatchManager;
    env?: Record<string, string | undefined>;
    agentDir?: () => string;
    projectTrusted?: () => boolean;
    extensions?: RelayDispatchExtension[];
  } = {},
): WorkflowToolSpec {
  return {
    name: RELAY_DISPATCH_TOOL_NAME,
    label: "agentic-workflow dispatch relay",
    description:
      "Dispatch one leg of a workflow Relay packet (`.agentic-workflow/relays/<name>`) as a fresh session: composes the leg's identity (name, metadata), one handover prompt, and dispatches on the resolved transport (pi-web bridge, subagent, or a consented extension). Requires explicit human approval before initial dispatch. Use once as the final operational action, then report a brief summary.",
    parameters: {
      type: "object",
      additionalProperties: false,
      required: ["packet", "leg"],
      properties: {
        packet: { type: "string", description: "Saved Relay packet directory containing charter.md, status.md and log.md. Relative paths resolve in the target workspace." },
        leg: { type: "string", description: 'String identity of the leg being dispatched, for example "2" or "R1-a".' },
        cwd: { type: "string", description: "Target workspace of the same registered project. Omit to use this session's workspace." },
        model: { type: "string", description: "Exact provider/model-id override. Set only when instructed to select a specific model." },
        thinkingLevel: { type: "string", enum: ["off", "minimal", "low", "medium", "high", "xhigh", "max"], description: "Thinking-level override." },
      },
    },
    outputSchema: relayDispatchOutputSchema(),
    exposure: "deferred",
    namespace: WORKFLOW_TOOLS_NAMESPACE,
    async execute(params, cwd, ctx) {
      // The trust flag is the host's own per-call answer (`ctx.isProjectTrusted()`)
      // — an untrusted project contributes no project config (issue #863, fold F3).
      const projectTrusted = ctx?.isProjectTrusted?.() ?? deps.projectTrusted?.() ?? false;
      const text = (key: string): string | undefined =>
        typeof params[key] === "string" && params[key] !== "" ? (params[key] as string) : undefined;
      const packet = text("packet");
      const leg = text("leg");
      if (packet === undefined || leg === undefined) {
        throw new Error(`${RELAY_DISPATCH_TOOL_NAME} refused: \`packet\` and \`leg\` are required strings`);
      }
      const result = await runRelayDispatch({
        packet,
        leg,
        sessionCwd: cwd,
        agentDir: deps.agentDir?.() ?? process.env.PI_CODING_AGENT_DIR ?? "",
        projectTrusted,
        host: deps.host,
        manager: deps.manager,
        env: deps.env,
        extensions: deps.extensions,
        ...(text("cwd") === undefined ? {} : { cwd: text("cwd") }),
        ...(text("model") === undefined ? {} : { model: text("model") }),
        ...(text("thinkingLevel") === undefined ? {} : { thinkingLevel: text("thinkingLevel") }),
      });
      return {
        text: `Started Relay leg ${result.leg} as session ${result.name} on transport ${result.transport} (${result.transportSource})${result.sessionId ? ` as ${result.sessionId}` : ""} in ${result.cwd}.`,
        structuredContent: result,
      };
    },
  };
}
