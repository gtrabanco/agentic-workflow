/**
 * session-titles-wiring.ts — binds the title engine to Pi's session lifecycle
 * (issue #857, S1/S3/S5; obligations O4, O5, O7, O10).
 *
 * A factory over a `pi`-shaped object, like the package's other wirings: the
 * suite drives the three events directly and never needs a live session.
 *
 * What this wiring owns, and what it refuses to do:
 *
 *  - **A name it did not compose is not its to overwrite.** A session the
 *    operator named (`/name`) or another namer named keeps that name; only a
 *    name that *is* the raw skill block — the defect this unit removes — is
 *    repaired, to `Skill: <name>` or, when this wiring owns the current title,
 *    back to that composed title (O12). Once this wiring wrote the title,
 *    later steps refresh it, so a foreign overwrite mid-run does not freeze
 *    the progress display (O4).
 *  - **A resumed session keeps its lane.** The title this wiring stored is the
 *    state: `session_start` parses it back, so a resumed run still reports its
 *    unit instead of starting over (O5).
 *  - **An older host degrades to today's behaviour.** `setSessionName` /
 *    `getSessionName` are feature-detected; without them no listener is
 *    registered at all (O7, PE-009).
 *  - **A title never costs a run.** Every handler swallows its own failure: a
 *    session that cannot name itself keeps working.
 */

import {
  isSkillBlockTitle,
  parseSessionTitle,
  parseSkillInvocation,
  repairSkillBlockTitle,
  titleForInvocation,
} from "../session-titles.js";
import type { SessionTitleState } from "../session-titles.js";

/** The slice of `pi` this wiring needs. */
export interface SessionTitlesHost {
  on(event: string, handler: (event?: unknown) => void): void;
  /** Pi's display-name writer; absent on a host that predates the API. */
  setSessionName?(name: string): void;
  /** Pi's display-name reader; absent on a host that predates the API. */
  getSessionName?(): string | undefined;
}

/** The events this wiring listens to (the `pi-event-reliability@1` rows). */
export const SESSION_TITLE_EVENTS = Object.freeze(["session_start", "before_agent_start", "session_info_changed"] as const);

/** Read the current name without letting a host quirk reach the caller. */
function currentName(host: SessionTitlesHost): string | undefined {
  try {
    const name = host.getSessionName?.();
    return typeof name === "string" && name !== "" ? name : undefined;
  } catch {
    return undefined;
  }
}

/** Write the name once; the caller decides whether the write is allowed. */
function writeName(host: SessionTitlesHost, name: string): void {
  try {
    host.setSessionName?.(name);
  } catch {
    // A name is presentation: a write that fails changes nothing else.
  }
}

/**
 * Register the title wiring on one session. Returns silently when the host
 * carries no display-name API, so the extension loads on an older peer.
 */
export function registerSessionTitles(pi: SessionTitlesHost): void {
  if (typeof pi.setSessionName !== "function" || typeof pi.getSessionName !== "function") return;

  /** The last title this wiring composed — what a repair falls back to. */
  let desired: string | undefined;
  /** Whether this wiring owns the current name (it wrote it or restored it). */
  let owned = false;
  let state: SessionTitleState = {};

  const apply = (title: string): void => {
    if (currentName(pi) === title) {
      owned = true;
      return;
    }
    writeName(pi, title);
    owned = true;
  };

  pi.on("session_start", () => {
    try {
      const name = currentName(pi);
      if (name === undefined) return;
      const restored = parseSessionTitle(name);
      if (restored !== null) {
        state = restored;
        desired = name;
        owned = true;
        return;
      }
      const repaired = repairSkillBlockTitle(name);
      if (repaired === undefined) return;
      desired = repaired;
      apply(repaired);
    } catch {
      // A stored name is never a reason to fail a session start.
    }
  });

  pi.on("before_agent_start", (event) => {
    try {
      const payload = event as { messageType?: unknown; prompt?: unknown } | undefined;
      if (payload?.messageType !== "user") return;
      const invocation = parseSkillInvocation(payload.prompt);
      if (invocation === null) return;
      const composed = titleForInvocation(invocation, state);
      state = composed.state;
      desired = composed.title;
      const name = currentName(pi);
      // A name this wiring did not write belongs to whoever wrote it.
      if (!owned && name !== undefined && !isSkillBlockTitle(name)) return;
      apply(composed.title);
    } catch {
      // A prompt this wiring cannot read leaves the session's name alone.
    }
  });

  pi.on("session_info_changed", (event) => {
    try {
      const name = (event as { name?: unknown } | undefined)?.name;
      if (!isSkillBlockTitle(name)) return;
      // A raw name that overwrote a title this wiring composed goes back to
      // that title (the matrix cell's promise); any other raw name is repaired
      // to `Skill: <name>`. Neither write is itself a block, so neither loops.
      const restored = owned && desired !== undefined ? desired : repairSkillBlockTitle(name);
      if (restored === undefined) return;
      desired = restored;
      apply(restored);
    } catch {
      // Repair is best-effort: the raw name stays if it cannot be read.
    }
  });
}
