import { createHash } from "node:crypto";
import { createWriteStream } from "node:fs";
import { mkdir, rename, rm } from "node:fs/promises";
import { join } from "node:path";
import { Readable, Transform } from "node:stream";
import { pipeline } from "node:stream/promises";
import type { ReadableStream as WebReadableStream } from "node:stream/web";

const DATA_TAG = /^data-\d{4}-\d{2}$/;
const SAFE_NAME = /^[A-Za-z0-9][A-Za-z0-9._-]*$/;
const SHA256 = /^[0-9a-f]{64}$/;
const DATABASE_NAME = "fiets.duckdb";

export interface ReleaseOptions {
  repo: string;
  token?: string | undefined;
  fetch?: typeof fetch;
}

export interface RemoteRelease {
  tag: string;
  assets: ReadonlyMap<string, string>;
}

export interface ManifestFile {
  name: string;
  bytes: number;
  sha256: string;
}

export interface LocalRelease {
  tag: string;
  directory: string;
  databaseFile: string;
  mapFile: string | undefined;
}

interface GitHubRelease {
  tag_name: string;
  draft: boolean;
  prerelease: boolean;
  assets: { name: string; browser_download_url: string }[];
}

const apiHeaders = (token: string | undefined): Record<string, string> => ({
  accept: "application/vnd.github+json",
  "x-github-api-version": "2022-11-28",
  "user-agent": "waar-is-mijn-fiets-bff",
  ...(token ? { authorization: `Bearer ${token}` } : {}),
});

export async function latestDataRelease({ repo, token, fetch: get = fetch }: ReleaseOptions): Promise<RemoteRelease | null> {
  const res = await get(`https://api.github.com/repos/${repo}/releases?per_page=100`, { headers: apiHeaders(token) });
  if (!res.ok) throw new Error(`GitHub releases of ${repo} answered ${res.status}`);
  const releases = (await res.json()) as GitHubRelease[];
  const latest = releases
    .filter((release) => DATA_TAG.test(release.tag_name) && !release.draft && !release.prerelease)
    .sort((a, b) => b.tag_name.localeCompare(a.tag_name))[0];
  if (!latest) return null;
  return { tag: latest.tag_name, assets: new Map(latest.assets.map((asset) => [asset.name, asset.browser_download_url])) };
}

export function parseManifest(text: string): ManifestFile[] {
  const manifest = JSON.parse(text) as { files?: unknown };
  if (!Array.isArray(manifest.files)) throw new Error("manifest.json has no files list");
  const files = manifest.files.map((file: Partial<ManifestFile>) => {
    if (typeof file.name !== "string" || !SAFE_NAME.test(file.name)) throw new Error(`manifest.json has an invalid file name: ${String(file.name)}`);
    if (typeof file.sha256 !== "string" || !SHA256.test(file.sha256)) throw new Error(`manifest.json has an invalid sha256 for ${file.name}`);
    return { name: file.name, bytes: Number(file.bytes), sha256: file.sha256 };
  });
  if (!files.some((file) => file.name === DATABASE_NAME)) throw new Error(`manifest.json does not list ${DATABASE_NAME}`);
  return files;
}

async function download(get: typeof fetch, url: string, target: string): Promise<string> {
  const res = await get(url, { headers: { "user-agent": "waar-is-mijn-fiets-bff" }, redirect: "follow" });
  if (!res.ok || !res.body) throw new Error(`${url} answered ${res.status}`);
  const hash = createHash("sha256");
  const tap = new Transform({
    transform(chunk: Buffer, _encoding, done) {
      hash.update(chunk);
      done(null, chunk);
    },
  });
  await pipeline(Readable.fromWeb(res.body as WebReadableStream<Uint8Array>), tap, createWriteStream(target));
  return hash.digest("hex");
}

export async function downloadRelease(release: RemoteRelease, baseDirectory: string, { fetch: get = fetch }: Pick<ReleaseOptions, "fetch"> = {}): Promise<LocalRelease> {
  const directory = join(baseDirectory, release.tag);
  await rm(directory, { recursive: true, force: true });
  await mkdir(directory, { recursive: true });
  try {
    const manifestUrl = release.assets.get("manifest.json");
    if (!manifestUrl) throw new Error(`${release.tag} has no manifest.json`);
    const manifestRes = await get(manifestUrl, { headers: { "user-agent": "waar-is-mijn-fiets-bff" }, redirect: "follow" });
    if (!manifestRes.ok) throw new Error(`${manifestUrl} answered ${manifestRes.status}`);
    const files = parseManifest(await manifestRes.text());

    for (const file of files) {
      const url = release.assets.get(file.name);
      if (!url) throw new Error(`${release.tag} has no asset ${file.name}`);
      const partial = join(directory, `${file.name}.part`);
      const sha256 = await download(get, url, partial);
      if (sha256 !== file.sha256) throw new Error(`${release.tag}/${file.name}: sha256 ${sha256} does not match the manifest ${file.sha256}`);
      await rename(partial, join(directory, file.name));
    }

    const map = files.find((file) => file.name.endsWith(".topojson"));
    return { tag: release.tag, directory, databaseFile: join(directory, DATABASE_NAME), mapFile: map ? join(directory, map.name) : undefined };
  } catch (error) {
    await rm(directory, { recursive: true, force: true });
    throw error;
  }
}

export interface ReleaseSyncOptions<T> extends ReleaseOptions {
  directory: string;
  open: (databaseFile: string, mapFile: string | undefined) => Promise<T>;
}

export type SyncResult = { status: "unchanged"; tag: string } | { status: "loaded"; tag: string; previous: string | null } | { status: "none" };

export function createReleaseSync<T>({ directory, open, ...options }: ReleaseSyncOptions<T>) {
  let current: { release: LocalRelease; data: T } | null = null;
  let running: Promise<SyncResult> | null = null;

  const run = async (): Promise<SyncResult> => {
    const latest = await latestDataRelease(options);
    if (!latest) return { status: "none" };
    if (current?.release.tag === latest.tag) return { status: "unchanged", tag: latest.tag };
    const release = await downloadRelease(latest, directory, options);
    let data: T;
    try {
      data = await open(release.databaseFile, release.mapFile);
    } catch (error) {
      await rm(release.directory, { recursive: true, force: true });
      throw error;
    }
    const previous = current;
    current = { release, data };
    if (previous) await rm(previous.release.directory, { recursive: true, force: true });
    return { status: "loaded", tag: release.tag, previous: previous?.release.tag ?? null };
  };

  return {
    current: () => current?.data ?? null,
    tag: () => current?.release.tag ?? null,
    sync: () => {
      running ??= run().finally(() => {
        running = null;
      });
      return running;
    },
  };
}
