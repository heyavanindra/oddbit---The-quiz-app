"use client";

import { useEffect, useState } from "react";
import { Link } from "next-view-transitions";
import { MotionConfig } from "motion/react";
import { Logo } from "@/components/brand/logo";
import { TopNav } from "./top-nav";
import { HeroSection } from "./hero-section";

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
          <HeroSection />
        </main>

        <footer className="border-t border-border/70">
          <div className="mx-auto flex w-full max-w-[1000px] flex-col items-center justify-between gap-4 px-4 py-7 text-center sm:flex-row sm:px-8 sm:text-left">
            <Logo className="h-4 w-auto text-foreground" />

            <div className="flex items-center gap-5 text-[13px] text-muted-foreground">
              <Link
                href="/test"
                className="transition-colors hover:text-foreground"
              >
                Start test
              </Link>
            </div>
          </div>
        </footer>
      </div>
    </MotionConfig>
  );
}
