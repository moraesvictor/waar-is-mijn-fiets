import { createContext, useContext } from "react";
import type { Locale } from "./locales.ts";
import type { Messages, PluralKey, TextKey } from "./messages.ts";

export interface I18n {
  locale: Locale;
  messages: Messages;
  t: (key: TextKey) => string;
  plural: (key: PluralKey, count: number) => string;
  integer: (value: number) => string;
  percent: (ratio: number, fractionDigits?: number) => string;
  month: (month: number) => string;
  monthYear: (year: number, month: number) => string;
}

export const I18nContext = createContext<I18n | null>(null);

export function useI18n(): I18n {
  const value = useContext(I18nContext);
  if (!value) throw new Error("useI18n must be used inside I18nProvider");
  return value;
}
