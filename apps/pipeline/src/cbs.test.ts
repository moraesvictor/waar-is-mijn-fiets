import { describe, expect, it, vi } from "vitest";
import { cacheFileName, dataUrl, districtsUrl, fetchAllPages, fetchDistricts, toCbsRow } from "./cbs.ts";

const json = (body: unknown) => new Response(JSON.stringify(body));

describe("dataUrl", () => {
  it("filters the category with its trailing space and the region prefix", () => {
    const url = new URL(dataUrl("BU0363"));
    expect(url.pathname).toBe("/ODataFeed/odata/47022NED/TypedDataSet");
    expect(url.searchParams.get("$filter")).toBe("SoortMisdrijf eq '1.2.3 ' and startswith(WijkenEnBuurten,'BU0363')");
  });
});

describe("fetchAllPages", () => {
  it("follows odata.nextLink until the last page", async () => {
    const fetchImpl = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(json({ value: [1, 2], "odata.nextLink": "https://example.test/page2" }))
      .mockResolvedValueOnce(json({ value: [3] }));
    expect(await fetchAllPages<number>("https://example.test/page1", { fetchImpl })).toEqual([1, 2, 3]);
    expect(fetchImpl.mock.calls.map(([url]) => url)).toEqual(["https://example.test/page1", "https://example.test/page2"]);
  });
});

describe("toCbsRow", () => {
  it("trims region keys", () => {
    expect(toCbsRow({ WijkenEnBuurten: "GM0363    ", Perioden: "2026MM11", GeregistreerdeMisdrijven_1: 871 })).toEqual({ region: "GM0363", period: "2026MM11", thefts: 871 });
  });
});

describe("cacheFileName", () => {
  it("changes with every table release", () => {
    expect(cacheFileName("BU0363", "2026-12-17T02:00:00")).toBe("47022NED_1.2.3_BU0363_20261217020000.json");
  });
});

describe("fetchDistricts", () => {
  it("reads the Amsterdam district names from the region dimension", async () => {
    const fetchImpl = vi.fn<typeof fetch>().mockResolvedValueOnce(json({ value: [{ Key: "WK0363AA  ", Title: "Haarlemmerbuurt" }] }));
    expect(await fetchDistricts({ fetchImpl })).toEqual([{ code: "WK0363AA", name: "Haarlemmerbuurt" }]);
    const url = new URL(districtsUrl());
    expect(url.pathname).toBe("/ODataFeed/odata/47022NED/WijkenEnBuurten");
    expect(url.searchParams.get("$filter")).toBe("startswith(Key,'WK0363')");
  });
});
