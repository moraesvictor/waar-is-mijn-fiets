import { describe, expect, it } from "vitest";
import { locales, type Locale } from "./locales.ts";

type Tree = { [key: string]: Tree | string };

interface Catalogue {
  name: string;
  byLocale: Record<string, Tree | string>;
}

const modules = import.meta.glob<Record<string, unknown>>(["../**/*.ts", "!../**/*.test.ts", "!../**/*.d.ts", "!../test/**"], {
  eager: true,
});

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isLocaleKeyed(value: Record<string, unknown>): boolean {
  const keys = Object.keys(value).sort();
  return keys.length === locales.length && [...locales].sort().every((locale, index) => keys[index] === locale);
}

function findCatalogues(value: unknown, name: string, seen: Set<unknown>, found: Catalogue[]): void {
  if (!isRecord(value) || seen.has(value)) return;
  seen.add(value);
  if (isLocaleKeyed(value)) {
    found.push({ name, byLocale: value as Record<string, Tree | string> });
    return;
  }
  for (const [key, child] of Object.entries(value)) findCatalogues(child, `${name}.${key}`, seen, found);
}

function catalogues(): Catalogue[] {
  const found: Catalogue[] = [];
  const seen = new Set<unknown>();
  for (const [path, exports] of Object.entries(modules)) {
    for (const [exportName, value] of Object.entries(exports)) findCatalogues(value, `${new URL(path, "file:///src/i18n/").pathname.replace("/src/", "")}:${exportName}`, seen, found);
  }
  return found;
}

function leaves(value: Tree | string | unknown, prefix = ""): Map<string, unknown> {
  if (!isRecord(value)) return new Map([[prefix, value]]);
  return new Map(Object.entries(value).flatMap(([key, child]) => [...leaves(child, prefix ? `${prefix}.${key}` : key)]));
}

function placeholders(text: string): string[] {
  return [...new Set([...text.matchAll(/\{(\w+)\}/g)].map((match) => match[1] ?? ""))].sort();
}

const found = catalogues();

describe("translations", () => {
  it("finds every text module with English and Dutch", () => {
    const names = found.map((catalogue) => catalogue.name);
    expect(names).toEqual(expect.arrayContaining(["i18n/messages.ts:messages", "i18n/siteText.ts:siteMessages", "i18n/locales.ts:pathSegments.map"]));
  });

  describe.each(found.map((catalogue) => [catalogue.name, catalogue] as const))("%s", (_name, catalogue) => {
    const byLocale = new Map(locales.map((locale) => [locale, leaves(catalogue.byLocale[locale])]));
    const entries = (locale: Locale): Map<string, unknown> => byLocale.get(locale) ?? new Map();
    const [first, ...others] = locales;

    it.each(others)(`has the same keys in ${first} and %s`, (locale) => {
      expect([...entries(locale).keys()].sort()).toEqual([...entries(first).keys()].sort());
    });

    it.each([...locales])("has a non-empty string for every key in %s", (locale) => {
      const missing = [...entries(locale)].filter(([, value]) => typeof value !== "string" || value.trim() === "").map(([key]) => key);
      expect(missing).toEqual([]);
    });

    it.each(others)(`uses the same placeholders in ${first} and %s`, (locale) => {
      const translated = entries(locale);
      const mismatches = [...entries(first)]
        .filter(([key, value]) => {
          const other = translated.get(key);
          return typeof value === "string" && typeof other === "string" && placeholders(value).join() !== placeholders(other).join();
        })
        .map(([key]) => key);
      expect(mismatches).toEqual([]);
    });

    it.each([...locales])("uses the same placeholders in every plural form in %s", (locale) => {
      const groups = new Map<string, Set<string>>();
      for (const [key, value] of entries(locale)) {
        const group = /^(.*)\.(?:zero|one|two|few|many|other)$/.exec(key)?.[1];
        if (group === undefined || typeof value !== "string") continue;
        groups.set(group, (groups.get(group) ?? new Set()).add(placeholders(value).join()));
      }
      const mismatches = [...groups].filter(([, forms]) => forms.size > 1).map(([key]) => key);
      expect(mismatches).toEqual([]);
    });
  });
});
