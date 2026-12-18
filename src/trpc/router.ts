import "server-only";
import { initTRPC, TRPCError } from "@trpc/server";
import { revalidateTag } from "next/cache";
import { z } from "zod";
import { db } from "@/db";
import { hasAdminAccess } from "@/features/auth/admin-access";
import { auth } from "@/features/auth/server";
import { gradeQuiz } from "@/features/quiz/grade-quiz";
import { createQuiz } from "@/features/quiz/server/create-quiz";
import { getSubmissionById } from "@/features/quiz/server/getSubmissionById";
import { getSubmissionList } from "@/features/quiz/server/getSubmissionList";
import { listAdminQuizzes } from "@/features/quiz/server/list-admin-quizzes";
import {
  listPublishedQuizzes,
  PUBLISHED_QUIZZES_TAG,
} from "@/features/quiz/server/list-published-quizzes";
import {
  listQuizContent,
  quizContentTag,
  readQuizContent,
} from "@/features/quiz/server/list-quiz-content";
import { saveQuizAttempt } from "@/features/quiz/server/save-quiz-attempt";
import { toPracticeQuestion } from "@/features/quiz/to-practice-question";
import { quizContentInputSchema } from "@/schema/quiz/quiz-content.schema";
import { quizImportSchema } from "@/schema/quiz/quiz-import.schema";
import { submittedAnswersSchema } from "@/schema/quiz/session.schema";

const t = initTRPC.create({
  isDev: process.env.NODE_ENV === "development",
  errorFormatter({ shape, error }) {
    if (error.code !== "INTERNAL_SERVER_ERROR") return shape;
    return { ...shape, message: "An unexpected error occurred." };
  },
});

const authenticatedProcedure = t.procedure.use(async ({ next }) => {
  if (!db || !auth) {
    throw new TRPCError({
      code: "SERVICE_UNAVAILABLE",
      message: "Authentication is unavailable.",
    });
  }

  const { data: session, error } = await auth.getSession();
  if (error) {
    throw new TRPCError({
      code: "SERVICE_UNAVAILABLE",
      message: "Could not verify your session.",
    });
  }
  const user = session?.user;
  if (!user) {
    throw new TRPCError({
      code: "UNAUTHORIZED",
      message: "Sign in to continue.",
    });
  }

  return next({ ctx: { db, user, userId: user.id } });
});

const adminProcedure = authenticatedProcedure.use(({ ctx, next }) => {
  if (!hasAdminAccess(ctx.user)) {
    throw new TRPCError({
      code: "FORBIDDEN",
      message: "Admin access required.",
    });
  }

  return next({ ctx });
});

export const appRouter = t.router({
  quizzes: t.router({
    listAdmin: adminProcedure.query(({ ctx }) => listAdminQuizzes(ctx.db)),
    listPublished: t.procedure.query(async () => {
      console.time("time");
      const quizzes = await listPublishedQuizzes();
      if (quizzes === null) {
        throw new TRPCError({
          code: "SERVICE_UNAVAILABLE",
          message: "Quiz catalog is unavailable.",
        });
      }
      console.timeEnd("time");

      return quizzes;
    }),
    getContent: t.procedure
      .input(quizContentInputSchema)
      .query(async ({ input }) => {
        const quiz = await listQuizContent(input);
        if (quiz === undefined) {
          throw new TRPCError({
            code: "SERVICE_UNAVAILABLE",
            message: "Quiz content is unavailable.",
          });
        }
        if (!quiz) {
          throw new TRPCError({
            code: "NOT_FOUND",
            message: "Quiz not found.",
          });
        }

        return quiz;
      }),
    grade: authenticatedProcedure
      .input(
        z.object({
          id: z.uuid(),
          attemptId: z.uuid(),
          answers: submittedAnswersSchema,
          elapsedSeconds: z.int().nonnegative(),
        }),
      )
      .mutation(async ({ ctx, input }) => {
        const quiz = await readQuizContent(ctx.db, { id: input.id });
        if (!quiz || quiz.questions.length === 0) {
          throw new TRPCError({
            code: "NOT_FOUND",
            message: "Quiz not found.",
          });
        }
        const questions = quiz.questions.map(
          ({ content, solution, correctOptionIds }) => ({
            ...toPracticeQuestion(content),
            ...solution,
            correctOptionIds,
          }),
        );
        const questionsById = new Map(
          questions.map((question) => [question.id, question]),
        );
        for (const [id, answers] of Object.entries(input.answers)) {
          const question = questionsById.get(id);
          if (
            !question ||
            (question.selectionMode !== "multiple" && answers.length > 1) ||
            new Set(answers).size !== answers.length ||
            answers.some(
              (answer) =>
                !question.options.some((option) => option.id === answer),
            )
          ) {
            throw new TRPCError({
              code: "BAD_REQUEST",
              message: "Invalid quiz answers.",
            });
          }
        }

        const submittedAt = new Date();
        const clampedElapsedSeconds = Math.min(
          input.elapsedSeconds,
          quiz.timeLimitMinutes * 60,
        );
        const startedAt = new Date(
          submittedAt.getTime() - clampedElapsedSeconds * 1000,
        );
        const result = gradeQuiz(
          { id: quiz.id, title: quiz.name, questions },
          input.answers,
          clampedElapsedSeconds,
          submittedAt,
        );

        const saved = await saveQuizAttempt(ctx.db, {
          attemptId: input.attemptId,
          userId: ctx.userId,
          startedAt,
          result,
        });

        if (!saved) {
          const existing = await getSubmissionById(
            ctx.db,
            ctx.userId,
            input.attemptId,
          );
          if (!existing || existing.quizSet.id !== quiz.id) {
            throw new TRPCError({
              code: "CONFLICT",
              message: "Could not save this submission.",
            });
          }

          return { submissionId: existing.id };
        }

        return { submissionId: saved.id };
      }),
    create: adminProcedure
      .input(quizImportSchema)
      .mutation(async ({ ctx, input }) => {
        const quiz = await createQuiz(ctx.db, input, ctx.userId);
        if (!quiz) {
          throw new TRPCError({
            code: "CONFLICT",
            message: "A quiz with this slug already exists.",
          });
        }
        if (input.publishedAt && Date.parse(input.publishedAt) <= Date.now()) {
          revalidateTag(PUBLISHED_QUIZZES_TAG, { expire: 0 });
          revalidateTag(quizContentTag(quiz.id), { expire: 0 });
          revalidateTag(quizContentTag(quiz.slug), { expire: 0 });
        }

        return quiz;
      }),
  }),
  submissions: t.router({
    list: authenticatedProcedure.query(({ ctx }) =>
      getSubmissionList(ctx.db, ctx.userId),
    ),
    getById: authenticatedProcedure
      .input(z.object({ id: z.uuid() }))
      .query(async ({ ctx, input }) => {
        const submission = await getSubmissionById(
          ctx.db,
          ctx.userId,
          input.id,
        );
        if (!submission) {
          throw new TRPCError({
            code: "NOT_FOUND",
            message: "Submission not found.",
          });
        }

        return submission;
      }),
  }),
});

export type AppRouter = typeof appRouter;
