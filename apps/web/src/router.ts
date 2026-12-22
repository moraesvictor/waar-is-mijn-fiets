import { pathSegments, type Locale } from "./i18n/locales.ts";
import { useSyncExternalStore } from "react";

function subscribe(onChange: () => void): () => void {
  window.addEventListener("popstate", onChange);
  return () => window.removeEventListener("popstate", onChange);
}

function currentPath(): string {
  return window.location.pathname;
}

export function usePathname(): string {
  return useSyncExternalStore(subscribe, currentPath, currentPath);
}

export function navigate(path: string, options: { replace?: boolean } = {}): void {
  const url = `${path}${window.location.search}${window.location.hash}`;
  if (options.replace) window.history.replaceState(null, "", url);
  else window.history.pushState(null, "", url);
  window.dispatchEvent(new PopStateEvent("popstate"));
}

export type Route = "home" | "map" | "ranking" | "about" | "stolen";

const routeSegments: Record<Route, Record<Locale, string>> = {
  home: { en: "", nl: "" },
  map: pathSegments.map,
  ranking: { en: "ranking", nl: "ranking" },
  about: { en: "about", nl: "about" },
  stolen: pathSegments.stolen,
};

export function routePath(locale: Locale, route: Route): string {
  const segment = routeSegments[route][locale];
  return segment ? `/${locale}/${segment}` : `/${locale}`;
}

export function routeFromPath(pathname: string): Route | null {
  const rest = pathname.split("/").filter(Boolean).slice(1);
  if (rest.length === 0) return "home";
  if (rest.length > 1) return null;
  const match = (Object.keys(routeSegments) as Route[]).find((route) => route !== "home" && Object.values(routeSegments[route]).includes(rest[0] ?? ""));
  return match ?? null;
}

export function goTo(href: string): void {
  window.history.pushState(null, "", href);
  window.dispatchEvent(new PopStateEvent("popstate"));
  document.documentElement.scrollTop = 0;
}
