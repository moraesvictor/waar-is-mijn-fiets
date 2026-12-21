import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { App } from "../App.tsx";
import { seenColour } from "../map/scale.ts";
import { stubApi } from "../test/api.ts";
import { geolocations, maps } from "../test/setup.ts";

function visit(path: string) {
  window.history.replaceState(null, "", path);
  return render(<App />);
}

async function mapReady() {
  const map = await screen.findByRole("application");
  await waitFor(() => expect(map.getAttribute("aria-busy")).toBe("false"));
  return map;
}

function stubMatchMedia(matches: (query: string) => boolean) {
  vi.stubGlobal("matchMedia", (query: string) => ({ matches: matches(query), media: query, addEventListener: () => undefined, removeEventListener: () => undefined }));
}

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
  vi.useRealTimers();
  maps.length = 0;
  geolocations.length = 0;
  for (const key of ["share", "clipboard", "geolocation"]) Reflect.deleteProperty(navigator, key);
});

describe("map page column", () => {
  it("explains under-reporting in a note that links to the about page", async () => {
    visit("/en/map");
    const note = await screen.findByRole("note");
    expect(note.textContent).toContain("Many bike thefts are never reported to the police, so these numbers are below reality.");
    expect(within(note).getByRole("link", { name: "Understand the data" }).getAttribute("href")).toBe("/en/about");
    expect(note.querySelector('[data-icon="info"]')).toBeTruthy();
  });

  it("speaks Dutch in the note and the actions", async () => {
    visit("/nl/kaart");
    const note = await screen.findByRole("note");
    expect(within(note).getByRole("link", { name: "Meer over de cijfers" }).getAttribute("href")).toBe("/nl/about");
    expect(screen.getByRole("link", { name: "Bekijk als tabel" }).getAttribute("href")).toBe("/nl/ranking");
    expect(screen.getByRole("button", { name: "Delen" })).toBeTruthy();
  });

  it("marks the active colouring chip with a check as well as colour", async () => {
    visit("/en/map");
    await mapReady();
    const group = screen.getByRole("group", { name: "Colour neighbourhoods by" });
    const count = within(group).getByRole("radio", { name: "Count" });
    const rate = within(group).getByRole("radio", { name: "Per 1,000 residents" });
    const check = (radio: HTMLElement) => radio.closest("label")?.querySelector('[data-icon="check"]');
    expect((count as HTMLInputElement).checked).toBe(true);
    expect(check(count)).toBeTruthy();
    expect(check(rate)).toBeFalsy();
    fireEvent.click(rate);
    expect((rate as HTMLInputElement).checked).toBe(true);
    expect(check(rate)).toBeTruthy();
    expect(check(count)).toBeFalsy();
  });

  it("links to the ranking as the table view", async () => {
    visit("/en/map");
    await mapReady();
    fireEvent.click(screen.getByRole("link", { name: "See as table" }));
    expect(window.location.pathname).toBe("/en/ranking");
  });
});

describe("share", () => {
  it("copies the link and announces it when the browser cannot share", async () => {
    const writeText = vi.fn(async () => undefined);
    setNavigator("clipboard", { writeText });
    visit("/en/map");
    await mapReady();
    fireEvent.click(screen.getByRole("button", { name: "Share" }));
    await waitFor(() => expect(screen.getByText("Link copied").getAttribute("role")).toBe("status"));
    expect(writeText).toHaveBeenCalledWith(window.location.href);
  });

  it("explains what to do when the link cannot be copied", async () => {
    visit("/en/map");
    await mapReady();
    fireEvent.click(screen.getByRole("button", { name: "Share" }));
    expect(await screen.findByText("The link could not be copied. Copy it from the address bar.")).toBeTruthy();
  });

  it("uses the share sheet when there is one, without an extra announcement", async () => {
    const share = vi.fn(async () => undefined);
    setNavigator("share", share);
    visit("/nl/kaart");
    await mapReady();
    fireEvent.click(screen.getByRole("button", { name: "Delen" }));
    await waitFor(() => expect(share).toHaveBeenCalledWith({ title: "Waar Is Mijn Fiets?", url: window.location.href }));
    expect(document.querySelector(".toast")?.textContent).toBe("");
  });
});

describe("legend", () => {
  it("floats on the map on wide screens with the colours as seen through the fill", async () => {
    visit("/en/map");
    await mapReady();
    const legend = screen.getByRole("figure", { name: "Thefts in the last 12 months" });
    expect(legend.closest(".map-legend")?.parentElement?.className).toBe("map-stage");
    const swatches = [...legend.querySelectorAll<HTMLElement>(".legend-swatch")].map((swatch) => swatch.style.background);
    expect(swatches[0]).toBe("rgb(250, 240, 230)");
    expect(seenColour("#feedde")).toBe("#faf0e6");
  });

  it("moves into the summary sheet on small screens and keeps the hatched entry in the rate view", async () => {
    stubMatchMedia((query) => query.includes("max-width"));
    visit("/en/map");
    await mapReady();
    fireEvent.click(screen.getByRole("radio", { name: "Per 1,000 residents" }));
    const legend = screen.getByRole("figure", { name: "Thefts per 1,000 residents, last 12 months" });
    expect(legend.closest(".map-stage")).toBeNull();
    expect(legend.closest(".column-content")).toBeTruthy();
    expect(within(legend).getByText("Fewer than 200 residents, no rate")).toBeTruthy();
  });
});

describe("summary sheet", () => {
  it("collapses and expands with the handle and starts collapsed on low screens", async () => {
    stubMatchMedia((query) => query.includes("max-height"));
    visit("/en/map");
    await mapReady();
    const handle = screen.getByRole("button", { name: "Expand the summary panel" });
    expect(handle.getAttribute("aria-expanded")).toBe("false");
    fireEvent.click(handle);
    expect(handle.getAttribute("aria-expanded")).toBe("true");
    expect(handle.getAttribute("aria-label")).toBe("Collapse the summary panel");
    expect(document.querySelector(".map-page")?.getAttribute("data-sheet")).toBe("open");
  });

  it("makes room for the neighbourhood panel and restores the sheet when it closes", async () => {
    visit("/en/map");
    await mapReady();
    const page = document.querySelector(".map-page");
    expect(page?.getAttribute("data-sheet")).toBe("open");
    act(() => maps.at(-1)?.handlers.get("click:fill")?.({ features: [{ properties: { code: "BU0363AA01" } }] }));
    expect(page?.getAttribute("data-sheet")).toBe("collapsed");
    fireEvent.click(screen.getByRole("button", { name: "Close" }));
    expect(page?.getAttribute("data-sheet")).toBe("open");
  });
});

describe("basemap", () => {
  it("mutes the land and water of the basemap under the neighbourhoods", async () => {
    visit("/en/map");
    await mapReady();
    const paint = maps.at(-1)?.paint;
    expect(paint?.get("background.background-color")).toBe("#f4f4f2");
    expect(paint?.get("water.fill-color")).toBe("#d3dadd");
    expect(paint?.has("park.fill-color")).toBe(false);
  });
});

describe("locate", () => {
  it("finds the user with the geolocate control and announces failures", async () => {
    setNavigator("geolocation", {});
    visit("/en/map");
    await mapReady();
    fireEvent.click(screen.getByRole("button", { name: "Show my location" }));
    const control = geolocations.at(-1);
    expect(control?.trigger).toHaveBeenCalledTimes(1);
    act(() => control?.handlers.get("error")?.());
    expect(screen.getByText("Your location could not be found.")).toBeTruthy();
    act(() => control?.handlers.get("outofmaxbounds")?.());
    expect(screen.getByText("Your location is outside the map area.")).toBeTruthy();
  });

  it("has no locate button when the browser has no geolocation", async () => {
    visit("/nl/kaart");
    await mapReady();
    expect(screen.queryByRole("button", { name: "Toon mijn locatie" })).toBeNull();
  });
});
