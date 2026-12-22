import { describe, expect, it } from "vitest";
import { parsePoint, shortLabel } from "./pdok.ts";

describe("PDOK helpers", () => {
  it("reads the longitude and latitude from a WKT point", () => {
    expect(parsePoint("POINT(4.89580599 52.37513402)")).toEqual([4.89580599, 52.37513402]);
    expect(parsePoint("point ( 4.9 52.3 )")).toEqual([4.9, 52.3]);
    expect(parsePoint("POLYGON((1 2,3 4))")).toBeNull();
    expect(parsePoint(undefined)).toBeNull();
  });

  it("drops the city name that every result shares", () => {
    expect(shortLabel("Damrak 18-1, Amsterdam")).toBe("Damrak 18-1");
    expect(shortLabel("Planciusbuurt-Noord Amsterdam")).toBe("Planciusbuurt-Noord");
    expect(shortLabel("Amsterdam")).toBe("Amsterdam");
  });
});
