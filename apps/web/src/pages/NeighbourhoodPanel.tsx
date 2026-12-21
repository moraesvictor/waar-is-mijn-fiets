import type { NeighbourhoodSummary } from "@fiets/core";
import { useEffect, useId, type RefObject } from "react";
import { useI18n } from "../i18n/context.ts";
import { neighbourhoodPath } from "../neighbourhoodRoute.ts";
import { RouteLink } from "../RouteLink.tsx";
import { changeLabel, rateLabel } from "./labels.ts";

interface Props {
  neighbourhood: NeighbourhoodSummary;
  onClose: () => void;
  ref: RefObject<HTMLElement | null>;
}

export function NeighbourhoodPanel({ neighbourhood, onClose, ref: section }: Props) {
  const i18n = useI18n();
  const { t, plural } = i18n;
  const heading = useId();

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || !(event.target instanceof Node) || !section.current?.contains(event.target)) return;
      event.preventDefault();
      onClose();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [onClose, section]);

  return (
    <section ref={section} className="panel" aria-labelledby={heading}>
      <div className="panel-header">
        <h2 id={heading}>{neighbourhood.name}</h2>
        <button type="button" className="button-secondary" onClick={onClose}>
          {t("panelClose")}
        </button>
      </div>
      <p className="panel-count">
        <strong>{plural("thefts", neighbourhood.last)}</strong> {t("panelLastTwelveMonths")}
      </p>
      <ul className="panel-facts">
        <li>{rateLabel(i18n, neighbourhood.rate)}</li>
        <li>{changeLabel(i18n, neighbourhood.change)}</li>
        <li className="muted">{neighbourhood.residents === null ? t("residentsUnknown") : plural("residents", neighbourhood.residents)}</li>
      </ul>
      <RouteLink className="panel-link" href={neighbourhoodPath(i18n.locale, neighbourhood.code)}>
        {t("panelDetails")}
        <span aria-hidden="true"> →</span>
      </RouteLink>
    </section>
  );
}
