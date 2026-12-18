/**
 * diff-lines.ts — the one reader of a unified diff's changed lines.
 *
 * Two consumers ground a claim in "the bytes the diff changed": the adversarial
 * pass's checker (`adversarial-verdict`) and the judge-immunity detector
 * (`self-supervising-diff`). One reader, so a hunk-extent edge case is fixed
 * once instead of drifting between two copies.
 *
 * The walk reads each hunk's declared extents (the counts in the
 * `@@ -a,b +c,d @@` header) to know where its content ends: a `+` line inside
 * that range is a changed line, a context line is not. Header detection runs
 * only outside a hunk, so a content line whose own text starts with `+++ ` or
 * `--- ` can never be mistaken for a file header mid-hunk.
 */

/**
 * The added line numbers of every file in a unified diff, keyed by the new path.
 * A file whose header carries no hunk still gets an empty set, so a
 * mode-only/rename row is representable; the scan decides what a set means.
 *
 * @param {string} diffText
 * @returns {Map<string, Set<number>>}
 */
export function changedLines(diffText: string): Map<string, Set<number>> {
  const changed = new Map();
  let file = null;
  let newLine = 0;
  let oldLeft = 0;
  let newLeft = 0;
  for (const line of String(diffText ?? "").split("\n")) {
    if (oldLeft > 0 || newLeft > 0) {
      // Inside a hunk: every line here is content, whatever its prefix — except
      // a bare `@@` line, which is the next hunk's header (a content line that
      // looks like one always carries its own `+`/`-`/space prefix first).
      const next = /^@@ -(\d+)(?:,(\d+))? \+(\d+)(?:,(\d+))? @@/.exec(line);
      if (next) {
        oldLeft = Number(next[2] ?? 1);
        newLeft = Number(next[4] ?? 1);
        newLine = Number(next[3]);
        continue;
      }
      if (line.startsWith("\\")) continue; // "\ No newline…" carries no line.
      if (line.startsWith("+")) {
        if (file) changed.get(file).add(newLine);
        newLine += 1;
        newLeft -= 1;
      } else if (line.startsWith("-")) {
        oldLeft -= 1;
      } else if (line.startsWith(" ")) {
        newLine += 1;
        oldLeft -= 1;
        newLeft -= 1;
      } else {
        // A blank line is the hunk's end (or a malformed diff): stop counting
        // and fall back to header detection. Fail-closed either way.
        oldLeft = 0;
        newLeft = 0;
      }
      continue;
    }
    if (line.startsWith("+++ ")) {
      const target = line.slice(4).trim();
      file = target === "/dev/null" ? null : target.replace(/^b\//, "");
      if (file && !changed.has(file)) changed.set(file, new Set());
      continue;
    }
    if (line.startsWith("--- ")) continue;
    const hunk = /^@@ -(\d+)(?:,(\d+))? \+(\d+)(?:,(\d+))? @@/.exec(line);
    if (hunk) {
      oldLeft = Number(hunk[2] ?? 1);
      newLeft = Number(hunk[4] ?? 1);
      newLine = Number(hunk[3]);
      continue;
    }
    // "diff --git", "index …", mode and rename lines — none carries a line.
  }
  return changed;
}

/** Every path a unified diff names — the added/modified new paths and the
 *  deleted old paths (a deletion arrives under `+++ /dev/null`). Sorted. */
export function diffPaths(diffText: string): string[] {
  const changed = changedLines(diffText);
  const paths = new Set<string>();
  let pendingOld: string | null = null;
  for (const line of String(diffText ?? "").split("\n")) {
    if (line.startsWith("--- ")) pendingOld = line.slice(4).trim().replace(/^a\//, "");
    else if (line.startsWith("+++ ")) {
      const target = line.slice(4).trim();
      if (target === "/dev/null") {
        if (pendingOld && pendingOld !== "/dev/null") paths.add(pendingOld);
      } else paths.add(target.replace(/^b\//, ""));
    }
  }
  for (const file of changed.keys()) paths.add(file);
  return [...paths].sort();
}
