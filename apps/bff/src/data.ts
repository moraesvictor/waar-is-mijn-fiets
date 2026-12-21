import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { DuckDBInstance } from "@duckdb/node-api";
import {
  compareLastTwelveMonths,
  ratePerThousand,
  type MonthlyCount,
  type NeighbourhoodsResponse,
  type SeriesResponse,
  type SummaryResponse,
} from "@fiets/core";

interface MetadataRow {
  source: string;
  source_url: string;
  licence: string;
  table_modified: string;
  first_period: string;
  last_period: string;
  map_year: number;
}

interface NeighbourhoodRow {
  code: string;
  name: string;
  district_code: string;
  residents: number | null;
}

interface DistrictRow {
  code: string;
  name: string;
}

interface MonthRow {
  code: string;
  period: string;
  thefts: number;
}

export interface Data {
  version: string;
  summary: SummaryResponse;
  neighbourhoods: NeighbourhoodsResponse;
  series: (code: string) => SeriesResponse | null;
  map: string;
}

export function mapFileFor(databaseFile: string, mapYear: number): string {
  return join(dirname(databaseFile), `neighbourhoods-${mapYear}.topojson`);
}

export async function openData(databaseFile: string, mapFile?: string): Promise<Data> {
  const instance = await DuckDBInstance.create(databaseFile, { access_mode: "READ_ONLY" });
  const connection = await instance.connect();
  try {
    const read = async <T>(sql: string) => (await connection.runAndReadAll(sql)).getRowObjectsJson() as unknown as T[];

    const [metadata] = await read<MetadataRow>(
      "SELECT source, source_url, licence, strftime(table_modified, '%Y-%m-%dT%H:%M:%S') AS table_modified, first_period, last_period, map_year FROM metadata",
    );
    if (!metadata) throw new Error(`${databaseFile}: metadata table is empty`);

    const rows = await read<NeighbourhoodRow>("SELECT code, name, district_code, residents FROM neighbourhoods ORDER BY code");
    const months = await read<MonthRow>("SELECT code, period, thefts FROM neighbourhood_monthly ORDER BY code, period");
    const districts = await read<DistrictRow>("SELECT code, name FROM districts").catch(() => []);
    const districtNames = new Map(districts.map((d) => [d.code, d.name]));
    const cityMonths = await read<MonthlyCount>("SELECT period, thefts FROM city_monthly ORDER BY period");
    const map = await readFile(mapFile ?? mapFileFor(databaseFile, metadata.map_year), "utf8");

    const byCode = new Map<string, MonthlyCount[]>();
    for (const { code, period, thefts } of months) {
      const list = byCode.get(code) ?? [];
      list.push({ period, thefts });
      byCode.set(code, list);
    }

    const { first_period: firstPeriod, last_period: lastPeriod } = metadata;
    const city = compareLastTwelveMonths(cityMonths, lastPeriod);

    const neighbourhoods: NeighbourhoodsResponse = {
      lastPeriod,
      last: { from: city.last.from, to: city.last.to },
      previous: { from: city.previous.from, to: city.previous.to },
      neighbourhoods: rows.map((row) => {
        const comparison = compareLastTwelveMonths(byCode.get(row.code) ?? [], lastPeriod);
        return {
          code: row.code,
          name: row.name,
          district: row.district_code,
          districtName: districtNames.get(row.district_code) ?? null,
          residents: row.residents,
          last: comparison.last.thefts,
          previous: comparison.previous.thefts,
          change: { percent: comparison.changePercent, trend: comparison.trend },
          rate: ratePerThousand(comparison.last.thefts, row.residents),
        };
      }),
    };

    const names = new Map(rows.map((row) => [row.code, row.name]));
    const series = (code: string): SeriesResponse | null => {
      const name = names.get(code);
      if (name === undefined) return null;
      return { code, name, from: firstPeriod, to: lastPeriod, months: byCode.get(code) ?? [] };
    };

    return {
      version: createHash("sha1").update(JSON.stringify([metadata, neighbourhoods, cityMonths])).update(map).digest("base64url").slice(0, 12),
      summary: {
        city,
        firstPeriod,
        lastPeriod,
        tableModified: metadata.table_modified,
        source: metadata.source,
        sourceUrl: metadata.source_url,
        licence: metadata.licence,
      },
      neighbourhoods,
      series,
      map,
    };
  } finally {
    connection.closeSync();
    instance.closeSync();
  }
}
