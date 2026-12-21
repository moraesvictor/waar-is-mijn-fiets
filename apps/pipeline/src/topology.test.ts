import { describe, expect, it } from "vitest";
import type { MapNeighbourhood } from "./gpkg.ts";
import { LAYER_NAME, buildTopology } from "./topology.ts";

function block(code: string, x: number): MapNeighbourhood {
  const ring: [number, number][] = [
    [x, 487000],
    [x + 500, 487000],
    [x + 500, 487500],
    [x, 487500],
    [x, 487000],
  ];
  return { code, name: code, districtCode: "WK0363AA", residents: 100, geometry: { type: "MultiPolygon", coordinates: [[ring]] } };
}

describe("buildTopology", () => {
  it("reprojects RD New to WGS84 and keeps the properties", async () => {
    const topology = JSON.parse(await buildTopology([block("BU0363AA01", 121000), block("BU0363AA02", 121500)]));
    expect(topology.type).toBe("Topology");
    const geometries = topology.objects[LAYER_NAME].geometries;
    expect(geometries.map((g: { properties: { code: string } }) => g.properties.code)).toEqual(["BU0363AA01", "BU0363AA02"]);
    expect(geometries[0].properties).toEqual({ code: "BU0363AA01", name: "BU0363AA01", district: "WK0363AA" });
    const [lon, lat] = topology.transform.translate;
    expect(lon).toBeGreaterThan(4.8);
    expect(lon).toBeLessThan(5);
    expect(lat).toBeGreaterThan(52.3);
    expect(lat).toBeLessThan(52.4);
  });
});
