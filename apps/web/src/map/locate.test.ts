import type { Polygon } from "geojson";
import { describe, expect, it } from "vitest";
import type { NeighbourhoodCollection } from "./geometry.ts";
import { containsPoint, neighbourhoodAt } from "./locate.ts";

const square = (x: number, y: number, size: number) => [
  [x, y],
  [x + size, y],
  [x + size, y + size],
  [x, y + size],
  [x, y],
];

const withHole: Polygon = { type: "Polygon", coordinates: [square(4.88, 52.38, 0.01), square(4.884, 52.384, 0.002)] };

const collection: NeighbourhoodCollection = {
  type: "FeatureCollection",
  features: [
    { type: "Feature", properties: { code: "BU0363AA01", name: "A", district: "WK0363AA" }, geometry: withHole },
    { type: "Feature", properties: { code: "BU0363AA02", name: "B", district: "WK0363AA" }, geometry: { type: "MultiPolygon", coordinates: [[square(4.89, 52.38, 0.01)], [square(4.92, 52.38, 0.01)]] } },
    { type: "Feature", properties: { code: "BU0363AA03", name: "C", district: "WK0363AA" }, geometry: { type: "Polygon", coordinates: [square(4.885, 52.385, 0.001)] } },
  ],
};

describe("point in neighbourhood", () => {
  it("finds the neighbourhood whose polygon contains the point", () => {
    expect(neighbourhoodAt(collection, [4.881, 52.381])).toBe("BU0363AA01");
    expect(neighbourhoodAt(collection, [4.895, 52.385])).toBe("BU0363AA02");
  });

  it("checks every part of a multipolygon", () => {
    expect(neighbourhoodAt(collection, [4.925, 52.385])).toBe("BU0363AA02");
  });

  it("leaves out holes so an island inside another neighbourhood wins", () => {
    expect(containsPoint(withHole, [4.8855, 52.3855])).toBe(false);
    expect(neighbourhoodAt(collection, [4.8855, 52.3855])).toBe("BU0363AA03");
  });

  it("returns null outside every neighbourhood", () => {
    expect(neighbourhoodAt(collection, [4.95, 52.3])).toBeNull();
    expect(neighbourhoodAt(collection, [4.91, 52.385])).toBeNull();
  });
});
