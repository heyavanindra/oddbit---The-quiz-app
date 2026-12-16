"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  ArrowLeft,
  Clock,
  Moon,
  MoreHorizontal,
  Sun,
  Volume2,
  VolumeX,
} from "lucide-react";
import type { CoverIllustration } from "@/features/quiz/covers";

interface PracticeCoverBannerProps {
  title: string;
  illustration: CoverIllustration;
  formattedTime: string;
  isLowTime: boolean;
  onSubmitClick: () => void;
  submitting: boolean;
  theme: "light" | "dark";
  soundOn: boolean;
  onToggleTheme: () => void;
  onToggleSound: () => void;
}

export function PracticeCoverBanner({
  title,
  illustration,
  formattedTime,
  isLowTime,
  onSubmitClick,
  submitting,
  theme,
  soundOn,
  onToggleTheme,
  onToggleSound,
}: PracticeCoverBannerProps) {
  const isDark = theme === "dark";
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!menuOpen) return;
    const onPointerDown = (e: MouseEvent | TouchEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMenuOpen(false);
    };
    window.addEventListener("mousedown", onPointerDown);
    window.addEventListener("touchstart", onPointerDown);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("mousedown", onPointerDown);
      window.removeEventListener("touchstart", onPointerDown);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [menuOpen]);

  return (
    <header className="sticky top-0 z-30 w-full select-none lg:hidden">
      <div
        style={{ backgroundColor: illustration.skyColor }}
        className="pointer-events-none absolute inset-0 overflow-hidden rounded-t-none rounded-b-[24px] shadow-[0_6px_20px_-8px_rgba(10,10,20,0.35)] md:rounded-t-[29px] md:rounded-b-[22px]"
      >
        <div
          aria-hidden
          style={{
            backgroundImage: `url(${JSON.stringify(illustration.src)})`,
          }}
          className="absolute inset-x-0 bottom-0 h-52 bg-cover bg-no-repeat bg-position-[center_72%] opacity-30"
        />
        <div
          aria-hidden
          className="absolute inset-0 bg-gradient-to-b from-[#0c0a1c]/45 to-[#0c0a1c]/80"
        />
      </div>

      <div className="relative flex min-h-16 items-center justify-between gap-2 px-4 pt-[env(safe-area-inset-top)] md:px-5">
        <div className="flex min-w-0 flex-1 items-center gap-2.5">
          <Link
            href="/quizes"
            prefetch={true}
            aria-label="Back to quizzes"
            className="inline-flex size-9 shrink-0 items-center justify-center rounded-full bg-white/14 text-[#F7F6F2] backdrop-blur-md transition-transform hover:bg-white/22 active:scale-90"
          >
            <ArrowLeft className="size-4" strokeWidth={2.2} />
          </Link>

          <h1 className="truncate text-[15.5px] font-bold tracking-[-0.02em] text-[#F7F6F2]">
            {title}
          </h1>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          <div
            role="timer"
            aria-live="off"
            className={`inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-[13px] font-semibold tabular-nums transition-colors ${
              isLowTime
                ? "bg-incorrect text-white"
                : "bg-black/28 text-[#F7F6F2] backdrop-blur-md"
            }`}
          >
            <Clock
              className={`size-3.5 shrink-0 ${
                isLowTime ? "text-white" : "text-[#FFD08A]"
              }`}
              strokeWidth={2.2}
            />
            {formattedTime}
          </div>

          <div ref={menuRef} className="relative">
            <button
              type="button"
              onClick={() => setMenuOpen((prev) => !prev)}
              aria-label="Menu"
              aria-expanded={menuOpen}
              className="inline-flex size-9 cursor-pointer items-center justify-center rounded-full bg-white/14 text-[#F7F6F2] backdrop-blur-md transition-transform hover:bg-white/22 active:scale-90"
            >
              <MoreHorizontal className="size-4" strokeWidth={2.2} />
            </button>

            <AnimatePresence>
              {menuOpen && (
                <motion.div
                  initial={{ opacity: 0, y: -4, scale: 0.96 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -4, scale: 0.96 }}
                  transition={{ duration: 0.14, ease: [0.22, 1, 0.36, 1] }}
                  className="absolute top-11 right-0 z-30 min-w-[164px] rounded-[16px] border border-border bg-card p-1.5 text-foreground shadow-[var(--shadow-popover)]"
                >
                  <button
                    type="button"
                    onClick={() => {
                      onToggleTheme();
                      setMenuOpen(false);
                    }}
                    className="flex w-full cursor-pointer items-center gap-2.5 rounded-[10px] px-3 py-2 text-left text-[13.5px] font-medium transition-colors hover:bg-secondary"
                  >
                    {isDark ? (
                      <Sun
                        className="size-4 text-muted-foreground"
                        strokeWidth={2}
                      />
                    ) : (
                      <Moon
                        className="size-4 text-muted-foreground"
                        strokeWidth={2}
                      />
                    )}
                    <span>{isDark ? "Light mode" : "Dark mode"}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      onToggleSound();
                      setMenuOpen(false);
                    }}
                    className="flex w-full cursor-pointer items-center gap-2.5 rounded-[10px] px-3 py-2 text-left text-[13.5px] font-medium transition-colors hover:bg-secondary"
                  >
                    {soundOn ? (
                      <Volume2
                        className="size-4 text-muted-foreground"
                        strokeWidth={2}
                      />
                    ) : (
                      <VolumeX
                        className="size-4 text-muted-foreground"
                        strokeWidth={2}
                      />
                    )}
                    <span>{soundOn ? "Mute" : "Unmute"}</span>
                  </button>

                  <hr className="my-1 border-border" />

                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => {
                      setMenuOpen(false);
                      onSubmitClick();
                    }}
                    className="flex w-full cursor-pointer items-center justify-between rounded-[10px] px-3 py-2 text-left text-[13.5px] font-semibold text-foreground transition-colors hover:bg-secondary disabled:opacity-50"
                  >
                    <span>Submit</span>
                  </button>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>
    </header>
  );
}
