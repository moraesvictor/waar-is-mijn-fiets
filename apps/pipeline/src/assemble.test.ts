import { describe, expect, it } from "vitest";
import { assemble } from "./assemble.ts";
import type { CbsRow } from "./cbs.ts";

const neighbourhoods = [
  { code: "BU0363AA01", name: "Planciusbuurt-Noord", districtCode: "WK0363AA", residents: 325 },
  { code: "BU0363AH06", name: "Leidsebuurt-Zuidoost", districtCode: "WK0363AH", residents: 315 },
];

const rows: CbsRow[] = [
  { region: "GM0363", period: "2026MM01", thefts: 100 },
  { region: "GM0363", period: "2026MM03", thefts: 90 },
  { region: "WK0363AA", period: "2026MM01", thefts: 7 },
  { region: "BU0363AA01", period: "2026MM01", thefts: 7 },
  { region: "BU0363AA01", period: "2026MM03", thefts: null },
  { region: "BU0363MK06", period: "2026MM01", thefts: 0 },
  { region: "BU0363AA01", period: "2026JJ00", thefts: 50 },
];

describe("assemble", () => {
  const result = assemble(rows, neighbourhoods);

  it("covers every month between the first and last period", () => {
    expect(result.periods).toEqual(["2026MM01", "2026MM02", "2026MM03"]);
  });

  it("fills missing months and neighbourhoods with zeros", () => {
    expect(result.neighbourhoodMonths).toHaveLength(6);
    expect(result.neighbourhoodMonths.filter((r) => r.code === "BU0363AA01").map((r) => r.thefts)).toEqual([7, 0, 0]);
    expect(result.neighbourhoodMonths.filter((r) => r.code === "BU0363AH06").map((r) => r.thefts)).toEqual([0, 0, 0]);
  });

  it("takes the city total from the municipality row", () => {
    expect(result.cityMonths).toEqual([
      { period: "2026MM01", thefts: 100 },
      { period: "2026MM02", thefts: 0 },
      { period: "2026MM03", thefts: 90 },
    ]);
  });

  it("reports codes that only exist on one side", () => {
    expect(result.unmatched).toEqual([{ code: "BU0363MK06", thefts: 0 }]);
    expect(result.missingInTable).toEqual(["BU0363AH06"]);
  });

  it("fails without municipality rows", () => {
    expect(() => assemble(rows.filter((r) => r.region !== "GM0363"), neighbourhoods)).toThrow(/GM0363/);
  });
});
