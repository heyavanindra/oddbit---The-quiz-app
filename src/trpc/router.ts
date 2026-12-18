import "server-only";
import { initTRPC, TRPCError } from "@trpc/server";
import { revalidateTag } from "next/cache";
import { db } from "@/db";
import { hasAdminAccess } from "@/features/auth/admin-access";
import { auth } from "@/features/auth/server";
import { createQuiz } from "@/features/quiz/server/create-quiz";
import { listAdminQuizzes } from "@/features/quiz/server/list-admin-quizzes";
import {
  listPublishedQuizzes,
  PUBLISHED_QUIZZES_TAG,
} from "@/features/quiz/server/list-published-quizzes";
import { quizImportSchema } from "@/schema/quiz/quiz-import.schema";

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
        }

        return quiz;
      }),
  }),
});

export type AppRouter = typeof appRouter;
