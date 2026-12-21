import type { NeighbourhoodSummary } from "@fiets/core";

export type SortKey = "name" | "district" | "last" | "previous" | "change" | "rate" | "residents";
export type SortDirection = "ascending" | "descending";

export interface SortState {
  key: SortKey;
  direction: SortDirection;
}

export const defaultSort: SortState = { key: "last", direction: "descending" };

export const sortPresets: { label: "rankingPresetThefts" | "rankingPresetRate" | "rankingPresetRise" | "rankingPresetDrop"; sort: SortState }[] = [
  { label: "rankingPresetThefts", sort: defaultSort },
  { label: "rankingPresetRate", sort: { key: "rate", direction: "descending" } },
  { label: "rankingPresetRise", sort: { key: "change", direction: "descending" } },
  { label: "rankingPresetDrop", sort: { key: "change", direction: "ascending" } },
];

export function districtLabel(n: NeighbourhoodSummary): string {
  return n.districtName ?? n.district;
}

export function normalizeText(text: string): string {
  return text
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .replace(/[^\p{Letter}\p{Number}]+/gu, " ")
    .trim();
}

export function matchesQuery(n: NeighbourhoodSummary, query: string): boolean {
  const needle = normalizeText(query);
  if (!needle) return true;
  return normalizeText(n.name).includes(needle) || normalizeText(districtLabel(n)).includes(needle);
}

export function firstDirection(key: SortKey): SortDirection {
  return key === "name" || key === "district" ? "ascending" : "descending";
}

export function nextSort(current: SortState, key: SortKey): SortState {
  if (current.key !== key) return { key, direction: firstDirection(key) };
  return { key, direction: current.direction === "ascending" ? "descending" : "ascending" };
}

function sortValue(n: NeighbourhoodSummary, key: SortKey): string | number | null {
  switch (key) {
    case "name":
      return n.name;
    case "district":
      return districtLabel(n);
    case "last":
      return n.last;
    case "previous":
      return n.previous;
    case "change":
      return n.change.trend === "insufficient" ? null : n.change.percent;
    case "rate":
      return n.rate;
    case "residents":
      return n.residents;
  }
}

export function sortNeighbourhoods(list: readonly NeighbourhoodSummary[], sort: SortState, locale: string): NeighbourhoodSummary[] {
  const collator = new Intl.Collator(locale, { sensitivity: "base", numeric: true });
  const sign = sort.direction === "ascending" ? 1 : -1;
  return [...list].sort((a, b) => {
    const x = sortValue(a, sort.key);
    const y = sortValue(b, sort.key);
    if (x === null || y === null) {
      if (x !== y) return x === null ? 1 : -1;
    } else {
      const order = typeof x === "string" && typeof y === "string" ? collator.compare(x, y) : Number(x) - Number(y);
      if (order !== 0) return sign * order;
    }
    return b.last - a.last || collator.compare(a.name, b.name);
  });
}

export function ranksByThefts(list: readonly NeighbourhoodSummary[]): Map<string, number> {
  const sorted = [...list].sort((a, b) => b.last - a.last);
  const ranks = new Map<string, number>();
  sorted.forEach((n, index) => {
    const previous = sorted[index - 1];
    ranks.set(n.code, previous && previous.last === n.last ? (ranks.get(previous.code) ?? index + 1) : index + 1);
  });
  return ranks;
}
