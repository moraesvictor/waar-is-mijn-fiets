import { useI18n } from "./i18n/context.ts";
import { useSiteText } from "./i18n/siteText.ts";
import { useStolenText } from "./i18n/stolenText.ts";
import { LogoMark } from "./brand/LogoMark.tsx";
import { Link } from "./Link.tsx";
import { sources } from "./pages/AboutPage.tsx";
import { usePageText } from "./pages/text.ts";
import { routePath, type Route } from "./router.ts";

const items: [Route, "navMap" | "navRanking" | "navAbout"][] = [
  ["map", "navMap"],
  ["ranking", "navRanking"],
  ["about", "navAbout"],
];

function Wordmark() {
  return (
    <span className="wordmark">
      Waar Is Mijn <strong>Fiets</strong>
      <span className="wordmark-mark">?</span>
    </span>
  );
}

export function SiteName({ route }: { route: Route | null }) {
  const { locale } = useI18n();
  const site = useSiteText();
  return (
    <Link href={routePath(locale, "home")} className="site-name" aria-label={site("homeLinkLabel")} aria-current={route === "home" ? "page" : undefined}>
      <LogoMark variant="dark" className="site-logo" />
      <Wordmark />
    </Link>
  );
}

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
  const site = useSiteText();
  const stolen = useStolenText();
  return (
    <footer className="site-footer">
      <div className="footer-inner">
        <div className="footer-brand">
          <p className="footer-name">
            <LogoMark variant="dark" className="site-logo" />
            <Wordmark />
          </p>
          <p>{site("footerTagline")}</p>
        </div>
        <div className="footer-group">
          <h2>{site("footerDataHeading")}</h2>
          <p>{text("footer")}</p>
          <ul>
            <li>
              <a href={sources.table}>{site("linkTable")}</a>
            </li>
            <li>
              <a href={sources.licence}>{text("aboutLicenceLink")}</a>
            </li>
          </ul>
        </div>
        <div className="footer-group">
          <h2>{site("footerSiteHeading")}</h2>
          <ul>
            <li>
              <Link href={routePath(locale, "stolen")}>{stolen("footerLink")}</Link>
            </li>
            <li>
              <Link href={routePath(locale, "about")}>{text("footerAbout")}</Link>
            </li>
            <li>
              <a href={sources.repository}>{site("linkCode")}</a>
            </li>
          </ul>
        </div>
      </div>
    </footer>
  );
}
