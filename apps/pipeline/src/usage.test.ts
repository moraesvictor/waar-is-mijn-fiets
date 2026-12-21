import { describe, expect, it } from "vitest";
import { usage } from "./usage.ts";

describe("usage", () => {
  it("explains how to run the pipeline for Amsterdam", () => {
    const text = usage();
    expect(text).toMatch(/^Usage: pnpm pipeline/);
    expect(text).toContain("GM0363");
  });
});
