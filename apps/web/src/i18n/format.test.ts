import { describe, expect, it } from "vitest";
import { fill, formatDate, formatDecimal, formatInteger, formatMonth, formatMonthYear, formatPercent, formatPlural } from "./format.ts";
import { messages } from "./messages.ts";

describe("formatInteger", () => {
  it("uses thousand separators per locale", () => {
    expect(formatInteger("en", 12345)).toBe("12,345");
    expect(formatInteger("nl", 12345)).toBe("12.345");
  });

  it("rounds to whole numbers", () => {
    expect(formatInteger("en", 1234.6)).toBe("1,235");
  });
});

describe("formatPercent", () => {
  it("formats ratios with the locale decimal separator", () => {
    expect(formatPercent("en", 0.125)).toBe("12.5%");
    expect(formatPercent("nl", 0.125)).toBe("12,5%");
  });

  it("accepts the number of fraction digits", () => {
    expect(formatPercent("en", 0.12345, 0)).toBe("12%");
  });
});

describe("month labels", () => {
  it("formats a month name", () => {
    expect(formatMonth("en", 3)).toBe("March");
    expect(formatMonth("nl", 3)).toBe("maart");
  });

  it("formats month and year", () => {
    expect(formatMonthYear("en", 2025, 12)).toBe("December 2025");
    expect(formatMonthYear("nl", 2025, 1)).toBe("januari 2025");
  });
});

describe("formatPlural", () => {
  it("picks singular and plural in English", () => {
    expect(formatPlural("en", messages.en.thefts, 1)).toBe("1 theft");
    expect(formatPlural("en", messages.en.thefts, 2)).toBe("2 thefts");
    expect(formatPlural("en", messages.en.thefts, 0)).toBe("0 thefts");
  });

  it("picks singular and plural in Dutch with formatted counts", () => {
    expect(formatPlural("nl", messages.nl.thefts, 1)).toBe("1 diefstal");
    expect(formatPlural("nl", messages.nl.thefts, 2)).toBe("2 diefstallen");
    expect(formatPlural("nl", messages.nl.thefts, 1500)).toBe("1.500 diefstallen");
  });
});

describe("formatDecimal", () => {
  it("always shows the fraction digits", () => {
    expect(formatDecimal("en", 12)).toBe("12.0");
    expect(formatDecimal("nl", 1234.56)).toBe("1.234,6");
  });
});

describe("formatDate", () => {
  it("formats the date part of an ISO timestamp", () => {
    expect(formatDate("en", "2026-12-17T02:00:00")).toBe("17 December 2026");
    expect(formatDate("nl", "2026-12-17T02:00:00")).toBe("17 december 2026");
  });
});

describe("fill", () => {
  it("replaces known placeholders and keeps unknown ones", () => {
    expect(fill("{count} of {total} {unit}", { count: "1", total: "2" })).toBe("1 of 2 {unit}");
  });
});
