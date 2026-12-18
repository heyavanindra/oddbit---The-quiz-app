"use client";

import { useMutation, useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { useTRPC } from "@/trpc/client";
import { elapsedSeconds } from "../timing";
import { toPracticeQuestion } from "../to-practice-question";
import PracticeQuizLoading from "./practice-quiz-loading";
import { PracticeQuizPlayer } from "./practice-quiz-player";

export function LiveQuizPlayer({ quizId }: { quizId: string }) {
  const trpc = useTRPC();
  const query = useQuery({
    ...trpc.quizzes.getContent.queryOptions({ id: quizId }),
    retry: false,
  });
  const grade = useMutation(trpc.quizzes.grade.mutationOptions());

  if (query.isPending) return <PracticeQuizLoading />;

  const content = query.data;
  if (!content || content.questions.length === 0) {
    const unavailable =
      query.error?.data?.code === "NOT_FOUND" || Boolean(content);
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

  return (
    <PracticeQuizPlayer
      key={content.id}
      quiz={{
        id: content.id,
        revision: content.id,
        title: content.name,
        cover_image: content.coverImage,
        time_limit_minutes: content.timeLimitMinutes,
        questions: content.questions.map(toPracticeQuestion),
      }}
      gradeAttempt={(session) =>
        grade.mutateAsync({
          id: content.id,
          answers: session.answers,
          elapsedSeconds: elapsedSeconds(
            session.startedAtMs,
            session.deadlineMs,
            Date.now(),
          ),
        })
      }
    />
  );
}
