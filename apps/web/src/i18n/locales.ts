export const locales = ["en", "nl"] as const;

export type Locale = (typeof locales)[number];

export const defaultLocale: Locale = "en";

export const intlLocales: Record<Locale, string> = {
  en: "en-GB",
  nl: "nl-NL",
};

export function isLocale(value: string): value is Locale {
  return (locales as readonly string[]).includes(value);
}

export function localeFromPath(pathname: string): Locale | null {
  const segment = pathname.split("/")[1] ?? "";
  return isLocale(segment) ? segment : null;
}

export function preferredLocale(languages: readonly string[]): Locale {
  for (const language of languages) {
    const base = language.toLowerCase().split("-")[0] ?? "";
    if (isLocale(base)) return base;
  }
  return defaultLocale;
}

export const pathSegments = {
  neighbourhood: { en: "neighbourhood", nl: "buurt" },
  map: { en: "map", nl: "kaart" },
  stolen: { en: "stolen", nl: "gestolen" },
} satisfies Record<string, Record<Locale, string>>;

export function translateSegment(segment: string, locale: Locale): string {
  const names = Object.values<Record<Locale, string>>(pathSegments).find((byLocale) => Object.values(byLocale).includes(segment));
  return names ? names[locale] : segment;
}

export function localizedPath(pathname: string, locale: Locale): string {
  const segments = pathname.split("/").filter(Boolean);
  const first = segments[0];
  const rest = first !== undefined && isLocale(first) ? segments.slice(1) : segments;
  const [page, ...params] = rest;
  return `/${[locale, ...(page === undefined ? [] : [translateSegment(page, locale), ...params])].join("/")}`;
}
