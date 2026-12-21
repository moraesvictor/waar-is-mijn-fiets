import { describe, expect, it } from "vitest";
import { formatPeriod, parsePeriod, periodRange, shiftPeriod } from "./index.ts";

describe("parsePeriod", () => {
  it("parses a CBS monthly period", () => {
    expect(parsePeriod("2026MM11")).toEqual({ year: 2026, month: 11 });
  });

  it.each(["2026JJ00", "2026KW04", "2026MM00", "2026MM13", "", "26MM01"])("rejects %j", (value) => {
    expect(parsePeriod(value)).toBeNull();
  });
});

describe("formatPeriod", () => {
  it("pads the month", () => {
    expect(formatPeriod({ year: 2025, month: 3 })).toBe("2025MM03");
  });
});

describe("shiftPeriod", () => {
  it("moves across year boundaries", () => {
    expect(shiftPeriod("2026MM11", -11)).toBe("2025MM12");
    expect(shiftPeriod("2026MM11", -23)).toBe("2024MM12");
    expect(shiftPeriod("2025MM12", 1)).toBe("2026MM01");
  });

  it("throws on a non monthly period", () => {
    expect(() => shiftPeriod("2026JJ00", 1)).toThrow();
  });
});

describe("periodRange", () => {
  it("includes both ends", () => {
    expect(periodRange("2025MM11", "2026MM02")).toEqual(["2025MM11", "2025MM12", "2026MM01", "2026MM02"]);
  });

  it("is empty when from is after to", () => {
    expect(periodRange("2026MM02", "2026MM01")).toEqual([]);
  });
});
