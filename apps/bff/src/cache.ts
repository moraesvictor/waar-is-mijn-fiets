import { createHash } from "node:crypto";

export const CACHE_DATA = "public, max-age=300, s-maxage=3600, stale-while-revalidate=86400, stale-if-error=604800";
export const NO_STORE = "no-store";
export const VARY = "Accept-Encoding";

export const etagFor = (version: string, key: string) => `"${version}-${createHash("sha1").update(key).digest("hex").slice(0, 16)}"`;

const opaque = (tag: string) =>
  tag
    .trim()
    .replace(/^W\//, "")
    .replace(/^"|"$/g, "")
    .replace(/-(gzip|deflate|br|zstd)$/, "");

export function matchingEtag(ifNoneMatch: string | undefined, etag: string): string | null {
  if (!ifNoneMatch) return null;
  if (ifNoneMatch.trim() === "*") return etag;
  const target = opaque(etag);
  return ifNoneMatch.split(",").find((tag) => opaque(tag) === target)?.trim() ?? null;
}

export function etagForEncoding(etag: string | null, encoding: string | null): string | null {
  if (!etag || !encoding || !etag.startsWith("W/")) return etag;
  const strong = etag.slice(2);
  return strong.endsWith(`-${encoding}"`) ? strong : `${strong.slice(0, -1)}-${encoding}"`;
}
