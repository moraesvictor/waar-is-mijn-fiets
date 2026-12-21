export interface Padding {
  top: number;
  right: number;
  bottom: number;
  left: number;
}

export interface Box {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

export interface Size {
  width: number;
  height: number;
}

export const MARGIN = 16;
export const MIN_REGION = 80;
export const MIN_FEATURE = 40;
export const MAX_ZOOM = 15;

export function clearArea(map: Box, overlay: Box | null, viewportHeight: number): Padding {
  const padding = {
    top: Math.max(0, -map.top) + MARGIN,
    right: MARGIN,
    bottom: Math.max(0, map.bottom - viewportHeight) + MARGIN,
    left: MARGIN,
  };
  if (!overlay || overlay.right <= overlay.left || overlay.bottom <= overlay.top) return padding;
  if (overlay.right - overlay.left > (map.right - map.left) / 2) padding.bottom = Math.max(padding.bottom, map.bottom - overlay.top + MARGIN);
  else padding.left = Math.max(padding.left, overlay.right - map.left + MARGIN);
  return padding;
}

export function needsMove(feature: Box, size: Size, padding: Padding): boolean {
  if (size.width - padding.left - padding.right < MIN_REGION || size.height - padding.top - padding.bottom < MIN_REGION) return false;
  const inside = feature.left >= padding.left && feature.right <= size.width - padding.right && feature.top >= padding.top && feature.bottom <= size.height - padding.bottom;
  const small = Math.max(feature.right - feature.left, feature.bottom - feature.top) < MIN_FEATURE;
  return !inside || small;
}

export const targetZoom = (current: number, fit: number): number => Math.min(Math.max(current, Math.min(fit - 2.5, MAX_ZOOM)), fit - 0.5);

export const offsetFor = (padding: Padding): [number, number] => [(padding.left - padding.right) / 2, (padding.top - padding.bottom) / 2];
