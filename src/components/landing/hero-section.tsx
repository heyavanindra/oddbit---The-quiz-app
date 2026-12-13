"use client";

import { useEffect, useRef, useState, type PointerEvent } from "react";
import { Link } from "next-view-transitions";
import {
  AnimatePresence,
  motion,
  useMotionValue,
  useSpring,
} from "motion/react";
import { ArrowRight } from "lucide-react";
import { playTapPop } from "@/lib/sound";
import {
  DieCutSticker,
  HighlighterStroke,
  InkArrow,
  type StickerKind,
} from "./stickers";
import { FloatingHeroIcons } from "./floating-hero-icons";

interface SlotOption {
  label: string;
  sticker: StickerKind;
}

const QUESTION_FORMATS: SlotOption[] = [
  { label: "maps", sticker: "map" },
  { label: "statements", sticker: "deck" },
  { label: "pairs", sticker: "tag" },
];

const EXAM_MODES: SlotOption[] = [
  { label: "exam", sticker: "clock" },
  { label: "prelims", sticker: "rules" },
  { label: "paper", sticker: "file" },
];

const REVIEW_PAYOFFS: SlotOption[] = [
  { label: "notes", sticker: "file" },
  { label: "sources", sticker: "link" },
  { label: "answers", sticker: "deck" },
];

// Named, readable motion presets
const HERO_FADE = {
  initial: { opacity: 0, y: 10 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.36, ease: [0.22, 1, 0.36, 1] as const },
};

const WORD_BLUR_SWAP = {
  initial: { opacity: 0, filter: "blur(3px)", scale: 0.98 },
  animate: { opacity: 1, filter: "blur(0px)", scale: 1 },
  exit: { opacity: 0, filter: "blur(3px)", scale: 0.98 },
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
  variant,
  onSwap,
}: {
  option: SlotOption;
  swapKey: number;
  variant: 0 | 1 | 2;
  onSwap: () => void;
}) {
  return (
    <motion.button
      layout
      transition={LAYOUT_SPRING}
      type="button"
      onClick={onSwap}
      aria-label={`${option.label}. Tap to swap word`}
      className="group relative isolate mx-[0.04em] inline-flex cursor-pointer items-center px-[0.36em] py-[0.08em] align-baseline leading-[1.06] font-bold text-highlighter-foreground select-none transition-transform duration-100 active:scale-[0.98] focus-visible:rounded-full focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring"
    >
      <HighlighterStroke variant={variant} />
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span
          key={`${option.label}-${swapKey}`}
          {...WORD_BLUR_SWAP}
          className="relative z-10 inline-flex items-center gap-[0.18em]"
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
              <DieCutSticker kind={option.sticker} className="size-[0.9em]" />
            </span>
          </motion.span>

          <span className="whitespace-nowrap">{option.label}</span>
        </motion.span>
      </AnimatePresence>
    </motion.button>
  );
}

const PARALLAX_SPRING = {
  stiffness: 90,
  damping: 24,
  mass: 0.9,
};

export function HeroSection() {
  const [formatIndex, setFormatIndex] = useState(0);
  const [examIndex, setExamIndex] = useState(0);
  const [payoffIndex, setPayoffIndex] = useState(0);

  const [formatSwapKey, setFormatSwapKey] = useState(0);
  const [examSwapKey, setExamSwapKey] = useState(0);
  const [payoffSwapKey, setPayoffSwapKey] = useState(0);

  const interactedRef = useRef(false);

  const rawPointerX = useMotionValue(0);
  const smoothPointerX = useSpring(rawPointerX, PARALLAX_SPRING);

  const handlePointerMove = (e: PointerEvent<HTMLElement>) => {
    if (e.pointerType !== "mouse") return;
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    rawPointerX.set(nx);
  };

  const handlePointerLeave = () => {
    rawPointerX.set(0);
  };

  // Silent auto-demo swaps the first pill shortly after entrance to teach interactivity
  useEffect(() => {
    if (typeof window === "undefined") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const t1 = window.setTimeout(() => {
      if (interactedRef.current) return;
      setFormatIndex(1);
      setFormatSwapKey((key) => key + 1);
    }, 2250);

    const t2 = window.setTimeout(() => {
      if (interactedRef.current) return;
      setFormatIndex(0);
      setFormatSwapKey((key) => key + 1);
    }, 3150);

    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, []);

  const cycleFormat = () => {
    interactedRef.current = true;
    playTapPop();
    setFormatIndex((index) => (index + 1) % QUESTION_FORMATS.length);
    setFormatSwapKey((key) => key + 1);
  };

  const cycleExam = () => {
    interactedRef.current = true;
    playTapPop();
    setExamIndex((index) => (index + 1) % EXAM_MODES.length);
    setExamSwapKey((key) => key + 1);
  };

  const cyclePayoff = () => {
    interactedRef.current = true;
    playTapPop();
    setPayoffIndex((index) => (index + 1) % REVIEW_PAYOFFS.length);
    setPayoffSwapKey((key) => key + 1);
  };

  return (
    <div className="w-full overflow-clip border-t border-border/55">
      <section
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
        className="relative mx-auto flex min-h-[min(calc(100dvh-4rem),760px)] w-full max-w-[1160px] flex-col items-center justify-center px-4 pt-40 pb-16 text-center sm:px-8 sm:pt-48 sm:pb-20"
      >
        {/* Hanging charms on bold ink ropes with Verlet physics */}
        <FloatingHeroIcons pointerX={smoothPointerX} />

        {/* Centered editorial stage */}
        <div className="relative z-10 flex max-w-[780px] flex-col items-center">
          {/* 3-line interactive headline */}
          <motion.h1
            {...HERO_FADE}
            aria-live="polite"
            className="text-[28px] leading-[1.24] font-bold tracking-[-0.032em] sm:text-[40px] sm:leading-[1.18] lg:text-[46px] lg:leading-[1.16]"
          >
            {/* Line 1: primary ink */}
            <span className="flex flex-wrap items-baseline justify-center gap-x-[0.2em] text-foreground">
              <motion.span layout transition={LAYOUT_SPRING}>
                Practice India
              </motion.span>
              <span className="inline-flex items-baseline whitespace-nowrap">
                <HighlighterPill
                  option={QUESTION_FORMATS[formatIndex]}
                  swapKey={formatSwapKey}
                  variant={0}
                  onSwap={cycleFormat}
                />
                <span>.</span>
              </span>
            </span>

            {/* Line 2: muted ink */}
            <span className="mt-1.5 flex flex-wrap items-baseline justify-center gap-x-[0.2em] text-display-muted sm:mt-2">
              <motion.span layout transition={LAYOUT_SPRING}>
                Timed like the real
              </motion.span>
              <span className="inline-flex items-baseline whitespace-nowrap">
                <HighlighterPill
                  option={EXAM_MODES[examIndex]}
                  swapKey={examSwapKey}
                  variant={1}
                  onSwap={cycleExam}
                />
                <span>,</span>
              </span>
            </span>

            {/* Line 3: muted ink with exact marking anchor */}
            <span className="mt-1.5 flex flex-wrap items-baseline justify-center gap-x-[0.2em] text-display-muted sm:mt-2">
              <motion.span layout transition={LAYOUT_SPRING}>
                graded
              </motion.span>
              <motion.span
                layout
                transition={LAYOUT_SPRING}
                className="text-foreground tabular-nums"
              >
                +2 / −2/3
              </motion.span>
              <motion.span layout transition={LAYOUT_SPRING}>
                with
              </motion.span>
              <span className="inline-flex items-baseline whitespace-nowrap">
                <HighlighterPill
                  option={REVIEW_PAYOFFS[payoffIndex]}
                  swapKey={payoffSwapKey}
                  variant={2}
                  onSwap={cyclePayoff}
                />
                <span>.</span>
              </span>
            </span>
          </motion.h1>

          {/* Interactive swap micro-hint with curved ink arrow */}
          <motion.div
            {...HERO_FADE}
            transition={{ ...HERO_FADE.transition, delay: 0.08 }}
            className="mt-3 flex items-center justify-center gap-1.5 sm:pl-44"
          >
            <span className="text-[12.5px] font-medium tracking-[-0.01em] text-muted-foreground sm:text-[13px]">
              Tap a highlighted word to swap it.
            </span>
            <InkArrow
              direction="up-right"
              delay={0.78}
              className="h-[18px] w-[22px] -translate-y-1"
            />
          </motion.div>

          {/* Grounded supporting copy */}
          <motion.p
            {...HERO_FADE}
            transition={{ ...HERO_FADE.transition, delay: 0.14 }}
            className="mt-6 max-w-[540px] text-[15px] leading-[1.65] font-normal tracking-[-0.008em] text-muted-foreground sm:mt-7 sm:text-[16.5px]"
          >
            Timed sets covering{" "}
            <span className="inline-flex items-center gap-1 font-semibold text-foreground">
              <DieCutSticker
                kind="map"
                className="size-[1.1em] translate-y-[0.06em]"
              />
              label-free India maps
            </span>
            , statement questions, and pair matching. Mark tough questions for
            review or refresh your browser without losing your answers and
            clock. Submit to get your exact score and explanations for every
            question.
          </motion.p>

          {/* Primary CTA + zero-friction reassurance */}
          <motion.div
            {...HERO_FADE}
            transition={{ ...HERO_FADE.transition, delay: 0.2 }}
            className="mt-7 flex flex-col items-center gap-3 sm:mt-8"
          >
            <Link
              href="/test"
              onClick={() => playTapPop()}
              className="group inline-flex h-[54px] items-center justify-center gap-2 rounded-full bg-primary px-8 text-[15.5px] font-bold tracking-[-0.01em] text-primary-foreground shadow-[0_6px_18px_rgba(20,18,16,0.16)] transition-[opacity,transform] duration-150 hover:opacity-90 active:scale-[0.98]"
            >
              <span>Start a free test</span>
              <ArrowRight
                className="size-[18px] transition-transform duration-150 group-hover:translate-x-0.5"
                strokeWidth={2.4}
              />
            </Link>

            <p className="text-[12.5px] font-medium text-muted-foreground/85">
              Free sets open in the browser. No account required.
            </p>
          </motion.div>
        </div>
      </section>
    </div>
  );
}
