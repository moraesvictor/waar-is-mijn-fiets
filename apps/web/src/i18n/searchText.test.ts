import { describe, expect, it } from "vitest";
import { searchMessages } from "./searchText.ts";

describe("search messages", () => {
  it("has the same keys in English and Dutch", () => {
    expect(Object.keys(searchMessages.nl).sort()).toEqual(Object.keys(searchMessages.en).sort());
  });

  it("has no empty text and no dashes used as punctuation", () => {
    for (const dictionary of Object.values(searchMessages)) {
      for (const value of Object.values(dictionary)) {
        expect(value.trim()).not.toBe("");
        expect(value).not.toMatch(/[\u2013\u2014]/);
      }
    }
  });

  it("keeps the same placeholders in both languages", () => {
    const placeholders = (text: string) => [...text.matchAll(/\{(\w+)\}/g)].map((match) => match[1]).sort();
    for (const key of Object.keys(searchMessages.en) as (keyof typeof searchMessages.en)[]) {
      expect(placeholders(searchMessages.nl[key])).toEqual(placeholders(searchMessages.en[key]));
    }
  });
});
