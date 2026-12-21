import type { Trend } from "@fiets/core";
import { createContext, useContext } from "react";
import type { Vars } from "./format.ts";
import type { Locale } from "./locales.ts";
import type { Messages, PluralKey, TextKey, TrendKey } from "./messages.ts";

export interface I18n {
  locale: Locale;
  messages: Messages;
  t: (key: TextKey, vars?: Vars) => string;
  byTrend: (key: TrendKey, trend: Trend, vars?: Vars) => string;
  plural: (key: PluralKey, count: number) => string;
  integer: (value: number) => string;
  decimal: (value: number, fractionDigits?: number) => string;
  percent: (ratio: number, fractionDigits?: number) => string;
  month: (month: number) => string;
  monthYear: (year: number, month: number) => string;
  date: (isoDate: string) => string;
}

export const I18nContext = createContext<I18n | null>(null);

export function useI18n(): I18n {
  const value = useContext(I18nContext);
  if (!value) throw new Error("useI18n must be used inside I18nProvider");
  return value;
}
