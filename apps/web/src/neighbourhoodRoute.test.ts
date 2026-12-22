import { describe, expect, it } from "vitest";
import { localizedPath } from "./i18n/locales.ts";
import { mapPath, mapSelectionFromSearch, neighbourhoodCodeFromPath, neighbourhoodPath } from "./neighbourhoodRoute.ts";

describe("neighbourhood route", () => {
  it("builds the localized path", () => {
    expect(neighbourhoodPath("en", "BU0363AF09")).toBe("/en/neighbourhood/BU0363AF09");
    expect(neighbourhoodPath("nl", "BU0363AF09")).toBe("/nl/buurt/BU0363AF09");
  });

  it("reads the code from either segment and ignores other pages", () => {
    expect(neighbourhoodCodeFromPath("/en/neighbourhood/BU0363AF09")).toBe("BU0363AF09");
    expect(neighbourhoodCodeFromPath("/nl/buurt/BU0363AF09")).toBe("BU0363AF09");
    expect(neighbourhoodCodeFromPath("/en/buurt/BU0363AF09/")).toBe("BU0363AF09");
    expect(neighbourhoodCodeFromPath("/en/neighbourhood")).toBe("");
    expect(neighbourhoodCodeFromPath("/en/neighbourhood/x%20y")).toBe("x y");
    expect(neighbourhoodCodeFromPath("/en/neighbourhood/BU0363AF09/extra")).toBeNull();
    expect(neighbourhoodCodeFromPath("/en")).toBeNull();
    expect(neighbourhoodCodeFromPath("/en/about")).toBeNull();
    expect(neighbourhoodCodeFromPath("/fr/neighbourhood/BU0363AF09")).toBeNull();
  });

  it("translates the page segment when the language changes", () => {
    expect(localizedPath("/en/neighbourhood/BU0363AF09", "nl")).toBe("/nl/buurt/BU0363AF09");
    expect(localizedPath("/nl/buurt/BU0363AF09", "en")).toBe("/en/neighbourhood/BU0363AF09");
    expect(localizedPath("/en/buurt/BU0363AF09", "en")).toBe("/en/neighbourhood/BU0363AF09");
  });

  it("builds the map link with the neighbourhood selected", () => {
    expect(mapPath("en", "BU0363AF09")).toBe("/en/map?buurt=BU0363AF09");
    expect(mapPath("nl", "BU0363AF09")).toBe("/nl/kaart?buurt=BU0363AF09");
    expect(mapPath("en")).toBe("/en/map");
    expect(mapPath("nl", null)).toBe("/nl/kaart");
  });

  it("reads the selected neighbourhood from the query", () => {
    expect(mapSelectionFromSearch("?buurt=BU0363AF09")).toBe("BU0363AF09");
    expect(mapSelectionFromSearch("?buurt=%20")).toBeNull();
    expect(mapSelectionFromSearch("?other=1")).toBeNull();
    expect(mapSelectionFromSearch("")).toBeNull();
  });
});
