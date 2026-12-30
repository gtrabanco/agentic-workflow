/**
 * The unified config machine contract (issue #427).
 *
 * Three layers meet here and nowhere else:
 *  - the base feature sections the framework owns (`logSession`, `memory`,
 *    `telemetry`, `guards`, `advance`, `pathProtection`);
 *  - the extension contract a package ships (its own section, its own file);
 *  - the fill-in resolver: project over global, then shipped defaults only for
 *    keys the operator left UNDEFINED (never a deep merge of defaults).
 *
 * The package stays dependency-free: the validator is the subset of JSON Schema
 * this contract publishes, and the emitted `config.schema.json` is generated
 * from the same descriptors a runtime uses, so the two cannot drift.
 */

import { CONTENT_AUTHOR_ASSOCIATIONS } from "./content-guard.js";
import {
  DECISION_CONSUMERS,
  DECISION_CONSUMER_SWITCHES,
  validateDecisionProviderEntry,
} from "./decision-model.js";
import { DOC_RETENTION_DEFAULTS, DOC_RETENTION_MODES, DOC_RETENTION_SCHEMA } from "./doc-retention.js";
import { TELEMETRY_DISABLEABLE_FIELDS } from "./telemetry.js";

export type ConfigCategory = "feature" | "pi";

export interface JsonSchema {
  $schema?: string;
  $id?: string;
  title?: string;
  type?: string | readonly string[];
  properties?: Record<string, JsonSchema>;
  additionalProperties?: boolean | JsonSchema;
  required?: readonly string[];
  enum?: readonly unknown[];
  const?: unknown;
  items?: JsonSchema;
  minItems?: number;
  maxItems?: number;
  minLength?: number;
  maxLength?: number;
  minimum?: number;
  maximum?: number;
  pattern?: string;
  anyOf?: readonly JsonSchema[];
  oneOf?: readonly JsonSchema[];
  description?: string;
  default?: unknown;
}

export interface ConfigSectionSpec {
  key: string;
  category: ConfigCategory;
  file: string;
  /** `[key]` for a section inside the base file; `[]` for an extension file root. */
  path: readonly string[];
  description: string;
  schema: JsonSchema;
  defaults: Record<string, unknown>;
  /** A section-specific project-over-global merge; absent means deep-merge. */
  merge?: (globalValue: unknown, projectValue: unknown) => unknown;
  /**
   * A refinement the JSON-Schema subset cannot express — a pattern that has to
   * compile, a name that may not shadow a closed vocabulary. It runs after the
   * schema and returns its own issues; every reader (`validateSectionValue`) sees
   * it, so no consumer can accept a value another one refuses.
   */
  refine?: (value: unknown) => ConfigIssue[];
}

export interface ConfigIssue {
  path: string;
  message: string;
}

export const CONFIG_EXTENSION_CONTRACT = "config-extension@1";

/** What a package ships (and the CLI discovers) to publish its own section. */
export interface ConfigExtensionDescriptor {
  contract: typeof CONFIG_EXTENSION_CONTRACT;
  key: string;
  file: string;
  description: string;
  schema: JsonSchema;
  defaults: Record<string, unknown>;
}

/**
 * The base config's canonical identity (#740 S4): the stem, never a file name.
 * A scope directory carries `<stem>.json`, `<stem>.jsonc` or `<stem>.json5`, and
 * every reader resolves the stem with the same precedence.
 */
export const BASE_CONFIG_STEM = "agentic-workflow";

/** The extensions a config file may carry, in resolution order (#740 S2). */
export const CONFIG_FILE_EXTENSIONS = Object.freeze([".json", ".jsonc", ".json5"] as const);

/** The extension a new config file is created with (#740 S3). */
export const DEFAULT_CONFIG_EXTENSION = ".json5";

export const CONFIG_EXTENSIONS_DIR = "config-extensions";

/** Every file name a stem may occupy, in silent precedence order. */
export function configFileCandidates(stem: string): string[] {
  return CONFIG_FILE_EXTENSIONS.map((extension) => `${stem}${extension}`);
}

/**
 * The file a stem occupies: the first candidate the caller's `exists` predicate
 * reports, or the create name when none does. The predicate takes the file NAME
 * so each host resolves inside its own scope directory (or over its own seam).
 */
export function resolveConfigFileName(stem: string, exists: (fileName: string) => boolean): string {
  for (const candidate of configFileCandidates(stem)) {
    if (exists(candidate)) return candidate;
  }
  return `${stem}${DEFAULT_CONFIG_EXTENSION}`;
}

const LOG_SESSION_MAX_ARGV = 32;
const LOG_SESSION_MAX_TIMEOUT_MS = 60_000;
const PATH_GLOB_MAX_LENGTH = 512;
const PATH_REQUIREMENTS = ["none", "justification", "approval"] as const;
const GIT_IDENTITY_ALLOW_MAX = 64;
const PATH_OPERATIONS = ["create", "modify", "delete", "rename"] as const;
const PATH_PHASE_STATES = ["pre-freeze", "post-freeze", "always"] as const;

/**
 * The guard disposition vocabulary (issue #626). One publisher, three values:
 *
 *   * `allow` — the guard stands down and the action runs untouched;
 *   * `deny` — the guard refuses without asking, and its reason teaches the
 *     supported route;
 *   * `ask` — the guard asks the operator when the host has a UI, and answers
 *     `deny` when it cannot ask (a headless session is never asked).
 *
 * `deny` replaces the retired `block` spelling: `block` named the mechanism, not
 * the decision, and read as "stops" rather than "refuses".
 */
export const GUARD_MODES = Object.freeze(["allow", "deny", "ask"] as const);
export type GuardMode = (typeof GUARD_MODES)[number];

/**
 * The guards whose disposition is configurable, in the order the reference
 * table documents them (issue #626). A guard not named here has no disposition
 * on purpose: `pathProtection` is tighten-only and `contentGuard` is always on,
 * so neither can be turned off from config.
 */
export const GUARD_NAMES = Object.freeze(["gitIdentity", "toolChoice", "receipt", "planLedger"] as const);
export type GuardName = (typeof GUARD_NAMES)[number];

/** What every carrier reads: the global default plus each guard resolved. */
export interface ResolvedGuardConfig extends Record<GuardName, GuardMode> {
  default: GuardMode;
}

const publish = (schema: JsonSchema): JsonSchema => ({ ...schema });

const LOG_SESSION_SCHEMA: JsonSchema = publish({
  anyOf: [
    { type: "boolean" },
    { type: "integer", enum: [0, 1] },
    { type: "string", enum: ["on", "off"] },
    {
      type: "object",
      additionalProperties: false,
      properties: {
        enabled: { type: "boolean", description: "Append the mechanical entry to docs/LOGS.md." },
        // `null` is the shipped "no publisher": the resolver normalizes any
        // non-object to null, so the schema accepts exactly what the default
        // materializes and what `config list` reports.
        publisher: {
          description: "The publisher command run at the session boundary; null means no publisher.",
          anyOf: [
            { type: "null" },
            {
              type: "object",
              additionalProperties: false,
              required: ["command"],
              properties: {
                command: {
                  type: "array",
                  items: { type: "string", minLength: 1 },
                  minItems: 1,
                  maxItems: LOG_SESSION_MAX_ARGV,
                  description: "The command and its arguments, run without a shell.",
                },
                timeoutMs: {
                  type: "integer",
                  minimum: 1,
                  maximum: LOG_SESSION_MAX_TIMEOUT_MS,
                  description: "How long the publisher may run before it is abandoned, in milliseconds.",
                },
              },
            },
          ],
        },
      },
    },
  ],
});

const PATH_PROTECTION_SCHEMA: JsonSchema = publish({
  type: "object",
  additionalProperties: false,
  description: "A tighten-only override: the shipped floor is always kept.",
  properties: {
    protectedGlobs: {
      type: "array",
      items: { type: "string", minLength: 1, maxLength: PATH_GLOB_MAX_LENGTH },
      description: "Extra globs to protect, on top of the shipped floor.",
    },
    requirements: {
      type: "object",
      additionalProperties: false,
      description: "Per phase and operation requirement overrides; a value raises the floor, never lowers it.",
      properties: Object.fromEntries(
        PATH_PHASE_STATES.map((state) => [
          state,
          {
            type: "object",
            additionalProperties: false,
            description: `Requirements for ${state} writes (none, justification or approval).`,
            properties: Object.fromEntries(
              PATH_OPERATIONS.map((operation) => [
                operation,
                {
                  type: "string",
                  enum: [...PATH_REQUIREMENTS],
                  description: `The requirement for a ${operation} ${state === "always" ? "at any phase" : `in the ${state} phase`}.`,
                },
              ]),
            ),
          } satisfies JsonSchema,
        ]),
      ),
    },
  },
});

/**
 * The approved identity a project publishes for its commits (issue #514).
 *
 * `enforce` is what the carriers act on: `off` is inert (the shipped default, so
 * an unconfigured project is never blocked), `commit` enables the pre-commit
 * hook, `push` enables the push-range check on any remote,
 * `push-upstream` enables it only on the branch's tracked upstream remote, and
 * the `commit-and-push*` pair is both halves with the same scope (issue #546).
 * `approved` declares only the facts a project wants verified; an absent field
 * is not checked. `signing` decides what a signature means to the project
 * (`required`, `allowed`, `off` for a sign-off workflow) and `signingKeys` is the
 * per-machine form of `signingKey`. `agentGuard.allow` names the config writes a
 * project permits without asking; the guard's own disposition is
 * `guard.gitIdentity.mode` (issue #626), never a second `mode` here.
 */
const GIT_IDENTITY_SCHEMA: JsonSchema = publish({
  type: "object",
  additionalProperties: false,
  description: "The approved commit identity and the agent-side config-write guard.",
  properties: {
    enforce: {
      type: "string",
      enum: ["off", "commit", "push", "push-upstream", "commit-and-push", "commit-and-push-upstream"],
      description: "When the identity check runs: off, commit, push, push-upstream, or the commit-and-push pair.",
    },
    approved: {
      type: "object",
      additionalProperties: false,
      description: "Only the declared facts are verified; an absent field is not checked.",
      properties: {
        name: { type: "string", minLength: 1, description: "git user.name, matched case-insensitively." },
        email: { type: "string", minLength: 3, description: "git user.email, matched case-insensitively." },
        fullName: { type: "string", minLength: 1, description: "The legal name a signing key's UID must carry." },
        format: { type: "string", enum: ["openpgp", "ssh"], description: "The signing key format: openpgp or ssh." },
        signingKey: { type: "string", minLength: 1, description: "The resolved signing key: key id, fingerprint or path." },
        signingKeys: {
          type: "array",
          items: { type: "string", minLength: 1 },
          minItems: 1,
          description: "The per-machine keys: a resolved key matching any of these is approved (issue #546).",
        },
        signing: {
          type: "string",
          enum: ["required", "allowed", "off"],
          description:
            "required: a commit must carry a signature from an approved key. allowed (default): signing is optional, and a resolved key is verified when one resolves. off: the project approves unsigned commits, so a signed one is refused.",
        },
      },
    },
    agentGuard: {
      type: "object",
      additionalProperties: false,
      description: "The model-facing half of the identity guard: the config keys the agent may write without asking.",
      properties: {
        allow: {
          type: "array",
          items: { type: "string", minLength: 1 },
          maxItems: GIT_IDENTITY_ALLOW_MAX,
          description: "Config keys the agent may write without asking (e.g. user.name).",
        },
      },
    },
  },
});

/**
 * The guard dispositions (issue #626): one global default and one entry per
 * guard, each a single `mode`. The shape is deliberately flat — a guard that
 * needs an option other than its disposition owns a section of its own and
 * never grows a second `mode` here.
 */
const GUARD_SECTION_SCHEMA: JsonSchema = publish({
  type: "object",
  additionalProperties: false,
  description:
    "One disposition per guard: allow (the guard stands down), deny (it refuses without asking) or ask (it asks when the host has a UI, and denies when it cannot). `default` is what every guard falls back to; a guard's own `mode` overrides it. Guards that can be configured here: gitIdentity, toolChoice, receipt, planLedger. Always on and not configurable: pathProtection (tighten-only) and contentGuard (no bypass).",
  properties: {
    default: {
      type: "string",
      enum: [...GUARD_MODES],
      description: "The disposition every guard falls back to when its own entry declares no mode. Shipped: ask.",
    },
    gitIdentity: {
      type: "object",
      additionalProperties: false,
      description:
        "The agent-side `git config` write guard (issue #514). `ask` can really ask; a session with no UI is refused in every mode except `allow`.",
      properties: { mode: { type: "string", enum: [...GUARD_MODES], description: "This guard's disposition; absent falls back to guard.default." } },
    },
    toolChoice: {
      type: "object",
      additionalProperties: false,
      description: "The command-time `rg`/`bun` carrier (issue #610). This guard cannot ask, so `ask` answers as `deny`.",
      properties: { mode: { type: "string", enum: [...GUARD_MODES], description: "This guard's disposition; absent falls back to guard.default." } },
    },
    receipt: {
      type: "object",
      additionalProperties: false,
      description: "The inline PR-receipt guard (issue #182). This guard cannot ask, so `ask` answers as `deny`.",
      properties: { mode: { type: "string", enum: [...GUARD_MODES], description: "This guard's disposition; absent falls back to guard.default." } },
    },
    planLedger: {
      type: "object",
      additionalProperties: false,
      description:
        "The plan-close ledger guard (issue #842): a unit-doc write that leaves plan outputs with no obligation ledger is refused with the reason and the repair command. This guard cannot ask, so `ask` answers as `deny`; a design-stage write never triggers it, because the due-condition — plan outputs present — is the check, not the disposition.",
      properties: { mode: { type: "string", enum: [...GUARD_MODES], description: "This guard's disposition; absent falls back to guard.default." } },
    },
  },
});

/**
 * The `guard` section as every carrier reads it: the global default, then each
 * guard resolved to the value its own entry declares or, failing that, the
 * default. A value the schema refuses is never honoured — the shipped `ask`
 * stands, so a typo can never silently allow a guard.
 */
export function normalizeGuard(value: unknown): ResolvedGuardConfig {
  const section = isRecord(value) ? value : {};
  const read = (candidate: unknown): GuardMode | undefined =>
    (GUARD_MODES as readonly unknown[]).includes(candidate) ? (candidate as GuardMode) : undefined;
  const fallback = read(section.default) ?? "ask";
  const resolved: ResolvedGuardConfig = { default: fallback } as ResolvedGuardConfig;
  for (const name of GUARD_NAMES) {
    const entry = section[name];
    resolved[name] = (isRecord(entry) ? read(entry.mode) : undefined) ?? fallback;
  }
  return resolved;
}

function requirementMatrixDefault(): Record<string, unknown> {
  return {};
}

/**
 * The author-provenance policy for third-party forge content (issue #470).
 *
 * There is no `enabled` switch on purpose: a bypass is exactly the setting the
 * layer exists to deny, and an unconfigured project must run the strictest
 * policy (trusted roles only) rather than nothing. A project that needs a wider
 * role set or a named login widens it here, explicitly and visibly.
 */
const CONTENT_GUARD_SCHEMA: JsonSchema = publish({
  type: "object",
  additionalProperties: false,
  description: "Author-provenance policy for third-party forge content: which authors are ingested as readable content.",
  properties: {
    trustedRoles: {
      type: "array",
      items: { type: "string", enum: [...CONTENT_AUTHOR_ASSOCIATIONS] },
      maxItems: CONTENT_AUTHOR_ASSOCIATIONS.length,
      description: "The author associations whose content may be ingested; every other association is excluded and declared.",
    },
    allowLogins: {
      type: "array",
      items: { type: "string", minLength: 1 },
      description: "Logins admitted regardless of association — an explicit, reviewable exception list.",
    },
    denyLogins: {
      type: "array",
      items: { type: "string", minLength: 1 },
      description: "Logins excluded regardless of association; a deny always beats an allow.",
    },
  },
});

/**
 * One provided list, or `null` when it is not one: a side that cannot be read is
 * never filtered into something that looks legal. `undefined` (absent) reads as
 * the empty list, which is what the union below means by "nothing declared".
 */
function readList(value: unknown): string[] | null {
  if (value === undefined) return [];
  if (!Array.isArray(value)) return null;
  if (value.some((entry) => typeof entry !== "string")) return null;
  return value;
}

/**
 * Content guard merges by tightening, never by replacement: `trustedRoles`
 * intersects (a project may narrow what a global value admitted, never widen
 * it), the login lists union, and a side that is absent passes the other through.
 * An unknown key is passed through untouched so strict validation reports it
 * instead of the merge swallowing it — and so is a *value* it cannot read: this
 * merge runs before validation, so filtering `[123]` or `"everyone"` into `[]`
 * handed the validator a legal, intentional-looking lockdown and the policy
 * narrowed in silence. An unreadable side wins unchanged, validation refuses the
 * section whole, and the caller gets the strictest default with a declared
 * reason.
 */
export function mergeContentGuardOverrides(globalValue: unknown, projectValue: unknown): unknown {
  if (!isRecord(globalValue) && !isRecord(projectValue)) return {};
  const globalRecord = isRecord(globalValue) ? globalValue : {};
  const projectRecord = isRecord(projectValue) ? projectValue : {};
  const out: Record<string, unknown> = {};

  if (globalRecord.trustedRoles !== undefined || projectRecord.trustedRoles !== undefined) {
    const globalRoles = readList(globalRecord.trustedRoles);
    const projectRoles = readList(projectRecord.trustedRoles);
    if (globalRoles === null) out.trustedRoles = globalRecord.trustedRoles;
    else if (projectRoles === null) out.trustedRoles = projectRecord.trustedRoles;
    else {
      out.trustedRoles = globalRecord.trustedRoles === undefined
        ? [...new Set(projectRoles)]
        : projectRecord.trustedRoles === undefined
          ? [...new Set(globalRoles)]
          : [...new Set(globalRoles.filter((role) => projectRoles.includes(role)))];
    }
  }
  for (const key of ["allowLogins", "denyLogins"]) {
    if (globalRecord[key] === undefined && projectRecord[key] === undefined) continue;
    const globalLogins = readList(globalRecord[key]);
    const projectLogins = readList(projectRecord[key]);
    if (globalLogins === null) out[key] = globalRecord[key];
    else if (projectLogins === null) out[key] = projectRecord[key];
    else out[key] = [...new Set([...globalLogins, ...projectLogins])];
  }
  for (const [key, value] of Object.entries(projectRecord)) if (!(key in out)) out[key] = value;
  for (const [key, value] of Object.entries(globalRecord)) if (!(key in out)) out[key] = value;
  return out;
}

const REQUIREMENT_RANK = new Map(PATH_REQUIREMENTS.map((value, index) => [value, index]));

/**
 * Path protection merges by tightening, never by replacement: globs union and a
 * requirement takes the higher rank. The generic deep merge would let a project
 * silently drop a global glob or lower a requirement, which is exactly the
 * weakening the policy forbids.
 */
export function mergePathProtectionOverrides(globalValue: unknown, projectValue: unknown): unknown {
  if (!isRecord(globalValue)) return projectValue;
  if (!isRecord(projectValue)) return globalValue;
  const out: Record<string, unknown> = { ...globalValue, ...projectValue };
  const globalGlobs = Array.isArray(globalValue.protectedGlobs) ? globalValue.protectedGlobs : [];
  const projectGlobs = Array.isArray(projectValue.protectedGlobs) ? projectValue.protectedGlobs : [];
  if (globalGlobs.length > 0 || projectGlobs.length > 0) {
    out.protectedGlobs = [...new Set([...globalGlobs, ...projectGlobs])];
  }
  const globalRequirements = isRecord(globalValue.requirements) ? globalValue.requirements : {};
  const projectRequirements = isRecord(projectValue.requirements) ? projectValue.requirements : {};
  const requirements: Record<string, unknown> = {};
  for (const state of PATH_PHASE_STATES) {
    const globalRow = isRecord(globalRequirements[state]) ? globalRequirements[state] : {};
    const projectRow = isRecord(projectRequirements[state]) ? projectRequirements[state] : {};
    const row: Record<string, unknown> = {};
    for (const operation of PATH_OPERATIONS) {
      const a = globalRow[operation];
      const b = projectRow[operation];
      const best = a === undefined ? b : b === undefined ? a : (REQUIREMENT_RANK.get(b as never) ?? 0) >= (REQUIREMENT_RANK.get(a as never) ?? 0) ? b : a;
      if (best !== undefined) row[operation] = best;
    }
    if (Object.keys(row).length > 0) requirements[state] = row;
  }
  if (Object.keys(requirements).length > 0) out.requirements = requirements;
  return out;
}

/**
 * The batch scheduler's lane vocabulary (issue #716).
 *
 * The producer turns a path into a lane key, and until this section existed the
 * only keys it could produce were this repository's own trees — so every other
 * project degraded to `surface-unknown`, one `general` lane and fully serial
 * execution. The declaration is data, never a new envelope field: `lane.surface`
 * stays the bounded string `batch-plan@4` already validates (decision D8).
 *
 * An empty list is the shipped posture and means *undeclared*: the shipped roots
 * are recognized and the project's own directories answer for everything else.
 * A non-empty list is authoritative for the project, because a project that
 * declares its lanes has said which trees may run beside each other. Each entry
 * is one project-relative directory; a wildcard, an absolute path or a
 * metavariable is refused rather than silently resolved to something else.
 */
export const BATCH_SCHEDULER_SCHEMA: JsonSchema = publish({
  type: "object",
  additionalProperties: false,
  properties: {
    surfaces: {
      type: "array",
      maxItems: 64,
      description:
        "This project's lane trees, one project-relative directory per entry (`src/pages`, `apps/web`). Empty means undeclared: the shipped roots plus the project's own directories answer.",
      items: { type: "string", minLength: 1, maxLength: 200, pattern: "^[^/*<>][^<>*]*$" },
    },
  },
});

/**
 * The owner's default answer at the lane's Relay seam (issue #722, widened by
 * issue #963 D5).
 *
 * `ask` and `inline` keep their #722 meaning: the question is printed, and
 * neither value skips it — both are the migration-compatible reading of a
 * config written before the widening. `relays` and `never` are the decided
 * answers: the lane acts on them by code and never prints the question.
 * Nothing here can bypass pi-web's own `dispatch_relay` consent gate or the
 * subagent delegation policy, which is why no other value exists.
 */
export const RELAY_SEAMS = Object.freeze(["ask", "inline", "relays", "never"] as const);
export type RelaySeam = (typeof RELAY_SEAMS)[number];
/** The decided answer: relays for every unit, no question. */
export const RELAY_SEAM_DEFAULT: RelaySeam = "relays";

/**
 * A reader's normalization: an unrecognized or absent value reads the shipped
 * default (`relays`). `ask` and `inline` survive verbatim, so a #722-era file
 * resolves byte-identically.
 */
export function normalizeRelaySeam(value: unknown): RelaySeam {
  return value === "ask" || value === "inline" || value === "never" || value === "relays" ? value : RELAY_SEAM_DEFAULT;
}

/**
 * How a relay leg is dispatched (issue #963 S4/S5).
 *
 * The shipped natives only: `auto` probes the pi-web bridge and any consented
 * extension-registered transport, `subagent` keeps legs alive headless through
 * the shared subagents manager, `pi-web` uses the session-dispatch bridge. An
 * extension transport is reached through `auto`'s discovery — never through
 * this vocabulary (§859's consent gate, not this enum).
 */
export const RELAY_TRANSPORTS = Object.freeze(["auto", "subagent", "pi-web"] as const);
export type RelayTransport = (typeof RELAY_TRANSPORTS)[number];
/** Probe the bridge and the consented extensions at dispatch time. */
export const RELAY_TRANSPORT_DEFAULT: RelayTransport = "auto";

/**
 * A reader's normalization: an unrecognized or absent value reads `auto`, so
 * it never quietly pins a concrete transport (and an explicit value's refusal
 * stays the dispatch resolver's job, never the reader's).
 */
export function normalizeRelayTransport(value: unknown): RelayTransport {
  return value === "subagent" || value === "pi-web" || value === "auto" ? value : RELAY_TRANSPORT_DEFAULT;
}

/**
 * The checkout lease's stale-lease TTL in seconds (issue #1161 S5).
 *
 * One checked-out tree has at most one holder leg at a time; the baton's
 * `Claims:` row is that holder's lease, and a claim older than this TTL reads as
 * abandoned and may be reclaimed (the previous holder is named in the reclaim's
 * decision row). The default — 900 s — is documented in
 * `skills/unit-lane/references/RELAY.md` §Single-writer-per-checkout.
 */
export const RELAY_LEASE_TTL_DEFAULT = 900;
/** Alias that names the same shipped default from the schema's published surface. */
export const DEFAULT_RELAY_LEASE_TTL_SECONDS = RELAY_LEASE_TTL_DEFAULT;
export type RelayLeaseTtl = number;

/**
 * A reader's normalization: a positive integer reads verbatim, anything else
 * (absent, zero, negative, non-numeric) reads the shipped default — a lease
 * is never shortened to zero seconds.
 */
export function normalizeRelayLeaseTtl(value: unknown): RelayLeaseTtl {
  const coerced = typeof value === "string" && /^[0-9]+$/u.test(value.trim()) ? Number(value.trim()) : value;
  return typeof coerced === "number" && Number.isInteger(coerced) && coerced > 0 ? coerced : RELAY_LEASE_TTL_DEFAULT;
}

/**
 * The extension surface's consent contract (issue #859, D2).
 *
 * An extension is a project-declared directory under
 * `.agentic-workflow/extensions/<name>/`; declaring it is never loading it. Two
 * gates stand between the two, and this section is the first: `enabled` is the
 * shipped-off master switch, and `consent` names — one extension at a time — the
 * directories an operator has agreed to run. An absent or `false` switch loads
 * nothing, which is why the crate ships it off.
 *
 * The section models **consent only**. A descriptor's own shape, its contract
 * version and its refusal reasons are the crate's published extension contract
 * (`EXTENSION_CONTRACT_VERSION` in `@gtrabanco/agentic-workflow`, and the state
 * set's own home in `vocabularies.ts` beside this section), never a second copy
 * here.
 */
export const EXTENSIONS_CONSENT_SCHEMA: JsonSchema = publish({
  type: "object",
  additionalProperties: false,
  properties: {
    enabled: {
      type: "boolean",
      description: "Load project extensions at all. Off by default: a project that never opts in runs the shipped surface alone.",
    },
    consent: {
      type: "array",
      maxItems: 64,
      description:
        "The extensions an operator consented to run, one directory name per entry (`.agentic-workflow/extensions/<name>/`). An extension the switch enables but this list omits stays inert and names this file.",
      items: { type: "string", minLength: 1, maxLength: 64, pattern: "^[a-z][a-z0-9-]*$" },
    },
  },
});

/**
 * The secret scan's project-declared extension shapes (issue #937 S4).
 *
 * The closed provider rule table is the scanner's own (`RULES` in
 * `template/.agentic-workflow/hooks/secret-scan.ts`), and this section never
 * restates it: a project that needs a shape the shipped table does not carry —
 * an internal token prefix, a house-format key — declares it here, and the
 * scanner matches it beside the shipped rules in the same pass.
 *
 * Why it is configurable: a house format is a fact about the project, never
 * derivable from the tree, and the alternative — forking the scanner — is the
 * bifurcation this key exists to prevent. Why the base file: the scan runs from
 * the pre-push hook, which is cross-tool, so the key cannot live in a
 * host-only extension file.
 *
 * `pattern` is compiled here rather than at scan time: a project that writes a
 * bad regular expression learns it when it validates the config, not on the
 * push it was trying to guard. `name` is a slug the finding report prints, so a
 * declared shape is named like a shipped one; the scanner owns refusing a name
 * that shadows its closed table (IR11), since that table is what it holds.
 */
const SECRETS_RULE_MAX_PATTERN = 512;

export const SECRETS_SCAN_SCHEMA: JsonSchema = publish({
  type: "object",
  additionalProperties: false,
  properties: {
    extraRules: {
      type: "array",
      maxItems: 64,
      description:
        "Project-declared secret shapes the scanner matches beside its shipped rule table. Empty means the shipped table alone.",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["name", "pattern", "description"],
        properties: {
          name: {
            type: "string",
            minLength: 1,
            maxLength: 64,
            pattern: "^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$",
            description: "The rule id the finding prints, a lower-case slug (`acme-service-token`).",
          },
          pattern: {
            type: "string",
            minLength: 1,
            maxLength: SECRETS_RULE_MAX_PATTERN,
            description: "A JavaScript regular expression, matched against one added line.",
          },
          description: {
            type: "string",
            minLength: 1,
            description: "What the shape is, in one sentence, for the project's own readers.",
          },
        },
      },
    },
    canaries: {
      type: "array",
      maxItems: 64,
      description:
        "Project-declared canary prefixes the scanner matches as exact literals at a token boundary (issue #969). Prefixes only — never a seeded canary value; empty means no canary rule runs.",
      items: {
        type: "string",
        minLength: 1,
        maxLength: 64,
        pattern: "^\\S+$",
        description:
          "A constant canary prefix (FAKE_GITHUB_TOKEN_), matched literally before the variable part of the value; never a full token.",
      },
    },
  },
});

const SECRETS_CANARY_MAX_LENGTH = 64;
const SECRETS_PAYLOAD_MIN_LENGTH = 12;
const SECRETS_PAYLOAD_MIN_ENTROPY = 3.0;
const SECRETS_UNMIXED_MIN_ENTROPY = 4.2;

/** Shannon entropy per character, base 2 — the scanner's `entropy()` rule,
 *  mirrored here because the schema package cannot import the template hook. */
function secretPrefixEntropy(value: string): number {
  if (value.length === 0) return 0;
  const counts = new Map<string, number>();
  for (const char of value) counts.set(char, (counts.get(char) ?? 0) + 1);
  let total = 0;
  for (const count of counts.values()) {
    const share = count / value.length;
    total -= share * Math.log2(share);
  }
  return total;
}

/** A canary declaration is a prefix, never a value: a string that clears the
 *  scan's payload floors looks like a full token and is refused at the config
 *  boundary (issue #969 AC3). */
function canaryPrefixFault(value: string): string | null {
  if (value === "") return "must be a non-empty canary prefix";
  if (value.length > SECRETS_CANARY_MAX_LENGTH) return `must be at most ${SECRETS_CANARY_MAX_LENGTH} characters`;
  if (/\s/u.test(value)) return "must not contain whitespace";
  const measured = secretPrefixEntropy(value);
  const mixed = /[A-Za-z]/.test(value) && /\d/.test(value);
  const looksLikeToken =
    value.length >= SECRETS_PAYLOAD_MIN_LENGTH &&
    (mixed ? measured >= SECRETS_PAYLOAD_MIN_ENTROPY : measured >= SECRETS_UNMIXED_MIN_ENTROPY);
  if (looksLikeToken) {
    return `looks like a full token value, not a prefix (length ${value.length}, entropy ${measured.toFixed(2)}); declare only the constant prefix`;
  }
  return null;
}

/** A `pattern` has to compile, and a canary entry must be a prefix, or the
 *  push guard discovers both at scan time. */
export function secretsScanIssues(value: unknown): ConfigIssue[] {
  if (!isRecord(value)) return [];
  const issues: ConfigIssue[] = [];
  if (Array.isArray(value.extraRules)) {
    value.extraRules.forEach((rule, index) => {
      if (!isRecord(rule) || typeof rule.pattern !== "string") return;
      try {
        new RegExp(rule.pattern, "u");
      } catch (error) {
        issues.push({
          path: `extraRules[${index}].pattern`,
          message: `is not a valid regular expression: ${(error as Error).message}`,
        });
      }
    });
  }
  if (Array.isArray(value.canaries)) {
    value.canaries.forEach((entry, index) => {
      if (typeof entry !== "string") return;
      const fault = canaryPrefixFault(entry);
      if (fault !== null) issues.push({ path: `canaries[${index}]`, message: fault });
    });
  }
  return issues;
}

/**
 * The `decisions` section (issue #444, unit `444-decision-substrate`): the
 * optional, config-gated decision-model adapter's one config surface.
 *
 * Two keys and nothing else: `provider` is the one provider formula
 * `{ base_url, model, auth_env_var }` (ND2 — auth is an environment-variable
 * NAME, so key material placed in config is refused at the boundary) or `null`
 * for "no provider configured", and `consumers` maps a published consumer name
 * to one of the three switches `on` | `off` | `shadow` (S8: every consumer is
 * individually disableable, the default is fully off).
 *
 * The closed vocabularies live in `decision-model.ts`, never restated here
 * (IR1): the switch set is `DECISION_CONSUMER_SWITCHES` and the consumer names
 * are `DECISION_CONSUMERS` — the schema renders both from the owner.
 */
/**
 * The refinement the JSON-Schema subset cannot express: `anyOf` merges two
 * unrelated branches into one generic `does not match any allowed shape`, so the
 * provider entry's own faults are named at their path by the wire contract's
 * validator (IR1: one owner for the formula). A value that is not an object is
 * the schema's cloud, never the refinement's.
 */
export function decisionsIssues(value: unknown): ConfigIssue[] {
  const provider = isRecord(value) ? value.provider : undefined;
  if (provider === undefined || provider === null || !isRecord(provider)) return [];
  const verdict = validateDecisionProviderEntry(provider, "decisions.provider");
  return verdict.ok ? [] : [...verdict.issues];
}

export const DECISIONS_SCHEMA: JsonSchema = publish({
  type: "object",
  additionalProperties: false,
  description:
    "Optional decision-model adapter: one provider entry `{ base_url, model, auth_env_var }` and one switch per published consumer. Absent means nothing is configured and nothing is switched on.",
  properties: {
    provider: {
      anyOf: [
        { type: "null" },
        {
          type: "object",
          additionalProperties: false,
          required: ["base_url", "model", "auth_env_var"],
          description:
            "The provider formula: the endpoint, the model id and the NAME of the environment variable that carries the credential — never a secret value.",
          properties: {
            base_url: {
              type: "string",
              minLength: 1,
              pattern: "^https?://",
              description: "The provider endpoint (an `http(s)` URL).",
            },
            model: {
              type: "string",
              minLength: 1,
              description: "The model id the provider answers under.",
            },
            auth_env_var: {
              type: "string",
              pattern: "^[A-Z][A-Z0-9_]*$",
              description:
                "The environment-variable NAME that carries the credential (`DECISION_API_KEY`), never the secret itself.",
            },
          },
        },
      ],
    },
    consumers: {
      type: "object",
      additionalProperties: false,
      description:
        "One switch per published consumer: `on` enforces the decision, `shadow` records a recommendation without effect, `off` (the shipped default) runs the deterministic path alone.",
      properties: Object.fromEntries(
        DECISION_CONSUMERS.map((consumer) => [
          consumer,
          {
            type: "string",
            enum: [...DECISION_CONSUMER_SWITCHES],
            description: `The switch for the \`${consumer}\` consumer.`,
          },
        ]),
      ),
    },
  },
});

/** The feature sections every agentic-workflow install shares, tool-agnostic. */
export const BASE_CONFIG_SECTIONS: readonly ConfigSectionSpec[] = [
  {
    key: "logSession",
    category: "feature",
    file: BASE_CONFIG_STEM,
    path: ["logSession"],
    description: "Automatic session logging: a boolean-like switch and an optional publisher command.",
    schema: LOG_SESSION_SCHEMA,
    defaults: { enabled: false, publisher: null },
  },
  {
    key: "memory",
    category: "feature",
    file: BASE_CONFIG_STEM,
    path: ["memory"],
    description: "Memory-substrate consent (the Engram MCP registration is ask-first).",
    schema: {
      type: "object",
      additionalProperties: false,
      properties: { engram: { type: "boolean", description: "Opt in to the Engram MCP registration; false writes nothing." } },
    },
    defaults: { engram: false },
  },
  {
    key: "telemetry",
    category: "feature",
    file: BASE_CONFIG_STEM,
    path: ["telemetry"],
    description:
      "Per-unit cost measurement. On by default — the sample stays local and anonymized (no prompt text, no model output, no diff, no file content); false opts a project out. `disabledStats` names collected params the operator opts out of (an absent value, never a zero), `writer` declares an external destination this machine spawns, and `autoReconstruct` fills an empty ledger from Pi's own transcripts once.",
    schema: {
      type: "object",
      additionalProperties: false,
      properties: {
        enabled: { type: "boolean", description: "Measure the per-unit cost sample locally; false opts the project out." },
        // #504 S3: the per-session JSONL destination, relative to the project
        // root.
        jsonFile: {
          type: "string",
          minLength: 1,
          description: "Per-session JSONL destination, relative to the project root.",
        },
        // #855 S14: an individual param the operator opts out of, named from the
        // published sample vocabulary. The value it would have carried is then
        // `null` in every destination — absent, never a zero that reads as
        // measured. The sample's three identity keys (unit, observed, source)
        // are not stats and are refused here.
        disabledStats: {
          type: "array",
          description: "Collected params to leave absent: a published sample stat name; the identity keys are not stats.",
          items: { type: "string", enum: [...TELEMETRY_DISABLEABLE_FIELDS] },
        },
        // #855 S14: the operator's own egress. Additive beside the ledger and
        // the JSONL, off unless declared, and spawned without a shell.
        writer: {
          anyOf: [
            { type: "null" },
            {
              type: "object",
              additionalProperties: false,
              required: ["command"],
              properties: {
                command: { type: "string", minLength: 1, description: "The program to spawn; no shell is involved." },
                args: {
                  type: "array",
                  items: { type: "string" },
                  description: "The program's arguments, passed verbatim.",
                },
              },
            },
          ],
        },
        // #855 S11: reconstruct from Pi's transcripts when the ledger is empty.
        autoReconstruct: {
          type: "boolean",
          description: "Fill an empty ledger from Pi's own transcripts once, at session start.",
        },
      },
    },
    defaults: { enabled: true, jsonFile: ".pi/.telemetry/sessions.jsonl", disabledStats: [], writer: null, autoReconstruct: true },
  },
  {
    key: "guard",
    category: "feature",
    file: BASE_CONFIG_STEM,
    path: ["guard"],
    description:
      "Guard dispositions — allow, deny or ask — as one global default plus one override per guard (gitIdentity, toolChoice, receipt, planLedger). A refused value falls back to the shipped ask.",
    schema: GUARD_SECTION_SCHEMA,
    defaults: { default: "ask" },
  },
  {
    key: "gitIdentity",
    category: "feature",
    file: BASE_CONFIG_STEM,
    path: ["gitIdentity"],
    description: "Approved commit identity (name, email, legal name, signing key) and the agent config-write guard.",
    schema: GIT_IDENTITY_SCHEMA,
    defaults: { enforce: "off", approved: {}, agentGuard: { allow: [] } },
  },
  {
    key: "advance",
    category: "feature",
    file: BASE_CONFIG_STEM,
    path: ["advance"],
    description: "Conductor knobs: iteration ceiling, sensitive/security path sets, run-log path.",
    schema: {
      type: "object",
      additionalProperties: false,
      properties: {
        iterationsCap: { type: "integer", minimum: 1, description: "The conductor's iteration ceiling per run." },
        sensitivePaths: {
          type: "array",
          items: { type: "string", minLength: 1 },
          description: "Globs that raise the conductor's caution for a touched path.",
        },
        securityPaths: {
          type: "array",
          items: { type: "string", minLength: 1 },
          description: "Globs that join the conductor's security path set.",
        },
        runLogPath: { type: "string", minLength: 1, description: "The advance run log, relative to the project root." },
      },
    },
    defaults: {
      iterationsCap: 12,
      sensitivePaths: [],
      securityPaths: [],
      runLogPath: ".agentic-workflow/advance-run.log",
    },
  },
  {
    key: "pathProtection",
    category: "feature",
    file: BASE_CONFIG_STEM,
    path: ["pathProtection"],
    description: "Path-protection override: extra globs and raised requirements (never a lowering).",
    schema: PATH_PROTECTION_SCHEMA,
    defaults: requirementMatrixDefault(),
    merge: mergePathProtectionOverrides,
  },
  {
    key: "contentGuard",
    category: "feature",
    file: BASE_CONFIG_STEM,
    path: ["contentGuard"],
    description: "Author-provenance policy for third-party forge content: trusted roles plus allow/deny login lists (tighten-only).",
    schema: CONTENT_GUARD_SCHEMA,
    defaults: { trustedRoles: ["OWNER", "MEMBER", "COLLABORATOR"], allowLogins: [], denyLogins: [] },
    merge: mergeContentGuardOverrides,
  },
  {
    key: "docRetention",
    category: "feature",
    file: BASE_CONFIG_STEM,
    path: ["docRetention"],
    description: "Document retention: whether a merged unit's process artifacts are trimmed into the gitignored archive, and how the archive is kept (issue #651).",
    schema: DOC_RETENTION_SCHEMA,
    defaults: DOC_RETENTION_DEFAULTS,
  },
  {
    key: "batchScheduler",
    category: "feature",
    file: BASE_CONFIG_STEM,
    path: ["batchScheduler"],
    description: "The batch scheduler's lane vocabulary: this project's own tree roots, so a tree that is not this repository's layout plans in parallel lanes instead of degrading to surface-unknown (issue #716).",
    schema: BATCH_SCHEDULER_SCHEMA,
    defaults: { surfaces: [] },
  },
  {
    key: "extensions",
    category: "feature",
    file: BASE_CONFIG_STEM,
    path: ["extensions"],
    description:
      "Project-declared extensions: the off-by-default switch and the per-extension consent list. An extension registers runner subcommands through the crate's one dispatch seam (issue #859).",
    schema: EXTENSIONS_CONSENT_SCHEMA,
    defaults: { enabled: false, consent: [] },
  },
  {
    key: "decisions",
    category: "feature",
    file: BASE_CONFIG_STEM,
    path: ["decisions"],
    description:
      "Optional decision-model adapter: one provider entry `{ base_url, model, auth_env_var }` and one switch per published consumer (`on` | `off` | `shadow`). Absent means nothing is configured and nothing is switched on.",
    schema: DECISIONS_SCHEMA,
    defaults: { provider: null, consumers: {} },
    refine: decisionsIssues,
  },
  {
    key: "relay",
    category: "feature",
    file: BASE_CONFIG_STEM,
    path: ["relay"],
    description: "The owner's default answer at the lane's Relay seam and the transport a leg dispatches on: seam ask | inline | relays | never (absent reads relays, a decided answer the lane executes by code) and transport auto | subagent | pi-web (absent reads auto, probing the bridge and the consented extensions). Neither value bypasses pi-web's own dispatch consent gate (issue #722, #963).",
    schema: {
      type: "object",
      additionalProperties: false,
      properties: {
        seam: {
          type: "string",
          enum: [...RELAY_SEAMS],
          description: "The owner's answer at the lane's relay-or-inline question: ask and inline print the question (#722), relays and never are the decided answers the lane executes by code.",
        },
        transport: {
          type: "string",
          enum: [...RELAY_TRANSPORTS],
          description: "The transport a relay leg dispatches on: auto probes the pi-web bridge and the consented extension transports, subagent and pi-web pin one and fail closed when it is unavailable.",
        },
        leaseTtl: {
          type: "integer",
          minimum: 1,
          description: "The checkout lease's stale-lease TTL in seconds (issue #1161 S5): a `Claims:` row older than this reads as abandoned and may be reclaimed. Default 900.",
        },
      },
    },
    defaults: { seam: RELAY_SEAM_DEFAULT, transport: RELAY_TRANSPORT_DEFAULT, leaseTtl: RELAY_LEASE_TTL_DEFAULT },
  },
  {
    key: "secretsScan",
    category: "feature",
    file: BASE_CONFIG_STEM,
    path: ["secretsScan"],
    description:
      "The secret scan's project-declared extension shapes and canary prefixes: extra provider patterns and canary prefixes matched beside the scanner's closed rule table, so a project adds its own without forking the scan (issue #937 S4, #969).",
    schema: SECRETS_SCAN_SCHEMA,
    defaults: { extraRules: [], canaries: [] },
    refine: secretsScanIssues,
  },
];

const BASE_KEYS = new Set(BASE_CONFIG_SECTIONS.map((section) => section.key));

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/**
 * The reported path of a violated key. A key the CLI accepts as a dotted segment
 * (camelCase or kebab-case, starting lower-case) stays dotted — `config validate`
 * and `config get` must name the same node the same way — and anything else
 * (`agentGuard` is camelCase, so it stays dotted too) falls back to the bracket
 * form so the path is never ambiguous.
 */
function keyPath(base: string, key: string): string {
  return /^[a-z][a-zA-Z0-9]*(-[a-z0-9]+)*$/u.test(key) ? `${base}.${key}` : `${base}[${JSON.stringify(key)}]`;
}

function typeName(value: unknown): string {
  if (value === null) return "null";
  if (Array.isArray(value)) return "array";
  return typeof value;
}

function matchesType(value: unknown, type: string): boolean {
  if (type === "integer") return typeof value === "number" && Number.isInteger(value);
  if (type === "number") return typeof value === "number";
  if (type === "array") return Array.isArray(value);
  if (type === "object") return isRecord(value);
  if (type === "null") return value === null;
  return typeof value === type;
}

/** Strict JSON-Schema-subset validation. No coercion: a string never becomes a boolean. */
export function validateJsonSchema(schema: JsonSchema, value: unknown, path: string): ConfigIssue[] {
  const issues: ConfigIssue[] = [];
  // JSON5 reads `NaN` and `±Infinity`, but the standard-JSON writer renders both
  // as `null` — a silent value change. Refuse it at the validation boundary
  // instead of writing a lie (#740 S5).
  if (typeof value === "number" && !Number.isFinite(value)) {
    issues.push({ path, message: "must be a finite number; Infinity and NaN do not survive the JSON writer" });
    return issues;
  }
  if (schema.type !== undefined) {
    const types = Array.isArray(schema.type) ? schema.type : [schema.type];
    if (!types.some((type) => matchesType(value, type))) {
      issues.push({ path, message: `expected ${types.join(" | ")}, got ${typeName(value)}` });
      return issues;
    }
  }
  if (schema.const !== undefined && value !== schema.const) {
    issues.push({ path, message: `expected ${JSON.stringify(schema.const)}` });
    return issues;
  }
  if (schema.enum !== undefined && !schema.enum.some((entry) => entry === value)) {
    issues.push({ path, message: `expected one of ${schema.enum.map((entry) => JSON.stringify(entry)).join(", ")}` });
    return issues;
  }
  if (schema.anyOf !== undefined) {
    const results = schema.anyOf.map((branch) => validateJsonSchema(branch, value, path));
    if (!results.some((branchIssues) => branchIssues.length === 0)) {
      issues.push({ path, message: "does not match any allowed shape" });
    }
    return issues;
  }
  if (schema.oneOf !== undefined) {
    const matches = schema.oneOf.filter((branch) => validateJsonSchema(branch, value, path).length === 0);
    if (matches.length !== 1) issues.push({ path, message: `must match exactly one allowed shape (matched ${matches.length})` });
    return issues;
  }
  if (typeof value === "string") {
    if (schema.minLength !== undefined && value.length < schema.minLength) {
      issues.push({ path, message: `must be at least ${schema.minLength} characters` });
    }
    if (schema.maxLength !== undefined && value.length > schema.maxLength) {
      issues.push({ path, message: `must be at most ${schema.maxLength} characters` });
    }
    if (schema.pattern !== undefined && !new RegExp(schema.pattern, "u").test(value)) {
      issues.push({ path, message: `must match ${schema.pattern}` });
    }
  }
  if (typeof value === "number") {
    if (schema.minimum !== undefined && value < schema.minimum) issues.push({ path, message: `must be >= ${schema.minimum}` });
    if (schema.maximum !== undefined && value > schema.maximum) issues.push({ path, message: `must be <= ${schema.maximum}` });
  }
  if (Array.isArray(value)) {
    if (schema.minItems !== undefined && value.length < schema.minItems) {
      issues.push({ path, message: `must have at least ${schema.minItems} item(s)` });
    }
    if (schema.maxItems !== undefined && value.length > schema.maxItems) {
      issues.push({ path, message: `must have at most ${schema.maxItems} item(s)` });
    }
    if (schema.items !== undefined) {
      value.forEach((item, index) => issues.push(...validateJsonSchema(schema.items as JsonSchema, item, `${path}[${index}]`)));
    }
  }
  if (isRecord(value) && (schema.properties !== undefined || schema.required !== undefined || schema.additionalProperties !== undefined)) {
    const properties = schema.properties ?? {};
    for (const required of schema.required ?? []) {
      if (value[required] === undefined) issues.push({ path: keyPath(path, required), message: "is required" });
    }
    for (const [key, entry] of Object.entries(value)) {
      const child = properties[key];
      if (child !== undefined) {
        issues.push(...validateJsonSchema(child, entry, keyPath(path, key)));
      } else if (schema.additionalProperties === false) {
        issues.push({ path: keyPath(path, key), message: `unknown key "${key}" (allowed: ${Object.keys(properties).join(", ") || "none"})` });
      } else if (typeof schema.additionalProperties === "object") {
        issues.push(...validateJsonSchema(schema.additionalProperties, entry, keyPath(path, key)));
      }
    }
  }
  return issues;
}

export function validateSectionValue(section: ConfigSectionSpec, value: unknown): ConfigIssue[] {
  const raw = validateJsonSchema(section.schema, value, section.key);
  // A refinement runs beside the schema's own cloud, never only when the cloud
  // is empty: the contract publishes `decisionsIssues` and a reader calls it
  // directly, so the two must agree (#444: `anyOf` collapses two branches into
  // one generic line, and the refinement names the field that is actually
  // wrong — the name-only rule, the env-var-name rule). A refinement whose
  // cloud already names the same path is deduped so one fault reports once.
  // The refinement's own paths are section-relative, like every other section
  // refinement (`secretsScan`), so the prefix comes off before keyPath applies
  // it — a provider fault then reads `decisions.provider.auth_env_var`, not a
  // bracketed quoted segment.
  if (section.refine === undefined) return raw;
  const refined = section.refine(value).map((issue) => {
    // The refinement reports section-relative paths, so the prefix comes off
    // before the path is re-reported: a dotted relative segment lands under the
    // section key as-is (`decisions.provider.auth_env_var`), a dotted segment
    // outside it goes through keyPath, and a non-dotted segment (an array
    // index) keeps the bracketed form keyPath gives it.
    const relative = issue.path === section.key ? "" : issue.path.startsWith(`${section.key}.`) ? issue.path.slice(section.key.length + 1) : issue.path;
    const path = relative === ""
      ? section.key
      : /^[a-z][a-zA-Z0-9_]*(?:\.[a-z][a-zA-Z0-9_]*)*$/u.test(relative)
        ? `${section.key}.${relative}`
        : keyPath(section.key, relative);
    return { path, message: issue.message };
  });
  const seen = new Set(raw.map((issue) => `${issue.path}\u0000${issue.message}`));
  return [...raw, ...refined.filter((issue) => !seen.has(`${issue.path}\u0000${issue.message}`))];
}

/**
 * Salvage one value against a schema: drop every member or item that no longer
 * validates, keep the valid siblings, and report every dropped path (#740 S7).
 * A value that cannot be salvaged — a mutated shape, or a container whose bounds
 * the drops would break — is dropped whole.
 */
function salvageValue(
  schema: JsonSchema,
  value: unknown,
  path: string,
  removed: string[],
): { kept: boolean; value: unknown } {
  if (schema.anyOf !== undefined) {
    const exact = schema.anyOf.find((branch) => validateJsonSchema(branch, value, path).length === 0);
    if (exact !== undefined) return salvageValue(exact, value, path, removed);
    const objectBranch = isRecord(value)
      ? schema.anyOf.find((branch) => branch.type === "object" && branch.properties !== undefined)
      : undefined;
    if (objectBranch !== undefined) {
      const salvaged = salvageValue(objectBranch, value, path, removed);
      if (salvaged.kept && validateJsonSchema(schema, salvaged.value, path).length === 0) return salvaged;
    }
    if (validateJsonSchema(schema, value, path).length === 0) return { kept: true, value };
    removed.push(path);
    return { kept: false, value: undefined };
  }
  if (schema.oneOf !== undefined) {
    if (validateJsonSchema(schema, value, path).length === 0) return { kept: true, value };
    removed.push(path);
    return { kept: false, value: undefined };
  }
  if (Array.isArray(value) && schema.items !== undefined) {
    const dropped: string[] = [];
    const items: unknown[] = [];
    value.forEach((item, index) => {
      const child = salvageValue(schema.items as JsonSchema, item, `${path}[${index}]`, dropped);
      if (child.kept) items.push(child.value);
    });
    // The bounds are the array's own contract: if the drops broke them, the
    // array cannot be salvaged and the caller drops it whole instead.
    if (validateJsonSchema({ ...schema, items: undefined }, items, path).length === 0) {
      removed.push(...dropped);
      return { kept: true, value: items };
    }
    removed.push(path);
    return { kept: false, value: undefined };
  }
  if (isRecord(value) && (schema.properties !== undefined || schema.required !== undefined || schema.additionalProperties !== undefined)) {
    const properties = schema.properties ?? {};
    const out: Record<string, unknown> = {};
    for (const [key, entry] of Object.entries(value)) {
      const childPath = keyPath(path, key);
      const child = properties[key];
      if (child !== undefined) {
        const salvaged = salvageValue(child, entry, childPath, removed);
        if (salvaged.kept) out[key] = salvaged.value;
        continue;
      }
      if (schema.additionalProperties === false) {
        removed.push(childPath);
        continue;
      }
      if (typeof schema.additionalProperties === "object") {
        const salvaged = salvageValue(schema.additionalProperties, entry, childPath, removed);
        if (salvaged.kept) out[key] = salvaged.value;
        continue;
      }
      out[key] = entry;
    }
    // A required key the operator never wrote is not invented here: only a value
    // that validates on its own is kept, so a container left invalid is dropped.
    if (validateJsonSchema({ ...schema, required: undefined }, out, path).length === 0) return { kept: true, value: out };
    removed.push(path);
    return { kept: false, value: undefined };
  }
  if (validateJsonSchema(schema, value, path).length === 0) return { kept: true, value };
  removed.push(path);
  return { kept: false, value: undefined };
}

/** Drop every key and item the schema refuses — unknown or no longer valid — and report every removed path. */
export function sanitizeJsonSchema(schema: JsonSchema, value: unknown, path: string, removed: string[]): unknown {
  const salvaged = salvageValue(schema, value, path, removed);
  return salvaged.kept ? salvaged.value : undefined;
}

export function sanitizeSectionValue(section: ConfigSectionSpec, value: unknown): { value: unknown; removed: string[] } {
  const removed: string[] = [];
  const salvaged = salvageValue(section.schema, value, section.key, removed);
  return { value: salvaged.kept ? salvaged.value : undefined, removed };
}

/** Shallow fill: a default applies only where the operator's key is UNDEFINED. */
export function fillDefaults(value: unknown, defaults: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = isRecord(value) ? { ...value } : {};
  for (const [key, fallback] of Object.entries(defaults)) {
    if (out[key] === undefined) out[key] = structuredClone(fallback);
  }
  return out;
}

function mergeValues(globalValue: unknown, projectValue: unknown): unknown {
  if (isRecord(globalValue) && isRecord(projectValue)) {
    const out: Record<string, unknown> = { ...globalValue };
    for (const [key, entry] of Object.entries(projectValue)) out[key] = mergeValues(out[key], entry);
    return out;
  }
  return projectValue === undefined ? globalValue : projectValue;
}

function valueAt(document: Record<string, unknown> | undefined, path: readonly string[]): unknown {
  let cursor: unknown = document;
  for (const key of path) {
    if (!isRecord(cursor)) return undefined;
    cursor = cursor[key];
  }
  return cursor;
}

export function effectiveSections(
  sections: readonly ConfigSectionSpec[],
  extensions: readonly ConfigExtensionDescriptor[] = [],
): { sections: ConfigSectionSpec[]; issues: ConfigIssue[] } {
  const issues: ConfigIssue[] = [];
  const seen = new Set<string>();
  const out: ConfigSectionSpec[] = [];
  for (const section of sections) {
    if (seen.has(section.key)) {
      issues.push({ path: section.key, message: `duplicate config section "${section.key}"` });
      continue;
    }
    seen.add(section.key);
    out.push(section);
  }
  for (const extension of extensions) {
    const descriptorIssues = validateConfigExtension(extension);
    if (descriptorIssues.length > 0) {
      issues.push(...descriptorIssues.map((issue) => ({ path: `extension:${extension.key}`, message: issue.message })));
      continue;
    }
    if (seen.has(extension.key)) {
      issues.push({ path: extension.key, message: `duplicate config section "${extension.key}"` });
      continue;
    }
    seen.add(extension.key);
    out.push({
      key: extension.key,
      category: "pi",
      file: extension.file,
      path: [],
      description: extension.description,
      schema: extension.schema,
      defaults: extension.defaults,
    });
  }
  return { sections: out, issues };
}

export interface ConfigDocuments {
  [fileName: string]: Record<string, unknown> | undefined;
}

export interface ResolveConfigInput {
  sections: readonly ConfigSectionSpec[];
  extensions?: readonly ConfigExtensionDescriptor[];
  global: ConfigDocuments;
  project: ConfigDocuments;
}

export interface ResolvedConfig {
  ok: boolean;
  config: Record<string, unknown>;
  issues: ConfigIssue[];
  sections: ConfigSectionSpec[];
}

/**
 * Resolve every section: project over global, then defaults for absent keys,
 * then strict validation. A broken section resolves to its shipped default and
 * contributes an issue; it never crashes and never invents a partial value.
 */
export function resolveConfigDocuments(input: ResolveConfigInput): ResolvedConfig {
  const selected = effectiveSections(input.sections, input.extensions ?? []);
  const issues: ConfigIssue[] = [...selected.issues];
  const config: Record<string, unknown> = {};
  for (const section of selected.sections) {
    const globalValue = valueAt(input.global[section.file], section.path);
    const projectValue = valueAt(input.project[section.file], section.path);
    const merged = globalValue === undefined && projectValue === undefined
      ? undefined
      : section.merge !== undefined
        ? section.merge(globalValue, projectValue)
        : mergeValues(globalValue, projectValue);
    const sectionIssues = merged === undefined ? [] : validateSectionValue(section, merged);
    if (sectionIssues.length > 0) {
      issues.push(...sectionIssues);
      config[section.key] = structuredClone(section.defaults);
    } else if (merged === undefined) {
      config[section.key] = structuredClone(section.defaults);
    } else {
      const normalized = section.key === "logSession" ? normalizeLogSession(merged) : merged;
      config[section.key] = fillDefaults(normalized, section.defaults);
    }
  }
  return { ok: issues.length === 0, config, issues, sections: selected.sections };
}

export function validateConfigExtension(value: unknown): ConfigIssue[] {
  if (!isRecord(value)) return [{ path: "$", message: "an extension descriptor must be an object" }];
  const issues: ConfigIssue[] = [];
  if (value.contract !== CONFIG_EXTENSION_CONTRACT) {
    issues.push({ path: "contract", message: `must be "${CONFIG_EXTENSION_CONTRACT}"` });
  }
  if (typeof value.key !== "string" || !/^[a-z][a-zA-Z0-9-]*$/u.test(value.key)) {
    issues.push({ path: "key", message: "must be a lower-case section key (camelCase or kebab-case)" });
  } else if (BASE_KEYS.has(value.key)) {
    issues.push({ path: "key", message: `"${value.key}" is a base feature section and cannot be redefined` });
  }
  const file = value.file;
  if (typeof file !== "string" || !/^[a-z0-9][a-z0-9._-]*$/u.test(file)) {
    issues.push({ path: "file", message: "must be a bare config stem (no directory, no extension)" });
  } else if (CONFIG_FILE_EXTENSIONS.some((extension) => file.endsWith(extension))) {
    issues.push({ path: "file", message: "must be the config stem, not a file name: drop the extension (#740 S4)" });
  }
  if (typeof value.description !== "string" || value.description.trim() === "") {
    issues.push({ path: "description", message: "must be a non-empty string" });
  }
  if (!isRecord(value.schema)) issues.push({ path: "schema", message: "must be a JSON Schema object" });
  if (!isRecord(value.defaults)) issues.push({ path: "defaults", message: "must be an object" });
  return issues;
}

/** One file, one object schema, every section named and nothing else allowed. */
export function composeConfigSchema(sections: readonly ConfigSectionSpec[], extensions: readonly ConfigExtensionDescriptor[] = []): JsonSchema {
  const selected = effectiveSections(sections, extensions);
  return {
    $schema: "https://json-schema.org/draft/2020-12/schema",
    $id: "https://github.com/gtrabanco/agentic-workflow/config.schema.json",
    title: "agentic-workflow config",
    type: "object",
    additionalProperties: false,
    properties: Object.fromEntries(selected.sections.map((section) => [section.key, section.schema])),
  };
}

/** Normalize the operator's boolean-like `logSession` value into the effective pair. */
export function normalizeLogSession(value: unknown): {
  enabled: boolean;
  publisher: { command: string[]; timeoutMs: number } | null;
} {
  if (isRecord(value)) {
    const enabled = value.enabled === true;
    const publisher = isRecord(value.publisher) && Array.isArray(value.publisher.command)
      ? {
          command: [...(value.publisher.command as string[])],
          timeoutMs: typeof value.publisher.timeoutMs === "number" ? value.publisher.timeoutMs : 5000,
        }
      : null;
    return { enabled, publisher };
  }
  const enabled = value === true || value === 1 || value === "on";
  return { enabled, publisher: null };
}
