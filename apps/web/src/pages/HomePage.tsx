import { dataPaths, type SummaryResponse } from "@fiets/core";
import { useResource } from "../api.ts";
import { Callout } from "../components/Callout.tsx";
import { useDocumentTitle } from "../documentTitle.ts";
import { useI18n } from "../i18n/context.ts";
import { useSiteText } from "../i18n/siteText.ts";
import { useStolenText } from "../i18n/stolenText.ts";
import { Icon, type IconName } from "../icons/Icon.tsx";
import { Link } from "../Link.tsx";
import { routePath } from "../router.ts";
import { sources } from "./AboutPage.tsx";
import { changeLabel } from "./labels.ts";

function EntryCard({ href, icon, title, text }: { href: string; icon: IconName; title: string; text: string }) {
  return (
    <li>
      <Link href={href} className="entry-card">
        <span className="entry-badge">
          <Icon name={icon} />
        </span>
        <span className="entry-text">
          <strong>{title}</strong>
          <span>{text}</span>
        </span>
        <Icon name="chevron" />
      </Link>
    </li>
  );
}

export function HomePage() {
  const i18n = useI18n();
  const { locale, t, integer } = i18n;
  const text = useSiteText();
  const stolen = useStolenText();
  const [summary] = useResource<SummaryResponse>(dataPaths.summary);
  useDocumentTitle(null);
  const ready = summary.status === "ready" ? summary.data : null;

  return (
    <div className="home">
      <div className="home-hero">
        <div className="home-content">
          <p className="home-eyebrow">
            {text("homeEyebrow")}
            {ready && ` · ${text("homeEyebrowUpdated", { date: i18n.date(ready.tableModified) })}`}
          </p>
          <h1 tabIndex={-1}>{text("homeHeading")}</h1>
          {ready ? (
            <p className="home-lead">
              {text("homeLead", { count: integer(ready.city.last.thefts) })} <strong>{changeLabel(i18n, { percent: ready.city.changePercent, trend: ready.city.trend })}.</strong>
            </p>
          ) : (
            <p className="home-lead">{text("homeIntro")}</p>
          )}
        </div>
      </div>

      <div className="home-content">
        <h2>{text("homeStart")}</h2>
        <ul className="entry-cards">
          <EntryCard href={routePath(locale, "map")} icon="map" title={text("homeMapTitle")} text={text("homeMapText")} />
          <EntryCard href={routePath(locale, "ranking")} icon="chart" title={text("homeRankingTitle")} text={text("homeRankingText")} />
          <EntryCard href={routePath(locale, "about")} icon="info" title={text("homeAboutTitle")} text={text("homeAboutText")} />
          <EntryCard href={routePath(locale, "stolen")} icon="list" title={stolen("heading")} text={stolen("cardText")} />
        </ul>
        <ul className="home-links" aria-label={text("homeMoreLabel")}>
          <li>
            <a href={sources.table}>
              {text("linkTable")} <Icon name="chevron" size={20} />
            </a>
          </li>
          <li>
            <a href={sources.repository}>
              {text("linkCode")} <Icon name="chevron" size={20} />
            </a>
          </li>
        </ul>
        <Callout>{t("underReporting")}</Callout>
      </div>
    </div>
  );
}
