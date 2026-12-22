import { dataPaths, isAmsterdamNeighbourhoodCode, parsePeriod, RATE_MIN_RESIDENTS, STABLE_CHANGE_PERCENT, type NeighbourhoodsResponse, type SeriesResponse, type SummaryResponse } from "@fiets/core";
import { useEffect, useId, useState, type ReactNode } from "react";
import { useResource } from "../api.ts";
import { useDocumentTitle } from "../documentTitle.ts";
import { TrendChart } from "../chart/TrendChart.tsx";
import { ChangeBadge } from "../components/ChangeBadge.tsx";
import { StolenGuideLink } from "../components/StolenGuideLink.tsx";
import { useI18n, type I18n } from "../i18n/context.ts";
import { formatOrdinal } from "../i18n/format.ts";
import { Icon } from "../icons/Icon.tsx";
import { Link } from "../Link.tsx";
import { mapPath } from "../neighbourhoodRoute.ts";
import { cityRate, rankByCount, shareOfCity, windowDates } from "./detail.ts";
import { shareLink } from "../share.ts";

function rangeLabel(i18n: I18n, from: string, to: string): string {
  const dates = windowDates(from, to);
  return dates ? i18n.t("detailWindow", { from: i18n.date(dates.start), to: i18n.date(dates.end) }) : `${from} ${to}`;
}

function DetailFrame({ heading, code, children }: { heading: string; code?: string; children?: ReactNode }) {
  const { t, locale } = useI18n();
  return (
    <article className="detail">
      <p className="detail-back">
        <Link href={mapPath(locale, code)}>
          <Icon name="arrow-left" size={20} />
          {t("detailBack")}
        </Link>
      </p>
      <h1 tabIndex={-1}>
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

function Fact({ heading, highlight = false, children }: { heading: string; highlight?: boolean; children: ReactNode }) {
  const id = useId();
  return (
    <section className={highlight ? "fact fact-highlight" : "fact"} aria-labelledby={id}>
      <h2 id={id}>{heading}</h2>
      {children}
    </section>
  );
}

function useNotice(): [string, (text: string) => void] {
  const [notice, setNotice] = useState("");
  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(""), 4000);
    return () => clearTimeout(timer);
  }, [notice]);
  return [notice, setNotice];
}

function DetailActions({ name, code }: { name: string; code: string }) {
  const { t, locale } = useI18n();
  const [notice, notify] = useNotice();
  const share = async () => {
    const result = await shareLink({ title: t("detailDocumentTitle", { name }), url: window.location.href });
    if (result === "copied") notify(t("shareCopied"));
    if (result === "failed") notify(t("shareFailed"));
  };
  return (
    <>
      <div className="detail-actions" role="group" aria-label={t("detailActions")}>
        <Link className="action-button" href={mapPath(locale, code)}>
          <Icon name="map" size={20} />
          {t("detailSeeOnMap")}
        </Link>
        <button type="button" className="action-button" onClick={() => void share()}>
          <Icon name="share" size={20} />
          {t("share")}
        </button>
      </div>
      <p role="status" className="toast">
        {notice}
      </p>
      <StolenGuideLink />
    </>
  );
}

function Detail({ code }: { code: string }) {
  const i18n = useI18n();
  const { t, plural, integer, decimal, percent } = i18n;
  const [summary, retrySummary] = useResource<SummaryResponse>(dataPaths.summary);
  const [list, retryList] = useResource<NeighbourhoodsResponse>(dataPaths.neighbourhoods);
  const [series, retrySeries] = useResource<SeriesResponse>(dataPaths.series(code));
  const neighbourhood = list.status === "ready" ? list.data.neighbourhoods.find((n) => n.code === code) : undefined;
  useDocumentTitle(neighbourhood ? t("detailDocumentTitle", { name: neighbourhood.name }) : null);
  const chartHeading = useId();

  if (list.status === "ready" && !neighbourhood) return <NotFound code={code} />;

  const failed = summary.status === "error" || list.status === "error";
  if (failed || summary.status !== "ready" || !neighbourhood || list.status !== "ready") {
    return (
      <DetailFrame heading={t("tableNeighbourhood")} code={code}>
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
          <p className="state state-page-loading" role="status">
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
    <DetailFrame heading={neighbourhood.name} code={neighbourhood.code}>
      <p className="detail-meta">
        {t("detailDistrict", { district: neighbourhood.districtName ?? neighbourhood.district })}
        <span aria-hidden="true"> · </span>
        <span>{neighbourhood.residents === null ? t("residentsUnknown") : plural("residents", neighbourhood.residents)}</span>
      </p>
      <div className="facts">
        <Fact heading={t("detailLastTwelve")} highlight>
          <p className="fact-figure">{plural("thefts", neighbourhood.last)}</p>
          <p className="fact-note">{rangeLabel(i18n, last.from, last.to)}</p>
          <div className="fact-change">
            <ChangeBadge change={neighbourhood.change} short={neighbourhood.change.trend !== "insufficient"} />
            {neighbourhood.change.trend !== "insufficient" && (
              <span className="fact-note">
                {neighbourhood.change.trend === "stable" ? t("detailStableCaption", { threshold: percent(STABLE_CHANGE_PERCENT / 100, 0) }) : t("detailChangeCaption")}
              </span>
            )}
          </div>
          <p className="fact-previous">{t("detailPrevious", { count: plural("thefts", neighbourhood.previous) })}</p>
          <p className="fact-note">{rangeLabel(i18n, previous.from, previous.to)}</p>
        </Fact>
        <Fact heading={t("detailRateHeading")}>
          {neighbourhood.rate === null ? <p className="fact-note">{noRate}</p> : <p className="fact-number">{decimal(neighbourhood.rate)}</p>}
          {neighbourhood.rate !== null && amsterdamRate !== null && <p className="fact-note">{t("detailCityRate", { rate: decimal(amsterdamRate) })}</p>}
        </Fact>
        {share !== null && (
          <Fact heading={t("detailCityHeading")}>
            <p className="fact-number">{percent(share)}</p>
            <p className="fact-note">{t("detailShareOf", { total: integer(city) })}</p>
          </Fact>
        )}
        {rank && (
          <Fact heading={t("detailRankHeading")}>
            <p className="fact-number">{formatOrdinal(i18n.locale, i18n.messages.ordinal, rank.rank)}</p>
            <p className="fact-note">{t("detailRankOf", { total: integer(rank.total) })}</p>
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
      <DetailActions name={neighbourhood.name} code={neighbourhood.code} />
      <p className="source">{t("source", { date: i18n.date(summary.data.tableModified) })}</p>
    </DetailFrame>
  );
}

export function NeighbourhoodPage({ code }: { code: string }) {
  if (!isAmsterdamNeighbourhoodCode(code)) return <NotFound code={code} />;
  return <Detail key={code} code={code} />;
}
