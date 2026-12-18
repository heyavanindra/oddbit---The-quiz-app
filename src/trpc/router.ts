import "server-only";
import { initTRPC, TRPCError } from "@trpc/server";
import { revalidateTag } from "next/cache";
import { z } from "zod";
import { db } from "@/db";
import { hasAdminAccess } from "@/features/auth/admin-access";
import { auth } from "@/features/auth/server";
import { gradeQuiz } from "@/features/quiz/grade-quiz";
import { createQuiz } from "@/features/quiz/server/create-quiz";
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

const adminProcedure = t.procedure.use(async ({ next }) => {
  if (!db || !auth) {
    throw new TRPCError({
      code: "SERVICE_UNAVAILABLE",
      message: "Quiz administration is unavailable.",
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
      message: "Sign in to manage quizzes.",
    });
  }
  if (!hasAdminAccess(user)) {
    throw new TRPCError({
      code: "FORBIDDEN",
      message: "Admin access required.",
    });
  }

  return next({ ctx: { db, userId: user.id } });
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
    grade: t.procedure
      .input(
        z.object({
          id: z.uuid(),
          answers: submittedAnswersSchema,
          elapsedSeconds: z.int().nonnegative(),
        }),
      )
      .mutation(async ({ input }) => {
        if (!db) {
          throw new TRPCError({
            code: "SERVICE_UNAVAILABLE",
            message: "Quiz grading is unavailable.",
          });
        }

        const quiz = await readQuizContent(db, { id: input.id });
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

        return gradeQuiz(
          { id: quiz.id, title: quiz.name, questions },
          input.answers,
          Math.min(input.elapsedSeconds, quiz.timeLimitMinutes * 60),
          new Date(),
        );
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
});

export type AppRouter = typeof appRouter;
