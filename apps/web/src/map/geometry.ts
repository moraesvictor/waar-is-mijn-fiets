import type { Feature, FeatureCollection, MultiPolygon, Polygon, Position } from "geojson";
import { feature } from "topojson-client";
import type { GeometryCollection, Topology } from "topojson-specification";

export interface NeighbourhoodProperties {
  code: string;
  name: string;
  district: string;
}

export type NeighbourhoodFeature = Feature<Polygon | MultiPolygon, NeighbourhoodProperties>;
export type NeighbourhoodCollection = FeatureCollection<Polygon | MultiPolygon, NeighbourhoodProperties>;
export type Point = [number, number];
export type ArrowKey = "ArrowUp" | "ArrowDown" | "ArrowLeft" | "ArrowRight";
export type Bounds = [Point, Point];

export const ARROW_KEYS: readonly string[] = ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"] satisfies ArrowKey[];

export function toFeatures(topology: Topology<{ neighbourhoods: GeometryCollection<NeighbourhoodProperties> }>): NeighbourhoodCollection {
  const collection = feature(topology, topology.objects.neighbourhoods);
  return {
    type: "FeatureCollection",
    features: collection.features.filter(
      (f): f is NeighbourhoodFeature => f.geometry !== null && (f.geometry.type === "Polygon" || f.geometry.type === "MultiPolygon"),
    ),
  };
}

function outerRings(geometry: Polygon | MultiPolygon): Position[][] {
  return geometry.type === "Polygon" ? geometry.coordinates.slice(0, 1) : geometry.coordinates.map((polygon) => polygon[0] ?? []);
}

function ringArea(ring: readonly Position[]): number {
  let area = 0;
  for (let i = 0; i < ring.length - 1; i++) {
    const [x1 = 0, y1 = 0] = ring[i] ?? [];
    const [x2 = 0, y2 = 0] = ring[i + 1] ?? [];
    area += x1 * y2 - x2 * y1;
  }
  return Math.abs(area / 2);
}

export function centre(geometry: Polygon | MultiPolygon): Point {
  const ring = outerRings(geometry).reduce<Position[]>((largest, r) => (ringArea(r) > ringArea(largest) ? r : largest), []);
  const points = ring.length > 1 ? ring.slice(0, -1) : ring;
  if (!points.length) return [0, 0];
  const [lng, lat] = points.reduce<Point>(([a, b], [x = 0, y = 0]) => [a + x, b + y], [0, 0]);
  return [lng / points.length, lat / points.length];
}

export const toKm = ([lng, lat]: Point): Point => [lng * 111.32 * Math.cos((lat * Math.PI) / 180), lat * 110.57];

export function centres(collection: NeighbourhoodCollection): Map<string, Point> {
  return new Map(collection.features.map((f) => [f.properties.code, centre(f.geometry)]));
}

export function boundsOf(collection: NeighbourhoodCollection): Bounds {
  let [west, south, east, north] = [180, 90, -180, -90];
  for (const f of collection.features)
    for (const ring of outerRings(f.geometry))
      for (const [lng = 0, lat = 0] of ring) {
        west = Math.min(west, lng);
        east = Math.max(east, lng);
        south = Math.min(south, lat);
        north = Math.max(north, lat);
      }
  return [
    [west, south],
    [east, north],
  ];
}

const ARROW_ANGLE: Record<ArrowKey, number> = { ArrowRight: 0, ArrowUp: 90, ArrowLeft: 180, ArrowDown: 270 };
const CONE = 60;

const deviation = (angle: number, target: number) => ((((angle - target) % 360) + 540) % 360) - 180;

export function nextInDirection(from: string, key: ArrowKey, centresKm: Map<string, Point>): string | null {
  const origin = centresKm.get(from);
  if (!origin) return null;
  let best: { code: string; score: number } | null = null;
  for (const [code, point] of centresKm) {
    if (code === from) continue;
    const [dx, dy] = [point[0] - origin[0], point[1] - origin[1]];
    const off = Math.abs(deviation((Math.atan2(dy, dx) * 180) / Math.PI, ARROW_ANGLE[key]));
    if (off > CONE) continue;
    const score = Math.hypot(dx, dy) * (1 + off / CONE);
    if (!best || score < best.score) best = { code, score };
  }
  return best?.code ?? null;
}

export function nearest(point: Point, centresKm: Map<string, Point>): string | null {
  let best: string | null = null;
  let distance = Infinity;
  for (const [code, c] of centresKm) {
    const d = Math.hypot(c[0] - point[0], c[1] - point[1]);
    if (d < distance) [distance, best] = [d, code];
  }
  return best;
}
