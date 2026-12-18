"use client";

import { useQuery } from "@tanstack/react-query";
import type { inferRouterOutputs } from "@trpc/server";
import Link from "next/link";
import { useState } from "react";
import { Clock, FileText, Play } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { ButtonWipeContent } from "@/components/ui/button-wipe-content";
import { authClient } from "@/features/auth/client";
import { GoogleSignInModal } from "@/features/auth/components/google-sign-in-modal";
import { playTapPop } from "@/lib/sound-effects";
import type { PublicPracticeSetSummary } from "@/schema/quiz/types";
import { useTRPC } from "@/trpc/client";
import type { AppRouter } from "@/trpc/router";
import { MoreQuizzesCard } from "./more-quizzes-card";
import { QuizCardCover } from "./quiz-card-cover";
import { QuizLoadingReveal } from "./quiz-loading-reveal";
import styles from "./quiz-loading.module.css";

export function PracticeSetsList({
  previewSet,
}: {
  previewSet: PublicPracticeSetSummary;
}) {
  return <QuizCatalog previewSet={previewSet} />;
}

type PublishedQuiz =
  inferRouterOutputs<AppRouter>["quizzes"]["listPublished"][number];

type CatalogCardProps = (
  | ({ kind: "published" } & PublishedQuiz)
  | {
      kind: "preview";
      slug: string;
      name: string;
      coverImage: string | null;
      timeLimitMinutes: number;
      questionCount: number;
    }
) & { onRequireSignIn?: () => void };

const catalogNoticeClass =
  "mt-6 rounded-[24px] border border-border bg-card p-6 text-[15px] text-muted-foreground";

const catalogGridClass = "mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3";
const catalogCardSize = "min-h-[404px] sm:min-h-[420px]";

function CatalogSkeleton() {
  return (
    <div className={catalogGridClass}>
      {["block", "hidden sm:block", "hidden lg:block"].map(
        (visibility, index) => (
          <div
            key={visibility}
            className={`relative rounded-[30px] border border-border bg-card p-5 ${catalogCardSize} ${visibility}`}
          >
            {index === 0 && (
              <p
                role="status"
                className="text-sm font-medium text-muted-foreground"
              >
                Loading quizzes…
              </p>
            )}
            <div
              aria-hidden="true"
              className={`absolute inset-x-5 top-[76px] bottom-5 flex flex-col ${styles.pulse}`}
            >
              <div className="h-7 w-3/4 rounded-lg bg-secondary" />
              <div className="mt-3 h-4 w-1/2 rounded-lg bg-secondary" />
              <div className="mt-auto h-12 rounded-full bg-secondary" />
            </div>
          </div>
        ),
      )}
    </div>
  );
}

function QuizCatalog({ previewSet }: { previewSet: PublicPracticeSetSummary }) {
  const trpc = useTRPC();
  const query = useQuery({
    ...trpc.quizzes.listPublished.queryOptions(),
    retry: false,
  });
  const {
    data: session,
    isPending: loadingSession,
    error: sessionError,
  } = authClient.useSession();
  const [sessionResolved, setSessionResolved] = useState(false);
  const [signInTarget, setSignInTarget] = useState<{
    quizId: string;
    quizName: string;
  } | null>(null);

  if (!loadingSession && !sessionResolved) {
    setSessionResolved(true);
  }

  const requireSignIn = sessionResolved && !session?.user;
  const showSignInCard = sessionResolved && !session?.user && !sessionError;

  function renderCatalog() {
    if (query.data) {
      if (query.data.length === 0) {
        return <p className={catalogNoticeClass}>No published quizzes yet.</p>;
      }

      return (
        <>
          <ul className={catalogGridClass}>
            {query.data.map((quiz) => (
              <li key={quiz.slug}>
                <CatalogCard
                  kind="published"
                  {...quiz}
                  onRequireSignIn={
                    requireSignIn
                      ? () =>
                          setSignInTarget({
                            quizId: quiz.id,
                            quizName: quiz.name,
                          })
                      : undefined
                  }
                />
              </li>
            ))}
            {showSignInCard && (
              <li>
                <MoreQuizzesCard />
              </li>
            )}
          </ul>

          <GoogleSignInModal
            isOpen={signInTarget !== null}
            onOpenChange={(open) => {
              if (!open) setSignInTarget(null);
            }}
            callbackPath={signInTarget ? `/${signInTarget.quizId}` : "/quizes"}
            heading="Sign in to start"
            description={
              signInTarget
                ? `Continue with Google to take ${signInTarget.quizName} and save your submission.`
                : undefined
            }
          />
        </>
      );
    }

    if (query.error?.data?.code === "SERVICE_UNAVAILABLE") {
      return (
        <ul className={catalogGridClass}>
          <li>
            <CatalogCard
              kind="preview"
              slug={previewSet.slug}
              name={previewSet.name}
              coverImage={previewSet.cover_image ?? null}
              timeLimitMinutes={previewSet.time_limit_minutes}
              questionCount={previewSet.questionCount}
            />
          </li>
          {showSignInCard && (
            <li>
              <MoreQuizzesCard />
            </li>
          )}
        </ul>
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
            className={buttonVariants({
              variant: "outline",
              className: "mt-3",
            })}
          >
            {query.isFetching ? "Retrying…" : "Try again"}
          </button>
        </div>
      );
    }

    return null;
  }

  return (
    <QuizLoadingReveal loading={query.isPending} skeleton={<CatalogSkeleton />}>
      {renderCatalog()}
    </QuizLoadingReveal>
  );
}

const cardClass =
  "group relative flex flex-col justify-between overflow-hidden rounded-[30px] border border-black/[0.08] p-5 text-white shadow-[0_14px_36px_-12px_rgba(20,18,16,0.22),0_2px_6px_rgba(20,18,16,0.08)] ring-1 ring-white/20 ring-inset dark:border-white/[0.10] dark:shadow-[0_18px_42px_-12px_rgba(0,0,0,0.62)] dark:ring-white/10";
const pillClass =
  "inline-flex h-8 items-center gap-1.5 rounded-full border border-white/18 bg-white/14 px-3 text-[12px] font-semibold text-white tabular-nums backdrop-blur-md";

function CatalogCard({ onRequireSignIn, ...quiz }: CatalogCardProps) {
  const startHref =
    quiz.kind === "preview"
      ? `/quiz/${quiz.slug}`
      : quiz.isPublished && quiz.access === "free"
        ? `/${quiz.id}`
        : null;
  const startClassName = buttonVariants({
    variant: "cta",
    className:
      "btn-wipe-dark relative z-10 flex h-12 w-full cursor-pointer gap-2 bg-[#FDFCFA] px-6 text-[15px] tracking-[-0.01em] text-[#141210] shadow-[0_8px_20px_-6px_rgba(10,8,28,0.38)] active:scale-[0.97]",
  });

  return (
    <article className={`${cardClass} ${catalogCardSize} h-full`}>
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
      {startHref &&
        (onRequireSignIn ? (
          <button
            type="button"
            aria-label={`Start now: ${quiz.name}`}
            onClick={() => {
              playTapPop();
              onRequireSignIn();
            }}
            className={startClassName}
          >
            <ButtonWipeContent>
              <Play
                aria-hidden
                className="size-3.5 fill-current"
                strokeWidth={2.2}
              />
              <span>Start now</span>
            </ButtonWipeContent>
          </button>
        ) : (
          <Link
            href={startHref}
            prefetch={true}
            aria-label={`Start now: ${quiz.name}`}
            onClick={() => playTapPop()}
            className={startClassName}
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
        ))}
    </article>
  );
}
