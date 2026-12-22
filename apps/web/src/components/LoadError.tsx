import { useI18n } from "../i18n/context.ts";

interface Props {
  message?: string;
  onRetry: () => void;
}

export function LoadError({ message, onRetry }: Props) {
  const { t } = useI18n();
  const retry = () => {
    document.querySelector<HTMLElement>("main h1")?.focus({ preventScroll: true });
    onRetry();
  };
  return (
    <div className="state state-error" role="alert">
      <p>{message ?? t("loadError")}</p>
      <button type="button" className="button-primary" onClick={retry}>
        {t("retry")}
      </button>
    </div>
  );
}
