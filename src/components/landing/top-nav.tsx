"use client";

import { Moon, Sun, Volume2, VolumeX } from "lucide-react";
import Link from "next/link";
import { Logo } from "@/components/brand/logo";
import { AccountAvatar } from "@/features/auth/components/account-avatar";
import { useSound } from "@/lib/preferences/sound";
import { playTickSoft } from "@/lib/sound-effects";

export function TopNav({
  theme,
  onThemeChange,
}: {
  theme: "light" | "dark";
  onThemeChange: (next: "light" | "dark") => void;
}) {
  const [soundOn, setSoundEnabled] = useSound();

  function toggleTheme() {
    playTickSoft();
    onThemeChange(theme === "dark" ? "light" : "dark");
  }

  function toggleSound() {
    const next = !soundOn;
    setSoundEnabled(next);
    if (next) playTickSoft();
  }

  return (
    <header className="pointer-events-none sticky top-0 z-30 w-full px-3 py-3 sm:px-6 sm:py-4">
      <div className="pointer-events-auto mx-auto flex h-[56px] w-full max-w-[1040px] items-center justify-between gap-2 rounded-[20px] border border-border bg-card/90 px-3 shadow-[var(--shadow-capsule)] backdrop-blur-md sm:h-[60px] sm:rounded-[22px] sm:px-4 dark:bg-card/88 dark:shadow-[0_12px_32px_-10px_rgba(0,0,0,0.65)]">
        <Link
          href="/"
          aria-label="Oddbit home"
          className="inline-flex shrink-0 items-center rounded-xl pl-0.5 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring"
        >
          <Logo aria-hidden />
        </Link>

        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={theme === "dark" ? "Light mode" : "Dark mode"}
            className="inline-flex size-9 cursor-pointer items-center justify-center rounded-full bg-secondary text-foreground transition-transform hover:opacity-85 active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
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
            aria-pressed={soundOn}
            className="inline-flex size-9 cursor-pointer items-center justify-center rounded-full bg-secondary text-foreground transition-transform hover:opacity-85 active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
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

          <AccountAvatar callbackPath="/" />
        </div>
      </div>
    </header>
  );
}
