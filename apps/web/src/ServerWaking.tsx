import { retryNow, useServerWaking } from "./api.ts";
import { useI18n } from "./i18n/context.ts";

export function ServerWaking() {
  const { t } = useI18n();
  const waking = useServerWaking();
  return (
    <div className="server-waking" aria-live="polite">
      {waking && (
        <>
          <p>{t("serverWaking")}</p>
          <button type="button" className="button-secondary" onClick={retryNow}>
            {t("retryNow")}
          </button>
        </>
      )}
    </div>
  );
}
