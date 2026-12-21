import { DatabaseSync } from "node:sqlite";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";

type Row = { region: string; period: string; value: number | null };
type ApiRow = { WijkenEnBuurten: string; Perioden: string; GeregistreerdeMisdrijven_1: number | null };

const FEED = "https://dataderden.cbs.nl/ODataFeed/odata/47022NED/TypedDataSet";
const CATEGORY = "1.2.3 ";
const PREFIXES = ["GM0363", "WK0363", "BU0363"];
const MUNICIPALITY = "GM0363";

const cacheDir = process.env.RAW_DIR ?? join(tmpdir(), "waar-is-mijn-fiets", "raw");
const gpkgPath = process.env.GPKG ?? join(tmpdir(), "waar-is-mijn-fiets", "wijkenbuurten_2025.gpkg");

async function fetchPrefix(prefix: string): Promise<Row[]> {
  const file = join(cacheDir, `47022NED_${CATEGORY.trim()}_${prefix}.json`);
  if (existsSync(file)) return JSON.parse(readFileSync(file, "utf8"));
  const params = new URLSearchParams({
    $format: "json",
    $filter: `SoortMisdrijf eq '${CATEGORY}' and startswith(WijkenEnBuurten,'${prefix}')`,
    $select: "WijkenEnBuurten,Perioden,GeregistreerdeMisdrijven_1",
  });
  let url: string | undefined = `${FEED}?${params}`;
  const rows: Row[] = [];
  while (url) {
    const res = await fetch(url);
    if (!res.ok) throw new Error(`${res.status} ${url}`);
    const body = (await res.json()) as { value: ApiRow[]; "odata.nextLink"?: string };
    for (const r of body.value) rows.push({ region: r.WijkenEnBuurten.trim(), period: r.Perioden, value: r.GeregistreerdeMisdrijven_1 });
    url = body["odata.nextLink"];
  }
  mkdirSync(cacheDir, { recursive: true });
  writeFileSync(file, JSON.stringify(rows));
  return rows;
}

type Buurt = { code: string; name: string; water: string; residents: number | null };

function loadMap(): Map<string, Buurt> {
  const db = new DatabaseSync(gpkgPath, { readOnly: true });
  const rows = db
    .prepare("SELECT buurtcode AS code, buurtnaam AS name, water, aantal_inwoners AS residents FROM buurten WHERE gemeentecode = ?")
    .all(MUNICIPALITY) as Buurt[];
  db.close();
  return new Map(rows.map((r) => [r.code, { ...r, residents: r.residents !== null && r.residents < 0 ? null : r.residents }]));
}

const pct = (a: number, b: number) => (b === 0 ? "n/a" : `${((100 * a) / b).toFixed(2)}%`);
const year = (p: string) => p.slice(0, 4);

function table(headers: string[], rows: (string | number)[][]) {
  console.log(`| ${headers.join(" | ")} |`);
  console.log(`| ${headers.map(() => "---").join(" | ")} |`);
  for (const r of rows) console.log(`| ${r.join(" | ")} |`);
  console.log("");
}

const all = (await Promise.all(PREFIXES.map(fetchPrefix))).flat();
const map = loadMap();
const bu = all.filter((r) => r.region.startsWith("BU"));
const gm = all.filter((r) => r.region === MUNICIPALITY);
const periods = [...new Set(all.map((r) => r.period))].sort();
const years = [...new Set(periods.map(year))];
const sum = (rows: Row[]) => rows.reduce((s, r) => s + (r.value ?? 0), 0);

console.log(`rows: ${all.length}, BU rows: ${bu.length}, periods: ${periods[0]} to ${periods.at(-1)}`);
const tableCodes = new Set(bu.map((r) => r.region));
const mapCodes = new Set(map.keys());
const onlyTable = [...tableCodes].filter((c) => !mapCodes.has(c));
const onlyMap = [...mapCodes].filter((c) => !tableCodes.has(c));
console.log(`BU codes in table: ${tableCodes.size}, in 2025 map: ${mapCodes.size}, table only: ${onlyTable.length} ${onlyTable.join(",")}, map only: ${onlyMap.length} ${onlyMap.map((c) => `${c} ${map.get(c)!.name}`).join(", ")}\n`);

console.log("## Q1 match per year\n");
table(
  ["year", "months", "GM0363", "sum BU", "BU in 2025 map", "BU not in map", "% not in map", "GM minus sum BU", "% GM not in BU"],
  years.map((y) => {
    const b = bu.filter((r) => year(r.period) === y);
    const g = sum(gm.filter((r) => year(r.period) === y));
    const tot = sum(b);
    const inMap = sum(b.filter((r) => mapCodes.has(r.region)));
    const months = new Set(b.map((r) => r.period)).size;
    return [y, months, g, tot, inMap, tot - inMap, pct(tot - inMap, tot), g - tot, pct(g - tot, g)];
  }),
);

console.log("## Q2 code activity per year\n");
const nonZero = (y: string) => new Set(bu.filter((r) => year(r.period) === y && (r.value ?? 0) > 0).map((r) => r.region));
const nullRows = (y: string) => bu.filter((r) => year(r.period) === y && r.value === null).length;
table(
  ["year", "BU codes with rows", "BU codes with count > 0", "of which not in 2025 map", "null values"],
  years.map((y) => {
    const nz = nonZero(y);
    const withRows = new Set(bu.filter((r) => year(r.period) === y).map((r) => r.region)).size;
    return [y, withRows, nz.size, [...nz].filter((c) => !mapCodes.has(c)).length, nullRows(y)];
  }),
);
for (const c of onlyTable) {
  const perYear = years.map((y) => sum(bu.filter((r) => r.region === c && year(r.period) === y)));
  console.log(`${c}: ${perYear.join(" ")}`);
}
console.log("");

const last = periods.slice(-12);
const prev = periods.slice(-24, -12);
console.log(`## Q3 population (last 12 months ${last[0]} to ${last.at(-1)})\n`);
const land = [...map.values()].filter((b) => b.water === "NEE");
const last12 = new Map<string, number>();
for (const r of bu) if (last.includes(r.period)) last12.set(r.region, (last12.get(r.region) ?? 0) + (r.value ?? 0));
const totalLast = [...last12.values()].reduce((a, b) => a + b, 0);
const res = land.map((b) => b.residents ?? 0).sort((a, b) => a - b);
const q = (p: number) => res[Math.min(res.length - 1, Math.floor(p * res.length))];
console.log(`land neighbourhoods: ${land.length}, water: ${map.size - land.length}, residents null: ${land.filter((b) => b.residents === null).length}`);
console.log(`residents min ${res[0]}, p10 ${q(0.1)}, p25 ${q(0.25)}, median ${q(0.5)}, p75 ${q(0.75)}, p90 ${q(0.9)}, max ${res.at(-1)}\n`);
table(
  ["residents under", "neighbourhoods", "% of land", "thefts last 12m", "% of city last 12m"],
  [10, 50, 100, 200, 500, 1000].map((x) => {
    const small = land.filter((b) => (b.residents ?? 0) < x);
    const t = small.reduce((s, b) => s + (last12.get(b.code) ?? 0), 0);
    return [x, small.length, pct(small.length, land.length), t, pct(t, totalLast)];
  }),
);
const waterThefts = [...map.values()].filter((b) => b.water === "JA").reduce((s, b) => s + (last12.get(b.code) ?? 0), 0);
console.log(`thefts last 12m in water neighbourhoods: ${waterThefts}\n`);
const rate = (b: Buurt) => (b.residents ? (1000 * (last12.get(b.code) ?? 0)) / b.residents : Infinity);
console.log("top 20 by rate per 1,000 residents (land):\n");
table(
  ["code", "name", "residents", "thefts last 12m", "per 1,000"],
  land
    .filter((b) => (last12.get(b.code) ?? 0) > 0)
    .sort((a, b) => rate(b) - rate(a))
    .slice(0, 20)
    .map((b) => [b.code, b.name, b.residents ?? "null", last12.get(b.code) ?? 0, rate(b) === Infinity ? "inf" : rate(b).toFixed(0)]),
);
console.log("small neighbourhoods with the most thefts (residents < 500):\n");
table(
  ["code", "name", "residents", "thefts last 12m"],
  land
    .filter((b) => (b.residents ?? 0) < 500)
    .sort((a, b) => (last12.get(b.code) ?? 0) - (last12.get(a.code) ?? 0))
    .slice(0, 15)
    .map((b) => [b.code, b.name, b.residents ?? "null", last12.get(b.code) ?? 0]),
);

console.log(`## Q4 last 12 months (${last[0]} to ${last.at(-1)}) vs previous 12 (${prev[0]} to ${prev.at(-1)})\n`);
const window = (rows: Row[], ps: string[]) => sum(rows.filter((r) => ps.includes(r.period)));
const trend = (a: number, b: number) => {
  if (b === 0) return "n/a";
  const d = (100 * (a - b)) / b;
  return `${d >= 0 ? "+" : ""}${d.toFixed(1)}% ${Math.abs(d) < 5 ? "stable" : d > 0 ? "up" : "down"}`;
};
const gmLast = window(gm, last);
const gmPrev = window(gm, prev);
const buPrev = window(bu, prev);
table(
  ["scope", "last 12m", "previous 12m", "change"],
  [
    ["GM0363", gmLast, gmPrev, trend(gmLast, gmPrev)],
    ["sum of BU", totalLast, buPrev, trend(totalLast, buPrev)],
  ],
);
const prev12 = new Map<string, number>();
for (const r of bu) if (prev.includes(r.period)) prev12.set(r.region, (prev12.get(r.region) ?? 0) + (r.value ?? 0));
table(
  ["rank", "code", "name", "residents", "last 12m", "previous 12m", "change"],
  [...last12.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 10)
    .map(([c, v], i) => [i + 1, c, map.get(c)?.name ?? "not in map", map.get(c)?.residents ?? "", v, prev12.get(c) ?? 0, trend(v, prev12.get(c) ?? 0)]),
);
const monthly = periods.slice(-24).map((p) => [p, sum(gm.filter((r) => r.period === p)), sum(bu.filter((r) => r.period === p))]);
console.log("monthly GM vs sum BU, last 24 months:\n");
table(["period", "GM0363", "sum BU"], monthly);
