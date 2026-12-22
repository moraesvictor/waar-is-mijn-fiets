import { existsSync } from "node:fs";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { openData, type Data } from "./data.ts";
import { downloadRelease, latestDataRelease } from "./release.ts";
import { writeStaticData } from "./static.ts";

const args = process.argv.slice(2);
const ifMissing = args.includes("--if-missing");
const target = args.find((arg) => !arg.startsWith("--"));
const directory = target ? resolve(process.env.INIT_CWD ?? process.cwd(), target) : fileURLToPath(new URL("../../web/public/data", import.meta.url));
const localDatabase = process.env.FIETS_DB ?? fileURLToPath(new URL("../../../data/out/fiets.duckdb", import.meta.url));
const repo = process.env.FIETS_DATA_REPO?.trim() || "moraesvictor/waar-is-mijn-fiets";

async function load(): Promise<{ data: Data; from: string; dispose: () => Promise<void> }> {
  if (existsSync(localDatabase)) {
    return { data: await openData(localDatabase, process.env.FIETS_MAP || undefined), from: localDatabase, dispose: async () => undefined };
  }
  const release = await latestDataRelease({ repo, token: process.env.GITHUB_TOKEN?.trim() || undefined });
  if (!release) throw new Error(`no data release found in ${repo}`);
  const base = await mkdtemp(join(tmpdir(), "fiets-static-"));
  const dispose = () => rm(base, { recursive: true, force: true });
  try {
    const local = await downloadRelease(release, base);
    return { data: await openData(local.databaseFile, local.mapFile), from: `${repo}@${release.tag}`, dispose };
  } catch (error) {
    await dispose();
    throw error;
  }
}

if (ifMissing && existsSync(join(directory, "summary.json"))) {
  process.stdout.write(`Static data already in ${directory}\n`);
} else {
  const { data, from, dispose } = await load();
  try {
    const files = await writeStaticData(data, directory);
    process.stdout.write(`Wrote ${files.length} files from ${from} (version ${data.version}, last period ${data.summary.lastPeriod}) to ${directory}\n`);
  } finally {
    await dispose();
  }
}
