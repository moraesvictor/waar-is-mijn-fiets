import { parsePeriod, RATE_MIN_RESIDENTS, STABLE_CHANGE_PERCENT, TREND_MIN_THEFTS, type NeighbourhoodsResponse, type NeighbourhoodSummary } from "@fiets/core";
import { useDeferredValue, useId, useMemo, useState } from "react";
import { useResource } from "../api.ts";
import { useDocumentTitle } from "../documentTitle.ts";
import { useI18n, type I18n } from "../i18n/context.ts";
import type { PagesMessages } from "../i18n/messages.ts";
import { Link } from "../Link.tsx";
import { neighbourhoodPath } from "../neighbourhoodRoute.ts";
import { routePath } from "../router.ts";
import { changeLabel } from "./labels.ts";
import { usePageText } from "./text.ts";
import { defaultSort, districtLabel, matchesQuery, nextSort, ranksByThefts, sortNeighbourhoods, type SortKey, type SortState } from "./ranking.ts";

function monthLabel(i18n: I18n, period: string): string {
  const parsed = parsePeriod(period);
  return parsed ? i18n.monthYear(parsed.year, parsed.month) : period;
}

const columns: { key: SortKey; label: keyof PagesMessages; numeric: boolean }[] = [
  { key: "name", label: "rankingNeighbourhood", numeric: false },
  { key: "district", label: "rankingDistrict", numeric: false },
  { key: "last", label: "rankingLastColumn", numeric: true },
  { key: "previous", label: "rankingPreviousColumn", numeric: true },
  { key: "change", label: "rankingChange", numeric: false },
  { key: "rate", label: "rankingRate", numeric: true },
  { key: "residents", label: "rankingResidents", numeric: true },
];

function SortHeader({ column, sort, onSort }: { column: (typeof columns)[number]; sort: SortState; onSort: (key: SortKey) => void }) {
  const text = usePageText();
  const active = sort.key === column.key;
  const icon = active ? (sort.direction === "ascending" ? "▲" : "▼") : "↕";
  return (
    <th scope="col" className={column.numeric ? "numeric" : undefined} aria-sort={active ? sort.direction : undefined}>
      <button type="button" className="sort-button" onClick={() => onSort(column.key)}>
        <span>{text(column.label)}</span>
        <span className={active ? "sort-icon sort-icon-active" : "sort-icon"} aria-hidden="true">
          {icon}
        </span>
      </button>
    </th>
  );
}

function RankingTable({ rows, ranks, sort, onSort }: { rows: NeighbourhoodSummary[]; ranks: Map<string, number>; sort: SortState; onSort: (key: SortKey) => void }) {
  const i18n = useI18n();
  const { integer, decimal, locale } = i18n;
  const text = usePageText();
  const captionId = useId();
  const active = columns.find((c) => c.key === sort.key) ?? columns[0];

  function rateCell(n: NeighbourhoodSummary): string {
    if (n.rate !== null) return decimal(n.rate);
    return n.residents === null ? text("rankingNoRateUnknown") : text("rankingNoRateSmall", { count: integer(RATE_MIN_RESIDENTS) });
  }

  const caption = text("rankingCaption", {
    column: active ? text(active.label).toLowerCase() : "",
    direction: sort.direction === "ascending" ? text("rankingAscending") : text("rankingDescending"),
  });

  return (
    <>
      <p className="ranking-caption" aria-hidden="true">
        {caption}
      </p>
      <div className="ranking-scroll" role="region" aria-labelledby={captionId} tabIndex={0}>
        <table className="ranking-table">
          <caption id={captionId} className="visually-hidden">
            {caption}
          </caption>
          <thead>
            <tr>
              <th scope="col" className="numeric ranking-rank">
                {text("rankingRank")}
              </th>
              {columns.map((column) => (
                <SortHeader key={column.key} column={column} sort={sort} onSort={onSort} />
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((n) => (
              <tr key={n.code}>
                <td className="numeric ranking-rank">{integer(ranks.get(n.code) ?? 0)}</td>
                <th scope="row" className="ranking-name">
                  <Link href={neighbourhoodPath(locale, n.code)}>{n.name}</Link>
                </th>
                <td>{districtLabel(n)}</td>
                <td className="numeric">{integer(n.last)}</td>
                <td className="numeric">{integer(n.previous)}</td>
                <td className="ranking-change">{changeLabel(i18n, n.change, true)}</td>
                <td className={n.rate === null ? "numeric ranking-missing" : "numeric"}>{rateCell(n)}</td>
                <td className={n.residents === null ? "numeric ranking-missing" : "numeric"}>{n.residents === null ? text("rankingUnknown") : integer(n.residents)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}

function Ranking({ data }: { data: NeighbourhoodsResponse }) {
  const i18n = useI18n();
  const { integer, percent, locale } = i18n;
  const text = usePageText();
  const searchId = useId();
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<SortState>(defaultSort);
  const deferredQuery = useDeferredValue(query);
  const all = data.neighbourhoods;

  const ranks = useMemo(() => ranksByThefts(all), [all]);
  const sorted = useMemo(() => sortNeighbourhoods(all, sort, locale), [all, sort, locale]);
  const rows = useMemo(() => sorted.filter((n) => matchesQuery(n, deferredQuery)), [sorted, deferredQuery]);
  const trimmed = deferredQuery.trim();

  const status = !trimmed
    ? text("rankingAll", { count: integer(all.length) })
    : rows.length === 0
      ? text("rankingNone", { query: trimmed })
      : text("rankingMatches", { shown: integer(rows.length), total: integer(all.length), query: trimmed });

  return (
    <>
      <ul className="ranking-periods">
        <li>{text("rankingLast", { from: monthLabel(i18n, data.last.from), to: monthLabel(i18n, data.last.to) })}</li>
        <li>{text("rankingPrevious", { from: monthLabel(i18n, data.previous.from), to: monthLabel(i18n, data.previous.to) })}</li>
      </ul>
      <p className="ranking-rules">
        {text("rankingRules", {
          count: integer(TREND_MIN_THEFTS),
          threshold: percent(STABLE_CHANGE_PERCENT / 100, 0),
          residents: integer(RATE_MIN_RESIDENTS),
        })}{" "}
        <Link href={routePath(locale, "about")}>{text("rankingRulesLink")}</Link>
      </p>
      <div className="ranking-search">
        <label htmlFor={searchId}>{text("rankingSearch")}</label>
        <input id={searchId} type="search" value={query} autoComplete="off" spellCheck={false} onChange={(event) => setQuery(event.target.value)} />
      </div>
      <p className="ranking-count" role="status">
        {status}
      </p>
      {rows.length > 0 && <RankingTable rows={rows} ranks={ranks} sort={sort} onSort={(key) => setSort((current) => nextSort(current, key))} />}
    </>
  );
}

export function RankingPage() {
  const { t, integer } = useI18n();
  const text = usePageText();
  const [list, retry] = useResource<NeighbourhoodsResponse>("/api/neighbourhoods");
  useDocumentTitle(text("rankingTitle"));

  return (
    <div className="page ranking-page">
      <h1 tabIndex={-1}>{text("rankingHeading")}</h1>
      {list.status === "ready" && <p className="page-intro">{text("rankingIntro", { count: integer(list.data.neighbourhoods.length) })}</p>}
      {list.status === "loading" && (
        <p className="state" role="status">
          {t("loading")}
        </p>
      )}
      {list.status === "error" && (
        <div className="state state-error" role="alert">
          <p>{t("loadError")}</p>
          <button type="button" className="button-primary" onClick={retry}>
            {t("retry")}
          </button>
        </div>
      )}
      {list.status === "ready" && <Ranking data={list.data} />}
    </div>
  );
}
