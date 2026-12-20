"use client";

import Link from "next/link";
import { MotionConfig } from "motion/react";
import { ArrowRight } from "lucide-react";
import { Logo } from "@/components/brand/logo";
import { buttonVariants } from "@/components/ui/button";
import { OddbitPhoneDemo } from "@/components/stageshow/oddbit-phone-demo";
import { playTapPop } from "@/lib/sound-effects";
import { useTheme } from "@/lib/preferences/use-theme";
import { TopNav } from "./top-nav";
import { HeroSection } from "./hero-section";

export function LandingPage() {
  const [theme, setTheme] = useTheme();

  return (
    <MotionConfig reducedMotion="user">
      <div className="flex min-h-dvh flex-col bg-background text-foreground">
        <TopNav theme={theme} onThemeChange={setTheme} />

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
                  href="/quizes"
                  onClick={() => playTapPop()}
                  className="mt-5 inline-flex min-h-11 items-center rounded-full border border-border bg-card px-5 text-[14px] font-semibold text-foreground shadow-[var(--shadow-capsule)] transition-[box-shadow,background-color,transform] duration-150 ease-[var(--ease-out)] hover:bg-[color-mix(in_oklch,var(--card),var(--foreground)_3%)] hover:shadow-[var(--shadow-tile)] focus-visible:shadow-[0_0_16px_color-mix(in_oklch,var(--ring)_45%,transparent),var(--shadow-tile)] focus-visible:outline-none active:scale-[0.98]"
                >
                  Browse free quizes
                </Link>
              </div>

              <div className="flex justify-center">
                <OddbitPhoneDemo theme={theme} />
              </div>
            </div>
          </section>

          <div className="border-t border-border/60">
            {/* Clean closing CTA */}
            <section className="mx-auto w-full max-w-[1040px] px-4 py-12 sm:px-8 sm:py-16">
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
                  href="/quizes"
                  onClick={() => playTapPop()}
                  className={buttonVariants({
                    variant: "primary",
                    className: "group h-12 shrink-0 gap-2 px-7 text-[14.5px]",
                  })}
                >
                  <span>Start a free quiz</span>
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
            <Logo size="sm" />

            <div className="flex items-center gap-5 text-[13px] text-muted-foreground">
              <Link
                href="/quizes"
                className="transition-colors hover:text-foreground"
              >
                Quizes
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
