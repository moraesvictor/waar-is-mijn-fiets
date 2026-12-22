import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { I18nProvider } from "../i18n/I18nProvider.tsx";
import type { Locale } from "../i18n/locales.ts";
import { AddressSearch } from "./AddressSearch.tsx";
import { PDOK_SEARCH, type Place } from "./pdok.ts";

const suggestions = {
  response: {
    docs: [
      { type: "weg", weergavenaam: "Damrak, Amsterdam", id: "weg-1" },
      { type: "adres", weergavenaam: "Damrak 18-1, Amsterdam", id: "adr-2" },
      { type: "postcode", weergavenaam: "Damrak, 1012LG Amsterdam", id: "pcd-3" },
      { type: "gemeente", weergavenaam: "Amsterdam", id: "gem-4" },
    ],
  },
};

const lookups: Record<string, unknown> = {
  "weg-1": { response: { docs: [{ id: "weg-1", weergavenaam: "Damrak, Amsterdam", centroide_ll: "POINT(4.89580599 52.37513402)" }] } },
  "adr-2": { response: { docs: [{ id: "adr-2", weergavenaam: "Damrak 18-1, Amsterdam", centroide_ll: "POINT(4.89727884 52.37658789)", buurtcode: "BU0363AD03" }] } },
  "pcd-3": { response: { docs: [] } },
};

const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });

function stubPdok(options: { suggest?: (query: string) => unknown; fail?: boolean } = {}) {
  const fetch = vi.fn(async (input: string) => {
    const url = new URL(input);
    if (options.fail) return json({ error: "boom" }, 503);
    if (url.pathname.endsWith("/suggest")) return json(options.suggest ? options.suggest(url.searchParams.get("q") ?? "") : suggestions);
    return json(lookups[url.searchParams.get("id") ?? ""] ?? { response: { docs: [] } });
  });
  vi.stubGlobal("fetch", fetch);
  return fetch;
}

function setup(onPlace: (place: Place) => string | null = () => "Nieuwendijk-Noord", locale: Locale = "en") {
  render(
    <I18nProvider locale={locale}>
      <AddressSearch onPlace={onPlace} />
    </I18nProvider>,
  );
  return screen.getByRole("combobox", { name: locale === "en" ? "Find your neighbourhood" : "Vind je buurt" });
}

function type(input: HTMLElement, value: string) {
  act(() => input.focus());
  fireEvent.change(input, { target: { value } });
}

const status = () => screen.getByRole("status");
const statusText = () => status().textContent?.trim();

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("address search", () => {
  it("is a labelled combobox with a visible placeholder and privacy note", () => {
    stubPdok();
    const input = setup();
    expect(input.getAttribute("placeholder")).toBe("Street, postcode or place");
    expect(input.getAttribute("aria-expanded")).toBe("false");
    expect(input.getAttribute("aria-autocomplete")).toBe("list");
    expect(document.getElementById(input.getAttribute("aria-controls") ?? "")?.getAttribute("role")).toBe("listbox");
    expect(document.getElementById(input.getAttribute("aria-describedby") ?? "")?.textContent).toContain("Only what you type is sent.");
  });

  it("waits for two characters and debounces before asking PDOK, sending only the query", async () => {
    const fetch = stubPdok();
    const input = setup();
    type(input, "D");
    await new Promise((resolve) => setTimeout(resolve, 300));
    expect(fetch).not.toHaveBeenCalled();
    type(input, "Da");
    type(input, "Dam");
    type(input, "Damrak");
    expect(statusText()).toBe("Searching…");
    await waitFor(() => expect(input.getAttribute("aria-expanded")).toBe("true"));
    expect(fetch).toHaveBeenCalledTimes(1);
    const [url, init] = fetch.mock.calls[0] as unknown as [string, RequestInit];
    const parsed = new URL(url);
    expect(`${parsed.origin}${parsed.pathname}`).toBe(`${PDOK_SEARCH}/suggest`);
    expect(parsed.searchParams.get("q")).toBe("Damrak");
    expect(parsed.searchParams.getAll("fq")).toEqual(["gemeentenaam:Amsterdam", "type:(adres OR weg OR postcode OR buurt)"]);
    expect(init).toMatchObject({ credentials: "omit", referrerPolicy: "origin" });
    expect(init.headers).toBeUndefined();
    const options = within(screen.getByRole("listbox", { name: "Suggestions" })).getAllByRole("option");
    expect(options.map((option) => option.textContent?.trim())).toEqual(["DamrakStreet", "Damrak 18-1Address", "Damrak, 1012LGPostcode"]);
    expect(statusText()).toBe("3 suggestions. Use the up and down arrows to choose.");
  });

  it("moves through the options with the arrow keys and wraps around", async () => {
    stubPdok();
    const input = setup();
    type(input, "Damrak");
    await waitFor(() => expect(input.getAttribute("aria-expanded")).toBe("true"));
    const options = screen.getAllByRole("option");
    expect(input.getAttribute("aria-activedescendant")).toBeNull();
    fireEvent.keyDown(input, { key: "ArrowDown" });
    expect(input.getAttribute("aria-activedescendant")).toBe(options[0]?.id);
    expect(options[0]?.getAttribute("aria-selected")).toBe("true");
    fireEvent.keyDown(input, { key: "ArrowUp" });
    expect(input.getAttribute("aria-activedescendant")).toBe(options[2]?.id);
    fireEvent.keyDown(input, { key: "ArrowDown" });
    expect(input.getAttribute("aria-activedescendant")).toBe(options[0]?.id);
    fireEvent.keyDown(input, { key: "ArrowDown" });
    expect(input.getAttribute("aria-activedescendant")).toBe(options[1]?.id);
    expect(options[0]?.getAttribute("aria-selected")).toBe("false");
  });

  it("closes the list with Escape and clears the field with a second Escape", async () => {
    stubPdok();
    const input = setup();
    type(input, "Damrak");
    await waitFor(() => expect(input.getAttribute("aria-expanded")).toBe("true"));
    fireEvent.keyDown(input, { key: "Escape" });
    expect(input.getAttribute("aria-expanded")).toBe("false");
    expect((input as HTMLInputElement).value).toBe("Damrak");
    fireEvent.keyDown(input, { key: "Escape" });
    expect((input as HTMLInputElement).value).toBe("");
  });

  it("chooses the active option with Enter, prefers the PDOK neighbourhood code and announces the result", async () => {
    stubPdok();
    const onPlace = vi.fn(() => "Nieuwendijk-Noord");
    const input = setup(onPlace);
    type(input, "Damrak");
    await waitFor(() => expect(input.getAttribute("aria-expanded")).toBe("true"));
    fireEvent.keyDown(input, { key: "ArrowDown" });
    fireEvent.keyDown(input, { key: "ArrowDown" });
    fireEvent.keyDown(input, { key: "Enter" });
    expect(input.getAttribute("aria-expanded")).toBe("false");
    expect((input as HTMLInputElement).value).toBe("Damrak 18-1");
    expect(statusText()).toBe("Finding the neighbourhood…");
    await waitFor(() => expect(statusText()).toBe("Showing Nieuwendijk-Noord on the map."));
    expect(onPlace).toHaveBeenCalledWith({ label: "Damrak 18-1, Amsterdam", point: [4.89727884, 52.37658789], code: "BU0363AD03" });
  });

  it("chooses an option with the mouse without losing focus and passes the point when there is no code", async () => {
    stubPdok();
    const onPlace = vi.fn(() => "Burgwallen-Oost");
    const input = setup(onPlace);
    type(input, "Damrak");
    await waitFor(() => expect(input.getAttribute("aria-expanded")).toBe("true"));
    const [first] = screen.getAllByRole("option");
    expect(fireEvent.mouseDown(first as HTMLElement)).toBe(false);
    fireEvent.click(first as HTMLElement);
    await waitFor(() => expect(onPlace).toHaveBeenCalledWith({ label: "Damrak, Amsterdam", point: [4.89580599, 52.37513402], code: null }));
    expect(document.activeElement).toBe(input);
  });

  it("says so when the place is outside every neighbourhood", async () => {
    stubPdok();
    const input = setup(() => null);
    type(input, "Damrak");
    await waitFor(() => expect(input.getAttribute("aria-expanded")).toBe("true"));
    fireEvent.keyDown(input, { key: "Enter" });
    await waitFor(() => expect(statusText()).toBe("Damrak is not inside a neighbourhood on this map."));
    expect(status().getAttribute("data-problem")).toBe("true");
    expect(status().querySelector('[data-icon="info"]')).toBeTruthy();
  });

  it("explains when PDOK has no position for the chosen place", async () => {
    stubPdok();
    const input = setup();
    type(input, "Damrak");
    await waitFor(() => expect(input.getAttribute("aria-expanded")).toBe("true"));
    fireEvent.click(screen.getAllByRole("option")[2] as HTMLElement);
    await waitFor(() => expect(statusText()).toBe("Could not find where Damrak, 1012LG is. Try again or pick another suggestion."));
  });

  it("shows a no result state in Dutch", async () => {
    stubPdok({ suggest: () => ({ response: { docs: [] } }) });
    const input = setup(undefined, "nl");
    expect(input.getAttribute("placeholder")).toBe("Straat, postcode of plaats");
    type(input, "qqqq");
    await waitFor(() => expect(statusText()).toBe("Niets gevonden in Amsterdam. Controleer de spelling of probeer een straat of postcode."));
    expect(input.getAttribute("aria-expanded")).toBe("false");
  });

  it("shows an error with a retry button that searches again", async () => {
    const fetch = stubPdok({ fail: true });
    const input = setup();
    type(input, "Damrak");
    await waitFor(() => expect(statusText()).toBe("Search is not available right now."));
    vi.stubGlobal("fetch", vi.fn(async () => json(suggestions)));
    expect(fetch).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    await waitFor(() => expect(input.getAttribute("aria-expanded")).toBe("true"));
    expect(screen.queryByRole("button", { name: "Try again" })).toBeNull();
  });

  it("clears the field with the clear button and returns focus to it", async () => {
    stubPdok();
    const input = setup();
    type(input, "Damrak");
    await waitFor(() => expect(input.getAttribute("aria-expanded")).toBe("true"));
    fireEvent.click(screen.getByRole("button", { name: "Clear search" }));
    expect((input as HTMLInputElement).value).toBe("");
    expect(document.activeElement).toBe(input);
    expect(input.getAttribute("aria-expanded")).toBe("false");
    expect(screen.queryByRole("button", { name: "Clear search" })).toBeNull();
  });
});
