import { useI18n } from "./context.ts";
import { fill, type Vars } from "./format.ts";
import type { Locale } from "./locales.ts";

export interface SiteMessages {
  homeLinkLabel: string;
  homeEyebrow: string;
  homeEyebrowUpdated: string;
  homeHeading: string;
  homeLead: string;
  homeIntro: string;
  homeStart: string;
  homeMapTitle: string;
  homeMapText: string;
  homeRankingTitle: string;
  homeRankingText: string;
  homeAboutTitle: string;
  homeAboutText: string;
  homeMoreLabel: string;
  linkTable: string;
  linkCode: string;
  footerTagline: string;
  footerDataHeading: string;
  footerSiteHeading: string;
  aboutFactsHeading: string;
  factSource: string;
  factSourceValue: string;
  factCategory: string;
  factCategoryValue: string;
  factLicence: string;
  factLicenceValue: string;
  factUpdated: string;
  factPeriod: string;
  factPeriodValue: string;
  factRate: string;
  factRateValue: string;
  factChange: string;
  factChangeValue: string;
  aboutRegistrationTitle: string;
  aboutCovidTitle: string;
  aboutSourcesHeading: string;
}

const en: SiteMessages = {
  homeLinkLabel: "Waar Is Mijn Fiets?, home",
  homeEyebrow: "Official police data",
  homeEyebrowUpdated: "updated {date}",
  homeHeading: "Where and how often bikes and mopeds are stolen in Amsterdam",
  homeLead: "In the last 12 months the police registered {count} bike and moped thefts in Amsterdam.",
  homeIntro: "See per neighbourhood how many bike and moped thefts the police registered, on a map or in a ranking. Neighbourhoods only, never addresses.",
  homeStart: "Where do you want to start?",
  homeMapTitle: "See the map",
  homeMapText: "Every neighbourhood coloured by the number of thefts, or per 1,000 residents.",
  homeRankingTitle: "See the ranking",
  homeRankingText: "All neighbourhoods side by side, with the change on the year before.",
  homeAboutTitle: "About the data",
  homeAboutText: "Where the figures come from, what counts as theft and what they cannot tell you.",
  homeMoreLabel: "More links",
  linkTable: "Police data table 47022NED",
  linkCode: "Source code on GitHub",
  footerTagline: "Bike and moped theft by neighbourhood in Amsterdam, from open police data.",
  footerDataHeading: "Data",
  footerSiteHeading: "This site",
  aboutFactsHeading: "Key facts",
  factSource: "Source",
  factSourceValue: "CBS / Politie, table 47022NED",
  factCategory: "Category",
  factCategoryValue: "1.2.3 Diefstal van brom-, snor-, fietsen",
  factLicence: "Licence",
  factLicenceValue: "CC BY 4.0",
  factUpdated: "Last update",
  factPeriod: "Monthly figures",
  factPeriodValue: "{from} to {to}",
  factRate: "Rate per 1,000 residents",
  factRateValue: "Hidden under {count} residents",
  factChange: "Change label",
  factChangeValue: "Needs {count} or more thefts in each 12 month period. Under {threshold} it is stable.",
  aboutRegistrationTitle: "July 2018:",
  aboutCovidTitle: "2020 and 2021:",
  aboutSourcesHeading: "Sources and links",
};

const nl: SiteMessages = {
  homeLinkLabel: "Waar Is Mijn Fiets?, startpagina",
  homeEyebrow: "Officiële politiecijfers",
  homeEyebrowUpdated: "bijgewerkt op {date}",
  homeHeading: "Waar en hoe vaak er in Amsterdam fietsen en brommers worden gestolen",
  homeLead: "In de afgelopen 12 maanden registreerde de politie {count} fiets- en brommerdiefstallen in Amsterdam.",
  homeIntro: "Bekijk per buurt hoeveel fiets- en brommerdiefstallen de politie registreerde, op een kaart of in een ranglijst. Alleen buurten, nooit adressen.",
  homeStart: "Waar wil je beginnen?",
  homeMapTitle: "Bekijk de kaart",
  homeMapText: "Elke buurt gekleurd naar het aantal diefstallen, of per 1.000 inwoners.",
  homeRankingTitle: "Bekijk de ranglijst",
  homeRankingText: "Alle buurten naast elkaar, met de verandering ten opzichte van het jaar ervoor.",
  homeAboutTitle: "Over de data",
  homeAboutText: "Waar de cijfers vandaan komen, wat als diefstal telt en wat ze niet zeggen.",
  homeMoreLabel: "Meer links",
  linkTable: "Politietabel 47022NED",
  linkCode: "Broncode op GitHub",
  footerTagline: "Fiets- en brommerdiefstal per buurt in Amsterdam, uit open politiedata.",
  footerDataHeading: "Data",
  footerSiteHeading: "Deze site",
  aboutFactsHeading: "In het kort",
  factSource: "Bron",
  factSourceValue: "CBS / Politie, tabel 47022NED",
  factCategory: "Categorie",
  factCategoryValue: "1.2.3 Diefstal van brom-, snor-, fietsen",
  factLicence: "Licentie",
  factLicenceValue: "CC BY 4.0",
  factUpdated: "Laatst bijgewerkt",
  factPeriod: "Maandcijfers",
  factPeriodValue: "{from} tot en met {to}",
  factRate: "Cijfer per 1.000 inwoners",
  factRateValue: "Niet getoond onder {count} inwoners",
  factChange: "Label voor verandering",
  factChangeValue: "Vanaf {count} diefstallen in elke periode van 12 maanden. Onder {threshold} heet het stabiel.",
  aboutRegistrationTitle: "Juli 2018:",
  aboutCovidTitle: "2020 en 2021:",
  aboutSourcesHeading: "Bronnen en links",
};

export const siteMessages: Record<Locale, SiteMessages> = { en, nl };

export type SiteText = (key: keyof SiteMessages, vars?: Vars) => string;

export function useSiteText(): SiteText {
  const { locale } = useI18n();
  return (key, vars) => fill(siteMessages[locale][key], vars);
}
