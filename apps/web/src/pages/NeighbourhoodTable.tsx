import { RATE_MIN_RESIDENTS, type NeighbourhoodSummary } from "@fiets/core";
import { useId, useMemo } from "react";
import { useI18n } from "../i18n/context.ts";
import { Link } from "../Link.tsx";
import { routePath } from "../router.ts";
import { changeLabel } from "./labels.ts";

export function NeighbourhoodTable({ neighbourhoods }: { neighbourhoods: readonly NeighbourhoodSummary[] }) {
  const i18n = useI18n();
  const { t, integer, decimal, locale } = i18n;
  const caption = useId();
  const sorted = useMemo(() => [...neighbourhoods].sort((a, b) => b.last - a.last || a.name.localeCompare(b.name, locale)), [neighbourhoods, locale]);

  return (
    <>
      <p className="full-ranking-link">
        <Link href={routePath(locale, "ranking")}>{i18n.messages.pages.rankingMapLink}</Link>
      </p>
      <details className="table-toggle">
        <summary>{t("tableToggle")}</summary>
        <div className="table-scroll" role="region" aria-labelledby={caption} tabIndex={0}>
          <table>
            <caption id={caption}>{t("tableCaption")}</caption>
            <thead>
              <tr>
                <th scope="col">{t("tableNeighbourhood")}</th>
                <th scope="col" className="numeric">
                  {t("tableThefts")}
                </th>
                <th scope="col" className="numeric">
                  {t("tableRate")}
                </th>
                <th scope="col">{t("tableChange")}</th>
              </tr>
            </thead>
            <tbody>
              {sorted.map((n) => (
                <tr key={n.code}>
                  <th scope="row">{n.name}</th>
                  <td className="numeric">{integer(n.last)}</td>
                  <td className="numeric">{n.rate === null ? t("tableNoRate", { count: integer(RATE_MIN_RESIDENTS) }) : decimal(n.rate)}</td>
                  <td>{changeLabel(i18n, n.change, true)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </>
  );
}
