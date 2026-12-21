/**
 * export.ts — the telemetry corpus as bytes a consumer can carry away
 * (issue #855 S6, AC7).
 *
 * Two formats, one corpus: `json` publishes the contract envelope the CLI
 * answers (and the library caller builds), `csv` publishes a header-shaped table
 * a spreadsheet reads. Both take the samples the filters already narrowed and
 * both obey the sample's own rule — a `null` cell is an absent value, printed as
 * an empty CSV cell, never as the text `null` and never as `0`.
 *
 * The CSV writer is deliberately small: the only cells that need quoting are the
 * ones holding a comma, a quote, a newline or a leading space, and the published
 * vocabulary is strings, numbers and nulls. A general CSV library would be a
 * dependency for eight lines of escaping.
 */

import { TELEMETRY_SAMPLE_FIELDS } from "@gtrabanco/agentic-workflow-schema";

/** The export envelope's contract id, one generation. */
export const TELEMETRY_EXPORT_CONTRACT_ID = "telemetry-export@1";

/** The formats `--format` accepts, in the order the refusal names them. */
export const EXPORT_FORMATS: readonly string[] = Object.freeze(["json", "csv"]);

/** One sample as the export reads it: published fields, absent cells `null`. */
export type TelemetryExportSample = Record<string, unknown>;

/** The export payload the `json` format answers, in its published shape. */
export interface TelemetryExportPayload {
  contract: string;
  format: "json";
  source: unknown;
  filters: unknown;
  samples: number;
  rows: readonly TelemetryExportSample[];
}

/** One cell as CSV spells it: absent is empty, a delimiter is quoted. */
function csvCell(value: unknown): string {
  if (value === null || value === undefined) return "";
  const text = String(value);
  if (!/["\n\r,]/.test(text)) return text;
  return `"${text.replace(/"/g, '""')}"`;
}

/**
 * The samples as one CSV document: the published field order as the header, then
 * one line per sample. Every published field is a column, so two exports of the
 * same corpus can be diffed cell by cell.
 */
export function csvOf(samples: readonly TelemetryExportSample[]): string {
  const lines = [TELEMETRY_SAMPLE_FIELDS.join(",")];
  for (const sample of samples) {
    lines.push(TELEMETRY_SAMPLE_FIELDS.map((field) => csvCell(sample[field])).join(","));
  }
  return `${lines.join("\n")}\n`;
}

/** The export payload the `json` format answers, in its published shape. */
export function jsonOf({ source, filters, samples }: {
  source: unknown;
  filters: unknown;
  samples: readonly TelemetryExportSample[];
}): TelemetryExportPayload {
  return {
    contract: TELEMETRY_EXPORT_CONTRACT_ID,
    format: "json",
    source,
    filters,
    samples: samples.length,
    rows: samples,
  };
}
