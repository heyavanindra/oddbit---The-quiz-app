"use client";

import { useEffect, useState } from "react";
import { Link } from "next-view-transitions";
import { AnimatePresence, motion } from "motion/react";
import { Flame, MapPin, Moon, Sun, Volume2, VolumeX, X } from "lucide-react";

interface QuizCoverBannerProps {
  /** Small indigo kicker above the title (e.g. "Stop 2 of 6 · Map Quiz") */
  kicker: string;
  /** Large bold banner title (e.g. "Istanbul" or quiz title) */
  title: string;
  /** Optional photo URL; falls back cleanly to Oddbit's periwinkle route banner */
  coverImage?: string;
  /** 0..1 progress along the quiz route so the tangerine stop marker advances */
  progress: number;
  theme: "light" | "dark";
  soundOn: boolean;
  streak: number;
  /** Optional tolerance badge for pin-drop questions */
  radiusKm?: number;
  /** Slightly tighter height for wide desktop split map layout */
  compact?: boolean;
  onToggleTheme: () => void;
  onToggleSound: () => void;
}

/**
 * Evaluate a point on Oddbit's signature sketchbook route cubic Bezier
 * `M -12 108 C 72 86, 134 114, 210 74 C 280 38, 342 54, 412 68`
 * placed cleanly in the upper-middle band so it never collides with
 * the bottom-left stop kicker or title at any mobile or desktop ratio.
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

export function QuizCoverBanner({
  kicker,
  title,
  coverImage,
  progress,
  theme,
  soundOn,
  streak,
  radiusKm,
  compact = false,
  onToggleTheme,
  onToggleSound,
}: QuizCoverBannerProps) {
  const [imageFailed, setImageFailed] = useState(false);

  useEffect(() => {
    setImageFailed(false);
  }, [coverImage]);

  const showPhoto = Boolean(coverImage && !imageFailed);
  const isDark = theme === "dark";

  // Position along route from ~0.34 (Q1) to ~0.78 (last Q)
  const routeT = 0.34 + Math.max(0, Math.min(1, progress)) * 0.44;
  const stopDot = routePointAt(routeT);
  const dotXFraction = (stopDot.x / 400) * 100;
  const dotLeftPct = `${dotXFraction}%`;
  const dotTopPct = `${(stopDot.y / 212) * 100}%`;
  const solidClipRightPct = `${Math.max(0, 100 - dotXFraction)}%`;

  const iconButtonClass = showPhoto
    ? "bg-black/35 text-white hover:bg-black/50 backdrop-blur-md"
    : isDark
      ? "bg-white/12 text-[#F7F6F2] hover:bg-white/20 backdrop-blur-md"
      : "bg-[#141210]/10 text-[#141210] hover:bg-[#141210]/16 backdrop-blur-md";

  const pillBadgeClass = showPhoto
    ? "bg-black/40 text-white backdrop-blur-md"
    : isDark
      ? "bg-white/12 text-[#F7F6F2] backdrop-blur-md"
      : "bg-white/65 text-[#141210] backdrop-blur-md";

  return (
    <div
      className={`relative w-full overflow-hidden rounded-b-[28px] select-none md:rounded-b-[24px] ${
        compact
          ? "h-[178px] sm:h-[188px] lg:h-[156px]"
          : "h-[192px] sm:h-[204px]"
      }`}
      style={
        showPhoto
          ? undefined
          : {
              background: isDark
                ? "radial-gradient(80% 80% at 88% 15%, rgba(140, 142, 255, 0.24) 0%, transparent 64%), linear-gradient(155deg, #262146 0%, #1d1a34 60%, #171625 100%)"
                : "radial-gradient(80% 80% at 88% 15%, #ded8ff 0%, transparent 62%), linear-gradient(155deg, #c5bdff 0%, #d9d3ff 58%, #e7e6ff 100%)",
            }
      }
    >
      {/* Optional Cover Photo Layer */}
      {showPhoto && coverImage && (
        <>
          <img
            src={coverImage}
            alt=""
            onError={() => setImageFailed(true)}
            className="absolute inset-0 size-full object-cover"
          />
          <div
            aria-hidden
            className="absolute inset-0 bg-gradient-to-t from-[#101014]/82 via-[#101014]/25 to-[#101014]/25"
          />
        </>
      )}

      {/* Default Oddbit Periwinkle Sketchbook Route Graphic */}
      {!showPhoto && (
        <>
          <svg
            viewBox="0 0 400 212"
            preserveAspectRatio="none"
            className="pointer-events-none absolute inset-0 size-full"
            aria-hidden
          >
            {/* Full dashed trail */}
            <path
              d="M -12 108 C 72 86, 134 114, 210 74 C 280 38, 342 54, 412 68"
              fill="none"
              stroke={isDark ? "#8C8EFF" : "#5347E6"}
              strokeWidth="2.8"
              strokeDasharray="6 7"
              strokeLinecap="round"
              vectorEffect="non-scaling-stroke"
              opacity={isDark ? 0.38 : 0.42}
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
                stroke={isDark ? "#BEB5FF" : "#5347E6"}
                strokeWidth="3"
                strokeLinecap="round"
                vectorEffect="non-scaling-stroke"
              />
            </svg>
          </motion.div>

          {/* Crisp circular Warm Tangerine stop marker (never distorts across aspect ratios) */}
          <motion.span
            aria-hidden
            initial={false}
            animate={{ left: dotLeftPct, top: dotTopPct }}
            transition={{ type: "spring", stiffness: 280, damping: 26 }}
            className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2"
          >
            <span
              className="flex size-8 items-center justify-center rounded-full"
              style={{
                backgroundColor: isDark
                  ? "rgba(190, 181, 255, 0.22)"
                  : "rgba(83, 71, 230, 0.16)",
              }}
            >
              <span
                className="size-3.5 rounded-full bg-spark"
                style={{
                  border: `2.2px solid ${isDark ? "#F7F6F2" : "#141210"}`,
                }}
              />
            </span>
          </motion.span>
        </>
      )}

      {/* Top Floating Controls Row */}
      <div className="relative z-10 flex items-center justify-between gap-2 px-4 pt-[max(1rem,env(safe-area-inset-top))] md:px-5 md:pt-4">
        {/* Left status pills (streak + pin tolerance) */}
        <div className="flex items-center gap-2">
          <AnimatePresence>
            {streak >= 2 && (
              <motion.span
                initial={{ opacity: 0, scale: 0.7 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.7 }}
                transition={{ type: "spring", stiffness: 460, damping: 24 }}
                className={`inline-flex h-8 items-center gap-1 rounded-full px-2.5 text-[12.5px] font-bold tabular-nums ${pillBadgeClass}`}
              >
                <Flame className="size-3.5 text-spark" strokeWidth={2.5} />
                {streak}
              </motion.span>
            )}
          </AnimatePresence>

          {typeof radiusKm === "number" && (
            <span
              className={`inline-flex h-8 items-center gap-1 rounded-full px-3 text-[12px] font-semibold tabular-nums ${pillBadgeClass}`}
            >
              <MapPin className="size-3.5 text-ink-accent" strokeWidth={2.3} />
              Within {radiusKm} km
            </span>
          )}
        </div>

        {/* Right utility + Close (×) controls */}
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={
              isDark ? "Switch to light mode" : "Switch to dark mode"
            }
            className={`inline-flex size-9 cursor-pointer items-center justify-center rounded-full transition-all active:scale-90 ${iconButtonClass}`}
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
            aria-label={soundOn ? "Mute sounds" : "Enable sounds"}
            className={`inline-flex size-9 cursor-pointer items-center justify-center rounded-full transition-all active:scale-90 ${iconButtonClass}`}
          >
            {soundOn ? (
              <Volume2 className="size-[15px]" strokeWidth={2.1} />
            ) : (
              <VolumeX className="size-[15px] opacity-65" strokeWidth={2.1} />
            )}
          </button>

          <Link
            href="/quiz"
            aria-label="Back to all quizzes"
            className={`inline-flex size-9 items-center justify-center rounded-full transition-all active:scale-90 ${iconButtonClass}`}
          >
            <X className="size-[16px]" strokeWidth={2.4} />
          </Link>
        </div>
      </div>

      {/* Bottom-Left Kicker & Title */}
      <div className="absolute right-5 bottom-4 left-5 z-10 md:right-6 md:bottom-4 md:left-6">
        <motion.div
          key={`${kicker}-${title}`}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
        >
          <p
            className={`text-[13px] font-semibold tracking-[-0.01em] ${
              showPhoto
                ? "text-[#DED8FF]"
                : isDark
                  ? "text-[#BEB5FF]"
                  : "text-[#3E33BF]"
            }`}
          >
            {kicker}
          </p>
          <h1
            className={`mt-0.5 truncate text-[25px] leading-[1.12] font-bold tracking-[-0.025em] sm:text-[29px] ${
              showPhoto
                ? "text-white"
                : isDark
                  ? "text-[#F7F6F2]"
                  : "text-[#141210]"
            }`}
          >
            {title}
          </h1>
        </motion.div>
      </div>
    </div>
  );
}
