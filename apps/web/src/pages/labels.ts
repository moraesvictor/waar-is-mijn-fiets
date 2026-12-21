import { RATE_MIN_RESIDENTS, STABLE_CHANGE_PERCENT, TREND_MIN_THEFTS, type Change } from "@fiets/core";
import type { I18n } from "../i18n/context.ts";

export function changeLabel(i18n: I18n, change: Change, short = false): string {
  return i18n.byTrend(short ? "changeShort" : "change", change.trend, {
    percent: i18n.percent(Math.abs(change.percent ?? 0) / 100),
    threshold: i18n.percent(STABLE_CHANGE_PERCENT / 100, 0),
    count: i18n.integer(TREND_MIN_THEFTS),
  });
}

export function rateLabel(i18n: I18n, rate: number | null): string {
  return rate === null ? i18n.t("panelNoRate", { count: i18n.integer(RATE_MIN_RESIDENTS) }) : i18n.t("panelRate", { rate: i18n.decimal(rate) });
}
