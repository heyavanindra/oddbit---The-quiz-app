"use client";

import { useState, type MouseEvent } from "react";
import { Link } from "next-view-transitions";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { ArrowRight, MapPin, RotateCcw } from "lucide-react";
import {
  playChimeCorrect,
  playTapPop,
  playThudWrong,
  playTickSoft,
} from "@/lib/sound";
import {
  HighlighterOptionRow,
  type OptionVisualState,
} from "@/components/quiz/highlighter-option-row";
import { DieCutSticker } from "./stickers";
import {
  haversineKm,
  INDIA_OUTLINE_PATH,
  INDIA_VIEWBOX,
  projectIndiaPoint,
  svgPointToLatLon,
} from "./india-outline-path";

type TabId = "pin" | "trivia" | "mix";

const TABS: { id: TabId; label: string }[] = [
  { id: "pin", label: "Pin Drop" },
  { id: "trivia", label: "Quick Trivia" },
  { id: "mix", label: "Map & Trivia" },
];

const KAZIRANGA = {
  lat: 26.5775,
  lon: 93.1711,
  svg: projectIndiaPoint(93.1711, 26.5775),
};

const TRIVIA_OPTIONS = [
  { key: "1", label: "Saturn", correct: false },
  { key: "2", label: "Uranus", correct: true },
  { key: "3", label: "Neptune", correct: false },
];

const MIX_OPTIONS = [
  { key: "1", label: "Freshwater lake", correct: false },
  { key: "2", label: "Brackish water lagoon", correct: true },
  { key: "3", label: "Glacial lake", correct: false },
];

const TAB_SPRING = { type: "spring" as const, stiffness: 520, damping: 36 };
const PANEL_EASE = [0.22, 1, 0.36, 1] as const;

function PinDropMiniGame({ reducedMotion }: { reducedMotion: boolean }) {
  const [dropped, setDropped] = useState<{
    x: number;
    y: number;
    distanceKm: number;
  } | null>(null);

  const handleMapClick = (e: MouseEvent<SVGSVGElement>) => {
    const svg = e.currentTarget;
    const rect = svg.getBoundingClientRect();
    if (!rect.width || !rect.height) return;

    // Account for viewBox="0 0 360 360" with preserveAspectRatio="xMidYMid meet"
    const scale = Math.min(rect.width / 360, rect.height / 360);
    const renderedW = 360 * scale;
    const renderedH = 360 * scale;
    const offsetX = (rect.width - renderedW) / 2;
    const offsetY = (rect.height - renderedH) / 2;

    const x = Math.max(
      14,
      Math.min(346, (e.clientX - rect.left - offsetX) / scale)
    );
    const y = Math.max(
      14,
      Math.min(346, (e.clientY - rect.top - offsetY) / scale)
    );

    const pickedLatLon = svgPointToLatLon(x, y);
    const distanceKm = haversineKm(pickedLatLon, KAZIRANGA);

    setDropped({ x, y, distanceKm });
    if (distanceKm <= 240) {
      playChimeCorrect();
    } else {
      playTapPop();
    }
  };

  const isClose = dropped !== null && dropped.distanceKm <= 240;

  return (
    <div className="grid gap-6 md:grid-cols-[1fr_1.1fr] md:items-center md:gap-8">
      {/* Prompt & Feedback Column */}
      <div className="flex flex-col justify-between text-left">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-secondary px-3 py-1 text-[12px] font-semibold text-foreground">
            <MapPin className="size-3.5 text-ink-accent" strokeWidth={2.2} />
            Pin Drop · India
          </span>

          <h3 className="mt-4 text-[21px] leading-[1.25] font-bold tracking-[-0.025em] text-foreground sm:text-[24px]">
            Where is Kaziranga National Park?
          </h3>

          <p className="mt-2.5 text-[14.5px] leading-[1.55] text-muted-foreground">
            {dropped
              ? isClose
                ? "Great eye — Kaziranga sits along the Brahmaputra floodplains in Assam."
                : "Kaziranga is over in Assam, northeast India — home to the one-horned rhino."
              : "Tap anywhere on the map to drop your pin and see how close you get."}
          </p>
        </div>

        {/* Result readout + actions */}
        <div className="mt-6 flex flex-col gap-3">
          {dropped && (
            <motion.div
              initial={reducedMotion ? { opacity: 1 } : { opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.22, ease: PANEL_EASE }}
              className={`inline-flex w-fit items-center gap-2 rounded-full border px-3.5 py-1.5 text-[13px] font-semibold tabular-nums ${
                isClose
                  ? "border-correct-foreground/20 bg-correct-surface text-correct-foreground"
                  : "border-border bg-background text-foreground"
              }`}
            >
              <span
                className={`size-2 rounded-full ${
                  isClose ? "bg-correct" : "bg-spark"
                }`}
              />
              {dropped.distanceKm === 0
                ? "Spot on!"
                : `${dropped.distanceKm.toLocaleString()} km away`}
              {isClose ? " · Spot on" : ""}
            </motion.div>
          )}

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <Link
              href="/quiz/india-landmarks"
              onClick={() => playTapPop()}
              className="group inline-flex h-11 items-center gap-2 rounded-full bg-primary px-5 text-[14px] font-semibold text-primary-foreground transition-[opacity,transform] duration-150 hover:opacity-90 active:scale-[0.98]"
            >
              <span>Play India Pin-Drop</span>
              <ArrowRight
                className="size-4 transition-transform duration-150 group-hover:translate-x-0.5"
                strokeWidth={2.2}
              />
            </Link>

            {dropped && (
              <button
                type="button"
                onClick={() => {
                  playTickSoft();
                  setDropped(null);
                }}
                className="inline-flex h-11 cursor-pointer items-center gap-1.5 rounded-full border border-border bg-background px-4 text-[13.5px] font-semibold text-foreground transition-colors duration-150 hover:border-foreground/40 active:scale-[0.98]"
              >
                <RotateCcw className="size-3.5" strokeWidth={2.2} />
                Try again
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Crisp Flat Matte SVG Map Well */}
      <div className="relative overflow-hidden rounded-[22px] border border-border bg-map-ocean p-3 sm:p-4">
        {/* Subtle drafting dot grid */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 opacity-45"
          style={{
            backgroundImage:
              "radial-gradient(circle, var(--border) 1px, transparent 1px)",
            backgroundSize: "16px 16px",
          }}
        />

        <svg
          viewBox={INDIA_VIEWBOX}
          role="button"
          tabIndex={0}
          aria-label="Interactive map of India. Click to drop a pin on Kaziranga National Park."
          onClick={handleMapClick}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              playChimeCorrect();
              setDropped({
                x: KAZIRANGA.svg.x - 10,
                y: KAZIRANGA.svg.y + 8,
                distanceKm: 120,
              });
            }
          }}
          className="relative z-10 mx-auto aspect-square w-full max-w-[310px] cursor-crosshair rounded-xl select-none focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring"
        >
          {/* India landmass */}
          <path
            d={INDIA_OUTLINE_PATH}
            fill="var(--map-land)"
            stroke="var(--map-border)"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />

          {/* Distance line + true Kaziranga marker once user drops a pin */}
          {dropped && (
            <>
              <motion.line
                x1={dropped.x}
                y1={dropped.y}
                x2={KAZIRANGA.svg.x}
                y2={KAZIRANGA.svg.y}
                stroke="var(--ink-accent)"
                strokeWidth="2.2"
                strokeDasharray="5 5"
                strokeLinecap="round"
                initial={reducedMotion ? { opacity: 1 } : { opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.25 }}
              />

              {/* True location beacon */}
              <motion.g
                initial={
                  reducedMotion
                    ? { opacity: 1, scale: 1 }
                    : { opacity: 0, scale: 0.6 }
                }
                animate={{ opacity: 1, scale: 1 }}
                transition={{ type: "spring", stiffness: 420, damping: 22 }}
                style={{
                  transformOrigin: `${KAZIRANGA.svg.x}px ${KAZIRANGA.svg.y}px`,
                }}
              >
                <circle
                  cx={KAZIRANGA.svg.x}
                  cy={KAZIRANGA.svg.y}
                  r="14"
                  fill="var(--correct)"
                  fillOpacity="0.22"
                />
                <circle
                  cx={KAZIRANGA.svg.x}
                  cy={KAZIRANGA.svg.y}
                  r="5.5"
                  fill="var(--correct)"
                  stroke="#141210"
                  strokeWidth="2"
                />
              </motion.g>

              {/* User's dropped tangerine pin */}
              <motion.g
                initial={
                  reducedMotion ? { opacity: 1, y: 0 } : { opacity: 0, y: -14 }
                }
                animate={{ opacity: 1, y: 0 }}
                transition={{ type: "spring", stiffness: 460, damping: 20 }}
              >
                <circle
                  cx={dropped.x}
                  cy={dropped.y}
                  r="6"
                  fill="var(--spark)"
                  stroke="#141210"
                  strokeWidth="2.2"
                />
              </motion.g>
            </>
          )}
        </svg>

        {!dropped && (
          <div className="pointer-events-none absolute right-3 bottom-3 z-20 rounded-full border border-border bg-card px-3 py-1 text-[11.5px] font-semibold text-muted-foreground">
            Tap map to drop pin
          </div>
        )}
      </div>
    </div>
  );
}

function QuickTriviaMiniGame({ reducedMotion }: { reducedMotion: boolean }) {
  const [picked, setPicked] = useState<number | null>(null);

  const handlePick = (idx: number) => {
    setPicked(idx);
    if (TRIVIA_OPTIONS[idx].correct) playChimeCorrect();
    else playThudWrong();
  };

  return (
    <div className="mx-auto max-w-[560px] text-left">
      <div className="flex items-center justify-between gap-3">
        <span className="inline-flex items-center rounded-full bg-secondary px-3 py-1 text-[12px] font-semibold text-foreground">
          Quick Odd Bits · Question 1
        </span>
        {picked !== null && (
          <button
            type="button"
            onClick={() => {
              playTickSoft();
              setPicked(null);
            }}
            className="inline-flex cursor-pointer items-center gap-1 text-[12.5px] font-semibold text-muted-foreground transition-colors duration-150 hover:text-foreground"
          >
            <RotateCcw className="size-3.5" strokeWidth={2.2} />
            Reset
          </button>
        )}
      </div>

      <h3 className="mt-4 text-[21px] leading-[1.25] font-bold tracking-[-0.025em] text-foreground sm:text-[24px]">
        Which planet spins on its side, tilted nearly 98°?
      </h3>

      <div
        role="radiogroup"
        aria-label="Quick trivia options"
        className="mt-5 divide-y divide-border/75 border-y border-border/75"
      >
        {TRIVIA_OPTIONS.map((opt, idx) => {
          const isSelected = picked === idx;
          const showCorrect = picked !== null && opt.correct;
          const showWrong = isSelected && !opt.correct;
          const state: OptionVisualState = showCorrect
            ? "correct"
            : showWrong
              ? "wrong"
              : "idle";

          return (
            <HighlighterOptionRow
              key={opt.key}
              index={idx}
              label={opt.label}
              state={state}
              onSelect={() => handlePick(idx)}
            />
          );
        })}
      </div>

      {picked !== null && (
        <motion.p
          initial={reducedMotion ? { opacity: 1 } : { opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.2, ease: PANEL_EASE }}
          className="mt-4 text-[14px] leading-[1.55] text-muted-foreground"
        >
          Uranus rolls around the Sun sideways — astronomers think a massive
          collision knocked it over early in the solar system&apos;s history.
        </motion.p>
      )}

      <div className="mt-6">
        <Link
          href="/quiz/quick-odd-bits"
          onClick={() => playTapPop()}
          className="group inline-flex h-11 items-center gap-2 rounded-full bg-primary px-5 text-[14px] font-semibold text-primary-foreground transition-[opacity,transform] duration-150 hover:opacity-90 active:scale-[0.98]"
        >
          <span>Play all 5 questions</span>
          <ArrowRight
            className="size-4 transition-transform duration-150 group-hover:translate-x-0.5"
            strokeWidth={2.2}
          />
        </Link>
      </div>
    </div>
  );
}

function MapTriviaMiniGame({ reducedMotion }: { reducedMotion: boolean }) {
  const [picked, setPicked] = useState<number | null>(null);
  const score = picked !== null && MIX_OPTIONS[picked].correct ? 3 : 2;

  const handlePick = (idx: number) => {
    setPicked(idx);
    if (MIX_OPTIONS[idx].correct) playChimeCorrect();
    else playThudWrong();
  };

  return (
    <div className="mx-auto max-w-[520px] overflow-hidden rounded-[22px] border border-border bg-background text-left">
      {/* Flat Periwinkle Route Header */}
      <div className="relative bg-highlighter-soft px-5 pt-5 pb-4 dark:bg-accent">
        <svg
          viewBox="0 0 360 54"
          aria-hidden
          className="mb-2 h-11 w-full overflow-visible"
        >
          <path
            d="M4 38 C 72 36, 118 44, 184 24 S 290 10, 356 20"
            fill="none"
            stroke="var(--ink-accent)"
            strokeWidth="2.5"
            strokeDasharray="6 6"
            strokeLinecap="round"
            opacity="0.4"
          />
          <path
            d="M4 38 C 72 36, 118 44, 184 24"
            fill="none"
            stroke="var(--ink-accent)"
            strokeWidth="2.8"
            strokeLinecap="round"
          />
          <circle cx="184" cy="24" r="10" fill="var(--ink-accent)" opacity="0.16" />
          <circle
            cx="184"
            cy="24"
            r="5.5"
            fill="var(--spark)"
            stroke="#141210"
            strokeWidth="2"
          />
        </svg>

        <p className="text-[12px] font-bold tracking-[-0.01em] text-ink-accent">
          Stop 2 · India Atlas Mix
        </p>
        <h3 className="mt-0.5 text-[22px] leading-tight font-bold tracking-[-0.025em] text-foreground">
          Chilika Lake
        </h3>
      </div>

      {/* Question & Options */}
      <div className="bg-card p-5">
        <p className="text-[16px] leading-[1.4] font-bold text-foreground">
          Chilika Lake in Odisha is Asia&apos;s largest...
        </p>

        <div
          role="radiogroup"
          aria-label="Chilika Lake options"
          className="mt-4 divide-y divide-border/75 border-y border-border/75"
        >
          {MIX_OPTIONS.map((opt, idx) => {
            const isSelected = picked === idx;
            const showCorrect = picked !== null && opt.correct;
            const showWrong = isSelected && !opt.correct;
            const state: OptionVisualState = showCorrect
              ? "correct"
              : showWrong
                ? "wrong"
                : "idle";

            return (
              <HighlighterOptionRow
                key={opt.key}
                index={idx}
                label={opt.label}
                state={state}
                compact
                onSelect={() => handlePick(idx)}
              />
            );
          })}
        </div>

        {/* Score bar + CTA */}
        <div className="mt-5 border-t border-border/70 pt-4">
          <div className="flex items-center justify-between text-[13px] font-semibold">
            <span className="text-muted-foreground">Score</span>
            <span className="text-foreground tabular-nums">{score}/4</span>
          </div>
          <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-secondary">
            <motion.div
              className="h-full origin-left rounded-full bg-ink-accent"
              initial={false}
              animate={{ scaleX: score / 4 }}
              transition={{ duration: 0.28, ease: PANEL_EASE }}
            />
          </div>

          <div className="mt-4 flex items-center justify-between gap-3">
            <Link
              href="/quiz/india-atlas"
              onClick={() => playTapPop()}
              className="group inline-flex h-11 items-center gap-2 rounded-full bg-primary px-5 text-[14px] font-semibold text-primary-foreground transition-[opacity,transform] duration-150 hover:opacity-90 active:scale-[0.98]"
            >
              <span>Play India Atlas Mix</span>
              <ArrowRight
                className="size-4 transition-transform duration-150 group-hover:translate-x-0.5"
                strokeWidth={2.2}
              />
            </Link>

            {picked !== null && (
              <button
                type="button"
                onClick={() => {
                  playTickSoft();
                  setPicked(null);
                }}
                className="inline-flex cursor-pointer items-center gap-1 text-[12.5px] font-semibold text-muted-foreground transition-colors duration-150 hover:text-foreground"
              >
                <RotateCcw className="size-3.5" strokeWidth={2.2} />
                Reset
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export function PlayableQuizPlayground() {
  const [activeTab, setActiveTab] = useState<TabId>("pin");
  const reducedMotion = Boolean(useReducedMotion());

  return (
    <section
      id="phone-demo"
      className="mx-auto w-full max-w-[960px] px-4 py-16 sm:px-8 sm:py-24"
    >
      {/* Editorial Section Heading with Inline Die-Cut Sticker */}
      <div className="mx-auto max-w-[600px] text-center">
        <h2 className="text-[28px] leading-[1.18] font-bold tracking-[-0.03em] text-foreground sm:text-[40px]">
          Try a{" "}
          <span className="inline-flex items-baseline align-middle">
            <DieCutSticker kind="pin" className="mr-1 size-[0.86em] translate-y-[0.06em]" />
          </span>
          round right here.
        </h2>
        <p className="mt-3 text-[15px] leading-[1.6] text-muted-foreground sm:text-[16px]">
          Three formats, real questions from our packs. Tap to play.
        </p>

        {/* Segmented Format Tabs */}
        <div
          role="tablist"
          aria-label="Playable quiz previews"
          className="mt-7 inline-flex items-center rounded-full bg-secondary p-1"
        >
          {TABS.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                role="tab"
                type="button"
                aria-selected={active}
                onClick={() => {
                  if (tab.id !== activeTab) {
                    playTickSoft();
                    setActiveTab(tab.id);
                  }
                }}
                className={`relative cursor-pointer rounded-full px-4 py-2 text-[13.5px] transition-colors duration-150 sm:px-5 ${
                  active
                    ? "font-semibold text-foreground"
                    : "font-medium text-muted-foreground hover:text-foreground"
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="playground-active-tab"
                    transition={TAB_SPRING}
                    style={{ boxShadow: "var(--shadow-thumb)" }}
                    className="absolute inset-0 rounded-full bg-card"
                  />
                )}
                <span className="relative z-10">{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Matte Playground Stage (Zero Glows, Zero Gradients) */}
      <div className="mt-8 rounded-[28px] border border-border bg-card p-5 shadow-[var(--shadow-capsule)] sm:p-8">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={activeTab}
            initial={reducedMotion ? { opacity: 1 } : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reducedMotion ? { opacity: 1 } : { opacity: 0, y: -6 }}
            transition={{ duration: 0.2, ease: PANEL_EASE }}
          >
            {activeTab === "pin" && (
              <PinDropMiniGame reducedMotion={reducedMotion} />
            )}
            {activeTab === "trivia" && (
              <QuickTriviaMiniGame reducedMotion={reducedMotion} />
            )}
            {activeTab === "mix" && (
              <MapTriviaMiniGame reducedMotion={reducedMotion} />
            )}
          </motion.div>
        </AnimatePresence>
      </div>
    </section>
  );
}
