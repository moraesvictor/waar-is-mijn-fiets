import { useEffect, useLayoutEffect, useRef } from "react";
import { I18nProvider } from "./i18n/I18nProvider.tsx";
import { localeFromPath, localizedPath, preferredLocale } from "./i18n/locales.ts";
import { LanguageSwitch } from "./LanguageSwitch.tsx";
import { neighbourhoodCodeFromPath } from "./neighbourhoodRoute.ts";
import { AboutPage } from "./pages/AboutPage.tsx";
import { HomePage } from "./pages/HomePage.tsx";
import { MapPage } from "./pages/MapPage.tsx";
import { NeighbourhoodPage } from "./pages/NeighbourhoodPage.tsx";
import { RankingPage } from "./pages/RankingPage.tsx";
import { StolenPage } from "./pages/StolenPage.tsx";
import { navigate, routeFromPath, usePathname } from "./router.ts";
import { LoadingBar } from "./LoadingBar.tsx";
import { SiteFooter, SiteName, SiteNav } from "./SiteNav.tsx";

function useRouteFocus(page: string) {
  const main = useRef<HTMLElement>(null);
  const previous = useRef(page);

  useEffect(() => {
    if (previous.current === page) return;
    previous.current = page;
    const target = main.current?.querySelector<HTMLElement>("h1") ?? main.current;
    target?.focus({ preventScroll: true });
  }, [page]);

  return main;
}

function Page() {
  const pathname = usePathname();
  const neighbourhoodCode = neighbourhoodCodeFromPath(pathname);
  const route = neighbourhoodCode === null ? routeFromPath(pathname) : null;
  const main = useRouteFocus(neighbourhoodCode === null ? `route:${route ?? "home"}` : `neighbourhood:${neighbourhoodCode}`);
  return (
    <>
      <header className="site-header">
        <SiteName route={route} />
        <SiteNav route={route} />
        <LanguageSwitch />
      </header>
      <LoadingBar />
      <main id="main" tabIndex={-1} ref={main}>
        {neighbourhoodCode !== null ? (
          <NeighbourhoodPage code={neighbourhoodCode} />
        ) : route === "ranking" ? (
          <RankingPage />
        ) : route === "about" ? (
          <AboutPage />
        ) : route === "stolen" ? (
          <StolenPage />
        ) : route === "map" ? (
          <MapPage />
        ) : (
          <HomePage />
        )}
      </main>
      <SiteFooter />
    </>
  );
}

export function App() {
  const pathname = usePathname();
  const routeLocale = localeFromPath(pathname);
  const locale = routeLocale ?? preferredLocale(navigator.languages);

  useLayoutEffect(() => {
    const canonical = localizedPath(pathname, locale);
    if (!routeLocale || canonical !== pathname) navigate(canonical, { replace: true });
  }, [routeLocale, pathname, locale]);

  return (
    <I18nProvider locale={locale}>
      <Page />
    </I18nProvider>
  );
}
