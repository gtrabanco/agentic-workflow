/**
 * index.mjs — the credential shapes the write paths redact (issue #935).
 *
 * The defect: a session recorded the command it had run to debug a D1 error,
 * the command carried an inline `ADMIN_PASSWORD=<value>`, and the value landed
 * in a journal fragment. The pre-push `secret-scan` caught it, and the repair
 * was a hand edit of the fragment — the write path itself had no filter. This
 * module is that filter, and it is **one owner**: the narrative composer
 * (`src/journal/block.ts`) and the fragment byte owner
 * (`src/journal/fragment.ts`) call it, so no writer can compose narrative
 * bytes that skip it.
 *
 * Why it lives outside `src/journal/`: the journal is forge-free by contract (a
 * suite pins that no module under `src/journal/` names a provider), and a
 * credential *shape* is exactly a provider prefix. The shapes belong to whoever
 * mirrors the shipped scanner — this module — and the journal imports the
 * transform, never the vocabulary.
 *
 * Three decisions worth knowing:
 *
 *  - **The shapes are a transposition, not an import.** The crate ships no
 *    secret scanner; the shipped one is the template hook
 *    (`template/.agentic-workflow/hooks/secret-scan.mjs`), which must run in a
 *    project that installs nothing. So the rule set is copied here, and the
 *    suite pins it to the scanner twice: the kind set equals the scanner's
 *    `RULES`, and every fixture the scanner flags is clean after this pass. A
 *    shape added to one side without the other fails a suite instead of drifting
 *    into a gap. (`src/workflow-doctor/redact.ts` records the same fact for its
 *    own profile — its `PE-012`.)
 *  - **The writer's payload floor is stricter than the scanner's.** The scanner
 *    judges a payload on twelve characters plus entropy, because it must not
 *    cry wolf over a whole repository. A journal entry is the opposite case: a
 *    short live password (`PASSWORD=hunter2`) is exactly what leaks, so any
 *    credential-named assignment with a non-placeholder, non-reference payload
 *    of three characters or more is redacted.
 *  - **Over-redaction is declared, not hidden.** The pass cannot tell
 *    "the secret: cookie-based-session" from a leak, and it redacts it. That is
 *    the intended side of the trade (a readable sentence is recoverable, a
 *    leaked password is not), and the receipt counts every redaction so the
 *    writer never claims an entry is intact when it was changed.
 *
 * A value is never echoed: the replacement is `[redacted]` (an assignment keeps
 * its key name) or `[redacted:<kind>]` (a provider-shaped token). The transform
 * is pure, idempotent and never throws.
 */

/** One redaction row: the kind and how often it fired. */
export interface RedactionRow {
  kind: string;
  count: number;
}

/** The redaction result: the transformed text and the receipt's row set. */
export interface RedactionResult {
  text: string;
  redactions: RedactionRow[];
}

/** The closed kind set — the shipped scanner's `RULES`, one for one. */
export const CREDENTIAL_SHAPE_KINDS = Object.freeze([
  "private-key",
  "github-token",
  "gitlab-token",
  "openai-key",
  "aws-access-key",
  "google-api-key",
  "slack-token",
  "npm-token",
  "sendgrid-key",
  "jwt",
  "credential-assignment",
  "connection-string",
]);

/** What a redacted assignment's payload becomes — the key name stays readable. */
const REDACTED = "[redacted]";

/** What a redacted provider token becomes: the shape is the useful fact. */
const tag = (kind: string): string => `[redacted:${kind}]`;

/**
 * The prefix-anchored provider shapes, in the scanner's own order. A prefix is
 * what makes a shape specific enough to judge without a context window.
 */
const PROVIDER_PATTERNS: readonly (readonly [string, RegExp])[] = Object.freeze([
  ["github-token", /\bgh[pousr]_[A-Za-z0-9]{20,}\b/gu],
  ["github-token", /\bgithub_pat_[A-Za-z0-9_]{20,}\b/gu],
  ["gitlab-token", /\bglpat-[A-Za-z0-9_-]{20,}\b/gu],
  ["openai-key", /\bsk-(?:ant-|proj-)?[A-Za-z0-9_-]{20,}\b/gu],
  ["aws-access-key", /\b(?:AKIA|ASIA|ABIA|ACCA)[A-Z0-9]{16}\b/gu],
  ["google-api-key", /\bAIza[0-9A-Za-z_-]{35}\b/gu],
  ["slack-token", /\bxox[abposr]-[A-Za-z0-9-]{10,}\b/gu],
  ["npm-token", /\bnpm_[A-Za-z0-9]{36}\b/gu],
  ["sendgrid-key", /\bSG\.[A-Za-z0-9_-]{22}\.[A-Za-z0-9_-]{43}\b/gu],
  ["jwt", /\beyJ[A-Za-z0-9_-]{10,}\.eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\b/gu],
]);

/** An armored key block, removed whole when both markers are present. */
const PRIVATE_KEY_BLOCK =
  /-----BEGIN (?:[A-Z0-9]+ )*PRIVATE KEY(?: BLOCK)?-----[\s\S]*?-----END (?:[A-Z0-9]+ )*PRIVATE KEY(?: BLOCK)?-----/gu;

/** A lone marker — a truncated paste is still a key. */
const PRIVATE_KEY_MARKER = /-----(?:BEGIN|END) (?:[A-Z0-9]+ )*PRIVATE KEY(?: BLOCK)?-----/gu;

/**
 * `<key name>[:=]<payload>` — the scanner's own assignment grammar (the key name
 * may be the tail of a longer identifier, the quote is optional). One
 * deliberate divergence from the scanner (AV1, external-verify receipt
 * 2026-12-11): the payload run does NOT stop at `;` — a journal sentence
 * quoting a command (`password=z;w`) carries the value through the
 * semicolon, and a stop there left the tail in clear text after the marker or
 * skipped the assignment when each `;`-side fell under the floor. Payloads
 * still stop at whitespace, quotes and the other prose punctuation.
 */
const ASSIGNMENT =
  /(?:^|[^A-Za-z0-9])(api[_-]?key|apikey|api[_-]?token|secret[_-]?key|secret|token|access[_-]?token|auth[_-]?token|password|passwd|pwd|client[_-]?secret|private[_-]?key|credential)["']?\s*[:=]\s*(?:(["'`])([^"'`\s]{3,})\2|([^\s"'`,\)\]}]{3,}))/giu;

/**
 * The bare `key` name, which the scanner leaves out because `key=value` is
 * ordinary prose. It joins the writer's 3-character floor with one prose guard
 * (AV2, external-verify receipt 2026-12-11): a payload mixing letters and
 * digits is the credential shape the issue's `(?i)…|key` half names and is
 * redacted from three characters on, while an unmixed run keeps the scanner's
 * high-entropy bar — so `key=abc123` is redacted and `key=value`, a
 * placeholder, an interpolation and the benign pairs stay byte-identical.
 */
const BARE_KEY_ASSIGNMENT =
  /(?:^|[^A-Za-z0-9])(key)\s*[:=]\s*(?:(["'`])([^"'`\s]{3,})\2|([^\s"'`,\)\]}]{3,}))/giu;

/** `<scheme>://<user>:<payload>@<host>` — no key name, so the shape is the rule. */
const CONNECTION = /\b[a-z][a-z0-9+.-]*:\/\/[^/\s:@]+:([^/\s@]{3,})@/giu;

/** The writer's payload floor: not a word, not a reference, not filler. */
const PAYLOAD_MIN_LENGTH = 3;

/** The scanner's unmixed-entropy bar, kept for the bare `key`'s unmixed run. */
const UNMIXED_MIN_ENTROPY = 4.2;

/**
 * A documented placeholder is not a credential. The list is the scanner's,
 * because the two must agree about what `changeme` means.
 */
const PLACEHOLDER_WORDS = Object.freeze([
  "placeholder",
  "todo",
  "tbd",
  "fixme",
  "changeme",
  "change-me",
  "change_me",
  "replace",
  "example",
  "sample",
  "dummy",
  "fake",
  "redacted",
  "secret",
  "token",
  "password",
  "string",
  "not-real",
  "notreal",
]);

/** Shannon entropy per character, base 2 — the scanner's own measure. */
export function entropy(value: unknown): number {
  const text = String(value ?? "");
  if (text.length === 0) return 0;
  const counts = new Map<string, number>();
  for (const char of text) counts.set(char, (counts.get(char) ?? 0) + 1);
  let total = 0;
  for (const count of counts.values()) {
    const share = count / text.length;
    total -= share * Math.log2(share);
  }
  return total;
}

/** A value that references something else is not a credential. */
function referenceFault(text: string): string | null {
  if (/^\$\{[^}]*\}$/u.test(text)) return "an interpolation";
  if (/^\$[A-Za-z_][A-Za-z0-9_]*$/u.test(text)) return "an interpolation";
  if (/^\$\([^)]*\)$/u.test(text)) return "a command substitution";
  if (/^\{\{.*\}\}$/u.test(text)) return "a template expression";
  if (/^<[^>]*>$/u.test(text)) return "a placeholder";
  if (/^%\([^)]*\)s?$/u.test(text)) return "a template expression";
  if (text.includes("${")) return "a template interpolation";
  return null;
}

/** A documented placeholder or a filler run is not a credential. */
function placeholderFault(text: string): string | null {
  if (/^(?:x{3,}|\*{3,}|\.{3,}|-{3,}|_+|0+)$/u.test(text)) return "a filler run";
  const lowered = text.toLowerCase();
  for (const word of PLACEHOLDER_WORDS) {
    if (lowered.includes(word)) return `the placeholder "${word}"`;
  }
  if (/(?:^|[-_])your[-_]/u.test(lowered) || /[-_]here$/u.test(lowered)) return "a placeholder";
  return null;
}

/**
 * Why a payload is not a credential, or `null` when it is. The write path's own
 * floor: three characters, no path, no reference, no placeholder, no filler and
 * no value this pass already redacted (an idempotent second run must not invent
 * a second count).
 */
export function payloadFault(value: unknown): string | null {
  const text = String(value ?? "");
  if (text.length < PAYLOAD_MIN_LENGTH) return "too short";
  if (text.startsWith("[redacted")) return "already redacted";
  if (text.startsWith("/")) return "a path or a literal pattern";
  return referenceFault(text) ?? placeholderFault(text);
}

/**
 * Why a bare-`key` payload is not a credential, or `null` when it is. The
 * writer's floor plus one prose guard (AV2): a letter+digit mix is the
 * credential shape, judged on the shape alone from the 3-character floor; an
 * unmixed run must still clear the scanner's high-entropy bar, which is what
 * keeps `key=value`, `key=is` and documentation prose out of the wall.
 */
function credentialFloorFault(value: unknown): string | null {
  const base = payloadFault(value);
  if (base !== null) return base;
  const text = String(value);
  const mixed = /[A-Za-z]/u.test(text) && /\d/u.test(text);
  if (mixed) return null;
  if (entropy(text) < UNMIXED_MIN_ENTROPY) return "no credential shape";
  return null;
}

/** The counter one redaction pass accumulates into. */
interface RedactionCounter {
  bump(kind: string): void;
  rows(): RedactionRow[];
}

/** Accumulate one kind's count. */
function counter(): RedactionCounter {
  const counts = new Map<string, number>();
  return {
    bump(kind: string): void {
      counts.set(kind, (counts.get(kind) ?? 0) + 1);
    },
    rows(): RedactionRow[] {
      return [...counts.entries()]
        .map(([kind, count]) => ({ kind, count }))
        .sort((left, right) => left.kind.localeCompare(right.kind));
    },
  };
}
/**
 * Replace one matched payload inside its own match, keeping everything the
 * shape carried around it (the key name, the separator, the quotes, the leading
 * boundary character).
 */
function replacePayload(whole: string, payload: string, replacement: string): string {
  const at = whole.lastIndexOf(payload);
  if (at === -1) return replacement;
  return `${whole.slice(0, at)}${replacement}${whole.slice(at + payload.length)}`;
}

/**
 * Redact every credential shape in one text.
 *
 * Returns `{ text, redactions }` where `redactions` is `[{ kind, count }]`
 * sorted by kind — the receipt's row set, never a silent edit. The order is the
 * scanner's: a provider token is more specific than the assignment that carries
 * it, so `GITHUB_TOKEN=ghp_…` reports `github-token`, not a generic assignment.
 *
 */
export function redactCredentials(text: unknown): RedactionResult {
  const counts = counter();
  let value = String(text ?? "");

  value = value.replace(PRIVATE_KEY_BLOCK, () => {
    counts.bump("private-key");
    return tag("private-key");
  });
  value = value.replace(PRIVATE_KEY_MARKER, () => {
    counts.bump("private-key");
    return tag("private-key");
  });
  for (const [kind, pattern] of PROVIDER_PATTERNS) {
    value = value.replace(pattern, () => {
      counts.bump(kind);
      return tag(kind);
    });
  }
  value = value.replace(CONNECTION, (whole, payload) => {
    if (payloadFault(payload) !== null) return whole;
    counts.bump("connection-string");
    return replacePayload(whole, payload, REDACTED);
  });
  value = value.replace(ASSIGNMENT, (whole, _name, _quote, quoted, bare) => {
    const payload = quoted ?? bare;
    if (payloadFault(payload) !== null) return whole;
    counts.bump("credential-assignment");
    return replacePayload(whole, payload, REDACTED);
  });
  value = value.replace(BARE_KEY_ASSIGNMENT, (whole, _name, _quote, quoted, bare) => {
    const payload = quoted ?? bare;
    if (credentialFloorFault(payload) !== null) return whole;
    counts.bump("credential-assignment");
    return replacePayload(whole, payload, REDACTED);
  });

  return { text: value, redactions: counts.rows() };
}

/**
 * Union two redaction row sets — the receipt's own merge, so a route that
 * composes and then writes (fields, headless declaration) reports one set.
 *
 */
export function mergeRedactions(...sets: readonly (readonly RedactionRow[] | null | undefined)[]): RedactionRow[] {
  const counts = new Map<string, number>();
  for (const rows of sets) {
    for (const row of rows ?? []) counts.set(row.kind, (counts.get(row.kind) ?? 0) + row.count);
  }
  return [...counts.entries()]
    .map(([kind, count]) => ({ kind, count }))
    .sort((left, right) => left.kind.localeCompare(right.kind));
}
