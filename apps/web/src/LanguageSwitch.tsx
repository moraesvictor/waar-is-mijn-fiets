import type { MouseEvent } from "react";
import { useI18n } from "./i18n/context.ts";
import { locales, localizedPath, type Locale } from "./i18n/locales.ts";
import { navigate, usePathname, useSearch } from "./router.ts";

function isPlainClick(event: MouseEvent): boolean {
  return event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey;
}

export function LanguageSwitch() {
  const { locale, t, messages } = useI18n();
  const pathname = usePathname();
  const search = useSearch();

  function select(event: MouseEvent<HTMLAnchorElement>, target: Locale) {
    if (!isPlainClick(event)) return;
    event.preventDefault();
    if (target !== locale) navigate(localizedPath(pathname, target));
  }

  return (
    <nav aria-label={t("languageSwitchLabel")} className="language-switch">
      <ul>
        {locales.map((target) => (
          <li key={target}>
            <a
              href={`${localizedPath(pathname, target)}${search}`}
              hrefLang={target}
              lang={target}
              aria-label={`${target.toUpperCase()}, ${messages.languageName[target]}`}
              aria-current={target === locale ? "page" : undefined}
              onClick={(event) => select(event, target)}
            >
              {target.toUpperCase()}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
