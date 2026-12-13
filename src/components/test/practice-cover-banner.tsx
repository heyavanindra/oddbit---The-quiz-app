"use client";

import type { CSSProperties } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Clock, Moon, Sun, Volume2, VolumeX, X } from "lucide-react";
import { TestTransitionLink } from "./test-transition-link";

interface PracticeCoverBannerProps {
  /** Small kicker above the title (e.g. "Question 1 of 12 · Biosphere Reserves") */
  kicker: string;
  /** Test set title (e.g. "Biosphere Reserve") — never an answer hint */
  title: string;
  /** Slug linking /test card <-> /test/[slug] banner & title via View Transitions */
  transitionSlug?: string;
  /** 0..1 progress along the route so the tangerine stop marker advances */
  progress: number;
  /** Formatted countdown clock string ("13:59") */
  formattedTime: string;
  /** Turns timer badge urgent when <= 60s remaining */
  isLowTime: boolean;
  /** Opens submit confirmation */
  onSubmitClick: () => void;
  submitting: boolean;
  theme: "light" | "dark";
  soundOn: boolean;
  /** Tighter height for wide desktop split map layout */
  compact?: boolean;
  onToggleTheme: () => void;
  onToggleSound: () => void;
}

/**
 * Evaluate a point on Oddbit's signature sketchbook route cubic Bezier
 * `M -12 108 C 72 86, 134 114, 210 74 C 280 38, 342 54, 412 68`
 * placed cleanly in the upper-middle band so it never collides with
 * the bottom-left kicker or title at any mobile or desktop ratio.
 */
function routePointAt(t: number): { x: number; y: number } {
  const clamped = Math.max(0.18, Math.min(0.84, t));
  if (clamped <= 0.5) {
    const u = clamped * 2;
    const inv = 1 - u;
    const x =
      inv ** 3 * -12 +
      3 * inv ** 2 * u * 72 +
      3 * inv * u ** 2 * 134 +
      u ** 3 * 210;
    const y =
      inv ** 3 * 108 +
      3 * inv ** 2 * u * 86 +
      3 * inv * u ** 2 * 114 +
      u ** 3 * 74;
    return { x, y };
  }
  const u = (clamped - 0.5) * 2;
  const inv = 1 - u;
  const x =
    inv ** 3 * 210 +
    3 * inv ** 2 * u * 280 +
    3 * inv * u ** 2 * 342 +
    u ** 3 * 412;
  const y =
    inv ** 3 * 74 +
    3 * inv ** 2 * u * 38 +
    3 * inv * u ** 2 * 54 +
    u ** 3 * 68;
  return { x, y };
}

/**
 * Shared Oddbit Periwinkle / Deep-Indigo sketchbook route SVG + stop dot.
 * Uses Tailwind dark: tokens so Frame 0 matches Day/Night with zero hydration flash.
 */
export function PracticeBannerRoute({
  progress,
}: {
  progress: number;
}) {
  const routeT = 0.34 + Math.max(0, Math.min(1, progress)) * 0.44;
  const stopDot = routePointAt(routeT);
  const dotXFraction = (stopDot.x / 400) * 100;
  const dotLeftPct = `${dotXFraction}%`;
  const dotTopPct = `${(stopDot.y / 212) * 100}%`;
  const solidClipRightPct = `${Math.max(0, 100 - dotXFraction)}%`;

  return (
    <>
      <svg
        viewBox="0 0 400 212"
        preserveAspectRatio="none"
        className="pointer-events-none absolute inset-0 size-full"
        aria-hidden
      >
        <path
          d="M -12 108 C 72 86, 134 114, 210 74 C 280 38, 342 54, 412 68"
          fill="none"
          strokeWidth="2.8"
          strokeDasharray="6 7"
          strokeLinecap="round"
          vectorEffect="non-scaling-stroke"
          className="stroke-[#5347E6] opacity-[0.42] dark:stroke-[#8C8EFF] dark:opacity-[0.38]"
        />
      </svg>

      {/* Solid completed trail clipped cleanly to the exact stop dot X */}
      <motion.div
        aria-hidden
        initial={false}
        animate={{ clipPath: `inset(0 ${solidClipRightPct} 0 0)` }}
        transition={{ type: "spring", stiffness: 280, damping: 26 }}
        className="pointer-events-none absolute inset-0"
      >
        <svg
          viewBox="0 0 400 212"
          preserveAspectRatio="none"
          className="size-full"
        >
          <path
            d="M -12 108 C 72 86, 134 114, 210 74 C 280 38, 342 54, 412 68"
            fill="none"
            strokeWidth="3"
            strokeLinecap="round"
            vectorEffect="non-scaling-stroke"
            className="stroke-[#5347E6] dark:stroke-[#BEB5FF]"
          />
        </svg>
      </motion.div>

      {/* Crisp circular Warm Tangerine stop marker */}
      <motion.span
        aria-hidden
        initial={false}
        animate={{ left: dotLeftPct, top: dotTopPct }}
        transition={{ type: "spring", stiffness: 280, damping: 26 }}
        className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2"
      >
        <span className="flex size-8 items-center justify-center rounded-full bg-[#5347E6]/16 dark:bg-[#BEB5FF]/22">
          <span className="size-3.5 rounded-full border-[2.2px] border-[#141210] bg-spark dark:border-[#F7F6F2]" />
        </span>
      </motion.span>
    </>
  );
}

export function PracticeCoverBanner({
  kicker,
  title,
  transitionSlug,
  progress,
  formattedTime,
  isLowTime,
  onSubmitClick,
  submitting,
  theme,
  soundOn,
  compact = false,
  onToggleTheme,
  onToggleSound,
}: PracticeCoverBannerProps) {
  const isDark = theme === "dark";

  const iconButtonClass =
    "bg-[#141210]/10 text-[#141210] hover:bg-[#141210]/16 dark:bg-white/12 dark:text-[#F7F6F2] dark:hover:bg-white/20 backdrop-blur-md";

  const pillBadgeClass =
    "bg-white/65 text-[#141210] dark:bg-white/12 dark:text-[#F7F6F2] backdrop-blur-md";

  return (
    <div
      style={
        transitionSlug
          ? ({ viewTransitionName: `test-banner-${transitionSlug}` } as CSSProperties)
          : undefined
      }
      className={`practice-banner-surface vt-test-banner relative w-full overflow-hidden rounded-t-none rounded-b-[28px] select-none md:rounded-t-[29px] md:rounded-b-[24px] ${
        compact
          ? "h-[176px] sm:h-[188px] lg:h-[156px]"
          : "h-[176px] sm:h-[188px]"
      }`}
    >
      <PracticeBannerRoute progress={progress} />

      {/* Top Floating Controls Row */}
      <div className="relative z-10 flex items-center justify-between gap-2 px-4 pt-[max(1rem,env(safe-area-inset-top))] md:px-5 md:pt-4">
        {/* Left floating pills: countdown timer + quick Submit */}
        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          <div
            role="timer"
            aria-live="off"
            className={`inline-flex h-8 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-3 text-[12.5px] font-bold tabular-nums transition-colors ${
              isLowTime
                ? "bg-incorrect text-white"
                : pillBadgeClass
            }`}
          >
            <Clock
              className={`size-3.5 shrink-0 ${
                isLowTime ? "text-white" : "text-ink-accent"
              }`}
              strokeWidth={2.3}
            />
            {formattedTime}
          </div>

          <button
            type="button"
            disabled={submitting}
            onClick={onSubmitClick}
            className="inline-flex h-8 shrink-0 cursor-pointer items-center whitespace-nowrap rounded-full bg-[#141210] px-3 text-[12px] font-bold text-[#F7F6F2] transition-all hover:opacity-90 active:scale-95 disabled:opacity-50 dark:bg-[#F7F6F2] dark:text-[#141210]"
          >
            Submit
          </button>
        </div>

        {/* Right circular utility + Close (×) controls */}
        <div className="flex shrink-0 items-center gap-1.5">
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={isDark ? "Light mode" : "Dark mode"}
            className={`inline-flex size-8 cursor-pointer items-center justify-center rounded-full transition-all active:scale-90 sm:size-9 ${iconButtonClass}`}
          >
            {isDark ? (
              <Sun className="size-[15px]" strokeWidth={2.1} />
            ) : (
              <Moon className="size-[15px]" strokeWidth={2.1} />
            )}
          </button>

          <button
            type="button"
            onClick={onToggleSound}
            aria-label={soundOn ? "Mute" : "Unmute"}
            className={`inline-flex size-8 cursor-pointer items-center justify-center rounded-full transition-all active:scale-90 sm:size-9 ${iconButtonClass}`}
          >
            {soundOn ? (
              <Volume2 className="size-[15px]" strokeWidth={2.1} />
            ) : (
              <VolumeX className="size-[15px] opacity-65" strokeWidth={2.1} />
            )}
          </button>

          <TestTransitionLink
            href="/test"
            waitForReady="test-list"
            transitionDirection="close"
            prefetch={true}
            aria-label="Tests"
            className={`inline-flex size-8 items-center justify-center rounded-full transition-all active:scale-90 sm:size-9 ${iconButtonClass}`}
          >
            <X className="size-[16px]" strokeWidth={2.4} />
          </TestTransitionLink>
        </div>
      </div>

      {/* Bottom-Left Kicker & Title (<h1> renders directly at opacity: 1 so View Transition snapshots crisp text on frame 0) */}
      <div className="absolute right-5 bottom-4 left-5 z-10 md:right-6 md:bottom-4 md:left-6">
        <AnimatePresence mode="wait" initial={false}>
          <motion.p
            key={kicker}
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
            className="text-[13px] font-semibold tracking-[-0.01em] text-[#3E33BF] dark:text-[#BEB5FF]"
          >
            {kicker}
          </motion.p>
        </AnimatePresence>
        <h1
          style={
            transitionSlug
              ? ({
                  viewTransitionName: `test-title-${transitionSlug}`,
                } as CSSProperties)
              : undefined
          }
          className="vt-test-title mt-0.5 inline-block max-w-full truncate text-[25px] leading-[1.12] font-bold tracking-[-0.025em] text-[#141210] sm:text-[29px] dark:text-[#F7F6F2]"
        >
          {title}
        </h1>
      </div>
    </div>
  );
}
