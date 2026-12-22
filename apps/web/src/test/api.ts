import { periodRange, type NeighbourhoodsResponse, type SeriesResponse, type SummaryResponse } from "@fiets/core";
import { vi } from "vitest";
import { GRID, topologyOf } from "./geometry.ts";

export const summary: SummaryResponse = {
  city: {
    last: { from: "2025MM12", to: "2026MM11", thefts: 12413 },
    previous: { from: "2024MM12", to: "2025MM11", thefts: 13232 },
    changePercent: -6.189540507859734,
    trend: "down",
  },
  firstPeriod: "2012MM01",
  lastPeriod: "2026MM11",
  tableModified: "2026-12-17T02:00:00",
  source: "CBS / Politie",
  sourceUrl: "https://example.test",
  licence: "CC BY 4.0",
};

export const neighbourhoods: NeighbourhoodsResponse = {
  lastPeriod: "2026MM11",
  last: { from: "2025MM12", to: "2026MM11" },
  previous: { from: "2024MM12", to: "2025MM11" },
  neighbourhoods: [
    { code: "BU0363AA01", name: "Planciusbuurt-Noord", district: "WK0363AA", districtName: "Haarlemmerbuurt", residents: 325, last: 40, previous: 60, change: { percent: -33.33, trend: "down" }, rate: 123.08 },
    { code: "BU0363AA02", name: "Planciusbuurt-Zuid", district: "WK0363AA", districtName: "Haarlemmerbuurt", residents: 1500, last: 12, previous: 11, change: { percent: 9.1, trend: "insufficient" }, rate: 8 },
    { code: "BU0363AB01", name: "Westelijke Eilanden", district: "WK0363AB", districtName: "Jordaan", residents: 2400, last: 3, previous: 2, change: { percent: 50, trend: "insufficient" }, rate: 1.25 },
    { code: "BU0363AD01", name: "Stationsplein e.o.", district: "WK0363AD", districtName: "Burgwallen-Nieuwe Zijde", residents: 0, last: 94, previous: 90, change: { percent: 4.4, trend: "stable" }, rate: null },
  ],
};

export const routes: Record<string, unknown> = {
  "/data/summary.json": summary,
  "/data/neighbourhoods.json": neighbourhoods,
  "/data/map.json": topologyOf(GRID),
};

export const series: SeriesResponse = {
  code: "BU0363AA01",
  name: "Planciusbuurt-Noord",
  from: "2012MM01",
  to: "2026MM11",
  months: periodRange("2012MM01", "2026MM11").map((period, index) => ({ period, thefts: period === "2018MM10" ? 25 : period.startsWith("2020") ? 1 : (index % 4) + 2 })),
};

routes["/data/series/BU0363AA01.json"] = series;

export function stubApi(fail: (url: string) => boolean = () => false) {
  const fetch = vi.fn(async (url: string) => {
    if (fail(url) || !(url in routes)) return new Response(JSON.stringify({ error: "internal", message: "boom" }), { status: 500 });
    return new Response(JSON.stringify(routes[url]), { status: 200, headers: { "content-type": "application/json" } });
  });
  vi.stubGlobal("fetch", fetch);
  return fetch;
}
