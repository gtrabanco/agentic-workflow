/**
 * capability-manifest.ts — the `capabilities@1` contract (unit 1109, S3).
 *
 * Every host adapter (Pi classic, Pi Roam, CLI, web) composes the workflow's
 * core from ONE manifest instead of keeping its own list. This module is the
 * machine home of that manifest: the contract id, the closed capability-id
 * vocabulary, and the closed host-requirement vocabulary each capability row
 * declares.
 *
 * Three rules the shape enforces:
 *
 *   * **The capability set is closed.** A capability the core ships is one of
 *     `CAPABILITY_IDS`; a host switch for a name outside it is refused.
 *   * **The host requirement is closed.** Each row declares what the host must
 *     provide — `none` (pure core), `fs`, `subprocess`, `git`, `shell-tool`,
 *     `model-selection`, `ui-picker`, `session-store`, or `external-signals`.
 *     A requirement token outside the set is refused; there is no free-text
 *     escape.
 *   * **The manifest carries no host facts.** It is derived from the core
 *     package tree, so it names capability ids and requirement tokens only —
 *     never a host name, a vendor path or an adapter import (IR6/IR11).
 */

/** The contract id of the capability-manifest document. */
export const CAPABILITIES_CONTRACT_ID = "capabilities@1";

/** The version constant: adding or changing a row bumps this. */
export const CAPABILITIES_VERSION = 1;

/** The closed capability-id vocabulary the core package publishes. */
export const CAPABILITY_IDS = Object.freeze([
  "routing",
  "conductor",
  "guards",
  "config",
  "stateflow",
  "telemetry",
  "signals",
  "host-adapter",
] as const);
export type CapabilityId = (typeof CAPABILITY_IDS)[number];

/** The closed host-requirement vocabulary: what a capability asks of its host. */
export const HOST_REQUIREMENTS = Object.freeze([
  "none",
  "fs",
  "subprocess",
  "git",
  "shell-tool",
  "model-selection",
  "ui-picker",
  "session-store",
  "external-signals",
] as const);
export type HostRequirement = (typeof HOST_REQUIREMENTS)[number];

export const isCapabilityId = (value: unknown): value is CapabilityId =>
  typeof value === "string" && (CAPABILITY_IDS as readonly string[]).includes(value);

export const isHostRequirement = (value: unknown): value is HostRequirement =>
  typeof value === "string" && (HOST_REQUIREMENTS as readonly string[]).includes(value);

/** One capability row of the manifest. */
export interface CapabilityRow {
  readonly id: CapabilityId;
  readonly requires: readonly HostRequirement[];
  readonly module: string;
}

/** The manifest document `@gtrabanco/pi-core` publishes as `CAPABILITIES`. */
export interface CapabilityManifest {
  readonly contract: typeof CAPABILITIES_CONTRACT_ID;
  readonly version: typeof CAPABILITIES_VERSION;
  readonly capabilities: readonly CapabilityRow[];
}

const CAPABILITY_ROW_KEYS = ["id", "requires", "module"] as const;
const MANIFEST_KEYS = ["contract", "version", "capabilities"] as const;

const rejectUnknownKeys = (value: Record<string, unknown>, known: readonly string[], label: string, issues: string[]): void => {
  for (const key of Object.keys(value)) {
    if (!known.includes(key)) issues.push(`${label}.${key}: unknown key`);
  }
};

/**
 * Validate a `capabilities@1` manifest without importing a validator library.
 * Returns the refusal list (empty when valid) — fail-closed at the boundary.
 */
export function validateCapabilityManifest(value: unknown): { ok: boolean; issues: string[] } {
  const issues: string[] = [];
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return { ok: false, issues: ["capabilities: manifest must be an object"] };
  }
  const doc = value as Record<string, unknown>;
  rejectUnknownKeys(doc, MANIFEST_KEYS, "capabilities", issues);
  if (doc.contract !== CAPABILITIES_CONTRACT_ID) issues.push(`capabilities.contract: must be ${CAPABILITIES_CONTRACT_ID}`);
  if (doc.version !== CAPABILITIES_VERSION) issues.push(`capabilities.version: must be ${CAPABILITIES_VERSION}`);
  if (!Array.isArray(doc.capabilities)) {
    issues.push("capabilities.capabilities: must be an array");
    return { ok: false, issues };
  }
  if (doc.capabilities.length === 0) issues.push("capabilities.capabilities: must declare at least one capability");
  for (const [index, row] of doc.capabilities.entries()) {
    const label = `capabilities.capabilities[${index}]`;
    if (typeof row !== "object" || row === null || Array.isArray(row)) {
      issues.push(`${label}: must be an object`);
      continue;
    }
    const entry = row as Record<string, unknown>;
    rejectUnknownKeys(entry, CAPABILITY_ROW_KEYS, label, issues);
    if (!isCapabilityId(entry.id)) issues.push(`${label}.id: ${String(entry.id)} is not in CAPABILITY_IDS`);
    if (!Array.isArray(entry.requires) || entry.requires.length === 0) {
      issues.push(`${label}.requires: must be a non-empty array`);
    } else {
      for (const token of entry.requires) {
        if (!isHostRequirement(token)) issues.push(`${label}.requires: ${String(token)} is not in HOST_REQUIREMENTS`);
      }
    }
    if (typeof entry.module !== "string" || entry.module.length === 0) issues.push(`${label}.module: must be a non-empty string`);
  }
  return { ok: issues.length === 0, issues };
}
