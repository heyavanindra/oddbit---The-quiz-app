"use client";

import { useState } from "react";
import { Link } from "next-view-transitions";
import { motion, useReducedMotion } from "motion/react";
import { ArrowRight, Check } from "lucide-react";
import { playTapPop, playTickSoft } from "@/lib/sound";
import { DieCutSticker } from "./stickers";

interface MoodItem {
  id: string;
  text: string;
  quizSlug: "india-landmarks" | "quick-odd-bits" | "india-atlas";
}

const MOODS: MoodItem[] = [
  {
    id: "pins",
    text: "Dropping pins on real places across India.",
    quizSlug: "india-landmarks",
  },
  {
    id: "quick",
    text: "A fast 1-minute trivia round between breaks.",
    quizSlug: "quick-odd-bits",
  },
  {
    id: "mix",
    text: "A mix of map questions, parks, and lakes.",
    quizSlug: "india-atlas",
  },
  {
    id: "score",
    text: "Chasing a clean score to send to a friend.",
    quizSlug: "india-atlas",
  },
];

const QUIZ_META = {
  "india-landmarks": {
    title: "Play India Pin-Drop",
    meta: "10 map pins · About 3 min",
    href: "/quiz/india-landmarks",
  },
  "quick-odd-bits": {
    title: "Play Quick Odd Bits",
    meta: "5 trivia questions · About 1 min",
    href: "/quiz/quick-odd-bits",
  },
  "india-atlas": {
    title: "Play India Atlas Mix",
    meta: "6 maps & trivia · About 2 min",
    href: "/quiz/india-atlas",
  },
} as const;

export function QuizMoodPicker() {
  const [selected, setSelected] = useState<string[]>([]);
  const reducedMotion = Boolean(useReducedMotion());

  const toggle = (id: string) => {
    playTickSoft();
    setSelected((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  // Pick the best matching quiz based on highlighted lines
  const pickRecommended = () => {
    if (selected.length === 0) return null;
    if (selected.includes("pins") && !selected.includes("quick") && !selected.includes("mix")) {
      return QUIZ_META["india-landmarks"];
    }
    if (selected.includes("quick") && !selected.includes("pins") && !selected.includes("mix")) {
      return QUIZ_META["quick-odd-bits"];
    }
    return QUIZ_META["india-atlas"];
  };

  const recommended = pickRecommended();

  return (
    <section className="mx-auto w-full max-w-[680px] px-4 py-16 sm:px-8 sm:py-24">
      <div className="text-left">
        <h2 className="text-[28px] leading-[1.18] font-bold tracking-[-0.03em] text-foreground sm:text-[38px]">
          Pick what you&apos;re{" "}
          <span className="inline-flex items-baseline align-middle">
            <DieCutSticker kind="bolt" className="mr-0.5 size-[0.84em] translate-y-[0.06em]" />
          </span>
          in the mood for.
        </h2>
        <p className="mt-2.5 text-[15px] text-muted-foreground sm:text-[16px]">
          Highlight what sounds fun right now — we&apos;ll point you to the best
          round.
        </p>

        {/* Clickable Editorial Highlighter Checklist */}
        <ul className="mt-8 flex flex-col divide-y divide-border/70 border-y border-border/70">
          {MOODS.map((item) => {
            const active = selected.includes(item.id);
            return (
              <li key={item.id}>
                <button
                  type="button"
                  role="checkbox"
                  aria-checked={active}
                  onClick={() => toggle(item.id)}
                  className="group flex w-full cursor-pointer items-center gap-3.5 py-4 text-left focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring"
                >
                  {/* Tactile checkbox circle */}
                  <span
                    className={`inline-flex size-5 shrink-0 items-center justify-center rounded-full border transition-colors duration-150 ${
                      active
                        ? "border-foreground bg-foreground text-background"
                        : "border-border-dashed bg-card text-transparent group-hover:border-foreground/50"
                    }`}
                  >
                    <Check className="size-3" strokeWidth={3} />
                  </span>

                  {/* Phrase with GPU scaleX periwinkle highlighter swipe */}
                  <span className="relative inline-block px-1.5 py-0.5 text-[16px] leading-[1.45] font-semibold tracking-[-0.015em] sm:text-[18px]">
                    <motion.span
                      aria-hidden
                      initial={false}
                      animate={{
                        scaleX: active ? 1 : 0,
                        opacity: active ? 1 : 0,
                      }}
                      transition={
                        reducedMotion
                          ? { duration: 0.01 }
                          : { duration: 0.24, ease: [0.22, 1, 0.36, 1] }
                      }
                      className="pointer-events-none absolute inset-0 origin-left -rotate-[0.6deg] rounded-[8px] bg-highlighter"
                    />
                    <span
                      className={`relative z-10 transition-colors duration-150 ${
                        active
                          ? "text-highlighter-foreground"
                          : "text-foreground/85 group-hover:text-foreground"
                      }`}
                    >
                      {item.text}
                    </span>
                  </span>
                </button>
              </li>
            );
          })}
        </ul>

        {/* Live Counter + Recommended Quiz CTA */}
        <div className="mt-6 flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
          <div className="text-[13.5px] font-semibold text-muted-foreground tabular-nums">
            {selected.length} of {MOODS.length}{" "}
            <span className="font-normal">
              {selected.length === 0
                ? "· Tap any line to highlight it."
                : `· ${recommended?.meta}`}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-4">
            <Link
              href={recommended ? recommended.href : "/quiz"}
              onClick={() => playTapPop()}
              className="group inline-flex h-[48px] items-center gap-2 rounded-full bg-primary px-6 text-[14.5px] font-bold text-primary-foreground transition-[opacity,transform] duration-150 hover:opacity-90 active:scale-[0.98]"
            >
              <span>
                {recommended ? recommended.title : "Browse all quizzes"}
              </span>
              <ArrowRight
                className="size-4 transition-transform duration-150 group-hover:translate-x-0.5"
                strokeWidth={2.3}
              />
            </Link>

            {recommended && (
              <Link
                href="/quiz"
                onClick={() => playTapPop()}
                className="border-b-[1.5px] border-dashed border-border-dashed pb-0.5 text-[13.5px] font-semibold text-muted-foreground transition-colors duration-150 hover:border-foreground hover:text-foreground"
              >
                or see all quizzes
              </Link>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
