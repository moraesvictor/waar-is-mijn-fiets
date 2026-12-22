import { dataPaths, parsePeriod, RATE_MIN_RESIDENTS, STABLE_CHANGE_PERCENT, TREND_MIN_THEFTS, type SummaryResponse } from "@fiets/core";
import type { ReactNode } from "react";
import { useResource } from "../api.ts";
import { useDocumentTitle } from "../documentTitle.ts";
import { Callout } from "../components/Callout.tsx";
import { DutchQuotes } from "../components/DutchQuotes.tsx";
import { LoadError } from "../components/LoadError.tsx";
import { useI18n, type I18n } from "../i18n/context.ts";
import { useSiteText } from "../i18n/siteText.ts";
import { Icon } from "../icons/Icon.tsx";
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
  api: "https://waar-is-mijn-fiets-bff.onrender.com",
};

function monthLabel(i18n: I18n, period: string): string {
  const parsed = parsePeriod(period);
  return parsed ? i18n.monthYear(parsed.year, parsed.month) : period;
}

type Summary = ReturnType<typeof useResource<SummaryResponse>>;

function Updated({ summary: [summary, retry] }: { summary: Summary }) {
  const i18n = useI18n();
  const text = usePageText();
  if (summary.status === "loading") {
    return (
      <p className="state" role="status">
        {text("aboutUpdatedLoading")}
      </p>
    );
  }
  if (summary.status === "error") {
    return <LoadError message={text("aboutUpdatedError")} onRetry={retry} />;
  }
  const { tableModified, firstPeriod, lastPeriod } = summary.data;
  return <p className="about-updated">{text("aboutUpdated", { date: i18n.date(tableModified), from: monthLabel(i18n, firstPeriod), to: monthLabel(i18n, lastPeriod) })}</p>;
}

function Facts({ summary }: { summary: SummaryResponse | null }) {
  const i18n = useI18n();
  const { integer, percent } = i18n;
  const site = useSiteText();
  const dated: [string, string][] = summary
    ? [
        [site("factUpdated"), i18n.date(summary.tableModified)],
        [site("factPeriod"), site("factPeriodValue", { from: monthLabel(i18n, summary.firstPeriod), to: monthLabel(i18n, summary.lastPeriod) })],
      ]
    : [];
  const facts: [string, string, string?][] = [
    [site("factSource"), site("factSourceValue")],
    [site("factCategory"), site("factCategoryValue"), "nl"],
    [site("factLicence"), site("factLicenceValue")],
    ...dated,
    [site("factRate"), site("factRateValue", { count: integer(RATE_MIN_RESIDENTS) })],
    [site("factChange"), site("factChangeValue", { count: integer(TREND_MIN_THEFTS), threshold: percent(STABLE_CHANGE_PERCENT / 100, 0) })],
  ];
  return (
    <section className="about-section" aria-labelledby="about-facts">
      <h2 id="about-facts">{site("aboutFactsHeading")}</h2>
      <dl className="about-facts">
        {facts.map(([term, value, language]) => (
          <div key={term}>
            <dt>{term}</dt>
            <dd lang={language}>{value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

function Section({ id, heading, children }: { id: string; heading: string; children: ReactNode }) {
  return (
    <section className="about-section" aria-labelledby={`about-${id}`}>
      <h2 id={`about-${id}`}>{heading}</h2>
      {children}
    </section>
  );
}

export function AboutPage() {
  const { integer, percent } = useI18n();
  const text = usePageText();
  const site = useSiteText();
  const summary = useResource<SummaryResponse>(dataPaths.summary);
  useDocumentTitle(text("aboutTitle"));
  const links: [string, string][] = [
    [sources.table, text("aboutSourceTable")],
    [sources.feed, text("aboutSourceFeed")],
    [sources.licence, text("aboutLicenceLink")],
    [sources.definitions, text("aboutCategoryLink")],
    [sources.veiligheidsmonitor, text("aboutReportedLink")],
    [sources.pdok, text("aboutMapPdok")],
    [sources.openFreeMap, text("aboutMapOpenFreeMap")],
    [sources.osm, text("aboutMapOsm")],
    [sources.repository, text("aboutCodeLink")],
    [sources.api, text("aboutApiLink")],
  ];

  return (
    <article className="page about-page">
      <header className="about-header">
        <h1 tabIndex={-1}>{text("aboutTitle")}</h1>
        <p className="page-intro">{text("aboutIntro")}</p>
        <Updated summary={summary} />
      </header>

      <Facts summary={summary[0].status === "ready" ? summary[0].data : null} />

      <Section id="source" heading={text("aboutSourceHeading")}>
        <p><DutchQuotes>{text("aboutSource")}</DutchQuotes></p>
      </Section>

      <Section id="licence" heading={text("aboutLicenceHeading")}>
        <p>{text("aboutLicence")}</p>
      </Section>

      <Section id="category" heading={text("aboutCategoryHeading")}>
        <p><DutchQuotes>{text("aboutCategory")}</DutchQuotes></p>
      </Section>

      <Section id="level" heading={text("aboutLevelHeading")}>
        <p>{text("aboutLevel")}</p>
      </Section>

      <Section id="reported" heading={text("aboutReportedHeading")}>
        <p>{text("aboutReported")}</p>
      </Section>

      <Section id="boundaries" heading={text("aboutBoundariesHeading")}>
        <p>{text("aboutBoundaries")}</p>
      </Section>

      <Section id="breaks" heading={text("aboutBreaksHeading")}>
        <Callout>
          <strong>{site("aboutRegistrationTitle")}</strong> {text("aboutRegistration")}
        </Callout>
        <Callout>
          <strong>{site("aboutCovidTitle")}</strong> {text("aboutCovid")}
        </Callout>
      </Section>

      <Section id="rules" heading={text("aboutRulesHeading")}>
        <p>{text("aboutRate", { count: integer(RATE_MIN_RESIDENTS) })}</p>
        <p>{text("aboutChange", { count: integer(TREND_MIN_THEFTS), threshold: percent(STABLE_CHANGE_PERCENT / 100, 0) })}</p>
      </Section>

      <Section id="map" heading={text("aboutMapHeading")}>
        <p>{text("aboutMap")}</p>
      </Section>

      <Section id="code" heading={text("aboutCodeHeading")}>
        <p>{text("aboutCode")}</p>
      </Section>

      <Section id="sources" heading={site("aboutSourcesHeading")}>
        <ul className="about-links">
          {links.map(([href, label]) => (
            <li key={href}>
              <a href={href}>
                <span>{label}</span>
                <Icon name="chevron" size={20} />
              </a>
            </li>
          ))}
        </ul>
      </Section>
    </article>
  );
}
