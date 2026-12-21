import { describe, expect, it } from "vitest";
import { localizedPath } from "./i18n/locales.ts";
import { siteMessages } from "./i18n/siteText.ts";
import { routeFromPath, routePath } from "./router.ts";

describe("routes", () => {
  it("builds the path of every page in both languages", () => {
    expect(routePath("en", "home")).toBe("/en");
    expect(routePath("nl", "home")).toBe("/nl");
    expect(routePath("en", "map")).toBe("/en/map");
    expect(routePath("nl", "map")).toBe("/nl/kaart");
    expect(routePath("en", "ranking")).toBe("/en/ranking");
    expect(routePath("nl", "about")).toBe("/nl/about");
  });

  it("reads the page from the path", () => {
    expect(routeFromPath("/en")).toBe("home");
    expect(routeFromPath("/nl/")).toBe("home");
    expect(routeFromPath("/en/map")).toBe("map");
    expect(routeFromPath("/nl/kaart")).toBe("map");
    expect(routeFromPath("/en/ranking")).toBe("ranking");
    expect(routeFromPath("/nl/about")).toBe("about");
    expect(routeFromPath("/en/unknown")).toBeNull();
    expect(routeFromPath("/en/map/extra")).toBeNull();
  });

  it("translates the map segment when the language changes", () => {
    expect(localizedPath("/en/map", "nl")).toBe("/nl/kaart");
    expect(localizedPath("/nl/kaart", "en")).toBe("/en/map");
    expect(localizedPath("/en/kaart", "en")).toBe("/en/map");
    expect(localizedPath("/nl", "en")).toBe("/en");
  });
});

describe("site messages", () => {
  it("has the same keys and no empty text in English and Dutch", () => {
    expect(Object.keys(siteMessages.nl).sort()).toEqual(Object.keys(siteMessages.en).sort());
    for (const dictionary of Object.values(siteMessages)) {
      expect(Object.values(dictionary).every((value) => value.trim() !== "")).toBe(true);
    }
  });
});
