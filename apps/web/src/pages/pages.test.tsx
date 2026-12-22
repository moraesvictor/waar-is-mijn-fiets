import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { App } from "../App.tsx";
import { stubApi } from "../test/api.ts";
import { maps } from "../test/setup.ts";

function visit(path: string) {
  window.history.replaceState(null, "", path);
  return render(<App />);
}

const rowNames = () =>
  within(screen.getByRole("table"))
    .getAllByRole("rowheader")
    .map((cell) => cell.textContent);

const header = (name: string) => screen.getByRole("button", { name }).closest("th");

beforeEach(() => {
  stubApi();
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  maps.length = 0;
});

describe("ranking page", () => {
  it("shows every neighbourhood at once, most thefts first, with both periods", async () => {
    visit("/en/ranking");
    expect(screen.getByRole("heading", { level: 1, name: "Bike and moped theft ranking by neighbourhood" })).toBeTruthy();
    expect(screen.getByRole("status").textContent).toBe("Loading the theft figures…");
    await screen.findByRole("table");
    expect(rowNames()).toEqual(["Stationsplein e.o.", "Planciusbuurt-Noord", "Planciusbuurt-Zuid", "Westelijke Eilanden"]);
    expect(screen.getByText("Last 12 months: December 2025 to November 2026")).toBeTruthy();
    expect(screen.getByText("Previous 12 months: December 2024 to November 2025")).toBeTruthy();
    expect(screen.getByRole("status").textContent).toBe("Showing all 4 neighbourhoods.");
    expect(document.title).toBe("Ranking | Waar Is Mijn Fiets?");

    const rows = within(screen.getByRole("table")).getAllByRole("row");
    expect(rows[1]?.textContent).toContain("Burgwallen-Nieuwe Zijde");
    expect(rows[1]?.textContent).toContain("Not shown: under 200 residents");
    expect(rows[1]?.querySelector(".change-badge")?.textContent?.trim()).toBe("Stable");
    const down = rows[2]?.querySelector(".change-badge");
    expect(down?.textContent?.trim()).toBe("Down 33.3%");
    expect(down?.querySelector('[data-icon="arrow-down"]')).toBeTruthy();
    expect(rows[3]?.querySelector(".change-badge")).toBeNull();
    expect(rows[3]?.querySelector(".change-muted")?.textContent).toBe("Too few to compare");
    expect(screen.getByRole("note").textContent).toContain("A change is only labelled when both periods have at least 30 thefts");
    expect(screen.getByRole("link", { name: "See on the map" }).getAttribute("href")).toBe("/en/map");
    expect(screen.getByRole("link", { name: "Planciusbuurt-Noord" }).getAttribute("href")).toBe("/en/neighbourhood/BU0363AA01");
  });

  it("sorts with the column buttons and exposes aria-sort", async () => {
    visit("/en/ranking");
    await screen.findByRole("table");
    expect(header("Last 12 months")?.getAttribute("aria-sort")).toBe("descending");
    expect(header("Per 1,000 residents")?.getAttribute("aria-sort")).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "Per 1,000 residents" }));
    expect(header("Per 1,000 residents")?.getAttribute("aria-sort")).toBe("descending");
    expect(header("Last 12 months")?.getAttribute("aria-sort")).toBeNull();
    expect(rowNames()).toEqual(["Planciusbuurt-Noord", "Planciusbuurt-Zuid", "Westelijke Eilanden", "Stationsplein e.o."]);
    expect(screen.getByRole("table").querySelector("caption")?.textContent).toContain("sorted by per 1,000 residents, descending");

    fireEvent.click(screen.getByRole("button", { name: "Per 1,000 residents" }));
    expect(header("Per 1,000 residents")?.getAttribute("aria-sort")).toBe("ascending");
    expect(rowNames()).toEqual(["Westelijke Eilanden", "Planciusbuurt-Zuid", "Planciusbuurt-Noord", "Stationsplein e.o."]);

    fireEvent.click(screen.getByRole("button", { name: "Neighbourhood" }));
    expect(header("Neighbourhood")?.getAttribute("aria-sort")).toBe("ascending");
    expect(rowNames()[0]).toBe("Planciusbuurt-Noord");
  });

  it("sorts with the quick sort chips and keeps them in step with the headers", async () => {
    visit("/en/ranking");
    await screen.findByRole("table");
    const presets = screen.getByRole("group", { name: "Quick sort" });
    expect(within(presets).getByRole("radio", { name: "Most thefts" })).toHaveProperty("checked", true);

    fireEvent.click(within(presets).getByRole("radio", { name: "Highest per 1,000 residents" }));
    expect(header("Per 1,000 residents")?.getAttribute("aria-sort")).toBe("descending");
    expect(rowNames()).toEqual(["Planciusbuurt-Noord", "Planciusbuurt-Zuid", "Westelijke Eilanden", "Stationsplein e.o."]);

    fireEvent.click(within(presets).getByRole("radio", { name: "Biggest drop" }));
    expect(header("Change")?.getAttribute("aria-sort")).toBe("ascending");
    expect(rowNames()[0]).toBe("Planciusbuurt-Noord");

    fireEvent.click(screen.getByRole("button", { name: "Neighbourhood" }));
    expect(within(presets).getAllByRole("radio").some((radio) => (radio as HTMLInputElement).checked)).toBe(false);
  });

  it("clears the search with the clear button and returns focus to the field", async () => {
    visit("/en/ranking");
    await screen.findByRole("table");
    const search = screen.getByRole("searchbox", { name: "Search by neighbourhood or district" });
    expect(screen.queryByRole("button", { name: "Clear search" })).toBeNull();
    fireEvent.change(search, { target: { value: "jordaan" } });
    expect(rowNames()).toEqual(["Westelijke Eilanden"]);
    fireEvent.click(screen.getByRole("button", { name: "Clear search" }));
    expect((search as HTMLInputElement).value).toBe("");
    expect(document.activeElement).toBe(search);
    expect(rowNames()).toHaveLength(4);
    expect(screen.getByRole("status").textContent).toBe("Showing all 4 neighbourhoods.");
    expect(screen.queryByRole("button", { name: "Clear search" })).toBeNull();
  });

  it("filters by neighbourhood or district name without caring about diacritics", async () => {
    visit("/en/ranking");
    await screen.findByRole("table");
    const search = screen.getByRole("searchbox", { name: "Search by neighbourhood or district" });

    fireEvent.change(search, { target: { value: "plancíus" } });
    expect(rowNames()).toEqual(["Planciusbuurt-Noord", "Planciusbuurt-Zuid"]);
    expect(screen.getByRole("status").textContent).toBe("2 of 4 neighbourhoods match “plancíus”.");

    fireEvent.change(search, { target: { value: "JORDAAN" } });
    expect(rowNames()).toEqual(["Westelijke Eilanden"]);

    fireEvent.change(search, { target: { value: "zuidas" } });
    expect(screen.queryByRole("table")).toBeNull();
    expect(screen.getByRole("status").textContent).toBe("No neighbourhood or district matches “zuidas”.");
  });

  it("speaks Dutch at /nl/ranking", async () => {
    visit("/nl/ranking");
    await screen.findByRole("table");
    expect(screen.getByRole("heading", { level: 1, name: "Ranglijst van fiets- en brommerdiefstal per buurt" })).toBeTruthy();
    expect(screen.getByText("Afgelopen 12 maanden: december 2025 tot en met november 2026")).toBeTruthy();
    expect(header("Per 1.000 inwoners")).toBeTruthy();
    expect(screen.getByRole("searchbox", { name: "Zoek op buurt of wijk" })).toBeTruthy();
    expect(screen.getByRole("link", { name: "Planciusbuurt-Noord" }).getAttribute("href")).toBe("/nl/buurt/BU0363AA01");
    expect(document.title).toBe("Ranglijst | Waar Is Mijn Fiets?");
  });

  it("shows an error with a retry button", async () => {
    vi.unstubAllGlobals();
    let failing = true;
    stubApi((url) => failing && url === "/data/neighbourhoods.json");
    visit("/en/ranking");
    const alert = await screen.findByRole("alert");
    failing = false;
    fireEvent.click(within(alert).getByRole("button", { name: "Try again" }));
    expect(await screen.findByRole("table")).toBeTruthy();
  });
});

describe("about page", () => {
  it("explains the data in English with the update date and sources", async () => {
    visit("/en/about");
    expect(screen.getByRole("heading", { level: 1, name: "About the data" })).toBeTruthy();
    expect(await screen.findByText("Last update of the source table: 17 December 2026. Monthly figures from January 2012 to November 2026.")).toBeTruthy();
    for (const heading of ["Source", "Licence", "What counts as bike and moped theft", "Only reported thefts", "Breaks in the series", "Map", "Open source"]) {
      expect(screen.getByRole("heading", { level: 2, name: heading })).toBeTruthy();
    }
    expect(screen.getByText(/fewer than 200 residents/)).toBeTruthy();
    expect(screen.getByText(/at least 30 thefts/)).toBeTruthy();
    const main = screen.getByRole("main");
    expect(within(main).getByRole("link", { name: "Source code on GitHub" }).getAttribute("href")).toBe("https://github.com/moraesvictor/waar-is-mijn-fiets");
    expect(within(main).getByRole("link", { name: "CC BY 4.0 licence" }).getAttribute("href")).toBe("https://creativecommons.org/licenses/by/4.0/");
    expect(document.title).toBe("About the data | Waar Is Mijn Fiets?");
  });

  it("explains the data in Dutch", async () => {
    visit("/nl/about");
    expect(screen.getByRole("heading", { level: 1, name: "Over de data" })).toBeTruthy();
    expect(await screen.findByText("De brontabel is voor het laatst bijgewerkt op 17 december 2026. Maandcijfers van januari 2012 tot en met november 2026.")).toBeTruthy();
    expect(screen.getByRole("heading", { level: 2, name: "Alleen geregistreerde diefstallen" })).toBeTruthy();
    expect(screen.getByText(/fiets- en brommerdiefstal\./)).toBeTruthy();
    expect(document.title).toBe("Over de data | Waar Is Mijn Fiets?");
  });

  it("keeps the page readable when the update date fails", async () => {
    vi.unstubAllGlobals();
    stubApi((url) => url === "/data/summary.json");
    visit("/en/about");
    expect((await screen.findByRole("alert")).textContent).toContain("The date of the last update could not be loaded.");
    expect(screen.getByRole("heading", { level: 2, name: "Source" })).toBeTruthy();
  });
});

describe("site navigation", () => {
  it("marks the active page and moves between pages", async () => {
    visit("/en/map");
    const nav = screen.getByRole("navigation", { name: "Main" });
    expect(within(nav).getByRole("link", { name: "Map" }).getAttribute("aria-current")).toBe("page");
    expect(within(nav).getByRole("link", { name: "Ranking" }).getAttribute("aria-current")).toBeNull();
    expect(document.title).toBe("Map | Waar Is Mijn Fiets?");

    fireEvent.click(within(nav).getByRole("link", { name: "Ranking" }));
    expect(window.location.pathname).toBe("/en/ranking");
    expect(within(nav).getByRole("link", { name: "Ranking" }).getAttribute("aria-current")).toBe("page");
    expect(within(nav).getByRole("link", { name: "Map" }).getAttribute("aria-current")).toBeNull();
    expect(document.activeElement).toBe(screen.getByRole("heading", { level: 1, name: "Bike and moped theft ranking by neighbourhood" }));
    await screen.findByRole("table");

    fireEvent.click(within(nav).getByRole("link", { name: "About" }));
    expect(window.location.pathname).toBe("/en/about");
    expect(within(nav).getByRole("link", { name: "About" }).getAttribute("aria-current")).toBe("page");
  });

  it("keeps the page when switching language and shows Dutch labels", () => {
    visit("/en/ranking");
    fireEvent.click(screen.getByRole("link", { name: "NL, Nederlands" }));
    expect(window.location.pathname).toBe("/nl/ranking");
    const nav = screen.getByRole("navigation", { name: "Hoofdmenu" });
    expect(
      within(nav)
        .getAllByRole("link")
        .map((link) => link.textContent),
    ).toEqual(["Kaart", "Ranglijst", "Over"]);
    expect(within(nav).getByRole("link", { name: "Ranglijst" }).getAttribute("aria-current")).toBe("page");
  });

  it("opens a neighbourhood from the ranking and keeps it across a language switch", async () => {
    visit("/nl/ranking");
    await screen.findByRole("table");
    expect(document.activeElement?.tagName).toBe("BODY");
    fireEvent.click(screen.getByRole("link", { name: "Planciusbuurt-Noord" }));
    expect(window.location.pathname).toBe("/nl/buurt/BU0363AA01");
    const heading = await screen.findByRole("heading", { level: 1, name: "Planciusbuurt-Noord" });
    expect(document.activeElement).toBe(heading);
    await waitFor(() => expect(document.title).toBe("Planciusbuurt-Noord: fiets- en brommerdiefstal | Waar Is Mijn Fiets?"));
    const nav = screen.getByRole("navigation", { name: "Hoofdmenu" });
    expect(within(nav).queryByRole("link", { current: "page" })).toBeNull();

    fireEvent.click(screen.getByRole("link", { name: "EN, English" }));
    expect(window.location.pathname).toBe("/en/neighbourhood/BU0363AA01");
    expect(document.title).toBe("Planciusbuurt-Noord: bike and moped theft | Waar Is Mijn Fiets?");
    expect(document.activeElement).toBe(screen.getByRole("heading", { level: 1, name: "Planciusbuurt-Noord" }));
  });

  it("shows the source and licence in the footer and links the map table to the ranking", async () => {
    visit("/en/map");
    const footer = screen.getByRole("contentinfo");
    expect(footer.textContent).toContain("Data: CBS / Politie, table 47022NED, licence CC BY 4.0.");
    expect(within(footer).getByRole("link", { name: "About the data" }).getAttribute("href")).toBe("/en/about");
    expect((await screen.findByRole("link", { name: "See full ranking" })).getAttribute("href")).toBe("/en/ranking");
  });
});
