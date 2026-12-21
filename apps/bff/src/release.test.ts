import { createHash } from "node:crypto";
import { existsSync } from "node:fs";
import { mkdtemp, readdir, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createReleaseSync, downloadRelease, latestDataRelease, parseManifest } from "./release.ts";

const REPO = "moraesvictor/waar-is-mijn-fiets";
const API = `https://api.github.com/repos/${REPO}/releases?per_page=100`;
const sha = (text: string) => createHash("sha256").update(text).digest("hex");
const assetUrl = (tag: string, name: string) => `https://github.com/${REPO}/releases/download/${tag}/${name}`;

interface FakeRelease {
  tag: string;
  files: Record<string, string>;
  manifestSha?: Record<string, string>;
  draft?: boolean;
}

function fakeGitHub(releases: FakeRelease[]) {
  const body = (tag: string, name: string) => {
    const release = releases.find((r) => r.tag === tag);
    if (!release) return null;
    if (name === "manifest.json") {
      return JSON.stringify({
        mapYear: 2025,
        files: Object.entries(release.files).map(([file, content]) => ({ name: file, bytes: content.length, sha256: release.manifestSha?.[file] ?? sha(content) })),
      });
    }
    return release.files[name] ?? null;
  };
  return vi.fn<typeof fetch>(async (input) => {
    const url = String(input);
    if (url === API) {
      const list = releases.map((r) => ({
        tag_name: r.tag,
        draft: r.draft ?? false,
        prerelease: false,
        assets: [...Object.keys(r.files), "manifest.json"].map((name) => ({ name, browser_download_url: assetUrl(r.tag, name) })),
      }));
      list.push({ tag_name: "v1.0.0", draft: false, prerelease: false, assets: [] });
      return new Response(JSON.stringify(list), { status: 200 });
    }
    const match = /\/releases\/download\/([^/]+)\/([^/]+)$/.exec(url);
    const content = match ? body(match[1] ?? "", match[2] ?? "") : null;
    return content === null ? new Response("not found", { status: 404 }) : new Response(content, { status: 200 });
  });
}

async function latestOf(fetch: typeof globalThis.fetch) {
  const release = await latestDataRelease({ repo: REPO, fetch });
  if (!release) throw new Error("no release");
  return release;
}

const files = (version: string) => ({ "fiets.duckdb": `database ${version}`, "neighbourhoods-2025.topojson": `map ${version}` });

let dir: string;
beforeEach(async () => {
  dir = await mkdtemp(join(tmpdir(), "fiets-release-"));
});
afterEach(() => rm(dir, { recursive: true, force: true }));

describe("latestDataRelease", () => {
  it("picks the newest published data-YYYY-MM tag", async () => {
    const fetch = fakeGitHub([
      { tag: "data-2026-11", files: files("11") },
      { tag: "data-2027-01", files: files("01"), draft: true },
      { tag: "data-2026-12", files: files("12") },
    ]);
    const latest = await latestDataRelease({ repo: REPO, fetch });
    expect(latest?.tag).toBe("data-2026-12");
    expect(latest?.assets.get("fiets.duckdb")).toBe(assetUrl("data-2026-12", "fiets.duckdb"));
  });

  it("sends the token only when one is set", async () => {
    const fetch = fakeGitHub([]);
    await latestDataRelease({ repo: REPO, fetch });
    await latestDataRelease({ repo: REPO, fetch, token: "secret" });
    expect(new Headers(fetch.mock.calls[0]?.[1]?.headers).get("authorization")).toBeNull();
    expect(new Headers(fetch.mock.calls[1]?.[1]?.headers).get("authorization")).toBe("Bearer secret");
  });

  it("returns null without data releases and fails on an API error", async () => {
    expect(await latestDataRelease({ repo: REPO, fetch: fakeGitHub([]) })).toBeNull();
    const failing = vi.fn(async () => new Response("rate limited", { status: 403 }));
    await expect(latestDataRelease({ repo: REPO, fetch: failing })).rejects.toThrow("answered 403");
  });
});

describe("downloadRelease", () => {
  it("downloads every manifest file and checks the sha256", async () => {
    const fetch = fakeGitHub([{ tag: "data-2026-12", files: files("12") }]);
    const local = await downloadRelease(await latestOf(fetch), dir, { fetch });
    expect(local).toEqual({
      tag: "data-2026-12",
      directory: join(dir, "data-2026-12"),
      databaseFile: join(dir, "data-2026-12", "fiets.duckdb"),
      mapFile: join(dir, "data-2026-12", "neighbourhoods-2025.topojson"),
    });
    expect(await readFile(local.databaseFile, "utf8")).toBe("database 12");
    expect((await readdir(local.directory)).sort()).toEqual(["fiets.duckdb", "neighbourhoods-2025.topojson"]);
  });

  it("rejects a file whose sha256 does not match and leaves nothing behind", async () => {
    const fetch = fakeGitHub([{ tag: "data-2026-12", files: files("12"), manifestSha: { "fiets.duckdb": sha("something else") } }]);
    await expect(downloadRelease(await latestOf(fetch), dir, { fetch })).rejects.toThrow("does not match the manifest");
    expect(existsSync(join(dir, "data-2026-12"))).toBe(false);
  });

  it("rejects a missing asset", async () => {
    const fetch = fakeGitHub([{ tag: "data-2026-12", files: files("12") }]);
    const latest = await latestOf(fetch);
    const assets = new Map(latest.assets);
    assets.delete("neighbourhoods-2025.topojson");
    await expect(downloadRelease({ tag: latest.tag, assets }, dir, { fetch })).rejects.toThrow("has no asset neighbourhoods-2025.topojson");
  });
});

describe("parseManifest", () => {
  it("refuses unsafe names, bad hashes and a manifest without the database", () => {
    const valid = { name: "fiets.duckdb", bytes: 1, sha256: sha("x") };
    expect(() => parseManifest(JSON.stringify({ files: [valid, { ...valid, name: "../evil" }] }))).toThrow("invalid file name");
    expect(() => parseManifest(JSON.stringify({ files: [{ ...valid, sha256: "abc" }] }))).toThrow("invalid sha256");
    expect(() => parseManifest(JSON.stringify({ files: [{ ...valid, name: "map.topojson" }] }))).toThrow("does not list fiets.duckdb");
  });
});

describe("createReleaseSync", () => {
  it("loads the latest release, keeps it while unchanged and hot swaps to a newer one", async () => {
    const releases: FakeRelease[] = [{ tag: "data-2026-11", files: files("11") }];
    const fetch = fakeGitHub(releases);
    const open = vi.fn(async (databaseFile: string, mapFile: string | undefined) => ({ database: await readFile(databaseFile, "utf8"), map: await readFile(mapFile ?? "", "utf8") }));
    const sync = createReleaseSync({ repo: REPO, fetch, directory: dir, open });

    expect(sync.current()).toBeNull();
    expect(await sync.sync()).toEqual({ status: "loaded", tag: "data-2026-11", previous: null });
    expect(sync.current()).toEqual({ database: "database 11", map: "map 11" });

    expect(await sync.sync()).toEqual({ status: "unchanged", tag: "data-2026-11" });
    expect(open).toHaveBeenCalledTimes(1);

    releases.push({ tag: "data-2026-12", files: files("12") });
    expect(await sync.sync()).toEqual({ status: "loaded", tag: "data-2026-12", previous: "data-2026-11" });
    expect(sync.current()).toEqual({ database: "database 12", map: "map 12" });
    expect(sync.tag()).toBe("data-2026-12");
    expect(await readdir(dir)).toEqual(["data-2026-12"]);
  });

  it("keeps serving the current data when a newer release is broken", async () => {
    const releases: FakeRelease[] = [{ tag: "data-2026-11", files: files("11") }];
    const fetch = fakeGitHub(releases);
    const sync = createReleaseSync({ repo: REPO, fetch, directory: dir, open: async (databaseFile: string) => readFile(databaseFile, "utf8") });
    await sync.sync();

    releases.push({ tag: "data-2026-12", files: files("12"), manifestSha: { "fiets.duckdb": sha("tampered") } });
    await expect(sync.sync()).rejects.toThrow("does not match the manifest");
    expect(sync.current()).toBe("database 11");
    expect(await readdir(dir)).toEqual(["data-2026-11"]);
  });

  it("drops the download when the database does not open", async () => {
    const fetch = fakeGitHub([{ tag: "data-2026-12", files: files("12") }]);
    const sync = createReleaseSync({ repo: REPO, fetch, directory: dir, open: async () => Promise.reject(new Error("corrupt")) });
    await expect(sync.sync()).rejects.toThrow("corrupt");
    expect(sync.current()).toBeNull();
    expect(await readdir(dir)).toEqual([]);
  });

  it("shares one run between concurrent calls", async () => {
    const fetch = fakeGitHub([{ tag: "data-2026-12", files: files("12") }]);
    const open = vi.fn(async () => "ok");
    const sync = createReleaseSync({ repo: REPO, fetch, directory: dir, open });
    const [a, b] = await Promise.all([sync.sync(), sync.sync()]);
    expect(a).toBe(b);
    expect(open).toHaveBeenCalledTimes(1);
  });
});
