import { useEffect } from "react";
import { useI18n } from "./i18n/context.ts";

export function useDocumentTitle(page: string | null) {
  const { t } = useI18n();
  const title = page ? `${page} | ${t("siteTitle")}` : t("siteTitle");
  useEffect(() => {
    document.title = title;
  }, [title]);
}
