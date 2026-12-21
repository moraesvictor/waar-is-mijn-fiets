import { describe, expect, it } from "vitest";
import { classifyChange, compareLastTwelveMonths, periodRange, ratePerThousand, type MonthlyCount } from "./index.ts";

describe("ratePerThousand", () => {
  it("computes thefts per 1,000 residents", () => {
    expect(ratePerThousand(98, 315)).toBeCloseTo(311.1, 1);
  });

  it("hides the rate under 200 residents", () => {
    expect(ratePerThousand(68, 105)).toBeNull();
    expect(ratePerThousand(94, 0)).toBeNull();
    expect(ratePerThousand(5, null)).toBeNull();
  });

  it("shows the rate at exactly 200 residents", () => {
    expect(ratePerThousand(2, 200)).toBe(10);
  });

  it("accepts a custom cut-off", () => {
    expect(ratePerThousand(10, 300, 500)).toBeNull();
  });
});

describe("classifyChange", () => {
  it("labels changes under 5% as stable", () => {
    expect(classifyChange(233, 236)).toBe("stable");
    expect(classifyChange(183, 179)).toBe("stable");
  });

  it("labels larger changes as up or down", () => {
    expect(classifyChange(12413, 13232)).toBe("down");
    expect(classifyChange(168, 151)).toBe("up");
  });

  it("needs at least 30 thefts in each window", () => {
    expect(classifyChange(29, 60)).toBe("insufficient");
    expect(classifyChange(60, 29)).toBe("insufficient");
    expect(classifyChange(30, 30)).toBe("stable");
    expect(classifyChange(40, 0)).toBe("insufficient");
  });
});

describe("compareLastTwelveMonths", () => {
  const series: MonthlyCount[] = periodRange("2024MM12", "2026MM11").map((period) => ({ period, thefts: period >= "2025MM12" ? 10 : 20 }));

  it("splits the last 24 months into two windows", () => {
    const result = compareLastTwelveMonths([{ period: "2024MM11", thefts: 999 }, ...series], "2026MM11");
    expect(result.last).toEqual({ from: "2025MM12", to: "2026MM11", thefts: 120 });
    expect(result.previous).toEqual({ from: "2024MM12", to: "2025MM11", thefts: 240 });
    expect(result.changePercent).toBe(-50);
    expect(result.trend).toBe("down");
  });

  it("treats missing months as zero", () => {
    const result = compareLastTwelveMonths([{ period: "2026MM01", thefts: 5 }], "2026MM11");
    expect(result.last.thefts).toBe(5);
    expect(result.previous.thefts).toBe(0);
    expect(result.changePercent).toBeNull();
    expect(result.trend).toBe("insufficient");
  });

  it("rejects a non monthly last period", () => {
    expect(() => compareLastTwelveMonths(series, "2026JJ00")).toThrow();
  });
});
