import type { Trend } from "@fiets/core";
import type { OrdinalMessage } from "./format.ts";
import type { Locale } from "./locales.ts";

export interface PluralMessage {
  one: string;
  other: string;
}

export interface PagesMessages {
  navLabel: string;
  navMap: string;
  navRanking: string;
  navAbout: string;
  footer: string;
  footerAbout: string;
  rankingTitle: string;
  rankingHeading: string;
  rankingIntro: string;
  rankingLast: string;
  rankingPrevious: string;
  rankingSearch: string;
  rankingAll: string;
  rankingMatches: string;
  rankingNone: string;
  rankingCaption: string;
  rankingAscending: string;
  rankingDescending: string;
  rankingRank: string;
  rankingNeighbourhood: string;
  rankingDistrict: string;
  rankingLastColumn: string;
  rankingPreviousColumn: string;
  rankingChange: string;
  rankingRate: string;
  rankingResidents: string;
  rankingNoRateSmall: string;
  rankingNoRateUnknown: string;
  rankingUnknown: string;
  rankingRules: string;
  rankingRulesLink: string;
  rankingMapLink: string;
  rankingSearchClear: string;
  rankingSearchPlaceholder: string;
  rankingPresets: string;
  rankingPresetThefts: string;
  rankingPresetRate: string;
  rankingPresetRise: string;
  rankingPresetDrop: string;
  rankingSeeOnMap: string;
  aboutTitle: string;
  aboutIntro: string;
  aboutUpdated: string;
  aboutUpdatedLoading: string;
  aboutUpdatedError: string;
  aboutSourceHeading: string;
  aboutSource: string;
  aboutSourceTable: string;
  aboutSourceFeed: string;
  aboutLicenceHeading: string;
  aboutLicence: string;
  aboutLicenceLink: string;
  aboutCategoryHeading: string;
  aboutCategory: string;
  aboutCategoryLink: string;
  aboutLevelHeading: string;
  aboutLevel: string;
  aboutReportedHeading: string;
  aboutReported: string;
  aboutReportedLink: string;
  aboutBoundariesHeading: string;
  aboutBoundaries: string;
  aboutBreaksHeading: string;
  aboutRegistration: string;
  aboutCovid: string;
  aboutRulesHeading: string;
  aboutRate: string;
  aboutChange: string;
  aboutMapHeading: string;
  aboutMap: string;
  aboutMapPdok: string;
  aboutMapOpenFreeMap: string;
  aboutMapOsm: string;
  aboutCodeHeading: string;
  aboutCode: string;
  aboutCodeLink: string;
  aboutApiLink: string;
}

export interface Messages {
  siteTitle: string;
  siteDescription: string;
  languageSwitchLabel: string;
  languageName: Record<Locale, string>;
  thefts: PluralMessage;
  residents: PluralMessage;
  mapHeading: string;
  cityHeading: string;
  cityRegistered: string;
  mapHint: string;
  underReporting: string;
  underReportingLink: string;
  seeAsTable: string;
  share: string;
  shareCopied: string;
  shareFailed: string;
  sheetExpand: string;
  sheetCollapse: string;
  locate: string;
  locateFound: string;
  locateOutside: string;
  locateError: string;
  headlinePeriod: string;
  source: string;
  loading: string;
  loadError: string;
  retry: string;
  loadingBar: string;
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
  mapOpened: string;
  mapCanvas: string;
  mapCredits: string;
  mapLoading: string;
  mapError: string;
  mapReload: string;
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
  detailCityRate: string;
  detailRankHeading: string;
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
  detailChangeCaption: string;
  detailStableCaption: string;
  detailShareOf: string;
  detailRankOf: string;
  detailSeeOnMap: string;
  detailActions: string;
  pages: PagesMessages;
}

const en: Messages = {
  siteTitle: "Waar Is Mijn Fiets?",
  siteDescription: "Bike and moped theft by neighbourhood in Amsterdam, from Dutch police open data.",
  languageSwitchLabel: "Language",
  languageName: { en: "English", nl: "Nederlands" },
  thefts: { one: "{count} theft", other: "{count} thefts" },
  residents: { one: "{count} resident", other: "{count} residents" },
  mapHeading: "Where bikes and mopeds are stolen",
  cityHeading: "Amsterdam, whole city",
  cityRegistered: "bike and moped thefts registered in the last 12 months",
  mapHint: "Tap or click a neighbourhood on the map to see its figures.",
  underReporting: "Many bike thefts are never reported to the police, so these numbers are below reality.",
  underReportingLink: "Understand the data",
  seeAsTable: "See as table",
  share: "Share",
  shareCopied: "Link copied",
  shareFailed: "The link could not be copied. Copy it from the address bar.",
  sheetExpand: "Expand the summary panel",
  sheetCollapse: "Collapse the summary panel",
  locate: "Show my location",
  locateFound: "Showing your location on the map.",
  locateOutside: "Your location is outside the map area.",
  locateError: "Your location could not be found.",
  headlinePeriod: "{from} to {to}, compared with {previousFrom} to {previousTo}.",
  source: "Source: CBS / Politie, table 47022NED, CC BY 4.0. Updated {date}.",
  loading: "Loading the theft figures…",
  loadError: "The theft figures could not be loaded. Check your connection and try again.",
  retry: "Try again",
  loadingBar: "Loading data",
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
  mapOpened: "{place}. The figures are open, right after the map buttons.",
  mapCanvas: "Map image",
  mapCredits: "Show or hide the map credits",
  mapLoading: "Loading the map…",
  mapError: "The map could not be loaded. The site may have been updated while this page was open.",
  mapReload: "Reload the page",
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
  detailDocumentTitle: "{name}: bike and moped theft",
  detailNotFoundDocumentTitle: "Neighbourhood not found",
  detailBack: "Back to the map",
  detailLoading: "Loading the neighbourhood…",
  detailNotFoundHeading: "Neighbourhood not found",
  detailNotFound: "There is no Amsterdam neighbourhood with the code {code}. Pick one on the map instead.",
  detailDistrict: "District {district}",
  detailLastTwelve: "Last 12 months",
  detailPrevious: "The 12 months before: {count}",
  detailWindow: "{from} to {to}",
  detailChangeHeading: "Change",
  detailRateHeading: "Per 1,000 residents",
  detailNoRateUnknown: "No rate: the number of residents is unknown",
  detailCityHeading: "Compared with Amsterdam",
  detailCityRate: "Amsterdam as a whole: {rate} per 1,000 residents",
  detailRankHeading: "Rank by number of thefts",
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
  detailChangeCaption: "compared with the 12 months before",
  detailStableCaption: "Less than {threshold} change on the 12 months before",
  detailShareOf: "of all {total} thefts in Amsterdam",
  detailRankOf: "of {total} neighbourhoods",
  detailSeeOnMap: "See on the map",
  detailActions: "Actions",
  pages: {
    navLabel: "Main",
    navMap: "Map",
    navRanking: "Ranking",
    navAbout: "About",
    footer: "Data: CBS / Politie, table 47022NED, licence CC BY 4.0.",
    footerAbout: "About the data",
    rankingTitle: "Ranking",
    rankingHeading: "Bike and moped theft ranking by neighbourhood",
    rankingIntro: "All {count} neighbourhoods in Amsterdam. Use a quick sort or choose a column heading.",
    rankingLast: "Last 12 months: {from} to {to}",
    rankingPrevious: "Previous 12 months: {from} to {to}",
    rankingSearch: "Search by neighbourhood or district",
    rankingAll: "Showing all {count} neighbourhoods.",
    rankingMatches: "{shown} of {total} neighbourhoods match “{query}”.",
    rankingNone: "No neighbourhood or district matches “{query}”.",
    rankingCaption: "Bike and moped thefts per neighbourhood, sorted by {column}, {direction}. Rank is by thefts in the last 12 months.",
    rankingAscending: "ascending",
    rankingDescending: "descending",
    rankingRank: "Rank",
    rankingNeighbourhood: "Neighbourhood",
    rankingDistrict: "District",
    rankingLastColumn: "Last 12 months",
    rankingPreviousColumn: "Previous 12 months",
    rankingChange: "Change",
    rankingRate: "Per 1,000 residents",
    rankingResidents: "Residents",
    rankingNoRateSmall: "Not shown: under {count} residents",
    rankingNoRateUnknown: "Not shown: residents unknown",
    rankingUnknown: "Unknown",
    rankingRules: "A change is only labelled when both periods have at least {count} thefts, and a change under {threshold} is shown as stable. The rate per 1,000 residents is not shown under {residents} residents.",
    rankingRulesLink: "Read more about the data",
    rankingMapLink: "See full ranking",
    rankingSearchClear: "Clear search",
    rankingSearchPlaceholder: "For example Jordaan or De Pijp",
    rankingPresets: "Quick sort",
    rankingPresetThefts: "Most thefts",
    rankingPresetRate: "Highest per 1,000 residents",
    rankingPresetRise: "Biggest rise",
    rankingPresetDrop: "Biggest drop",
    rankingSeeOnMap: "See on the map",
    aboutTitle: "About the data",
    aboutIntro: "This site shows how many bike and moped thefts the police registered in each Amsterdam neighbourhood. This page explains where the figures come from and what they can and cannot tell you.",
    aboutUpdated: "Last update of the source table: {date}. Monthly figures from {from} to {to}.",
    aboutUpdatedLoading: "Loading the date of the last update…",
    aboutUpdatedError: "The date of the last update could not be loaded.",
    aboutSourceHeading: "Source",
    aboutSource: "The figures come from table 47022NED, “Geregistreerde misdrijven; soort misdrijf, wijk, buurt, maandcijfers”, with monthly figures from the Dutch police (Politie), published as open data by CBS (Statistics Netherlands). The table is updated every month.",
    aboutSourceTable: "Table 47022NED on the police open data portal",
    aboutSourceFeed: "The CBS open data feed this site reads",
    aboutLicenceHeading: "Licence",
    aboutLicence: "The data is published under the Creative Commons Attribution 4.0 licence (CC BY 4.0). You may reuse it if you credit the source: CBS / Politie.",
    aboutLicenceLink: "CC BY 4.0 licence",
    aboutCategoryHeading: "What counts as bike and moped theft",
    aboutCategory: "The police category 1.2.3, “Diefstal van brom-, snor-, fietsen”, covers the theft of bicycles, mopeds and light mopeds (fiets, bromfiets and snorfiets), including theft with violence. Attempted thefts are counted too. This site calls it bike and moped theft.",
    aboutCategoryLink: "Police definitions of the categories (in Dutch)",
    aboutLevelHeading: "Neighbourhoods, never addresses",
    aboutLevel: "The figures are published per neighbourhood (buurt) and per month. The data has no addresses, streets or exact places, and this site does not try to add them.",
    aboutReportedHeading: "Only reported thefts",
    aboutReported: "Only thefts that were reported to the police or registered by them are counted. Many bike thefts are never reported, so the real number is higher. How often people report a theft can also differ between neighbourhoods and over time. CBS asks people about crime they experienced, reported or not, in its Veiligheidsmonitor survey.",
    aboutReportedLink: "CBS Veiligheidsmonitor (in Dutch)",
    aboutBoundariesHeading: "Neighbourhood boundaries",
    aboutBoundaries: "Neighbourhood boundaries change over the years. CBS remaps the older years to today’s neighbourhood division, so every year is shown on the same neighbourhoods. The figures are also corrected afterwards, so they can differ a little from earlier publications.",
    aboutBreaksHeading: "Breaks in the series",
    aboutRegistration: "Since July 2018 the police can no longer record several linked offences in one registration. Before that, only the most serious offence was counted. According to CBS, the effect on the total number of offences is small: about 1% more in 2018.",
    aboutCovid: "In 2020 and especially 2021, during the COVID-19 measures, fewer bike and moped thefts were registered. Keep that dip in mind when you compare those years with others.",
    aboutRulesHeading: "How the figures are shown",
    aboutRate: "The rate per 1,000 residents is not shown for neighbourhoods with fewer than {count} residents. In parks, stations and business areas a handful of thefts would give a misleading rate.",
    aboutChange: "The change compares the last 12 months with the 12 months before. It is only labelled when both periods have at least {count} thefts, and a change smaller than {threshold} is shown as stable.",
    aboutMapHeading: "Map",
    aboutMap: "The neighbourhood shapes come from CBS Wijken en Buurten 2025, published by PDOK. The basemap is OpenFreeMap, with map data from OpenStreetMap contributors.",
    aboutMapPdok: "CBS Wijken en Buurten on PDOK",
    aboutMapOpenFreeMap: "OpenFreeMap",
    aboutMapOsm: "OpenStreetMap copyright and licence",
    aboutCodeHeading: "Open source",
    aboutCode: "The code of this site is open source. You can read it, report a problem or suggest a change.",
    aboutCodeLink: "Source code on GitHub",
    aboutApiLink: "Open data / API",
  },
};

const nl: Messages = {
  siteTitle: "Waar Is Mijn Fiets?",
  siteDescription: "Fiets- en brommerdiefstal per buurt in Amsterdam, op basis van open data van de politie.",
  languageSwitchLabel: "Taal",
  languageName: { en: "English", nl: "Nederlands" },
  thefts: { one: "{count} diefstal", other: "{count} diefstallen" },
  residents: { one: "{count} inwoner", other: "{count} inwoners" },
  mapHeading: "Waar fietsen en brommers worden gestolen",
  cityHeading: "Amsterdam, hele stad",
  cityRegistered: "geregistreerde fiets- en brommerdiefstallen in de afgelopen 12 maanden",
  mapHint: "Tik of klik op een buurt op de kaart om de cijfers te zien.",
  underReporting: "Van veel fietsdiefstallen wordt nooit aangifte gedaan, dus in werkelijkheid zijn het er meer dan deze cijfers laten zien.",
  underReportingLink: "Meer over de cijfers",
  seeAsTable: "Bekijk als tabel",
  share: "Delen",
  shareCopied: "Link gekopieerd",
  shareFailed: "De link kon niet worden gekopieerd. Kopieer hem uit de adresbalk.",
  sheetExpand: "Samenvatting uitklappen",
  sheetCollapse: "Samenvatting inklappen",
  locate: "Toon mijn locatie",
  locateFound: "Je locatie staat nu op de kaart.",
  locateOutside: "Je locatie ligt buiten het kaartgebied.",
  locateError: "Je locatie kon niet worden gevonden.",
  headlinePeriod: "{from} tot en met {to}, vergeleken met {previousFrom} tot en met {previousTo}.",
  source: "Bron: CBS / Politie, tabel 47022NED, CC BY 4.0. Bijgewerkt op {date}.",
  loading: "Diefstalcijfers laden…",
  loadError: "De diefstalcijfers konden niet worden geladen. Controleer je verbinding en probeer het opnieuw.",
  retry: "Opnieuw proberen",
  loadingBar: "Gegevens laden",
  viewLabel: "Kleur buurten naar",
  viewCount: "Aantal",
  viewRate: "Per 1.000 inwoners",
  legendCount: "Diefstallen in de afgelopen 12 maanden",
  legendRate: "Diefstallen per 1.000 inwoners, afgelopen 12 maanden",
  legendRange: "{from} t/m {to}",
  legendOrMore: "{from} of meer",
  legendNoRate: "Minder dan {count} inwoners, geen cijfer",
  rateNote: "Buurten met minder dan {count} inwoners zijn gearceerd. In parken, op stations en op bedrijventerreinen geeft een handvol diefstallen al een misleidend cijfer.",
  mapLabel: "Kaart van Amsterdam met elke buurt gekleurd naar het aantal fiets- en brommerdiefstallen in de afgelopen 12 maanden. Dezelfde cijfers staan in de tabel onder de kaart.",
  mapRoleDescription: "kaart",
  mapInstructions: "Met de pijltjestoetsen ga je van buurt naar buurt. Met Enter open je een buurt, met + en - zoom je in en uit en met Esc sluit je hem weer.",
  mapNoMore: "Geen buurten meer in die richting.",
  mapOpened: "{place}. De cijfers staan open, direct na de knoppen van de kaart.",
  mapCanvas: "Kaartbeeld",
  mapCredits: "Bronvermelding van de kaart tonen of verbergen",
  mapLoading: "Kaart laden…",
  mapError: "De kaart kon niet worden geladen. Misschien is de site bijgewerkt terwijl deze pagina open stond.",
  mapReload: "Pagina opnieuw laden",
  zoomIn: "Inzoomen",
  zoomOut: "Uitzoomen",
  panelClose: "Sluiten",
  panelLastTwelveMonths: "in de afgelopen 12 maanden",
  panelRate: "{rate} per 1.000 inwoners",
  panelNoRate: "Geen cijfer per 1.000 inwoners: minder dan {count} inwoners",
  residentsUnknown: "Aantal inwoners onbekend",
  change: {
    down: "{percent} minder dan in de 12 maanden ervoor",
    up: "{percent} meer dan in de 12 maanden ervoor",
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
  detailDocumentTitle: "{name}: fiets- en brommerdiefstal",
  detailNotFoundDocumentTitle: "Buurt niet gevonden",
  detailBack: "Terug naar de kaart",
  detailLoading: "Buurt laden…",
  detailNotFoundHeading: "Buurt niet gevonden",
  detailNotFound: "Er is geen Amsterdamse buurt met de code {code}. Kies een buurt op de kaart.",
  detailDistrict: "Wijk {district}",
  detailLastTwelve: "Afgelopen 12 maanden",
  detailPrevious: "De 12 maanden ervoor: {count}",
  detailWindow: "{from} tot en met {to}",
  detailChangeHeading: "Verandering",
  detailRateHeading: "Per 1.000 inwoners",
  detailNoRateUnknown: "Geen cijfer per 1.000 inwoners: het aantal inwoners is onbekend",
  detailCityHeading: "Vergeleken met Amsterdam",
  detailCityRate: "Heel Amsterdam: {rate} per 1.000 inwoners",
  detailRankHeading: "Plaats op aantal diefstallen",
  detailRankTied: { one: "Evenveel als {count} andere buurt", other: "Evenveel als {count} andere buurten" },
  ordinal: { one: "{n}e", two: "{n}e", few: "{n}e", other: "{n}e" },
  chartHeading: "Diefstallen per maand sinds {month}",
  chartLineKey: "Diefstallen per maand",
  chartLabel: "Lijngrafiek van fiets- en brommerdiefstallen per maand in {name}, {from} tot en met {to}. De samenvatting hieronder en de tabel geven dezelfde cijfers.",
  chartSummary: "Hoogste aantal in één maand: {peak} in {peakMonth}. Drukste volledige jaar: {busyYear}, met {busyTotal}. Rustigste volledige jaar: {quietYear}, met {quietTotal}.",
  chartLoading: "Maandcijfers laden…",
  chartLastTwelve: "Afgelopen 12 maanden",
  chartNotes: "Toelichting bij de grafiek",
  chartRegistration: "Juli 2018: de politie is anders gaan registreren, dus de cijfers van daarvoor en daarna zijn misschien niet helemaal vergelijkbaar.",
  chartCovid: "2020 en 2021: minder diefstallen tijdens de coronalockdowns.",
  chartShowTable: "Toon als tabel",
  chartHideTable: "Verberg tabel",
  chartTableCaption: "Fiets- en brommerdiefstallen per maand in {name}. De afgelopen 12 maanden staan vetgedrukt.",
  chartYear: "Jaar",
  chartTotal: "Totaal",
  detailChangeCaption: "vergeleken met de 12 maanden ervoor",
  detailStableCaption: "Minder dan {threshold} verschil met de 12 maanden ervoor",
  detailShareOf: "van alle {total} diefstallen in Amsterdam",
  detailRankOf: "van {total} buurten",
  detailSeeOnMap: "Bekijk op de kaart",
  detailActions: "Acties",
  pages: {
    navLabel: "Hoofdmenu",
    navMap: "Kaart",
    navRanking: "Ranglijst",
    navAbout: "Over",
    footer: "Data: CBS / Politie, tabel 47022NED, licentie CC BY 4.0.",
    footerAbout: "Over de data",
    rankingTitle: "Ranglijst",
    rankingHeading: "Ranglijst van fiets- en brommerdiefstal per buurt",
    rankingIntro: "Alle {count} buurten van Amsterdam. Sorteer snel met de knoppen of kies een kolomkop.",
    rankingLast: "Afgelopen 12 maanden: {from} tot en met {to}",
    rankingPrevious: "Vorige 12 maanden: {from} tot en met {to}",
    rankingSearch: "Zoek op buurt of wijk",
    rankingAll: "Je ziet alle {count} buurten.",
    rankingMatches: "{shown} van de {total} buurten passen bij “{query}”.",
    rankingNone: "Geen buurt of wijk past bij “{query}”.",
    rankingCaption: "Fiets- en brommerdiefstallen per buurt, gesorteerd op {column}, {direction}. De positie is gebaseerd op het aantal diefstallen in de afgelopen 12 maanden.",
    rankingAscending: "oplopend",
    rankingDescending: "aflopend",
    rankingRank: "Positie",
    rankingNeighbourhood: "Buurt",
    rankingDistrict: "Wijk",
    rankingLastColumn: "Afgelopen 12 maanden",
    rankingPreviousColumn: "Vorige 12 maanden",
    rankingChange: "Verandering",
    rankingRate: "Per 1.000 inwoners",
    rankingResidents: "Inwoners",
    rankingNoRateSmall: "Niet getoond: minder dan {count} inwoners",
    rankingNoRateUnknown: "Niet getoond: aantal inwoners onbekend",
    rankingUnknown: "Onbekend",
    rankingRules: "Een verandering krijgt alleen een label als beide periodes minstens {count} diefstallen hebben. Bij minder dan {threshold} verschil heet het stabiel. Bij buurten met minder dan {residents} inwoners staat er geen cijfer per 1.000 inwoners.",
    rankingRulesLink: "Lees meer over de data",
    rankingMapLink: "Bekijk de hele ranglijst",
    rankingSearchClear: "Zoekopdracht wissen",
    rankingSearchPlaceholder: "Bijvoorbeeld Jordaan of De Pijp",
    rankingPresets: "Snel sorteren",
    rankingPresetThefts: "Meeste diefstallen",
    rankingPresetRate: "Hoogste per 1.000 inwoners",
    rankingPresetRise: "Grootste stijging",
    rankingPresetDrop: "Grootste daling",
    rankingSeeOnMap: "Bekijk op de kaart",
    aboutTitle: "Over de data",
    aboutIntro: "Deze site laat zien hoeveel fiets- en brommerdiefstallen de politie in elke Amsterdamse buurt heeft geregistreerd. Op deze pagina lees je waar de cijfers vandaan komen en wat ze wel en niet zeggen.",
    aboutUpdated: "De brontabel is voor het laatst bijgewerkt op {date}. Maandcijfers van {from} tot en met {to}.",
    aboutUpdatedLoading: "Datum van de laatste update laden…",
    aboutUpdatedError: "De datum van de laatste update kon niet worden geladen.",
    aboutSourceHeading: "Bron",
    aboutSource: "De cijfers komen uit tabel 47022NED, “Geregistreerde misdrijven; soort misdrijf, wijk, buurt, maandcijfers”, met maandcijfers van de politie, als open data gepubliceerd door het CBS. De tabel wordt elke maand bijgewerkt.",
    aboutSourceTable: "Tabel 47022NED op het dataportaal van de politie",
    aboutSourceFeed: "De datafeed van het CBS die deze site gebruikt",
    aboutLicenceHeading: "Licentie",
    aboutLicence: "De data valt onder de licentie Creative Commons Naamsvermelding 4.0 (CC BY 4.0). Je mag de data hergebruiken als je de bron vermeldt: CBS / Politie.",
    aboutLicenceLink: "Licentie CC BY 4.0",
    aboutCategoryHeading: "Wat telt als fiets- en brommerdiefstal",
    aboutCategory: "De politiecategorie 1.2.3, “Diefstal van brom-, snor-, fietsen”, omvat diefstal van fietsen, bromfietsen en snorfietsen, ook diefstal met geweld. Pogingen tot diefstal tellen ook mee. Op deze site heet dat fiets- en brommerdiefstal.",
    aboutCategoryLink: "Definities van de politie",
    aboutLevelHeading: "Buurten, nooit adressen",
    aboutLevel: "De cijfers worden per buurt en per maand gepubliceerd. In de data staan geen adressen, straten of precieze plekken, en deze site probeert die ook niet toe te voegen.",
    aboutReportedHeading: "Alleen geregistreerde diefstallen",
    aboutReported: "Alleen diefstallen waarvan aangifte is gedaan of die de politie zelf heeft vastgelegd, tellen mee. Van veel fietsdiefstallen wordt nooit aangifte gedaan, dus het echte aantal is hoger. Hoe vaak mensen aangifte doen, kan ook per buurt en door de jaren heen verschillen. In de Veiligheidsmonitor vraagt het CBS mensen naar criminaliteit die ze hebben meegemaakt, of ze nu aangifte deden of niet.",
    aboutReportedLink: "CBS Veiligheidsmonitor",
    aboutBoundariesHeading: "Buurtgrenzen",
    aboutBoundaries: "Buurtgrenzen veranderen door de jaren heen. Het CBS zet de cijfers van eerdere jaren om naar de huidige wijk- en buurtindeling, zodat alle jaren over dezelfde buurten gaan. De cijfers worden ook achteraf bijgewerkt en kunnen dus iets afwijken van eerdere publicaties.",
    aboutBreaksHeading: "Breuken in de reeks",
    aboutRegistration: "Sinds juli 2018 kan de politie meerdere samenhangende delicten niet meer in één registratie vastleggen. Daarvoor werd alleen het zwaarste delict geteld. Volgens het CBS is het effect op het totale aantal misdrijven klein: ongeveer 1% meer in 2018.",
    aboutCovid: "In 2020 en vooral 2021, tijdens de coronamaatregelen, werden minder fiets- en brommerdiefstallen geregistreerd. Houd rekening met die dip als je die jaren met andere jaren vergelijkt.",
    aboutRulesHeading: "Hoe de cijfers worden getoond",
    aboutRate: "Het cijfer per 1.000 inwoners staat er niet bij voor buurten met minder dan {count} inwoners. In parken, op stations en op bedrijventerreinen geeft een handvol diefstallen al een misleidend cijfer.",
    aboutChange: "De verandering vergelijkt de afgelopen 12 maanden met de 12 maanden daarvoor. Die krijgt alleen een label als beide periodes minstens {count} diefstallen hebben. Bij minder dan {threshold} verschil heet het stabiel.",
    aboutMapHeading: "Kaart",
    aboutMap: "De buurtgrenzen komen uit CBS Wijken en Buurten 2025, gepubliceerd door PDOK. De achtergrondkaart is van OpenFreeMap, met kaartdata van de bijdragers aan OpenStreetMap.",
    aboutMapPdok: "CBS Wijken en Buurten bij PDOK",
    aboutMapOpenFreeMap: "OpenFreeMap",
    aboutMapOsm: "Copyright en licentie van OpenStreetMap",
    aboutCodeHeading: "Open source",
    aboutCode: "De code van deze site is open source. Je kunt hem lezen, een probleem melden of een wijziging voorstellen.",
    aboutCodeLink: "Broncode op GitHub",
    aboutApiLink: "Open data / API",
  },
};

export const messages: Record<Locale, Messages> = { en, nl };

type MessageKey<T> = { [K in keyof Messages]: Messages[K] extends T ? K : never }[keyof Messages];

export type TextKey = MessageKey<string>;
export type PluralKey = MessageKey<PluralMessage>;
export type TrendKey = MessageKey<Record<Trend, string>>;
