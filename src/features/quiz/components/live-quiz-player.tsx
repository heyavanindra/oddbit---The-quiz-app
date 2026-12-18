"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { inferRouterOutputs } from "@trpc/server";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { buttonVariants } from "@/components/ui/button";
import { ButtonWipeContent } from "@/components/ui/button-wipe-content";
import { authClient } from "@/features/auth/client";
import { GoogleSignInModal } from "@/features/auth/components/google-sign-in-modal";
import { playTapPop } from "@/lib/sound-effects";
import { useTRPC } from "@/trpc/client";
import type { AppRouter } from "@/trpc/router";
import { elapsedSeconds } from "../timing";
import { toPracticeQuestion } from "../to-practice-question";
import PracticeQuizLoading from "./practice-quiz-loading";
import { PracticeQuizPlayer } from "./practice-quiz-player";
import { PracticeSetsHeader } from "./practice-sets-header";

type QuizContent = inferRouterOutputs<AppRouter>["quizzes"]["getContent"];

function QuizSignInGate({
  quizId,
  quizTitle,
}: {
  quizId: string;
  quizTitle: string;
}) {
  const [signInOpen, setSignInOpen] = useState(false);

  return (
    <div className="flex min-h-dvh flex-col bg-background">
      <PracticeSetsHeader callbackPath={`/${quizId}`} />

      <main className="mx-auto flex w-full max-w-[540px] flex-1 flex-col justify-center px-4 py-12 sm:px-6">
        <section className="rounded-[24px] border border-border bg-card p-6 shadow-[var(--shadow-capsule)] sm:p-8">
          <p className="text-[12.5px] font-semibold text-muted-foreground">
            {quizTitle}
          </p>
          <h1 className="mt-1.5 text-2xl font-bold tracking-tight text-foreground">
            Sign in to start
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
            Sign in to take this quiz and save your submission.
          </p>

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => {
                playTapPop();
                setSignInOpen(true);
              }}
              className={buttonVariants({
                variant: "cta",
                className:
                  "h-11 cursor-pointer gap-2.5 px-5 text-[14.5px] active:scale-[0.97]",
              })}
            >
              <ButtonWipeContent>
                <span>Sign in</span>
              </ButtonWipeContent>
            </button>

            <Link
              href="/quizes"
              onClick={() => playTapPop()}
              className={buttonVariants({
                variant: "outline",
                className: "h-11 rounded-full px-5 text-[14.5px] font-semibold",
              })}
            >
              Quizes
            </Link>
          </div>
        </section>
      </main>

      <GoogleSignInModal
        isOpen={signInOpen}
        onOpenChange={setSignInOpen}
        callbackPath={`/${quizId}`}
        heading="Sign in to start"
        description={`Continue with Google to take ${quizTitle} and save your submission.`}
      />
    </div>
  );
}

export function LiveQuizPlayer({
  quizId,
  initialContent,
}: {
  quizId: string;
  initialContent?: QuizContent | null;
}) {
  const router = useRouter();
  const trpc = useTRPC();
  const queryClient = useQueryClient();
  const { data: session, isPending: loadingSession } = authClient.useSession();
  const [sessionResolved, setSessionResolved] = useState(false);

  if (!loadingSession && !sessionResolved) {
    setSessionResolved(true);
  }

  const hasInitialContent = initialContent !== undefined;
  const query = useQuery({
    ...trpc.quizzes.getContent.queryOptions({ id: quizId }),
    enabled: !hasInitialContent,
    retry: false,
    staleTime: 5 * 60 * 1000,
  });
  const grade = useMutation(
    trpc.quizzes.grade.mutationOptions({
      onSuccess: () => {
        void queryClient.invalidateQueries({
          queryKey: trpc.submissions.list.queryKey(),
        });
      },
    }),
  );

  if (!hasInitialContent && query.isPending) return <PracticeQuizLoading />;

  const content = hasInitialContent ? initialContent : query.data;
  if (!content || content.questions.length === 0) {
    const unavailable =
      initialContent === null ||
      query.error?.data?.code === "NOT_FOUND" ||
      Boolean(content);
    return (
      <main className="mx-auto grid min-h-dvh max-w-md place-content-center gap-4 px-6 text-center">
        <h1 className="text-xl font-semibold">
          {unavailable ? "Quiz unavailable" : "Couldn’t load the quiz"}
        </h1>
        {!unavailable && (
          <button
            type="button"
            className={buttonVariants({ variant: "outline" })}
            disabled={query.isFetching}
            onClick={() => void query.refetch()}
          >
            {query.isFetching ? "Retrying…" : "Try again"}
          </button>
        )}
        <Link href="/quizes" className={buttonVariants({ variant: "outline" })}>
          Back to quizzes
        </Link>
      </main>
    );
  }

  if (!sessionResolved || loadingSession) {
    return <PracticeQuizLoading />;
  }

  if (!session?.user) {
    return <QuizSignInGate quizId={quizId} quizTitle={content.name} />;
  }

  return (
    <PracticeQuizPlayer
      key={`${session.user.id}:${content.id}`}
      quiz={{
        id: content.id,
        revision: content.id,
        title: content.name,
        cover_image: content.coverImage,
        time_limit_minutes: content.timeLimitMinutes,
        questions: content.questions.map(toPracticeQuestion),
      }}
      gradeAttempt={async (attemptSession) => {
        const { submissionId } = await grade.mutateAsync({
          id: content.id,
          attemptId: attemptSession.attemptId,
          answers: attemptSession.answers,
          elapsedSeconds: elapsedSeconds(
            attemptSession.startedAtMs,
            attemptSession.deadlineMs,
            Date.now(),
          ),
        });
        router.replace(`/submissions/${submissionId}`);
        return null;
      }}
    />
  );
}
