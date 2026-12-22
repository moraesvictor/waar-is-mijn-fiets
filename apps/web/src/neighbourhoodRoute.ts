import { isLocale, pathSegments, type Locale } from "./i18n/locales.ts";
import { routePath } from "./router.ts";

export const MAP_SELECTION_PARAM = "buurt";

export function mapPath(locale: Locale, code?: string | null): string {
  const path = routePath(locale, "map");
  return code ? `${path}?${new URLSearchParams({ [MAP_SELECTION_PARAM]: code }).toString()}` : path;
}

export function mapSelectionFromSearch(search: string): string | null {
  return new URLSearchParams(search).get(MAP_SELECTION_PARAM)?.trim() || null;
}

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
