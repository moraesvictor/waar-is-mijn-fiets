import { dataPaths, parsePeriod, RATE_MIN_RESIDENTS, type NeighbourhoodsResponse, type SummaryResponse } from "@fiets/core";
import { lazy, Suspense, useCallback, useEffect, useId, useMemo, useRef, useState, type PointerEvent } from "react";
import type { Topology } from "topojson-specification";
import { useResource } from "../api.ts";
import { useDocumentTitle } from "../documentTitle.ts";
import { useI18n, type I18n } from "../i18n/context.ts";
import { toFeatures } from "../map/geometry.ts";
import { neighbourhoodAt } from "../map/locate.ts";
import { Legend } from "../map/Legend.tsx";
import { MapBoundary } from "../map/MapBoundary.tsx";
import { buildScale, classRanges, colourFor, NO_RATE, seenColour } from "../map/scale.ts";
import { Callout } from "../components/Callout.tsx";
import { Icon } from "../icons/Icon.tsx";
import { Link } from "../Link.tsx";
import { useMediaQuery } from "../mediaQuery.ts";
import { MAP_SELECTION_PARAM, mapSelectionFromSearch } from "../neighbourhoodRoute.ts";
import { replaceSearchParam, routePath, useSearch } from "../router.ts";
import { AddressSearch } from "../search/AddressSearch.tsx";
import type { Place } from "../search/pdok.ts";
import { shareLink } from "../share.ts";
import { changeLabel, rateLabel } from "./labels.ts";
import { NeighbourhoodPanel } from "./NeighbourhoodPanel.tsx";
import { NeighbourhoodTable } from "./NeighbourhoodTable.tsx";

const loadMap = () => import("../map/NeighbourhoodMap.tsx");
const NeighbourhoodMap = lazy(() => loadMap().then((module) => ({ default: module.NeighbourhoodMap })));

export type View = "count" | "rate";

function periodLabel(i18n: I18n, period: string): string {
  const parsed = parsePeriod(period);
  return parsed ? i18n.monthYear(parsed.year, parsed.month) : period;
}

function CitySummary({ summary, loading }: { summary: SummaryResponse | null; loading: boolean }) {
  const i18n = useI18n();
  const { t, integer } = i18n;
  const heading = useId();
  const city = summary?.city;
  if (!city && !loading) return null;
  return (
    <section className="city-card" aria-labelledby={heading} aria-busy={!city}>
      <h2 id={heading}>{t("cityHeading")}</h2>
      {city ? (
        <>
          <p className="city-figure">
            <strong>{integer(city.last.thefts)}</strong> <span>{t("cityRegistered")}</span>
          </p>
          <p className="city-change">{changeLabel(i18n, { percent: city.changePercent, trend: city.trend })}</p>
          <p className="city-period">
            {t("headlinePeriod", {
              from: periodLabel(i18n, city.last.from),
              to: periodLabel(i18n, city.last.to),
              previousFrom: periodLabel(i18n, city.previous.from),
              previousTo: periodLabel(i18n, city.previous.to),
            })}
          </p>
          <p className="city-hint">{t("mapHint")}</p>
        </>
      ) : (
        <p role="status">{t("loading")}</p>
      )}
    </section>
  );
}

function ViewSwitch({ view, onChange }: { view: View; onChange: (view: View) => void }) {
  const { t } = useI18n();
  const options: [View, string][] = [
    ["count", t("viewCount")],
    ["rate", t("viewRate")],
  ];
  return (
    <fieldset className="chip-group">
      <legend>{t("viewLabel")}</legend>
      <div className="chips">
        {options.map(([value, label]) => (
          <label key={value} className="chip">
            <input type="radio" name="view" value={value} checked={view === value} onChange={() => onChange(value)} />
            {view === value && <Icon name="check" size={18} />}
            <span>{label}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

const lowScreen = () => typeof window.matchMedia === "function" && window.matchMedia("(max-width: 1023px) and (max-height: 740px)").matches;

function useSheet(selected: string | null) {
  const [collapsed, setCollapsed] = useState(lowScreen);
  const [seen, setSeen] = useState(selected);
  const [restore, setRestore] = useState(collapsed);
  if (seen !== selected) {
    setSeen(selected);
    if (selected && seen === null) {
      setRestore(collapsed);
      setCollapsed(true);
    } else if (!selected) setCollapsed(restore);
  }
  const start = useRef<number | null>(null);
  const dragged = useRef(false);
  const handle = {
    onPointerDown: (event: PointerEvent<HTMLButtonElement>) => {
      event.currentTarget.setPointerCapture?.(event.pointerId);
      start.current = event.clientY;
      dragged.current = false;
    },
    onPointerUp: (event: PointerEvent<HTMLButtonElement>) => {
      if (start.current === null) return;
      const distance = event.clientY - start.current;
      start.current = null;
      if (Math.abs(distance) < 24) return;
      dragged.current = true;
      setCollapsed(distance > 0);
    },
    onClick: () => {
      if (dragged.current) {
        dragged.current = false;
        return;
      }
      setCollapsed((value) => !value);
    },
  };
  return { collapsed, handle };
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

function LoadError({ onRetry }: { onRetry: () => void }) {
  const { t } = useI18n();
  return (
    <div className="state state-error" role="alert">
      <p>{t("loadError")}</p>
      <button type="button" className="button-primary" onClick={onRetry}>
        {t("retry")}
      </button>
    </div>
  );
}

type MapTopology = Parameters<typeof toFeatures>[0];

export function MapPage() {
  const i18n = useI18n();
  const { t, integer, decimal, plural } = i18n;
  const [summary, retrySummary] = useResource<SummaryResponse>(dataPaths.summary);
  const [list, retryList] = useResource<NeighbourhoodsResponse>(dataPaths.neighbourhoods);
  const [topology, retryTopology] = useResource<Topology>(dataPaths.map);
  useDocumentTitle(i18n.messages.pages.navMap);
  useEffect(() => {
    loadMap().catch(() => undefined);
  }, []);
  const [view, setView] = useState<View>("count");
  const requested = mapSelectionFromSearch(useSearch());
  const [focusRequest, setFocusRequest] = useState(() => (requested ? 1 : 0));
  const stage = useRef<HTMLDivElement>(null);
  const contentId = useId();
  const wide = useMediaQuery("(min-width: 1024px)", true);
  const [notice, notify] = useNotice();
  const panel = useRef<HTMLElement>(null);

  const failed = [summary, list, topology].some((r) => r.status === "error");
  const retry = () => {
    if (summary.status === "error") retrySummary();
    if (list.status === "error") retryList();
    if (topology.status === "error") retryTopology();
  };

  const neighbourhoods = useMemo(() => (list.status === "ready" ? list.data.neighbourhoods : []), [list]);
  const byCode = useMemo(() => new Map(neighbourhoods.map((n) => [n.code, n])), [neighbourhoods]);
  const collection = useMemo(() => (topology.status === "ready" ? toFeatures(topology.data as MapTopology) : null), [topology]);
  const selected = requested && byCode.has(requested) ? requested : null;
  const sheet = useSheet(selected);
  const setSelected = useCallback((code: string | null) => replaceSearchParam(MAP_SELECTION_PARAM, code), []);

  useEffect(() => {
    if (requested && list.status === "ready" && !byCode.has(requested)) setSelected(null);
  }, [requested, list.status, byCode, setSelected]);

  const choosePlace = useCallback(
    (place: Place) => {
      const code = place.code && byCode.has(place.code) ? place.code : collection ? neighbourhoodAt(collection, place.point) : null;
      const found = code ? byCode.get(code) : undefined;
      if (!found) return null;
      setSelected(found.code);
      setFocusRequest((n) => n + 1);
      if (!wide) requestAnimationFrame(() => panel.current?.querySelector<HTMLElement>("h2")?.focus());
      return found.name;
    },
    [byCode, collection, setSelected, wide],
  );

  const scales = useMemo(
    () => ({
      count: buildScale(
        neighbourhoods.map((n) => n.last),
        1,
      ),
      rate: buildScale(
        neighbourhoods.flatMap((n) => (n.rate === null ? [] : [n.rate])),
        0.1,
      ),
    }),
    [neighbourhoods],
  );
  const scale = scales[view];
  const ranges = useMemo(() => classRanges(scale), [scale]);
  const colours = useMemo(() => ranges.map((_, level) => colourFor(level, ranges.length)), [ranges]);
  const levels = useMemo(
    () =>
      new Map(
        neighbourhoods.map((n) => {
          if (view === "count") return [n.code, scale.levelOf(n.last)];
          return [n.code, n.rate === null ? NO_RATE : scale.levelOf(n.rate)];
        }),
      ),
    [neighbourhoods, scale, view],
  );

  const describe = useCallback(
    (code: string) => {
      const n = byCode.get(code);
      if (!n) return code;
      return view === "count" ? `${n.name}: ${plural("thefts", n.last)}` : `${n.name}: ${rateLabel(i18n, n.rate)}`;
    },
    [byCode, view, plural, i18n],
  );

  const close = useCallback(() => setSelected(null), [setSelected]);
  const closeAndFocusMap = useCallback(() => {
    setSelected(null);
    stage.current?.querySelector<HTMLElement>('[role="application"]')?.focus();
  }, [setSelected]);

  const current = selected ? byCode.get(selected) : undefined;
  const format = view === "count" ? integer : (value: number) => decimal(value);
  const legendColours = useMemo(() => colours.map(seenColour), [colours]);
  const legend = list.status === "ready" && (
    <Legend title={view === "count" ? t("legendCount") : t("legendRate")} ranges={ranges} colours={legendColours} format={format} showNoRate={view === "rate"} />
  );

  const share = async () => {
    const result = await shareLink({ title: t("siteTitle"), url: window.location.href });
    if (result === "copied") notify(t("shareCopied"));
    if (result === "failed") notify(t("shareFailed"));
  };

  const loading = !failed && summary.status === "loading";
  const placeable = list.status === "ready" && collection !== null;
  const pending = !failed && !(placeable && summary.status === "ready");

  return (
    <>
      <div className="map-page" data-sheet={sheet.collapsed ? "collapsed" : "open"} data-loading={pending}>
        <div className="map-column">
          <button type="button" className="sheet-handle" aria-expanded={!sheet.collapsed} aria-controls={contentId} aria-label={sheet.collapsed ? t("sheetExpand") : t("sheetCollapse")} {...sheet.handle}>
            <span aria-hidden="true" />
          </button>
          <h1 tabIndex={-1} className="column-title">
            {t("mapHeading")}
          </h1>
          <div id={contentId} className="column-content">
            {failed && <LoadError onRetry={retry} />}
            {(placeable || !failed) && (
              <div className="column-group" inert={!placeable}>
                <AddressSearch onPlace={choosePlace} />
              </div>
            )}
            {list.status !== "error" && (
              <div className="column-group">
                <ViewSwitch view={view} onChange={setView} />
                {view === "rate" && <p className="column-note">{t("rateNote", { count: integer(RATE_MIN_RESIDENTS) })}</p>}
              </div>
            )}
            <div className="column-group">
              <CitySummary summary={summary.status === "ready" ? summary.data : null} loading={loading} />
              <Callout>
                {t("underReporting")}{" "}
                <Link href={routePath(i18n.locale, "about")}>{t("underReportingLink")}</Link>
              </Callout>
            </div>
            {!wide && legend && <div className="column-group column-legend">{legend}</div>}
            {summary.status === "ready" && <p className="source">{t("source", { date: i18n.date(summary.data.tableModified) })}</p>}
          </div>
        </div>
        <div className="map-stage" ref={stage}>
          {collection && list.status === "ready" && (
            <MapBoundary>
              <Suspense fallback={<p className="map-loading">{t("mapLoading")}</p>}>
                <NeighbourhoodMap collection={collection} levels={levels} colours={colours} selected={selected} focusRequest={focusRequest} onSelect={setSelected} onClose={close} describe={describe} overlay={panel} />
              </Suspense>
            </MapBoundary>
          )}
          {!collection && !failed && <p className="map-loading">{t("mapLoading")}</p>}
          {current && <NeighbourhoodPanel ref={panel} neighbourhood={current} onClose={closeAndFocusMap} />}
          {wide && legend && <div className="map-legend">{legend}</div>}
        </div>
        <div className="column-actions">
          <Link className="action-button" href={routePath(i18n.locale, "ranking")}>
            <Icon name="list" size={20} />
            {t("seeAsTable")}
          </Link>
          <button type="button" className="action-button" onClick={() => void share()}>
            <Icon name="share" size={20} />
            {t("share")}
          </button>
        </div>
        <p role="status" className="toast">
          {notice}
        </p>
      </div>
      {list.status === "ready" && (
        <section className="table-section">
          <NeighbourhoodTable neighbourhoods={neighbourhoods} />
        </section>
      )}
    </>
  );
}
