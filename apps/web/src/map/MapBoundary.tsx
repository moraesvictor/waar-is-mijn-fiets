import { Component, type ReactNode } from "react";
import { useI18n } from "../i18n/context.ts";

function MapError() {
  const { t } = useI18n();
  return (
    <div className="state state-error map-error" role="alert">
      <p>{t("mapError")}</p>
      <button type="button" className="button-primary" onClick={() => window.location.reload()}>
        {t("mapReload")}
      </button>
    </div>
  );
}

export class MapBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  override state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  override render() {
    return this.state.failed ? <MapError /> : this.props.children;
  }
}
