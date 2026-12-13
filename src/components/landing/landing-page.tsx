"use client";

import { useEffect, useState } from "react";
import { Link } from "next-view-transitions";
import { MotionConfig } from "motion/react";
import { ArrowRight } from "lucide-react";
import { Logo } from "@/components/brand/logo";
import { OddbitPhoneDemo } from "@/components/stageshow/oddbit-phone-demo";
import { playTapPop } from "@/lib/sound";
import { TopNav } from "./top-nav";
import { HeroSection } from "./hero-section";
import { PracticeTestStage } from "./practice-test-stage";
import { PracticeFeaturesBento } from "./practice-features-bento";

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

          {/* Restored Original Stageshow Animated Phone Demo */}
          <section
            id="phone-demo"
            className="mx-auto w-full max-w-[1000px] px-4 py-12 sm:px-8 sm:py-20"
          >
            <div className="grid items-center gap-10 md:grid-cols-[1fr_420px] md:gap-12">
              <div className="mx-auto max-w-[440px] text-center md:mx-0 md:text-left">
                <h2 className="text-[28px] leading-[1.15] font-bold tracking-[-0.03em] text-foreground sm:text-[36px]">
                  Practice on your phone
                </h2>
                <p className="mt-4 text-[15px] leading-[1.6] text-muted-foreground sm:text-[16px]">
                  Open a timed set, tap through map, statement, and pair
                  questions, and review full explanations after you submit.
                </p>
                <Link
                  href="/test"
                  onClick={() => playTapPop()}
                  className="mt-5 inline-flex min-h-11 items-center rounded-full border border-border bg-card px-5 text-[14px] font-semibold text-foreground transition-colors hover:border-foreground"
                >
                  Browse free tests
                </Link>
              </div>

              <div className="flex justify-center">
                <OddbitPhoneDemo theme={theme} />
              </div>
            </div>
          </section>

          <div className="border-t border-border/60">
            <PracticeTestStage />
            <PracticeFeaturesBento />

            {/* Clean closing CTA */}
            <section className="mx-auto w-full max-w-[1040px] px-4 pt-8 pb-16 sm:px-8 sm:pt-10 sm:pb-24">
              <div
                style={{ boxShadow: "var(--shadow-capsule)" }}
                className="flex flex-col items-center justify-between gap-5 rounded-[24px] border border-border bg-card p-6 text-center sm:flex-row sm:p-8 sm:text-left"
              >
                <div>
                  <h2 className="text-[20px] font-bold tracking-[-0.025em] text-foreground sm:text-[24px]">
                    Ready to try a full set?
                  </h2>
                  <p className="mt-1 text-[14px] text-muted-foreground sm:text-[15px]">
                    Pick a free set and test your score under the clock.
                  </p>
                </div>

                <Link
                  href="/test"
                  onClick={() => playTapPop()}
                  className="group inline-flex h-12 shrink-0 items-center justify-center gap-2 rounded-full bg-primary px-7 text-[14.5px] font-bold text-primary-foreground transition-[opacity,transform] duration-150 hover:opacity-90 active:scale-[0.98]"
                >
                  <span>Start a free test</span>
                  <ArrowRight
                    className="size-4 transition-transform duration-150 group-hover:translate-x-0.5"
                    strokeWidth={2.4}
                  />
                </Link>
              </div>
            </section>
          </div>
        </main>

        <footer className="border-t border-border/70">
          <div className="mx-auto flex w-full max-w-[1040px] flex-col items-center justify-between gap-4 px-4 py-7 text-center sm:flex-row sm:px-8 sm:text-left">
            <Logo className="h-4 w-auto text-foreground" />

            <div className="flex items-center gap-5 text-[13px] text-muted-foreground">
              <Link
                href="/test"
                className="transition-colors hover:text-foreground"
              >
                Tests
              </Link>
              <Link
                href="/#phone-demo"
                className="transition-colors hover:text-foreground"
              >
                Preview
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
