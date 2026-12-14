"use client";

import { useEffect, useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import {
  Check,
  Clock,
  ExternalLink,
  Minus,
  Plus,
  RotateCw,
} from "lucide-react";
import { playTickSoft } from "@/lib/sound";
import {
  INDIA_SOI_PATH,
  INDIA_SOI_VIEWBOX,
  projectIndiaPoint,
} from "./india-soi-outline";

const MAP_PINS = [
  { id: "nanda", lat: 30.38, lng: 79.97 },
  { id: "similipal", lat: 21.85, lng: 86.35 },
  { id: "mannar", lat: 9.1, lng: 79.0 },
];

export function PracticeFeaturesBento() {
  const reducedMotion = Boolean(useReducedMotion());

  // Tile 1: interactive map zoom & pin switcher
  const [pinIdx, setPinIdx] = useState(1);
  const [zoomed, setZoomed] = useState(false);

  // Tile 2: live ticking clock + interactive refresh test
  const [secondsLeft, setSecondsLeft] = useState(13 * 60 + 54);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => (prev <= 60 ? 13 * 60 + 59 : prev - 1));
    }, 1000);
    return () => window.clearInterval(id);
  }, []);

  const triggerRefreshPreview = () => {
    playTickSoft();
    setRefreshing(true);
    window.setTimeout(() => setRefreshing(false), 420);
  };

  const mins = String(Math.floor(secondsLeft / 60)).padStart(2, "0");
  const secs = String(secondsLeft % 60).padStart(2, "0");
  const activePin = MAP_PINS[pinIdx];
  const pt = projectIndiaPoint(activePin.lat, activePin.lng);

  return (
    <section
      aria-label="How quizes work"
      className="mx-auto w-full max-w-[1040px] px-4 py-8 sm:px-8 sm:py-12"
    >
      <div className="grid gap-4 md:grid-cols-3">
        {/* Tile 1: Label-free maps (pinned bottom bleed close-up) */}
        <div
          style={{ boxShadow: "var(--shadow-capsule)" }}
          className="flex flex-col justify-between overflow-hidden rounded-[24px] border border-border bg-card"
        >
          <div className="p-5 pb-4">
            <h3 className="text-[17px] font-bold tracking-[-0.02em] text-foreground">
              Label-free maps
            </h3>
            <p className="mt-1.5 text-[13.5px] leading-[1.55] text-muted-foreground">
              Official India boundaries with a single dot and zero place names.
            </p>
          </div>

          {/* Cropped miniature map surface bleeding to bottom edge */}
          <div className="relative mx-4 h-[176px] overflow-hidden rounded-t-[16px] border border-b-0 border-border bg-map-ocean">
            <motion.svg
              viewBox={INDIA_SOI_VIEWBOX}
              aria-hidden
              animate={
                reducedMotion
                  ? undefined
                  : { scale: zoomed ? 1.38 : 1.06 }
              }
              transition={{ type: "spring", stiffness: 320, damping: 28 }}
              className="h-full w-full"
            >
              <path
                d={INDIA_SOI_PATH}
                className="fill-[#fbfaf8] stroke-[#9e9b93] dark:fill-[#1f2027] dark:stroke-[#545666]"
                strokeWidth="1.7"
                strokeLinejoin="round"
              />
              <motion.g
                animate={reducedMotion ? undefined : { x: pt.x, y: pt.y }}
                transition={{ type: "spring", stiffness: 340, damping: 26 }}
              >
                <circle cx="0" cy="0" r="14" className="fill-spark/28" />
                <circle
                  cx="0"
                  cy="0"
                  r="6"
                  className="fill-spark stroke-[#141210]"
                  strokeWidth="2.4"
                />
              </motion.g>
            </motion.svg>

            {/* Real-style map controls */}
            <div className="absolute top-2.5 right-2.5 flex flex-col gap-1">
              <button
                type="button"
                aria-label="Toggle map zoom preview"
                onClick={() => {
                  playTickSoft();
                  setZoomed((z) => !z);
                }}
                className="flex size-7 cursor-pointer items-center justify-center rounded-full border border-border bg-card/95 text-foreground transition-colors hover:bg-secondary active:scale-95"
              >
                {zoomed ? (
                  <Minus className="size-3.5" strokeWidth={2.2} />
                ) : (
                  <Plus className="size-3.5" strokeWidth={2.2} />
                )}
              </button>
              <button
                type="button"
                aria-label="Move preview marker"
                onClick={() => {
                  playTickSoft();
                  setPinIdx((i) => (i + 1) % MAP_PINS.length);
                }}
                className="flex size-7 cursor-pointer items-center justify-center rounded-full border border-border bg-card/95 text-foreground transition-colors hover:bg-secondary active:scale-95"
              >
                <span className="size-2.5 rounded-full bg-spark" />
              </button>
            </div>
          </div>
        </div>

        {/* Tile 2: Refresh-safe clock (cropped browser bar + persistent state) */}
        <div
          style={{ boxShadow: "var(--shadow-capsule)" }}
          className="flex flex-col justify-between overflow-hidden rounded-[24px] border border-border bg-card"
        >
          <div className="p-5 pb-4">
            <h3 className="text-[17px] font-bold tracking-[-0.02em] text-foreground">
              Refresh-safe clock
            </h3>
            <p className="mt-1.5 text-[13.5px] leading-[1.55] text-muted-foreground">
              Reloading the tab keeps your timer and picked answers intact.
            </p>
          </div>

          <div className="relative mx-4 h-[176px] overflow-hidden rounded-t-[16px] border border-b-0 border-border bg-background p-3.5">
            {/* Faux browser reload bar */}
            <div className="flex items-center justify-between gap-2 rounded-full border border-border bg-card px-2.5 py-1.5">
              <button
                type="button"
                onClick={triggerRefreshPreview}
                aria-label="Simulate page refresh"
                className="inline-flex size-6 cursor-pointer items-center justify-center rounded-full bg-secondary text-foreground transition-transform hover:opacity-85 active:scale-95"
              >
                <RotateCw
                  className={`size-3.5 transition-transform duration-300 ${
                    refreshing ? "rotate-360" : ""
                  }`}
                  strokeWidth={2.3}
                />
              </button>

              <span className="truncate text-[11px] font-medium text-muted-foreground">
                /quiz/biosphere-reserve
              </span>

              <span className="inline-flex items-center gap-1 rounded-full bg-highlighter px-2 py-0.5 text-[11px] font-bold text-highlighter-foreground tabular-nums">
                <Clock className="size-2.5" strokeWidth={2.4} />
                {mins}:{secs}
              </span>
            </div>

            {/* Persisted question chips */}
            <motion.div
              animate={{ opacity: refreshing ? 0.35 : 1 }}
              transition={{ duration: 0.16 }}
              className="mt-4 rounded-[14px] border border-border bg-card p-3"
            >
              <div className="flex items-center justify-between text-[11px] font-semibold text-muted-foreground">
                <span>Saved in browser</span>
                <span className="text-foreground tabular-nums">3 / 12</span>
              </div>
              <div className="mt-2.5 flex items-center gap-1.5">
                {[1, 2, 3, 4, 5, 6].map((n) => {
                  const answered = n === 1 || n === 3 || n === 4;
                  return (
                    <span
                      key={n}
                      className={`flex size-7 items-center justify-center rounded-full border text-[11px] font-bold tabular-nums ${
                        answered
                          ? "border-ink-accent/30 bg-highlighter text-highlighter-foreground"
                          : "border-border bg-background text-muted-foreground"
                      }`}
                    >
                      {n}
                    </span>
                  );
                })}
              </div>
            </motion.div>
          </div>
        </div>

        {/* Tile 3: Answers after submit (cropped review card) */}
        <div
          style={{ boxShadow: "var(--shadow-capsule)" }}
          className="flex flex-col justify-between overflow-hidden rounded-[24px] border border-border bg-card"
        >
          <div className="p-5 pb-4">
            <h3 className="text-[17px] font-bold tracking-[-0.02em] text-foreground">
              Answers after submit
            </h3>
            <p className="mt-1.5 text-[13.5px] leading-[1.55] text-muted-foreground">
              Review every question with explanations and source links once you
              finish.
            </p>
          </div>

          <div className="relative mx-4 h-[176px] overflow-hidden rounded-t-[16px] border border-b-0 border-border bg-background p-3.5">
            <div className="rounded-[14px] border border-border bg-card p-3">
              <div className="flex items-center gap-2 text-[11.5px] font-semibold">
                <span className="inline-flex size-5 items-center justify-center rounded-full bg-correct-surface text-correct-foreground">
                  <Check className="size-3" strokeWidth={3} />
                </span>
                <span className="text-muted-foreground tabular-nums">Q1</span>
                <span className="text-correct-foreground">Correct · +2</span>
              </div>

              <div className="relative z-0 mt-2 inline-block px-1.5 py-0.5 text-[12px] font-semibold text-[#0A4A21] dark:text-[#D5FCE0]">
                <span
                  aria-hidden
                  style={{
                    transform: "rotate(-0.7deg) skewX(-5deg)",
                    borderRadius: "4px 11px 6px 12px / 9px 6px 11px 5px",
                  }}
                  className="marker-stroke marker-stroke-correct pointer-events-none absolute -inset-x-1 inset-y-0 -z-10"
                />
                <span className="relative z-10">C. Both 1 and 2</span>
              </div>

              <p className="mt-2 text-[12px] leading-[1.45] text-muted-foreground">
                Both Chilika and Loktak are Ramsar wetlands of India.
              </p>

              <span className="mt-2 inline-flex items-center gap-1 text-[11.5px] font-semibold text-ink-accent">
                Source
                <ExternalLink className="size-3" />
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
