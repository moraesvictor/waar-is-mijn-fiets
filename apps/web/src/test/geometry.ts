import type { Topology } from "topojson-specification";

export function square(code: string, name: string, x: number, y: number, size = 0.01) {
  return {
    type: "Feature" as const,
    properties: { code, name, district: `WK${code.slice(2, 8)}` },
    geometry: {
      type: "Polygon" as const,
      coordinates: [
        [
          [x, y],
          [x + size, y],
          [x + size, y + size],
          [x, y + size],
          [x, y],
        ],
      ],
    },
  };
}

export const GRID = [
  square("BU0363AA01", "Planciusbuurt-Noord", 4.88, 52.38),
  square("BU0363AA02", "Planciusbuurt-Zuid", 4.89, 52.38),
  square("BU0363AB01", "Westelijke Eilanden", 4.88, 52.37),
  square("BU0363AD01", "Stationsplein e.o.", 4.89, 52.37),
];

export function topologyOf(features: ReturnType<typeof square>[]): Topology {
  const arcs: [number, number][][] = [];
  const geometries = features.map((f) => {
    arcs.push(f.geometry.coordinates[0]?.map(([x, y]) => [x ?? 0, y ?? 0] as [number, number]) ?? []);
    return { type: "Polygon" as const, arcs: [[arcs.length - 1]], properties: f.properties };
  });
  return { type: "Topology", arcs, objects: { neighbourhoods: { type: "GeometryCollection", geometries } } };
}
