import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { App } from "../App.tsx";
import { PDOK_SEARCH } from "../search/pdok.ts";
import { stubApi } from "../test/api.ts";
import { maps } from "../test/setup.ts";

function visit(path: string) {
  window.history.replaceState(null, "", path);
  return render(<App />);
}

async function mapReady() {
  const map = await screen.findByRole("application");
  await waitFor(() => expect(map.getAttribute("aria-busy")).toBe("false"));
  return map;
}

const selectedOnMap = () => maps.at(-1)?.highlights.filter((h) => h.properties.role === "selected").map((h) => h.properties.code);

beforeEach(() => {
  stubApi();
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  maps.length = 0;
  Reflect.deleteProperty(navigator, "clipboard");
});

describe("neighbourhood in the map URL", () => {
  it("opens the panel, highlights and centres the neighbourhood from the link", async () => {
    visit("/en/map?buurt=BU0363AA02");
    await mapReady();
    expect(await screen.findByRole("region", { name: "Planciusbuurt-Zuid" })).toBeTruthy();
    expect(selectedOnMap()).toEqual(["BU0363AA02"]);
    expect(maps.at(-1)?.easeTo).toHaveBeenCalled();
  });

  it("writes the selection into the URL without adding history entries", async () => {
    visit("/en/map");
    await mapReady();
    const entries = window.history.length;
    act(() => maps.at(-1)?.handlers.get("click:fill")?.({ features: [{ properties: { code: "BU0363AB01" } }] }));
    expect(window.location.search).toBe("?buurt=BU0363AB01");
    act(() => maps.at(-1)?.handlers.get("click:fill")?.({ features: [{ properties: { code: "BU0363AA01" } }] }));
    expect(window.location.search).toBe("?buurt=BU0363AA01");
    expect(window.history.length).toBe(entries);
    fireEvent.click(within(screen.getByRole("region", { name: "Planciusbuurt-Noord" })).getByRole("button", { name: "Close" }));
    expect(window.location.search).toBe("");
  });

  it("shares the link with the selected neighbourhood", async () => {
    const writeText = vi.fn(async () => undefined);
    Object.defineProperty(navigator, "clipboard", { value: { writeText }, configurable: true });
    visit("/en/map");
    await mapReady();
    act(() => maps.at(-1)?.handlers.get("click:fill")?.({ features: [{ properties: { code: "BU0363AB01" } }] }));
    fireEvent.click(screen.getByRole("button", { name: "Share" }));
    await waitFor(() => expect(writeText).toHaveBeenCalledWith(`${window.location.origin}/en/map?buurt=BU0363AB01`));
  });

  it("keeps the selection when the language changes", async () => {
    visit("/en/map?buurt=BU0363AA02");
    await screen.findByRole("region", { name: "Planciusbuurt-Zuid" });
    const dutch = screen.getByRole("link", { name: "NL, Nederlands" });
    expect(dutch.getAttribute("href")).toBe("/nl/kaart?buurt=BU0363AA02");
    fireEvent.click(dutch);
    expect(window.location.pathname).toBe("/nl/kaart");
    expect(window.location.search).toBe("?buurt=BU0363AA02");
    expect(await screen.findByRole("region", { name: "Planciusbuurt-Zuid" })).toBeTruthy();
    expect(within(screen.getByRole("region", { name: "Planciusbuurt-Zuid" })).getByRole("button", { name: "Sluiten" })).toBeTruthy();
  });

  it("ignores an unknown code quietly and shows the city summary", async () => {
    visit("/en/map?buurt=BU9999XX99");
    await mapReady();
    await waitFor(() => expect(window.location.search).toBe(""));
    expect(screen.queryByRole("region", { name: /buurt|Eilanden|Stationsplein/ })).toBeNull();
    expect(screen.getByRole("heading", { level: 2, name: "Amsterdam, whole city" })).toBeTruthy();
    expect(screen.queryByRole("alert")).toBeNull();
  });
});

describe("address search on the map", () => {
  function stubPdokAndApi(lookup: Record<string, unknown>) {
    const api = stubApi();
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: string) => {
        if (!input.startsWith(PDOK_SEARCH)) return api(input);
        const url = new URL(input);
        const body = url.pathname.endsWith("/suggest")
          ? {
              response: {
                docs: [
                  { type: "adres", weergavenaam: "Westerdok 1, Amsterdam", id: "adr-1" },
                  { type: "weg", weergavenaam: "Ver weg, Amsterdam", id: "weg-2" },
                ],
              },
            }
          : { response: { docs: [lookup[url.searchParams.get("id") ?? ""]] } };
        return new Response(JSON.stringify(body), { status: 200, headers: { "content-type": "application/json" } });
      }),
    );
  }

  it("selects the neighbourhood that contains the chosen address like a click", async () => {
    stubPdokAndApi({
      "adr-1": { id: "adr-1", weergavenaam: "Westerdok 1, Amsterdam", centroide_ll: "POINT(4.885 52.375)" },
      "weg-2": { id: "weg-2", weergavenaam: "Ver weg, Amsterdam", centroide_ll: "POINT(4.95 52.30)" },
    });
    visit("/en/map");
    await mapReady();
    const input = screen.getByRole("combobox", { name: "Find your neighbourhood" });
    act(() => input.focus());
    fireEvent.change(input, { target: { value: "Wester" } });
    await waitFor(() => expect(input.getAttribute("aria-expanded")).toBe("true"));
    const easeCalls = maps.at(-1)?.easeTo.mock.calls.length ?? 0;
    fireEvent.keyDown(input, { key: "Enter" });
    expect(await screen.findByRole("region", { name: "Westelijke Eilanden" })).toBeTruthy();
    expect(window.location.search).toBe("?buurt=BU0363AB01");
    expect(selectedOnMap()).toEqual(["BU0363AB01"]);
    expect(maps.at(-1)?.easeTo.mock.calls.length).toBeGreaterThan(easeCalls);
    expect(screen.getByText("Showing Westelijke Eilanden on the map.")).toBeTruthy();

    fireEvent.change(input, { target: { value: "Ver weg" } });
    await waitFor(() => expect(input.getAttribute("aria-expanded")).toBe("true"));
    fireEvent.click(within(screen.getByRole("listbox")).getByText("Ver weg"));
    expect(await screen.findByText("Ver weg is not inside a neighbourhood on this map.")).toBeTruthy();
    expect(window.location.search).toBe("?buurt=BU0363AB01");
  });

  it("uses the PDOK neighbourhood code when the result has one", async () => {
    stubPdokAndApi({
      "adr-1": { id: "adr-1", weergavenaam: "Westerdok 1, Amsterdam", centroide_ll: "POINT(4.885 52.375)", buurtcode: "BU0363AD01" },
    });
    visit("/en/map");
    await mapReady();
    const input = screen.getByRole("combobox", { name: "Find your neighbourhood" });
    act(() => input.focus());
    fireEvent.change(input, { target: { value: "Wester" } });
    await waitFor(() => expect(input.getAttribute("aria-expanded")).toBe("true"));
    fireEvent.keyDown(input, { key: "Enter" });
    expect(await screen.findByRole("region", { name: "Stationsplein e.o." })).toBeTruthy();
  });
});
