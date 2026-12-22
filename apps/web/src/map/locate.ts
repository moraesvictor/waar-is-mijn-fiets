import type { MultiPolygon, Polygon, Position } from "geojson";
import type { NeighbourhoodCollection, Point } from "./geometry.ts";

function insideRing([x, y]: Point, ring: readonly Position[]): boolean {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi = 0, yi = 0] = ring[i] ?? [];
    const [xj = 0, yj = 0] = ring[j] ?? [];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

function insidePolygon(point: Point, rings: readonly (readonly Position[])[]): boolean {
  const [outer, ...holes] = rings;
  if (!outer || !insideRing(point, outer)) return false;
  return !holes.some((hole) => insideRing(point, hole));
}

export function containsPoint(geometry: Polygon | MultiPolygon, point: Point): boolean {
  return geometry.type === "Polygon" ? insidePolygon(point, geometry.coordinates) : geometry.coordinates.some((polygon) => insidePolygon(point, polygon));
}

export function neighbourhoodAt(collection: NeighbourhoodCollection, point: Point): string | null {
  return collection.features.find((feature) => containsPoint(feature.geometry, point))?.properties.code ?? null;
}
