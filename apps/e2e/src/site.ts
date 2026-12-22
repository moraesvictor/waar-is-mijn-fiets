export const PORT = Number(process.env.E2E_PORT ?? 5192);

export const neighbourhoods = {
  west: { code: "BU0363AA01", name: "Planciusbuurt-Noord" },
  east: { code: "BU0363AD01", name: "Stationsplein e.o." },
  centre: { code: "BU0363AH05", name: "Leidsebuurt-Zuidwest" },
};

const SOUTH = 52.33;
const NORTH = 52.41;

function block({ code, name }: { code: string; name: string }, arc: number) {
  return { type: "Polygon", arcs: [[arc]], properties: { code, name, district: code.replace("BU", "WK").slice(0, 8) } };
}

function outline(west: number, east: number) {
  return [
    [west, SOUTH],
    [west, NORTH],
    [east, NORTH],
    [east, SOUTH],
    [west, SOUTH],
  ];
}

export const topology = {
  type: "Topology",
  objects: {
    neighbourhoods: {
      type: "GeometryCollection",
      geometries: [block(neighbourhoods.west, 0), block(neighbourhoods.centre, 1), block(neighbourhoods.east, 2)],
    },
  },
  arcs: [outline(4.82, 4.86), outline(4.86, 4.92), outline(4.92, 4.96)],
};
