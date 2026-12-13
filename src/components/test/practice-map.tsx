"use client";

import { Component, useEffect, useState, type ReactNode } from "react";
import type { ErrorEvent as MapErrorEvent } from "maplibre-gl";
import { motion } from "motion/react";
import { Crosshair, Minus, Plus, RotateCcw } from "lucide-react";
import { Map, MapMarker, MarkerContent, useMap } from "@/components/ui/map";
import { INDIA_BOUNDS, practiceMapStyles } from "@/components/quiz/map-styles";

export interface PracticeMapProps {
  questionId: string;
  latitude: number;
  longitude: number;
  theme: "light" | "dark";
}

const FIT_OPTIONS = {
  padding: { top: 28, bottom: 28, left: 20, right: 20 },
  duration: 0,
};

function motionDuration(): number {
  if (typeof window === "undefined") return 0;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ? 0
    : 420;
}

class MapErrorBoundary extends Component<
  { onRetry: () => void; children: ReactNode },
  { hasError: boolean }
> {
  state = { hasError: false };
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  render() {
    if (this.state.hasError) {
      return <MapFallback onRetry={this.props.onRetry} />;
    }
    return this.props.children;
  }
}

function MapFallback({ onRetry }: { onRetry: () => void }) {
  return (
    <div className="flex h-full w-full flex-col items-center justify-center gap-3 bg-map-ocean p-6 text-center">
      <p className="text-[14px] font-semibold text-foreground">
        Map failed to load
      </p>
      <button
        type="button"
        onClick={onRetry}
        className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-full bg-primary px-4 text-[13px] font-semibold text-primary-foreground transition-transform active:scale-95"
      >
        <RotateCcw className="size-3.5" />
        Reload
      </button>
    </div>
  );
}

export function PracticeMap(props: PracticeMapProps) {
  const [attempt, setAttempt] = useState(0);

  return (
    <div
      style={{ boxShadow: "var(--shadow-capsule)" }}
      className="relative h-[34dvh] min-h-[240px] max-h-[320px] w-full overflow-hidden rounded-[20px] border border-border bg-map-ocean lg:h-[380px] lg:max-h-[400px]"
    >
      <MapErrorBoundary key={attempt} onRetry={() => setAttempt((n) => n + 1)}>
        <Map
          theme={props.theme}
          styles={practiceMapStyles}
          bounds={INDIA_BOUNDS}
          fitBoundsOptions={FIT_OPTIONS}
          minZoom={2.2}
          maxZoom={7.5}
          maxBounds={[
            [56, 0],
            [108, 46],
          ]}
          dragRotate={false}
          touchPitch={false}
          pitchWithRotate={false}
          doubleClickZoom={false}
        >
          <PracticeMapLayer {...props} onRetry={() => setAttempt((n) => n + 1)} />
        </Map>
      </MapErrorBoundary>
    </div>
  );
}

function PracticeMapLayer({
  questionId,
  latitude,
  longitude,
  onRetry,
}: PracticeMapProps & { onRetry: () => void }) {
  const { map, isLoaded } = useMap();
  const [mapFailed, setMapFailed] = useState(false);

  useEffect(() => {
    if (isLoaded) return;
    const timer = window.setTimeout(() => setMapFailed(true), 12_000);
    return () => window.clearTimeout(timer);
  }, [isLoaded]);

  useEffect(() => {
    if (!map) return;
    map.touchZoomRotate.disableRotation();
    map.getCanvas().setAttribute("aria-label", "Map showing marked location");

    const collapseAttribution = () => {
      const attrib = map
        .getContainer()
        .querySelector(".maplibregl-ctrl-attrib");
      if (attrib) {
        attrib.classList.remove("maplibregl-compact-show");
        attrib.removeAttribute("open");
      }
    };
    collapseAttribution();
    map.on("load", collapseAttribution);

    const onError = (event: MapErrorEvent) => {
      const sourceId = "sourceId" in event ? event.sourceId : undefined;
      if (
        sourceId === "geography" ||
        sourceId === "outline" ||
        sourceId === "states"
      ) {
        setMapFailed(true);
      }
    };
    map.on("error", onError);

    return () => {
      map.off("load", collapseAttribution);
      map.off("error", onError);
    };
  }, [map]);

  // Reframe India cleanly when moving between map questions
  useEffect(() => {
    if (!map || !isLoaded) return;
    map.resize();
    map.fitBounds(INDIA_BOUNDS, FIT_OPTIONS);
  }, [map, isLoaded, questionId]);

  if (mapFailed) return <MapFallback onRetry={onRetry} />;
  if (!isLoaded || !map) return null;

  return (
    <>
      {/* Zoom & Reset Controls */}
      <div
        role="group"
        aria-label="Map controls"
        className="absolute top-3 right-3 z-10 flex flex-col gap-1.5"
      >
        <div
          style={{ boxShadow: "var(--shadow-capsule)" }}
          className="flex flex-col overflow-hidden rounded-full border border-border/80 bg-card/95 backdrop-blur-md"
        >
          <button
            type="button"
            aria-label="Zoom in"
            onClick={() => map.zoomIn({ duration: motionDuration() })}
            className="flex size-9 cursor-pointer items-center justify-center text-foreground transition-colors hover:bg-secondary active:scale-95"
          >
            <Plus className="size-4" strokeWidth={2.2} />
          </button>
          <span className="h-px w-full bg-border/70" />
          <button
            type="button"
            aria-label="Zoom out"
            onClick={() => map.zoomOut({ duration: motionDuration() })}
            className="flex size-9 cursor-pointer items-center justify-center text-foreground transition-colors hover:bg-secondary active:scale-95"
          >
            <Minus className="size-4" strokeWidth={2.2} />
          </button>
        </div>

        <button
          type="button"
          aria-label="Reset view"
          onClick={() =>
            map.fitBounds(INDIA_BOUNDS, {
              ...FIT_OPTIONS,
              duration: motionDuration(),
            })
          }
          style={{ boxShadow: "var(--shadow-capsule)" }}
          className="flex size-9 cursor-pointer items-center justify-center rounded-full border border-border/80 bg-card/95 text-foreground backdrop-blur-md transition-colors hover:bg-secondary active:scale-95"
        >
          <Crosshair className="size-4" strokeWidth={2} />
        </button>
      </div>

      {/* Single Fixed Location Marker — zero label text to avoid giving away the answer */}
      <MapMarker
        longitude={longitude}
        latitude={latitude}
        anchor="center"
      >
        <MarkerContent>
          <motion.span
            key={questionId}
            initial={{ scale: 0.7, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ type: "spring", stiffness: 460, damping: 22 }}
            aria-label="Marked location"
            className="relative flex size-7 items-center justify-center"
          >
            <span className="absolute inset-0 rounded-full bg-spark/30" />
            <span className="relative size-3.5 rounded-full border-[2.5px] border-[#141210] bg-spark shadow-sm" />
          </motion.span>
        </MarkerContent>
      </MapMarker>
    </>
  );
}
