import { parsePeriod, ratePerThousand, type NeighbourhoodSummary } from "@fiets/core";

export interface Rank {
  rank: number;
  total: number;
  tied: number;
}

export function rankByCount(neighbourhoods: readonly NeighbourhoodSummary[], code: string): Rank | null {
  const target = neighbourhoods.find((n) => n.code === code);
  if (!target) return null;
  const above = neighbourhoods.filter((n) => n.last > target.last).length;
  const tied = neighbourhoods.filter((n) => n.last === target.last).length - 1;
  return { rank: above + 1, total: neighbourhoods.length, tied };
}

export interface DateRange {
  start: string;
  end: string;
}

const isoDate = (year: number, month: number, day: number) => `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;

export function windowDates(from: string, to: string): DateRange | null {
  const first = parsePeriod(from);
  const last = parsePeriod(to);
  if (!first || !last) return null;
  const lastDay = new Date(Date.UTC(last.year, last.month, 0)).getUTCDate();
  return { start: isoDate(first.year, first.month, 1), end: isoDate(last.year, last.month, lastDay) };
}

export function cityRate(cityThefts: number, neighbourhoods: readonly NeighbourhoodSummary[]): number | null {
  if (neighbourhoods.length === 0 || neighbourhoods.some((n) => n.residents === null)) return null;
  return ratePerThousand(
    cityThefts,
    neighbourhoods.reduce((sum, n) => sum + (n.residents ?? 0), 0),
  );
}

export function shareOfCity(thefts: number, cityThefts: number): number | null {
  return cityThefts > 0 ? thefts / cityThefts : null;
}
