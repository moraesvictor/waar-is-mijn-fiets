import { useEffect, useState } from "react";
import { useLoading } from "./api.ts";
import { useI18n } from "./i18n/context.ts";

export const LOADING_BAR_DELAY_MS = 300;

export function LoadingBar() {
  const { t } = useI18n();
  const loading = useLoading();
  const [slow, setSlow] = useState(false);

  useEffect(() => {
    if (!loading) return;
    const timer = setTimeout(() => setSlow(true), LOADING_BAR_DELAY_MS);
    return () => {
      clearTimeout(timer);
      setSlow(false);
    };
  }, [loading]);

  const visible = loading && slow;

  return (
    <div className="loading-bar-slot">
      {visible && (
        <div className="loading-bar" role="progressbar" aria-label={t("loadingBar")}>
          <span className="loading-bar-fill" />
        </div>
      )}
    </div>
  );
}
