"use client";

import type * as MapLibre from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import { useEffect, useEffectEvent, useRef, useState } from "react";
import { INDIA_BOUNDS, practiceMapStyles } from "./map-styles";

export const FIT_OPTIONS = {
  padding: { top: 16, bottom: 16, left: 16, right: 16 },
  duration: 0,
};

const MAP_LOAD_TIMEOUT_MS = 12_000;
const GEOGRAPHY_SOURCES = new Set(["geography", "outline", "states"]);

type MapStyle = MapLibre.StyleSpecification;
type MapModule = typeof MapLibre;

let mapModulePromise: Promise<MapModule> | undefined;

function loadMapLibre() {
  mapModulePromise ??= import("maplibre-gl")
    .then((lib) => {
      if (!lib.getWorkerUrl()) {
        lib.setWorkerUrl(
          new URL("maplibre-gl/dist/maplibre-gl-worker.mjs", import.meta.url)
            .href,
        );
      }
      return lib;
    })
    .catch((error) => {
      mapModulePromise = undefined;
      throw error;
    });
  return mapModulePromise;
}

function createMap(lib: MapModule, container: HTMLDivElement, style: MapStyle) {
  const map = new lib.Map({
    container,
    style,
    bounds: INDIA_BOUNDS,
    fitBoundsOptions: FIT_OPTIONS,
    minZoom: 2,
    maxZoom: 7.5,
    maxBounds: [
      [36, -6],
      [128, 52],
    ],
    renderWorldCopies: false,
    attributionControl: { compact: true },
    dragRotate: false,
    touchPitch: false,
    pitchWithRotate: false,
    doubleClickZoom: false,
  });

  map.touchZoomRotate.disableRotation();
  map.getCanvas().setAttribute("aria-label", "Map showing marked location");
  return map;
}

export function usePracticeMap(theme: "light" | "dark") {
  const containerRef = useRef<HTMLDivElement>(null);
  const selectedStyle = practiceMapStyles[theme];
  const appliedStyle = useRef<MapStyle | null>(null);
  const [readyStyle, setReadyStyle] = useState<MapStyle | null>(null);
  const [instance, setInstance] = useState<{
    map: MapLibre.Map;
    Marker: MapModule["Marker"];
  } | null>(null);
  const [failed, setFailed] = useState(false);
  const ready = instance !== null && readyStyle === selectedStyle;

  const initializeMap = useEffectEvent(
    (lib: MapModule, container: HTMLDivElement) => {
      const map = createMap(lib, container, selectedStyle);
      appliedStyle.current = selectedStyle;
      return map;
    },
  );

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let cancelled = false;
    let map: MapLibre.Map | undefined;
    loadMapLibre()
      .then((lib) => {
        if (cancelled) return;
        map = initializeMap(lib, container);

        const markReady = () => setReadyStyle(appliedStyle.current);
        map.on("load", markReady);
        map.on("idle", markReady);
        map.on("error", (event) => {
          if (
            "sourceId" in event &&
            typeof event.sourceId === "string" &&
            GEOGRAPHY_SOURCES.has(event.sourceId)
          ) {
            setFailed(true);
          }
        });

        const attribution = map
          .getContainer()
          .querySelector(".maplibregl-ctrl-attrib");
        attribution?.classList.remove("maplibregl-compact-show");
        attribution?.removeAttribute("open");
        setInstance({ map, Marker: lib.Marker });
      })
      .catch(() => {
        if (!cancelled) setFailed(true);
      });

    return () => {
      cancelled = true;
      map?.remove();
    };
  }, []);

  useEffect(() => {
    if (!instance || appliedStyle.current === selectedStyle) return;
    appliedStyle.current = selectedStyle;
    instance.map.setStyle(selectedStyle, { diff: false });
  }, [instance, selectedStyle]);

  useEffect(() => {
    if (ready || failed) return;
    const timer = window.setTimeout(() => setFailed(true), MAP_LOAD_TIMEOUT_MS);
    return () => window.clearTimeout(timer);
  }, [ready, failed, selectedStyle]);

  return { containerRef, instance, ready, failed };
}
