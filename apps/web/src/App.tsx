import { useLayoutEffect } from "react";
import { I18nProvider } from "./i18n/I18nProvider.tsx";
import { useI18n } from "./i18n/context.ts";
import { localeFromPath, localizedPath, preferredLocale } from "./i18n/locales.ts";
import { LanguageSwitch } from "./LanguageSwitch.tsx";
import { MapPage } from "./pages/MapPage.tsx";
import { NeighbourhoodPage } from "./pages/NeighbourhoodPage.tsx";
import { neighbourhoodCodeFromPath } from "./neighbourhoodRoute.ts";
import { navigate, usePathname } from "./router.ts";

function Page() {
  const { t } = useI18n();
  const neighbourhoodCode = neighbourhoodCodeFromPath(usePathname());
  return (
    <>
      <header className="site-header">
        <span className="site-name">{t("siteTitle")}</span>
        <LanguageSwitch />
      </header>
      <main>
        {neighbourhoodCode === null ? <MapPage /> : <NeighbourhoodPage code={neighbourhoodCode} />}
      </main>
    </>
  );
}

export function App() {
  const pathname = usePathname();
  const routeLocale = localeFromPath(pathname);
  const locale = routeLocale ?? preferredLocale(navigator.languages);

  useLayoutEffect(() => {
    const canonical = localizedPath(pathname, locale);
    if (!routeLocale || (neighbourhoodCodeFromPath(pathname) !== null && canonical !== pathname)) navigate(canonical, { replace: true });
  }, [routeLocale, pathname, locale]);

  return (
    <I18nProvider locale={locale}>
      <Page />
    </I18nProvider>
  );
}
