import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { App } from "../App.tsx";
import { stubApi } from "../test/api.ts";
import { maps } from "../test/setup.ts";

function visit(path: string) {
  window.history.replaceState(null, "", path);
  return render(<App />);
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

describe("landing page", () => {
  it("introduces the site in English with the city figure", async () => {
    visit("/en");
    expect(screen.getByRole("heading", { level: 1, name: "Where and how often bikes and mopeds are stolen in Amsterdam" })).toBeTruthy();
    expect(await screen.findByText("Official police data · updated 17 December 2026")).toBeTruthy();
    const lead = screen.getByText(/the police registered 12,413 bike and moped thefts in Amsterdam/);
    expect(lead.textContent).toBe("In the last 12 months the police registered 12,413 bike and moped thefts in Amsterdam. Down 6.2% on the 12 months before.");
    expect(screen.getByRole("heading", { level: 2, name: "Where do you want to start?" })).toBeTruthy();
    expect(screen.getByRole("note").textContent).toContain("Many bike thefts are never reported to the police");
    expect(document.title).toBe("Waar Is Mijn Fiets?");
  });

  it("introduces the site in Dutch", async () => {
    visit("/nl");
    expect(screen.getByRole("heading", { level: 1, name: "Waar en hoe vaak er in Amsterdam fietsen en brommers worden gestolen" })).toBeTruthy();
    expect(await screen.findByText("Officiële politiecijfers · bijgewerkt op 17 december 2026")).toBeTruthy();
    expect(screen.getByText(/registreerde de politie 12\.413 fiets- en brommerdiefstallen/).textContent).toContain("6,2% minder dan in de 12 maanden ervoor.");
    expect(screen.getByRole("heading", { level: 2, name: "Waar wil je beginnen?" })).toBeTruthy();
  });

  it("shows a general introduction while the figures load or fail", async () => {
    vi.unstubAllGlobals();
    stubApi((url) => url === "/data/summary.json");
    visit("/en");
    expect(screen.getByText(/Neighbourhoods only, never addresses\./)).toBeTruthy();
    await waitFor(() => expect(screen.getByText("Official police data").textContent).toBe("Official police data"));
    expect(screen.getByRole("link", { name: /See the map/ })).toBeTruthy();
  });

  it("links every entry card to its page", () => {
    visit("/nl");
    const cards = within(screen.getByRole("main")).getAllByRole("link");
    expect(cards.slice(0, 3).map((link) => [link.querySelector("strong")?.textContent, link.getAttribute("href")])).toEqual([
      ["Bekijk de kaart", "/nl/kaart"],
      ["Bekijk de ranglijst", "/nl/ranking"],
      ["Over de data", "/nl/about"],
    ]);
    expect(screen.getByRole("list", { name: "Meer links" })).toBeTruthy();
  });

  it("opens the map from its card and moves focus to the map heading", async () => {
    visit("/en");
    fireEvent.click(screen.getByRole("link", { name: /See the map/ }));
    expect(window.location.pathname).toBe("/en/map");
    expect(document.activeElement).toBe(screen.getByRole("heading", { level: 1, name: "Where bikes and mopeds are stolen" }));
    expect(document.title).toBe("Map | Waar Is Mijn Fiets?");
    expect(await screen.findByRole("application")).toBeTruthy();
  });
});

describe("map route", () => {
  it("uses the Dutch segment and fixes a segment in the other language", () => {
    visit("/nl/map");
    expect(window.location.pathname).toBe("/nl/kaart");
    cleanup();
    visit("/en/kaart");
    expect(window.location.pathname).toBe("/en/map");
    expect(screen.getByRole("heading", { level: 1, name: "Where bikes and mopeds are stolen" })).toBeTruthy();
  });

  it("removes a trailing slash", () => {
    visit("/en/map/");
    expect(window.location.pathname).toBe("/en/map");
  });

  it("switches language on the map and on the landing page", () => {
    visit("/en/map");
    fireEvent.click(screen.getByRole("link", { name: "NL, Nederlands" }));
    expect(window.location.pathname).toBe("/nl/kaart");
    cleanup();
    visit("/nl");
    expect(screen.getByRole("link", { name: "EN, English" }).getAttribute("href")).toBe("/en");
  });

  it("shows the landing page for an unknown page", () => {
    visit("/en/unknown");
    expect(screen.getByRole("heading", { level: 1, name: "Where and how often bikes and mopeds are stolen in Amsterdam" })).toBeTruthy();
  });
});

describe("site header", () => {
  it("links the site name to the landing page and marks it as current there", () => {
    visit("/en");
    const name = screen.getByRole("link", { name: "Waar Is Mijn Fiets?, home" });
    expect(name.getAttribute("href")).toBe("/en");
    expect(name.textContent).toBe("Waar Is Mijn Fiets?");
    expect(name.querySelector("svg")?.getAttribute("aria-hidden")).toBe("true");
    expect(name.getAttribute("aria-current")).toBe("page");
    const nav = screen.getByRole("navigation", { name: "Main" });
    expect(within(nav).queryByRole("link", { current: "page" })).toBeNull();
  });

  it("marks only the active page in the navigation", () => {
    visit("/nl/kaart");
    const nav = screen.getByRole("navigation", { name: "Hoofdmenu" });
    expect(within(nav).getByRole("link", { current: "page" }).textContent).toBe("Kaart");
    expect(within(nav).getByRole("link", { name: "Kaart" }).getAttribute("href")).toBe("/nl/kaart");
    expect(screen.getByRole("link", { name: "Waar Is Mijn Fiets?, startpagina" }).getAttribute("aria-current")).toBeNull();
    fireEvent.click(screen.getByRole("link", { name: "Waar Is Mijn Fiets?, startpagina" }));
    expect(window.location.pathname).toBe("/nl");
    expect(document.activeElement).toBe(screen.getByRole("heading", { level: 1 }));
  });
});

describe("site footer", () => {
  it("lists the source, licence and links", () => {
    visit("/en/ranking");
    const footer = screen.getByRole("contentinfo");
    expect(within(footer).getByRole("heading", { level: 2, name: "Data" })).toBeTruthy();
    expect(within(footer).getByRole("link", { name: "Police data table 47022NED" }).getAttribute("href")).toBe("https://data.politie.nl/#/Politie/nl/dataset/47022NED/table");
    expect(within(footer).getByRole("link", { name: "CC BY 4.0 licence" }).getAttribute("href")).toBe("https://creativecommons.org/licenses/by/4.0/");
    expect(within(footer).getByRole("link", { name: "Source code on GitHub" }).getAttribute("href")).toBe("https://github.com/moraesvictor/waar-is-mijn-fiets");
  });
});

describe("about page sections", () => {
  it("shows the key facts, both series notes and the sources in English", async () => {
    visit("/en/about");
    const facts = screen.getByRole("region", { name: "Key facts" });
    await within(facts).findByText("17 December 2026");
    const terms = within(facts)
      .getAllByRole("term")
      .map((term) => term.textContent);
    expect(terms).toEqual(["Source", "Category", "Licence", "Last update", "Monthly figures", "Rate per 1,000 residents", "Change label"]);
    expect(within(facts).getByText("Hidden under 200 residents")).toBeTruthy();
    expect(within(facts).getByText("Needs 30 or more thefts in each 12 month period. Under 5% it is stable.")).toBeTruthy();
    expect(within(facts).getByText("January 2012 to November 2026")).toBeTruthy();
    const notes = within(screen.getByRole("region", { name: "Breaks in the series" })).getAllByRole("note");
    expect(notes.map((note) => note.querySelector("strong")?.textContent)).toEqual(["July 2018:", "2020 and 2021:"]);
    const sourcesList = within(screen.getByRole("region", { name: "Sources and links" })).getAllByRole("link");
    expect(sourcesList).toHaveLength(10);
    expect(within(screen.getByRole("region", { name: "Sources and links" })).getByRole("link", { name: "Open data / API" }).getAttribute("href")).toBe("https://waar-is-mijn-fiets-bff.onrender.com");
    expect(sourcesList.every((link) => link.getAttribute("href")?.startsWith("https://"))).toBe(true);
  });

  it("shows the same sections in Dutch", async () => {
    visit("/nl/about");
    const facts = screen.getByRole("region", { name: "In het kort" });
    await within(facts).findByText("17 december 2026");
    expect(within(facts).getByText("Niet getoond onder 200 inwoners")).toBeTruthy();
    expect(within(facts).getByText("Vanaf 30 diefstallen in elke periode van 12 maanden. Onder 5% heet het stabiel.")).toBeTruthy();
    const notes = within(screen.getByRole("region", { name: "Breuken in de reeks" })).getAllByRole("note");
    expect(notes.map((note) => note.querySelector("strong")?.textContent)).toEqual(["Juli 2018:", "2020 en 2021:"]);
    expect(screen.getByRole("region", { name: "Bronnen en links" })).toBeTruthy();
  });
});
