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

export type Route = "map" | "ranking" | "about";

const routeSegments: Record<Exclude<Route, "map">, string> = { ranking: "ranking", about: "about" };

export function routePath(locale: string, route: Route): string {
  return route === "map" ? `/${locale}` : `/${locale}/${routeSegments[route]}`;
}

export function routeFromPath(pathname: string): Route | null {
  const rest = pathname.split("/").filter(Boolean).slice(1);
  if (rest.length === 0) return "map";
  if (rest.length > 1) return null;
  const match = (Object.keys(routeSegments) as Exclude<Route, "map">[]).find((route) => routeSegments[route] === rest[0]);
  return match ?? null;
}

export function goTo(href: string): void {
  window.history.pushState(null, "", href);
  window.dispatchEvent(new PopStateEvent("popstate"));
  document.documentElement.scrollTop = 0;
}
