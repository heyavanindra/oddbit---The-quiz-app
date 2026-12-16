"use client";

import { Component, useEffect, useState, type ReactNode } from "react";
import type { Map as MapLibreMap } from "maplibre-gl";
import { createPortal } from "react-dom";
import { motion } from "motion/react";
import { Crosshair, Minus, Plus, RotateCcw } from "lucide-react";
import { INDIA_BOUNDS } from "./map-styles";
import { FIT_OPTIONS, usePracticeMap } from "./use-practice-map";

export interface PracticeMapProps {
  questionId: string;
  latitude: number;
  longitude: number;
  theme: "light" | "dark";
}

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
      className="relative h-[32dvh] min-h-[235px] max-h-[300px] w-full overflow-hidden rounded-[20px] border border-border bg-map-ocean lg:h-[400px] lg:max-h-[420px]"
    >
      <MapErrorBoundary key={attempt} onRetry={() => setAttempt((n) => n + 1)}>
        <PracticeMapView {...props} onRetry={() => setAttempt((n) => n + 1)} />
      </MapErrorBoundary>
    </div>
  );
}

function PracticeMapView({
  questionId,
  latitude,
  longitude,
  theme,
  onRetry,
}: PracticeMapProps & { onRetry: () => void }) {
  const { containerRef, instance, ready, failed } = usePracticeMap(theme);
  const map = instance?.map;

  useEffect(() => {
    if (!map || !ready) return;
    map.resize();
    map.fitBounds(INDIA_BOUNDS, FIT_OPTIONS);
  }, [map, ready, questionId]);

  return (
    <>
      <div ref={containerRef} className="h-full w-full" />
      {failed ? (
        <div className="absolute inset-0 z-10">
          <MapFallback onRetry={onRetry} />
        </div>
      ) : ready && instance ? (
        <>
          <MapControls map={instance.map} />
          <LocationMarker
            {...instance}
            latitude={latitude}
            longitude={longitude}
            questionId={questionId}
          />
        </>
      ) : (
        <div
          role="status"
          className="absolute inset-0 grid place-items-center bg-background/50"
        >
          <span className="sr-only">Loading map</span>
          <div className="flex gap-1" aria-hidden="true">
            <span className="size-1.5 animate-pulse rounded-full bg-muted-foreground/60" />
            <span className="size-1.5 animate-pulse rounded-full bg-muted-foreground/60 [animation-delay:150ms]" />
            <span className="size-1.5 animate-pulse rounded-full bg-muted-foreground/60 [animation-delay:300ms]" />
          </div>
        </div>
      )}
    </>
  );
}

function MapControls({ map }: { map: MapLibreMap }) {
  return (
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
  );
}

function LocationMarker({
  map,
  Marker,
  longitude,
  latitude,
  questionId,
}: Omit<PracticeMapProps, "theme"> &
  NonNullable<ReturnType<typeof usePracticeMap>["instance"]>) {
  const [element] = useState(() => document.createElement("div"));

  useEffect(() => {
    const marker = new Marker({ element, anchor: "center" })
      .setLngLat([longitude, latitude])
      .addTo(map);
    return () => {
      marker.remove();
    };
  }, [Marker, element, map, longitude, latitude]);

  return createPortal(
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
    </motion.span>,
    element,
  );
}
