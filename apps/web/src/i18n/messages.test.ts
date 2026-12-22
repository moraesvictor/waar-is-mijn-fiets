import { describe, expect, it } from "vitest";
import { messages } from "./messages.ts";

describe("messages", () => {
  it("uses the agreed wording for the data category", () => {
    expect(messages.en.siteDescription).toContain("Bike and moped theft");
    expect(messages.nl.siteDescription).toContain("Fiets- en brommerdiefstal");
  });
});
