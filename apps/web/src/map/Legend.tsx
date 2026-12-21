import { RATE_MIN_RESIDENTS } from "@fiets/core";
import { useId, type CSSProperties } from "react";
import { useI18n } from "../i18n/context.ts";
import type { ClassRange } from "./scale.ts";

interface Props {
  title: string;
  ranges: readonly ClassRange[];
  colours: readonly string[];
  format: (value: number) => string;
  showNoRate: boolean;
}

export function Legend({ title, ranges, colours, format, showNoRate }: Props) {
  const { t, integer } = useI18n();
  const id = useId();
  return (
    <figure className="legend" aria-labelledby={id}>
      <figcaption id={id} className="legend-title">
        {title}
      </figcaption>
      <ul className="legend-items" style={{ "--classes": ranges.length } as CSSProperties}>
        {ranges.map((range, level) => (
          <li key={range.from}>
            <span className="legend-swatch" style={{ background: colours[level] }} aria-hidden="true" />
            {range.to === null ? t("legendOrMore", { from: format(range.from) }) : t("legendRange", { from: format(range.from), to: format(range.to) })}
          </li>
        ))}
        {showNoRate && (
          <li>
            <span className="legend-swatch legend-swatch-hatch" aria-hidden="true" />
            {t("legendNoRate", { count: integer(RATE_MIN_RESIDENTS) })}
          </li>
        )}
      </ul>
    </figure>
  );
}
