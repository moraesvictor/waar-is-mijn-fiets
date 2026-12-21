import { parsePeriod, type MonthlyCount } from "@fiets/core";

export interface YearRow {
  year: number;
  months: (number | null)[];
  total: number;
  complete: boolean;
}

export function yearlyRows(months: readonly MonthlyCount[]): YearRow[] {
  const rows = new Map<number, YearRow>();
  for (const { period, thefts } of months) {
    const parsed = parsePeriod(period);
    if (!parsed) continue;
    const row = rows.get(parsed.year) ?? { year: parsed.year, months: Array<number | null>(12).fill(null), total: 0, complete: false };
    row.months[parsed.month - 1] = thefts;
    row.total += thefts;
    rows.set(parsed.year, row);
  }
  return [...rows.values()].sort((a, b) => a.year - b.year).map((row) => ({ ...row, complete: row.months.every((value) => value !== null) }));
}

export interface TrendFacts {
  peak: MonthlyCount;
  busiest: YearRow | null;
  quietest: YearRow | null;
}

export function trendFacts(months: readonly MonthlyCount[]): TrendFacts | null {
  const [first] = months;
  if (!first) return null;
  const peak = months.reduce((best, month) => (month.thefts > best.thefts ? month : best), first);
  const full = yearlyRows(months).filter((row) => row.complete);
  const busiest = full.reduce<YearRow | null>((best, row) => (!best || row.total > best.total ? row : best), null);
  const quietest = full.reduce<YearRow | null>((best, row) => (!best || row.total < best.total ? row : best), null);
  return { peak, busiest, quietest };
}

export function niceTicks(max: number, count = 4): number[] {
  if (max <= 0) return [0, 1];
  const rough = max / count;
  const magnitude = 10 ** Math.floor(Math.log10(rough));
  const step = Math.max(1, [1, 2, 5, 10].map((factor) => factor * magnitude).find((candidate) => candidate >= rough) ?? 10 * magnitude);
  const ticks: number[] = [];
  for (let value = 0; value < max + step; value += step) ticks.push(value);
  return ticks;
}

export function labelEvery(years: number, plotWidth: number, minSpacing = 40): number {
  if (years <= 1) return 1;
  const spacing = plotWidth / years;
  return [1, 2, 3, 5].find((every) => spacing * every >= minSpacing) ?? 5;
}
