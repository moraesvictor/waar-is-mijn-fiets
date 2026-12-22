import type { Change } from "@fiets/core";
import { useI18n } from "../i18n/context.ts";
import { Icon, type IconName } from "../icons/Icon.tsx";
import { changeLabel } from "../pages/labels.ts";

const icons: Record<Exclude<Change["trend"], "insufficient">, IconName> = { up: "arrow-up", down: "arrow-down", stable: "equals" };

export function ChangeBadge({ change, short = true }: { change: Change; short?: boolean }) {
  const i18n = useI18n();
  const label = changeLabel(i18n, change, short);
  if (change.trend === "insufficient") return <span className="change-muted">{label}</span>;
  return (
    <span className="change-badge" data-trend={change.trend}>
      <Icon name={icons[change.trend]} size={16} />
      {label}
    </span>
  );
}
