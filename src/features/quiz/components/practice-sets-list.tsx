"use client";

import { useQuery } from "@tanstack/react-query";
import type { inferRouterOutputs } from "@trpc/server";
import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Clock, FileText, Lock, Play, X } from "lucide-react";
import { LogoMark } from "@/components/brand/logo";
import { buttonVariants } from "@/components/ui/button";
import { ButtonWipeContent } from "@/components/ui/button-wipe-content";
import { authClient } from "@/features/auth/client";
import { playTapPop } from "@/lib/sound-effects";
import type { PublicPracticeSetSummary } from "@/schema/quiz/types";
import { useTRPC } from "@/trpc/client";
import type { AppRouter } from "@/trpc/router";
import { QuizCardCover } from "./quiz-card-cover";

export function PracticeSetsList({
  previewSet,
}: {
  previewSet: PublicPracticeSetSummary;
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
      <QuizCatalog previewSet={previewSet} />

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

type PublishedQuiz =
  inferRouterOutputs<AppRouter>["quizzes"]["listPublished"][number];

type CatalogCardProps =
  | ({ kind: "published" } & PublishedQuiz)
  | {
      kind: "preview";
      slug: string;
      name: string;
      coverImage: string | null;
      timeLimitMinutes: number;
      questionCount: number;
    };

const catalogNoticeClass =
  "mt-6 rounded-[24px] border border-border bg-card p-6 text-[15px] text-muted-foreground";

function QuizCatalog({ previewSet }: { previewSet: PublicPracticeSetSummary }) {
  const trpc = useTRPC();
  const query = useQuery({
    ...trpc.quizzes.listPublished.queryOptions(),
    retry: false,
  });

  if (query.data) {
    if (query.data.length === 0) {
      return <p className={catalogNoticeClass}>No published quizzes yet.</p>;
    }

    return (
      <ul
        className={`mt-6 ${
          query.data.length === 1
            ? "w-full max-w-[360px]"
            : query.data.length === 2
              ? "grid max-w-[744px] gap-6 sm:grid-cols-2"
              : "grid gap-6 sm:grid-cols-2 lg:grid-cols-3"
        }`}
      >
        {query.data.map((quiz) => (
          <li key={quiz.slug}>
            <CatalogCard kind="published" {...quiz} />
          </li>
        ))}
      </ul>
    );
  }

  if (query.error?.data?.code === "SERVICE_UNAVAILABLE") {
    return (
      <div className="mt-6 w-full max-w-[360px]">
        <CatalogCard
          kind="preview"
          slug={previewSet.slug}
          name={previewSet.name}
          coverImage={previewSet.cover_image ?? null}
          timeLimitMinutes={previewSet.time_limit_minutes}
          questionCount={previewSet.questionCount}
        />
      </div>
    );
  }

  if (query.isError) {
    return (
      <div className={catalogNoticeClass}>
        <p role="alert">Couldn’t load quizzes.</p>
        <button
          type="button"
          onClick={() => void query.refetch()}
          disabled={query.isFetching}
          className={buttonVariants({ variant: "outline", className: "mt-3" })}
        >
          {query.isFetching ? "Retrying…" : "Try again"}
        </button>
      </div>
    );
  }

  return (
    <p role="status" className={catalogNoticeClass}>
      Loading quizzes…
    </p>
  );
}

const cardClass =
  "group relative flex min-h-[404px] flex-col justify-between overflow-hidden rounded-[30px] border border-black/[0.08] p-5 text-white shadow-[0_14px_36px_-12px_rgba(20,18,16,0.22),0_2px_6px_rgba(20,18,16,0.08)] ring-1 ring-white/20 ring-inset sm:min-h-[420px] dark:border-white/[0.10] dark:shadow-[0_18px_42px_-12px_rgba(0,0,0,0.62)] dark:ring-white/10";
const pillClass =
  "inline-flex h-8 items-center gap-1.5 rounded-full border border-white/18 bg-white/14 px-3 text-[12px] font-semibold text-white tabular-nums backdrop-blur-md";

function CatalogCard(quiz: CatalogCardProps) {
  const startHref =
    quiz.kind === "preview"
      ? `/quiz/${quiz.slug}`
      : quiz.isPublished && quiz.access === "free"
        ? `/${quiz.id}`
        : null;

  return (
    <article className={`${cardClass} h-full`}>
      <div className="absolute inset-0 overflow-hidden rounded-[30px]">
        <QuizCardCover slug={quiz.slug} coverImage={quiz.coverImage} />
      </div>
      <div className="relative z-10 flex flex-col">
        <div className="flex items-center justify-between gap-2">
          {quiz.timeLimitMinutes !== null && (
            <span className={pillClass}>
              <Clock
                className="size-3.5 shrink-0 text-[#FFD08A]"
                strokeWidth={2.3}
              />
              {quiz.timeLimitMinutes} min
            </span>
          )}
          {quiz.kind === "preview" ? (
            <span className={pillClass}>
              <FileText
                className="size-3.5 shrink-0 text-white/85"
                strokeWidth={2.1}
              />
              {quiz.questionCount}{" "}
              {quiz.questionCount === 1 ? "question" : "questions"}
            </span>
          ) : (
            quiz.access && (
              <span className={`${pillClass} capitalize`}>{quiz.access}</span>
            )
          )}
        </div>

        <div className="mt-6 text-left">
          <h2 className="max-w-full text-balance text-[27px] leading-[1.12] font-bold tracking-[-0.03em] text-white drop-shadow-[0_2px_10px_rgba(12,10,36,0.22)] sm:text-[29px]">
            {quiz.name}
          </h2>
          {quiz.kind === "preview" ? (
            <p className="mt-2 flex items-center gap-2 text-[13px] font-medium text-white/78 tabular-nums">
              <span>Demo quiz</span>
              <span aria-hidden className="text-white/45">
                ·
              </span>
              <span>{quiz.questionCount * 2} marks</span>
              <span aria-hidden className="text-white/45">
                ·
              </span>
              <span>+2 / −0.67</span>
            </p>
          ) : (
            quiz.topic && (
              <p className="mt-2 text-[13px] font-medium text-white/78">
                {quiz.topic}
              </p>
            )
          )}
        </div>
      </div>
      {startHref && (
        <Link
          href={startHref}
          aria-label={`Start now: ${quiz.name}`}
          onClick={() => playTapPop()}
          className={buttonVariants({
            variant: "cta",
            className:
              "btn-wipe-dark relative z-10 flex h-12 w-full gap-2 bg-[#FDFCFA] px-6 text-[15px] tracking-[-0.01em] text-[#141210] shadow-[0_8px_20px_-6px_rgba(10,8,28,0.38)] active:scale-[0.97]",
          })}
        >
          <ButtonWipeContent>
            <Play
              aria-hidden
              className="size-3.5 fill-current"
              strokeWidth={2.2}
            />
            <span>Start now</span>
          </ButtonWipeContent>
        </Link>
      )}
    </article>
  );
}
