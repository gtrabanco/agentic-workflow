/**
 * relay-bash-guard.ts — the L2 bash pre-filter for relay packet writes
 * (issue #1037 S1/S2/S5/S6/S8).
 *
 * The write/edit channel already runs `relayCompleteGuard` (issue #1016, PR
 * #1034): a `write`/`edit` that would leave a relay packet's `status.md` at
 * `State: Complete` while `relay check` reports a fault is refused. A shell
 * call reaches the same file with nothing in front of it — `sed -i`, a redirect,
 * `tee`, `truncate`, `cp`. This module is the closed-pattern pre-filter that
 * closes that gap and nothing more:
 *
 *  - **A closed pattern vocabulary.** `RELAY_BASH_WRITE_PATTERNS` is the one
 *    list of direct-write forms the filter reads (S6). Growing it is an owner
 *    decision recorded in the vocabulary's owner doc (`docs/workflow/CONFIG.md`
 *    § guard reference), never a code-only edit — the #610 retirement means no
 *    shell grammar is parsed beyond this set: `sort -o`, `dd of=`, a bare word,
 *    a quoted command all pass untouched.
 *  - **A guarded path set.** The relay root is the crate's own
 *    `RELAY_PACKET_ROOT` (imported, never re-declared here — D3) and the
 *    guarded documents are the relay packet's closed document set. A target
 *    that resolves outside `.agentic-workflow/relays/<slug>/` — an
 *    out-of-project path, a device sink, a packet path embedded inside a string
 *    — never reaches the filter: those classes are the host permission layer's
 *    territory (#654, S8) and stay out of this vocabulary (#606).
 *  - **A consent-gated refusal.** A trigger refuses the call naming the fault
 *    and the repair command (`runner relay check <slug>`), and writes the
 *    question down first — the options and where an answer lands — so an answer
 *    can arrive asynchronously without the work stopping (S5).
 *  - **The #444 judgment is a signal, never authority.** `relayGuardFailure`
 *    records the decision substrate's answer beside the deterministic verdict —
 *    fail-open with the unavailability reason recorded, so an absent provider,
 *    an exhausted credit or a timeout never costs the refusal.
 *
 * Pure on purpose (the plan-ledger guard's shape): the caller hands in the
 * command, the cwd and the judgment, so the whole decision is testable with no
 * session.
 */

import { RELAY_PACKET_ROOT } from "@gtrabanco/agentic-workflow/relay/dispatch";

/** The narrow slice of a Pi `tool_call` this guard reads. */
export interface RelayBashWrite {
  /** `bash`; any other tool is never inspected. */
  toolName: string;
  /** The command the call will run. */
  command: string;
  /** The workspace root the command's targets resolve against. */
  cwd: string;
}

/** One row of the closed direct-write pattern vocabulary (S6). */
export interface RelayBashWritePattern {
  /** The pattern's stable id — the citation surface a finding names. */
  readonly id: string;
  /** The human description the vocabulary's owner doc carries. */
  readonly label: string;
}

/**
 * The closed direct-write pattern vocabulary (S1/S6): the forms that land
 * bytes on a path without the write/edit channel. The list is the whole
 * vocabulary and the matcher below reads it — growing either is an owner
 * decision recorded in the vocabulary's owner doc.
 */
export const RELAY_BASH_WRITE_PATTERNS: readonly RelayBashWritePattern[] = Object.freeze([
  { id: "sed-i", label: "in-place `sed -i` edit" },
  { id: "redirect", label: "`>` redirect to the path" },
  { id: "append", label: "`>>` append to the path" },
  { id: "tee", label: "`tee` writing the path" },
  { id: "truncate", label: "`truncate` of the path" },
  { id: "cp", label: "`cp` whose destination is the path" },
]);

/** The #444 judgment's coordinates — the consumer switch and the template id. */
export const RELAY_PACKET_GUARD_TEMPLATE = Object.freeze({
  consumer: "command-risk",
  templateId: "relay-packet-guard",
} as const);

/**
 * The guarded packet documents: the relay packet's closed document set (its
 * normative documents plus the optional reasoning document). The relay root
 * itself is the crate's `RELAY_PACKET_ROOT` — the one owner of where a packet
 * lives, imported so the two can never drift (D3).
 */
const GUARDED_DOCUMENTS: readonly string[] = Object.freeze(["charter.md", "status.md", "log.md", "decisions.md"]);

/** The relay root as a path prefix, read from the crate's own constant. */
const RELAY_ROOT = `${RELAY_PACKET_ROOT}/`;
/** Path classes that are never this filter's: the device sinks (#606). */
const DEVICE_SINKS = /^(?:\/dev\/|\/proc\/|\/sys\/)/u;

/** What the caller may ask beside the deterministic trigger (S2). */
export interface RelayBashGuardOptions {
  /** The resolved `decisions.consumers` switch for the guard consumer. */
  consumer?: "on" | "shadow" | "off";
}

/** The L2 decision: the trigger, its refusal and the packet paths it guards. */
export interface RelayBashGuardDecision {
  /** Whether the closed trigger set fired. */
  trigger: boolean;
  /** The refusal the `tool_call` hands back (present only on a trigger). */
  refusal?: string;
  /** The packet slug the guarded document belongs to. */
  slug?: string;
  /** The guarded packet paths this command names, workspace-relative. */
  paths?: readonly string[];
  /** The pattern id that fired. */
  pattern?: string;
}

/** The written question a trigger carries, so an answer can arrive asynchronously (S5). */
export interface RelayGuardQuestion {
  question: string;
  options: readonly string[];
  answerRoute: string;
}

/** One recorded #444 judgment: the decision is always `execute`, fail-open. */
export interface RelayGuardFailure {
  decision: "execute";
  /** The signal when a provider answered, `null` when it did not. */
  signal: "permitted" | "refused" | null;
  /** The unavailability reason, `null` when the provider answered. */
  reason: string | null;
}

/** A direct-write pattern match: the pattern id and the raw target token. */
interface PatternHit {
  id: string;
  target: string;
}

/** The token a target occupies: everything up to a shell separator or quote. */
function tokenAt(text: string, start: number): string {
  const tail = text.slice(start).replace(/^["']/u, "");
  return /^[^\s"'|;&<>)]+/u.exec(tail)?.[0] ?? "";
}

/** Every direct-write hit in one command, in source order. */
function patternHits(command: string): PatternHit[] {
  const hits: PatternHit[] = [];

  // `sed -i` — the short form in every spelling the flag takes (`-i`, `-i.bak`,
  // `-ni`, `-i ''`) and the GNU long form `--in-place` (optionally `=SUFFIX`),
  // the same in-place edit under either spelling (F2). The match runs up to the
  // script argument, so the target token is the one after the last flag/argument
  // span the form consumes.
  for (const match of command.matchAll(
    /\bsed\b[^;&|>\n]*\s(?:(?:-[a-zA-Z]*i[a-zA-Z]*(?:\.\S+)?)|--in-place(?:=\S+)?)\s+(?:'[^']*(?:\\'[^']*)*'|"[^"]*"|\S+)\s+/gu,
  )) {
    hits.push({ id: "sed-i", target: tokenAt(command, (match.index ?? 0) + match[0].length) });
  }

  // `>` and `>>`: a file redirect. The target token starts at the first
  // non-spacing character after the operator (F2): `>/path` is the same direct
  // write as `> /path`. The digit stream forms (`2>`, `&>`) are the device
  // class — a stream redirection, never a plain file write (#606).
  for (const match of command.matchAll(/(?<![0-9&])>{1,2}\s*/gu)) {
    const target = tokenAt(command, (match.index ?? 0) + match[0].length);
    if (target === "" || DEVICE_SINKS.test(target)) continue;
    hits.push({ id: match[0].startsWith(">>") ? "append" : "redirect", target });
  }

  for (const match of command.matchAll(/\btee\s+/gu)) {
    const tail = command.slice((match.index ?? 0) + match[0].length);
    const flags = /^\s*(?:-[a-zA-Z]+\s+)*/u.exec(tail)?.[0] ?? "";
    const target = tokenAt(tail, flags.length);
    if (target !== "" && !target.startsWith("-") && !DEVICE_SINKS.test(target)) {
      hits.push({ id: "tee", target });
    }
  }

  for (const match of command.matchAll(/\btruncate\s+/gu)) {
    const tail = command.slice((match.index ?? 0) + match[0].length);
    // `truncate -s 0 <path>`: the size argument is not the target.
    const consumed = /^\s*(?:-[a-zA-Z]+\s+(?:\d+\s+|-\d+\s+)?)*/u.exec(tail)?.[0] ?? "";
    const target = tokenAt(tail, consumed.length);
    if (target !== "" && !target.startsWith("-") && !DEVICE_SINKS.test(target)) {
      hits.push({ id: "truncate", target });
    }
  }

  for (const match of command.matchAll(/\bcp\s+/gu)) {
    const tail = command.slice((match.index ?? 0) + match[0].length);
    const args = tail.split(/\s+/u).filter((arg) => arg !== "" && !arg.startsWith("-"));
    // Only the destination is written; reading a packet document as a source
    // is not a direct write.
    if (args.length >= 2) {
      const destination = args[args.length - 1].replace(/["']/gu, "");
      if (destination !== "" && !DEVICE_SINKS.test(destination)) {
        hits.push({ id: "cp", target: destination });
      }
    }
  }

  return hits;
}

/** Resolve one hit target against the workspace to a guarded packet document. */
function guardedPathOf(target: string, cwd: string): { path: string; slug: string } | null {
  if (target === "" || target.startsWith("~") || DEVICE_SINKS.test(target)) return null;
  let resolved = target;
  if (target.startsWith("/")) {
    const root = cwd.replace(/\/+$/u, "");
    if (!target.startsWith(`${root}/`)) return null;
    resolved = target.slice(root.length + 1);
  } else if (target.startsWith("./")) {
    resolved = target.slice(2);
  }
  if (resolved.startsWith("..")) return null;
  if (!resolved.startsWith(RELAY_ROOT)) return null;
  const match = new RegExp(`^${RELAY_ROOT.replaceAll("/", "\\/")}([^/]+)/([^/]+)$`, "u").exec(resolved);
  if (match === null) return null;
  const [, slug, document] = match;
  if (!GUARDED_DOCUMENTS.includes(document)) return null;
  return { path: resolved, slug };
}

/** The refusal wording: the fault, the repair command and the written question (S5). */
function refusalOf(slug: string, path: string, pattern: string): string {
  return (
    `relay packet write refused — a bash direct-write (\`${pattern}\`) targets ${path}, ` +
    `a guarded ${slug} packet document; \`runner relay check ${slug}\` reports the plain fault, ` +
    `and the packet documents are written through the legitimate write/edit path. ` +
    `To proceed, answer the recorded question: allow (proceed) or decline (stop) — ` +
    `the question, its options and the answer route live in .agentic-workflow/relays/${slug}/decisions.md.`
  );
}

/** The written question a trigger records, so an answer can arrive asynchronously (S5). */
export function relayGuardQuestion(write: RelayBashWrite): RelayGuardQuestion | null {
  if (write.toolName !== "bash" || typeof write.command !== "string" || write.command === "") return null;
  for (const hit of patternHits(write.command)) {
    const guarded = guardedPathOf(hit.target, write.cwd);
    if (guarded === null) continue;
    return {
      question: `A relay packet write is imminent: a bash direct-write (\`${hit.id}\`) targets ${guarded.path} — allow or decline?`,
      options: ["allow", "decline"],
      answerRoute: `.agentic-workflow/relays/${guarded.slug}/decisions.md`,
    };
  }
  return null;
}

/**
 * Decide one bash `tool_call`. Fires only on the closed trigger set — a direct
 * write pattern aimed at a guarded packet document inside the workspace — and
 * refuses with the consent-gated wording naming the repair. Every other
 * command, path class and tool passes untouched.
 */
export function relayBashGuard(write: RelayBashWrite, options: RelayBashGuardOptions = {}): RelayBashGuardDecision {
  void options;
  if (write.toolName !== "bash" || typeof write.command !== "string" || write.command === "") {
    return { trigger: false };
  }
  const guarded: Array<{ id: string; path: string; slug: string }> = [];
  for (const hit of patternHits(write.command)) {
    const resolved = guardedPathOf(hit.target, write.cwd);
    if (resolved === null) continue;
    guarded.push({ id: hit.id, path: resolved.path, slug: resolved.slug });
  }
  if (guarded.length === 0) return { trigger: false };
  const [first] = guarded;
  const paths = [...new Set(guarded.map((entry) => entry.path))];
  return {
    trigger: true,
    slug: first.slug,
    paths,
    pattern: first.id,
    refusal: refusalOf(first.slug, first.path, first.id),
  };
}

/**
 * Record one #444 judgment as a signal, never authority (S2). Every
 * unavailability cause answers `execute` with its reason recorded; a provider's
 * verdict rides along as `permitted` / `refused` and still answers `execute`.
 */
export function relayGuardFailure(
  judgment:
    | { available: false; reason?: string }
    | { available: true; verdict?: string | null }
    | null
    | undefined,
): RelayGuardFailure | null {
  if (judgment === undefined) return null;
  if (judgment === null) return { decision: "execute", signal: null, reason: "unconfigured" };
  if (!judgment.available) {
    return { decision: "execute", signal: null, reason: judgment.reason ?? "unconfigured" };
  }
  return {
    decision: "execute",
    signal: judgment.verdict === "refused" || judgment.verdict === "deny" ? "refused" : "permitted",
    reason: null,
  };
}
