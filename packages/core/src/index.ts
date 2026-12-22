export { AMSTERDAM_MUNICIPALITY_CODE, isAmsterdamNeighbourhoodCode, isNeighbourhoodCode, type NeighbourhoodCode } from "./neighbourhood.ts";
export { formatPeriod, parsePeriod, periodRange, shiftPeriod, type YearMonth } from "./period.ts";
export { normalizeCategory, normalizeRegionCode, parseDivisionYear, parseResidents } from "./region.ts";
export {
  RATE_MIN_RESIDENTS,
  STABLE_CHANGE_PERCENT,
  TREND_MIN_THEFTS,
  WINDOW_MONTHS,
  changePercent,
  classifyChange,
  compareLastTwelveMonths,
  ratePerThousand,
  type Comparison,
  type MonthlyCount,
  type Trend,
  type Window,
} from "./stats.ts";
export type { Change, ErrorResponse, NeighbourhoodSummary, NeighbourhoodsResponse, PeriodWindow, SeriesResponse, SummaryResponse } from "./api.ts";
export { DATA_BASE, dataPaths } from "./data.ts";
