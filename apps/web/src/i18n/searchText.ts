import { useI18n } from "./context.ts";
import { fill, type Vars } from "./format.ts";
import type { Locale } from "./locales.ts";

export interface SearchMessages {
  searchLabel: string;
  searchPlaceholder: string;
  searchClear: string;
  searchSuggestions: string;
  searchSearching: string;
  searchResultsOne: string;
  searchResultsOther: string;
  searchNoResults: string;
  searchError: string;
  searchRetry: string;
  searchLocating: string;
  searchLocateError: string;
  searchOutside: string;
  searchShowing: string;
  searchNote: string;
  searchTypeAdres: string;
  searchTypeWeg: string;
  searchTypePostcode: string;
  searchTypeBuurt: string;
}

const en: SearchMessages = {
  searchLabel: "Find your neighbourhood",
  searchPlaceholder: "Street, postcode or place",
  searchClear: "Clear search",
  searchSuggestions: "Suggestions",
  searchSearching: "Searching…",
  searchResultsOne: "1 suggestion. Use the up and down arrows to choose.",
  searchResultsOther: "{count} suggestions. Use the up and down arrows to choose.",
  searchNoResults: "Nothing found in Amsterdam. Check the spelling or try a street or a postcode.",
  searchError: "Search is not available right now.",
  searchRetry: "Try again",
  searchLocating: "Finding the neighbourhood…",
  searchLocateError: "Could not find where {place} is. Try again or pick another suggestion.",
  searchOutside: "{place} is not inside a neighbourhood on this map.",
  searchShowing: "Showing {name} on the map.",
  searchNote: "Search uses PDOK, the Dutch government address service. Only what you type is sent.",
  searchTypeAdres: "Address",
  searchTypeWeg: "Street",
  searchTypePostcode: "Postcode",
  searchTypeBuurt: "Neighbourhood",
};

const nl: SearchMessages = {
  searchLabel: "Vind je buurt",
  searchPlaceholder: "Straat, postcode of plaats",
  searchClear: "Zoekveld leegmaken",
  searchSuggestions: "Suggesties",
  searchSearching: "Zoeken…",
  searchResultsOne: "1 suggestie. Kies met de pijltjestoetsen omhoog en omlaag.",
  searchResultsOther: "{count} suggesties. Kies met de pijltjestoetsen omhoog en omlaag.",
  searchNoResults: "Niets gevonden in Amsterdam. Controleer de spelling of probeer een straat of postcode.",
  searchError: "Zoeken lukt nu niet.",
  searchRetry: "Opnieuw proberen",
  searchLocating: "Buurt zoeken…",
  searchLocateError: "Kon niet vinden waar {place} ligt. Probeer het opnieuw of kies een andere suggestie.",
  searchOutside: "{place} ligt niet in een buurt op deze kaart.",
  searchShowing: "{name} staat nu op de kaart.",
  searchNote: "Zoeken gaat via PDOK, de adresdienst van de overheid. Alleen wat je typt wordt verstuurd.",
  searchTypeAdres: "Adres",
  searchTypeWeg: "Straat",
  searchTypePostcode: "Postcode",
  searchTypeBuurt: "Buurt",
};

export const searchMessages: Record<Locale, SearchMessages> = { en, nl };

export type SearchText = (key: keyof SearchMessages, vars?: Vars) => string;

export function useSearchText(): SearchText {
  const { locale } = useI18n();
  return (key, vars) => fill(searchMessages[locale][key], vars);
}
