import { intlLocales, type Locale } from "./locales.ts";
import type { PluralMessage } from "./messages.ts";

function perOptions<Options extends object, Formatter>(create: (locale: string, options: Options) => Formatter) {
  const formatters = new Map<string, Formatter>();
  return (locale: Locale, options: Options): Formatter => {
    const key = `${locale}:${JSON.stringify(options)}`;
    const known = formatters.get(key);
    if (known) return known;
    const formatter = create(intlLocales[locale], options);
    formatters.set(key, formatter);
    return formatter;
  };
}

const numberFormat = perOptions((locale, options: Intl.NumberFormatOptions) => new Intl.NumberFormat(locale, options));
const dateFormat = perOptions((locale, options: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat(locale, options));
const pluralRules = perOptions((locale, options: Intl.PluralRulesOptions) => new Intl.PluralRules(locale, options));

export function formatInteger(locale: Locale, value: number): string {
  return numberFormat(locale, { maximumFractionDigits: 0 }).format(value);
}

export function formatPercent(locale: Locale, ratio: number, fractionDigits = 1): string {
  return numberFormat(locale, {
    style: "percent",
    maximumFractionDigits: fractionDigits,
  }).format(ratio);
}

function monthDate(year: number, month: number): number {
  return Date.UTC(year, month - 1, 1);
}

export function formatMonth(locale: Locale, month: number): string {
  return dateFormat(locale, { month: "long", timeZone: "UTC" }).format(
    monthDate(2000, month),
  );
}

export function formatMonthYear(locale: Locale, year: number, month: number): string {
  return dateFormat(locale, {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(monthDate(year, month));
}

export function formatPlural(locale: Locale, message: PluralMessage, count: number): string {
  const category = pluralRules(locale, {}).select(count);
  const template = category === "one" ? message.one : message.other;
  return template.replace("{count}", formatInteger(locale, count));
}

export type Vars = Record<string, string>;

export function fill(template: string, vars: Vars = {}): string {
  return template.replace(/\{(\w+)\}/g, (match, name: string) => vars[name] ?? match);
}

export function formatDecimal(locale: Locale, value: number, fractionDigits = 1): string {
  return numberFormat(locale, {
    minimumFractionDigits: fractionDigits,
    maximumFractionDigits: fractionDigits,
  }).format(value);
}

export function formatDate(locale: Locale, isoDate: string): string {
  const [year = 0, month = 1, day = 1] = isoDate.slice(0, 10).split("-").map(Number);
  return dateFormat(locale, { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(
    Date.UTC(year, month - 1, day),
  );
}

export type OrdinalMessage = Record<"one" | "two" | "few" | "other", string>;

export function formatOrdinal(locale: Locale, message: OrdinalMessage, value: number): string {
  const category = pluralRules(locale, { type: "ordinal" }).select(value);
  const template = category === "one" || category === "two" || category === "few" ? message[category] : message.other;
  return template.replace("{n}", formatInteger(locale, value));
}

export function formatShortMonth(locale: Locale, month: number): string {
  return dateFormat(locale, { month: "short", timeZone: "UTC" }).format(monthDate(2000, month));
}
