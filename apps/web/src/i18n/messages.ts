import type { Trend } from "@fiets/core";
import type { OrdinalMessage } from "./format.ts";
import type { Locale } from "./locales.ts";

export interface PluralMessage {
  one: string;
  other: string;
}

export interface Messages {
  siteTitle: string;
  siteDescription: string;
  languageSwitchLabel: string;
  languageName: Record<Locale, string>;
  thefts: PluralMessage;
  residents: PluralMessage;
  mapHeading: string;
  headline: Record<Trend, string>;
  headlinePeriod: string;
  source: string;
  loading: string;
  loadError: string;
  retry: string;
  viewLabel: string;
  viewCount: string;
  viewRate: string;
  legendCount: string;
  legendRate: string;
  legendRange: string;
  legendOrMore: string;
  legendNoRate: string;
  rateNote: string;
  mapLabel: string;
  mapRoleDescription: string;
  mapInstructions: string;
  mapNoMore: string;
  mapLoading: string;
  zoomIn: string;
  zoomOut: string;
  panelClose: string;
  panelLastTwelveMonths: string;
  panelRate: string;
  panelNoRate: string;
  residentsUnknown: string;
  change: Record<Trend, string>;
  changeShort: Record<Trend, string>;
  tableToggle: string;
  tableCaption: string;
  tableNeighbourhood: string;
  tableThefts: string;
  tableRate: string;
  tableChange: string;
  tableNoRate: string;
  panelDetails: string;
  detailDocumentTitle: string;
  detailNotFoundDocumentTitle: string;
  detailBack: string;
  detailLoading: string;
  detailNotFoundHeading: string;
  detailNotFound: string;
  detailDistrict: string;
  detailLastTwelve: string;
  detailPrevious: string;
  detailWindow: string;
  detailChangeHeading: string;
  detailRateHeading: string;
  detailNoRateUnknown: string;
  detailCityHeading: string;
  detailShare: string;
  detailCityRate: string;
  detailRankHeading: string;
  detailRank: string;
  detailRankTied: PluralMessage;
  ordinal: OrdinalMessage;
  chartHeading: string;
  chartLineKey: string;
  chartLabel: string;
  chartSummary: string;
  chartLoading: string;
  chartLastTwelve: string;
  chartNotes: string;
  chartRegistration: string;
  chartCovid: string;
  chartShowTable: string;
  chartHideTable: string;
  chartTableCaption: string;
  chartYear: string;
  chartTotal: string;
}

const en: Messages = {
  siteTitle: "Waar Is Mijn Fiets?",
  siteDescription: "Bike and moped theft by neighbourhood in Amsterdam, from Dutch police open data.",
  languageSwitchLabel: "Language",
  languageName: { en: "English", nl: "Nederlands" },
  thefts: { one: "{count} theft", other: "{count} thefts" },
  residents: { one: "{count} resident", other: "{count} residents" },
  mapHeading: "Bike and moped theft in Amsterdam",
  headline: {
    down: "{count} bike and moped thefts in the last 12 months, down {percent}",
    up: "{count} bike and moped thefts in the last 12 months, up {percent}",
    stable: "{count} bike and moped thefts in the last 12 months, about the same as the year before",
    insufficient: "{count} bike and moped thefts in the last 12 months",
  },
  headlinePeriod: "{from} to {to}, compared with {previousFrom} to {previousTo}.",
  source: "Source: CBS / Politie, table 47022NED, CC BY 4.0. Updated {date}.",
  loading: "Loading the theft figures…",
  loadError: "The theft figures could not be loaded. Check your connection and try again.",
  retry: "Try again",
  viewLabel: "Colour neighbourhoods by",
  viewCount: "Count",
  viewRate: "Per 1,000 residents",
  legendCount: "Thefts in the last 12 months",
  legendRate: "Thefts per 1,000 residents, last 12 months",
  legendRange: "{from} to {to}",
  legendOrMore: "{from} or more",
  legendNoRate: "Fewer than {count} residents, no rate",
  rateNote: "Neighbourhoods with fewer than {count} residents are hatched. In parks, stations and business areas a handful of thefts would give a misleading rate.",
  mapLabel: "Map of Amsterdam with every neighbourhood coloured by bike and moped thefts in the last 12 months. The same figures are in the table below the map.",
  mapRoleDescription: "map",
  mapInstructions: "Use the arrow keys to move between neighbourhoods, Enter to open one, + and - to zoom and Esc to close.",
  mapNoMore: "No more neighbourhoods in that direction.",
  mapLoading: "Loading the map…",
  zoomIn: "Zoom in",
  zoomOut: "Zoom out",
  panelClose: "Close",
  panelLastTwelveMonths: "in the last 12 months",
  panelRate: "{rate} per 1,000 residents",
  panelNoRate: "No rate: fewer than {count} residents",
  residentsUnknown: "Number of residents unknown",
  change: {
    down: "Down {percent} on the 12 months before",
    up: "Up {percent} on the 12 months before",
    stable: "Stable: less than {threshold} change on the 12 months before",
    insufficient: "Too few thefts to compare: under {count} in one of the two periods",
  },
  changeShort: {
    down: "Down {percent}",
    up: "Up {percent}",
    stable: "Stable",
    insufficient: "Too few to compare",
  },
  tableToggle: "All neighbourhoods as a table",
  tableCaption: "Bike and moped thefts per neighbourhood, last 12 months, most thefts first",
  tableNeighbourhood: "Neighbourhood",
  tableThefts: "Thefts",
  tableRate: "Per 1,000 residents",
  tableChange: "Change",
  tableNoRate: "Under {count} residents",
  panelDetails: "See details",
  detailDocumentTitle: "{name}: bike and moped theft | Waar Is Mijn Fiets?",
  detailNotFoundDocumentTitle: "Neighbourhood not found | Waar Is Mijn Fiets?",
  detailBack: "Back to the map",
  detailLoading: "Loading the neighbourhood…",
  detailNotFoundHeading: "Neighbourhood not found",
  detailNotFound: "There is no Amsterdam neighbourhood with the code {code}. Pick one on the map instead.",
  detailDistrict: "District {code}",
  detailLastTwelve: "Last 12 months",
  detailPrevious: "The 12 months before: {count}",
  detailWindow: "{from} to {to}",
  detailChangeHeading: "Change",
  detailRateHeading: "Per 1,000 residents",
  detailNoRateUnknown: "No rate: the number of residents is unknown",
  detailCityHeading: "Compared with Amsterdam",
  detailShare: "{percent} of all {total} thefts in Amsterdam",
  detailCityRate: "Amsterdam as a whole: {rate} per 1,000 residents",
  detailRankHeading: "Rank by number of thefts",
  detailRank: "{rank} of {total} neighbourhoods",
  detailRankTied: { one: "Same number as {count} other neighbourhood", other: "Same number as {count} other neighbourhoods" },
  ordinal: { one: "{n}st", two: "{n}nd", few: "{n}rd", other: "{n}th" },
  chartHeading: "Thefts per month since {month}",
  chartLineKey: "Thefts per month",
  chartLabel: "Line chart of bike and moped thefts per month in {name}, {from} to {to}. The summary below and the table give the same figures.",
  chartSummary: "Most in one month: {peak} in {peakMonth}. Busiest full year: {busyYear}, with {busyTotal}. Quietest full year: {quietYear}, with {quietTotal}.",
  chartLoading: "Loading the monthly figures…",
  chartLastTwelve: "Last 12 months",
  chartNotes: "Notes on the chart",
  chartRegistration: "July 2018: the police changed how thefts are registered, so figures before and after may not be fully comparable.",
  chartCovid: "2020 and 2021: fewer thefts during the COVID lockdowns.",
  chartShowTable: "Show as table",
  chartHideTable: "Hide table",
  chartTableCaption: "Bike and moped thefts per month in {name}. The last 12 months are in bold.",
  chartYear: "Year",
  chartTotal: "Total",
};

const nl: Messages = {
  siteTitle: "Waar Is Mijn Fiets?",
  siteDescription: "Fiets- en brommerdiefstal per buurt in Amsterdam, op basis van open data van de Nederlandse politie.",
  languageSwitchLabel: "Taal",
  languageName: { en: "English", nl: "Nederlands" },
  thefts: { one: "{count} diefstal", other: "{count} diefstallen" },
  residents: { one: "{count} inwoner", other: "{count} inwoners" },
  mapHeading: "Fiets- en brommerdiefstal in Amsterdam",
  headline: {
    down: "{count} fiets- en brommerdiefstallen in de afgelopen 12 maanden, {percent} minder",
    up: "{count} fiets- en brommerdiefstallen in de afgelopen 12 maanden, {percent} meer",
    stable: "{count} fiets- en brommerdiefstallen in de afgelopen 12 maanden, ongeveer evenveel als het jaar ervoor",
    insufficient: "{count} fiets- en brommerdiefstallen in de afgelopen 12 maanden",
  },
  headlinePeriod: "{from} tot en met {to}, vergeleken met {previousFrom} tot en met {previousTo}.",
  source: "Bron: CBS / Politie, tabel 47022NED, CC BY 4.0. Bijgewerkt op {date}.",
  loading: "Diefstalcijfers laden…",
  loadError: "De diefstalcijfers konden niet worden geladen. Controleer je verbinding en probeer het opnieuw.",
  retry: "Opnieuw proberen",
  viewLabel: "Kleur de buurten op",
  viewCount: "Aantal",
  viewRate: "Per 1.000 inwoners",
  legendCount: "Diefstallen in de afgelopen 12 maanden",
  legendRate: "Diefstallen per 1.000 inwoners, afgelopen 12 maanden",
  legendRange: "{from} t/m {to}",
  legendOrMore: "{from} of meer",
  legendNoRate: "Minder dan {count} inwoners, geen cijfer",
  rateNote: "Buurten met minder dan {count} inwoners zijn gearceerd. In parken, stations en kantoorgebieden geeft een handvol diefstallen al een misleidend cijfer.",
  mapLabel: "Kaart van Amsterdam met elke buurt gekleurd naar het aantal fiets- en brommerdiefstallen in de afgelopen 12 maanden. Dezelfde cijfers staan in de tabel onder de kaart.",
  mapRoleDescription: "kaart",
  mapInstructions: "Met de pijltjestoetsen ga je van buurt naar buurt. Met Enter open je een buurt, met + en - zoom je in en uit en met Esc sluit je hem weer.",
  mapNoMore: "Geen buurten meer in die richting.",
  mapLoading: "Kaart laden…",
  zoomIn: "Inzoomen",
  zoomOut: "Uitzoomen",
  panelClose: "Sluiten",
  panelLastTwelveMonths: "in de afgelopen 12 maanden",
  panelRate: "{rate} per 1.000 inwoners",
  panelNoRate: "Geen cijfer per inwoner: minder dan {count} inwoners",
  residentsUnknown: "Aantal inwoners onbekend",
  change: {
    down: "{percent} minder dan de 12 maanden ervoor",
    up: "{percent} meer dan de 12 maanden ervoor",
    stable: "Stabiel: minder dan {threshold} verschil met de 12 maanden ervoor",
    insufficient: "Te weinig diefstallen om te vergelijken: minder dan {count} in een van de twee periodes",
  },
  changeShort: {
    down: "{percent} minder",
    up: "{percent} meer",
    stable: "Stabiel",
    insufficient: "Te weinig om te vergelijken",
  },
  tableToggle: "Alle buurten als tabel",
  tableCaption: "Fiets- en brommerdiefstallen per buurt, afgelopen 12 maanden, meeste diefstallen eerst",
  tableNeighbourhood: "Buurt",
  tableThefts: "Diefstallen",
  tableRate: "Per 1.000 inwoners",
  tableChange: "Verandering",
  tableNoRate: "Minder dan {count} inwoners",
  panelDetails: "Bekijk details",
  detailDocumentTitle: "{name}: fiets- en brommerdiefstal | Waar Is Mijn Fiets?",
  detailNotFoundDocumentTitle: "Buurt niet gevonden | Waar Is Mijn Fiets?",
  detailBack: "Terug naar de kaart",
  detailLoading: "Buurt laden…",
  detailNotFoundHeading: "Buurt niet gevonden",
  detailNotFound: "Er is geen Amsterdamse buurt met de code {code}. Kies een buurt op de kaart.",
  detailDistrict: "Wijk {code}",
  detailLastTwelve: "Afgelopen 12 maanden",
  detailPrevious: "De 12 maanden ervoor: {count}",
  detailWindow: "{from} tot en met {to}",
  detailChangeHeading: "Verandering",
  detailRateHeading: "Per 1.000 inwoners",
  detailNoRateUnknown: "Geen cijfer per inwoner: het aantal inwoners is onbekend",
  detailCityHeading: "Vergeleken met Amsterdam",
  detailShare: "{percent} van alle {total} diefstallen in Amsterdam",
  detailCityRate: "Heel Amsterdam: {rate} per 1.000 inwoners",
  detailRankHeading: "Plaats op aantal diefstallen",
  detailRank: "{rank} van {total} buurten",
  detailRankTied: { one: "Evenveel als {count} andere buurt", other: "Evenveel als {count} andere buurten" },
  ordinal: { one: "{n}e", two: "{n}e", few: "{n}e", other: "{n}e" },
  chartHeading: "Diefstallen per maand sinds {month}",
  chartLineKey: "Diefstallen per maand",
  chartLabel: "Lijngrafiek van fiets- en brommerdiefstallen per maand in {name}, {from} tot en met {to}. De samenvatting hieronder en de tabel geven dezelfde cijfers.",
  chartSummary: "Meeste in een maand: {peak} in {peakMonth}. Drukste volledige jaar: {busyYear}, met {busyTotal}. Rustigste volledige jaar: {quietYear}, met {quietTotal}.",
  chartLoading: "Maandcijfers laden…",
  chartLastTwelve: "Afgelopen 12 maanden",
  chartNotes: "Toelichting bij de grafiek",
  chartRegistration: "Juli 2018: de politie veranderde de manier van registreren, dus cijfers van voor en na zijn misschien niet helemaal vergelijkbaar.",
  chartCovid: "2020 en 2021: minder diefstallen tijdens de coronalockdowns.",
  chartShowTable: "Toon als tabel",
  chartHideTable: "Verberg tabel",
  chartTableCaption: "Fiets- en brommerdiefstallen per maand in {name}. De afgelopen 12 maanden staan vetgedrukt.",
  chartYear: "Jaar",
  chartTotal: "Totaal",
};

export const messages: Record<Locale, Messages> = { en, nl };

type MessageKey<T> = { [K in keyof Messages]: Messages[K] extends T ? K : never }[keyof Messages];

export type TextKey = MessageKey<string>;
export type PluralKey = MessageKey<PluralMessage>;
export type TrendKey = MessageKey<Record<Trend, string>>;
