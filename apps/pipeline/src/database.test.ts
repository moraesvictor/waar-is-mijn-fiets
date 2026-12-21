import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { DuckDBInstance } from "@duckdb/node-api";
import { afterAll, describe, expect, it } from "vitest";
import { writeDatabase } from "./database.ts";

const dir = await mkdtemp(join(tmpdir(), "fiets-db-"));
afterAll(() => rm(dir, { recursive: true, force: true }));

describe("writeDatabase", () => {
  it("writes neighbourhoods, districts, monthly counts, city totals and metadata", async () => {
    const file = join(dir, "test.duckdb");
    await writeDatabase(file, {
      neighbourhoods: [
        { code: "BU0363AA01", name: "Planciusbuurt-Noord", districtCode: "WK0363AA", residents: 325 },
        { code: "BU0363AD01", name: "Stationsplein e.o.", districtCode: "WK0363AD", residents: null },
      ],
      districts: [{ code: "WK0363AA", name: "Haarlemmerbuurt" }],
      neighbourhoodMonths: [
        { code: "BU0363AA01", period: "2026MM10", thefts: 3 },
        { code: "BU0363AA01", period: "2026MM11", thefts: 0 },
      ],
      cityMonths: [{ period: "2026MM11", thefts: 1000 }],
      metadata: {
        source: "CBS",
        sourceUrl: "https://example.test",
        licence: "CC BY 4.0",
        tableId: "47022NED",
        category: "1.2.3",
        tableModified: "2026-12-17T02:00:00",
        firstPeriod: "2026MM10",
        lastPeriod: "2026MM11",
        divisionYear: 2026,
        mapYear: 2025,
        generatedAt: "2026-12-21T10:00:00Z",
      },
    });

    const instance = await DuckDBInstance.create(file, { access_mode: "READ_ONLY" });
    const connection = await instance.connect();
    try {
      const read = async (sql: string) => (await connection.runAndReadAll(sql)).getRowObjectsJson();
      expect(await read("SELECT code, residents FROM neighbourhoods ORDER BY code")).toEqual([
        { code: "BU0363AA01", residents: 325 },
        { code: "BU0363AD01", residents: null },
      ]);
      expect(await read("SELECT period, year, month, thefts FROM neighbourhood_monthly ORDER BY period")).toEqual([
        { period: "2026MM10", year: 2026, month: 10, thefts: 3 },
        { period: "2026MM11", year: 2026, month: 11, thefts: 0 },
      ]);
      expect(await read("SELECT code, name FROM districts")).toEqual([{ code: "WK0363AA", name: "Haarlemmerbuurt" }]);
      expect(await read("SELECT thefts FROM city_monthly")).toEqual([{ thefts: 1000 }]);
      expect(await read("SELECT licence, last_period, map_year, division_year, CAST(table_modified AS VARCHAR) AS modified FROM metadata")).toEqual([
        { licence: "CC BY 4.0", last_period: "2026MM11", map_year: 2025, division_year: 2026, modified: "2026-12-17 02:00:00" },
      ]);
    } finally {
      connection.closeSync();
      instance.closeSync();
    }
  });
});
