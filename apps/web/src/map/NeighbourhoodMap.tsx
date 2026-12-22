import "maplibre-gl/dist/maplibre-gl.css";
import { AttributionControl, GeolocateControl, Map as MapLibre, setWorkerUrl, type ExpressionSpecification, type LineLayerSpecification, type GeoJSONSource, type MapLayerMouseEvent } from "maplibre-gl";
import workerUrl from "maplibre-gl/dist/maplibre-gl-worker.mjs?url";
import { useCallback, useEffect, useId, useMemo, useRef, useState, type KeyboardEvent, type RefObject } from "react";
import { useI18n } from "../i18n/context.ts";
import { ARROW_KEYS, boundsOf, centres, nearest, nextInDirection, toKm, type ArrowKey, type NeighbourhoodCollection } from "./geometry.ts";
import { clearArea, needsMove, offsetFor, targetZoom } from "./reveal.ts";
import { Icon } from "../icons/Icon.tsx";
import { FILL_OPACITY, MAP_LAND, NO_RATE } from "./scale.ts";

setWorkerUrl(workerUrl);

export const BASEMAP_STYLE = "https://tiles.openfreemap.org/styles/positron";
export const HATCH_IMAGE = "no-rate-hatch";
const HATCH_SIZE = 8;
const HATCH_BACKGROUND = [236, 236, 236, 255];
const HATCH_LINE = [128, 128, 128, 255];
const INK = "#111111";
const PAPER = "#ffffff";
const STREET_NAME = "#222222";

export const BASEMAP_PAINT: [layer: string, property: Parameters<MapLibre["setPaintProperty"]>[1], value: string][] = [
  ["background", "background-color", MAP_LAND],
  ["landuse_residential", "fill-color", "#efefec"],
  ["building", "fill-color", "#ebebe8"],
  ["park", "fill-color", "#e9ece7"],
  ["landcover_wood", "fill-color", "#e4e7e3"],
  ["water", "fill-color", "#d3dadd"],
  ["waterway", "line-color", "#d3dadd"],
  ["water_name_point_label", "text-color", "#4f5d66"],
  ["water_name_line_label", "text-color", "#4f5d66"],
  ["waterway_line_label", "text-color", "#4f5d66"],
  ["highway-name-path", "text-color", STREET_NAME],
  ["highway-name-minor", "text-color", STREET_NAME],
  ["highway-name-minor", "text-halo-color", PAPER],
  ["highway-name-major", "text-color", STREET_NAME],
  ["highway-name-major", "text-halo-color", PAPER],
];

export const BORDER_PAINT = {
  "line-color": PAPER,
  "line-opacity": 0.85,
  "line-width": ["interpolate", ["linear"], ["zoom"], 10, 0.4, 14, 1.2] as ExpressionSpecification,
};

export function hatchImage(size = HATCH_SIZE) {
  const data = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) data.set((x + y) % size < 2 ? HATCH_LINE : HATCH_BACKGROUND, (y * size + x) * 4);
  return { width: size, height: size, data };
}

const padding = (container: HTMLElement) => (container.clientWidth >= 700 ? 32 : 12);

const withRole = (role: "selected" | "cursor") => ["==", ["get", "role"], role] as ExpressionSpecification;

const byZoom = (low: number, high: number) => ["interpolate", ["linear"], ["zoom"], 10, low, 15, high] as ExpressionSpecification;

export const HIGHLIGHT_LAYERS: { id: string; role: "selected" | "cursor"; paint: NonNullable<LineLayerSpecification["paint"]> }[] = [
  { id: "selected-halo", role: "selected", paint: { "line-color": PAPER, "line-width": byZoom(6, 9) } },
  { id: "selected", role: "selected", paint: { "line-color": INK, "line-width": byZoom(3, 5) } },
  { id: "cursor-halo", role: "cursor", paint: { "line-color": PAPER, "line-width": byZoom(5, 7) } },
  { id: "cursor", role: "cursor", paint: { "line-color": INK, "line-width": byZoom(2.5, 3.5), "line-dasharray": [2, 1] } },
];

const canLocate = () => "geolocation" in navigator;

const isFocusVisible = (element: Element) => {
  try {
    return element.matches(":focus-visible");
  } catch {
    return true;
  }
};

interface Props {
  collection: NeighbourhoodCollection;
  levels: ReadonlyMap<string, number>;
  colours: readonly string[];
  selected: string | null;
  focusRequest?: number;
  onSelect: (code: string) => void;
  onClose: () => void;
  describe: (code: string) => string;
  overlay: RefObject<HTMLElement | null>;
}

export function NeighbourhoodMap({ collection, levels, colours, selected, focusRequest = 0, onSelect, onClose, describe, overlay }: Props) {
  const { t } = useI18n();
  const container = useRef<HTMLDivElement>(null);
  const mapRef = useRef<MapLibre | null>(null);
  const chooseRef = useRef(onSelect);
  const [ready, setReady] = useState(false);
  const [cursor, setCursor] = useState<string | null>(null);
  const [focused, setFocused] = useState(false);
  const [announcement, setAnnouncement] = useState("");
  const id = useId();
  const geolocate = useRef<GeolocateControl | null>(null);
  const text = useRef(t);
  const centresLngLat = useMemo(() => centres(collection), [collection]);
  const centresKm = useMemo(() => new Map([...centresLngLat].map(([code, point]) => [code, toKm(point)])), [centresLngLat]);
  const byCode = useMemo(() => new Map(collection.features.map((f) => [f.properties.code, f])), [collection]);
  const active = focused ? cursor : null;

  const data = useMemo(
    () => ({
      type: "FeatureCollection" as const,
      features: collection.features.map((f) => ({ ...f, properties: { code: f.properties.code, level: levels.get(f.properties.code) ?? 0 } })),
    }),
    [collection, levels],
  );
  const fillColour = useMemo(
    () => ["match", ["get", "level"], ...colours.flatMap((colour, level) => [level, colour]), colours[0] ?? PAPER] as unknown as ExpressionSpecification,
    [colours],
  );

  useEffect(() => {
    text.current = t;
  }, [t]);

  useEffect(() => {
    chooseRef.current = (code: string) => {
      setCursor(code);
      setAnnouncement(t("mapOpened", { place: describe(code) }));
      onSelect(code);
    };
  }, [onSelect, describe, t]);

  useEffect(() => {
    const element = container.current;
    if (!ready || !element) return;
    element.querySelector(".maplibregl-canvas")?.setAttribute("aria-label", t("mapCanvas"));
    const credits = element.querySelector(".maplibregl-ctrl-attrib-button");
    credits?.setAttribute("aria-label", t("mapCredits"));
    credits?.setAttribute("title", t("mapCredits"));
  }, [ready, t]);

  const reveal = useCallback(
    (code: string, force = false) => {
      const map = mapRef.current;
      const feature = byCode.get(code);
      const element = container.current;
      if (!map || !feature || !element) return;
      const panel = overlay.current?.getBoundingClientRect() ?? null;
      const padding = clearArea(element.getBoundingClientRect(), panel, window.innerHeight);
      const bounds = boundsOf({ type: "FeatureCollection", features: [feature] });
      const [south, north] = [map.project(bounds[0]), map.project(bounds[1])];
      const box = { left: south.x, right: north.x, top: north.y, bottom: south.y };
      if (!force && !needsMove(box, { width: element.clientWidth, height: element.clientHeight }, padding)) return;
      const fit = map.cameraForBounds(bounds, { padding })?.zoom;
      const zoom = fit === undefined ? map.getZoom() : targetZoom(map.getZoom(), fit);
      const center: [number, number] = [(bounds[0][0] + bounds[1][0]) / 2, (bounds[0][1] + bounds[1][1]) / 2];
      map.easeTo({ center, zoom, offset: offsetFor(padding) });
    },
    [byCode, overlay],
  );

  useEffect(() => {
    if (!container.current) return;
    const bounds = boundsOf(collection);
    const map = new MapLibre({
      container: container.current,
      style: BASEMAP_STYLE,
      bounds,
      fitBoundsOptions: { padding: padding(container.current) },
      maxBounds: [
        [bounds[0][0] - 0.3, bounds[0][1] - 0.15],
        [bounds[1][0] + 0.3, bounds[1][1] + 0.15],
      ],
      attributionControl: false,
      keyboard: false,
      dragRotate: false,
      pitchWithRotate: false,
    });
    map.addControl(new AttributionControl({ compact: true }), "bottom-right");
    map.touchZoomRotate.disableRotation();
    map.getCanvas().setAttribute("tabindex", "-1");
    mapRef.current = map;
    if (canLocate()) {
      const control = new GeolocateControl({ positionOptions: { enableHighAccuracy: false, timeout: 10000 }, fitBoundsOptions: { maxZoom: 14 }, trackUserLocation: false });
      control.on("geolocate", () => setAnnouncement(text.current("locateFound")));
      control.on("outofmaxbounds", () => setAnnouncement(text.current("locateOutside")));
      control.on("error", () => setAnnouncement(text.current("locateError")));
      map.addControl(control, "top-right");
      geolocate.current = control;
    }

    map.once("load", () => {
      const styleLayers = map.getStyle().layers;
      const firstLabel = styleLayers.find((layer) => layer.type === "symbol")?.id;
      const present = new Set(styleLayers.map((layer) => layer.id));
      for (const [layer, property, value] of BASEMAP_PAINT) if (present.has(layer)) map.setPaintProperty(layer, property, value);
      const attribution = map.getContainer().querySelector(".maplibregl-compact-show");
      if (attribution && map.getContainer().clientWidth < 640) {
        attribution.classList.remove("maplibregl-compact-show");
        attribution.removeAttribute("open");
      }
      map.addImage(HATCH_IMAGE, hatchImage(), { pixelRatio: 2 });
      map.addSource("neighbourhoods", { type: "geojson", data: { type: "FeatureCollection", features: [] } });
      map.addLayer(
        { id: "fill", type: "fill", source: "neighbourhoods", filter: ["!=", ["get", "level"], NO_RATE], paint: { "fill-color": PAPER, "fill-opacity": FILL_OPACITY } },
        firstLabel,
      );
      map.addLayer(
        { id: "no-rate", type: "fill", source: "neighbourhoods", filter: ["==", ["get", "level"], NO_RATE], paint: { "fill-pattern": HATCH_IMAGE, "fill-opacity": FILL_OPACITY } },
        firstLabel,
      );
      map.addLayer(
        {
          id: "borders",
          type: "line",
          source: "neighbourhoods",
          paint: BORDER_PAINT,
        },
        firstLabel,
      );
      map.addSource("highlights", { type: "geojson", data: { type: "FeatureCollection", features: [] } });
      for (const { id, role, paint } of HIGHLIGHT_LAYERS)
        map.addLayer({ id, type: "line", source: "highlights", filter: withRole(role), layout: { "line-join": "round", "line-cap": "round" }, paint });
      const select = (event: MapLayerMouseEvent) => {
        const code = event.features?.[0]?.properties["code"];
        if (typeof code === "string") chooseRef.current(code);
      };
      for (const layer of ["fill", "no-rate"]) {
        map.on("click", layer, select);
        map.on("mouseenter", layer, () => (map.getCanvas().style.cursor = "pointer"));
        map.on("mouseleave", layer, () => (map.getCanvas().style.cursor = ""));
      }
      setReady(true);
    });

    return () => {
      map.remove();
      mapRef.current = null;
      geolocate.current = null;
      setReady(false);
    };
  }, [collection]);

  useEffect(() => {
    const map = mapRef.current;
    if (!ready || !map) return;
    map.getSource<GeoJSONSource>("neighbourhoods")?.setData(data);
    map.setPaintProperty("fill", "fill-color", fillColour);
  }, [ready, data, fillColour]);

  useEffect(() => {
    const map = mapRef.current;
    if (!ready || !map) return;
    const features = ([
      [selected, "selected"],
      [active === selected ? null : active, "cursor"],
    ] as const).flatMap(([code, role]) => {
      const feature = code ? byCode.get(code) : undefined;
      return feature ? [{ ...feature, properties: { code: feature.properties.code, role } }] : [];
    });
    map.getSource<GeoJSONSource>("highlights")?.setData({ type: "FeatureCollection", features });
  }, [ready, selected, active, byCode]);

  const revealed = useRef(0);
  useEffect(() => {
    if (!ready || !selected) return;
    const force = revealed.current !== focusRequest;
    revealed.current = focusRequest;
    if (force) mapRef.current?.resize();
    reveal(selected, force);
  }, [ready, selected, reveal, focusRequest]);

  const startingPoint = (): string | null => {
    if (selected && centresKm.has(selected)) return selected;
    const mapCentre = mapRef.current?.getCenter();
    return mapCentre ? nearest(toKm([mapCentre.lng, mapCentre.lat]), centresKm) : (collection.features[0]?.properties.code ?? null);
  };

  const moveTo = (code: string) => {
    setCursor(code);
    setAnnouncement(describe(code));
    reveal(code);
  };

  const onFocus = (element: Element) => {
    if (!isFocusVisible(element)) return;
    setFocused(true);
    const code = cursor && centresKm.has(cursor) ? cursor : startingPoint();
    if (code) moveTo(code);
  };

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.target !== event.currentTarget || event.altKey || event.ctrlKey || event.metaKey) return;
    const map = mapRef.current;
    if (ARROW_KEYS.includes(event.key)) {
      event.preventDefault();
      setFocused(true);
      const from = cursor && centresKm.has(cursor) ? cursor : startingPoint();
      if (!from) return;
      const next = nextInDirection(from, event.key as ArrowKey, centresKm);
      if (next) moveTo(next);
      else {
        setCursor(from);
        setAnnouncement(t("mapNoMore"));
      }
    } else if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      if (cursor && focused) chooseRef.current(cursor);
      else {
        setFocused(true);
        const code = cursor && centresKm.has(cursor) ? cursor : startingPoint();
        if (code) moveTo(code);
      }
    } else if (event.key === "Escape") {
      event.preventDefault();
      onClose();
    } else if (event.key === "+" || event.key === "=") {
      event.preventDefault();
      map?.zoomIn();
    } else if (event.key === "-" || event.key === "_") {
      event.preventDefault();
      map?.zoomOut();
    }
  };

  return (
    <div className="map">
      <div
        ref={container}
        className="map-canvas"
        role="application"
        aria-roledescription={t("mapRoleDescription")}
        tabIndex={0}
        aria-label={t("mapLabel")}
        aria-describedby={`${id}-instructions`}
        aria-busy={!ready}
        onFocus={(event) => event.target === event.currentTarget && onFocus(event.currentTarget)}
        onBlur={(event) => event.target === event.currentTarget && setFocused(false)}
        onKeyDown={onKeyDown}
      />
      <p id={`${id}-instructions`} className={focused ? "map-instructions" : "visually-hidden"}>
        {t("mapInstructions")}
      </p>
      <p role="status" className="visually-hidden">
        {announcement}
      </p>
      {!ready && (
        <p className="map-loading" aria-hidden="true">
          {t("mapLoading")}
        </p>
      )}
      <div className="map-controls">
        {canLocate() && (
          <button type="button" className="map-control" onClick={() => geolocate.current?.trigger()} aria-label={t("locate")}>
            <Icon name="locate" />
          </button>
        )}
        <div className="map-zoom">
          <button type="button" className="map-control" onClick={() => mapRef.current?.zoomIn()} aria-label={t("zoomIn")}>
            +
          </button>
          <button type="button" className="map-control" onClick={() => mapRef.current?.zoomOut()} aria-label={t("zoomOut")}>
            −
          </button>
        </div>
      </div>
    </div>
  );
}
