import { describe, expect, it } from "vitest";
import { localizedPath } from "./i18n/locales.ts";
import { neighbourhoodCodeFromPath, neighbourhoodPath } from "./neighbourhoodRoute.ts";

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
});
