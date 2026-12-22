import { useEffect, useId, useRef, useState, type FocusEvent, type KeyboardEvent } from "react";
import { Icon } from "../icons/Icon.tsx";
import { useSearchText, type SearchMessages } from "../i18n/searchText.ts";
import { lookup, MIN_QUERY_LENGTH, shortLabel, suggest, type Place, type PlaceType, type Suggestion } from "./pdok.ts";

export const DEBOUNCE_MS = 250;

type Suggestions = { status: "idle" } | { status: "loading" } | { status: "error" } | { status: "ready"; results: Suggestion[] };

function useSuggestions(query: string): [Suggestions, string, () => void] {
  const [attempt, setAttempt] = useState(0);
  const key = `${attempt}:${query}`;
  const [state, setState] = useState<{ key: string; value: Suggestions }>({ key: "", value: { status: "idle" } });
  const searchable = query.length >= MIN_QUERY_LENGTH;

  useEffect(() => {
    if (!searchable) return;
    const controller = new AbortController();
    const timer = setTimeout(() => {
      suggest(query, controller.signal).then(
        (results) => setState({ key, value: { status: "ready", results } }),
        () => {
          if (!controller.signal.aborted) setState({ key, value: { status: "error" } });
        },
      );
    }, DEBOUNCE_MS);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [key, query, searchable]);

  const value: Suggestions = !searchable ? { status: "idle" } : state.key === key ? state.value : { status: "loading" };
  return [value, key, () => setAttempt((n) => n + 1)];
}

const typeKey: Record<PlaceType, keyof SearchMessages> = {
  adres: "searchTypeAdres",
  weg: "searchTypeWeg",
  postcode: "searchTypePostcode",
  buurt: "searchTypeBuurt",
};

type Outcome = { status: "none" } | { status: "locating" } | { status: "shown"; name: string } | { status: "outside"; place: string } | { status: "failed"; place: string };

interface Props {
  onPlace: (place: Place) => string | null;
}

export function AddressSearch({ onPlace }: Props) {
  const text = useSearchText();
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  const container = useRef<HTMLDivElement>(null);
  const pending = useRef<AbortController | null>(null);
  const [value, setValue] = useState("");
  const [settled, setSettled] = useState<string | null>(null);
  const [focused, setFocused] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  const [outcome, setOutcome] = useState<Outcome>({ status: "none" });
  const query = value === settled ? "" : value.trim();
  const [suggestions, key, retry] = useSuggestions(query);
  const [active, setActive] = useState({ key: "", index: -1 });
  const results = suggestions.status === "ready" ? suggestions.results : [];
  const index = active.key === key && active.index < results.length ? active.index : -1;
  const open = focused && !dismissed && results.length > 0;
  const listId = `${id}-list`;
  const optionId = (i: number) => `${id}-option-${i}`;

  useEffect(() => () => pending.current?.abort(), []);

  const activeId = open && index >= 0 ? optionId(index) : undefined;
  useEffect(() => {
    if (activeId) document.getElementById(activeId)?.scrollIntoView({ block: "nearest" });
  }, [activeId]);

  const change = (next: string) => {
    pending.current?.abort();
    setValue(next);
    setSettled(null);
    setDismissed(false);
    setOutcome({ status: "none" });
  };

  const choose = async (suggestion: Suggestion) => {
    const label = shortLabel(suggestion.label);
    pending.current?.abort();
    const controller = new AbortController();
    pending.current = controller;
    setValue(label);
    setSettled(label);
    setOutcome({ status: "locating" });
    try {
      const place = await lookup(suggestion.id, controller.signal);
      if (controller.signal.aborted) return;
      if (!place) {
        setOutcome({ status: "failed", place: label });
        return;
      }
      const name = onPlace(place);
      setOutcome(name ? { status: "shown", name } : { status: "outside", place: label });
    } catch {
      if (!controller.signal.aborted) setOutcome({ status: "failed", place: label });
    }
  };

  const move = (step: 1 | -1) => {
    if (!results.length) return;
    setDismissed(false);
    const next = !open || index < 0 ? (step === 1 ? 0 : results.length - 1) : (index + step + results.length) % results.length;
    setActive({ key, index: next });
  };

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      if (!results.length) return;
      event.preventDefault();
      move(event.key === "ArrowDown" ? 1 : -1);
    } else if (event.key === "Enter") {
      const chosen = open ? results[Math.max(index, 0)] : undefined;
      if (!chosen) return;
      event.preventDefault();
      void choose(chosen);
    } else if (event.key === "Escape") {
      if (open) {
        event.preventDefault();
        setDismissed(true);
      } else if (value) {
        event.preventDefault();
        change("");
      }
    }
  };

  const onBlur = (event: FocusEvent<HTMLElement>) => {
    if (event.relatedTarget instanceof Node && container.current?.contains(event.relatedTarget)) return;
    setFocused(false);
  };

  const clear = () => {
    change("");
    input.current?.focus();
  };

  const searchAgain = () => {
    input.current?.focus();
    retry();
  };

  const status =
    outcome.status === "locating"
      ? text("searchLocating")
      : outcome.status === "shown"
        ? text("searchShowing", { name: outcome.name })
        : outcome.status === "outside"
          ? text("searchOutside", { place: outcome.place })
          : outcome.status === "failed"
            ? text("searchLocateError", { place: outcome.place })
            : suggestions.status === "loading"
              ? text("searchSearching")
              : suggestions.status === "error"
                ? text("searchError")
                : suggestions.status === "ready"
                  ? results.length === 0
                    ? text("searchNoResults")
                    : results.length === 1
                      ? text("searchResultsOne")
                      : text("searchResultsOther", { count: String(results.length) })
                  : "";
  const problem = outcome.status === "outside" || outcome.status === "failed" || (outcome.status === "none" && (suggestions.status === "error" || (suggestions.status === "ready" && results.length === 0)));

  return (
    <div className="address-search" ref={container}>
      <label htmlFor={`${id}-input`}>{text("searchLabel")}</label>
      <div className="search-box">
        <Icon name="search" size={20} />
        <input
          ref={input}
          id={`${id}-input`}
          type="search"
          role="combobox"
          aria-expanded={open}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={activeId}
          aria-describedby={`${id}-note`}
          autoComplete="off"
          spellCheck={false}
          enterKeyHint="search"
          placeholder={text("searchPlaceholder")}
          value={value}
          onChange={(event) => change(event.target.value)}
          onKeyDown={onKeyDown}
          onFocus={() => setFocused(true)}
          onBlur={onBlur}
        />
        {value && (
          <button type="button" className="search-clear" aria-label={text("searchClear")} onClick={clear} onBlur={onBlur}>
            <Icon name="close" size={20} />
          </button>
        )}
      </div>
      <div id={listId} role="listbox" aria-label={text("searchSuggestions")} className="address-options" hidden={!open}>
        {results.map((suggestion, i) => (
          <div
            key={suggestion.id}
            id={optionId(i)}
            role="option"
            aria-selected={i === index}
            className="address-option"
            tabIndex={-1}
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => void choose(suggestion)}
            onKeyDown={(event) => event.key === "Enter" && void choose(suggestion)}
          >
            <Icon name="map" size={20} />
            <span>
              <strong>{shortLabel(suggestion.label)}</strong>
              <span>{text(typeKey[suggestion.type])}</span>
            </span>
          </div>
        ))}
      </div>
      <p role="status" className="address-status" data-problem={problem || undefined}>
        {status && problem && <Icon name="info" size={16} />}
        {status}
      </p>
      {outcome.status === "none" && suggestions.status === "error" && (
        <button type="button" className="button-secondary address-retry" onClick={searchAgain}>
          {text("searchRetry")}
        </button>
      )}
      <p id={`${id}-note`} className="address-note">
        {text("searchNote")}
      </p>
    </div>
  );
}
