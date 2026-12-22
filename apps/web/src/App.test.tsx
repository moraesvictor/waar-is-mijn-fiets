import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { App } from "./App.tsx";
import { stubApi } from "./test/api.ts";
import { maps } from "./test/setup.ts";

function visit(path: string) {
  window.history.replaceState(null, "", path);
  return render(<App />);
}

const lastMap = () => maps.at(-1);

async function mapReady() {
  const map = await screen.findByRole("application");
  await waitFor(() => expect(map.getAttribute("aria-busy")).toBe("false"));
  return map;
}

beforeEach(() => {
  stubApi();
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  maps.length = 0;
});

describe("App", () => {
  it("renders the English map page at /en/map", async () => {
    visit("/en/map");
    expect(screen.getByRole("heading", { level: 1, name: "Where bikes and mopeds are stolen" })).toBeTruthy();
    const card = await screen.findByRole("region", { name: "Amsterdam, whole city" });
    await waitFor(() => expect(card.getAttribute("aria-busy")).toBe("false"));
    expect(card.querySelector(".city-figure strong")?.textContent).toBe("12,413");
    expect(within(card).getByText("bike and moped thefts registered in the last 12 months")).toBeTruthy();
    expect(within(card).getByText("Down 6.2% on the 12 months before")).toBeTruthy();
    expect(within(card).getByText("December 2025 to November 2026, compared with December 2024 to November 2025.")).toBeTruthy();
    expect(screen.getByText("Source: CBS / Politie, table 47022NED, CC BY 4.0. Updated 17 December 2026.")).toBeTruthy();
    expect(document.documentElement.lang).toBe("en");
  });

  it("renders the Dutch map page at /nl/kaart", async () => {
    visit("/nl/kaart");
    expect(screen.getByRole("heading", { level: 1, name: "Waar fietsen en brommers worden gestolen" })).toBeTruthy();
    const card = await screen.findByRole("region", { name: "Amsterdam, hele stad" });
    await waitFor(() => expect(card.getAttribute("aria-busy")).toBe("false"));
    expect(card.querySelector(".city-figure strong")?.textContent).toBe("12.413");
    expect(within(card).getByText("geregistreerde fiets- en brommerdiefstallen in de afgelopen 12 maanden")).toBeTruthy();
    expect(within(card).getByText("6,2% minder dan in de 12 maanden ervoor")).toBeTruthy();
    expect(within(card).getByText("december 2025 tot en met november 2026, vergeleken met december 2024 tot en met november 2025.")).toBeTruthy();
    expect(document.documentElement.lang).toBe("nl");
  });

  it("redirects / to English by default", () => {
    vi.spyOn(navigator, "languages", "get").mockReturnValue(["pt-BR", "en"]);
    visit("/");
    expect(window.location.pathname).toBe("/en");
  });

  it("redirects / to Dutch when the browser prefers Dutch", () => {
    vi.spyOn(navigator, "languages", "get").mockReturnValue(["nl-NL"]);
    visit("/");
    expect(window.location.pathname).toBe("/nl");
    expect(document.documentElement.lang).toBe("nl");
  });
});

describe("loading and errors", () => {
  it("shows a loading message until the data arrives", async () => {
    visit("/en/map");
    const card = screen.getByRole("region", { name: "Amsterdam, whole city" });
    expect(card.getAttribute("aria-busy")).toBe("true");
    expect(within(card).getByRole("status").textContent).toBe("Loading the theft figures…");
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("Where bikes and mopeds are stolen");
    await screen.findByRole("application");
    expect(screen.queryByText("Loading the theft figures…")).toBeNull();
  });

  it("shows an error with a retry button that loads again", async () => {
    vi.unstubAllGlobals();
    let failing = true;
    const fetch = stubApi((url) => failing && url === "/data/neighbourhoods.json");
    visit("/en/map");
    const alert = await screen.findByRole("alert");
    expect(alert.textContent).toContain("The theft figures could not be loaded.");
    failing = false;
    fireEvent.click(within(alert).getByRole("button", { name: "Try again" }));
    expect(await screen.findByRole("application")).toBeTruthy();
    expect(screen.queryByRole("alert")).toBeNull();
    expect(fetch.mock.calls.filter(([url]) => url === "/data/neighbourhoods.json")).toHaveLength(2);
    expect(fetch.mock.calls.filter(([url]) => url === "/data/summary.json")).toHaveLength(1);
  });
});

describe("map", () => {
  it("colours neighbourhoods by count with a legend that shows the class numbers", async () => {
    visit("/en/map");
    await mapReady();
    const legend = screen.getByRole("figure", { name: "Thefts in the last 12 months" });
    expect(within(legend).getAllByRole("listitem").map((item) => item.textContent)).toEqual(["0 to 7", "8 to 19", "20 to 34", "35 to 59", "60 or more"]);
    const levels = Object.fromEntries(lastMap()?.data.features.map((f) => [f.properties.code, f.properties.level]) ?? []);
    expect(levels).toEqual({ BU0363AA01: 3, BU0363AA02: 1, BU0363AB01: 0, BU0363AD01: 4 });
  });

  it("switches to the rate per 1,000 residents and hatches small neighbourhoods", async () => {
    visit("/en/map");
    await mapReady();
    fireEvent.click(screen.getByRole("radio", { name: "Per 1,000 residents" }));
    const legend = screen.getByRole("figure", { name: "Thefts per 1,000 residents, last 12 months" });
    expect(within(legend).getByText("Fewer than 200 residents, no rate")).toBeTruthy();
    expect(within(legend).getByText(/^0\.0 to /)).toBeTruthy();
    expect(screen.getByText(/Neighbourhoods with fewer than 200 residents are hatched/)).toBeTruthy();
    const stationsplein = lastMap()?.data.features.find((f) => f.properties.code === "BU0363AD01");
    expect(stationsplein?.properties.level).toBe(-1);
  });

  it("opens the panel with the keyboard and closes it with Escape", async () => {
    visit("/en/map");
    const map = await mapReady();
    act(() => map.focus());
    expect(screen.getByText(/Use the arrow keys/).className).toBe("map-instructions");
    fireEvent.keyDown(map, { key: "ArrowRight" });
    expect(screen.getByText("Planciusbuurt-Zuid: 12 thefts")).toBeTruthy();
    fireEvent.keyDown(map, { key: "Enter" });
    const panel = screen.getByRole("region", { name: "Planciusbuurt-Zuid" });
    expect(within(panel).getByText("12 thefts")).toBeTruthy();
    expect(within(panel).getByText("8.0 per 1,000 residents")).toBeTruthy();
    expect(within(panel).getByText("Too few thefts to compare: under 30 in one of the two periods")).toBeTruthy();
    expect(lastMap()?.highlights.map((h) => h.properties)).toEqual([{ code: "BU0363AA02", role: "selected" }]);
    fireEvent.keyDown(map, { key: "Escape" });
    expect(screen.queryByRole("region", { name: "Planciusbuurt-Zuid" })).toBeNull();
    expect(lastMap()?.highlights.map((h) => h.properties)).toEqual([{ code: "BU0363AA02", role: "cursor" }]);
  });

  it("outlines the keyboard cursor and the selected neighbourhood separately", async () => {
    visit("/en/map");
    const map = await mapReady();
    act(() => map.focus());
    fireEvent.keyDown(map, { key: "ArrowRight" });
    expect(lastMap()?.highlights.map((h) => h.properties)).toEqual([{ code: "BU0363AA02", role: "cursor" }]);
    fireEvent.keyDown(map, { key: "Enter" });
    fireEvent.keyDown(map, { key: "ArrowLeft" });
    expect(lastMap()?.highlights.map((h) => h.properties)).toEqual([
      { code: "BU0363AA02", role: "selected" },
      { code: "BU0363AA01", role: "cursor" },
    ]);
    act(() => map.blur());
    expect(lastMap()?.highlights.map((h) => h.properties)).toEqual([{ code: "BU0363AA02", role: "selected" }]);
  });

  it("draws the selection as a black outline with a white edge above every fill", async () => {
    visit("/en/map");
    await mapReady();
    const ids = lastMap()?.layers.map((layer) => layer.id) ?? [];
    for (const fill of ["fill", "no-rate", "borders"]) expect(ids.indexOf("selected-halo")).toBeGreaterThan(ids.indexOf(fill));
    expect(ids.indexOf("selected")).toBeGreaterThan(ids.indexOf("selected-halo"));
    expect(ids.indexOf("cursor")).toBeGreaterThan(ids.indexOf("cursor-halo"));
    const paint = (id: string) => lastMap()?.layers.find((layer) => layer.id === id)?.paint;
    expect(paint("selected")?.["line-color"]).toBe("#111111");
    expect(paint("selected-halo")?.["line-color"]).toBe("#ffffff");
    expect(paint("cursor")?.["line-dasharray"]).toEqual([2, 1]);
    expect(paint("borders")?.["line-color"]).toBe("#ffffff");
    expect(paint("fill")?.["fill-opacity"]).toBe(0.6);
  });

  it("keeps the selection outline in the rate view and on hatched neighbourhoods", async () => {
    visit("/en/map");
    await mapReady();
    fireEvent.click(screen.getByRole("radio", { name: "Per 1,000 residents" }));
    act(() => lastMap()?.handlers.get("click:no-rate")?.({ features: [{ properties: { code: "BU0363AD01" } }] }));
    expect(lastMap()?.highlights.map((h) => h.properties)).toEqual([{ code: "BU0363AD01", role: "selected" }]);
    fireEvent.click(screen.getByRole("button", { name: "Close" }));
    expect(lastMap()?.highlights.filter((h) => h.properties.role === "selected")).toEqual([]);
  });

  it("announces when there is nothing in that direction and zooms with + and -", async () => {
    visit("/en/map");
    const map = await mapReady();
    act(() => map.focus());
    fireEvent.keyDown(map, { key: "ArrowUp" });
    expect(screen.getByText("No more neighbourhoods in that direction.")).toBeTruthy();
    fireEvent.keyDown(map, { key: "+" });
    fireEvent.keyDown(map, { key: "-" });
    expect(lastMap()?.zoomIn).toHaveBeenCalledTimes(1);
    expect(lastMap()?.zoomOut).toHaveBeenCalledTimes(1);
  });

  it("opens the panel on click and shows the Dutch labels", async () => {
    visit("/nl/kaart");
    await mapReady();
    act(() => lastMap()?.handlers.get("click:no-rate")?.({ features: [{ properties: { code: "BU0363AD01" } }] }));
    const panel = screen.getByRole("region", { name: "Stationsplein e.o." });
    expect(within(panel).getByText("94 diefstallen")).toBeTruthy();
    expect(within(panel).getByText("Geen cijfer per 1.000 inwoners: minder dan 200 inwoners")).toBeTruthy();
    expect(within(panel).getByText("Stabiel: minder dan 5% verschil met de 12 maanden ervoor")).toBeTruthy();
    fireEvent.click(within(panel).getByRole("button", { name: "Sluiten" }));
    expect(screen.queryByRole("region", { name: "Stationsplein e.o." })).toBeNull();
    expect(document.activeElement?.getAttribute("role")).toBe("application");
  });

  it("lists every neighbourhood in a table, most thefts first", async () => {
    visit("/en/map");
    await screen.findByRole("application");
    const table = screen.getByRole("table");
    const rows = within(table).getAllByRole("row").slice(1);
    expect(rows.map((row) => within(row).getByRole("rowheader").textContent)).toEqual([
      "Stationsplein e.o.",
      "Planciusbuurt-Noord",
      "Planciusbuurt-Zuid",
      "Westelijke Eilanden",
    ]);
    expect(rows[0]?.textContent).toContain("Under 200 residents");
    expect(rows[1]?.textContent).toContain("Down 33.3%");
  });
});

describe("LanguageSwitch", () => {
  it("exposes both languages with accessible names and marks the active one", () => {
    visit("/en/map");
    const english = screen.getByRole("link", { name: "EN, English" });
    const dutch = screen.getByRole("link", { name: "NL, Nederlands" });
    expect(english.textContent).toBe("EN");
    expect(dutch.textContent).toBe("NL");
    expect(english.getAttribute("aria-current")).toBe("page");
    expect(dutch.getAttribute("aria-current")).toBeNull();
    expect(dutch.getAttribute("href")).toBe("/nl/kaart");
  });

  it("switches language, URL and html lang on click", () => {
    visit("/en/map");
    fireEvent.click(screen.getByRole("link", { name: "NL, Nederlands" }));
    expect(window.location.pathname).toBe("/nl/kaart");
    expect(document.documentElement.lang).toBe("nl");
    expect(screen.getByRole("navigation", { name: "Taal" })).toBeTruthy();
    expect(screen.getByRole("link", { name: "NL, Nederlands" }).getAttribute("aria-current")).toBe("page");
  });

  it("follows browser history", () => {
    visit("/en/map");
    fireEvent.click(screen.getByRole("link", { name: "NL, Nederlands" }));
    window.history.replaceState(null, "", "/en/map");
    fireEvent(window, new PopStateEvent("popstate"));
    expect(screen.getByRole("navigation", { name: "Language" })).toBeTruthy();
    expect(document.documentElement.lang).toBe("en");
  });
});
