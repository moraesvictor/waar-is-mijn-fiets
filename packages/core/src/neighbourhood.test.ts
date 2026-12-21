import { describe, expect, it } from "vitest";
import { isAmsterdamNeighbourhoodCode, isNeighbourhoodCode } from "./index.ts";

describe("isNeighbourhoodCode", () => {
  it.each(["BU03630000", "BU05990101", "BU0363AH06", "BU0363MK06"])("accepts %s", (code) => {
    expect(isNeighbourhoodCode(code)).toBe(true);
  });

  it.each(["", "BU0363000", "BU036300000", "bu03630000", "WK036300", "GM0363", "BU0363ah06", "BU036AAH06", "BU0363AH0-"])("rejects %j", (code) => {
    expect(isNeighbourhoodCode(code)).toBe(false);
  });
});

describe("isAmsterdamNeighbourhoodCode", () => {
  it("accepts a neighbourhood in GM0363", () => {
    expect(isAmsterdamNeighbourhoodCode("BU03630000")).toBe(true);
    expect(isAmsterdamNeighbourhoodCode("BU0363AH06")).toBe(true);
  });

  it("rejects a neighbourhood in another municipality", () => {
    expect(isAmsterdamNeighbourhoodCode("BU05990101")).toBe(false);
  });

  it("rejects an invalid code", () => {
    expect(isAmsterdamNeighbourhoodCode("BU0363")).toBe(false);
  });
});
