import { vi } from "vitest";

export const maps: FakeMap[] = [];

interface Highlight {
  properties: { code: string; role: string };
}

export class FakeMap {
  canvas = document.createElement("canvas");
  container: HTMLElement;
  data: { features: { properties: { code: string; level: number } }[] } = { features: [] };
  highlights: Highlight[] = [];
  paint = new Map<string, unknown>();
  handlers = new Map<string, (event: unknown) => void>();
  inView = true;
  easeTo = vi.fn();
  zoomIn = vi.fn();
  zoomOut = vi.fn();
  touchZoomRotate = { disableRotation: () => undefined };
  constructor({ container }: { container: HTMLElement }) {
    this.container = container;
    container.appendChild(this.canvas);
    maps.push(this);
  }
  addControl() {}
  addImage() {}
  addSource() {}
  addLayer() {}
  remove() {}
  on(type: string, layer: string, handler: (event: unknown) => void) {
    this.handlers.set(`${type}:${layer}`, handler);
  }
  once(_: string, onLoad: () => void) {
    onLoad();
  }
  getCanvas() {
    return this.canvas;
  }
  getStyle() {
    return { layers: [{ id: "label", type: "symbol" }] };
  }
  getCenter() {
    return { lng: 4.881, lat: 52.381 };
  }
  getBounds() {
    return { contains: () => this.inView };
  }
  setPaintProperty(layer: string, property: string, value: unknown) {
    this.paint.set(`${layer}.${property}`, value);
  }
  getSource(id: string) {
    return {
      setData: (data: FakeMap["data"] & { features: Highlight[] }) => {
        if (id === "neighbourhoods") this.data = data;
        else this.highlights = data.features;
      },
    };
  }
}

vi.mock("maplibre-gl/dist/maplibre-gl-worker.mjs?url", () => ({ default: "" }));
vi.mock("maplibre-gl/dist/maplibre-gl.css", () => ({}));
vi.mock("maplibre-gl", () => ({ Map: FakeMap, AttributionControl: vi.fn(), setWorkerUrl: () => undefined }));
