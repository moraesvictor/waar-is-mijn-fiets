import { mkdir, rename, stat, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { AMSTERDAM_MUNICIPALITY_CODE, compareLastTwelveMonths, type Comparison } from "@fiets/core";
import { assemble, type UnmatchedCode } from "./assemble.ts";
import { CATEGORY, FEED, TABLE_ID, downloadCategory, fetchDistricts, fetchTableInfo } from "./cbs.ts";
import type { Config } from "./config.ts";
import { writeDatabase, type Metadata } from "./database.ts";
import { ensureGeoPackage, readLandNeighbourhoods } from "./gpkg.ts";
import { buildTopology } from "./topology.ts";

export const DATABASE_FILE = "fiets.duckdb";
export const SOURCE = "CBS / Politie, Geregistreerde misdrijven; soort misdrijf, wijk, buurt, maandcijfers";
export const LICENCE = "CC BY 4.0";

export interface RunResult {
  databaseFile: string;
  topologyFile: string;
  databaseBytes: number;
  topologyBytes: number;
  rows: number;
  neighbourhoods: number;
  metadata: Metadata;
  city: Comparison;
  unmatched: UnmatchedCode[];
  missingInTable: string[];
  cbsFromCache: boolean;
  gpkgDownloaded: boolean;
}

export async function run(config: Config, log: (line: string) => void = () => {}): Promise<RunResult> {
  log(`CBS ${TABLE_ID}: reading table info`);
  const info = await fetchTableInfo();
  log(`CBS ${TABLE_ID}: modified ${info.modified}, downloading category ${CATEGORY.trim()}`);
  const download = await downloadCategory(config.cacheDir, info);
  log(`CBS ${TABLE_ID}: reading district names`);
  const districts = await fetchDistricts();

  log(`PDOK wijkenbuurten ${config.mapYear}: loading map`);
  const gpkg = await ensureGeoPackage(config.cacheDir, config.mapYear, config.gpkgPath);
  const mapNeighbourhoods = readLandNeighbourhoods(gpkg.file, AMSTERDAM_MUNICIPALITY_CODE);
  const neighbourhoods = mapNeighbourhoods.map(({ code, name, districtCode, residents }) => ({ code, name, districtCode, residents }));

  const assembled = assemble(download.rows, neighbourhoods);
  const firstPeriod = assembled.periods[0];
  const lastPeriod = assembled.periods.at(-1);
  if (!firstPeriod || !lastPeriod) throw new Error("No periods in the download");

  const metadata: Metadata = {
    source: SOURCE,
    sourceUrl: FEED,
    licence: LICENCE,
    tableId: TABLE_ID,
    category: CATEGORY.trim(),
    tableModified: info.modified,
    firstPeriod,
    lastPeriod,
    divisionYear: info.divisionYear,
    mapYear: config.mapYear,
    generatedAt: new Date().toISOString(),
  };

  await mkdir(config.outDir, { recursive: true });
  const databaseFile = join(config.outDir, DATABASE_FILE);
  const topologyFile = join(config.outDir, `neighbourhoods-${config.mapYear}.topojson`);

  log("Writing DuckDB database");
  await writeDatabase(databaseFile, { neighbourhoods, districts, neighbourhoodMonths: assembled.neighbourhoodMonths, cityMonths: assembled.cityMonths, metadata });

  log("Simplifying the map to TopoJSON");
  const topology = await buildTopology(mapNeighbourhoods);
  const partialTopology = `${topologyFile}.${process.pid}.tmp`;
  await writeFile(partialTopology, topology);
  await rename(partialTopology, topologyFile);

  return {
    databaseFile,
    topologyFile,
    databaseBytes: (await stat(databaseFile)).size,
    topologyBytes: (await stat(topologyFile)).size,
    rows: assembled.neighbourhoodMonths.length,
    neighbourhoods: neighbourhoods.length,
    metadata,
    city: compareLastTwelveMonths(assembled.cityMonths, lastPeriod),
    unmatched: assembled.unmatched,
    missingInTable: assembled.missingInTable,
    cbsFromCache: download.fromCache,
    gpkgDownloaded: gpkg.downloaded,
  };
}
