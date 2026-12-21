import { describe, expect, it } from "vitest";
import { messages } from "./messages.ts";

function keyPaths(value: unknown, prefix = ""): string[] {
  if (typeof value !== "object" || value === null) return [prefix];
  return Object.entries(value).flatMap(([key, child]) => keyPaths(child, prefix ? `${prefix}.${key}` : key));
}

describe("messages", () => {
  it("has the same keys in English and Dutch", () => {
    expect(keyPaths(messages.nl).sort()).toEqual(keyPaths(messages.en).sort());
  });

  it("has no empty strings", () => {
    for (const dictionary of Object.values(messages)) {
      const values = keyPaths(dictionary).map((path) =>
        path.split(".").reduce<unknown>((node, key) => (node as Record<string, unknown>)[key], dictionary),
      );
      expect(values.every((value) => typeof value === "string" && value.trim() !== "")).toBe(true);
    }
  });

  it("uses the agreed wording for the data category", () => {
    expect(messages.en.siteDescription).toContain("Bike and moped theft");
    expect(messages.nl.siteDescription).toContain("Fiets- en brommerdiefstal");
  });
});
