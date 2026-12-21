import { describe, expect, it } from "vitest";
import { buildScale, classRanges, colourFor, ORANGES } from "./scale.ts";

const counts = [0, 0, 1, 2, 3, 4, 5, 8, 10, 11, 14, 18, 21, 25, 30, 36, 40, 56, 90, 233];

describe("buildScale", () => {
  it("makes five classes with rounded breaks from quantiles", () => {
    const scale = buildScale(counts, 1);
    expect(scale.breaks).toEqual([3, 9, 20, 35]);
    expect(scale.levelOf(0)).toBe(0);
    expect(scale.levelOf(2)).toBe(0);
    expect(scale.levelOf(3)).toBe(1);
    expect(scale.levelOf(19)).toBe(2);
    expect(scale.levelOf(20)).toBe(3);
    expect(scale.levelOf(233)).toBe(4);
  });

  it("classifies rates on the value rounded to one decimal", () => {
    const scale = buildScale([0.5, 3.8, 4.2, 7.9, 9, 12, 14, 21, 33, 311.1], 0.1);
    expect(scale.breaks).toEqual([4, 9, 15, 25]);
    expect(scale.levelOf(3.94)).toBe(0);
    expect(scale.levelOf(3.96)).toBe(1);
    expect(scale.levelOf(311.1)).toBe(4);
  });

  it("drops duplicate breaks when values are concentrated", () => {
    const scale = buildScale([0, 0, 0, 0, 0, 0, 0, 0, 1, 50], 1);
    expect(scale.breaks).toEqual([1]);
    expect(scale.levelOf(0)).toBe(0);
    expect(scale.levelOf(50)).toBe(1);
  });
});

describe("classRanges", () => {
  it("gives inclusive integer ranges with an open top class", () => {
    expect(classRanges(buildScale(counts, 1))).toEqual([
      { from: 0, to: 2 },
      { from: 3, to: 8 },
      { from: 9, to: 19 },
      { from: 20, to: 34 },
      { from: 35, to: null },
    ]);
  });

  it("uses one decimal steps for rates", () => {
    const [first] = classRanges(buildScale([0.5, 3.8, 4.2, 7.9, 9, 12, 14, 21, 33, 311.1], 0.1));
    expect(first?.from).toBe(0);
    expect(first?.to).toBeCloseTo(3.9, 10);
  });
});

describe("colourFor", () => {
  it("spreads fewer classes over the whole orange ramp", () => {
    expect(colourFor(0, 5)).toBe(ORANGES[0]);
    expect(colourFor(4, 5)).toBe(ORANGES[4]);
    expect(colourFor(0, 2)).toBe(ORANGES[0]);
    expect(colourFor(1, 2)).toBe(ORANGES[4]);
  });
});
