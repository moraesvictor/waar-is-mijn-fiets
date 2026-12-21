import { parsePeriod, shiftPeriod } from "./period.ts";

export const RATE_MIN_RESIDENTS = 200;
export const TREND_MIN_THEFTS = 30;
export const STABLE_CHANGE_PERCENT = 5;
export const WINDOW_MONTHS = 12;

export function ratePerThousand(thefts: number, residents: number | null, minResidents = RATE_MIN_RESIDENTS): number | null {
  if (residents === null || residents < minResidents || residents <= 0) return null;
  return (1000 * thefts) / residents;
}

export type Trend = "up" | "down" | "stable" | "insufficient";

export interface Window {
  from: string;
  to: string;
  thefts: number;
}

export interface Comparison {
  last: Window;
  previous: Window;
  changePercent: number | null;
  trend: Trend;
}

export interface MonthlyCount {
  period: string;
  thefts: number;
}

export function changePercent(last: number, previous: number): number | null {
  if (previous === 0) return null;
  return (100 * (last - previous)) / previous;
}

export function classifyChange(last: number, previous: number): Trend {
  const change = changePercent(last, previous);
  if (change === null || last < TREND_MIN_THEFTS || previous < TREND_MIN_THEFTS) return "insufficient";
  if (Math.abs(change) < STABLE_CHANGE_PERCENT) return "stable";
  return change > 0 ? "up" : "down";
}

function windowTotal(series: readonly MonthlyCount[], from: string, to: string): Window {
  const thefts = series.reduce((sum, { period, thefts }) => (period >= from && period <= to ? sum + thefts : sum), 0);
  return { from, to, thefts };
}

export function compareLastTwelveMonths(series: readonly MonthlyCount[], lastPeriod: string): Comparison {
  if (!parsePeriod(lastPeriod)) throw new Error(`Not a monthly period: ${lastPeriod}`);
  const last = windowTotal(series, shiftPeriod(lastPeriod, 1 - WINDOW_MONTHS), lastPeriod);
  const previous = windowTotal(series, shiftPeriod(lastPeriod, 1 - 2 * WINDOW_MONTHS), shiftPeriod(lastPeriod, -WINDOW_MONTHS));
  return { last, previous, changePercent: changePercent(last.thefts, previous.thefts), trend: classifyChange(last.thefts, previous.thefts) };
}
