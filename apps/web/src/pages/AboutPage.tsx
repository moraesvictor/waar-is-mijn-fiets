import { parsePeriod, RATE_MIN_RESIDENTS, STABLE_CHANGE_PERCENT, TREND_MIN_THEFTS, type SummaryResponse } from "@fiets/core";
import { useResource } from "../api.ts";
import { useDocumentTitle } from "../documentTitle.ts";
import { useI18n, type I18n } from "../i18n/context.ts";
import { usePageText } from "./text.ts";

export const sources = {
  table: "https://data.politie.nl/#/Politie/nl/dataset/47022NED/table",
  feed: "https://dataderden.cbs.nl/ODataFeed/odata/47022NED",
  licence: "https://creativecommons.org/licenses/by/4.0/",
  definitions: "https://www.politie.nl/algemeen/dataportaal/dataportaal-definities.html",
  veiligheidsmonitor: "https://www.cbs.nl/nl-nl/reeksen/veiligheidsmonitor",
  pdok: "https://www.pdok.nl/introductie/-/article/cbs-wijken-en-buurten",
  openFreeMap: "https://openfreemap.org/",
  osm: "https://www.openstreetmap.org/copyright",
  repository: "https://github.com/moraesvictor/waar-is-mijn-fiets",
};

function monthLabel(i18n: I18n, period: string): string {
  const parsed = parsePeriod(period);
  return parsed ? i18n.monthYear(parsed.year, parsed.month) : period;
}

function Updated() {
  const i18n = useI18n();
  const { t } = i18n;
  const text = usePageText();
  const [summary, retry] = useResource<SummaryResponse>("/api/summary");
  if (summary.status === "loading") {
    return (
      <p className="state" role="status">
        {text("aboutUpdatedLoading")}
      </p>
    );
  }
  if (summary.status === "error") {
    return (
      <div className="state state-error" role="alert">
        <p>{text("aboutUpdatedError")}</p>
        <button type="button" className="button-primary" onClick={retry}>
          {t("retry")}
        </button>
      </div>
    );
  }
  const { tableModified, firstPeriod, lastPeriod } = summary.data;
  return <p className="about-updated">{text("aboutUpdated", { date: i18n.date(tableModified), from: monthLabel(i18n, firstPeriod), to: monthLabel(i18n, lastPeriod) })}</p>;
}

function ExternalLinks({ links }: { links: [string, string][] }) {
  return (
    <ul className="about-links">
      {links.map(([href, label]) => (
        <li key={href}>
          <a href={href}>{label}</a>
        </li>
      ))}
    </ul>
  );
}

export function AboutPage() {
  const { integer, percent } = useI18n();
  const text = usePageText();
  useDocumentTitle(text("aboutTitle"));

  return (
    <article className="page about-page">
      <h1 tabIndex={-1}>{text("aboutTitle")}</h1>
      <p className="page-intro">{text("aboutIntro")}</p>
      <Updated />

      <h2>{text("aboutSourceHeading")}</h2>
      <p>{text("aboutSource")}</p>
      <ExternalLinks
        links={[
          [sources.table, text("aboutSourceTable")],
          [sources.feed, text("aboutSourceFeed")],
        ]}
      />

      <h2>{text("aboutLicenceHeading")}</h2>
      <p>{text("aboutLicence")}</p>
      <ExternalLinks links={[[sources.licence, text("aboutLicenceLink")]]} />

      <h2>{text("aboutCategoryHeading")}</h2>
      <p>{text("aboutCategory")}</p>
      <ExternalLinks links={[[sources.definitions, text("aboutCategoryLink")]]} />

      <h2>{text("aboutLevelHeading")}</h2>
      <p>{text("aboutLevel")}</p>

      <h2>{text("aboutReportedHeading")}</h2>
      <p>{text("aboutReported")}</p>
      <ExternalLinks links={[[sources.veiligheidsmonitor, text("aboutReportedLink")]]} />

      <h2>{text("aboutBoundariesHeading")}</h2>
      <p>{text("aboutBoundaries")}</p>

      <h2>{text("aboutBreaksHeading")}</h2>
      <p>{text("aboutRegistration")}</p>
      <p>{text("aboutCovid")}</p>

      <h2>{text("aboutRulesHeading")}</h2>
      <p>{text("aboutRate", { count: integer(RATE_MIN_RESIDENTS) })}</p>
      <p>{text("aboutChange", { count: integer(TREND_MIN_THEFTS), threshold: percent(STABLE_CHANGE_PERCENT / 100, 0) })}</p>

      <h2>{text("aboutMapHeading")}</h2>
      <p>{text("aboutMap")}</p>
      <ExternalLinks
        links={[
          [sources.pdok, text("aboutMapPdok")],
          [sources.openFreeMap, text("aboutMapOpenFreeMap")],
          [sources.osm, text("aboutMapOsm")],
        ]}
      />

      <h2>{text("aboutCodeHeading")}</h2>
      <p>{text("aboutCode")}</p>
      <ExternalLinks links={[[sources.repository, text("aboutCodeLink")]]} />
    </article>
  );
}
