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

export type Vars = Record<string, string>;

export function fill(template: string, vars: Vars = {}): string {
  return template.replace(/\{(\w+)\}/g, (match, name: string) => vars[name] ?? match);
}

export function formatDecimal(locale: Locale, value: number, fractionDigits = 1): string {
  return new Intl.NumberFormat(intlLocales[locale], {
    minimumFractionDigits: fractionDigits,
    maximumFractionDigits: fractionDigits,
  }).format(value);
}

export function formatDate(locale: Locale, isoDate: string): string {
  const [year = 0, month = 1, day = 1] = isoDate.slice(0, 10).split("-").map(Number);
  return new Intl.DateTimeFormat(intlLocales[locale], { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(
    Date.UTC(year, month - 1, day),
  );
}

export type OrdinalMessage = Record<"one" | "two" | "few" | "other", string>;

export function formatOrdinal(locale: Locale, message: OrdinalMessage, value: number): string {
  const category = new Intl.PluralRules(intlLocales[locale], { type: "ordinal" }).select(value);
  const template = category === "one" || category === "two" || category === "few" ? message[category] : message.other;
  return template.replace("{n}", formatInteger(locale, value));
}

export function formatShortMonth(locale: Locale, month: number): string {
  return new Intl.DateTimeFormat(intlLocales[locale], { month: "short", timeZone: "UTC" }).format(monthDate(2000, month));
}
