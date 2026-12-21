import type { NeighbourhoodSummary } from "@fiets/core";
import { describe, expect, it } from "vitest";
import { neighbourhoods } from "../test/api.ts";
import { cityRate, rankByCount, shareOfCity, windowDates } from "./detail.ts";

const list = neighbourhoods.neighbourhoods;

describe("rankByCount", () => {
  it("ranks by thefts in the last 12 months, most first", () => {
    expect(rankByCount(list, "BU0363AD01")).toEqual({ rank: 1, total: 4, tied: 0 });
    expect(rankByCount(list, "BU0363AA01")).toEqual({ rank: 2, total: 4, tied: 0 });
    expect(rankByCount(list, "BU0363AB01")).toEqual({ rank: 4, total: 4, tied: 0 });
    expect(rankByCount(list, "BU0363ZZ99")).toBeNull();
  });

  it("gives tied neighbourhoods the same rank", () => {
    const tied: NeighbourhoodSummary[] = list.map((n) => (n.code === "BU0363AB01" ? { ...n, last: 40 } : n));
    expect(rankByCount(tied, "BU0363AB01")).toEqual({ rank: 2, total: 4, tied: 1 });
    expect(rankByCount(tied, "BU0363AA01")).toEqual({ rank: 2, total: 4, tied: 1 });
    expect(rankByCount(tied, "BU0363AA02")).toEqual({ rank: 4, total: 4, tied: 0 });
  });
});

describe("windowDates", () => {
  it("turns monthly periods into the first and last day", () => {
    expect(windowDates("2025MM12", "2026MM11")).toEqual({ start: "2025-12-01", end: "2026-11-30" });
    expect(windowDates("2023MM03", "2024MM02")).toEqual({ start: "2023-03-01", end: "2024-02-29" });
    expect(windowDates("2025", "2026MM11")).toBeNull();
  });
});

describe("city comparison", () => {
  it("uses the sum of neighbourhood residents for the city rate", () => {
    expect(cityRate(4225, list)).toBeCloseTo(1000, 5);
    expect(cityRate(100, [...list, { ...(list[0] as NeighbourhoodSummary), code: "BU0363ZZ01", residents: null }])).toBeNull();
    expect(cityRate(100, [])).toBeNull();
  });

  it("gives the share of city thefts", () => {
    expect(shareOfCity(94, 12413)).toBeCloseTo(0.00757, 5);
    expect(shareOfCity(3, 0)).toBeNull();
  });
});
