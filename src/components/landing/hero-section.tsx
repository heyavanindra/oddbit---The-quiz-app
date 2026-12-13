"use client";

import { useEffect, useRef, useState } from "react";
import { Link } from "next-view-transitions";
import { AnimatePresence, motion } from "motion/react";
import { ArrowRight } from "lucide-react";
import { playTapPop } from "@/lib/sound";
import { DieCutSticker, HighlighterStroke, type StickerKind } from "./stickers";
import { StickerDock } from "./sticker-dock";

interface SlotOption {
  label: string;
  sticker: StickerKind;
}

const QUIZ_FORMATS: SlotOption[] = [
  { label: "quiz", sticker: "deck" },
  { label: "map quiz", sticker: "map" },
  { label: "trivia quiz", sticker: "bolt" },
];

// Named, readable motion presets
const HERO_FADE = {
  initial: { opacity: 0, y: 10 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.36, ease: [0.22, 1, 0.36, 1] as const },
};

const WORD_BLUR_SWAP = {
  initial: { opacity: 0, filter: "blur(5px)", scale: 0.98 },
  animate: { opacity: 1, filter: "blur(0px)", scale: 1 },
  exit: { opacity: 0, filter: "blur(5px)", scale: 0.98 },
  transition: { duration: 0.18, ease: [0.22, 1, 0.36, 1] as const },
};

const LAYOUT_SPRING = {
  type: "spring" as const,
  stiffness: 420,
  damping: 32,
};

function HighlighterPill({
  option,
  swapKey,
  onSwap,
}: {
  option: SlotOption;
  swapKey: number;
  onSwap: () => void;
}) {
  return (
    <motion.button
      layout
      transition={LAYOUT_SPRING}
      type="button"
      onClick={onSwap}
      aria-label={`${option.label}. Show another quiz type`}
      className="group relative isolate mx-[0.08em] inline-flex cursor-pointer items-center align-baseline font-bold text-highlighter-foreground select-none transition-transform duration-100 active:scale-[0.98] focus-visible:rounded-xl focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring"
    >
      <HighlighterStroke variant={0} />
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span
          key={`${option.label}-${swapKey}`}
          {...WORD_BLUR_SWAP}
          className="relative z-10 inline-flex items-center gap-[0.16em]"
        >
          {/* Die-cut sticker: hops on swap via motion, perks on desktop hover via Tailwind */}
          <motion.span
            initial={
              swapKey > 0
                ? { opacity: 0, y: 5, scale: 0.78, rotate: -14 }
                : false
            }
            animate={{
              opacity: 1,
              y: swapKey > 0 ? [5, -10, 0] : 0,
              scale: swapKey > 0 ? [0.78, 1.08, 1] : 1,
              rotate: swapKey > 0 ? [-14, -3, -6] : -6,
            }}
            transition={{
              duration: 0.3,
              times: [0, 0.45, 1],
              ease: [0.22, 1, 0.36, 1],
            }}
            className="inline-flex items-center"
          >
            <span className="inline-flex items-center transition-transform duration-150 ease-out [@media(hover:hover)_and_(pointer:fine)]:group-hover:-translate-y-0.5 [@media(hover:hover)_and_(pointer:fine)]:group-hover:scale-110 [@media(hover:hover)_and_(pointer:fine)]:group-hover:-rotate-6">
              <DieCutSticker kind={option.sticker} />
            </span>
          </motion.span>

          <span className="whitespace-nowrap">{option.label}</span>
        </motion.span>
      </AnimatePresence>
    </motion.button>
  );
}

export function HeroSection() {
  const [formatIndex, setFormatIndex] = useState(0);
  const [swapKey, setSwapKey] = useState(0);
  const interactedRef = useRef(false);

  // Silent auto-demo swaps shortly after entrance to teach interactivity
  useEffect(() => {
    if (typeof window === "undefined") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const t1 = window.setTimeout(() => {
      if (interactedRef.current) return;
      setFormatIndex(1);
      setSwapKey((key) => key + 1);
    }, 2250);

    const t2 = window.setTimeout(() => {
      if (interactedRef.current) return;
      setFormatIndex(0);
      setSwapKey((key) => key + 1);
    }, 3100);

    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, []);

  const cycleFormat = () => {
    interactedRef.current = true;
    playTapPop();
    setFormatIndex((index) => (index + 1) % QUIZ_FORMATS.length);
    setSwapKey((key) => key + 1);
  };

  return (
    <section className="mx-auto flex w-full max-w-[920px] flex-col items-center px-4 pt-4 pb-4 text-center sm:px-8 sm:pt-8 sm:pb-16 h-screen">
      {/* macOS-dock magnified 5-slot sticker icon arc */}
      <StickerDock />

      {/* Interactive quiz headline */}
      <motion.h1
        {...HERO_FADE}
        aria-live="polite"
        className="max-w-[920px] text-[27px] leading-[1.24] font-bold tracking-[-0.03em] sm:text-[48px] sm:leading-[1.16] md:text-[54px]"
      >
        <span className="flex flex-wrap items-baseline justify-center gap-x-[0.22em] text-foreground">
          <motion.span layout transition={LAYOUT_SPRING}>
            Play a
          </motion.span>
          <span className="inline-flex items-baseline whitespace-nowrap">
            <HighlighterPill
              option={QUIZ_FORMATS[formatIndex]}
              swapKey={swapKey}
              onSwap={cycleFormat}
            />
            <motion.span layout transition={LAYOUT_SPRING}>
              .
            </motion.span>
          </span>
        </span>

        <span className="mt-1 block text-display-muted sm:mt-1.5">
          Share your score.
        </span>
      </motion.h1>

      {/* Editorial Subcopy */}
      <motion.p
        {...HERO_FADE}
        transition={{ ...HERO_FADE.transition, delay: 0.08 }}
        className="mt-6 max-w-[520px] text-[15px] leading-[1.6] text-muted-foreground sm:mt-7 sm:text-[16.5px]"
      >
        Find landmarks on a map or test what you know with a round of trivia.
      </motion.p>

      {/* Primary CTA Button to Quiz List */}
      <motion.div
        {...HERO_FADE}
        transition={{ ...HERO_FADE.transition, delay: 0.14 }}
        className="mt-7 sm:mt-8"
      >
        <Link
          href="/quiz"
          onClick={() => playTapPop()}
          className="group inline-flex h-[54px] items-center justify-center gap-2 rounded-full bg-primary px-8 text-[15.5px] font-bold tracking-[-0.01em] text-primary-foreground shadow-[0_6px_18px_rgba(20,18,16,0.16)] transition-all duration-150 hover:opacity-90 active:scale-[0.98]"
        >
          <span>Browse quizzes</span>
          <ArrowRight
            className="size-[18px] transition-transform duration-150 group-hover:translate-x-0.5"
            strokeWidth={2.4}
          />
        </Link>
      </motion.div>
    </section>
  );
}
