import type { RunResult } from "./run.ts";

const integer = new Intl.NumberFormat("en-GB");

function size(bytes: number): string {
  if (bytes >= 1024 * 1024) return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
  return `${Math.round(bytes / 1024)} KB`;
}

function list(codes: readonly string[], max = 10): string {
  const shown = codes.slice(0, max).join(", ");
  return codes.length > max ? `${shown} and ${codes.length - max} more` : shown;
}

function signed(value: number | null): string {
  if (value === null) return "n/a";
  return `${value > 0 ? "+" : ""}${value.toFixed(1)}%`;
}

export function summary(result: RunResult): string {
  const { city, metadata } = result;
  const lines = [
    `Table ${metadata.tableId} modified ${metadata.tableModified}, periods ${metadata.firstPeriod} to ${metadata.lastPeriod}, division ${metadata.divisionYear ?? "unknown"}, map ${metadata.mapYear}`,
    `Neighbourhoods: ${result.neighbourhoods}, monthly rows: ${integer.format(result.rows)}`,
    `City last 12 months (${city.last.from} to ${city.last.to}): ${integer.format(city.last.thefts)}`,
    `City previous 12 months (${city.previous.from} to ${city.previous.to}): ${integer.format(city.previous.thefts)}`,
    `Change: ${signed(city.changePercent)} ${city.trend}`,
    `${result.databaseFile} (${size(result.databaseBytes)})`,
    `${result.topologyFile} (${size(result.topologyBytes)})`,
  ];
  const withThefts = result.unmatched.filter((u) => u.thefts > 0);
  if (result.unmatched.length > 0) {
    lines.push(`Table codes not in the map: ${list(result.unmatched.map((u) => `${u.code} (${u.thefts} thefts)`))}`);
  }
  if (withThefts.length > 0) lines.push(`Warning: ${withThefts.length} codes with thefts are missing from the map`);
  if (result.missingInTable.length > 0) lines.push(`Map codes not in the table, filled with zeros: ${list(result.missingInTable)}`);
  return lines.join("\n");
}
