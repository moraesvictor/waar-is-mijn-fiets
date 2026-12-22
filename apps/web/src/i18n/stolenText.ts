import { useI18n } from "./context.ts";
import { fill, type Vars } from "./format.ts";
import type { Locale } from "./locales.ts";

export interface StolenMessages {
  documentTitle: string;
  heading: string;
  intro: string;
  whyTitle: string;
  why: string;
  urgentTitle: string;
  urgent: string;
  cardText: string;
  footerLink: string;
  detailLink: string;
  stepsHeading: string;
  mopedLabel: string;
  inDutch: string;
  depotTitle: string;
  depotText: string;
  depotLimit: string;
  depotMoped: string;
  detailsTitle: string;
  detailsText: string;
  detailsMissing: string;
  detailsMoped: string;
  reportTitle: string;
  reportText: string;
  reportNotOnline: string;
  reportMoped: string;
  registerTitle: string;
  registerText: string;
  registerCheck: string;
  registerMoped: string;
  insuranceTitle: string;
  insuranceText: string;
  insuranceMoped: string;
  parkingHeading: string;
  parkingBikeHeading: string;
  parkingFrame: string;
  parkingChain: string;
  parkingIndoors: string;
  parkingBusy: string;
  parkingRack: string;
  parkingNumber: string;
  bikeParksHeading: string;
  bikeParksText: string;
  bikeParksRules: string;
  linkBikeParksMap: string;
  linkBikeParksCity: string;
  linkBikeParksStation: string;
  parkingMopedHeading: string;
  parkingMopedLocks: string;
  parkingMopedIndoors: string;
  parkingMopedMark: string;
  linksHeading: string;
  linksNote: string;
  linkDepotSearch: string;
  linkDepotCity: string;
  linkDepotPolice: string;
  linkReportBike: string;
  linkReportMoped: string;
  linkReportEnglish: string;
  linkCall: string;
  linkCallNote: string;
  linkRegister: string;
  linkRegisterInfo: string;
  linkGovernment: string;
  linkOnlineFaq: string;
  linkTipsBike: string;
  linkTipsMoped: string;
  linkBuyMoped: string;
  linkBikeCity: string;
}

const en: StolenMessages = {
  documentTitle: "My bike was stolen",
  heading: "My bike was stolen, now what?",
  intro: "Five steps for a missing bike or moped in Amsterdam, based on what the police, the RDW (the vehicle authority) and the government say.",
  whyTitle: "Why reporting helps:",
  why: "without a report your bike is not listed as stolen, and the police cannot match it to you if they find it. The thefts on this site are also only the ones the police registered.",
  urgentTitle: "Is it happening right now?",
  urgent: "Call 112.",
  cardText: "What to do step by step, and how to park more safely.",
  footerLink: "My bike was stolen",
  detailLink: "Bike or moped stolen? See what to do",
  stepsHeading: "What to do, step by step",
  mopedLabel: "Moped or scooter:",
  inDutch: "in Dutch",
  depotTitle: "Check that the city did not remove it",
  depotText: "A missing bike is not always a stolen bike. The city takes away bikes that are parked in the wrong place or left for too long. Search the list of the bike depot (Fietsdepot) before you report a theft.",
  depotLimit: "The depot keeps bikes for a limited time and charges a fee, so look soon.",
  depotMoped: "the official pages we read describe the depot for bikes only. You can go to step 2.",
  detailsTitle: "Collect the details",
  detailsText: "Look for the frame number or chip number, the brand, the type and the colour. The frame number is usually on the proof of ownership you got from the bike shop.",
  detailsMissing: "No frame number? You can still report the theft. Describe the bike as well as you can.",
  detailsMoped: "you need the licence plate number.",
  reportTitle: "Report the theft to the police",
  reportText: "This is called aangifte. You can do it online with your DigiD and an email address. The online form is in Dutch. No DigiD, or do you prefer to talk to someone? Call the police to make an appointment.",
  reportNotOnline: "Do not use the online form if violence was used, if you know who did it or if the thief left traces. Contact the police in person instead.",
  reportMoped: "there is a separate online form. If it was stolen from a shed, storage unit or garage with direct access from your home, make an appointment.",
  registerTitle: "Check the stolen bike register",
  registerText: "You do not have to register the theft yourself. After a report with the brand and the frame or chip number, the bike goes into the RDW stolen bike register (Fietsdiefstalregister). The police check the report first, which can take up to 10 days.",
  registerCheck: "Anyone can search the register by brand and frame number. That is also useful before you buy a second-hand bike, but no match is no guarantee that a bike was not stolen.",
  registerMoped: "this register is for bikes. For a second-hand moped, look up the licence plate in the RDW vehicle check (RDW-kentekencheck).",
  insuranceTitle: "Tell your insurer",
  insuranceText: "If you are insured against theft, send your insurer a copy of the report. The police do not do that for you. The copy appears in Mijn Politie once they have reviewed your report. Insurers often ask for the frame number too.",
  insuranceMoped: "check your own policy to see whether theft is covered.",
  parkingHeading: "Where and how to park",
  parkingBikeHeading: "Bike",
  parkingFrame: "Lock the frame and both wheels, and fix the frame to something that cannot be moved, such as a bike rack.",
  parkingChain: "Hang a chain or cable lock high and off the ground. Place a U-lock low and leave little space inside it.",
  parkingIndoors: "Put your bike in a locked shed or a guarded bike park when you can.",
  parkingBusy: "No indoor space? Choose a busy, well-lit spot.",
  parkingRack: "Use the racks where the city asks you to. Around Centraal Station, bikes outside the racks are removed.",
  parkingNumber: "Write down your frame number and keep the proof of purchase, before anything happens.",
  bikeParksHeading: "Find a bike park",
  bikeParksText: "The city and the railway company NS run bike parks in Amsterdam. Their own pages show where they are and what applies now.",
  bikeParksRules: "Check the opening hours before you go. Some places are only for subscribers or do not take cargo bikes and electric scooters.",
  linkBikeParksMap: "Map of bike parking in Amsterdam",
  linkBikeParksCity: "City bike parks: addresses, hours and rules",
  linkBikeParksStation: "Bike parks at train stations",
  parkingMopedHeading: "Moped or scooter",
  parkingMopedLocks: "Always use at least two good locks.",
  parkingMopedIndoors: "Park in a shed, garage or bike shelter when you can.",
  parkingMopedMark: "Ask your dealer about an alarm and about marking the parts with tags or datadots.",
  linksHeading: "Official sources",
  linksNote: "We read these pages in December 2026. Rules can change, so the official page always comes first.",
  linkDepotSearch: "Search the bikes in the Amsterdam depot",
  linkDepotCity: "Collect your bike from the depot",
  linkDepotPolice: "My bike is gone",
  linkReportBike: "Report a stolen bike",
  linkReportMoped: "Report a stolen moped or scooter",
  linkReportEnglish: "How to report a crime, in English",
  linkCall: "Call the police: 0900-8844",
  linkCallNote: "not urgent, call costs apply",
  linkRegister: "Search the stolen bike register",
  linkRegisterInfo: "How the register works",
  linkGovernment: "What can I do if my bike is stolen?",
  linkOnlineFaq: "Questions about reporting online",
  linkTipsBike: "Tips against bike theft",
  linkTipsMoped: "Tips against moped theft",
  linkBuyMoped: "Tips for buying a second-hand moped",
  linkBikeCity: "Why the city removes bikes",
};

const nl: StolenMessages = {
  documentTitle: "Mijn fiets is gestolen",
  heading: "Mijn fiets is gestolen, wat nu?",
  intro: "Vijf stappen als je fiets of brommer in Amsterdam weg is, op basis van informatie van de politie, de RDW en de Rijksoverheid.",
  whyTitle: "Waarom aangifte helpt:",
  why: "zonder aangifte staat je fiets niet als gestolen geregistreerd en kan de politie een gevonden fiets niet aan jou koppelen. Ook deze site telt alleen diefstallen die de politie heeft geregistreerd.",
  urgentTitle: "Gebeurt het nu?",
  urgent: "Bel 112.",
  cardText: "Wat je stap voor stap kunt doen, en hoe je veiliger parkeert.",
  footerLink: "Mijn fiets is gestolen",
  detailLink: "Fiets of brommer gestolen? Bekijk wat je kunt doen",
  stepsHeading: "Wat je kunt doen, stap voor stap",
  mopedLabel: "Brommer of scooter:",
  inDutch: "in het Nederlands",
  depotTitle: "Kijk of de gemeente je fiets heeft weggehaald",
  depotText: "Een fiets die weg is, is niet altijd gestolen. De gemeente haalt fietsen weg die verkeerd staan of te lang blijven staan. Zoek eerst in de lijst van het Fietsdepot, voordat je aangifte doet.",
  depotLimit: "Het depot bewaart fietsen maar een beperkte tijd en vraagt een vergoeding, dus kijk er snel.",
  depotMoped: "de officiële pagina's die we lazen, beschrijven het depot alleen voor fietsen. Je kunt door naar stap 2.",
  detailsTitle: "Verzamel de gegevens",
  detailsText: "Zoek het framenummer of chipnummer, het merk, het type en de kleur op. Het framenummer staat meestal op het eigendomsbewijs van de fietsenwinkel.",
  detailsMissing: "Geen framenummer? Je kunt nog steeds aangifte doen. Beschrijf je fiets dan zo goed mogelijk.",
  detailsMoped: "je hebt het kenteken nodig.",
  reportTitle: "Doe aangifte bij de politie",
  reportText: "Aangifte doen kan online, met je DigiD en een e-mailadres. Heb je geen DigiD of praat je liever met iemand? Bel de politie om een afspraak te maken.",
  reportNotOnline: "Doe geen online aangifte als er geweld is gebruikt, als je weet wie de dader is of als de dader sporen heeft achtergelaten. Neem dan persoonlijk contact op met de politie.",
  reportMoped: "er is een apart online formulier. Is hij gestolen uit een schuur, berging of garage die je direct vanuit je woning kunt bereiken? Maak dan een afspraak.",
  registerTitle: "Controleer het Fietsdiefstalregister",
  registerText: "Je hoeft de diefstal niet zelf te registreren. Na een aangifte met het merk en het frame- of chipnummer komt de fiets in het Fietsdiefstalregister van de RDW. De politie controleert de aangifte eerst en dat kan tot 10 dagen duren.",
  registerCheck: "Iedereen kan in het register zoeken op merk en framenummer. Dat is ook handig voordat je een tweedehands fiets koopt, maar geen resultaat is geen garantie dat een fiets niet gestolen is.",
  registerMoped: "dit register is voor fietsen. Zoek bij een tweedehands brommer het kenteken op in de RDW-kentekencheck.",
  insuranceTitle: "Meld het bij je verzekeraar",
  insuranceText: "Ben je verzekerd tegen diefstal? Stuur je verzekeraar dan een kopie van de aangifte. De politie doet dat niet voor je. De kopie staat in Mijn Politie zodra de politie je aangifte heeft beoordeeld. Verzekeraars vragen vaak ook om het framenummer.",
  insuranceMoped: "kijk in je eigen polis of diefstal is gedekt.",
  parkingHeading: "Waar en hoe je parkeert",
  parkingBikeHeading: "Fiets",
  parkingFrame: "Zet het frame en beide wielen op slot, en maak het frame vast aan iets dat niet weg kan, zoals een fietsenrek.",
  parkingChain: "Hang een ketting- of kabelslot hoog en los van de grond. Hang een beugelslot juist laag en laat er weinig ruimte in over.",
  parkingIndoors: "Zet je fiets als het kan in een afgesloten schuur of een bewaakte stalling.",
  parkingBusy: "Geen plek binnen? Kies een drukke, goed verlichte plek.",
  parkingRack: "Gebruik de rekken waar de gemeente dat vraagt. Rond het Centraal Station worden fietsen buiten de rekken weggehaald.",
  parkingNumber: "Schrijf je framenummer op en bewaar je aankoopbewijs, voordat er iets gebeurt.",
  bikeParksHeading: "Vind een fietsenstalling",
  bikeParksText: "De gemeente en NS hebben fietsenstallingen in Amsterdam. Op hun eigen pagina's zie je waar ze zijn en wat er nu geldt.",
  bikeParksRules: "Kijk naar de openingstijden voordat je gaat. Sommige stallingen zijn alleen voor abonnees of laten geen bakfietsen en elektrische scooters toe.",
  linkBikeParksMap: "Kaart met fietsparkeerplekken in Amsterdam",
  linkBikeParksCity: "Gemeentelijke stallingen: adressen, tijden en regels",
  linkBikeParksStation: "Fietsenstallingen op het station",
  parkingMopedHeading: "Brommer of scooter",
  parkingMopedLocks: "Gebruik altijd minstens twee goede sloten.",
  parkingMopedIndoors: "Zet hem als het kan in een schuur, garage of fietsenstalling.",
  parkingMopedMark: "Vraag je dealer naar een alarm en naar het merken van onderdelen met tags of datadots.",
  linksHeading: "Officiële bronnen",
  linksNote: "We hebben deze pagina's in december 2026 gelezen. Regels kunnen veranderen, dus de officiële pagina gaat altijd voor.",
  linkDepotSearch: "Zoek in de fietsen van het Amsterdamse depot",
  linkDepotCity: "Je fiets ophalen bij het depot",
  linkDepotPolice: "Mijn fiets is weg",
  linkReportBike: "Aangifte doen van fietsdiefstal",
  linkReportMoped: "Aangifte doen van diefstal van een brommer of scooter",
  linkReportEnglish: "Aangifte doen, uitleg in het Engels",
  linkCall: "Bel de politie: 0900-8844",
  linkCallNote: "geen spoed, je betaalt belkosten",
  linkRegister: "Zoek in het Fietsdiefstalregister",
  linkRegisterInfo: "Zo werkt het register",
  linkGovernment: "Wat kan ik doen als mijn fiets is gestolen?",
  linkOnlineFaq: "Vragen over online aangifte",
  linkTipsBike: "Tips tegen fietsdiefstal",
  linkTipsMoped: "Tips tegen brommerdiefstal",
  linkBuyMoped: "Tips bij het kopen van een tweedehands brommer",
  linkBikeCity: "Waarom de gemeente fietsen weghaalt, in het Engels",
};

export const stolenMessages: Record<Locale, StolenMessages> = { en, nl };

export type StolenText = (key: keyof StolenMessages, vars?: Vars) => string;

export function useStolenText(): StolenText {
  const { locale } = useI18n();
  return (key, vars) => fill(stolenMessages[locale][key], vars);
}
