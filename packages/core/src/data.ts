export const DATA_BASE = "/data";

export const dataPaths = {
  summary: `${DATA_BASE}/summary.json`,
  neighbourhoods: `${DATA_BASE}/neighbourhoods.json`,
  map: `${DATA_BASE}/map.json`,
  series: (code: string) => `${DATA_BASE}/series/${code}.json`,
} as const;
