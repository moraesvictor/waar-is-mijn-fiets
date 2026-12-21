import { useLayoutEffect } from "react";
import { I18nProvider } from "./i18n/I18nProvider.tsx";
import { useI18n } from "./i18n/context.ts";
import { localeFromPath, localizedPath, preferredLocale } from "./i18n/locales.ts";
import { LanguageSwitch } from "./LanguageSwitch.tsx";
import { navigate, usePathname } from "./router.ts";

function Page() {
  const { t } = useI18n();
  return (
    <>
      <header className="site-header">
        <span className="site-name">{t("siteTitle")}</span>
        <LanguageSwitch />
      </header>
      <main>
        <h1>{t("siteTitle")}</h1>
        <p>{t("siteDescription")}</p>
        <p className="muted">{t("workInProgress")}</p>
      </main>
    </>
  );
}

export function App() {
  const pathname = usePathname();
  const routeLocale = localeFromPath(pathname);
  const locale = routeLocale ?? preferredLocale(navigator.languages);

  useLayoutEffect(() => {
    if (!routeLocale) navigate(localizedPath(pathname, locale), { replace: true });
  }, [routeLocale, pathname, locale]);

  return (
    <I18nProvider locale={locale}>
      <Page />
    </I18nProvider>
  );
}
