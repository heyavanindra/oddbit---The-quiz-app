"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { inferRouterOutputs } from "@trpc/server";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { buttonVariants } from "@/components/ui/button";
import { authClient } from "@/features/auth/client";
import { GoogleSignInModal } from "@/features/auth/components/google-sign-in-modal";
import { useTRPC } from "@/trpc/client";
import type { AppRouter } from "@/trpc/router";
import { elapsedSeconds } from "../timing";
import { toPracticeQuestion } from "../to-practice-question";
import PracticeQuizLoading from "./practice-quiz-loading";
import { PracticeQuizPlayer } from "./practice-quiz-player";
import { QuizLoadingReveal } from "./quiz-loading-reveal";

type QuizContent = inferRouterOutputs<AppRouter>["quizzes"]["getContent"];

function QuizSignInGate({
  quizId,
  quizTitle,
}: {
  quizId: string;
  quizTitle: string;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(true);

  return (
    <>
      <PracticeQuizLoading label="" />
      <GoogleSignInModal
        isOpen={open}
        onOpenChange={(next) => {
          setOpen(next);
          if (!next) {
            router.replace("/quizes");
          }
        }}
        callbackPath={`/${quizId}`}
        heading="Sign in to start"
        description={`Continue with Google to take ${quizTitle} and save your submission.`}
      />
    </>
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

  const loadingContent = !hasInitialContent && query.isPending;
  const content = hasInitialContent ? initialContent : query.data;
  if (!loadingContent && (!content || content.questions.length === 0)) {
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

  const loading = loadingContent || !sessionResolved || loadingSession;

  return (
    <QuizLoadingReveal loading={loading} skeleton={<PracticeQuizLoading />}>
      {content &&
        (session?.user ? (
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
        ) : (
          <QuizSignInGate quizId={quizId} quizTitle={content.name} />
        ))}
    </QuizLoadingReveal>
  );
}
