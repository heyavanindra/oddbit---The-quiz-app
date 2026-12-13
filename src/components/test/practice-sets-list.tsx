"use client";

import { useEffect, useState, type CSSProperties } from "react";
import { Link } from "next-view-transitions";
import {
  ArrowRight,
  Clock,
  FileText,
  Moon,
  Sun,
  Volume2,
  VolumeX,
} from "lucide-react";
import { Logo } from "@/components/brand/logo";
import {
  getSoundEnabled,
  playTapPop,
  playTickSoft,
  setSoundEnabled,
} from "@/lib/sound";
import type { PublicPracticeSetSummary } from "@/lib/test-types";
import { PracticeBannerRoute } from "./practice-cover-banner";
import { TestTransitionLink } from "./test-transition-link";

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
      data-vt-ready="test-list"
      className="flex min-h-dvh flex-col bg-background text-foreground"
    >
      <header className="sticky top-0 z-30 border-b border-border bg-card/95 backdrop-blur-md">
        <div className="mx-auto flex h-14 w-full max-w-[1040px] items-center justify-between px-4 sm:px-6">
          <Link
            href="/"
            aria-label="Home"
            className="inline-flex items-center rounded-lg focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring"
          >
            <Logo className="h-5 w-auto text-foreground" aria-hidden />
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

      <main className="mx-auto w-full max-w-[820px] flex-1 px-4 pt-8 pb-16 sm:px-6 sm:pt-12">
        <h1 className="text-[28px] leading-tight font-bold tracking-[-0.03em] text-foreground sm:text-[34px]">
          Tests
        </h1>

        {sets.length === 0 ? (
          <div className="mt-6 rounded-[24px] border border-border bg-card p-6 text-[15px] text-muted-foreground">
            No tests available.
          </div>
        ) : (
          <ul
            className={`mt-6 ${
              sets.length === 1
                ? "max-w-[560px] space-y-4"
                : "grid gap-5 sm:grid-cols-2"
            }`}
          >
            {sets.map((set) => (
              <li key={set.slug}>
                <TestTransitionLink
                  href={`/test/${set.slug}`}
                  waitForReady={`test-player:${set.slug}`}
                  transitionDirection="open"
                  prefetch={true}
                  onClick={() => playTapPop()}
                  style={
                    {
                      boxShadow: "var(--shadow-capsule)",
                      viewTransitionName: `test-card-${set.slug}`,
                    } as CSSProperties
                  }
                  className="vt-test-card group block overflow-hidden rounded-[26px] border border-border bg-card transition-transform duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] active:scale-[0.985] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring [@media(hover:hover)_and_(pointer:fine)]:hover:-translate-y-0.5"
                >
                  {/* Shared-element Cover Banner Preview (morphs seamlessly into test page banner) */}
                  <div
                    style={
                      {
                        viewTransitionName: `test-banner-${set.slug}`,
                      } as CSSProperties
                    }
                    className="practice-banner-surface vt-test-banner relative h-[132px] w-full overflow-hidden rounded-t-[25px] rounded-b-[22px] select-none sm:h-[144px]"
                  >
                    <PracticeBannerRoute progress={0} />

                    {/* Top-left frosted time limit pill */}
                    <div className="relative z-10 flex items-center justify-between px-4 pt-3.5 sm:px-5">
                      <span className="inline-flex h-7 items-center gap-1.5 rounded-full bg-white/65 px-2.5 text-[12px] font-bold text-[#141210] tabular-nums backdrop-blur-md dark:bg-white/12 dark:text-[#F7F6F2]">
                        <Clock
                          className="size-3.5 text-ink-accent"
                          strokeWidth={2.3}
                        />
                        {set.time_limit_minutes} min
                      </span>
                    </div>

                    {/* Bottom-left kicker & shared-element Title */}
                    <div className="absolute right-4 bottom-3.5 left-4 z-10 sm:right-5 sm:left-5">
                      <p className="text-[12.5px] font-semibold tracking-[-0.01em] text-[#3E33BF] dark:text-[#BEB5FF] tabular-nums">
                        {set.questionCount}{" "}
                        {set.questionCount === 1 ? "question" : "questions"}
                      </p>
                      <h2
                        style={
                          {
                            viewTransitionName: `test-title-${set.slug}`,
                          } as CSSProperties
                        }
                        className="vt-test-title mt-0.5 inline-block max-w-full truncate text-[21px] leading-[1.14] font-bold tracking-[-0.025em] text-[#141210] sm:text-[24px] dark:text-[#F7F6F2]"
                      >
                        {set.name}
                      </h2>
                    </div>
                  </div>

                  {/* Card Action Bar */}
                  <div className="flex items-center justify-between gap-3 px-4 py-3.5 sm:px-5">
                    <div className="flex flex-wrap items-center gap-3.5 text-[13px] font-medium text-muted-foreground tabular-nums">
                      <span className="inline-flex items-center gap-1.5">
                        <FileText className="size-3.5" strokeWidth={2} />
                        {set.questionCount}{" "}
                        {set.questionCount === 1 ? "question" : "questions"}
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <Clock className="size-3.5" strokeWidth={2} />
                        {set.time_limit_minutes} min
                      </span>
                    </div>

                    <span className="inline-flex h-10 shrink-0 items-center justify-center gap-1.5 rounded-full bg-primary px-5 text-[13.5px] font-bold text-primary-foreground transition-opacity duration-150 group-hover:opacity-90">
                      <span>Start</span>
                      <ArrowRight
                        className="size-3.5 transition-transform duration-150 [@media(hover:hover)_and_(pointer:fine)]:group-hover:translate-x-0.5"
                        strokeWidth={2.4}
                      />
                    </span>
                  </div>
                </TestTransitionLink>
              </li>
            ))}
          </ul>
        )}
      </main>
    </div>
  );
}
