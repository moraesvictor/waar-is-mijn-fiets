export function normalizeRegionCode(value: string): string {
  return value.trim().toUpperCase();
}

export function normalizeCategory(value: string): string {
  return value.trim();
}

const DIVISION_YEAR = /indeling van (\d{4})/i;

export function parseDivisionYear(description: string): number | null {
  const match = DIVISION_YEAR.exec(description);
  return match ? Number(match[1]) : null;
}

export function parseResidents(value: number | null | undefined): number | null {
  if (value === null || value === undefined || !Number.isFinite(value) || value < 0) return null;
  return value;
}
