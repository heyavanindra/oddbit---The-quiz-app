"use client";

import { useEffect, useState } from "react";
import { Link } from "next-view-transitions";
import { MotionConfig } from "motion/react";
import { Logo } from "@/components/brand/logo";
import { TopNav } from "./top-nav";
import { HeroSection } from "./hero-section";
import { OddbitPhoneDemo } from "@/components/stageshow/oddbit-phone-demo";

const THEME_KEY = "oddbit:theme";

export function LandingPage() {
  const [theme, setTheme] = useState<"light" | "dark">("light");

  useEffect(() => {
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

  const handleThemeChange = (next: "light" | "dark") => {
    setTheme(next);
    document.documentElement.classList.toggle("dark", next === "dark");
  };

  return (
    <MotionConfig reducedMotion="user">
      <div className="flex min-h-dvh flex-col bg-background text-foreground">
        <TopNav theme={theme} onThemeChange={handleThemeChange} />

        <main className="flex-1">
          {/* 1. Tactile Hero */}
          <HeroSection />

          <section
            id="phone-demo"
            className="mx-auto w-full max-w-[1000px] px-4 py-12 sm:px-8 sm:py-20"
          >
            <div className="grid items-center gap-10 md:grid-cols-[1fr_420px] md:gap-12">
              <div className="mx-auto max-w-[440px] text-center md:mx-0 md:text-left">
                <h2 className="text-[28px] leading-[1.15] font-bold tracking-[-0.03em] text-foreground sm:text-[36px]">
                  Find it on the map
                </h2>
                <p className="mt-4 text-[15px] leading-[1.6] text-muted-foreground sm:text-[16px]">
                  Where’s Kaziranga National Park? Drop a pin where you think it
                  is and see how close you get.
                </p>
                <Link
                  href="/quiz/india-landmarks"
                  className="mt-5 inline-flex min-h-11 items-center rounded-full border border-border bg-card px-5 text-[14px] font-semibold text-foreground transition-colors hover:border-foreground"
                >
                  Play India Pin-Drop
                </Link>
              </div>

              <div className="flex justify-center">
                <OddbitPhoneDemo theme={theme} />
              </div>
            </div>
          </section>
        </main>

        {/* Minimal Footer */}
        <footer className="border-t border-border/70">
          <div className="mx-auto flex w-full max-w-[1000px] flex-col items-center justify-between gap-4 px-4 py-8 text-center sm:flex-row sm:px-8 sm:text-left">
            <Logo className="h-4 w-auto text-foreground" />

            <div className="flex items-center gap-5 text-[13px] text-muted-foreground">
              <Link
                href="/quiz"
                className="transition-colors hover:text-foreground"
              >
                Quizzes
              </Link>
              <Link
                href="/#phone-demo"
                className="transition-colors hover:text-foreground"
              >
                Map quiz preview
              </Link>
              <Link
                href="/"
                className="transition-colors hover:text-foreground"
              >
                Back to top
              </Link>
            </div>
          </div>
        </footer>
      </div>
    </MotionConfig>
  );
}
