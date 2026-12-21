import type { Comparison, MonthlyCount, Trend } from "./stats.ts";

export interface PeriodWindow {
  from: string;
  to: string;
}

export interface SummaryResponse {
  city: Comparison;
  firstPeriod: string;
  lastPeriod: string;
  tableModified: string;
  source: string;
  sourceUrl: string;
  licence: string;
}

export interface Change {
  percent: number | null;
  trend: Trend;
}

export interface NeighbourhoodSummary {
  code: string;
  name: string;
  district: string;
  districtName: string | null;
  residents: number | null;
  last: number;
  previous: number;
  change: Change;
  rate: number | null;
}

export interface NeighbourhoodsResponse {
  lastPeriod: string;
  last: PeriodWindow;
  previous: PeriodWindow;
  neighbourhoods: NeighbourhoodSummary[];
}

export interface SeriesResponse {
  code: string;
  name: string;
  from: string;
  to: string;
  months: MonthlyCount[];
}

export interface ErrorResponse {
  error: string;
  message: string;
}
