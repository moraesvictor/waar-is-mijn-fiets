import { isAmsterdamNeighbourhoodCode, parsePeriod, RATE_MIN_RESIDENTS, type NeighbourhoodsResponse, type SeriesResponse, type SummaryResponse } from "@fiets/core";
import { useEffect, useId, useRef, type ReactNode } from "react";
import { useResource } from "../api.ts";
import { TrendChart } from "../chart/TrendChart.tsx";
import { useI18n, type I18n } from "../i18n/context.ts";
import { formatOrdinal } from "../i18n/format.ts";
import { followedLink, RouteLink } from "../RouteLink.tsx";
import { cityRate, rankByCount, shareOfCity, windowDates } from "./detail.ts";
import { changeLabel } from "./labels.ts";

function useDocumentTitle(title: string) {
  const { t } = useI18n();
  const siteTitle = t("siteTitle");
  useEffect(() => {
    document.title = title;
    return () => {
      document.title = siteTitle;
    };
  }, [title, siteTitle]);
}

function rangeLabel(i18n: I18n, from: string, to: string): string {
  const dates = windowDates(from, to);
  return dates ? i18n.t("detailWindow", { from: i18n.date(dates.start), to: i18n.date(dates.end) }) : `${from} ${to}`;
}

function DetailFrame({ heading, children }: { heading: string; children?: ReactNode }) {
  const { t, locale } = useI18n();
  const title = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    if (followedLink()) title.current?.focus();
  }, []);
  return (
    <article className="detail">
      <p className="detail-back">
        <RouteLink href={`/${locale}`}>
          <span aria-hidden="true">← </span>
          {t("detailBack")}
        </RouteLink>
      </p>
      <h1 ref={title} tabIndex={-1}>
        {heading}
      </h1>
      {children}
    </article>
  );
}

function NotFound({ code }: { code: string }) {
  const { t } = useI18n();
  useDocumentTitle(t("detailNotFoundDocumentTitle"));
  return (
    <DetailFrame heading={t("detailNotFoundHeading")}>
      <p>{t("detailNotFound", { code })}</p>
    </DetailFrame>
  );
}

function Fact({ heading, children }: { heading: string; children: ReactNode }) {
  const id = useId();
  return (
    <section className="fact" aria-labelledby={id}>
      <h2 id={id}>{heading}</h2>
      {children}
    </section>
  );
}

function Detail({ code }: { code: string }) {
  const i18n = useI18n();
  const { t, plural, integer, decimal, percent } = i18n;
  const [summary, retrySummary] = useResource<SummaryResponse>("/api/summary");
  const [list, retryList] = useResource<NeighbourhoodsResponse>("/api/neighbourhoods");
  const [series, retrySeries] = useResource<SeriesResponse>(`/api/neighbourhoods/${code}/series`);
  const neighbourhood = list.status === "ready" ? list.data.neighbourhoods.find((n) => n.code === code) : undefined;
  useDocumentTitle(neighbourhood ? t("detailDocumentTitle", { name: neighbourhood.name }) : t("siteTitle"));
  const chartHeading = useId();

  if (list.status === "ready" && !neighbourhood) return <NotFound code={code} />;

  const failed = summary.status === "error" || list.status === "error";
  if (failed || summary.status !== "ready" || !neighbourhood || list.status !== "ready") {
    return (
      <DetailFrame heading={t("tableNeighbourhood")}>
        {failed ? (
          <div className="state state-error" role="alert">
            <p>{t("loadError")}</p>
            <button
              type="button"
              className="button-primary"
              onClick={() => {
                if (summary.status === "error") retrySummary();
                if (list.status === "error") retryList();
              }}
            >
              {t("retry")}
            </button>
          </div>
        ) : (
          <p className="state" role="status">
            {t("detailLoading")}
          </p>
        )}
      </DetailFrame>
    );
  }

  const { last, previous, neighbourhoods } = list.data;
  const city = summary.data.city.last.thefts;
  const rank = rankByCount(neighbourhoods, code);
  const share = shareOfCity(neighbourhood.last, city);
  const amsterdamRate = cityRate(city, neighbourhoods);
  const noRate = neighbourhood.residents === null ? t("detailNoRateUnknown") : t("panelNoRate", { count: integer(RATE_MIN_RESIDENTS) });
  const firstPeriod = parsePeriod(summary.data.firstPeriod);

  return (
    <DetailFrame heading={neighbourhood.name}>
      <p className="detail-meta">
        {t("detailDistrict", { code: neighbourhood.district })}
        <span aria-hidden="true"> · </span>
        <span>{neighbourhood.residents === null ? t("residentsUnknown") : plural("residents", neighbourhood.residents)}</span>
      </p>
      <div className="facts">
        <Fact heading={t("detailLastTwelve")}>
          <p className="fact-number">{plural("thefts", neighbourhood.last)}</p>
          <p className="fact-note">{rangeLabel(i18n, last.from, last.to)}</p>
          <p>{t("detailPrevious", { count: plural("thefts", neighbourhood.previous) })}</p>
          <p className="fact-note">{rangeLabel(i18n, previous.from, previous.to)}</p>
        </Fact>
        <Fact heading={t("detailChangeHeading")}>
          <p className={neighbourhood.change.trend === "insufficient" ? "fact-note" : "fact-strong"}>{changeLabel(i18n, neighbourhood.change)}</p>
        </Fact>
        <Fact heading={t("detailRateHeading")}>
          {neighbourhood.rate === null ? <p className="fact-note">{noRate}</p> : <p className="fact-number">{decimal(neighbourhood.rate)}</p>}
          {neighbourhood.rate !== null && amsterdamRate !== null && <p className="fact-note">{t("detailCityRate", { rate: decimal(amsterdamRate) })}</p>}
        </Fact>
        <Fact heading={t("detailCityHeading")}>
          {share !== null && <p className="fact-strong">{t("detailShare", { percent: percent(share), total: integer(city) })}</p>}
        </Fact>
        {rank && (
          <Fact heading={t("detailRankHeading")}>
            <p className="fact-number">{t("detailRank", { rank: formatOrdinal(i18n.locale, i18n.messages.ordinal, rank.rank), total: integer(rank.total) })}</p>
            {rank.tied > 0 && <p className="fact-note">{plural("detailRankTied", rank.tied)}</p>}
          </Fact>
        )}
      </div>
      <section className="detail-trend" aria-labelledby={chartHeading}>
        <h2 id={chartHeading}>{t("chartHeading", { month: firstPeriod ? i18n.monthYear(firstPeriod.year, firstPeriod.month) : summary.data.firstPeriod })}</h2>
        {series.status === "loading" && (
          <p className="state" role="status">
            {t("chartLoading")}
          </p>
        )}
        {series.status === "error" && (
          <div className="state state-error" role="alert">
            <p>{t("loadError")}</p>
            <button type="button" className="button-primary" onClick={retrySeries}>
              {t("retry")}
            </button>
          </div>
        )}
        {series.status === "ready" && <TrendChart name={neighbourhood.name} months={series.data.months} lastFrom={last.from} />}
      </section>
      <p className="source">{t("source", { date: i18n.date(summary.data.tableModified) })}</p>
    </DetailFrame>
  );
}

export function NeighbourhoodPage({ code }: { code: string }) {
  if (!isAmsterdamNeighbourhoodCode(code)) return <NotFound code={code} />;
  return <Detail key={code} code={code} />;
}
