import "server-only";
import { asc, count, desc, eq } from "drizzle-orm";
import type { db } from "@/db";
import { questions } from "@/db/schema/question.table";
import { quizSets } from "@/db/schema/quiz-set.table";

export async function listAdminQuizzes(database: NonNullable<typeof db>) {
  const quizzes = await database
    .select({
      id: quizSets.id,
      slug: quizSets.slug,
      name: quizSets.name,
      access: quizSets.access,
      publishedAt: quizSets.publishedAt,
      timeLimitMinutes: quizSets.timeLimitMinutes,
      questionCount: count(questions.id),
    })
    .from(quizSets)
    .leftJoin(questions, eq(questions.quizSetId, quizSets.id))
    .groupBy(quizSets.id)
    .orderBy(desc(quizSets.createdAt), asc(quizSets.slug));

  const now = Date.now();
  return quizzes.map(({ publishedAt, ...quiz }) => {
    const status =
      publishedAt === null
        ? "draft"
        : publishedAt.getTime() > now
          ? "scheduled"
          : "published";
    return { ...quiz, status, publishedAt: publishedAt?.toISOString() ?? null };
  });
}
