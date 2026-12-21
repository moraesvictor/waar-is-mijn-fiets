export const ORANGES = ["#feedde", "#fdbe85", "#fd8d3c", "#e6550d", "#a63603"] as const;
export const FILL_OPACITY = 0.6;
export const MAP_LAND = "#f4f4f2";
export const NO_RATE = -1;

export interface Scale {
  breaks: number[];
  step: number;
  levelOf: (value: number) => number;
}

export interface ClassRange {
  from: number;
  to: number | null;
}

function nice(value: number): number {
  if (value < 10) return Math.max(1, Math.round(value));
  if (value < 50) return Math.round(value / 5) * 5;
  if (value < 200) return Math.round(value / 10) * 10;
  return Math.round(value / 50) * 50;
}

function quantile(sorted: readonly number[], p: number): number {
  const position = (sorted.length - 1) * p;
  const below = sorted[Math.floor(position)] ?? 0;
  const above = sorted[Math.ceil(position)] ?? below;
  return below + (above - below) * (position - Math.floor(position));
}

export function roundTo(value: number, step: number): number {
  return Math.round(value / step) * step;
}

export function buildScale(values: readonly number[], step: number, classes = ORANGES.length): Scale {
  const sorted = values.map((v) => roundTo(v, step)).sort((a, b) => a - b);
  const min = sorted[0] ?? 0;
  const breaks: number[] = [];
  for (let i = 1; i < classes; i++) {
    const candidate = nice(quantile(sorted, i / classes));
    if (candidate > min && candidate > (breaks.at(-1) ?? -Infinity)) breaks.push(candidate);
  }
  return {
    breaks,
    step,
    levelOf: (value) => {
      const rounded = roundTo(value, step);
      return breaks.filter((b) => rounded >= b - step / 2).length;
    },
  };
}

export function classRanges(scale: Scale, min = 0): ClassRange[] {
  const lowers = [min, ...scale.breaks];
  return lowers.map((from, i) => {
    const next = lowers[i + 1];
    return { from, to: next === undefined ? null : roundTo(next - scale.step, scale.step) };
  });
}

export function colourFor(level: number, levels: number): string {
  if (levels <= 1) return ORANGES[ORANGES.length - 1] ?? "#a63603";
  const index = Math.round((level * (ORANGES.length - 1)) / (levels - 1));
  return ORANGES[index] ?? ORANGES[0];
}

function channels(hex: string): number[] {
  const value = hex.replace("#", "");
  return [0, 2, 4].map((i) => parseInt(value.slice(i, i + 2), 16));
}

export function blend(colour: string, base: string, opacity: number): string {
  const top = channels(colour);
  const bottom = channels(base);
  return `#${top.map((c, i) => Math.round(c * opacity + (bottom[i] ?? 0) * (1 - opacity)).toString(16).padStart(2, "0")).join("")}`;
}

export const seenColour = (colour: string) => blend(colour, MAP_LAND, FILL_OPACITY);
