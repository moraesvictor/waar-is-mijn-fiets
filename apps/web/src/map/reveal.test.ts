import { describe, expect, it } from "vitest";
import { clearArea, MARGIN, needsMove, offsetFor, targetZoom } from "./reveal.ts";

const size = { width: 390, height: 490 };
const stage = { left: 0, top: 350, right: 390, bottom: 840 };

describe("clearArea", () => {
  it("keeps clear of a bottom sheet and of the part below the screen", () => {
    const sheet = { left: 8, top: 660, right: 382, bottom: 836 };
    expect(clearArea(stage, sheet, 844)).toEqual({ top: MARGIN, right: MARGIN, bottom: 840 - 660 + MARGIN, left: MARGIN });
    expect(clearArea({ ...stage, top: -100, bottom: 390 }, null, 640)).toEqual({ top: 100 + MARGIN, right: MARGIN, bottom: MARGIN, left: MARGIN });
  });

  it("keeps clear of a side panel on wide screens", () => {
    const map = { left: 400, top: 64, right: 1440, bottom: 900 };
    const panel = { left: 412, top: 76, right: 732, bottom: 300 };
    expect(clearArea(map, panel, 900).left).toBe(332 + MARGIN);
  });
});

describe("needsMove", () => {
  const padding = { top: 16, right: 16, bottom: 196, left: 16 };

  it("moves when the neighbourhood is under the panel or too small to see", () => {
    expect(needsMove({ left: 100, top: 400, right: 200, bottom: 450 }, size, padding)).toBe(true);
    expect(needsMove({ left: 100, top: 100, right: 110, bottom: 108 }, size, padding)).toBe(true);
    expect(needsMove({ left: 100, top: 100, right: 200, bottom: 180 }, size, padding)).toBe(false);
  });

  it("does not move when there is no room left", () => {
    expect(needsMove({ left: 0, top: 0, right: 10, bottom: 10 }, { width: 0, height: 0 }, padding)).toBe(false);
  });
});

describe("targetZoom", () => {
  it("zooms in to show the neighbourhood but never past the point where it fits", () => {
    expect(targetZoom(10, 18)).toBe(15);
    expect(targetZoom(10, 14)).toBe(11.5);
    expect(targetZoom(13, 14)).toBe(13);
    expect(targetZoom(15, 14)).toBe(13.5);
    expect(targetZoom(16, 20)).toBe(16);
  });
});

it("offsets the centre into the clear area", () => {
  expect(offsetFor({ top: 16, right: 16, bottom: 196, left: 16 })).toEqual([0, -90]);
  expect(offsetFor({ top: 16, right: 16, bottom: 16, left: 348 })).toEqual([166, 0]);
});
