import { describe, expect, it } from "vitest";
import { localeFromPath, localizedPath, preferredLocale } from "./locales.ts";

describe("locales", () => {
  it("reads the locale from the first path segment", () => {
    expect(localeFromPath("/nl/buurt")).toBe("nl");
    expect(localeFromPath("/en")).toBe("en");
    expect(localeFromPath("/")).toBeNull();
    expect(localeFromPath("/fr")).toBeNull();
  });

  it("prefers Dutch only when the browser asks for it", () => {
    expect(preferredLocale(["nl-NL", "en"])).toBe("nl");
    expect(preferredLocale(["nl-BE"])).toBe("nl");
    expect(preferredLocale(["de-DE", "nl"])).toBe("nl");
    expect(preferredLocale(["pt-BR"])).toBe("en");
    expect(preferredLocale([])).toBe("en");
  });

  it("swaps or adds the locale segment", () => {
    expect(localizedPath("/en/buurt/a", "nl")).toBe("/nl/buurt/a");
    expect(localizedPath("/", "en")).toBe("/en");
    expect(localizedPath("/buurt", "nl")).toBe("/nl/buurt");
  });
});
