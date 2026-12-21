import { describe, expect, it } from "vitest";
import { decodeGpkgGeometry, gpkgUrl } from "./gpkg.ts";

function square(x: number, y: number): number[] {
  return [x, y, x + 1, y, x + 1, y + 1, x, y + 1, x, y];
}

function wkbPolygon(points: number[], little: boolean): Uint8Array {
  const bytes = new Uint8Array(1 + 4 + 4 + 4 + points.length * 8);
  const view = new DataView(bytes.buffer);
  view.setUint8(0, little ? 1 : 0);
  view.setUint32(1, 3, little);
  view.setUint32(5, 1, little);
  view.setUint32(9, points.length / 2, little);
  points.forEach((value, i) => view.setFloat64(13 + i * 8, value, little));
  return bytes;
}

function gpkg(wkb: Uint8Array, envelopeFlag: number): Uint8Array {
  const envelope = [0, 32, 48, 48, 64][envelopeFlag] ?? 0;
  const header = new Uint8Array(8 + envelope);
  header.set([0x47, 0x50, 0, (envelopeFlag << 1) | 1]);
  new DataView(header.buffer).setInt32(4, 28992, true);
  const out = new Uint8Array(header.length + wkb.length);
  out.set(header);
  out.set(wkb, header.length);
  return out;
}

function multi(parts: Uint8Array[]): Uint8Array {
  const head = new Uint8Array(9);
  const view = new DataView(head.buffer);
  view.setUint8(0, 1);
  view.setUint32(1, 6, true);
  view.setUint32(5, parts.length, true);
  const out = new Uint8Array(head.length + parts.reduce((s, p) => s + p.length, 0));
  out.set(head);
  let offset = head.length;
  for (const part of parts) {
    out.set(part, offset);
    offset += part.length;
  }
  return out;
}

describe("decodeGpkgGeometry", () => {
  it("reads a multipolygon with an envelope", () => {
    const geometry = decodeGpkgGeometry(gpkg(multi([wkbPolygon(square(0, 0), true), wkbPolygon(square(5, 5), false)]), 1));
    expect(geometry.type).toBe("MultiPolygon");
    expect(geometry.coordinates).toHaveLength(2);
    expect(geometry.coordinates[1]?.[0]?.[2]).toEqual([6, 6]);
  });

  it("wraps a single polygon without an envelope", () => {
    const geometry = decodeGpkgGeometry(gpkg(wkbPolygon(square(120000, 487000), true), 0));
    expect(geometry.coordinates).toEqual([[[[120000, 487000], [120001, 487000], [120001, 487001], [120000, 487001], [120000, 487000]]]]);
  });

  it("rejects data without the GeoPackage magic", () => {
    expect(() => decodeGpkgGeometry(new Uint8Array(16))).toThrow(/GeoPackage/);
  });
});

describe("gpkgUrl", () => {
  it("points to the PDOK download for the map year", () => {
    expect(gpkgUrl(2026)).toBe("https://service.pdok.nl/cbs/wijkenbuurten/2026/atom/downloads/wijkenbuurten_2026.gpkg");
  });
});
