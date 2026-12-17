"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Clock, FileText, Lock, Play, X } from "lucide-react";
import { LogoMark } from "@/components/brand/logo";
import { buttonVariants } from "@/components/ui/button";
import { ButtonWipeContent } from "@/components/ui/button-wipe-content";
import { authClient } from "@/features/auth/client";
import { playTapPop } from "@/lib/sound-effects";
import type { PublicPracticeSetSummary } from "@/schema/quiz/types";
import { QuizCardCover } from "./quiz-card-cover";

export function PracticeSetsList({
  sets,
}: {
  sets: PublicPracticeSetSummary[];
}) {
  const [modalMounted, setModalMounted] = useState(false);
  const [modalStatus, setModalStatus] = useState<"closed" | "open" | "closing">(
    "closed",
  );
  const { data: session, isPending: loadingSession } = authClient.useSession();
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const closeTimerRef = useRef<number | null>(null);

  const openLoginModal = useCallback(() => {
    playTapPop();
    setAuthError(null);
    if (closeTimerRef.current !== null) {
      window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
    setModalMounted(true);
    setModalStatus("closed");
    window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => {
        setModalStatus("open");
      });
    });
  }, []);

  const closeLoginModal = useCallback(() => {
    setModalStatus("closing");
    if (closeTimerRef.current !== null) {
      window.clearTimeout(closeTimerRef.current);
    }
    closeTimerRef.current = window.setTimeout(() => {
      setModalMounted(false);
      setModalStatus("closed");
      closeTimerRef.current = null;
    }, 150);
  }, []);

  useEffect(() => {
    return () => {
      if (closeTimerRef.current !== null) {
        window.clearTimeout(closeTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!modalMounted) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeLoginModal();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [modalMounted, closeLoginModal]);

  async function signIn() {
    setAuthBusy(true);
    setAuthError(null);
    try {
      const { error } = await authClient.signIn.social({
        provider: "google",
        callbackURL: new URL("/quizes", window.location.origin).href,
      });
      if (error) setAuthError("Couldn’t sign in with Google. Try again.");
    } catch {
      setAuthError("Couldn’t sign in with Google. Try again.");
    } finally {
      setAuthBusy(false);
    }
  }

  async function signOut() {
    setAuthBusy(true);
    setAuthError(null);
    try {
      const { error } = await authClient.signOut();
      if (error) setAuthError("Couldn’t sign out. Try again.");
    } catch {
      setAuthError("Couldn’t sign out. Try again.");
    } finally {
      setAuthBusy(false);
    }
  }

  return (
    <>
      {sets.length === 0 ? (
        <div className="mt-6 rounded-[24px] border border-border bg-card p-6 text-[15px] text-muted-foreground">
          No quizes yet.
        </div>
      ) : (
        <ul
          className={`mt-6 ${
            sets.length === 1
              ? "w-full max-w-[360px]"
              : sets.length === 2
                ? "grid max-w-[744px] gap-6 sm:grid-cols-2"
                : "grid gap-6 sm:grid-cols-2 lg:grid-cols-3"
          }`}
        >
          {sets.map((set) => (
            <li key={set.slug}>
              <Link
                href={`/quiz/${set.slug}`}
                prefetch={true}
                onClick={() => playTapPop()}
                className="group relative flex min-h-[404px] flex-col justify-between overflow-hidden rounded-[30px] border border-black/[0.08] p-5 text-white select-none shadow-[0_14px_36px_-12px_rgba(20,18,16,0.22),0_2px_6px_rgba(20,18,16,0.08)] ring-1 ring-inset ring-white/20 transition-transform duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] active:scale-[0.985] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring sm:min-h-[420px] dark:border-white/[0.10] dark:shadow-[0_18px_42px_-12px_rgba(0,0,0,0.62)] dark:ring-white/10 motion-reduce:transition-none motion-reduce:transform-none"
              >
                {/* Full-bleed cover artwork */}
                <div className="absolute inset-0 overflow-hidden rounded-[30px]">
                  <QuizCardCover slug={set.slug} coverImage={set.cover_image} />
                </div>

                {/* Upper sky zone: metadata pills + title & factual scoring */}
                <div className="relative z-10 flex flex-col">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex h-8 items-center gap-1.5 rounded-full border border-white/18 bg-white/14 px-3 text-[12px] font-semibold text-white tabular-nums backdrop-blur-md">
                      <Clock
                        className="size-3.5 shrink-0 text-[#FFD08A]"
                        strokeWidth={2.3}
                      />
                      {set.time_limit_minutes} min
                    </span>

                    <span className="inline-flex h-8 items-center gap-1.5 rounded-full border border-white/18 bg-white/14 px-3 text-[12px] font-semibold text-white tabular-nums backdrop-blur-md">
                      <FileText
                        className="size-3.5 shrink-0 text-white/85"
                        strokeWidth={2.1}
                      />
                      {set.questionCount}{" "}
                      {set.questionCount === 1 ? "question" : "questions"}
                    </span>
                  </div>

                  <div className="mt-6 text-left">
                    <h2 className="max-w-full text-balance text-[27px] leading-[1.12] font-bold tracking-[-0.03em] text-white drop-shadow-[0_2px_10px_rgba(12,10,36,0.22)] sm:text-[29px]">
                      {set.name}
                    </h2>
                    <p className="mt-2 flex items-center gap-2 text-[13px] font-medium text-white/78 tabular-nums">
                      <span>{set.questionCount * 2} marks</span>
                      <span aria-hidden className="text-white/45">
                        ·
                      </span>
                      <span>+2 / −0.67</span>
                    </p>
                  </div>
                </div>

                {/* Bottom full-width Start pill CTA */}
                <div className="relative z-10">
                  <span
                    className={buttonVariants({
                      variant: "cta",
                      className:
                        "btn-wipe-dark flex h-12 w-full gap-2 bg-[#FDFCFA] px-6 text-[15px] tracking-[-0.01em] text-[#141210] shadow-[0_8px_20px_-6px_rgba(10,8,28,0.38)] group-active:scale-[0.97]",
                    })}
                  >
                    <ButtonWipeContent>
                      <Play
                        className="size-3.5 fill-current"
                        strokeWidth={2.2}
                      />
                      <span>Start</span>
                    </ButtonWipeContent>
                  </span>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}

      {session?.user ? (
        <div className="mt-10 flex flex-col items-center gap-2 text-[13.5px] text-muted-foreground">
          <p>Signed in as {session.user.email}</p>
          <button
            type="button"
            onClick={signOut}
            disabled={authBusy}
            className="rounded-full border border-border bg-card px-4 py-2.5 hover:text-foreground disabled:opacity-60"
          >
            Sign out
          </button>
          {authError && <p role="alert">{authError}</p>}
        </div>
      ) : (
        <div className="mt-10 flex justify-center">
          <button
            type="button"
            onClick={openLoginModal}
            disabled={loadingSession}
            className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-border bg-card px-4 py-2.5 text-[13.5px] font-medium text-muted-foreground transition-[color,border-color,transform] duration-150 hover:border-foreground/30 hover:text-foreground active:scale-[0.97]"
          >
            <Lock className="size-3.5 shrink-0" strokeWidth={2} />
            <span>Log in</span>
          </button>
        </div>
      )}

      {modalMounted && !session?.user && (
        <div
          onClick={closeLoginModal}
          className={`t-modal-backdrop fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-[2px] ${
            modalStatus === "open"
              ? "is-open"
              : modalStatus === "closing"
                ? "is-closing"
                : ""
          }`}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="login-modal-title"
            onClick={(e) => e.stopPropagation()}
            className={`t-modal w-full max-w-[380px] rounded-[24px] border border-border bg-card p-6 text-foreground shadow-[var(--shadow-popover)] ${
              modalStatus === "open"
                ? "is-open"
                : modalStatus === "closing"
                  ? "is-closing"
                  : ""
            }`}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <LogoMark className="size-6 text-foreground" />
                <h2
                  id="login-modal-title"
                  className="text-[18px] font-bold tracking-[-0.02em]"
                >
                  Log in
                </h2>
              </div>

              <button
                type="button"
                onClick={closeLoginModal}
                aria-label="Close"
                className="inline-flex size-8 cursor-pointer items-center justify-center rounded-full bg-secondary text-muted-foreground transition-colors hover:text-foreground active:scale-95"
              >
                <X className="size-4" />
              </button>
            </div>

            <p className="mt-2.5 text-[14px] leading-relaxed text-muted-foreground">
              Sign in to your Oddbit account.
            </p>

            <button
              type="button"
              disabled={authBusy}
              onClick={signIn}
              className="mt-5 inline-flex h-12 w-full cursor-pointer items-center justify-center gap-2.5 rounded-xl border border-border bg-background px-4 text-[14.5px] font-semibold text-foreground transition-[background-color,border-color,transform] duration-150 hover:border-foreground/30 hover:bg-secondary/60 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60"
            >
              <svg
                aria-hidden
                viewBox="0 0 24 24"
                className="size-4.5 shrink-0"
              >
                <path
                  fill="#4285F4"
                  d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                />
                <path
                  fill="#34A853"
                  d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                />
                <path
                  fill="#EA4335"
                  d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                />
              </svg>
              <span>{authBusy ? "Signing in…" : "Continue with Google"}</span>
            </button>

            {authError && (
              <p
                role="alert"
                className="mt-3 text-center text-[13px] text-incorrect-foreground"
              >
                {authError}
              </p>
            )}
          </div>
        </div>
      )}
    </>
  );
}
