"use client";

import { useEffect, useState } from "react";
import { TopNav } from "./top-nav";
import { HeroSection } from "./hero-section";
import { OddbitPhoneDemo } from "@/components/stageshow/oddbit-phone-demo";
import { JsonToPhoneDemo } from "@/components/stageshow/json-to-phone-demo";

const THEME_KEY = "oddbit:theme";

const PILLARS = [
  {
    num: "01",
    title: "Plain JSON quizzes",
    body: "Define questions, choices, explanations, and map stops in one tiny JSON file. Easy to write by hand, share, or generate.",
  },
  {
    num: "02",
    title: "Interactive quiz maps",
    body: "Step through visual routes or drop pins directly on a clean sketchbook map instead of grinding through flat forms.",
  },
  {
    num: "03",
    title: "Built for phone screens",
    body: "Crafted for 390px thumbs first — generous tap targets, smooth transitions, optional micro-sounds, and Night Ink dark mode.",
  },
];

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
    <div className="flex min-h-dvh flex-col bg-background text-foreground">
      <TopNav theme={theme} onThemeChange={handleThemeChange} />

      <main className="flex-1">
        {/* 1. Tactile Hero */}
        <HeroSection />

        {/* 2. Phone-First Interactive Experience (Stageshow phone-touch demo) */}
        <section
          id="phone-demo"
          className="mx-auto w-full max-w-[1000px] px-4 py-12 sm:px-8 sm:py-20"
        >
          <div className="grid items-center gap-10 md:grid-cols-[1fr_420px] md:gap-12">
            <div className="mx-auto max-w-[440px] text-center md:mx-0 md:text-left">
              <p className="font-mono text-[12px] font-medium tracking-[0.04em] text-ink-accent uppercase">
                Phone-first play
              </p>
              <h2 className="mt-2.5 text-[28px] leading-[1.16] font-bold tracking-[-0.025em] text-foreground sm:text-[36px]">
                Every tap feels like a{" "}
                <span className="font-serif font-normal serif-dots-heart">
                  pocket game
                </span>
                .
              </h2>
              <p className="mt-4 text-[15px] leading-[1.6] text-muted-foreground sm:text-[16px]">
                No clunky forms or tiny radio buttons. Tap a stop on an
                interactive map route, answer with one thumb, and watch your
                score roll forward in real time.
              </p>

              <dl className="mt-7 grid grid-cols-3 gap-3 border-t border-border pt-6 text-left">
                <div>
                  <dt className="font-mono text-[11px] font-medium text-muted-foreground">
                    Format
                  </dt>
                  <dd className="mt-1 text-[14px] font-semibold text-foreground">
                    1 JSON file
                  </dd>
                </div>
                <div>
                  <dt className="font-mono text-[11px] font-medium text-muted-foreground">
                    Target
                  </dt>
                  <dd className="mt-1 text-[14px] font-semibold text-foreground">
                    Phone first
                  </dd>
                </div>
                <div>
                  <dt className="font-mono text-[11px] font-medium text-muted-foreground">
                    Modes
                  </dt>
                  <dd className="mt-1 text-[14px] font-semibold text-foreground">
                    Quiz + Map
                  </dd>
                </div>
              </dl>
            </div>

            <div className="flex justify-center">
              <OddbitPhoneDemo theme={theme} />
            </div>
          </div>
        </section>

        {/* 3. JSON to Instant Shareable Phone Quiz (Stageshow device-pair demo) */}
        <section
          id="json-flow"
          className="mx-auto w-full max-w-[1000px] px-4 py-12 sm:px-8 sm:py-20"
        >
          <div className="mx-auto max-w-[560px] text-center">
            <p className="font-mono text-[12px] font-medium tracking-[0.04em] text-ink-accent uppercase">
              JSON to shareable link
            </p>
            <h2 className="mt-2.5 text-[28px] leading-[1.16] font-bold tracking-[-0.025em] text-foreground sm:text-[36px]">
              Write clean JSON, drop it in a group chat.
            </h2>
            <p className="mt-3.5 text-[15px] leading-[1.6] text-muted-foreground sm:text-[16px]">
              A few readable lines define the map stops, prompts, and answers.
              Share one link and friends open it straight on their phone.
            </p>
          </div>

          <div className="mt-8 flex justify-center sm:mt-10">
            <JsonToPhoneDemo theme={theme} />
          </div>
        </section>

        {/* 4. Quiet 3-Pillar Editorial Strip */}
        <section
          id="why-oddbit"
          className="mx-auto w-full max-w-[1000px] px-4 pt-8 pb-16 sm:px-8 sm:pt-12 sm:pb-24"
        >
          <div className="grid gap-8 border-t border-border pt-10 sm:grid-cols-3 sm:gap-10">
            {PILLARS.map((item) => (
              <div key={item.num} className="text-left">
                <span className="font-mono text-[12px] font-semibold text-ink-accent">
                  {item.num}
                </span>
                <h3 className="mt-2 text-[17px] font-bold tracking-[-0.015em] text-foreground">
                  {item.title}
                </h3>
                <p className="mt-2 text-[14.5px] leading-[1.6] text-muted-foreground">
                  {item.body}
                </p>
              </div>
            ))}
          </div>
        </section>
      </main>

      {/* Minimal Footer */}
      <footer className="border-t border-border/70">
        <div className="mx-auto flex w-full max-w-[1000px] flex-col items-center justify-between gap-4 px-4 py-8 text-center sm:flex-row sm:px-8 sm:text-left">
          <div className="flex items-center gap-3">
            <img
              src="/brand/oddbit-lockup-light.svg"
              alt="oddbit"
              width={86}
              height={21}
              className="block h-[21px] w-auto dark:hidden"
            />
            <img
              src="/brand/oddbit-lockup-dark.svg"
              alt="oddbit"
              width={86}
              height={21}
              className="hidden h-[21px] w-auto dark:block"
            />
            <span className="text-[13px] text-muted-foreground">
              — a shareable quiz app.
            </span>
          </div>

          <div className="flex items-center gap-5 text-[13px] text-muted-foreground">
            <a
              href="#phone-demo"
              className="transition-colors hover:text-foreground"
            >
              Experience
            </a>
            <a
              href="#json-flow"
              className="transition-colors hover:text-foreground"
            >
              JSON
            </a>
            <a href="#" className="transition-colors hover:text-foreground">
              Back to top
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
