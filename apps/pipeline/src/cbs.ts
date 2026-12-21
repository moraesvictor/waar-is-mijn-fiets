import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { normalizeCategory, normalizeRegionCode, parseDivisionYear } from "@fiets/core";
import { fetchJson, type RetryOptions } from "./http.ts";

export const TABLE_ID = "47022NED";
export const CATEGORY = "1.2.3 ";
export const FEED = `https://dataderden.cbs.nl/ODataFeed/odata/${TABLE_ID}`;
export const REGION_PREFIXES = ["GM0363", "WK0363", "BU0363"] as const;

export interface TableInfo {
  title: string;
  modified: string;
  period: string;
  divisionYear: number | null;
}

export interface CbsRow {
  region: string;
  period: string;
  thefts: number | null;
}

interface ODataPage<T> {
  value: T[];
  "odata.nextLink"?: string;
}

interface ApiTableInfo {
  Title: string;
  Modified: string;
  Period: string;
  ShortDescription: string;
}

interface ApiRow {
  WijkenEnBuurten: string;
  Perioden: string;
  GeregistreerdeMisdrijven_1: number | null;
}

export async function fetchTableInfo(options?: RetryOptions): Promise<TableInfo> {
  const page = await fetchJson<ODataPage<ApiTableInfo>>(`${FEED}/TableInfos?$format=json`, options);
  const info = page.value[0];
  if (!info) throw new Error(`${TABLE_ID}: TableInfos is empty`);
  return { title: info.Title, modified: info.Modified, period: info.Period, divisionYear: parseDivisionYear(info.ShortDescription) };
}

export function dataUrl(prefix: string): string {
  const params = new URLSearchParams({
    $format: "json",
    $filter: `SoortMisdrijf eq '${CATEGORY}' and startswith(WijkenEnBuurten,'${prefix}')`,
    $select: "WijkenEnBuurten,Perioden,GeregistreerdeMisdrijven_1",
  });
  return `${FEED}/TypedDataSet?${params}`;
}

export async function fetchAllPages<T>(firstUrl: string, options?: RetryOptions): Promise<T[]> {
  const rows: T[] = [];
  let url: string | undefined = firstUrl;
  while (url) {
    const page: ODataPage<T> = await fetchJson<ODataPage<T>>(url, options);
    rows.push(...page.value);
    url = page["odata.nextLink"];
  }
  return rows;
}

export function toCbsRow(row: ApiRow): CbsRow {
  return { region: normalizeRegionCode(row.WijkenEnBuurten), period: row.Perioden.trim(), thefts: row.GeregistreerdeMisdrijven_1 };
}

export interface District {
  code: string;
  name: string;
}

interface ApiRegion {
  Key: string;
  Title: string;
}

export function districtsUrl(prefix = "WK0363"): string {
  const params = new URLSearchParams({ $format: "json", $filter: `startswith(Key,'${prefix}')`, $select: "Key,Title" });
  return `${FEED}/WijkenEnBuurten?${params}`;
}

export async function fetchDistricts(options?: RetryOptions): Promise<District[]> {
  const rows = await fetchAllPages<ApiRegion>(districtsUrl(), options);
  return rows.map((row) => ({ code: normalizeRegionCode(row.Key), name: row.Title.trim() }));
}

export function cacheFileName(prefix: string, modified: string): string {
  return `${TABLE_ID}_${normalizeCategory(CATEGORY)}_${prefix}_${modified.replace(/[^0-9]/g, "")}.json`;
}

async function readCache(file: string): Promise<CbsRow[] | null> {
  try {
    return JSON.parse(await readFile(file, "utf8")) as CbsRow[];
  } catch {
    return null;
  }
}

export async function downloadCategory(cacheDir: string, info: TableInfo, options?: RetryOptions): Promise<{ rows: CbsRow[]; fromCache: boolean }> {
  const dir = join(cacheDir, "cbs");
  await mkdir(dir, { recursive: true });
  const results = await Promise.all(
    REGION_PREFIXES.map(async (prefix) => {
      const file = join(dir, cacheFileName(prefix, info.modified));
      const cached = await readCache(file);
      if (cached) return { rows: cached, fromCache: true };
      const rows = (await fetchAllPages<ApiRow>(dataUrl(prefix), options)).map(toCbsRow);
      const partial = `${file}.${process.pid}.tmp`;
      await writeFile(partial, JSON.stringify(rows));
      await rename(partial, file);
      return { rows, fromCache: false };
    }),
  );
  return { rows: results.flatMap((r) => r.rows), fromCache: results.every((r) => r.fromCache) };
}
