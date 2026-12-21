import { parsePeriod, RATE_MIN_RESIDENTS, type NeighbourhoodsResponse, type SummaryResponse } from "@fiets/core";
import { lazy, Suspense, useCallback, useMemo, useRef, useState } from "react";
import type { Topology } from "topojson-specification";
import { useResource } from "../api.ts";
import { useDocumentTitle } from "../documentTitle.ts";
import { useI18n, type I18n } from "../i18n/context.ts";
import { toFeatures } from "../map/geometry.ts";
import { Legend } from "../map/Legend.tsx";
import { buildScale, classRanges, colourFor, NO_RATE } from "../map/scale.ts";
import { rateLabel } from "./labels.ts";
import { NeighbourhoodPanel } from "./NeighbourhoodPanel.tsx";
import { NeighbourhoodTable } from "./NeighbourhoodTable.tsx";

const NeighbourhoodMap = lazy(() => import("../map/NeighbourhoodMap.tsx").then((module) => ({ default: module.NeighbourhoodMap })));

export type View = "count" | "rate";

function periodLabel(i18n: I18n, period: string): string {
  const parsed = parsePeriod(period);
  return parsed ? i18n.monthYear(parsed.year, parsed.month) : period;
}

function Headline({ summary }: { summary: SummaryResponse | null }) {
  const i18n = useI18n();
  const { t, byTrend, integer, percent } = i18n;
  const city = summary?.city;
  return (
    <>
      <h1 tabIndex={-1}>
        {city
          ? byTrend("headline", city.trend, {
              count: integer(city.last.thefts),
              percent: percent(Math.abs(city.changePercent ?? 0) / 100),
            })
          : t("mapHeading")}
      </h1>
      {city && (
        <p className="headline-period">
          {t("headlinePeriod", {
            from: periodLabel(i18n, city.last.from),
            to: periodLabel(i18n, city.last.to),
            previousFrom: periodLabel(i18n, city.previous.from),
            previousTo: periodLabel(i18n, city.previous.to),
          })}
        </p>
      )}
    </>
  );
}

function ViewSwitch({ view, onChange }: { view: View; onChange: (view: View) => void }) {
  const { t } = useI18n();
  const options: [View, string][] = [
    ["count", t("viewCount")],
    ["rate", t("viewRate")],
  ];
  return (
    <fieldset className="view-switch">
      <legend>{t("viewLabel")}</legend>
      <div className="view-switch-options">
        {options.map(([value, label]) => (
          <label key={value}>
            <input type="radio" name="view" value={value} checked={view === value} onChange={() => onChange(value)} />
            <span>{label}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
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
  const [summary, retrySummary] = useResource<SummaryResponse>("/api/summary");
  const [list, retryList] = useResource<NeighbourhoodsResponse>("/api/neighbourhoods");
  const [topology, retryTopology] = useResource<Topology>("/api/map");
  useDocumentTitle(null);
  const [view, setView] = useState<View>("count");
  const [selected, setSelected] = useState<string | null>(null);
  const stage = useRef<HTMLDivElement>(null);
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

  const close = useCallback(() => setSelected(null), []);
  const closeAndFocusMap = useCallback(() => {
    setSelected(null);
    stage.current?.querySelector<HTMLElement>('[role="application"]')?.focus();
  }, []);

  const current = selected ? byCode.get(selected) : undefined;
  const format = view === "count" ? integer : (value: number) => decimal(value);

  return (
    <div className="map-page">
      <section className="intro">
        <Headline summary={summary.status === "ready" ? summary.data : null} />
        {failed && <LoadError onRetry={retry} />}
        {!failed && (summary.status === "loading" || list.status === "loading" || topology.status === "loading") && (
          <p className="state" role="status">
            {t("loading")}
          </p>
        )}
      </section>
      {list.status === "ready" && (
        <div className="switch-area">
          <ViewSwitch view={view} onChange={setView} />
        </div>
      )}
      <div className="map-stage" ref={stage}>
        {collection && list.status === "ready" && (
          <Suspense fallback={<p className="map-loading">{t("mapLoading")}</p>}>
            <NeighbourhoodMap collection={collection} levels={levels} colours={colours} selected={selected} onSelect={setSelected} onClose={close} describe={describe} overlay={panel} />
          </Suspense>
        )}
        {current && <NeighbourhoodPanel ref={panel} neighbourhood={current} onClose={closeAndFocusMap} />}
      </div>
      {list.status === "ready" && (
        <div className="legend-area">
          <Legend title={view === "count" ? t("legendCount") : t("legendRate")} ranges={ranges} colours={colours} format={format} showNoRate={view === "rate"} />
        </div>
      )}
      <div className="about-area">
        {list.status === "ready" && view === "rate" && <p className="note">{t("rateNote", { count: integer(RATE_MIN_RESIDENTS) })}</p>}
        {summary.status === "ready" && <p className="source">{t("source", { date: i18n.date(summary.data.tableModified) })}</p>}
      </div>
      {list.status === "ready" && (
        <section className="table-section">
          <NeighbourhoodTable neighbourhoods={neighbourhoods} />
        </section>
      )}
    </div>
  );
}
