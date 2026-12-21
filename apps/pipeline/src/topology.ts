import mapshaper from "mapshaper";
import type { MapNeighbourhood } from "./gpkg.ts";

export const RD_NEW =
  "+proj=sterea +lat_0=52.15616055555555 +lon_0=5.38763888888889 +k=0.9999079 +x_0=155000 +y_0=463000 +ellps=bessel +towgs84=565.417,50.3319,465.552,-0.398957,0.343988,-1.8774,4.0725 +units=m +no_defs";
export const SIMPLIFY_PERCENT = 10;
export const LAYER_NAME = "neighbourhoods";

export function toFeatureCollection(neighbourhoods: readonly MapNeighbourhood[]) {
  return {
    type: "FeatureCollection",
    features: neighbourhoods.map(({ code, name, districtCode, geometry }) => ({
      type: "Feature",
      properties: { code, name, district: districtCode },
      geometry,
    })),
  };
}

export async function buildTopology(neighbourhoods: readonly MapNeighbourhood[], simplifyPercent = SIMPLIFY_PERCENT): Promise<string> {
  const input = `${LAYER_NAME}.json`;
  const commands = [
    `-i ${input}`,
    `-proj init="${RD_NEW}"`,
    `-simplify ${simplifyPercent}% keep-shapes`,
    "-proj wgs84",
    "-clean",
    `-o ${LAYER_NAME}.topojson format=topojson quantization=100000`,
  ].join(" ");
  const output = await mapshaper.applyCommands(commands, { [input]: toFeatureCollection(neighbourhoods) });
  const topology = output[`${LAYER_NAME}.topojson`];
  if (topology === undefined) throw new Error("mapshaper produced no TopoJSON");
  return typeof topology === "string" ? topology : new TextDecoder().decode(topology);
}
