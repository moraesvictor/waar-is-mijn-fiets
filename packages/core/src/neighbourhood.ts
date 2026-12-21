export const AMSTERDAM_MUNICIPALITY_CODE = "GM0363";

export type NeighbourhoodCode = `BU${string}`;

const NEIGHBOURHOOD_CODE = /^BU\d{4}[0-9A-Z]{4}$/;

export function isNeighbourhoodCode(value: string): value is NeighbourhoodCode {
  return NEIGHBOURHOOD_CODE.test(value);
}

export function isAmsterdamNeighbourhoodCode(value: string): value is NeighbourhoodCode {
  return isNeighbourhoodCode(value) && value.slice(2, 6) === AMSTERDAM_MUNICIPALITY_CODE.slice(2);
}
