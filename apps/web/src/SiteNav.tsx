import { useI18n } from "./i18n/context.ts";
import { Link } from "./Link.tsx";
import { usePageText } from "./pages/text.ts";
import { routePath, type Route } from "./router.ts";

const items: [Route, "navMap" | "navRanking" | "navAbout"][] = [
  ["map", "navMap"],
  ["ranking", "navRanking"],
  ["about", "navAbout"],
];

export function SiteNav({ route }: { route: Route | null }) {
  const { locale } = useI18n();
  const text = usePageText();
  return (
    <nav aria-label={text("navLabel")} className="site-nav">
      <ul>
        {items.map(([target, label]) => (
          <li key={target}>
            <Link href={routePath(locale, target)} aria-current={target === route ? "page" : undefined}>
              {text(label)}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

export function SiteFooter() {
  const { locale } = useI18n();
  const text = usePageText();
  return (
    <footer className="site-footer">
      <p>
        {text("footer")} <Link href={routePath(locale, "about")}>{text("footerAbout")}</Link>
      </p>
    </footer>
  );
}
