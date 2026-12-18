"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { QuizImport } from "@/schema/quiz/quiz-import.schema";
import { useTRPC } from "@/trpc/client";
import { formatAccessLabel } from "../quiz-settings";
import { AdminDashboardFrame } from "./admin-dashboard";
import { QuizImportCard } from "./quiz-import-card";

export function LiveAdminDashboard({
  onSignOut,
  signOutPending,
  signOutError,
}: {
  onSignOut: () => void;
  signOutPending: boolean;
  signOutError: string | null;
}) {
  const trpc = useTRPC();
  const queryClient = useQueryClient();
  const quizzes = useQuery(
    trpc.quizzes.listAdmin.queryOptions(undefined, {
      gcTime: 0,
      retry: false,
      staleTime: 0,
    }),
  );
  const createQuiz = useMutation(
    trpc.quizzes.create.mutationOptions({
      retry: false,
      onSuccess: () =>
        Promise.all([
          queryClient.invalidateQueries({
            queryKey: trpc.quizzes.listAdmin.queryKey(),
          }),
          queryClient.invalidateQueries({
            queryKey: trpc.quizzes.listPublished.queryKey(),
          }),
        ]),
    }),
  );

  async function saveQuiz(quiz: QuizImport) {
    await createQuiz.mutateAsync(quiz);
  }

  return (
    <AdminDashboardFrame onExit={onSignOut} exitPending={signOutPending}>
      {signOutError && (
        <p role="alert" className="text-sm text-incorrect-foreground">
          {signOutError}
        </p>
      )}
      <QuizImportCard onSave={saveQuiz} />

      <section aria-labelledby="saved-quizzes">
        <div className="flex items-baseline justify-between gap-2">
          <h2
            id="saved-quizzes"
            className="text-[20px] font-bold tracking-[-0.02em]"
          >
            Saved quizzes
          </h2>
          {quizzes.isSuccess && (
            <span className="text-[13px] tabular-nums text-muted-foreground">
              {quizzes.data.length} total
            </span>
          )}
        </div>
        {quizzes.isPending && (
          <p role="status" className="mt-4 text-sm text-muted-foreground">
            Loading saved quizzes…
          </p>
        )}
        {quizzes.isError && (
          <div className="mt-4 flex items-center gap-3">
            <p role="alert" className="text-sm text-incorrect-foreground">
              {quizzes.error.message}
            </p>
            <button
              type="button"
              onClick={() => void quizzes.refetch()}
              disabled={quizzes.isFetching}
              className="rounded-full border border-border px-3 py-1.5 text-sm font-medium hover:bg-secondary disabled:opacity-50"
            >
              Retry
            </button>
          </div>
        )}
        {quizzes.isSuccess &&
          (quizzes.data.length === 0 ? (
            <p className="mt-4 rounded-[20px] border border-border bg-card p-6 text-sm text-muted-foreground">
              No saved quizzes. Upload a JSON file to create one.
            </p>
          ) : (
            <ul className="mt-4 space-y-3">
              {quizzes.data.map((quiz) => (
                <li
                  key={quiz.id}
                  className="rounded-[20px] border border-border bg-card p-4"
                >
                  <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                    <h3 className="break-words text-[16px] font-semibold">
                      {quiz.name}
                    </h3>
                    <span className="text-sm font-medium capitalize">
                      {quiz.status}
                    </span>
                  </div>
                  <p className="mt-1 flex flex-wrap gap-x-3 gap-y-1 text-[13px] text-muted-foreground">
                    <span className="break-all">{quiz.slug}</span>
                    <span>
                      {quiz.questionCount}{" "}
                      {quiz.questionCount === 1 ? "question" : "questions"}
                    </span>
                    {quiz.timeLimitMinutes !== null && (
                      <span>{quiz.timeLimitMinutes} min</span>
                    )}
                    {quiz.access !== null && (
                      <span>{formatAccessLabel(quiz.access)}</span>
                    )}
                    {quiz.status === "scheduled" && quiz.publishedAt && (
                      <time dateTime={quiz.publishedAt}>
                        {new Date(quiz.publishedAt).toLocaleString()}
                      </time>
                    )}
                  </p>
                </li>
              ))}
            </ul>
          ))}
      </section>
    </AdminDashboardFrame>
  );
}
