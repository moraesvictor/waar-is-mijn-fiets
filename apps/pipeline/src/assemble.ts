import { AMSTERDAM_MUNICIPALITY_CODE, isAmsterdamNeighbourhoodCode, parsePeriod, periodRange, type MonthlyCount } from "@fiets/core";
import type { CbsRow } from "./cbs.ts";

export interface NeighbourhoodRecord {
  code: string;
  name: string;
  districtCode: string;
  residents: number | null;
}

export interface NeighbourhoodMonth {
  code: string;
  period: string;
  thefts: number;
}

export interface UnmatchedCode {
  code: string;
  thefts: number;
}

export interface Assembled {
  periods: string[];
  neighbourhoodMonths: NeighbourhoodMonth[];
  cityMonths: MonthlyCount[];
  unmatched: UnmatchedCode[];
  missingInTable: string[];
}

export function assemble(rows: readonly CbsRow[], neighbourhoods: readonly NeighbourhoodRecord[], municipalityCode = AMSTERDAM_MUNICIPALITY_CODE): Assembled {
  const monthly = rows.filter((row) => parsePeriod(row.period) !== null);
  if (monthly.length === 0) throw new Error("No monthly rows in the download");
  const sorted = [...new Set(monthly.map((row) => row.period))].sort();
  const periods = periodRange(sorted[0] ?? "", sorted.at(-1) ?? "");

  const city = new Map<string, number>();
  const counts = new Map<string, Map<string, number>>();
  for (const row of monthly) {
    const thefts = row.thefts ?? 0;
    if (row.region === municipalityCode) city.set(row.period, thefts);
    else if (isAmsterdamNeighbourhoodCode(row.region)) {
      const series = counts.get(row.region) ?? new Map<string, number>();
      series.set(row.period, thefts);
      counts.set(row.region, series);
    }
  }
  if (city.size === 0) throw new Error(`No ${municipalityCode} rows in the download`);

  const known = new Set(neighbourhoods.map((n) => n.code));
  const unmatched = [...counts.entries()]
    .filter(([code]) => !known.has(code))
    .map(([code, series]) => ({ code, thefts: [...series.values()].reduce((a, b) => a + b, 0) }));
  const missingInTable = neighbourhoods.filter((n) => !counts.has(n.code)).map((n) => n.code);

  const neighbourhoodMonths = neighbourhoods.flatMap(({ code }) => {
    const series = counts.get(code);
    return periods.map((period) => ({ code, period, thefts: series?.get(period) ?? 0 }));
  });
  const cityMonths = periods.map((period) => ({ period, thefts: city.get(period) ?? 0 }));

  return { periods, neighbourhoodMonths, cityMonths, unmatched, missingInTable };
}
