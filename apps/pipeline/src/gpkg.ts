import { createWriteStream } from "node:fs";
import { mkdir, rename, rm, stat } from "node:fs/promises";
import { join } from "node:path";
import { Readable } from "node:stream";
import type { ReadableStream } from "node:stream/web";
import { pipeline } from "node:stream/promises";
import { DatabaseSync } from "node:sqlite";
import { normalizeRegionCode, parseResidents } from "@fiets/core";
import { fetchWithRetry } from "./http.ts";

export type Ring = [number, number][];
export type Polygon = Ring[];

export interface MultiPolygon {
  type: "MultiPolygon";
  coordinates: Polygon[];
}

export interface MapNeighbourhood {
  code: string;
  name: string;
  districtCode: string;
  residents: number | null;
  geometry: MultiPolygon;
}

const ENVELOPE_BYTES = [0, 32, 48, 48, 64];

export function gpkgUrl(year: number): string {
  return `https://service.pdok.nl/cbs/wijkenbuurten/${year}/atom/downloads/wijkenbuurten_${year}.gpkg`;
}

export function decodeGpkgGeometry(blob: Uint8Array): MultiPolygon {
  const view = new DataView(blob.buffer, blob.byteOffset, blob.byteLength);
  if (view.getUint8(0) !== 0x47 || view.getUint8(1) !== 0x50) throw new Error("Not a GeoPackage geometry");
  const flags = view.getUint8(3);
  const envelope = ENVELOPE_BYTES[(flags >> 1) & 0b111];
  if (envelope === undefined) throw new Error(`Invalid envelope flag in ${flags}`);
  let offset = 8 + envelope;

  const readWkb = (): Polygon[] => {
    const little = view.getUint8(offset) === 1;
    const type = view.getUint32(offset + 1, little) % 1000;
    offset += 5;
    const uint = () => {
      const value = view.getUint32(offset, little);
      offset += 4;
      return value;
    };
    const double = () => {
      const value = view.getFloat64(offset, little);
      offset += 8;
      return value;
    };
    const polygon = (): Polygon =>
      Array.from({ length: uint() }, () => Array.from({ length: uint() }, (): [number, number] => [double(), double()]));
    if (type === 3) return [polygon()];
    if (type === 6) return Array.from({ length: uint() }, () => readWkb()).flat();
    throw new Error(`Unsupported WKB geometry type ${type}`);
  };

  return { type: "MultiPolygon", coordinates: readWkb() };
}

interface GpkgRow {
  code: string;
  name: string;
  district: string;
  residents: number | null;
  geom: Uint8Array;
}

export function readLandNeighbourhoods(file: string, municipalityCode: string): MapNeighbourhood[] {
  const db = new DatabaseSync(file, { readOnly: true });
  try {
    const rows = db
      .prepare(
        "SELECT buurtcode AS code, buurtnaam AS name, wijkcode AS district, aantal_inwoners AS residents, geom FROM buurten WHERE gemeentecode = ? AND water = 'NEE' ORDER BY buurtcode",
      )
      .all(municipalityCode) as unknown as GpkgRow[];
    return rows.map((row) => ({
      code: normalizeRegionCode(row.code),
      name: row.name.trim(),
      districtCode: normalizeRegionCode(row.district),
      residents: parseResidents(row.residents),
      geometry: decodeGpkgGeometry(row.geom),
    }));
  } finally {
    db.close();
  }
}

async function nonEmpty(file: string): Promise<boolean> {
  try {
    return (await stat(file)).size > 0;
  } catch {
    return false;
  }
}

export async function ensureGeoPackage(cacheDir: string, year: number, override: string | null): Promise<{ file: string; downloaded: boolean }> {
  if (override) {
    if (!(await nonEmpty(override))) throw new Error(`FIETS_GPKG points to a missing file: ${override}`);
    return { file: override, downloaded: false };
  }
  const dir = join(cacheDir, "pdok");
  const file = join(dir, `wijkenbuurten_${year}.gpkg`);
  if (await nonEmpty(file)) return { file, downloaded: false };
  await mkdir(dir, { recursive: true });
  const response = await fetchWithRetry(gpkgUrl(year));
  if (!response.body) throw new Error(`Empty response for ${gpkgUrl(year)}`);
  const partial = `${file}.${process.pid}.tmp`;
  try {
    await pipeline(Readable.fromWeb(response.body as ReadableStream), createWriteStream(partial));
    await rename(partial, file);
  } catch (error) {
    await rm(partial, { force: true });
    throw error;
  }
  return { file, downloaded: true };
}
