import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { periodRange } from "@fiets/core";
import { writeDatabase } from "@fiets/pipeline/database";

export const FIRST_PERIOD = "2012MM01";
export const LAST_PERIOD = "2026MM11";
export const TABLE_MODIFIED = "2026-12-17T02:00:00";

const periods = periodRange(FIRST_PERIOD, LAST_PERIOD);
const inLastWindow = (period: string) => period >= "2025MM12";
const inPreviousWindow = (period: string) => period >= "2024MM12" && period < "2025MM12";

const thefts: Record<string, (period: string) => number> = {
  BU0363AA01: (period) => (inLastWindow(period) ? (period.endsWith("01") ? 7 : 3) : inPreviousWindow(period) ? 5 : 2),
  BU0363AD01: (period) => (inLastWindow(period) ? 1 : 0),
  BU0363AH05: (period) => (inLastWindow(period) ? 4 : inPreviousWindow(period) ? 4 : 1),
};

export const topology = JSON.stringify({ type: "Topology", objects: { neighbourhoods: { type: "GeometryCollection", geometries: [] } }, arcs: [] });

export async function createFixture({
  tableModified = TABLE_MODIFIED,
  districts = [{ code: "WK0363AA", name: "Haarlemmerbuurt" }],
}: { tableModified?: string; districts?: { code: string; name: string }[] } = {}) {
  const dir = await mkdtemp(join(tmpdir(), "fiets-bff-"));
  const file = join(dir, "fiets.duckdb");
  await writeDatabase(file, {
    neighbourhoods: [
      { code: "BU0363AA01", name: "Planciusbuurt-Noord", districtCode: "WK0363AA", residents: 325 },
      { code: "BU0363AD01", name: "Stationsplein e.o.", districtCode: "WK0363AD", residents: null },
      { code: "BU0363AH05", name: "Leidsebuurt-Zuidwest", districtCode: "WK0363AH", residents: 170 },
    ],
    districts,
    neighbourhoodMonths: Object.entries(thefts).flatMap(([code, count]) => periods.map((period) => ({ code, period, thefts: count(period) }))),
    cityMonths: periods.map((period) => ({ period, thefts: inLastWindow(period) ? 1000 : 1100 })),
    metadata: {
      source: "CBS / Politie",
      sourceUrl: "https://example.test/47022NED",
      licence: "CC BY 4.0",
      tableId: "47022NED",
      category: "1.2.3",
      tableModified,
      firstPeriod: FIRST_PERIOD,
      lastPeriod: LAST_PERIOD,
      divisionYear: 2026,
      mapYear: 2025,
      generatedAt: "2026-12-21T10:00:00Z",
    },
  });
  await writeFile(join(dir, "neighbourhoods-2025.topojson"), topology);
  return { file, dispose: () => rm(dir, { recursive: true, force: true }) };
}
