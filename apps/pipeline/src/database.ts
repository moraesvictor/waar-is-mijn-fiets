import { access, rename, rm } from "node:fs/promises";
import { DuckDBInstance, type DuckDBConnection } from "@duckdb/node-api";
import { parsePeriod, type MonthlyCount } from "@fiets/core";
import type { NeighbourhoodMonth, NeighbourhoodRecord } from "./assemble.ts";
import type { District } from "./cbs.ts";

export const SCHEMA_VERSION = 2;

export interface Metadata {
  source: string;
  sourceUrl: string;
  licence: string;
  tableId: string;
  category: string;
  tableModified: string;
  firstPeriod: string;
  lastPeriod: string;
  divisionYear: number | null;
  mapYear: number;
  generatedAt: string;
}

export interface DatabaseContent {
  neighbourhoods: readonly NeighbourhoodRecord[];
  districts?: readonly District[];
  neighbourhoodMonths: readonly NeighbourhoodMonth[];
  cityMonths: readonly MonthlyCount[];
  metadata: Metadata;
}

const exists = (file: string) =>
  access(file).then(
    () => true,
    () => false,
  );

function yearMonth(period: string) {
  const parsed = parsePeriod(period);
  if (!parsed) throw new Error(`Not a monthly period: ${period}`);
  return parsed;
}

const SCHEMA = [
  "CREATE TABLE neighbourhoods (code VARCHAR NOT NULL, name VARCHAR NOT NULL, district_code VARCHAR NOT NULL, residents INTEGER)",
  "CREATE TABLE districts (code VARCHAR NOT NULL, name VARCHAR NOT NULL)",
  "CREATE TABLE neighbourhood_monthly (code VARCHAR NOT NULL, period VARCHAR NOT NULL, year SMALLINT NOT NULL, month TINYINT NOT NULL, thefts INTEGER NOT NULL)",
  "CREATE TABLE city_monthly (period VARCHAR NOT NULL, year SMALLINT NOT NULL, month TINYINT NOT NULL, thefts INTEGER NOT NULL)",
  `CREATE TABLE metadata (
    schema_version INTEGER NOT NULL,
    source VARCHAR NOT NULL,
    source_url VARCHAR NOT NULL,
    licence VARCHAR NOT NULL,
    table_id VARCHAR NOT NULL,
    category VARCHAR NOT NULL,
    table_modified TIMESTAMP NOT NULL,
    first_period VARCHAR NOT NULL,
    last_period VARCHAR NOT NULL,
    division_year INTEGER,
    map_year INTEGER NOT NULL,
    generated_at TIMESTAMPTZ NOT NULL
  )`,
];

async function fill(connection: DuckDBConnection, content: DatabaseContent) {
  for (const statement of SCHEMA) await connection.run(statement);

  const neighbourhoods = await connection.createAppender("neighbourhoods");
  for (const n of content.neighbourhoods) {
    neighbourhoods.appendVarchar(n.code);
    neighbourhoods.appendVarchar(n.name);
    neighbourhoods.appendVarchar(n.districtCode);
    if (n.residents === null) neighbourhoods.appendNull();
    else neighbourhoods.appendInteger(n.residents);
    neighbourhoods.endRow();
  }
  neighbourhoods.closeSync();

  const districts = await connection.createAppender("districts");
  for (const d of content.districts ?? []) {
    districts.appendVarchar(d.code);
    districts.appendVarchar(d.name);
    districts.endRow();
  }
  districts.closeSync();

  const months = await connection.createAppender("neighbourhood_monthly");
  for (const row of content.neighbourhoodMonths) {
    const { year, month } = yearMonth(row.period);
    months.appendVarchar(row.code);
    months.appendVarchar(row.period);
    months.appendSmallInt(year);
    months.appendTinyInt(month);
    months.appendInteger(row.thefts);
    months.endRow();
  }
  months.closeSync();

  const city = await connection.createAppender("city_monthly");
  for (const row of content.cityMonths) {
    const { year, month } = yearMonth(row.period);
    city.appendVarchar(row.period);
    city.appendSmallInt(year);
    city.appendTinyInt(month);
    city.appendInteger(row.thefts);
    city.endRow();
  }
  city.closeSync();

  const m = content.metadata;
  await connection.run(
    "INSERT INTO metadata VALUES ($1, $2, $3, $4, $5, $6, CAST($7 AS TIMESTAMP), $8, $9, $10, $11, CAST($12 AS TIMESTAMPTZ))",
    [SCHEMA_VERSION, m.source, m.sourceUrl, m.licence, m.tableId, m.category, m.tableModified, m.firstPeriod, m.lastPeriod, m.divisionYear, m.mapYear, m.generatedAt],
  );
  await connection.run("CHECKPOINT");
}

export async function writeDatabase(file: string, content: DatabaseContent): Promise<void> {
  const partial = `${file}.${process.pid}.tmp`;
  const discard = () => Promise.all([rm(partial, { force: true }), rm(`${partial}.wal`, { force: true })]);
  await discard();
  try {
    const instance = await DuckDBInstance.create(partial);
    const connection = await instance.connect();
    try {
      await fill(connection, content);
    } finally {
      connection.closeSync();
      instance.closeSync();
    }
    if (await exists(`${partial}.wal`)) throw new Error(`${partial}: WAL left after checkpoint`);
    await rm(`${file}.wal`, { force: true });
    await rename(partial, file);
  } catch (error) {
    await discard();
    throw error;
  }
}
