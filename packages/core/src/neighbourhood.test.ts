import { describe, expect, it } from "vitest";
import { isAmsterdamNeighbourhoodCode, isNeighbourhoodCode } from "./index.ts";

describe("isNeighbourhoodCode", () => {
  it.each(["BU03630000", "BU05990101"])("accepts %s", (code) => {
    expect(isNeighbourhoodCode(code)).toBe(true);
  });

  it.each(["", "BU0363000", "BU036300000", "bu03630000", "WK036300", "GM0363", "BU0363000A"])("rejects %j", (code) => {
    expect(isNeighbourhoodCode(code)).toBe(false);
  });
});

describe("isAmsterdamNeighbourhoodCode", () => {
  it("accepts a neighbourhood in GM0363", () => {
    expect(isAmsterdamNeighbourhoodCode("BU03630000")).toBe(true);
  });

  it("rejects a neighbourhood in another municipality", () => {
    expect(isAmsterdamNeighbourhoodCode("BU05990101")).toBe(false);
  });

  it("rejects an invalid code", () => {
    expect(isAmsterdamNeighbourhoodCode("BU0363")).toBe(false);
  });
});
