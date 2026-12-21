import type { Locale } from "./locales.ts";

export interface PluralMessage {
  one: string;
  other: string;
}

export interface Messages {
  siteTitle: string;
  siteDescription: string;
  workInProgress: string;
  languageSwitchLabel: string;
  languageName: Record<Locale, string>;
  thefts: PluralMessage;
}

const en: Messages = {
  siteTitle: "Waar Is Mijn Fiets?",
  siteDescription: "Bike and moped theft by neighbourhood in Amsterdam, from Dutch police open data.",
  workInProgress: "Work in progress. The map is coming soon.",
  languageSwitchLabel: "Language",
  languageName: { en: "English", nl: "Nederlands" },
  thefts: { one: "{count} theft", other: "{count} thefts" },
};

const nl: Messages = {
  siteTitle: "Waar Is Mijn Fiets?",
  siteDescription: "Fiets- en brommerdiefstal per buurt in Amsterdam, op basis van open data van de Nederlandse politie.",
  workInProgress: "We werken er nog aan. De kaart komt binnenkort.",
  languageSwitchLabel: "Taal",
  languageName: { en: "English", nl: "Nederlands" },
  thefts: { one: "{count} diefstal", other: "{count} diefstallen" },
};

export const messages: Record<Locale, Messages> = { en, nl };

type MessageKey<T> = { [K in keyof Messages]: Messages[K] extends T ? K : never }[keyof Messages];

export type TextKey = MessageKey<string>;
export type PluralKey = MessageKey<PluralMessage>;
