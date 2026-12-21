import type { NeighbourhoodSummary } from "@fiets/core";
import { describe, expect, it } from "vitest";
import { neighbourhoods } from "../test/api.ts";
import { matchesQuery, nextSort, normalizeText, ranksByThefts, sortNeighbourhoods } from "./ranking.ts";

const list = neighbourhoods.neighbourhoods;
const names = (rows: NeighbourhoodSummary[]) => rows.map((n) => n.name);

const extra: NeighbourhoodSummary = {
  code: "BU0363ZZ01",
  name: "Museumkwartier Café",
  district: "WK0363ZZ",
  districtName: null,
  residents: null,
  last: 40,
  previous: 35,
  change: { percent: 14.3, trend: "up" },
  rate: null,
};

describe("normalizeText", () => {
  it("drops diacritics, case and punctuation", () => {
    expect(normalizeText("  Café-Één ")).toBe("cafe een");
  });
});

describe("matchesQuery", () => {
  it("finds neighbourhoods by name or district name, with or without diacritics", () => {
    expect(list.filter((n) => matchesQuery(n, "PLANCÍUS")).map((n) => n.code)).toEqual(["BU0363AA01", "BU0363AA02"]);
    expect(matchesQuery(extra, "cafe")).toBe(true);
    expect(list.filter((n) => matchesQuery(n, "jordaan")).map((n) => n.name)).toEqual(["Westelijke Eilanden"]);
    expect(list.filter((n) => matchesQuery(n, "burgwallen nieuwe")).map((n) => n.name)).toEqual(["Stationsplein e.o."]);
    expect(matchesQuery(extra, "wk0363zz")).toBe(true);
    expect(list.filter((n) => matchesQuery(n, "   "))).toHaveLength(4);
  });
});

describe("sortNeighbourhoods", () => {
  it("sorts by thefts, most first, by default", () => {
    expect(names(sortNeighbourhoods(list, { key: "last", direction: "descending" }, "en"))).toEqual(["Stationsplein e.o.", "Planciusbuurt-Noord", "Planciusbuurt-Zuid", "Westelijke Eilanden"]);
  });

  it("keeps neighbourhoods without a rate last in both directions", () => {
    const rows = [...list, extra];
    expect(names(sortNeighbourhoods(rows, { key: "rate", direction: "descending" }, "en"))).toEqual([
      "Planciusbuurt-Noord",
      "Planciusbuurt-Zuid",
      "Westelijke Eilanden",
      "Stationsplein e.o.",
      "Museumkwartier Café",
    ]);
    expect(names(sortNeighbourhoods(rows, { key: "rate", direction: "ascending" }, "en")).slice(0, 3)).toEqual(["Westelijke Eilanden", "Planciusbuurt-Zuid", "Planciusbuurt-Noord"]);
  });

  it("sorts the change by percent and puts the too few to compare rows last", () => {
    expect(names(sortNeighbourhoods([...list, extra], { key: "change", direction: "descending" }, "en"))).toEqual([
      "Museumkwartier Café",
      "Stationsplein e.o.",
      "Planciusbuurt-Noord",
      "Planciusbuurt-Zuid",
      "Westelijke Eilanden",
    ]);
  });

  it("sorts names and districts alphabetically", () => {
    expect(names(sortNeighbourhoods(list, { key: "name", direction: "ascending" }, "nl"))[0]).toBe("Planciusbuurt-Noord");
    expect(names(sortNeighbourhoods(list, { key: "district", direction: "ascending" }, "nl"))[0]).toBe("Stationsplein e.o.");
  });
});

describe("nextSort", () => {
  it("starts numbers descending and text ascending, then toggles", () => {
    expect(nextSort({ key: "last", direction: "descending" }, "rate")).toEqual({ key: "rate", direction: "descending" });
    expect(nextSort({ key: "last", direction: "descending" }, "name")).toEqual({ key: "name", direction: "ascending" });
    expect(nextSort({ key: "rate", direction: "descending" }, "rate")).toEqual({ key: "rate", direction: "ascending" });
  });
});

describe("ranksByThefts", () => {
  it("gives tied neighbourhoods the same rank", () => {
    const tied = [...list, { ...extra, last: 40 }];
    expect(Object.fromEntries(ranksByThefts(tied))).toEqual({ BU0363AD01: 1, BU0363AA01: 2, BU0363ZZ01: 2, BU0363AA02: 4, BU0363AB01: 5 });
  });
});
