"use client";

import { useEffect, useRef, useState } from "react";
import { Link, useTransitionRouter } from "next-view-transitions";
import { AnimatePresence, motion } from "motion/react";
import { playChimeCorrect, playTapPop } from "@/lib/sound";
import {
  DieCutSticker,
  HighlighterStroke,
  InkArrow,
  type StickerKind,
} from "./stickers";
import { StickerDock } from "./sticker-dock";

interface SlotOption {
  label: string;
  sticker: StickerKind;
  verb?: string;
  prep?: string;
}

const SLOT_1: SlotOption[] = [
  { label: "map quiz", sticker: "map" },
  { label: "trivia deck", sticker: "deck" },
  { label: "pin drop", sticker: "pin" },
  { label: "geo trail", sticker: "compass" },
];

const SLOT_2: SlotOption[] = [
  { label: "phones", sticker: "phone" },
  { label: "quick breaks", sticker: "clock" },
  { label: "sharp minds", sticker: "rules" },
  { label: "fast rounds", sticker: "bolt" },
];

const SLOT_3: SlotOption[] = [
  { label: "one link", sticker: "link", verb: "opened", prep: "with" },
  { label: "seconds", sticker: "bolt", verb: "played", prep: "in" },
  { label: "a map", sticker: "pin", verb: "explored", prep: "as" },
  { label: "friends", sticker: "tag", verb: "shared", prep: "with" },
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
  variant,
  swapKey,
  onSwap,
  ariaCategory,
}: {
  option: SlotOption;
  variant: 0 | 1 | 2;
  swapKey: number;
  onSwap: () => void;
  ariaCategory: string;
}) {
  return (
    <motion.button
      layout
      transition={LAYOUT_SPRING}
      type="button"
      onClick={onSwap}
      aria-label={`Swap ${ariaCategory}: currently ${option.label}. Tap to cycle.`}
      className="group relative isolate mx-[0.08em] inline-flex cursor-pointer items-center align-baseline font-bold text-highlighter-foreground select-none transition-transform duration-100 active:scale-[0.98] focus-visible:rounded-xl focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring"
    >
      <HighlighterStroke variant={variant} />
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
  const router = useTransitionRouter();
  const [idx1, setIdx1] = useState(0);
  const [idx2, setIdx2] = useState(0);
  const [idx3, setIdx3] = useState(0);
  const [swaps, setSwaps] = useState({ s1: 0, s2: 0, s3: 0 });
  const [userTapped, setUserTapped] = useState(false);

  const [codeInput, setCodeInput] = useState("");
  const interactedRef = useRef(false);

  // Silent auto-demo swaps shortly after entrance to teach interactivity
  useEffect(() => {
    if (typeof window === "undefined") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const t1 = window.setTimeout(() => {
      if (interactedRef.current) return;
      setIdx1(1);
      setSwaps((s) => ({ ...s, s1: s.s1 + 1 }));
    }, 2250);

    const t2 = window.setTimeout(() => {
      if (interactedRef.current) return;
      setIdx1(0);
      setSwaps((s) => ({ ...s, s1: s.s1 + 1 }));
    }, 3100);

    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, []);

  const cycle1 = () => {
    interactedRef.current = true;
    playTapPop();
    setUserTapped(true);
    setIdx1((i) => (i + 1) % SLOT_1.length);
    setSwaps((s) => ({ ...s, s1: s.s1 + 1 }));
  };

  const cycle2 = () => {
    interactedRef.current = true;
    playTapPop();
    setUserTapped(true);
    setIdx2((i) => (i + 1) % SLOT_2.length);
    setSwaps((s) => ({ ...s, s2: s.s2 + 1 }));
  };

  const cycle3 = () => {
    interactedRef.current = true;
    playTapPop();
    setUserTapped(true);
    setIdx3((i) => (i + 1) % SLOT_3.length);
    setSwaps((s) => ({ ...s, s3: s.s3 + 1 }));
  };

  const handleActionSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    playChimeCorrect();
    const trimmed = codeInput.trim();
    if (!trimmed) {
      router.push("/quiz");
      return;
    }

    // Accept either a raw quiz code ("india-atlas") or a shared URL (".../quiz/india-atlas")
    const quizMatch = trimmed.match(/\/quiz\/([^/?#]+)/i);
    const quizId = quizMatch ? quizMatch[1] : trimmed;
    router.push(`/quiz/${encodeURIComponent(quizId)}`);
  };

  const cur1 = SLOT_1[idx1];
  const cur2 = SLOT_2[idx2];
  const cur3 = SLOT_3[idx3];

  return (
    <section className="mx-auto flex w-full max-w-[920px] flex-col items-center px-4 pt-4 pb-12 text-center sm:px-8 sm:pt-8 sm:pb-16">
      {/* macOS-dock magnified 5-slot sticker icon arc */}
      <StickerDock />

      {/* Interactive 3-Line Highlighter Headline */}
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
              option={cur1}
              variant={0}
              swapKey={swaps.s1}
              onSwap={cycle1}
              ariaCategory="quiz format"
            />
            <motion.span layout transition={LAYOUT_SPRING}>
              .
            </motion.span>
          </span>
        </span>

        <span className="mt-1 flex flex-wrap items-baseline justify-center gap-x-[0.22em] text-display-muted sm:mt-1.5">
          <motion.span layout transition={LAYOUT_SPRING}>
            Crafted for
          </motion.span>
          <span className="inline-flex items-baseline whitespace-nowrap">
            <HighlighterPill
              option={cur2}
              variant={1}
              swapKey={swaps.s2}
              onSwap={cycle2}
              ariaCategory="play style"
            />
            <motion.span layout transition={LAYOUT_SPRING}>
              ,
            </motion.span>
          </span>
        </span>

        <span className="mt-1 flex flex-wrap items-baseline justify-center gap-x-[0.22em] text-display-muted sm:mt-1.5">
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.span
              key={`verb-${cur3.verb}`}
              layout
              {...WORD_BLUR_SWAP}
              className="inline-block"
            >
              {cur3.verb}
            </motion.span>
          </AnimatePresence>
          <motion.span layout transition={LAYOUT_SPRING}>
            on
          </motion.span>
          <motion.span
            layout
            transition={LAYOUT_SPRING}
            className="font-extrabold tracking-[-0.03em] text-foreground"
          >
            oddbit
          </motion.span>
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.span
              key={`prep-${cur3.prep}`}
              layout
              {...WORD_BLUR_SWAP}
              className="inline-block"
            >
              {cur3.prep}
            </motion.span>
          </AnimatePresence>
          <span className="inline-flex items-baseline whitespace-nowrap">
            <HighlighterPill
              option={cur3}
              variant={2}
              swapKey={swaps.s3}
              onSwap={cycle3}
              ariaCategory="experience"
            />
            <motion.span layout transition={LAYOUT_SPRING}>
              .
            </motion.span>
          </span>
        </span>
      </motion.h1>

      {/* Offset micro-hint with hand-drawn indigo arrow */}
      <div className="mt-3 flex w-full max-w-[520px] items-center justify-center sm:mt-4 sm:justify-end sm:pr-6">
        <div className="inline-flex items-center gap-1.5 text-[12.5px] font-medium text-muted-foreground sm:text-[13px]">
          <AnimatePresence mode="wait" initial={false}>
            <motion.span
              key={userTapped ? "keep-going" : "tap-hint"}
              {...WORD_BLUR_SWAP}
            >
              {userTapped
                ? "Every combination still reads. Keep going."
                : "Tap a highlighted word to swap it."}
            </motion.span>
          </AnimatePresence>
          <InkArrow
            direction="up-right"
            className="h-[18px] w-[22px] -translate-y-0.5"
          />
        </div>
      </div>

      {/* Editorial Subcopy */}
      <motion.p
        {...HERO_FADE}
        transition={{ ...HERO_FADE.transition, delay: 0.08 }}
        className="mt-6 max-w-[520px] text-[15px] leading-[1.6] text-muted-foreground sm:mt-7 sm:text-[16.5px]"
      >
        Jump straight into a playful{" "}
        <Link
          href="/quiz"
          className="border-b-[1.5px] border-dashed border-border-dashed pb-[1px] font-semibold text-foreground transition-colors hover:border-foreground"
        >
          quiz
        </Link>{" "}
        or{" "}
        <span className="inline-flex items-center gap-1 align-baseline font-semibold text-foreground">
          <DieCutSticker kind="map" className="size-[19px] -translate-y-[1px]" />
          interactive map
        </span>
        , then share your score anywhere. Fast, quiet, and crafted specifically
        for phone screens.
      </motion.p>

      {/* Unified Capsule Action Bar */}
      <motion.form
        {...HERO_FADE}
        transition={{ ...HERO_FADE.transition, delay: 0.14 }}
        onSubmit={handleActionSubmit}
        className="mt-7 w-full max-w-[420px] sm:mt-8"
      >
        <div
          style={{ boxShadow: "var(--shadow-capsule)" }}
          className="flex h-[54px] w-full items-center gap-2 rounded-full border border-border bg-card p-[5px] pl-4 transition-all focus-within:border-foreground/35 focus-within:ring-4 focus-within:ring-ink-accent/15 sm:pl-5"
        >
          <input
            type="text"
            value={codeInput}
            onChange={(e) => setCodeInput(e.target.value)}
            placeholder="Enter quiz code or link..."
            aria-label="Quiz code or link"
            className="min-w-0 flex-1 bg-transparent text-[16px] text-foreground placeholder:text-placeholder outline-none sm:text-[15px]"
          />
          <button
            type="submit"
            className="inline-flex h-[42px] shrink-0 cursor-pointer items-center justify-center rounded-full bg-primary px-5 text-[14px] font-semibold whitespace-nowrap text-primary-foreground transition-all duration-150 hover:opacity-90 active:scale-[0.97]"
          >
            {codeInput.trim() ? "Open quiz" : "Browse quizzes"}
          </button>
        </div>

        {/* Incentive / micro-caption */}
        <p className="mt-3.5 flex items-center justify-center gap-1.5 text-[12.5px] text-muted-foreground">
          <DieCutSticker kind="tag" className="size-[16px] shrink-0" />
          <span>
            Zero sign-up · instant play · built for{" "}
            <span className="font-medium text-foreground">390px thumbs</span>
          </span>
        </p>
      </motion.form>
    </section>
  );
}
