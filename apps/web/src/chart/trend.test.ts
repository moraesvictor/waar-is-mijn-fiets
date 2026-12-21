import { describe, expect, it } from "vitest";
import { series } from "../test/api.ts";
import { labelEvery, niceTicks, trendFacts, yearlyRows } from "./trend.ts";

describe("yearlyRows", () => {
  it("groups months per year with totals and marks the incomplete year", () => {
    const rows = yearlyRows(series.months);
    expect(rows).toHaveLength(15);
    expect(rows[0]).toMatchObject({ year: 2012, total: 42, complete: true });
    expect(rows[0]?.months).toEqual([2, 3, 4, 5, 2, 3, 4, 5, 2, 3, 4, 5]);
    expect(rows.at(-1)).toMatchObject({ year: 2026, total: 37, complete: false });
    expect(rows.at(-1)?.months.at(-1)).toBeNull();
  });
});

describe("trendFacts", () => {
  it("finds the peak month and the busiest and quietest full years", () => {
    const facts = trendFacts(series.months);
    expect(facts?.peak).toEqual({ period: "2018MM10", thefts: 25 });
    expect(facts?.busiest).toMatchObject({ year: 2018, total: 64 });
    expect(facts?.quietest).toMatchObject({ year: 2020, total: 12 });
    expect(trendFacts([])).toBeNull();
  });

  it("ignores incomplete years for busiest and quietest", () => {
    const facts = trendFacts([{ period: "2026MM01", thefts: 1 }]);
    expect(facts?.busiest).toBeNull();
    expect(facts?.quietest).toBeNull();
  });
});

describe("axis helpers", () => {
  it("picks round whole-number ticks that reach the maximum", () => {
    expect(niceTicks(25)).toEqual([0, 10, 20, 30]);
    expect(niceTicks(3)).toEqual([0, 1, 2, 3]);
    expect(niceTicks(0)).toEqual([0, 1]);
    expect(niceTicks(180)).toEqual([0, 50, 100, 150, 200]);
  });

  it("labels fewer years when the chart is narrow", () => {
    expect(labelEvery(15, 900)).toBe(1);
    expect(labelEvery(15, 300)).toBe(2);
    expect(labelEvery(15, 200)).toBe(3);
  });
});
