import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { App } from "../App.tsx";
import { stubApi } from "../test/api.ts";
import { maps } from "../test/setup.ts";

function visit(path: string) {
  window.history.replaceState(null, "", path);
  return render(<App />);
}

const fact = (name: string) => screen.getByRole("region", { name });

function setNavigator(key: string, value: unknown) {
  Object.defineProperty(navigator, key, { value, configurable: true });
}

beforeEach(() => {
  stubApi();
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  maps.length = 0;
  for (const key of ["share", "clipboard"]) Reflect.deleteProperty(navigator, key);
});

describe("neighbourhood page", () => {
  it("shows summary cards with counts, exact dates, change badge, rate, city share and rank", async () => {
    visit("/en/neighbourhood/BU0363AA01");
    expect(await screen.findByRole("heading", { level: 1, name: "Planciusbuurt-Noord" })).toBeTruthy();
    await waitFor(() => expect(document.title).toBe("Planciusbuurt-Noord: bike and moped theft | Waar Is Mijn Fiets?"));
    expect(screen.getByText(/District Haarlemmerbuurt/).textContent).toBe("District Haarlemmerbuurt · 325 residents");
    const last = fact("Last 12 months");
    expect(within(last).getByText("40 thefts")).toBeTruthy();
    expect(within(last).getByText("1 December 2025 to 30 November 2026")).toBeTruthy();
    expect(within(last).getByText("The 12 months before: 60 thefts")).toBeTruthy();
    expect(within(last).getByText("1 December 2024 to 30 November 2025")).toBeTruthy();
    const badge = last.querySelector(".change-badge");
    expect(badge?.textContent?.trim()).toBe("Down 33.3%");
    expect(badge?.getAttribute("data-trend")).toBe("down");
    expect(badge?.querySelector('[data-icon="arrow-down"]')).toBeTruthy();
    expect(within(last).getByText("compared with the 12 months before")).toBeTruthy();
    expect(last.classList.contains("fact-highlight")).toBe(true);
    expect(within(fact("Per 1,000 residents")).getByText("123.1")).toBeTruthy();
    expect(within(fact("Per 1,000 residents")).getByText("Amsterdam as a whole: 2,938.0 per 1,000 residents")).toBeTruthy();
    expect(within(fact("Compared with Amsterdam")).getByText("0.3%")).toBeTruthy();
    expect(within(fact("Compared with Amsterdam")).getByText("of all 12,413 thefts in Amsterdam")).toBeTruthy();
    expect(within(fact("Rank by number of thefts")).getByText("2nd")).toBeTruthy();
    expect(within(fact("Rank by number of thefts")).getByText("of 4 neighbourhoods")).toBeTruthy();
    expect(screen.getByRole("link", { name: "Back to the map" }).getAttribute("href")).toBe("/en/map?buurt=BU0363AA01");
  });

  it("shows only the numbers when there are too few thefts to compare", async () => {
    visit("/en/neighbourhood/BU0363AA02");
    await screen.findByRole("heading", { level: 1, name: "Planciusbuurt-Zuid" });
    const last = fact("Last 12 months");
    expect(within(last).getByText("Too few thefts to compare: under 30 in one of the two periods").className).toBe("change-muted");
    expect(last.querySelector(".change-badge")).toBeNull();
    expect(within(last).getByText("12 thefts")).toBeTruthy();
  });

  it("explains a hidden rate and ranks by count", async () => {
    visit("/en/neighbourhood/BU0363AD01");
    await screen.findByRole("heading", { level: 1, name: "Stationsplein e.o." });
    expect(within(fact("Per 1,000 residents")).getByText("No rate: fewer than 200 residents")).toBeTruthy();
    expect(within(fact("Rank by number of thefts")).getByText("1st")).toBeTruthy();
    const badge = fact("Last 12 months").querySelector(".change-badge");
    expect(badge?.textContent?.trim()).toBe("Stable");
    expect(within(fact("Last 12 months")).getByText("Less than 5% change on the 12 months before")).toBeTruthy();
  });

  it("draws the monthly chart with a text summary, notes and a table toggle", async () => {
    visit("/en/neighbourhood/BU0363AA01");
    const chart = await screen.findByRole("img", { name: /^Line chart of bike and moped thefts per month in Planciusbuurt-Noord, January 2012 to November 2026/ });
    expect(chart.querySelector(".trend-line")?.getAttribute("d")?.split("L")).toHaveLength(179);
    expect(screen.getByRole("heading", { level: 2, name: "Thefts per month since January 2012" })).toBeTruthy();
    expect(screen.getByText("Most in one month: 25 thefts in October 2018. Busiest full year: 2018, with 64 thefts. Quietest full year: 2020, with 12 thefts.")).toBeTruthy();
    const notes = screen.getByRole("list", { name: "Notes on the chart" });
    expect(within(notes).getAllByRole("listitem").map((item) => item.textContent?.trim().slice(0, 9))).toEqual(["July 2018", "2020 and "]);
    expect(within(notes).getAllByRole("listitem").every((item) => item.classList.contains("callout"))).toBe(true);
    expect(screen.queryByRole("table")).toBeNull();
    const toggle = screen.getByRole("button", { name: "Show as table" });
    expect(toggle.getAttribute("aria-expanded")).toBe("false");
    fireEvent.click(toggle);
    expect(toggle.getAttribute("aria-expanded")).toBe("true");
    expect(toggle.textContent?.trim()).toBe("Hide table");
    expect(toggle.querySelector('[data-icon="chart"]')).toBeTruthy();
    const table = screen.getByRole("table", { name: "Bike and moped thefts per month in Planciusbuurt-Noord. The last 12 months are in bold." });
    const header = within(table).getAllByRole("columnheader").map((cell) => cell.textContent);
    expect(header).toEqual(["Year", "Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sept", "Oct", "Nov", "Dec", "Total"]);
    const rows = within(table).getAllByRole("row").slice(1);
    expect(rows).toHaveLength(15);
    expect(within(rows[6] as HTMLElement).getAllByRole("cell").map((cell) => cell.textContent)).toEqual(["2", "3", "4", "5", "2", "3", "4", "5", "2", "25", "4", "5", "64"]);
    const current = within(rows[14] as HTMLElement).getAllByRole("cell");
    expect(current.at(-2)?.textContent).toBe("");
    expect(current.at(-1)?.textContent).toBe("37");
    expect(table.querySelectorAll("td.recent")).toHaveLength(12);
  });

  it("renders in Dutch at /nl/buurt with Dutch numbers and dates", async () => {
    visit("/nl/buurt/BU0363AA01");
    await screen.findByRole("heading", { level: 1, name: "Planciusbuurt-Noord" });
    await waitFor(() => expect(document.title).toBe("Planciusbuurt-Noord: fiets- en brommerdiefstal | Waar Is Mijn Fiets?"));
    expect(within(fact("Afgelopen 12 maanden")).getByText("1 december 2025 tot en met 30 november 2026")).toBeTruthy();
    expect(within(fact("Plaats op aantal diefstallen")).getByText("2e")).toBeTruthy();
    expect(within(fact("Plaats op aantal diefstallen")).getByText("van 4 buurten")).toBeTruthy();
    expect(fact("Afgelopen 12 maanden").querySelector(".change-badge")?.textContent?.trim()).toBe("33,3% minder");
    expect(screen.getByRole("link", { name: "Bekijk op de kaart" }).getAttribute("href")).toBe("/nl/kaart?buurt=BU0363AA01");
    expect(screen.getByRole("button", { name: "Delen" })).toBeTruthy();
    expect(screen.getByRole("link", { name: "EN, English" }).getAttribute("href")).toBe("/en/neighbourhood/BU0363AA01");
  });

  it("links to the map and shares the page from the footer actions", async () => {
    const writeText = vi.fn(async () => undefined);
    setNavigator("clipboard", { writeText });
    visit("/en/neighbourhood/BU0363AA01");
    await screen.findByRole("heading", { level: 1, name: "Planciusbuurt-Noord" });
    const actions = screen.getByRole("group", { name: "Actions" });
    const map = within(actions).getByRole("link", { name: "See on the map" });
    expect(map.getAttribute("href")).toBe("/en/map?buurt=BU0363AA01");
    fireEvent.click(within(actions).getByRole("button", { name: "Share" }));
    await waitFor(() => expect(screen.getByText("Link copied").getAttribute("role")).toBe("status"));
    expect(writeText).toHaveBeenCalledWith(window.location.href);
    fireEvent.click(map);
    expect(window.location.pathname).toBe("/en/map");
  });

  it("uses the share sheet with the neighbourhood title when there is one", async () => {
    const share = vi.fn(async () => undefined);
    setNavigator("share", share);
    visit("/en/neighbourhood/BU0363AA01");
    await screen.findByRole("heading", { level: 1, name: "Planciusbuurt-Noord" });
    fireEvent.click(screen.getByRole("button", { name: "Share" }));
    await waitFor(() => expect(share).toHaveBeenCalledWith({ title: "Planciusbuurt-Noord: bike and moped theft", url: window.location.href }));
  });

  it("moves to the canonical segment for the language", async () => {
    visit("/en/buurt/BU0363AA01");
    expect(window.location.pathname).toBe("/en/neighbourhood/BU0363AA01");
    expect(await screen.findByRole("heading", { level: 1, name: "Planciusbuurt-Noord" })).toBeTruthy();
  });

  it("shows not found for an invalid code without asking the server", async () => {
    const fetch = vi.mocked(globalThis.fetch);
    visit("/en/neighbourhood/nope");
    expect(screen.getByRole("heading", { level: 1, name: "Neighbourhood not found" })).toBeTruthy();
    expect(screen.getByText("There is no Amsterdam neighbourhood with the code nope. Pick one on the map instead.")).toBeTruthy();
    expect(document.title).toBe("Neighbourhood not found | Waar Is Mijn Fiets?");
    expect(fetch.mock.calls.filter(([url]) => String(url).includes("/series"))).toHaveLength(0);
  });

  it("shows not found for a valid code that does not exist", async () => {
    visit("/nl/buurt/BU0363ZZ99");
    expect(await screen.findByRole("heading", { level: 1, name: "Buurt niet gevonden" })).toBeTruthy();
  });

  it("shows loading and then an error with a retry for the chart", async () => {
    vi.unstubAllGlobals();
    let failing = true;
    stubApi((url) => failing && url.startsWith("/data/series/"));
    visit("/en/neighbourhood/BU0363AA01");
    expect(screen.getByRole("status").textContent).toBe("Loading the neighbourhood…");
    const alert = await screen.findByRole("alert");
    failing = false;
    fireEvent.click(within(alert).getByRole("button", { name: "Try again" }));
    expect(await screen.findByRole("img", { name: /^Line chart/ })).toBeTruthy();
  });

  it("opens from the map panel and goes back to the map", async () => {
    visit("/en/map");
    const map = await screen.findByRole("application");
    await waitFor(() => expect(map.getAttribute("aria-busy")).toBe("false"));
    act(() => maps.at(-1)?.handlers.get("click:fill")?.({ features: [{ properties: { code: "BU0363AA01" } }] }));
    const panel = screen.getByRole("region", { name: "Planciusbuurt-Noord" });
    const link = within(panel).getByRole("link", { name: "See details" });
    expect(link.getAttribute("href")).toBe("/en/neighbourhood/BU0363AA01");
    fireEvent.click(link);
    expect(window.location.pathname).toBe("/en/neighbourhood/BU0363AA01");
    const heading = await screen.findByRole("heading", { level: 1, name: "Planciusbuurt-Noord" });
    expect(document.activeElement).toBe(heading);
    fireEvent.click(screen.getByRole("link", { name: "Back to the map" }));
    expect(window.location.pathname).toBe("/en/map");
    expect(window.location.search).toBe("?buurt=BU0363AA01");
    expect(document.title).toBe("Map | Waar Is Mijn Fiets?");
    expect(await screen.findByRole("application")).toBeTruthy();
    expect(await screen.findByRole("region", { name: "Planciusbuurt-Noord" })).toBeTruthy();
  });
});
