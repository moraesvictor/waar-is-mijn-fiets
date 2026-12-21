export interface YearMonth {
  year: number;
  month: number;
}

const MONTHLY_PERIOD = /^(\d{4})MM(\d{2})$/;

export function parsePeriod(value: string): YearMonth | null {
  const match = MONTHLY_PERIOD.exec(value.trim());
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  if (month < 1 || month > 12) return null;
  return { year, month };
}

export function formatPeriod({ year, month }: YearMonth): string {
  return `${year}MM${String(month).padStart(2, "0")}`;
}

export function shiftPeriod(period: string, months: number): string {
  const parsed = parsePeriod(period);
  if (!parsed) throw new Error(`Not a monthly period: ${period}`);
  const index = parsed.year * 12 + parsed.month - 1 + months;
  return formatPeriod({ year: Math.floor(index / 12), month: (index % 12) + 1 });
}

export function periodRange(from: string, to: string): string[] {
  const periods: string[] = [];
  for (let current = from; current <= to; current = shiftPeriod(current, 1)) periods.push(current);
  return periods;
}
