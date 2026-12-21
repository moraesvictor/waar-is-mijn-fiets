import { describe, expect, it } from "vitest";
import { GRID, square, topologyOf } from "../test/geometry.ts";
import { boundsOf, centre, centres, nearest, nextInDirection, toFeatures, toKm, type NeighbourhoodCollection, type Point } from "./geometry.ts";

describe("toFeatures", () => {
  it("turns the TopoJSON into GeoJSON features with their properties", () => {
    const collection = toFeatures(topologyOf(GRID) as Parameters<typeof toFeatures>[0]);
    expect(collection.features.map((f) => f.properties.code)).toEqual(["BU0363AA01", "BU0363AA02", "BU0363AB01", "BU0363AD01"]);
    expect(collection.features[0]?.geometry.type).toBe("Polygon");
  });
});

describe("centre", () => {
  it("averages the points of the largest outer ring", () => {
    const [lng, lat] = centre(square("BU0363AA01", "a", 4.88, 52.38).geometry);
    expect(lng).toBeCloseTo(4.885, 9);
    expect(lat).toBeCloseTo(52.385, 9);
    const multi = { type: "MultiPolygon" as const, coordinates: [square("BU0363AA02", "b", 4.89, 52.38).geometry.coordinates, [[[0, 0], [0.001, 0], [0, 0.001], [0, 0]]]] };
    expect(centre(multi)[0]).toBeCloseTo(4.895, 9);
  });
});

describe("boundsOf", () => {
  it("covers every neighbourhood", () => {
    const [[west, south], [east, north]] = boundsOf({ type: "FeatureCollection", features: GRID } as NeighbourhoodCollection);
    expect([west, south, east, north].map((v) => v.toFixed(6))).toEqual(["4.880000", "52.370000", "4.900000", "52.390000"]);
  });
});

describe("keyboard navigation", () => {
  const km = new Map([...centres({ type: "FeatureCollection", features: GRID } as NeighbourhoodCollection)].map(([code, point]) => [code, toKm(point)]));

  it("moves to the neighbour in the arrow direction", () => {
    expect(nextInDirection("BU0363AA01", "ArrowRight", km)).toBe("BU0363AA02");
    expect(nextInDirection("BU0363AA01", "ArrowDown", km)).toBe("BU0363AB01");
    expect(nextInDirection("BU0363AD01", "ArrowUp", km)).toBe("BU0363AA02");
    expect(nextInDirection("BU0363AD01", "ArrowLeft", km)).toBe("BU0363AB01");
  });

  it("returns null when nothing lies in that direction", () => {
    expect(nextInDirection("BU0363AA01", "ArrowUp", km)).toBeNull();
    expect(nextInDirection("BU0363XX01", "ArrowUp", km)).toBeNull();
  });

  it("finds the neighbourhood nearest to a point", () => {
    const point: Point = toKm([4.899, 52.371]);
    expect(nearest(point, km)).toBe("BU0363AD01");
  });
});
