import type { Locale } from "../i18n/locales.ts";
import type { StolenMessages } from "../i18n/stolenText.ts";

export interface OfficialLink {
  label: keyof StolenMessages;
  site: string;
  href: Record<Locale, string>;
  language: Record<Locale, Locale>;
}

function dutch(label: keyof StolenMessages, site: string, href: string): OfficialLink {
  return { label, site, href: { en: href, nl: href }, language: { en: "nl", nl: "nl" } };
}

export const POLICE_PHONE = "tel:0900-8844";

export const officialLinks = {
  depotSearch: dutch("linkDepotSearch", "verlorenofgevonden.nl", "https://www.verlorenofgevonden.nl/overzicht?search=fietsendepot+amsterdam"),
  depotCity: {
    label: "linkDepotCity",
    site: "amsterdam.nl",
    href: {
      en: "https://www.amsterdam.nl/en/traffic-transport/bicycle-removed/",
      nl: "https://www.amsterdam.nl/verkeer-vervoer/fiets/fiets-ophalen-fietsdepot/",
    },
    language: { en: "en", nl: "nl" },
  },
  depotPolice: dutch("linkDepotPolice", "politie.nl", "https://www.politie.nl/informatie/mijn-fiets-is-weg.html"),
  reportBike: dutch("linkReportBike", "politie.nl", "https://www.politie.nl/aangifte-of-melding-doen/aangifte-van-diefstal-fiets.html"),
  reportMoped: dutch("linkReportMoped", "politie.nl", "https://www.politie.nl/aangifte-of-melding-doen/aangifte-van-diefstal-bromfiets.html"),
  reportEnglish: {
    label: "linkReportEnglish",
    site: "politie.nl",
    href: {
      en: "https://www.politie.nl/en/information/i-live-in-the-netherlands-and-i-want-to-report-a-crime.html",
      nl: "https://www.politie.nl/en/information/i-live-in-the-netherlands-and-i-want-to-report-a-crime.html",
    },
    language: { en: "en", nl: "en" },
  },
  register: dutch("linkRegister", "rdw.nl", "https://fietsdiefstalregister.rdw.nl/nl/zoeken"),
  registerInfo: dutch("linkRegisterInfo", "rdw.nl", "https://www.rdw.nl/kopen-of-verkopen/controleren-of-een-fiets-gestolen-is"),
  government: dutch("linkGovernment", "rijksoverheid.nl", "https://www.rijksoverheid.nl/onderwerpen/fiets/vraag-en-antwoord/fiets-gestolen"),
  buyMoped: dutch("linkBuyMoped", "rdw.nl", "https://www.rdw.nl/particulier/voertuigen/brommer/kopen-en-verkopen/tips-bij-aankoop-van-een-brommer"),
  bikeCity: {
    label: "linkBikeCity",
    site: "bikecity.amsterdam.nl",
    href: {
      en: "https://bikecity.amsterdam.nl/en/tens-of-thousands-of-incorrectly-parked-bicycles-in-amsterdams-fietsdepot/",
      nl: "https://bikecity.amsterdam.nl/en/tens-of-thousands-of-incorrectly-parked-bicycles-in-amsterdams-fietsdepot/",
    },
    language: { en: "en", nl: "en" },
  },
  onlineFaq: dutch("linkOnlineFaq", "politie.nl", "https://www.politie.nl/algemeen/internetaangifte/veelgestelde-vragen.html"),
  bikeParksMap: dutch("linkBikeParksMap", "kaart.amsterdam.nl", "https://kaart.amsterdam.nl/fietsparkeren"),
  bikeParksCity: dutch("linkBikeParksCity", "amsterdam.nl", "https://www.amsterdam.nl/fietsenstallingen"),
  bikeParksStation: {
    label: "linkBikeParksStation",
    site: "ns.nl",
    href: { en: "https://www.ns.nl/en/bicycle-storage", nl: "https://www.ns.nl/fietsenstallingen" },
    language: { en: "en", nl: "nl" },
  },
  tipsBike: dutch("linkTipsBike", "politie.nl", "https://www.politie.nl/informatie/tips-om-fietsdiefstal-te-voorkomen.html"),
  tipsMoped: dutch("linkTipsMoped", "politie.nl", "https://www.politie.nl/informatie/tips-om-diefstal-brom-of-snorfiets-te-voorkomen.html"),
} satisfies Record<string, OfficialLink>;
