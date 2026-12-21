import { parsePeriod, type MonthlyCount } from "@fiets/core";
import { useId, useMemo, useRef, useState } from "react";
import { useI18n, type I18n } from "../i18n/context.ts";
import { formatShortMonth } from "../i18n/format.ts";
import { Icon } from "../icons/Icon.tsx";
import { labelEvery, niceTicks, trendFacts, yearlyRows } from "./trend.ts";
import { useWidth } from "./useWidth.ts";

export const LINE_COLOUR = "#e06000";
export const REGISTRATION_CHANGE = "2018MM07";
export const COVID_FROM = "2020MM01";
export const COVID_TO = "2022MM01";

const MARGIN = { top: 30, right: 12, bottom: 28, left: 40 };

interface Props {
  name: string;
  months: readonly MonthlyCount[];
  lastFrom: string;
}

function monthLabel(i18n: I18n, period: string): string {
  const parsed = parsePeriod(period);
  return parsed ? i18n.monthYear(parsed.year, parsed.month) : period;
}

function Marker({ x, label }: { x: number; label: string }) {
  return (
    <g className="trend-marker" transform={`translate(${x} 13)`}>
      <circle r="10" />
      <text dy="0.35em" textAnchor="middle">
        {label}
      </text>
    </g>
  );
}

export function TrendChart({ name, months, lastFrom }: Props) {
  const i18n = useI18n();
  const { t, integer, plural, locale } = i18n;
  const wrapper = useRef<HTMLDivElement>(null);
  const width = useWidth(wrapper, 640);
  const [showTable, setShowTable] = useState(false);
  const id = useId();
  const pattern = `${id}-covid`;

  const rows = useMemo(() => yearlyRows(months), [months]);
  const facts = useMemo(() => trendFacts(months), [months]);
  const first = months[0]?.period ?? "";
  const last = months.at(-1)?.period ?? "";

  const height = width < 600 ? 220 : 280;
  const plotWidth = Math.max(0, width - MARGIN.left - MARGIN.right);
  const plotHeight = height - MARGIN.top - MARGIN.bottom;
  const max = months.reduce((best, month) => Math.max(best, month.thefts), 0);
  const ticks = niceTicks(max);
  const top = ticks.at(-1) ?? 1;
  const step = months.length > 0 ? plotWidth / months.length : 0;
  const indexOf = (period: string) => months.findIndex((month) => month.period === period);
  const edge = (index: number) => MARGIN.left + index * step;
  const x = (index: number) => MARGIN.left + (index + 0.5) * step;
  const y = (value: number) => MARGIN.top + plotHeight - (value / top) * plotHeight;
  const path = months.map((month, index) => `${index === 0 ? "M" : "L"}${x(index).toFixed(1)},${y(month.thefts).toFixed(1)}`).join("");
  const every = labelEvery(rows.length, plotWidth);
  const lastIndex = indexOf(lastFrom);
  const registration = indexOf(REGISTRATION_CHANGE);
  const covidStart = indexOf(COVID_FROM);
  const covidEnd = indexOf(COVID_TO) === -1 ? months.length : indexOf(COVID_TO);
  const bottom = MARGIN.top + plotHeight;

  return (
    <div className="trend">
      <ul className="trend-key">
        <li>
          <span className="trend-key-line" aria-hidden="true" />
          {t("chartLineKey")}
        </li>
        <li>
          <span className="trend-key-band" aria-hidden="true" />
          {t("chartLastTwelve")}
        </li>
      </ul>
      <div ref={wrapper} className="trend-chart">
        <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} role="img" aria-label={t("chartLabel", { name, from: monthLabel(i18n, first), to: monthLabel(i18n, last) })}>
          <defs>
            <pattern id={pattern} width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
              <rect className="trend-hatch-paper" width="6" height="6" />
              <rect className="trend-hatch-line" width="2" height="6" />
            </pattern>
          </defs>
          {covidStart !== -1 && <rect x={edge(covidStart)} y={MARGIN.top} width={edge(covidEnd) - edge(covidStart)} height={plotHeight} fill={`url(#${pattern})`} />}
          {lastIndex !== -1 && (
            <g className="trend-last">
              <rect x={edge(lastIndex)} y={MARGIN.top} width={edge(months.length) - edge(lastIndex)} height={plotHeight} />
              <line x1={edge(lastIndex)} x2={edge(months.length)} y1={MARGIN.top} y2={MARGIN.top} />
            </g>
          )}
          {ticks.map((tick) => (
            <g key={tick} className="trend-grid">
              <line x1={MARGIN.left} x2={MARGIN.left + plotWidth} y1={y(tick)} y2={y(tick)} />
              <text x={MARGIN.left - 6} y={y(tick)} dy="0.35em" textAnchor="end">
                {integer(tick)}
              </text>
            </g>
          ))}
          {rows.map((row, position) => {
            const index = indexOf(`${row.year}MM01`);
            if (index === -1) return null;
            return (
              <g key={row.year} className="trend-year">
                <line x1={edge(index)} x2={edge(index)} y1={bottom} y2={bottom + 5} />
                {position % every === 0 && (
                  <text x={edge(index) + 2} y={bottom + 18}>
                    {row.year}
                  </text>
                )}
              </g>
            );
          })}
          <line className="trend-axis" x1={MARGIN.left} x2={MARGIN.left + plotWidth} y1={bottom} y2={bottom} />
          {registration !== -1 && <line className="trend-break" x1={edge(registration)} x2={edge(registration)} y1={MARGIN.top - 6} y2={bottom} />}
          <path d={path} className="trend-halo" />
          <path d={path} className="trend-line" stroke={LINE_COLOUR} />
          {registration !== -1 && <Marker x={edge(registration)} label="1" />}
          {covidStart !== -1 && <Marker x={(edge(covidStart) + edge(covidEnd)) / 2} label="2" />}
        </svg>
      </div>
      {facts && facts.busiest && facts.quietest && (
        <p className="trend-summary">
          {t("chartSummary", {
            peak: plural("thefts", facts.peak.thefts),
            peakMonth: monthLabel(i18n, facts.peak.period),
            busyYear: String(facts.busiest.year),
            busyTotal: plural("thefts", facts.busiest.total),
            quietYear: String(facts.quietest.year),
            quietTotal: plural("thefts", facts.quietest.total),
          })}
        </p>
      )}
      <ol className="trend-notes" aria-label={t("chartNotes")}>
        {registration !== -1 && (
          <li className="callout" data-marker="1">
            {t("chartRegistration")}
          </li>
        )}
        {covidStart !== -1 && (
          <li className="callout" data-marker="2">
            {t("chartCovid")}
          </li>
        )}
      </ol>
      <button type="button" className="action-button trend-toggle" aria-expanded={showTable} aria-controls={`${id}-table`} onClick={() => setShowTable((open) => !open)}>
        <Icon name={showTable ? "chart" : "list"} size={20} />
        {showTable ? t("chartHideTable") : t("chartShowTable")}
      </button>
      {showTable && (
        <p className="trend-table-caption" aria-hidden="true">
          {t("chartTableCaption", { name })}
        </p>
      )}
      <div id={`${id}-table`} className="trend-table" hidden={!showTable} role="region" aria-labelledby={`${id}-caption`} tabIndex={showTable ? 0 : -1}>
        {showTable && (
          <table>
            <caption id={`${id}-caption`} className="visually-hidden">{t("chartTableCaption", { name })}</caption>
            <thead>
              <tr>
                <th scope="col">{t("chartYear")}</th>
                {Array.from({ length: 12 }, (_, index) => (
                  <th key={index} scope="col" className="numeric">
                    {formatShortMonth(locale, index + 1)}
                  </th>
                ))}
                <th scope="col" className="numeric">
                  {t("chartTotal")}
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.year}>
                  <th scope="row">{row.year}</th>
                  {row.months.map((value, index) => {
                    const period = `${row.year}MM${String(index + 1).padStart(2, "0")}`;
                    const recent = period >= lastFrom && value !== null;
                    return (
                      <td key={period} className={recent ? "numeric recent" : "numeric"}>
                        {value === null ? "" : integer(value)}
                      </td>
                    );
                  })}
                  <td className="numeric total">{integer(row.total)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
