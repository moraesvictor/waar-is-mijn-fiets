import { useEffect, useMemo, type ReactNode } from "react";
import { I18nContext, type I18n } from "./context.ts";
import { formatInteger, formatMonth, formatMonthYear, formatPercent, formatPlural } from "./format.ts";
import type { Locale } from "./locales.ts";
import { messages } from "./messages.ts";

export function I18nProvider({ locale, children }: { locale: Locale; children: ReactNode }) {
  const value = useMemo<I18n>(() => {
    const dictionary = messages[locale];
    return {
      locale,
      messages: dictionary,
      t: (key) => dictionary[key],
      plural: (key, count) => formatPlural(locale, dictionary[key], count),
      integer: (n) => formatInteger(locale, n),
      percent: (ratio, fractionDigits) => formatPercent(locale, ratio, fractionDigits),
      month: (month) => formatMonth(locale, month),
      monthYear: (year, month) => formatMonthYear(locale, year, month),
    };
  }, [locale]);

  useEffect(() => {
    document.documentElement.lang = locale;
    document.title = value.t("siteTitle");
    document.querySelector('meta[name="description"]')?.setAttribute("content", value.t("siteDescription"));
  }, [locale, value]);

  return <I18nContext value={value}>{children}</I18nContext>;
}
