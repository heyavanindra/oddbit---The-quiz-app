"use client";

import { useEffect, useState, type CSSProperties } from "react";
import { Link } from "next-view-transitions";
import {
  Clock,
  FileText,
  Moon,
  Play,
  Sun,
  Volume2,
  VolumeX,
} from "lucide-react";
import { Logo } from "@/components/brand/logo";
import { buttonVariants } from "@/components/ui/button";
import { ButtonWipeContent } from "@/components/ui/button-wipe-content";
import {
  getSoundEnabled,
  playTapPop,
  playTickSoft,
  setSoundEnabled,
} from "@/lib/sound";
import type { PublicPracticeSetSummary } from "@/lib/quiz-types";
import { QuizCardCover } from "./quiz-card-cover";
import {
  getActiveTransitionSlug,
  QuizTransitionLink,
} from "./quiz-transition-link";

const THEME_KEY = "oddbit:theme";

export function PracticeSetsList({
  sets,
}: {
  sets: PublicPracticeSetSummary[];
}) {
  const [theme, setTheme] = useState<"light" | "dark">("light");
  const [soundOn, setSoundOn] = useState(true);

  useEffect(() => {
    setSoundOn(getSoundEnabled());
    try {
      const saved = window.localStorage.getItem(THEME_KEY);
      if (saved === "dark" || saved === "light") {
        setTheme(saved);
        document.documentElement.classList.toggle("dark", saved === "dark");
        return;
      }
      if (window.matchMedia("(prefers-color-scheme: dark)").matches) {
        setTheme("dark");
        document.documentElement.classList.add("dark");
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  const toggleTheme = () => {
    const next = theme === "dark" ? "light" : "dark";
    playTickSoft();
    setTheme(next);
    document.documentElement.classList.toggle("dark", next === "dark");
    try {
      window.localStorage.setItem(THEME_KEY, next);
    } catch {
      // ignore storage errors
    }
  };

  const toggleSound = () => {
    const next = !soundOn;
    setSoundOn(next);
    setSoundEnabled(next);
    if (next) playTickSoft();
  };

  return (
    <div
      data-vt-ready="quiz-list"
      className="flex min-h-dvh flex-col bg-background text-foreground"
    >
      <header className="sticky top-0 z-30 border-b border-border bg-card/95 backdrop-blur-md">
        <div className="mx-auto flex h-14 w-full max-w-[1040px] items-center justify-between px-4 sm:px-6">
          <Link
            href="/"
            aria-label="Home"
            className="inline-flex items-center rounded-lg focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring"
          >
            <Logo aria-hidden />
          </Link>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={theme === "dark" ? "Light mode" : "Dark mode"}
              className="inline-flex size-9 cursor-pointer items-center justify-center rounded-full bg-secondary text-foreground transition-transform hover:opacity-85 active:scale-95"
            >
              {theme === "dark" ? (
                <Sun className="size-[15px]" strokeWidth={2} />
              ) : (
                <Moon className="size-[15px]" strokeWidth={2} />
              )}
            </button>

            <button
              type="button"
              onClick={toggleSound}
              aria-label={soundOn ? "Mute" : "Unmute"}
              className="inline-flex size-9 cursor-pointer items-center justify-center rounded-full bg-secondary text-foreground transition-transform hover:opacity-85 active:scale-95"
            >
              {soundOn ? (
                <Volume2 className="size-[15px]" strokeWidth={2} />
              ) : (
                <VolumeX
                  className="size-[15px] text-muted-foreground"
                  strokeWidth={2}
                />
              )}
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-[960px] flex-1 px-4 pt-8 pb-16 sm:px-6 sm:pt-12">
        <h1 className="text-[28px] leading-tight font-bold tracking-[-0.03em] text-foreground sm:text-[34px]">
          Quizes
        </h1>

        {sets.length === 0 ? (
          <div className="mt-6 rounded-[24px] border border-border bg-card p-6 text-[15px] text-muted-foreground">
            No quizes available.
          </div>
        ) : (
          <ul
            className={`mt-6 ${
              sets.length === 1
                ? "w-full max-w-[360px]"
                : sets.length === 2
                  ? "grid max-w-[744px] gap-6 sm:grid-cols-2"
                  : "grid gap-6 sm:grid-cols-2 lg:grid-cols-3"
            }`}
          >
            {sets.map((set) => (
              <li key={set.slug}>
                <QuizTransitionLink
                  href={`/quiz/${set.slug}`}
                  waitForReady={`quiz-player:${set.slug}`}
                  transitionDirection="open"
                  transitionSlug={set.slug}
                  prefetch={true}
                  onClick={() => playTapPop()}
                  style={
                    getActiveTransitionSlug() === set.slug
                      ? ({ viewTransitionName: "vt-quiz-card" } as CSSProperties)
                      : undefined
                  }
                  className="group relative flex min-h-[404px] flex-col justify-between overflow-hidden rounded-[30px] border border-black/[0.08] p-5 text-white select-none shadow-[0_14px_36px_-12px_rgba(20,18,16,0.22),0_2px_6px_rgba(20,18,16,0.08)] ring-1 ring-inset ring-white/20 transition-transform duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] active:scale-[0.985] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring sm:min-h-[420px] dark:border-white/[0.10] dark:shadow-[0_18px_42px_-12px_rgba(0,0,0,0.62)] dark:ring-white/10 motion-reduce:transition-none motion-reduce:transform-none"
                >
                  {/* Full-bleed cover artwork */}
                  <div className="absolute inset-0 overflow-hidden rounded-[30px]">
                    <QuizCardCover
                      slug={set.slug}
                      coverImage={set.cover_image}
                    />
                  </div>

                  {/* Upper sky zone: metadata pills + title & factual scoring */}
                  <div className="relative z-10 flex flex-col">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex h-8 items-center gap-1.5 rounded-full border border-white/18 bg-white/14 px-3 text-[12px] font-semibold text-white tabular-nums backdrop-blur-md">
                        <Clock
                          className="size-3.5 shrink-0 text-[#FFD08A]"
                          strokeWidth={2.3}
                        />
                        {set.time_limit_minutes} min
                      </span>

                      <span className="inline-flex h-8 items-center gap-1.5 rounded-full border border-white/18 bg-white/14 px-3 text-[12px] font-semibold text-white tabular-nums backdrop-blur-md">
                        <FileText
                          className="size-3.5 shrink-0 text-white/85"
                          strokeWidth={2.1}
                        />
                        {set.questionCount}{" "}
                        {set.questionCount === 1 ? "question" : "questions"}
                      </span>
                    </div>

                    <div className="mt-6 text-left">
                      <h2 className="max-w-full text-balance text-[27px] leading-[1.12] font-bold tracking-[-0.03em] text-white drop-shadow-[0_2px_10px_rgba(12,10,36,0.22)] sm:text-[29px]">
                        {set.name}
                      </h2>
                      <p className="mt-2 flex items-center gap-2 text-[13px] font-medium text-white/78 tabular-nums">
                        <span>{set.questionCount * 2} marks</span>
                        <span aria-hidden className="text-white/45">
                          ·
                        </span>
                        <span>+2 / −0.67</span>
                      </p>
                    </div>
                  </div>

                  {/* Bottom full-width Start pill CTA */}
                  <div className="relative z-10">
                    <span
                      className={buttonVariants({
                        variant: "cta",
                        className:
                          "btn-wipe-dark flex h-12 w-full gap-2 bg-[#FDFCFA] px-6 text-[15px] tracking-[-0.01em] text-[#141210] shadow-[0_8px_20px_-6px_rgba(10,8,28,0.38)] group-active:scale-[0.97]",
                      })}
                    >
                      <ButtonWipeContent>
                        <Play className="size-3.5 fill-current" strokeWidth={2.2} />
                        <span>Start</span>
                      </ButtonWipeContent>
                    </span>
                  </div>
                </QuizTransitionLink>
              </li>
            ))}
          </ul>
        )}
      </main>
    </div>
  );
}
