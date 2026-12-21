import { intlLocales, type Locale } from "./locales.ts";
import type { PluralMessage } from "./messages.ts";

export function formatInteger(locale: Locale, value: number): string {
  return new Intl.NumberFormat(intlLocales[locale], { maximumFractionDigits: 0 }).format(value);
}

export function formatPercent(locale: Locale, ratio: number, fractionDigits = 1): string {
  return new Intl.NumberFormat(intlLocales[locale], {
    style: "percent",
    maximumFractionDigits: fractionDigits,
  }).format(ratio);
}

function monthDate(year: number, month: number): number {
  return Date.UTC(year, month - 1, 1);
}

export function formatMonth(locale: Locale, month: number): string {
  return new Intl.DateTimeFormat(intlLocales[locale], { month: "long", timeZone: "UTC" }).format(
    monthDate(2000, month),
  );
}

export function formatMonthYear(locale: Locale, year: number, month: number): string {
  return new Intl.DateTimeFormat(intlLocales[locale], {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(monthDate(year, month));
}

export function formatPlural(locale: Locale, message: PluralMessage, count: number): string {
  const category = new Intl.PluralRules(intlLocales[locale]).select(count);
  const template = category === "one" ? message.one : message.other;
  return template.replace("{count}", formatInteger(locale, count));
}
