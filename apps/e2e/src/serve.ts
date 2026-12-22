import { readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { openData } from "@fiets/bff/src/data.ts";
import { writeStaticData } from "@fiets/bff/src/static.ts";
import { createFixture } from "@fiets/bff/src/test/fixture.ts";
import { build, preview } from "vite";
import { PORT, topology } from "./site.ts";

const root = fileURLToPath(new URL("../../web", import.meta.url));

async function siteHeaders(directory: string): Promise<Record<string, string>> {
  const [everyPath = ""] = (await readFile(join(directory, "_headers"), "utf8")).split(/\n\s*\n/);
  return Object.fromEntries(
    everyPath
      .split("\n")
      .slice(1)
      .map((line) => line.trim().split(/:\s+(.*)/))
      .flatMap(([name, value]) => (name && value ? [[name, value]] : [])),
  );
}

async function writeFixtureData(directory: string) {
  const fixture = await createFixture();
  try {
    const map = `${fixture.file}.topojson`;
    await writeFile(map, JSON.stringify(topology));
    await writeStaticData(await openData(fixture.file, map), directory);
  } finally {
    await fixture.dispose();
  }
}

const site = fileURLToPath(new URL("../dist", import.meta.url));
const configFile = join(root, "vite.config.ts");
await build({ root, configFile, logLevel: "warn", build: { outDir: site, emptyOutDir: true } });
await writeFixtureData(join(site, "data"));

const server = await preview({
  root,
  configFile,
  build: { outDir: site },
  preview: { port: PORT, strictPort: true, headers: await siteHeaders(site) },
});
server.printUrls();
