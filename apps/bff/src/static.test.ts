import { mkdtemp, readdir, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { dataPaths } from "@fiets/core";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createApp } from "./app.ts";
import { openData, type Data } from "./data.ts";
import { writeStaticData } from "./static.ts";
import { createFixture } from "./test/fixture.ts";

let data: Data;
let directory: string;
const disposers: (() => Promise<void>)[] = [];

beforeAll(async () => {
  const fixture = await createFixture();
  disposers.push(fixture.dispose);
  data = await openData(fixture.file);
  const base = await mkdtemp(join(tmpdir(), "fiets-static-test-"));
  disposers.push(() => rm(base, { recursive: true, force: true }));
  directory = join(base, "data");
  await writeStaticData(data, directory);
});

afterAll(() => Promise.all(disposers.map((dispose) => dispose())));

const file = (path: string) => readFile(join(directory, path.replace(/^\/data\//, "")), "utf8");

describe("writeStaticData", () => {
  it("writes one file per route and one series per neighbourhood", async () => {
    expect((await readdir(directory)).sort()).toEqual(["map.json", "neighbourhoods.json", "series", "summary.json"]);
    expect((await readdir(join(directory, "series"))).sort()).toEqual(["BU0363AA01.json", "BU0363AD01.json", "BU0363AH05.json"]);
  });

  it.each([
    ["/api/summary", dataPaths.summary],
    ["/api/neighbourhoods", dataPaths.neighbourhoods],
    ["/api/map", dataPaths.map],
    ["/api/neighbourhoods/BU0363AA01/series", dataPaths.series("BU0363AA01")],
    ["/api/neighbourhoods/BU0363AD01/series", dataPaths.series("BU0363AD01")],
    ["/api/neighbourhoods/BU0363AH05/series", dataPaths.series("BU0363AH05")],
  ])("%s equals %s", async (route, path) => {
    const res = await createApp(data).request(route);
    expect(res.status).toBe(200);
    const body = await res.text();
    const written = await file(path);
    expect(written).toBe(body);
    expect(JSON.parse(written)).toEqual(JSON.parse(body));
  });

  it("replaces an older export", async () => {
    await writeStaticData(data, directory);
    expect(await readdir(join(directory, ".."))).toEqual(["data"]);
  });
});
