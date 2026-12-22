import { dataPaths, parsePeriod, RATE_MIN_RESIDENTS, STABLE_CHANGE_PERCENT, TREND_MIN_THEFTS, type NeighbourhoodsResponse, type NeighbourhoodSummary } from "@fiets/core";
import { Fragment, useDeferredValue, useId, useMemo, useRef, useState } from "react";
import { useResource } from "../api.ts";
import { Callout } from "../components/Callout.tsx";
import { ChangeBadge } from "../components/ChangeBadge.tsx";
import { useDocumentTitle } from "../documentTitle.ts";
import { useI18n, type I18n } from "../i18n/context.ts";
import type { PagesMessages } from "../i18n/messages.ts";
import { Icon } from "../icons/Icon.tsx";
import { Link } from "../Link.tsx";
import { neighbourhoodPath } from "../neighbourhoodRoute.ts";
import { routePath } from "../router.ts";
import { usePageText } from "./text.ts";
import { defaultSort, districtLabel, matchesQuery, nextSort, ranksByThefts, sortNeighbourhoods, sortPresets, type SortKey, type SortState } from "./ranking.ts";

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
  const icon = active ? (sort.direction === "ascending" ? "arrow-up" : "arrow-down") : "sort";
  return (
    <th scope="col" className={column.numeric ? "numeric" : undefined} aria-sort={active ? sort.direction : undefined}>
      <button type="button" className="sort-button" onClick={() => onSort(column.key)}>
        <span>{text(column.label)}</span>
        <span className={active ? "sort-icon sort-icon-active" : "sort-icon"}>
          <Icon name={icon} size={16} />
        </span>
      </button>
    </th>
  );
}

function RankingTable({ rows, ranks, most, sort, onSort }: { rows: NeighbourhoodSummary[]; ranks: Map<string, number>; most: number; sort: SortState; onSort: (key: SortKey) => void }) {
  const { integer, decimal, locale } = useI18n();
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
                  <Link href={neighbourhoodPath(locale, n.code)} lang="nl">
                    {n.name}
                  </Link>
                </th>
                <td>
                  {districtLabel(n)
                    .split("/")
                    .map((part, index) => (
                      <Fragment key={index}>
                        {index > 0 && (
                          <>
                            /<wbr />
                          </>
                        )}
                        {part}
                      </Fragment>
                    ))}
                </td>
                <td className="numeric ranking-last">
                  <span className="ranking-bar" aria-hidden="true">
                    <span style={{ width: `${(n.last / most) * 100}%` }} />
                  </span>
                  {integer(n.last)}
                </td>
                <td className="numeric">{integer(n.previous)}</td>
                <td className="ranking-change">
                  <ChangeBadge change={n.change} />
                </td>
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

function SortPresets({ sort, onChange }: { sort: SortState; onChange: (sort: SortState) => void }) {
  const text = usePageText();
  const name = useId();
  return (
    <fieldset className="chip-group">
      <legend>{text("rankingPresets")}</legend>
      <div className="chips">
        {sortPresets.map((preset) => {
          const checked = preset.sort.key === sort.key && preset.sort.direction === sort.direction;
          return (
            <label key={preset.label} className="chip">
              <input type="radio" name={name} checked={checked} onChange={() => onChange(preset.sort)} />
              {checked && <Icon name="check" size={18} />}
              <span>{text(preset.label)}</span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}

function SearchField({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  const text = usePageText();
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  return (
    <div className="search-field">
      <label htmlFor={id}>{text("rankingSearch")}</label>
      <div className="search-box">
        <Icon name="search" size={20} />
        <input
          ref={input}
          id={id}
          type="search"
          value={value}
          placeholder={text("rankingSearchPlaceholder")}
          autoComplete="off"
          spellCheck={false}
          enterKeyHint="search"
          onChange={(event) => onChange(event.target.value)}
        />
        {value && (
          <button
            type="button"
            className="search-clear"
            aria-label={text("rankingSearchClear")}
            onClick={() => {
              onChange("");
              input.current?.focus();
            }}
          >
            <Icon name="close" size={20} />
          </button>
        )}
      </div>
    </div>
  );
}

function Ranking({ data }: { data: NeighbourhoodsResponse }) {
  const i18n = useI18n();
  const { integer, percent, locale } = i18n;
  const text = usePageText();
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<SortState>(defaultSort);
  const deferredQuery = useDeferredValue(query);
  const all = data.neighbourhoods;

  const ranks = useMemo(() => ranksByThefts(all), [all]);
  const most = useMemo(() => all.reduce((best, n) => Math.max(best, n.last), 1), [all]);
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
      <Callout>
        {text("rankingRules", {
          count: integer(TREND_MIN_THEFTS),
          threshold: percent(STABLE_CHANGE_PERCENT / 100, 0),
          residents: integer(RATE_MIN_RESIDENTS),
        })}{" "}
        <Link href={routePath(locale, "about")}>{text("rankingRulesLink")}</Link>
      </Callout>
      <div className="ranking-controls">
        <SearchField value={query} onChange={setQuery} />
        <SortPresets sort={sort} onChange={setSort} />
      </div>
      <p className="ranking-count" role="status">
        {status}
      </p>
      {rows.length > 0 && <RankingTable rows={rows} ranks={ranks} most={most} sort={sort} onSort={(key) => setSort((current) => nextSort(current, key))} />}
    </>
  );
}

export function RankingPage() {
  const { t, integer, locale } = useI18n();
  const text = usePageText();
  const [list, retry] = useResource<NeighbourhoodsResponse>(dataPaths.neighbourhoods);
  useDocumentTitle(text("rankingTitle"));

  return (
    <div className="page ranking-page">
      <div className="page-header">
        <div className="page-heading">
          <h1 tabIndex={-1}>{text("rankingHeading")}</h1>
          {list.status === "ready" && <p className="page-intro">{text("rankingIntro", { count: integer(list.data.neighbourhoods.length) })}</p>}
        </div>
        <Link className="action-button" href={routePath(locale, "map")}>
          <Icon name="map" size={20} />
          {text("rankingSeeOnMap")}
        </Link>
      </div>
      {list.status === "loading" && (
        <p className="state state-page-loading" role="status">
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
