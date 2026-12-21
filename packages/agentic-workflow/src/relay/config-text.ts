/**
 * The relay's routing-config text reader — one owner of "the same bytes the
 * pi host reads" (issue #740's stem contract). The two routing manifests that
 * resolve a leg's model are declared JSON5 stems: comments allowed, strict
 * end-of-input. The schema package's `parseJsonc` is the acceptance boundary
 * for both runtimes, so this module imports it the same way the rest of the
 * crate resolves the schema package (the installed dependency, issue #553).
 *
 * Pure over one text: `{ok, value}` on success, `{ok:false, error}` on a parse
 * failure — the bin turns `ok:false` into the fail-closed `RELAY REFUSAL`
 * (present-but-unparseable is never "unconfigured", the #798 rule).
 */

/** The parsed shape the relay's config-text reader answers. */
export interface RoutingConfigParse {
  ok: boolean;
  value?: Record<string, unknown>;
  error?: { message: string };
}

/** Parse one routing-config file's text through the schema package's parseJsonc. */
export function readRoutingConfigText(text: string): Promise<RoutingConfigParse> {
  // Dynamic import keeps the module tree identical to the schemaRuntime()
  // consumers (a lazy boundary over the installed dependency).
  // The schema package's exports are read as a namespace record because its
  // typing does not publish parseJsonc's own module surface here.
  return importJsonc(text);
}

async function importJsonc(text: string): Promise<RoutingConfigParse> {
  const schema = (await import("@gtrabanco/agentic-workflow-schema")) as unknown as {
    parseJsonc: (input: string) => { ok: boolean; value?: unknown; error?: { message?: string } };
  };
  try {
    const parsed = schema.parseJsonc(text);
    if (!parsed.ok) return { ok: false, error: { message: parsed.error?.message ?? "parse error" } };
    return { ok: true, value: parsed.value as Record<string, unknown> };
  } catch (error) {
    return { ok: false, error: { message: error instanceof Error ? error.message : String(error) } };
  }
}

/** The synchronous shape the bin consumes: a text in, the parsed object or an
 *  error message out. Uses the same schema import path indirectly. */
export async function parseRoutingConfigText(text: string): Promise<{ ok: true; value: Record<string, unknown> } | { ok: false; message: string }> {
  const parsed = await readRoutingConfigText(text);
  if (parsed.ok) return { ok: true, value: parsed.value as Record<string, unknown> };
  return { ok: false, message: parsed.error?.message ?? "parse error" };
}
