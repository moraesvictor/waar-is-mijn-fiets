import type { Point } from "../map/geometry.ts";

export const PDOK_SEARCH = "https://api.pdok.nl/bzk/locatieserver/search/v3_1";

export const PLACE_TYPES = ["adres", "weg", "postcode", "buurt"] as const;

export type PlaceType = (typeof PLACE_TYPES)[number];

export interface Suggestion {
  id: string;
  label: string;
  type: PlaceType;
}

export interface Place {
  label: string;
  point: Point;
  code: string | null;
}

export const MIN_QUERY_LENGTH = 2;
export const SUGGESTION_ROWS = 7;

const isPlaceType = (value: unknown): value is PlaceType => (PLACE_TYPES as readonly unknown[]).includes(value);

const docsOf = (body: unknown): Record<string, unknown>[] => {
  const docs = (body as { response?: { docs?: unknown } } | null)?.response?.docs;
  return Array.isArray(docs) ? docs.filter((doc): doc is Record<string, unknown> => typeof doc === "object" && doc !== null) : [];
};

export function shortLabel(label: string): string {
  return label.replace(/,?\s+Amsterdam$/, "") || label;
}

export function parsePoint(wkt: unknown): Point | null {
  if (typeof wkt !== "string") return null;
  const match = /^POINT\s*\(\s*(-?\d+(?:\.\d+)?)\s+(-?\d+(?:\.\d+)?)\s*\)$/i.exec(wkt.trim());
  return match ? [Number(match[1]), Number(match[2])] : null;
}

async function get(endpoint: "suggest" | "lookup", params: [string, string][], signal?: AbortSignal): Promise<unknown> {
  const url = `${PDOK_SEARCH}/${endpoint}?${new URLSearchParams(params).toString()}`;
  const response = await fetch(url, { signal: signal ?? null, credentials: "omit", referrerPolicy: "origin" });
  if (!response.ok) throw new Error(`PDOK ${endpoint} failed with ${response.status}`);
  return response.json();
}

export async function suggest(query: string, signal?: AbortSignal): Promise<Suggestion[]> {
  const body = await get(
    "suggest",
    [
      ["q", query],
      ["fq", "gemeentenaam:Amsterdam"],
      ["fq", `type:(${PLACE_TYPES.join(" OR ")})`],
      ["fl", "id,weergavenaam,type"],
      ["rows", String(SUGGESTION_ROWS)],
    ],
    signal,
  );
  return docsOf(body).flatMap((doc) =>
    typeof doc["id"] === "string" && typeof doc["weergavenaam"] === "string" && isPlaceType(doc["type"]) ? [{ id: doc["id"], label: doc["weergavenaam"], type: doc["type"] }] : [],
  );
}

export async function lookup(id: string, signal?: AbortSignal): Promise<Place | null> {
  const body = await get(
    "lookup",
    [
      ["id", id],
      ["fl", "id,weergavenaam,centroide_ll,buurtcode"],
    ],
    signal,
  );
  const [doc] = docsOf(body);
  const point = parsePoint(doc?.["centroide_ll"]);
  if (!doc || !point) return null;
  const code = doc["buurtcode"];
  return { label: typeof doc["weergavenaam"] === "string" ? doc["weergavenaam"] : "", point, code: typeof code === "string" && code ? code : null };
}
