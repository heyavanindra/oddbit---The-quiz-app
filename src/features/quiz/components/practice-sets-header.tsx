"use client";

import Link from "next/link";
import { Moon, Sun, Volume2, VolumeX } from "lucide-react";
import { Logo } from "@/components/brand/logo";
import { AccountAvatar } from "@/features/auth/components/account-avatar";
import { playTickSoft } from "@/lib/sound-effects";
import { useSound } from "@/lib/preferences/sound";
import { useTheme } from "@/lib/preferences/use-theme";

export function PracticeSetsHeader({
  callbackPath = "/quizes",
}: {
  callbackPath?: string;
} = {}) {
  const [theme, setTheme] = useTheme();
  const [soundOn, setSoundEnabled] = useSound();

  function toggleTheme() {
    playTickSoft();
    setTheme(theme === "dark" ? "light" : "dark");
  }

  function toggleSound() {
    const next = !soundOn;
    setSoundEnabled(next);
    if (next) playTickSoft();
  }

  return (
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

          <AccountAvatar callbackPath={callbackPath} />
        </div>
      </div>
    </header>
  );
}
