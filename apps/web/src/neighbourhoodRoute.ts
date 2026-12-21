import { isLocale, pathSegments, type Locale } from "./i18n/locales.ts";

export function neighbourhoodPath(locale: Locale, code: string): string {
  return `/${locale}/${pathSegments.neighbourhood?.[locale] ?? "neighbourhood"}/${encodeURIComponent(code)}`;
}

export function neighbourhoodCodeFromPath(pathname: string): string | null {
  const [locale, page, code = "", ...rest] = pathname.split("/").filter(Boolean);
  if (locale === undefined || !isLocale(locale) || page === undefined || rest.length > 0) return null;
  if (!Object.values(pathSegments.neighbourhood ?? {}).includes(page)) return null;
  try {
    return decodeURIComponent(code);
  } catch {
    return code;
  }
}
