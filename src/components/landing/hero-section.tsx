"use client";

import Link from "next/link";
import { motion } from "motion/react";
import { ArrowRight } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { ButtonWipeContent } from "@/components/ui/button-wipe-content";
import { playTapPop } from "@/lib/sound-effects";
import { DieCutSticker, HighlighterStroke, type StickerKind } from "./stickers";
import { FloatingHeroIcons } from "./floating-hero-icons";

// Named, readable motion presets
const HERO_FADE = {
  initial: { opacity: 0, y: 10 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.36, ease: [0.22, 1, 0.36, 1] as const },
};

function HighlighterPill({
  label,
  sticker,
  variant,
}: {
  label: string;
  sticker: StickerKind;
  variant: 0 | 1 | 2;
}) {
  return (
    <span className="relative isolate mx-[0.04em] inline-flex items-center px-[0.36em] py-[0.08em] align-baseline leading-[1.06] font-bold text-highlighter-foreground select-none">
      <HighlighterStroke variant={variant} />
      <span className="relative z-10 inline-flex items-center gap-[0.18em]">
        <span className="inline-flex -rotate-6 items-center">
          <DieCutSticker kind={sticker} className="size-[0.9em]" />
        </span>
        <span className="whitespace-nowrap">{label}</span>
      </span>
    </span>
  );
}

export function HeroSection() {
  return (
    <div className="w-full overflow-clip">
      <section className="relative mx-auto flex min-h-[min(calc(100dvh-4rem),760px)] w-full max-w-[1160px] flex-col items-center justify-center px-4 pt-28 pb-16 text-center sm:px-8 sm:pt-36 sm:pb-20">
        {/* Weightless floating icons driven by spring-damper physics */}
        <FloatingHeroIcons />

        {/* Centered editorial stage */}
        <div className="relative z-10 flex max-w-[780px] flex-col items-center">
          {/* 3-line editorial headline */}
          <motion.h1
            {...HERO_FADE}
            className="text-[28px] leading-[1.24] font-bold tracking-[-0.032em] sm:text-[40px] sm:leading-[1.18] lg:text-[46px] lg:leading-[1.16]"
          >
            {/* Line 1: primary ink */}
            <span className="flex flex-wrap items-baseline justify-center gap-x-[0.2em] text-foreground">
              <span>Practice India</span>
              <span className="inline-flex items-baseline whitespace-nowrap">
                <HighlighterPill label="maps" sticker="map" variant={0} />
                <span>.</span>
              </span>
            </span>

            {/* Line 2: muted ink */}
            <span className="mt-1.5 flex flex-wrap items-baseline justify-center gap-x-[0.2em] text-display-muted sm:mt-2">
              <span>Timed like the real</span>
              <span className="inline-flex items-baseline whitespace-nowrap">
                <HighlighterPill label="exam" sticker="clock" variant={1} />
                <span>,</span>
              </span>
            </span>

            {/* Line 3: muted ink with exact marking anchor */}
            <span className="mt-1.5 flex flex-wrap items-baseline justify-center gap-x-[0.2em] text-display-muted sm:mt-2">
              <span>graded</span>
              <span className="text-foreground tabular-nums">+2 / −2/3</span>
              <span>with</span>
              <span className="inline-flex items-baseline whitespace-nowrap">
                <HighlighterPill label="notes" sticker="file" variant={2} />
                <span>.</span>
              </span>
            </span>
          </motion.h1>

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
              href="/quizes"
              onClick={() => playTapPop()}
              className={buttonVariants({
                variant: "cta",
                className:
                  "group h-[54px] gap-2 px-8 text-[15.5px] tracking-[-0.01em] shadow-[0_6px_18px_rgba(20,18,16,0.16)]",
              })}
            >
              <ButtonWipeContent>
                <span>Start a free quiz</span>
                <ArrowRight
                  className="size-[18px] transition-transform duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] [@media(hover:hover)_and_(pointer:fine)]:group-hover:translate-x-0.5 motion-reduce:transition-none motion-reduce:transform-none"
                  strokeWidth={2.4}
                />
              </ButtonWipeContent>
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
