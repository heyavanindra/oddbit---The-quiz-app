"use client";

import { useEffect, useState } from "react";
import { Volume2, VolumeX } from "lucide-react";
import {
  getSoundEnabled,
  playTickSoft,
  setSoundEnabled,
} from "@/lib/sound";

const THEME_KEY = "oddbit:theme";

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
    if (next) {
      playTickSoft();
    }
  };

  return (
    <header className="w-full">
      <div className="mx-auto flex h-16 w-full max-w-[1040px] items-center justify-between px-4 sm:px-8">
        {/* Real Oddbit brand lockup */}
        <a
          href="#"
          className="inline-flex items-center rounded-lg focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring"
          aria-label="Oddbit home"
        >
          <img
            src="/brand/oddbit-lockup-light.svg"
            alt="oddbit"
            width={108}
            height={26}
            className="block h-[26px] w-auto dark:hidden"
          />
          <img
            src="/brand/oddbit-lockup-dark.svg"
            alt="oddbit"
            width={108}
            height={26}
            className="hidden h-[26px] w-auto dark:block"
          />
        </a>

        {/* Navigation links + tactile controls */}
        <div className="flex items-center gap-3 sm:gap-6">
          <nav
            aria-label="Primary"
            className="hidden items-center gap-6 md:flex"
          >
            <a
              href="#phone-demo"
              className="text-[14px] font-medium text-muted-foreground transition-colors duration-150 hover:text-foreground"
            >
              Experience
            </a>
            <a
              href="#json-flow"
              className="text-[14px] font-medium text-muted-foreground transition-colors duration-150 hover:text-foreground"
            >
              JSON to Phone
            </a>
            <a
              href="#why-oddbit"
              className="text-[14px] font-medium text-muted-foreground transition-colors duration-150 hover:text-foreground"
            >
              How it works
            </a>
          </nav>

          {/* Segmented Day / Night pill */}
          <div
            role="group"
            aria-label="Color theme"
            className="relative inline-flex h-[34px] items-center rounded-full bg-secondary p-[3px]"
          >
            <span
              aria-hidden
              className="pointer-events-none absolute top-[3px] bottom-[3px] left-[3px] w-[calc(50%-3px)] rounded-full bg-card transition-transform duration-200 ease-[cubic-bezier(0.22,1,0.36,1)]"
              style={{
                boxShadow: "var(--shadow-thumb)",
                transform:
                  theme === "dark" ? "translateX(100%)" : "translateX(0%)",
              }}
            />
            <button
              type="button"
              onClick={() => handleTheme("light")}
              aria-pressed={theme === "light"}
              className={`relative z-10 w-[52px] cursor-pointer rounded-full py-1 text-center text-[12.5px] leading-none transition-colors duration-150 ${
                theme === "light"
                  ? "font-semibold text-foreground"
                  : "font-medium text-muted-foreground hover:text-foreground"
              }`}
            >
              Day
            </button>
            <button
              type="button"
              onClick={() => handleTheme("dark")}
              aria-pressed={theme === "dark"}
              className={`relative z-10 w-[52px] cursor-pointer rounded-full py-1 text-center text-[12.5px] leading-none transition-colors duration-150 ${
                theme === "dark"
                  ? "font-semibold text-foreground"
                  : "font-medium text-muted-foreground hover:text-foreground"
              }`}
            >
              Night
            </button>
          </div>

          {/* Circular sound toggle */}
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
              <VolumeX className="size-[16px] text-muted-foreground" strokeWidth={1.9} />
            )}
          </button>
        </div>
      </div>
    </header>
  );
}
