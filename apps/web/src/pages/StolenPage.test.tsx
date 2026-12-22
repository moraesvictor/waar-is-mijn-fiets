import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { App } from "../App.tsx";
import { locales } from "../i18n/locales.ts";
import { stolenMessages } from "../i18n/stolenText.ts";
import { routeFromPath, routePath } from "../router.ts";
import { stubApi } from "../test/api.ts";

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
});

function stepList(region: HTMLElement): HTMLElement {
  const list = region.querySelector("ol");
  if (!list) throw new Error("no ordered list");
  return list;
}

const stepTitles = (list: HTMLElement) =>
  within(list)
    .getAllByRole("heading", { level: 3 })
    .map((heading) => heading.textContent);

describe("stolen bike guide", () => {
  it("shows the five steps in order in English", () => {
    visit("/en/stolen");
    expect(screen.getByRole("heading", { level: 1, name: "My bike was stolen, now what?" })).toBeTruthy();
    expect(document.title).toBe("My bike was stolen | Waar Is Mijn Fiets?");
    const list = stepList(screen.getByRole("region", { name: "What to do, step by step" }));
    expect(stepTitles(list)).toEqual([
      "Check that the city did not remove it",
      "Collect the details",
      "Report the theft to the police",
      "Check the stolen bike register",
      "Tell your insurer",
    ]);
    expect(within(list).getAllByText("Moped or scooter:")).toHaveLength(5);
  });

  it("shows the same steps in Dutch", () => {
    visit("/nl/gestolen");
    expect(screen.getByRole("heading", { level: 1, name: "Mijn fiets is gestolen, wat nu?" })).toBeTruthy();
    expect(document.title).toBe("Mijn fiets is gestolen | Waar Is Mijn Fiets?");
    const list = stepList(screen.getByRole("region", { name: "Wat je kunt doen, stap voor stap" }));
    expect(stepTitles(list)).toEqual([
      "Kijk of de gemeente je fiets heeft weggehaald",
      "Verzamel de gegevens",
      "Doe aangifte bij de politie",
      "Controleer het Fietsdiefstalregister",
      "Meld het bij je verzekeraar",
    ]);
  });

  it("names the official site and the language of every external link", () => {
    visit("/en/stolen");
    const links = within(screen.getByRole("main")).getAllByRole("link");
    const external = links.filter((link) => link.getAttribute("href")?.startsWith("https://"));
    expect(external).toHaveLength(17);
    const hosts = ["politie.nl", "rdw.nl", "amsterdam.nl", "rijksoverheid.nl", "verlorenofgevonden.nl", "ns.nl"];
    for (const link of external) {
      const { hostname } = new URL(link.getAttribute("href") ?? "");
      const host = hosts.find((name) => hostname === name || hostname.endsWith(`.${name}`));
      expect(host).toBeTruthy();
      expect(link.textContent).toContain(host);
      expect(link.textContent?.includes("in Dutch")).toBe(link.getAttribute("hreflang") === "nl");
      expect(link.querySelector('[data-icon="external"]')).toBeTruthy();
    }
    expect(screen.getByRole("link", { name: /Call the police: 0900-8844/ }).getAttribute("href")).toBe("tel:0900-8844");
  });

  it("points to the city page in the language of the site", () => {
    visit("/nl/gestolen");
    expect(screen.getByRole("link", { name: /Je fiets ophalen bij het depot/ }).getAttribute("href")).toBe("https://www.amsterdam.nl/verkeer-vervoer/fiets/fiets-ophalen-fietsdepot/");
    cleanup();
    visit("/en/stolen");
    expect(screen.getByRole("link", { name: /Collect your bike from the depot/ }).getAttribute("href")).toBe("https://www.amsterdam.nl/en/traffic-transport/bicycle-removed/");
  });

  it.each([
    ["/en/stolen", "Where and how to park", "Find a bike park", "https://www.ns.nl/en/bicycle-storage"],
    ["/nl/gestolen", "Waar en hoe je parkeert", "Vind een fietsenstalling", "https://www.ns.nl/fietsenstallingen"],
  ])("lists the official bike park pages on %s", (path, region, heading, station) => {
    visit(path);
    const section = within(screen.getByRole("region", { name: region }));
    expect(section.getByRole("heading", { level: 3, name: heading })).toBeTruthy();
    expect(section.getAllByRole("link").map((link) => link.getAttribute("href"))).toEqual([
      "https://kaart.amsterdam.nl/fietsparkeren",
      "https://www.amsterdam.nl/fietsenstallingen",
      station,
    ]);
  });

  it("translates the route when the language changes", () => {
    expect(routePath("en", "stolen")).toBe("/en/stolen");
    expect(routePath("nl", "stolen")).toBe("/nl/gestolen");
    expect(routeFromPath("/nl/gestolen")).toBe("stolen");
    visit("/en/stolen");
    fireEvent.click(screen.getByRole("link", { name: "NL, Nederlands" }));
    expect(window.location.pathname).toBe("/nl/gestolen");
    cleanup();
    visit("/nl/stolen");
    expect(window.location.pathname).toBe("/nl/gestolen");
  });

  it.each([
    ["/en", /My bike was stolen, now what\?/, "/en/stolen"],
    ["/nl", /Mijn fiets is gestolen, wat nu\?/, "/nl/gestolen"],
  ])("opens from the landing page %s and moves focus to the heading", (path, name, target) => {
    visit(path);
    fireEvent.click(within(screen.getByRole("main")).getByRole("link", { name }));
    expect(window.location.pathname).toBe(target);
    expect(document.activeElement).toBe(screen.getByRole("heading", { level: 1 }));
  });

  it("is linked from the footer and from a neighbourhood", async () => {
    visit("/en/neighbourhood/BU0363AA01");
    expect((await screen.findByRole("link", { name: "Bike or moped stolen? See what to do" })).getAttribute("href")).toBe("/en/stolen");
    expect(within(screen.getByRole("contentinfo")).getByRole("link", { name: "My bike was stolen" }).getAttribute("href")).toBe("/en/stolen");
    cleanup();
    visit("/nl/buurt/BU0363AA01");
    expect((await screen.findByRole("link", { name: "Fiets of brommer gestolen? Bekijk wat je kunt doen" })).getAttribute("href")).toBe("/nl/gestolen");
  });

  it("has the same texts in both languages, without long dashes", () => {
    expect(Object.keys(stolenMessages.nl).sort()).toEqual(Object.keys(stolenMessages.en).sort());
    for (const locale of locales) {
      for (const value of Object.values(stolenMessages[locale])) {
        expect(value.trim()).not.toBe("");
        expect(value).not.toMatch(/[\u2013\u2014]/);
      }
    }
  });
});
