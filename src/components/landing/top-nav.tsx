"use client";

import { useEffect, useState } from "react";
import { Link } from "next-view-transitions";
import { motion } from "motion/react";
import { Volume2, VolumeX } from "lucide-react";
import { Logo } from "@/components/brand/logo";
import {
  getSoundEnabled,
  playTickSoft,
  setSoundEnabled,
} from "@/lib/sound";

const THEME_KEY = "oddbit:theme";
const THEME_OPTIONS = [
  { id: "light", label: "Day" },
  { id: "dark", label: "Night" },
] as const;

export function TopNav({
  theme,
  onThemeChange,
}: {
  theme: "light" | "dark";
  onThemeChange: (next: "light" | "dark") => void;
}) {
  const [soundOn, setSoundOn] = useState(true);

  useEffect(() => {
    setSoundOn(getSoundEnabled());
  }, []);

  const handleTheme = (next: "light" | "dark") => {
    if (next === theme) return;
    playTickSoft();
    onThemeChange(next);
    try {
      window.localStorage.setItem(THEME_KEY, next);
    } catch {
      // ignore storage errors
    }
  };

  const handleSound = () => {
    const next = !soundOn;
    setSoundOn(next);
    setSoundEnabled(next);
    if (next) playTickSoft();
  };

  return (
    <header className="w-full">
      <div className="mx-auto flex h-16 w-full max-w-[1040px] items-center justify-between px-4 sm:px-8">
        {/* Real Oddbit brand lockup */}
        <Link
          href="/"
          className="inline-flex items-center rounded-lg focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring"
          aria-label="Oddbit home"
        >
          <Logo className="h-5 w-auto text-foreground" aria-hidden />
        </Link>

        {/* Navigation links + tactile controls */}
        <div className="flex items-center gap-3 sm:gap-6">
          <nav
            aria-label="Primary"
            className="hidden items-center gap-6 md:flex"
          >
            <Link
              href="/quiz"
              className="text-[14px] font-semibold text-foreground transition-colors duration-150 hover:text-ink-accent"
            >
              Quizzes
            </Link>
            <Link
              href="/#phone-demo"
              className="text-[14px] font-medium text-muted-foreground transition-colors duration-150 hover:text-foreground"
            >
              Experience
            </Link>
            <Link
              href="/#why-oddbit"
              className="text-[14px] font-medium text-muted-foreground transition-colors duration-150 hover:text-foreground"
            >
              Why Oddbit
            </Link>
          </nav>

          {/* Segmented Day / Night pill powered by motion layoutId spring */}
          <div
            role="group"
            aria-label="Color theme"
            className="inline-flex h-[34px] items-center rounded-full bg-secondary p-[3px]"
          >
            {THEME_OPTIONS.map((opt) => {
              const active = theme === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => handleTheme(opt.id)}
                  aria-pressed={active}
                  className={`relative w-[52px] cursor-pointer rounded-full py-1 text-center text-[12.5px] leading-none transition-colors duration-150 ${
                    active
                      ? "font-semibold text-foreground"
                      : "font-medium text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="oddbit-theme-thumb"
                      transition={{ type: "spring", stiffness: 520, damping: 36 }}
                      style={{ boxShadow: "var(--shadow-thumb)" }}
                      className="absolute inset-0 rounded-full bg-card"
                    />
                  )}
                  <span className="relative z-10">{opt.label}</span>
                </button>
              );
            })}
          </div>

          {/* Circular sound toggle (Tailwind press feedback) */}
          <button
            type="button"
            onClick={handleSound}
            aria-label={soundOn ? "Mute sound effects" : "Enable sound effects"}
            aria-pressed={soundOn}
            className="inline-flex size-[34px] cursor-pointer items-center justify-center rounded-full bg-secondary text-foreground transition-transform duration-150 hover:opacity-85 active:scale-95"
          >
            {soundOn ? (
              <Volume2 className="size-[16px]" strokeWidth={1.9} />
            ) : (
              <VolumeX
                className="size-[16px] text-muted-foreground"
                strokeWidth={1.9}
              />
            )}
          </button>
        </div>
      </div>
    </header>
  );
}
