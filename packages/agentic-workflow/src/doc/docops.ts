/**
 * Half-A doc operations: section resolution over the shared D5 id scheme
 * (issue #366). This module is the only seam between the `doc` CLI branch and
 * #407's section locator: it locates with the locator's AST positions and
 * derives the D5 chunk ids with `chunks.mjs`' one shared id function, so
 * `doc read`'s `--section <id|title>` and `doc index`'s section ids cannot
 * drift from the retrieval chunks they mirror (65's D5).
 *
 * A `--section` reference is either a full D5 id (`<relative-path>#<slug>`,
 * dedupe suffixes included) or the slug part alone (`<slug>`); anything
 * without a `#` is matched as an exact heading title. Zero matches raise
 * `NO_MATCH`, several raise `AMBIGUOUS_MATCH` — both typed, both the
 * caller's policy to render (the CLI prints `DOC REFUSAL — <code>` exit 2).
 *
 * No normalization, no clock: the splice outputs carry the source's own
 * bytes, identical runs produce identical output blocks.
 */

import { existsSync } from "node:fs";
import path from "node:path";

import { listSections, SectionLocatorError } from "./section-locator.ts";
import type { SectionDescriptor } from "./section-locator.ts";
import { leadingFrontmatterEnd, nextSectionId, rawHeadingTitle } from "./chunks.ts";

export { SectionLocatorError };

/** A located section with its D5 id attached. */
export interface SectionWithId extends SectionDescriptor {
  id: string;
}

/** One frame on the heading path stack while ids are assigned. */
interface IdStackFrame {
  depth: number;
  title: string;
}

/**
 * Attach the D5 id to every section of `markdown`, in document order, from the
 * one heading scanner both halves share (`chunks.mjs` slugs the same raw titles
 * over the same markdown tree); a leading frontmatter block contributes no
 * section. Returns the locator's section descriptors each carrying an `id`.
 */
export function sectionsWithIds(markdown: string, relativePath: string): SectionWithId[] {
  const source = String(markdown);
  // The first content line, 1-based: a commented `# key:` inside a leading
  // frontmatter block is frontmatter, never a section — the chunker hides the
  // same lines, so the two halves cannot disagree (S15/A7).
  const firstContentLine = leadingFrontmatterEnd(source.split(/\r?\n/)) + 1;
  const sections: SectionWithId[] = listSections(source)
    .filter((section) => section.lines[0] >= firstContentLine)
    .map((section) => ({ ...section, id: "" }));
  const usedIds = new Set<string>();
  const stack: IdStackFrame[] = []; // {depth, title}
  for (const section of sections) {
    while (stack.length > 0 && stack[stack.length - 1].depth >= section.depth) stack.pop();
    stack.push({ depth: section.depth, title: rawHeadingTitle(source, section) });
    section.id = nextSectionId(usedIds, relativePath, stack.map((entry) => entry.title).join(" > "));
  }
  return sections;
}

/**
 * Resolve one `--section <id|title>` reference against `markdown`.
 * Returns the located section descriptor (`{depth, title, path, start, end,
 * lines, id}`). `ref` matches a section's full D5 id, the id's slug part
 * alone, or the exact heading title — one cascade, and several distinct
 * matches (for example a title equal to another section's slug) stay
 * ambiguous. Zero or several matches raise the typed `SectionLocatorError`.
 */
export function resolveSectionRef(markdown: string, relativePath: string, ref: unknown): SectionWithId {
  if (typeof ref !== "string" || ref.trim() === "") {
    throw new SectionLocatorError("BAD_SELECTOR", `doc: --section must be a non-empty id or title`, {
      matches: 0,
      selector: ref ?? null,
    });
  }
  const sections = sectionsWithIds(markdown, relativePath);
  const matches = sections.filter((section) => {
    const slugPart = section.id.slice(relativePath.length + 1);
    // `<id|title>`: a full D5 id, or its slug part alone, or the exact title.
    return section.id === ref || slugPart === ref || section.title === ref;
  });
  if (matches.length === 0) {
    throw new SectionLocatorError("NO_MATCH", `doc: no section matches --section ${JSON.stringify(ref)}`, {
      matches: 0,
      selector: ref,
    });
  }
  if (matches.length > 1) {
    throw new SectionLocatorError(
      "AMBIGUOUS_MATCH",
      `doc: ${matches.length} sections match --section ${JSON.stringify(ref)} (${matches.map((s) => s.id).join(", ")})`,
      { matches: matches.length, selector: ref },
    );
  }
  return matches[0];
}

/** The D5-style relative path of `file` inside the workspace containing it:
 *  walk up to the nearest `.git`, and fall back to the file's own directory. */
export function relativeDocPath(file: string): string {
  const abs = path.resolve(file);
  let dir = path.dirname(abs);
  for (;;) {
    if (existsSync(path.join(dir, ".git"))) {
      const rel = path.relative(dir, abs).split(path.sep).join("/");
      return rel.startsWith("..") ? path.basename(abs) : rel;
    }
    const parent = path.dirname(dir);
    if (parent === dir) return path.basename(abs);
    dir = parent;
  }
}
