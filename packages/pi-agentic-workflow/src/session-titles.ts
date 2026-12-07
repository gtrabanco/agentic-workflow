/**
 * session-titles.ts — the session display name follows the work (issue #857,
 * S1/S2/S3/S4/S5; obligations O1–O6, O11).
 *
 * A Pi session invoked through a workflow command starts with a user message
 * that is the whole skill document wrapped in `<skill name="…" location="…">`.
 * The session list shows that first message when nothing names the session, so
 * the "title" becomes the skill's XML. This module is the pure half of the
 * answer: given the prompt Pi expands and the state the session already has, it
 * composes the display name and nothing else — no host, no model, no file.
 *
 * **Two surfaces, one owner.** S5's sketch names `ctx.ui.setTitle()`; the
 * installed host's display-name API is `pi.setSessionName()` and that is what
 * the session selector shows (PE-001). `setSessionName` also refreshes the
 * terminal title, so one write keeps both surfaces current (PE-003).
 *
 * **The step is what the session demonstrably ran.** `unit-lane` opens the
 * lane (`starting`); a second lane entry for the same unit is the lane's
 * planning pass (`plan`); `execute-phase` names the phase it was handed; the
 * review and fold skills name theirs. The lane's inline steps (design, plan,
 * evidence inside one turn) expose no deterministic event, so they are not
 * guessed — a title that lags the turn is honest, a title that invents a step
 * is not (`## Non-goals`).
 *
 * **Precedence is the wiring's, stated here because the state travels with the
 * title.** A name this module did not compose is repaired only when it *is* the
 * raw skill XML; every other name belongs to the operator or another namer and
 * is left alone (PE-005). `parseSessionTitle` is the read-back that lets a
 * resumed session recover the lane's unit from the title it stored.
 */

/** The display-name prefix S2 asks for, verbatim. */
export const SKILL_TITLE_PREFIX = "Skill: ";

/** The lane prefix S3 asks for, `unit-lane <unit>: <step>`. */
export const UNIT_LANE_TITLE_PREFIX = "unit-lane ";

/**
 * The display budget for `Skill:` titles. Pi stores no limit of its own; 60 is
 * the width the pi-web session namer already clips to (`PE-011`). A lane title
 * is never clipped through its unit or step — the `unit-lane <unit>: <step>`
 * grammar is the contract a resume reads back (`O15`, owner decision `D6`).
 */
export const MAX_TITLE_LENGTH = 60;

/** The lane skills whose invocation is a step, mapped to their default step. */
export const LANE_STEP_SKILLS: Readonly<Record<string, string>> = Object.freeze({
  "unit-lane": "starting",
  "execute-phase": "implementing",
  "fold-findings": "implementing",
  "review-change": "review",
  "audit-pr": "review",
  "pre-execution-review": "review",
});

/** What the session is doing, as the title's own facts. */
export interface SessionTitleState {
  /** The unit the session opened, sticky for the session's life. */
  readonly unit?: string | null;
  /** The step last reported, or `null` before a lane step ran. */
  readonly step?: string | null;
  /** The skill last invoked, or `null` after a resume read the title back. */
  readonly skill?: string | null;
}

/** One skill invocation as Pi expanded it into the prompt. */
export interface SkillInvocation {
  readonly name: string;
  readonly args: string;
}

/** The composed title and the state the next invocation starts from. */
export interface ComposedTitle {
  readonly title: string;
  readonly state: SessionTitleState;
}

/** A unit slug (`857-session-titles`) — the lane's own `<NN-slug>` argument. */
const UNIT_SLUG = /^\d+-[a-z0-9][a-z0-9-]*$/iu;

/** The lane arguments that name an issue instead of a slug. */
const ISSUE_FLAGS = new Set(["--from-issue", "--fix"]);

/** An issue number: `--from-issue 857`, `--fix 857`. */
const ISSUE_NUMBER = /^\d+$/u;

/** The phase argument `execute-phase <unit> P<k>` names. */
const PHASE_ARGUMENT = /\bP(\d+)\b/u;

/**
 * Pi's expansion of `/skill:<name> <args>`: the block first, then the caller's
 * words (agent-session.js `_expandSkillCommand`; PE-002). Anchored at both
 * ends because that is exactly the shape Pi hands `before_agent_start` — a
 * prompt that merely quotes a block anywhere else is not an invocation.
 */
const SKILL_BLOCK = /^<skill\s+name="([^"]+)"[^>]*>[\s\S]*?<\/skill>(?:[\r\n]+([\s\S]*))?$/u;

/** The raw block itself, for the repair of a name another namer already wrote. */
const SKILL_BLOCK_TITLE = /^<skill\s+name="([^"]+)"/u;

/** A stored `Skill: <name>` title. */
const SKILL_TITLE = new RegExp(`^${SKILL_TITLE_PREFIX.replace(/[.*+?^${}()|[\]\\]/gu, "\\$&")}(.+)$`, "u");

/** A stored `unit-lane <unit>: <step>` title. */
const UNIT_LANE_TITLE = /^unit-lane ([^:]+): (.+)$/u;

/** Clip to the display budget, never mid-codepoint. */
function clip(value: string): string {
  const characters = [...value];
  return characters.length <= MAX_TITLE_LENGTH ? value : characters.slice(0, MAX_TITLE_LENGTH).join("").trimEnd();
}

/**
 * The skill Pi expanded into this prompt, or `null` when the prompt is not an
 * invocation. The arguments are whatever followed the block.
 */
export function parseSkillInvocation(prompt: unknown): SkillInvocation | null {
  if (typeof prompt !== "string" || prompt === "") return null;
  const match = SKILL_BLOCK.exec(prompt);
  if (match === null) return null;
  return { name: match[1], args: (match[2] ?? "").trim() };
}

/**
 * The unit an invocation names: the first `<NN-slug>` argument, else the issue
 * number behind `--from-issue`/`--fix` (`#857`). `undefined` when it names none
 * — the idea form of the lane (`unit-lane "<idea>"`) has no unit yet.
 */
export function unitIdOf(args: unknown): string | undefined {
  if (typeof args !== "string") return undefined;
  const tokens = args.split(/\s+/u).filter((token) => token !== "");
  for (let index = 0; index < tokens.length; index += 1) {
    const token = tokens[index];
    if (UNIT_SLUG.test(token)) return token;
    if (ISSUE_FLAGS.has(token)) {
      const next = tokens[index + 1];
      if (next !== undefined && ISSUE_NUMBER.test(next)) return `#${next}`;
    }
  }
  return undefined;
}

/** The step one invocation reports, or `null` for a skill outside the lane. */
function stepOf(invocation: SkillInvocation, previous: SessionTitleState, unit: string | null): string | null {
  const base = LANE_STEP_SKILLS[invocation.name];
  if (base === undefined) return null;
  if (invocation.name === "unit-lane") {
    // One lane entry for a unit that already opened is the lane's planning pass.
    return previous.unit != null && previous.unit === unit && previous.step != null ? "plan" : "starting";
  }
  if (invocation.name === "execute-phase") {
    const phase = PHASE_ARGUMENT.exec(invocation.args);
    return phase === null ? "implementing" : `implementing phase ${phase[1]}`;
  }
  return base;
}

/**
 * Compose the display name for one invocation. Every invocation has a title —
 * a lane step joins the sticky unit, everything else is `Skill: <name>`; a lane
 * step with no unit context stays a plain skill title because the lane prefix
 * has nothing to put between `unit-lane` and the colon.
 */
export function titleForInvocation(invocation: SkillInvocation, previous: SessionTitleState): ComposedTitle {
  const unit = unitIdOf(invocation.args) ?? (previous.unit ?? null);
  const step = stepOf(invocation, previous, unit);
  const state: SessionTitleState = { unit, step, skill: invocation.name };
  if (step === null || unit === null) {
    return { title: clip(`${SKILL_TITLE_PREFIX}${invocation.name}`), state };
  }
  // A lane title is never cut through its unit or step: the budget clips the
  // `Skill:` half, while a lane title that runs past it keeps its grammar so
  // `parseSessionTitle` round-trips the full unit on resume (O15, D6).
  return { title: `${UNIT_LANE_TITLE_PREFIX}${unit}: ${step}`, state };
}

/** Whether a stored name leads with the raw skill block this unit exists to remove. */
export function isSkillBlockTitle(name: unknown): boolean {
  return typeof name === "string" && SKILL_BLOCK_TITLE.test(name);
}

/**
 * Repair a raw skill-block name into a readable one. `undefined` when the name
 * does not lead with the block — a readable name, or one that merely quotes a
 * tag somewhere inside it, is somebody else's decision, not ours.
 */
export function repairSkillBlockTitle(name: unknown): string | undefined {
  if (!isSkillBlockTitle(name)) return undefined;
  const match = SKILL_BLOCK_TITLE.exec(name as string);
  return match === null ? undefined : clip(`${SKILL_TITLE_PREFIX}${match[1]}`);
}

/**
 * Read the state back from a title this module composed, so a resumed session
 * keeps its lane's unit. `null` for any other name.
 */
export function parseSessionTitle(name: unknown): SessionTitleState | null {
  if (typeof name !== "string") return null;
  const lane = UNIT_LANE_TITLE.exec(name);
  if (lane !== null) return { unit: lane[1], step: lane[2], skill: null };
  const skill = SKILL_TITLE.exec(name);
  if (skill !== null) return { unit: null, step: null, skill: skill[1] };
  return null;
}
