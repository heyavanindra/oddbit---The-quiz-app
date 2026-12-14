"use client";

import { useEffect, useRef, useState } from "react";
import {
  AnimatePresence,
  motion,
  useReducedMotion,
  useScroll,
  useTransform,
} from "motion/react";
import {
  ArrowLeft,
  Clock,
  Moon,
  MoreHorizontal,
  Sun,
  Volume2,
  VolumeX,
} from "lucide-react";
import { QuizTransitionLink } from "./quiz-transition-link";
import { resolveCoverIllustration } from "@/lib/illustrations";

interface PracticeCoverBannerProps {
  /** Small uppercase kicker above the title (e.g. topic name) */
  kicker: string;
  /** Test set title (e.g. "Biosphere Reserve") — never an answer hint */
  title: string;
  /** Optional cover illustration path or ID */
  coverImage?: string | null;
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
  /** Tighter height when needed */
  compact?: boolean;
  onToggleTheme: () => void;
  onToggleSound: () => void;
}

/**
 * Evaluate a point on Oddbit's signature sketchbook route cubic Bezier
 * `M -12 108 C 72 86, 134 114, 210 74 C 280 38, 342 54, 412 68`
 * placed cleanly in the middle band so it never collides with
 * the top controls or bottom-left kicker/title.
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

export function PracticeBannerRoute({ progress }: { progress: number }) {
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
          strokeWidth="2.4"
          strokeDasharray="6 7"
          strokeLinecap="round"
          vectorEffect="non-scaling-stroke"
          className="stroke-white/40"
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
            strokeWidth="2.8"
            strokeLinecap="round"
            vectorEffect="non-scaling-stroke"
            className="stroke-[#F5DFB0]"
          />
        </svg>
      </motion.div>

      {/* Glowing Warm Tangerine stop marker */}
      <motion.span
        aria-hidden
        initial={false}
        animate={{ left: dotLeftPct, top: dotTopPct }}
        transition={{ type: "spring", stiffness: 280, damping: 26 }}
        className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2"
      >
        <span className="flex size-7 items-center justify-center rounded-full bg-[#F5DFB0]/28">
          <span className="size-3 rounded-full border-2 border-white bg-[#FFD08A] shadow-[0_0_10px_rgba(255,208,138,0.6)]" />
        </span>
      </motion.span>
    </>
  );
}

/**
 * Collapsible mobile illustrated header.
 * Uses native `position: sticky` with negative top offset (`-144px` on `208px` height)
 * so scrolling collapses the artwork smoothly from 208px -> 64px while the top bar
 * (`←`, compact title, timer, overflow menu) remains pinned at the top with zero layout shift.
 */
export function PracticeCoverBanner({
  kicker,
  title,
  coverImage,
  transitionSlug,
  progress,
  formattedTime,
  isLowTime,
  onSubmitClick,
  submitting,
  theme,
  soundOn,
  onToggleTheme,
  onToggleSound,
}: PracticeCoverBannerProps) {
  const isDark = theme === "dark";
  const reducedMotion = Boolean(useReducedMotion());
  const illustration = resolveCoverIllustration(coverImage, transitionSlug);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  const { scrollY } = useScroll();
  const expandedContentOpacity = useTransform(scrollY, [0, 96], [1, 0]);
  const expandedContentY = useTransform(
    scrollY,
    [0, 96],
    [0, reducedMotion ? 0 : -8]
  );
  const illustrationOpacity = useTransform(scrollY, [0, 144], [0.85, 0.3]);
  const compactTitleOpacity = useTransform(scrollY, [72, 136], [0, 1]);
  const compactTitleY = useTransform(
    scrollY,
    [72, 136],
    [reducedMotion ? 0 : 6, 0]
  );

  useEffect(() => {
    if (!menuOpen) return;
    const onPointerDown = (e: MouseEvent | TouchEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMenuOpen(false);
    };
    window.addEventListener("mousedown", onPointerDown);
    window.addEventListener("touchstart", onPointerDown);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("mousedown", onPointerDown);
      window.removeEventListener("touchstart", onPointerDown);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [menuOpen]);

  return (
    <div className="relative h-[208px] w-full select-none">
      {/* Clipped illustrated background & route */}
      <div
        style={{ backgroundColor: illustration.skyColor }}
        className="pointer-events-none absolute inset-0 overflow-hidden rounded-t-none rounded-b-[24px] shadow-[0_6px_20px_-8px_rgba(10,10,20,0.35)] md:rounded-t-[29px] md:rounded-b-[22px]"
      >
        <motion.img
          src={illustration.src}
          alt=""
          loading="eager"
          decoding="async"
          style={{ opacity: illustrationOpacity }}
          className="absolute inset-0 size-full select-none object-cover object-[center_72%]"
        />
        <div
          aria-hidden
          className="absolute inset-0 bg-[linear-gradient(180deg,rgba(12,10,28,0.58)_0%,rgba(12,10,28,0.18)_44%,rgba(12,10,28,0.82)_100%)]"
        />
        <motion.div
          style={{ opacity: expandedContentOpacity }}
          className="absolute inset-0"
        >
          <PracticeBannerRoute progress={progress} />
        </motion.div>
      </div>

      {/* Pinned Top Bar: stays at y=0 while the 208px banner collapses down to 64px */}
      <div className="sticky top-0 z-20 flex h-16 items-center justify-between gap-2 px-4 pt-[env(safe-area-inset-top)] md:px-5">
        <div className="flex min-w-0 flex-1 items-center gap-2.5">
          <QuizTransitionLink
            href="/quizes"
            waitForReady="quiz-list"
            transitionDirection="close"
            prefetch={true}
            aria-label="Quizes"
            className="inline-flex size-9 shrink-0 items-center justify-center rounded-full bg-white/14 text-[#F7F6F2] backdrop-blur-md transition-transform hover:bg-white/22 active:scale-90"
          >
            <ArrowLeft className="size-4" strokeWidth={2.2} />
          </QuizTransitionLink>

          <motion.span
            style={{ opacity: compactTitleOpacity, y: compactTitleY }}
            className="truncate text-[15.5px] font-bold tracking-[-0.02em] text-[#F7F6F2]"
          >
            {title}
          </motion.span>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          <div
            role="timer"
            aria-live="off"
            className={`inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-[13px] font-semibold tabular-nums transition-colors ${
              isLowTime
                ? "bg-incorrect text-white"
                : "bg-black/28 text-[#F7F6F2] backdrop-blur-md"
            }`}
          >
            <Clock
              className={`size-3.5 shrink-0 ${
                isLowTime ? "text-white" : "text-[#FFD08A]"
              }`}
              strokeWidth={2.2}
            />
            {formattedTime}
          </div>

          <div ref={menuRef} className="relative">
            <button
              type="button"
              onClick={() => setMenuOpen((prev) => !prev)}
              aria-label="Menu"
              aria-expanded={menuOpen}
              className="inline-flex size-9 cursor-pointer items-center justify-center rounded-full bg-white/14 text-[#F7F6F2] backdrop-blur-md transition-transform hover:bg-white/22 active:scale-90"
            >
              <MoreHorizontal className="size-4" strokeWidth={2.2} />
            </button>

            <AnimatePresence>
              {menuOpen && (
                <motion.div
                  initial={{ opacity: 0, y: -4, scale: 0.96 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -4, scale: 0.96 }}
                  transition={{ duration: 0.14, ease: [0.22, 1, 0.36, 1] }}
                  className="absolute top-11 right-0 z-30 min-w-[164px] rounded-[16px] border border-border bg-card p-1.5 text-foreground shadow-[var(--shadow-popover)]"
                >
                  <button
                    type="button"
                    onClick={() => {
                      onToggleTheme();
                      setMenuOpen(false);
                    }}
                    className="flex w-full cursor-pointer items-center gap-2.5 rounded-[10px] px-3 py-2 text-left text-[13.5px] font-medium transition-colors hover:bg-secondary"
                  >
                    {isDark ? (
                      <Sun
                        className="size-4 text-muted-foreground"
                        strokeWidth={2}
                      />
                    ) : (
                      <Moon
                        className="size-4 text-muted-foreground"
                        strokeWidth={2}
                      />
                    )}
                    <span>{isDark ? "Light mode" : "Dark mode"}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      onToggleSound();
                      setMenuOpen(false);
                    }}
                    className="flex w-full cursor-pointer items-center gap-2.5 rounded-[10px] px-3 py-2 text-left text-[13.5px] font-medium transition-colors hover:bg-secondary"
                  >
                    {soundOn ? (
                      <Volume2
                        className="size-4 text-muted-foreground"
                        strokeWidth={2}
                      />
                    ) : (
                      <VolumeX
                        className="size-4 text-muted-foreground"
                        strokeWidth={2}
                      />
                    )}
                    <span>{soundOn ? "Mute" : "Unmute"}</span>
                  </button>

                  <hr className="my-1 border-border" />

                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => {
                      setMenuOpen(false);
                      onSubmitClick();
                    }}
                    className="flex w-full cursor-pointer items-center justify-between rounded-[10px] px-3 py-2 text-left text-[13.5px] font-semibold text-foreground transition-colors hover:bg-secondary disabled:opacity-50"
                  >
                    <span>Submit</span>
                  </button>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>

      {/* Expanded Bottom-Left Topic Kicker & Title (fades out as header collapses) */}
      <motion.div
        style={{ opacity: expandedContentOpacity, y: expandedContentY }}
        className="pointer-events-none absolute right-5 bottom-4 left-5 z-10 md:right-6 md:bottom-4 md:left-6"
      >
        <AnimatePresence mode="wait" initial={false}>
          <motion.p
            key={kicker}
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
            className="text-[11px] font-semibold uppercase tracking-[0.14em] text-white/75"
          >
            {kicker}
          </motion.p>
        </AnimatePresence>
        <h1 className="mt-1 inline-block max-w-full truncate text-[25px] leading-[1.12] font-bold tracking-[-0.025em] text-[#F7F6F2] drop-shadow-[0_2px_10px_rgba(12,10,28,0.45)] sm:text-[29px]">
          {title}
        </h1>
      </motion.div>
    </div>
  );
}
