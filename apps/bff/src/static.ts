import { mkdir, rename, rm, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { dataPaths, DATA_BASE } from "@fiets/core";
import { createApp } from "./app.ts";
import type { Data } from "./data.ts";

export interface StaticFile {
  route: string;
  path: string;
  body: string;
}

export function staticRoutes(data: Data): { route: string; path: string }[] {
  return [
    { route: "/api/summary", path: dataPaths.summary },
    { route: "/api/neighbourhoods", path: dataPaths.neighbourhoods },
    { route: "/api/map", path: dataPaths.map },
    ...data.neighbourhoods.neighbourhoods.map(({ code }) => ({ route: `/api/neighbourhoods/${code}/series`, path: dataPaths.series(code) })),
  ];
}

export async function staticFiles(data: Data): Promise<StaticFile[]> {
  const app = createApp(data);
  return Promise.all(
    staticRoutes(data).map(async ({ route, path }) => {
      const res = await app.request(route);
      if (res.status !== 200) throw new Error(`${route} answered ${res.status}`);
      return { route, path, body: await res.text() };
    }),
  );
}

export async function writeStaticData(data: Data, directory: string): Promise<StaticFile[]> {
  const files = await staticFiles(data);
  const staging = `${directory}.partial`;
  await rm(staging, { recursive: true, force: true });
  for (const file of files) {
    const target = join(staging, file.path.slice(DATA_BASE.length + 1));
    await mkdir(dirname(target), { recursive: true });
    await writeFile(target, file.body);
  }
  await rm(directory, { recursive: true, force: true });
  await mkdir(dirname(directory), { recursive: true });
  await rename(staging, directory);
  return files;
}
