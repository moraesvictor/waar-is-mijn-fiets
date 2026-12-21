import { useI18n } from "../i18n/context.ts";
import { fill, type Vars } from "../i18n/format.ts";
import type { PagesMessages } from "../i18n/messages.ts";

export type PageText = (key: keyof PagesMessages, vars?: Vars) => string;

export function usePageText(): PageText {
  const { messages } = useI18n();
  return (key, vars) => fill(messages.pages[key], vars);
}
