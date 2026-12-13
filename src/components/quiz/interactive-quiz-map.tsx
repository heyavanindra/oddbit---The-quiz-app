"use client";

import {
  Component,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import type {
  ErrorEvent as MapErrorEvent,
  ExpressionSpecification,
  MapMouseEvent,
} from "maplibre-gl";
import { motion } from "motion/react";
import {
  Crosshair,
  FlagTriangleRight,
  Layers2,
  MapPin,
  Minus,
  Mountain,
  Plus,
  RotateCcw,
} from "lucide-react";
import {
  Map,
  MapGeoJSON,
  MapMarker,
  MarkerContent,
  useMap,
} from "@/components/ui/map";
import {
  isCoordinate,
  type Coordinates,
  type MapPointQuestion,
  type MapRegionQuestion,
  type PinQuestion,
} from "@/lib/quiz-types";
import { playTickSoft } from "@/lib/sound";
import {
  INDIA_BOUNDS,
  pinMapStyles,
  pointMapStyles,
  regionMapStyles,
} from "./map-styles";

type MapQuestion = PinQuestion | MapPointQuestion | MapRegionQuestion;
type TerrainMode = "outline" | "terrain";

export interface InteractiveQuizMapProps {
  question: MapQuestion;
  theme: "light" | "dark";
  revealed: boolean;
  /** Pin-drop draft coordinates */
  pinGuess: Coordinates | null;
  onPinGuess: (coords: Coordinates) => void;
  /** Marked-point or region selection ID / state name */
  selectedId: string | null;
  onSelectId: (id: string) => void;
}

const FIT_OPTIONS = {
  padding: { top: 56, bottom: 52, left: 24, right: 24 },
  duration: 0,
};

const TERRAIN_ID = "oddbit-terrain";

function motionDuration(): number {
  if (typeof window === "undefined") return 0;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ? 0
    : 520;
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
        Couldn&apos;t load the interactive map.
      </p>
      <p className="max-w-[260px] text-[13px] text-muted-foreground">
        Check your browser&apos;s WebGL support or try reloading the layer.
      </p>
      <button
        type="button"
        onClick={onRetry}
        className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-full bg-primary px-4 text-[13px] font-semibold text-primary-foreground transition-transform active:scale-95"
      >
        <RotateCcw className="size-3.5" />
        Reload map
      </button>
    </div>
  );
}

export function InteractiveQuizMap(props: InteractiveQuizMapProps) {
  const [terrainMode, setTerrainMode] = useState<TerrainMode>("outline");
  const [attempt, setAttempt] = useState(0);

  const retry = () => {
    setTerrainMode("outline");
    setAttempt((n) => n + 1);
  };

  const styles =
    props.question.type === "pin"
      ? pinMapStyles
      : props.question.type === "map-region"
        ? regionMapStyles
        : pointMapStyles;

  return (
    <div
      style={{ boxShadow: "var(--shadow-capsule)" }}
      className="relative h-[34dvh] min-h-[240px] max-h-[310px] w-full overflow-hidden rounded-[20px] border border-border bg-map-ocean lg:h-[440px] lg:max-h-[460px]"
    >
      <MapErrorBoundary key={`${props.question.type}-${attempt}`} onRetry={retry}>
        <Map
          key={props.question.type}
          theme={props.theme}
          styles={styles}
          bounds={INDIA_BOUNDS}
          fitBoundsOptions={FIT_OPTIONS}
          minZoom={2.2}
          maxZoom={8}
          maxBounds={[
            [56, 0],
            [108, 46],
          ]}
          dragRotate={false}
          touchPitch={false}
          pitchWithRotate={false}
          doubleClickZoom={false}
        >
          <MapInteractionLayer
            {...props}
            terrainMode={terrainMode}
            setTerrainMode={setTerrainMode}
            onRetry={retry}
          />
        </Map>
      </MapErrorBoundary>
    </div>
  );
}

function MapInteractionLayer({
  question,
  theme,
  revealed,
  pinGuess,
  onPinGuess,
  selectedId,
  onSelectId,
  terrainMode,
  setTerrainMode,
  onRetry,
}: InteractiveQuizMapProps & {
  terrainMode: TerrainMode;
  setTerrainMode: (mode: TerrainMode) => void;
  onRetry: () => void;
}) {
  const { map, isLoaded } = useMap();
  const [mapFailed, setMapFailed] = useState(false);
  const [terrainFailed, setTerrainFailed] = useState(false);

  // Loading safety timeout
  useEffect(() => {
    if (isLoaded) return;
    const timer = window.setTimeout(() => setMapFailed(true), 12_000);
    return () => window.clearTimeout(timer);
  }, [isLoaded]);

  // Basic map setup, compact collapsed attribution, & error handling
  useEffect(() => {
    if (!map) return;
    map.touchZoomRotate.disableRotation();
    map
      .getCanvas()
      .setAttribute(
        "aria-label",
        "Interactive India map. Use arrow keys to pan."
      );

    // Keep compact attribution collapsed initially so bottom-left pills never collide on 390px phones
    const collapseAttribution = () => {
      const attrib = map.getContainer().querySelector(".maplibregl-ctrl-attrib");
      if (attrib) {
        attrib.classList.remove("maplibregl-compact-show");
        attrib.removeAttribute("open");
      }
    };
    collapseAttribution();
    map.on("load", collapseAttribution);

    const onError = (event: MapErrorEvent) => {
      const sourceId = "sourceId" in event ? event.sourceId : undefined;
      if (sourceId === TERRAIN_ID) {
        setTerrainFailed(true);
        setTerrainMode("outline");
      } else if (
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
  }, [map, setTerrainMode]);

  // Reset camera when switching questions
  useEffect(() => {
    if (!map || !isLoaded) return;
    map.resize();
    map.fitBounds(INDIA_BOUNDS, FIT_OPTIONS);
  }, [map, isLoaded, question.id]);

  // Fit guess + target smoothly on pin reveal
  useEffect(() => {
    if (!map || !isLoaded || question.type !== "pin" || !revealed || !pinGuess)
      return;

    const [gLng, gLat] = pinGuess;
    const [tLng, tLat] = question.target;
    map.resize();
    map.fitBounds(
      [
        [Math.min(gLng, tLng), Math.min(gLat, tLat)],
        [Math.max(gLng, tLng), Math.max(gLat, tLat)],
      ],
      {
        padding: { top: 84, bottom: 68, left: 48, right: 64 },
        maxZoom: 6.4,
        duration: motionDuration(),
      }
    );
  }, [map, isLoaded, question, revealed, pinGuess]);

  // Optional Terrain hillshade layer for pin questions
  useEffect(() => {
    if (!map || !isLoaded || mapFailed || question.type !== "pin") return;

    if (terrainMode === "terrain" && !map.getSource(TERRAIN_ID)) {
      map.addSource(TERRAIN_ID, {
        type: "raster-dem",
        encoding: "terrarium",
        tileSize: 256,
        maxzoom: 11,
        tiles: [
          "https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png",
        ],
        attribution:
          '<a href="https://registry.opendata.aws/terrain-tiles/" target="_blank" rel="noreferrer">AWS Terrain Tiles</a>',
      });
      map.addLayer(
        {
          id: TERRAIN_ID,
          type: "hillshade",
          source: TERRAIN_ID,
          paint: {
            "hillshade-shadow-color": theme === "dark" ? "#0d0f18" : "#5c5953",
            "hillshade-highlight-color":
              theme === "dark" ? "#3b3e52" : "#fffcf5",
            "hillshade-accent-color": theme === "dark" ? "#262838" : "#8d8a85",
            "hillshade-exaggeration": 0.38,
          },
        },
        map.getLayer("rivers") ? "rivers" : undefined
      );
    }

    if (map.getLayer(TERRAIN_ID)) {
      map.setLayoutProperty(
        TERRAIN_ID,
        "visibility",
        terrainMode === "terrain" ? "visible" : "none"
      );
    }
  }, [map, isLoaded, mapFailed, question.type, terrainMode, theme]);

  // Paint selected / correct / incorrect states for map-region questions
  useEffect(() => {
    if (!map || !isLoaded || question.type !== "map-region") return;
    if (!map.getLayer("state-fill")) return;

    const baseFill = theme === "dark" ? "#1f2027" : "#fbfaf8";
    const pickedFill = theme === "dark" ? "#beb5ff" : "#c5bdff";
    const rightFill = theme === "dark" ? "#2ea85d" : "#7ce4a0";
    const wrongFill = theme === "dark" ? "#b8323a" : "#f79da2";

    const nameExpr = ["get", "name"] satisfies ExpressionSpecification;
    const paint: ExpressionSpecification = [
      "case",
      ["in", nameExpr, ["literal", revealed ? question.correctRegions : []]],
      rightFill,
      ["==", nameExpr, selectedId ?? ""],
      revealed ? wrongFill : pickedFill,
      baseFill,
    ];
    map.setPaintProperty("state-fill", "fill-color", paint);
  }, [map, isLoaded, question, selectedId, revealed, theme]);

  // Click interaction for pin-drop, marked-points, and state polygons
  useEffect(() => {
    if (!map || !isLoaded || mapFailed || revealed) return;

    function handleClick(event: MapMouseEvent) {
      if (!map) return;

      if (question.type === "pin") {
        const coords = event.lngLat.toArray();
        if (isCoordinate(coords)) {
          playTickSoft();
          onPinGuess(coords);
        }
        return;
      }

      if (question.type === "map-region") {
        const hit = map.queryRenderedFeatures(event.point, {
          layers: ["state-fill"],
        })[0]?.properties?.name;
        if (typeof hit === "string") {
          playTickSoft();
          onSelectId(hit);
        }
        return;
      }

      if (question.type === "map-point") {
        let nearest: string | null = null;
        let minDistance = 24;
        for (const pt of question.points) {
          const projected = map.project(pt.coords);
          const dist = projected.dist(event.point);
          if (dist < minDistance) {
            minDistance = dist;
            nearest = pt.id;
          }
        }
        if (nearest) {
          playTickSoft();
          onSelectId(nearest);
        }
      }
    }

    map.getCanvas().style.cursor = "crosshair";
    map.on("click", handleClick);
    return () => {
      map.off("click", handleClick);
      map.getCanvas().style.cursor = "";
    };
  }, [map, isLoaded, mapFailed, revealed, question, onPinGuess, onSelectId]);

  if (mapFailed) return <MapFallback onRetry={onRetry} />;
  if (!isLoaded || !map) return null;

  return (
    <>
      {/* Top-Left: Outline | Terrain segmented pill (pin-drop questions only) */}
      {question.type === "pin" && (
        <div
          role="group"
          aria-label="Map layer"
          style={{ boxShadow: "var(--shadow-capsule)" }}
          className="absolute top-3 left-3 z-10 inline-flex h-[34px] items-center rounded-full border border-border/80 bg-card/95 p-[3px] backdrop-blur-md"
        >
          {(
            [
              { id: "outline", label: "Outline", Icon: Layers2 },
              { id: "terrain", label: "Terrain", Icon: Mountain },
            ] as const
          ).map(({ id, label, Icon }) => {
            const active = terrainMode === id;
            const disabled = id === "terrain" && terrainFailed;
            return (
              <button
                key={id}
                type="button"
                disabled={disabled}
                aria-pressed={active}
                onClick={() => {
                  playTickSoft();
                  setTerrainMode(id);
                }}
                className={`relative inline-flex h-full cursor-pointer items-center gap-1.5 rounded-full px-3 text-[12px] transition-colors disabled:cursor-not-allowed disabled:opacity-45 ${
                  active
                    ? "font-semibold text-foreground"
                    : "font-medium text-muted-foreground hover:text-foreground"
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="oddbit-map-mode"
                    transition={{ type: "spring", stiffness: 520, damping: 36 }}
                    className="absolute inset-0 rounded-full bg-secondary"
                  />
                )}
                <Icon className="relative z-10 size-3.5" strokeWidth={2} />
                <span className="relative z-10">{label}</span>
              </button>
            );
          })}
        </div>
      )}

      {/* Top-Right: Zoom & Reset pill cluster */}
      <div
        role="group"
        aria-label="Map zoom controls"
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
          aria-label="Reset map view"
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

      {/* Center crosshair + "Pin center" keyboard/precision button for pin-drop */}
      {question.type === "pin" && !revealed && (
        <>
          <div
            aria-hidden
            className="pointer-events-none absolute top-1/2 left-1/2 z-10 -translate-x-1/2 -translate-y-1/2 text-[16px] font-light text-foreground/40 select-none"
          >
            +
          </div>
          <button
            type="button"
            onClick={() => {
              const center = map.getCenter().toArray();
              if (isCoordinate(center)) {
                playTickSoft();
                onPinGuess(center);
              }
            }}
            style={{ boxShadow: "var(--shadow-capsule)" }}
            className="absolute bottom-3 left-3 z-10 inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full border border-border/80 bg-card/95 px-3.5 text-[12px] font-semibold text-foreground backdrop-blur-md transition-transform hover:bg-secondary active:scale-95"
          >
            <Crosshair className="size-3.5 text-ink-accent" strokeWidth={2.2} />
            Pin center
          </button>
        </>
      )}

      {/* Selected state pill overlay for map-region */}
      {question.type === "map-region" && selectedId && !revealed && (
        <div
          style={{ boxShadow: "var(--shadow-capsule)" }}
          className="pointer-events-none absolute bottom-3 left-3 z-10 inline-flex h-9 items-center gap-1.5 rounded-full border border-ink-accent/30 bg-card/95 px-3.5 text-[12.5px] font-semibold text-foreground backdrop-blur-md"
        >
          <span className="size-2 rounded-full bg-ink-accent" />
          {selectedId}
        </div>
      )}

      {/* Pin-drop distance connector + markers */}
      {question.type === "pin" && pinGuess && revealed && (
        <MapGeoJSON
          fillPaint={false}
          data={{
            type: "Feature",
            properties: {},
            geometry: {
              type: "LineString",
              coordinates: [pinGuess, question.target],
            },
          }}
          linePaint={{
            "line-color": theme === "dark" ? "#8c8eff" : "#5347e6",
            "line-width": 2.4,
            "line-dasharray": [2.2, 2.2],
          }}
        />
      )}

      {question.type === "pin" && pinGuess && (
        <MapMarker
          longitude={pinGuess[0]}
          latitude={pinGuess[1]}
          anchor="bottom"
        >
          <MarkerContent>
            <motion.span
              key={`${pinGuess[0].toFixed(3)}-${pinGuess[1].toFixed(3)}`}
              initial={{ opacity: 0, y: -14, scale: 0.7 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ type: "spring", stiffness: 480, damping: 22 }}
              className="inline-flex text-ink-accent [filter:drop-shadow(0_3px_4px_rgba(20,18,16,0.28))]"
              aria-hidden
            >
              <MapPin
                size={30}
                fill="currentColor"
                stroke="#ffffff"
                strokeWidth={1.8}
              />
            </motion.span>
          </MarkerContent>
        </MapMarker>
      )}

      {question.type === "pin" && revealed && (
        <MapMarker
          longitude={question.target[0]}
          latitude={question.target[1]}
          anchor="bottom"
        >
          <MarkerContent>
            <motion.span
              initial={{ opacity: 0, y: -16, scale: 0.65 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{
                type: "spring",
                stiffness: 440,
                damping: 20,
                delay: 0.08,
              }}
              className="inline-flex text-correct [filter:drop-shadow(0_3px_4px_rgba(20,18,16,0.28))]"
              aria-hidden
            >
              <FlagTriangleRight
                size={30}
                fill="currentColor"
                stroke="#141210"
                strokeWidth={1.8}
              />
            </motion.span>
          </MarkerContent>
        </MapMarker>
      )}

      {/* Marked-location interactive dots for map-point questions */}
      {question.type === "map-point" &&
        question.points.map((pt, idx) => {
          const isPicked = selectedId === pt.id;
          const isRight = revealed && pt.id === question.correctId;
          const isWrong = revealed && isPicked && pt.id !== question.correctId;

          const dotClass = isRight
            ? "size-5 bg-correct border-[#141210] scale-115"
            : isWrong
              ? "size-5 bg-incorrect border-white scale-110"
              : isPicked
                ? "size-5 bg-ink-accent border-white scale-115 ring-4 ring-ink-accent/25"
                : "size-4 bg-card border-foreground hover:scale-125";

          return (
            <MapMarker
              key={pt.id}
              anchor="center"
              longitude={pt.coords[0]}
              latitude={pt.coords[1]}
            >
              <MarkerContent>
                <button
                  type="button"
                  disabled={revealed}
                  aria-label={`Location ${idx + 1}: ${pt.label}`}
                  aria-pressed={isPicked}
                  onClick={() => {
                    if (revealed) return;
                    playTickSoft();
                    onSelectId(pt.id);
                  }}
                  className={`cursor-pointer rounded-full border-2 shadow-sm transition-transform duration-150 ${dotClass}`}
                />
              </MarkerContent>
            </MapMarker>
          );
        })}
    </>
  );
}
