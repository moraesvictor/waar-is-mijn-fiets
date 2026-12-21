import { describe, expect, it } from "vitest";
import { normalizeCategory, normalizeRegionCode, parseDivisionYear, parseResidents } from "./index.ts";

describe("normalizeRegionCode", () => {
  it("trims the padding CBS adds to region keys", () => {
    expect(normalizeRegionCode("GM0363    ")).toBe("GM0363");
    expect(normalizeRegionCode(" bu0363ah06 ")).toBe("BU0363AH06");
  });
});

describe("normalizeCategory", () => {
  it("drops the trailing space of the category key", () => {
    expect(normalizeCategory("1.2.3 ")).toBe("1.2.3");
  });
});

describe("parseDivisionYear", () => {
  it("reads the division year from the table description", () => {
    expect(parseDivisionYear("De gegevens per wijk- en buurt worden voor alle jaren gepresenteerd volgens de indeling van 2026.")).toBe(2026);
  });

  it("returns null when the description has no division", () => {
    expect(parseDivisionYear("Misdrijven per maand")).toBeNull();
  });
});

describe("parseResidents", () => {
  it.each([
    [1620, 1620],
    [0, 0],
    [-99997, null],
    [null, null],
    [undefined, null],
  ])("maps %j to %j", (value, expected) => {
    expect(parseResidents(value)).toBe(expected);
  });
});
