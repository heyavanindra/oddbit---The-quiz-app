"use client";

import { useState } from "react";
import { Lock } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { ButtonWipeContent } from "@/components/ui/button-wipe-content";
import { authClient } from "@/features/auth/client";
import { GoogleIcon } from "@/features/auth/components/google-icon";
import { playTapPop } from "@/lib/sound-effects";

const DECK_CARDS = [
  {
    id: "ancient-ruins",
    src: "/illustrations/ancient-ruins.webp",
    skyColor: "#211d31",
    className: "signin-deck-left h-[112px] w-[88px] rounded-[16px]",
  },
  {
    id: "planets",
    src: "/illustrations/planets.webp",
    skyColor: "#171b37",
    className: "signin-deck-right h-[112px] w-[88px] rounded-[16px]",
  },
  {
    id: "coastline",
    src: "/illustrations/coastline.webp",
    skyColor: "#142d3c",
    className: "signin-deck-center z-10 h-[122px] w-[96px] rounded-[18px]",
  },
] as const;

export function MoreQuizzesCard({
  callbackPath = "/quizes",
}: {
  callbackPath?: string;
}) {
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  async function handleSignIn() {
    playTapPop();
    setAuthBusy(true);
    setAuthError(null);
    try {
      const { error } = await authClient.signIn.social({
        provider: "google",
        callbackURL: new URL(callbackPath, window.location.origin).href,
      });
      if (error) setAuthError("Couldn’t sign in with Google. Try again.");
    } catch {
      setAuthError("Couldn’t sign in with Google. Try again.");
    } finally {
      setAuthBusy(false);
    }
  }

  return (
    <article className="signin-deck-card relative flex h-full min-h-[404px] flex-col justify-between overflow-hidden rounded-[30px] border border-dashed border-border-dashed bg-card p-5 text-foreground shadow-[var(--shadow-capsule)] sm:min-h-[420px]">
      <div className="relative z-10 flex flex-col">
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex h-8 items-center gap-1.5 rounded-full border border-border bg-secondary/75 px-3 text-[12px] font-semibold text-muted-foreground">
            <Lock
              className="size-3.5 shrink-0 text-ink-accent"
              strokeWidth={2.2}
            />
            <span>Sign in</span>
          </span>
        </div>

        <div className="mt-6 text-left">
          <h2 className="max-w-full text-balance text-[27px] leading-[1.12] font-bold tracking-[-0.03em] text-foreground sm:text-[29px]">
            More quizzes
          </h2>
          <p className="mt-2 text-[13.5px] leading-snug font-medium text-muted-foreground">
            Sign in to access more sets.
          </p>
        </div>
      </div>

      <div
        aria-hidden
        className="relative my-5 flex min-h-[144px] flex-1 items-center justify-center"
      >
        <div className="pointer-events-none absolute size-36 rounded-full bg-highlighter/35 blur-2xl dark:bg-ink-accent/15" />

        {DECK_CARDS.map((card) => (
          <div
            key={card.id}
            style={{ backgroundColor: card.skyColor }}
            className={`signin-deck-item absolute overflow-hidden border border-black/15 shadow-[var(--shadow-tile)] ring-1 ring-white/20 ring-inset dark:border-white/12 ${card.className}`}
          >
            <div className="relative z-10 p-2.5">
              <div className="h-1.5 w-7 rounded-full bg-white/30" />
              <div className="mt-2 h-2 w-12 rounded-full bg-white/45" />
              <div className="mt-1 h-1.5 w-8 rounded-full bg-white/25" />
            </div>

            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={card.src}
              alt=""
              loading="lazy"
              decoding="async"
              style={{
                maskImage:
                  "linear-gradient(to bottom, transparent 0%, black 22%)",
                WebkitMaskImage:
                  "linear-gradient(to bottom, transparent 0%, black 22%)",
              }}
              className="pointer-events-none absolute inset-x-0 bottom-0 h-auto w-full select-none object-cover object-bottom"
            />
            <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(180deg,transparent_58%,rgba(10,10,20,0.42)_100%)]" />
          </div>
        ))}
      </div>

      <div className="relative z-10">
        <button
          type="button"
          disabled={authBusy}
          onClick={() => void handleSignIn()}
          className={buttonVariants({
            variant: "cta",
            className:
              "flex h-12 w-full cursor-pointer gap-2.5 border border-foreground/15 px-6 text-[15px] tracking-[-0.01em] shadow-[0_8px_20px_-6px_rgba(20,18,16,0.22)] active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-60 dark:border-white/15 dark:shadow-[0_8px_20px_-6px_rgba(0,0,0,0.45)]",
          })}
        >
          <ButtonWipeContent>
            <GoogleIcon className="size-4 shrink-0" />
            <span>{authBusy ? "Signing in…" : "Continue with Google"}</span>
          </ButtonWipeContent>
        </button>

        {authError && (
          <p
            role="alert"
            className="mt-2.5 text-center text-[12.5px] font-medium text-incorrect-foreground"
          >
            {authError}
          </p>
        )}
      </div>
    </article>
  );
}
