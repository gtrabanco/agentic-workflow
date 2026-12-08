/**
 * help.d.mts — the type projection of `help.mjs`, the rendered help surface
 * whose rows the dispatch seam composes (issue #859 P1/P3).
 *
 * Same rule as every twin: a projection of what the module exports, compared
 * against the module by `test/runner.exports.test.mjs`, never a second
 * contract. `HelpEntry` and `HelpFamilies` are type-level only — the runtime
 * module publishes their shape as JSDoc beside the frozen constants.
 */

/** One help family key the closed `family` set answers (`tooling` is the default). */
export type HelpFamily =
  | "editing" | "sensor" | "guard" | "lane" | "forge" | "knowledge" | "tooling";

/** One rendered row: the composed surfaces never invent a field. */
export interface HelpRow {
  summary: string;
  family?: HelpFamily;
  resolution?: "project" | "product" | "host";
  usage?: string;
  ops?: string[];
  flags?: string[];
}

/** Describe every row's shape; the composed coverages are rederivable or null. */
export interface HelpEntrySummary {
  name: string;
  family: string;
  summary: string;
  ops: string[] | null;
  flags: string[] | null;
  usage: string | null;
}

export declare const HELP_FAMILIES: Readonly<Record<HelpFamily, string>>;
export declare const HELP_REGISTRY: Readonly<Record<string, HelpRow>>;

/** Whether `name` renders its own help block instead of the generic one. */
export declare function ownsItsHelp(name: string): boolean;

/** Every declared (shipped) subcommand name, sorted. */
export declare const HELP_NAMES: readonly string[];

/** Record one row — the overlay the composed surfaces read; shipped rows never move. */
export declare function registerHelpEntry(name: string, entry: HelpRow): void;

/** One subcommand's help row — shipped registry or extension overlay. */
export declare function helpRow(name: string): HelpRow | undefined;

/** The composed names: shipped rows first in sorted order, then extension rows. */
export declare function composedHelpNames(): string[];

/** Drop every extension row; shipped rows are frozen and never move. */
export declare function resetExtensionHelpRows(): void;

/** Render one subcommand's help block; empty for a name that has no row. */
export declare function renderSubcommandHelp(name: string): string;

/** Render the subcommand index. */
export declare function renderHelpIndex(): string;

/** The JSON envelope `help --json` answers — `name === undefined` is the whole index. */
export declare function helpEnvelope(name?: string): { subcommands: HelpEntrySummary[] };

/** The nearest declared subcommand names for a mistyped token. */
export declare function suggestSubcommands(token: string, limit?: number): string[];

/** The one-line pointer every failure prints, naming the subcommand's own help. */
export declare function helpPointer(name?: string): string;
