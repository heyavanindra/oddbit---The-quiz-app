"use client";

import { useEffect, useRef, useState } from "react";
import { Link } from "next-view-transitions";
import { motion, useInView, useReducedMotion } from "motion/react";
import { ArrowRight, RotateCcw } from "lucide-react";
import { playTapPop, playTickSoft } from "@/lib/sound";
import { DieCutSticker } from "./stickers";
import { INDIA_OUTLINE_PATH, projectIndiaPoint } from "./india-outline-path";

const TARGET = projectIndiaPoint(93.1711, 26.5775); // Kaziranga National Park
const GUESS = { x: TARGET.x - 16, y: TARGET.y + 11 };

const EASE = [0.22, 1, 0.36, 1] as const;

export function ScorePayoffVignette() {
  const containerRef = useRef<HTMLDivElement>(null);
  const inView = useInView(containerRef, { once: true, amount: 0.4 });
  const reducedMotion = Boolean(useReducedMotion());

  const [step, setStep] = useState<0 | 1 | 2 | 3>(0);
  const [runId, setRunId] = useState(0);

  useEffect(() => {
    if (reducedMotion) {
      setStep(3);
      return;
    }
    if (!inView && runId === 0) return;

    setStep(1);
    const t1 = window.setTimeout(() => setStep(2), 620);
    const t2 = window.setTimeout(() => setStep(3), 1280);

    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, [inView, runId, reducedMotion]);

  const replay = () => {
    playTickSoft();
    setStep(0);
    window.setTimeout(() => setRunId((id) => id + 1), 60);
  };

  return (
    <section
      ref={containerRef}
      className="mx-auto w-full max-w-[820px] px-4 py-14 sm:px-8 sm:py-20"
    >
      {/* Editorial Heading */}
      <div className="mx-auto max-w-[560px] text-center">
        <h2 className="text-[28px] leading-[1.18] font-bold tracking-[-0.03em] text-foreground sm:text-[38px]">
          Drop a pin.{" "}
          <span className="inline-flex items-baseline align-middle">
            <DieCutSticker kind="map" className="mr-1 size-[0.86em] translate-y-[0.06em]" />
          </span>
          <span className="text-display-muted">See how close you got.</span>
        </h2>
        <p className="mt-3 text-[15px] leading-[1.6] text-muted-foreground sm:text-[16px]">
          Every pin-drop measures your distance to the real landmark and builds
          a score card you can send in one tap.
        </p>
      </div>

      {/* Focused Payoff Vignette Card */}
      <div className="mx-auto mt-8 max-w-[540px]">
        <div className="overflow-hidden rounded-[26px] border border-border bg-card shadow-[var(--shadow-capsule)]">
          {/* Top Map Strip — zoomed cleanly on Northeast India */}
          <div className="relative h-[210px] overflow-hidden border-b border-border/80 bg-map-ocean sm:h-[230px]">
            <div
              aria-hidden
              className="pointer-events-none absolute inset-0 opacity-45"
              style={{
                backgroundImage:
                  "radial-gradient(circle, var(--border) 1px, transparent 1px)",
                backgroundSize: "14px 14px",
              }}
            />

            <svg
              viewBox="200 72 150 112"
              aria-hidden
              className="relative z-10 h-full w-full"
            >
              <path
                d={INDIA_OUTLINE_PATH}
                fill="var(--map-land)"
                stroke="var(--map-border)"
                strokeWidth="1.2"
                strokeLinejoin="round"
              />

              {/* Beat 2: Dashed distance line + true landmark dot */}
              {step >= 2 && (
                <>
                  <motion.path
                    key={`line-${runId}`}
                    d={`M ${GUESS.x} ${GUESS.y} L ${TARGET.x} ${TARGET.y}`}
                    stroke="var(--ink-accent)"
                    strokeWidth="2.1"
                    strokeDasharray="4 4"
                    strokeLinecap="round"
                    initial={reducedMotion ? { pathLength: 1 } : { pathLength: 0 }}
                    animate={{ pathLength: 1 }}
                    transition={{ duration: 0.35, ease: EASE }}
                  />

                  <motion.g
                    key={`target-${runId}`}
                    initial={
                      reducedMotion
                        ? { opacity: 1, scale: 1 }
                        : { opacity: 0, scale: 0.5 }
                    }
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ type: "spring", stiffness: 420, damping: 22 }}
                    style={{
                      transformOrigin: `${TARGET.x}px ${TARGET.y}px`,
                    }}
                  >
                    <circle
                      cx={TARGET.x}
                      cy={TARGET.y}
                      r="11"
                      fill="var(--correct)"
                      fillOpacity="0.22"
                    />
                    <circle
                      cx={TARGET.x}
                      cy={TARGET.y}
                      r="4.2"
                      fill="var(--correct)"
                      stroke="#141210"
                      strokeWidth="1.7"
                    />
                  </motion.g>
                </>
              )}

              {/* Beat 1: Dropped tangerine pin */}
              {step >= 1 && (
                <motion.g
                  key={`guess-${runId}`}
                  initial={
                    reducedMotion
                      ? { opacity: 1, y: 0 }
                      : { opacity: 0, y: -16 }
                  }
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ type: "spring", stiffness: 440, damping: 20 }}
                >
                  <circle
                    cx={GUESS.x}
                    cy={GUESS.y}
                    r="4.8"
                    fill="var(--spark)"
                    stroke="#141210"
                    strokeWidth="1.8"
                  />
                </motion.g>
              )}
            </svg>

            {/* Floating Landmark Tag */}
            <div className="absolute top-3.5 left-3.5 z-20 rounded-full border border-border bg-card px-3 py-1 text-[12px] font-semibold text-foreground">
              Kaziranga National Park
            </div>

            {/* Beat 2 Distance Badge */}
            <motion.div
              initial={false}
              animate={
                step >= 2
                  ? { opacity: 1, y: 0, scale: 1 }
                  : { opacity: 0, y: 6, scale: 0.94 }
              }
              transition={{ duration: 0.24, ease: EASE }}
              className="absolute right-3.5 bottom-3.5 z-20 inline-flex items-center gap-1.5 rounded-full border border-correct-foreground/25 bg-correct-surface px-3.5 py-1.5 text-[12.5px] font-bold text-correct-foreground tabular-nums"
            >
              <span className="size-2 rounded-full bg-correct" />
              14 km away · Bullseye
            </motion.div>
          </div>

          {/* Beat 3: Shareable Score Strip */}
          <div className="p-5 sm:p-6">
            <motion.div
              initial={false}
              animate={
                step >= 3
                  ? { opacity: 1, y: 0 }
                  : { opacity: 0.35, y: 6 }
              }
              transition={{ duration: 0.28, ease: EASE }}
              className="flex flex-wrap items-center justify-between gap-4 rounded-[18px] border border-border bg-background px-4 py-3.5"
            >
              <div>
                <p className="text-[12px] font-semibold text-muted-foreground">
                  India Pin-Drop
                </p>
                <p className="mt-0.5 text-[16px] font-bold tracking-[-0.02em] text-foreground">
                  5/6 · Avg 38 km away
                </p>
              </div>

              {/* Wordle-style flat Oddbit dot strip */}
              <div
                aria-label="5 out of 6 right"
                className="flex items-center gap-1.5"
              >
                {[true, true, true, false, true, true].map((hit, idx) => (
                  <span
                    key={idx}
                    className={`size-3 rounded-full ${
                      hit ? "bg-ink-accent" : "bg-border"
                    }`}
                  />
                ))}
              </div>
            </motion.div>
          </div>
        </div>

        {/* Quiet Replay & Play Links */}
        <div className="mt-4 flex items-center justify-between px-1">
          <button
            type="button"
            onClick={replay}
            className="inline-flex cursor-pointer items-center gap-1.5 text-[13.5px] font-semibold text-muted-foreground transition-colors duration-150 hover:text-foreground"
          >
            <RotateCcw className="size-3.5" strokeWidth={2.2} />
            Play it again
          </button>

          <Link
            href="/quiz/india-landmarks"
            onClick={() => playTapPop()}
            className="group inline-flex items-center gap-1.5 text-[13.5px] font-semibold text-foreground transition-colors duration-150 hover:text-ink-accent"
          >
            <span>Try India Pin-Drop</span>
            <ArrowRight
              className="size-3.5 transition-transform duration-150 group-hover:translate-x-0.5"
              strokeWidth={2.3}
            />
          </Link>
        </div>
      </div>
    </section>
  );
}
